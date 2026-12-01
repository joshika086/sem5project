package com.grievance.portal.service;

import com.grievance.portal.dto.*;
import com.grievance.portal.entity.*;
import com.grievance.portal.exception.BadRequestException;
import com.grievance.portal.exception.ResourceNotFoundException;
import com.grievance.portal.exception.UnauthorizedException;
import com.grievance.portal.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class OfficerService {

    private final OfficerRepository officerRepository;
    private final ComplaintRepository complaintRepository;
    private final ComplaintRemarkRepository remarkRepository;
    private final ComplaintService complaintService;
    private final NotificationService notificationService;

    public OfficerService(OfficerRepository officerRepository,
                          ComplaintRepository complaintRepository,
                          ComplaintRemarkRepository remarkRepository,
                          ComplaintService complaintService,
                          NotificationService notificationService) {
        this.officerRepository = officerRepository;
        this.complaintRepository = complaintRepository;
        this.remarkRepository = remarkRepository;
        this.complaintService = complaintService;
        this.notificationService = notificationService;
    }

    public DashboardStatsDto getOfficerStats(Long userId) {
        Officer officer = getOfficerByUserId(userId);
        List<Complaint> assigned = complaintRepository.searchOfficerComplaints(
                officer.getId(), officer.getDepartment().getId(), null, null);

        long total = assigned.size();
        long newCount = assigned.stream()
                .filter(c -> c.getStatus() == ComplaintStatus.SUBMITTED
                        || c.getStatus() == ComplaintStatus.UNDER_REVIEW
                        || c.getStatus() == ComplaintStatus.ASSIGNED)
                .count();
        long inProgress = assigned.stream()
                .filter(c -> c.getStatus() == ComplaintStatus.IN_PROGRESS)
                .count();
        long resolved = assigned.stream()
                .filter(c -> c.getStatus() == ComplaintStatus.RESOLVED)
                .count();
        long rejected = assigned.stream()
                .filter(c -> c.getStatus() == ComplaintStatus.REJECTED)
                .count();

        return new DashboardStatsDto(total, newCount, newCount, inProgress, resolved, rejected);
    }

    public List<ComplaintSummaryDto> getOfficerComplaints(Long userId, String statusStr, String search) {
        Officer officer = getOfficerByUserId(userId);
        ComplaintStatus status = complaintService.parseOptionalStatus(statusStr);
        return complaintRepository.searchOfficerComplaints(
                        officer.getId(), officer.getDepartment().getId(), status, search)
                .stream()
                .map(complaintService::toSummaryDto)
                .toList();
    }

    @Transactional
    public ComplaintDetailDto updateComplaintStatus(Long userId, Long complaintId, StatusUpdateRequest req, MultipartFile proofFile) {
        Officer officer = getOfficerByUserId(userId);
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));

        boolean assignedToMe = complaint.getAssignedOfficer() != null
                && complaint.getAssignedOfficer().getId().equals(officer.getId());
        boolean unassignedInDept = complaint.getAssignedOfficer() == null
                && complaint.getDepartment().getId().equals(officer.getDepartment().getId());

        if (!assignedToMe && !unassignedInDept) {
            throw new UnauthorizedException("You are not authorized to update complaints assigned to another officer or department.");
        }

        if (unassignedInDept) {
            complaint.setAssignedOfficer(officer);
            complaint.setAssignedAt(LocalDateTime.now());
            complaint.setAssignmentType("OFFICER_CLAIMED");
            complaintService.recordAuditLog(complaint, "OFFICER_ASSIGNED", officer.getUser().getFullName(),
                    Role.OFFICER.name(), "Complaint claimed by " + officer.getUser().getFullName() + ".");
        }

        ComplaintStatus newStatus;
        try {
            newStatus = ComplaintStatus.valueOf(req.status().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid status value: " + req.status());
        }

        ComplaintStatus previousStatus = complaint.getStatus();
        complaint.setStatus(newStatus);
        String remarkText = req.remarks() != null && !req.remarks().isBlank()
                ? req.remarks().trim()
                : "Status updated to " + newStatus.name().replace('_', ' ');
        complaint.setLatestRemark(remarkText);

        if (req.resolutionDetails() != null && !req.resolutionDetails().isBlank()) {
            complaint.setResolutionDetails(req.resolutionDetails().trim());
        }
        if (newStatus == ComplaintStatus.RESOLVED) {
            complaint.setResolvedAt(LocalDateTime.now());
            if (complaint.getResolutionDetails() == null || complaint.getResolutionDetails().isBlank()) {
                complaint.setResolutionDetails(remarkText);
            }
        }

        if (proofFile != null && !proofFile.isEmpty()) {
            complaintService.storeAttachment(complaint, proofFile, "RESOLUTION_PROOF");
            complaintService.recordAuditLog(complaint, "RESOLUTION_PROOF_UPLOADED", officer.getUser().getFullName(),
                    Role.OFFICER.name(), "Uploaded resolution proof file: " + proofFile.getOriginalFilename());
        }

        complaint = complaintRepository.save(complaint);
        complaintService.recordStatusHistory(complaint, newStatus, remarkText, officer.getUser());
        complaintService.recordAuditLog(complaint, "STATUS_CHANGED", officer.getUser().getFullName(),
                Role.OFFICER.name(), "Status changed from " + previousStatus + " to " + newStatus + ".");

        ComplaintRemark remark = new ComplaintRemark();
        remark.setComplaint(complaint);
        remark.setAuthor(officer.getUser());
        remark.setAuthorRole(Role.OFFICER);
        remark.setRemarkText(remarkText);
        remarkRepository.save(remark);
        complaintService.recordAuditLog(complaint, "OFFICER_REMARK", officer.getUser().getFullName(),
                Role.OFFICER.name(), remarkText);

        if (newStatus == ComplaintStatus.RESOLVED) {
            complaintService.recordAuditLog(complaint, "RESOLUTION_RECORDED", officer.getUser().getFullName(),
                    Role.OFFICER.name(), "Resolution recorded: " + complaint.getResolutionDetails());
        }

        if (Boolean.TRUE.equals(req.requestAdditionalInfo())) {
            notificationService.notifyUser(
                    complaint.getCitizen(),
                    complaint,
                    "Additional Information Required: " + complaint.getComplaintCode(),
                    officer.getUser().getFullName() + " requested additional information: " + remarkText
            );
        } else {
            String notifTitle = switch (newStatus) {
                case IN_PROGRESS -> "Work Started on " + complaint.getComplaintCode();
                case RESOLVED -> "Complaint Resolved: " + complaint.getComplaintCode();
                case REJECTED -> "Complaint Rejected: " + complaint.getComplaintCode();
                default -> "Status Updated: " + complaint.getComplaintCode();
            };
            notificationService.notifyUser(
                    complaint.getCitizen(),
                    complaint,
                    notifTitle,
                    "Status is now " + newStatus.name().replace('_', ' ') + ". Remark: " + remarkText
            );
        }

        return complaintService.toDetailDto(complaint, Role.OFFICER);
    }

    private Officer getOfficerByUserId(Long userId) {
        return officerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Officer profile not found for this user."));
    }
}

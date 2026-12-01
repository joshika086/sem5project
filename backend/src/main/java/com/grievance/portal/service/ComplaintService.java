package com.grievance.portal.service;

import com.grievance.portal.dto.*;
import com.grievance.portal.entity.*;
import com.grievance.portal.exception.BadRequestException;
import com.grievance.portal.exception.ResourceNotFoundException;
import com.grievance.portal.exception.UnauthorizedException;
import com.grievance.portal.repository.*;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.Comparator;
import java.util.List;

@Service
public class ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final OfficerRepository officerRepository;
    private final ComplaintStatusHistoryRepository historyRepository;
    private final ComplaintAttachmentRepository attachmentRepository;
    private final ComplaintRemarkRepository remarkRepository;
    private final ComplaintEscalationRepository escalationRepository;
    private final ComplaintFeedbackRepository feedbackRepository;
    private final ComplaintAuditLogRepository auditLogRepository;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;
    private final AiService aiService;

    public ComplaintService(ComplaintRepository complaintRepository,
                            DepartmentRepository departmentRepository,
                            UserRepository userRepository,
                            OfficerRepository officerRepository,
                            ComplaintStatusHistoryRepository historyRepository,
                            ComplaintAttachmentRepository attachmentRepository,
                            ComplaintRemarkRepository remarkRepository,
                            ComplaintEscalationRepository escalationRepository,
                            ComplaintFeedbackRepository feedbackRepository,
                            ComplaintAuditLogRepository auditLogRepository,
                            FileStorageService fileStorageService,
                            NotificationService notificationService,
                            AiService aiService) {
        this.complaintRepository = complaintRepository;
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
        this.officerRepository = officerRepository;
        this.historyRepository = historyRepository;
        this.attachmentRepository = attachmentRepository;
        this.remarkRepository = remarkRepository;
        this.escalationRepository = escalationRepository;
        this.feedbackRepository = feedbackRepository;
        this.auditLogRepository = auditLogRepository;
        this.fileStorageService = fileStorageService;
        this.notificationService = notificationService;
        this.aiService = aiService;
    }

    @Transactional
    public synchronized ComplaintDetailDto createComplaint(
            Long citizenId,
            String title,
            String description,
            Long departmentId,
            String category,
            String location,
            String priorityStr,
            String aiSuggestedDepartment,
            String aiSummary,
            String aiKeywords,
            String aiReason,
            Integer aiConfidence,
            String aiClassificationMode,
            MultipartFile file) {

        User citizen = userRepository.findById(citizenId)
                .orElseThrow(() -> new ResourceNotFoundException("Citizen account not found."));
        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Selected department not found."));

        Priority priority = parsePriority(priorityStr);

        Complaint complaint = new Complaint();
        complaint.setComplaintCode(generateUniqueComplaintCode());
        complaint.setCitizen(citizen);
        complaint.setDepartment(department);
        complaint.setTitle(title.trim());
        complaint.setDescription(description.trim());
        complaint.setCategory(category != null && !category.isBlank() ? category.trim() : "General Grievance");
        complaint.setLocation(location.trim());
        complaint.setPriority(priority);
        complaint.setStatus(ComplaintStatus.SUBMITTED);
        complaint.setAiSuggestedDepartment(aiSuggestedDepartment);
        complaint.setAiSummary(aiSummary);
        complaint.setAiKeywords(aiKeywords);
        complaint.setAiReason(aiReason);
        complaint.setAiConfidence(aiConfidence);
        complaint.setAiClassificationMode(
                aiClassificationMode != null && !aiClassificationMode.isBlank()
                        ? aiClassificationMode : AiService.MODE_RULE_BASED_FALLBACK
        );

        int deadlineDays = computePriorityDeadlineDays(department.getSlaDays(), priority);
        complaint.setExpectedResolutionDate(LocalDate.now().plusDays(deadlineDays));
        complaint.setLatestRemark("Complaint submitted by citizen.");

        complaint = complaintRepository.save(complaint);

        recordStatusHistory(complaint, ComplaintStatus.SUBMITTED,
                "Complaint registered under " + department.getName() + " (Priority deadline: " + deadlineDays + " days).", citizen);
        recordAuditLog(complaint, "COMPLAINT_SUBMITTED", citizen.getFullName(), Role.CITIZEN.name(),
                "Submitted grievance '" + complaint.getTitle() + "' at location '" + complaint.getLocation() + "' with " + priority + " priority.");

        if (aiSuggestedDepartment != null && !aiSuggestedDepartment.isBlank()) {
            recordAuditLog(complaint, "AI_DEPARTMENT_RECOMMENDATION", "Grievance AI Assistant", "SYSTEM",
                    "Recommended '" + aiSuggestedDepartment + "' (" + complaint.getAiClassificationMode() + "). "
                            + (aiReason != null ? aiReason : ""));
        }

        recordAuditLog(complaint, "DEPARTMENT_ASSIGNED", "System Routing", "SYSTEM",
                "Routed to " + department.getName() + " with resolution deadline " + complaint.getExpectedResolutionDate() + ".");

        if (file != null && !file.isEmpty()) {
            storeAttachment(complaint, file, "CITIZEN_EVIDENCE");
        }

        // Automatic workload-balanced officer assignment within department
        Officer autoOfficer = findLeastLoadedActiveOfficer(department.getId());
        if (autoOfficer != null) {
            complaint.setAssignedOfficer(autoOfficer);
            complaint.setAssignedAt(LocalDateTime.now());
            complaint.setAssignmentType("AUTOMATIC");
            complaint.setStatus(ComplaintStatus.ASSIGNED);
            String assignRemark = "Automatically assigned to " + autoOfficer.getUser().getFullName()
                    + " (" + autoOfficer.getDesignation() + ") based on department availability & workload.";
            complaint.setLatestRemark(assignRemark);
            complaint = complaintRepository.save(complaint);

            recordStatusHistory(complaint, ComplaintStatus.ASSIGNED, assignRemark, null);
            recordAuditLog(complaint, "OFFICER_ASSIGNED", "Auto-Assignment Engine", "SYSTEM", assignRemark);

            notificationService.notifyUser(
                    autoOfficer.getUser(),
                    complaint,
                    "Auto-Assigned Complaint: " + complaint.getComplaintCode(),
                    "New " + priority + " priority grievance '" + complaint.getTitle() + "' has been assigned to you."
            );
            notificationService.notifyUser(
                    citizen,
                    complaint,
                    "Complaint Submitted & Assigned: " + complaint.getComplaintCode(),
                    "Your complaint has been submitted to " + department.getName() + " and assigned to " + autoOfficer.getUser().getFullName() + "."
            );
        } else {
            notificationService.notifyUser(
                    citizen,
                    complaint,
                    "Complaint Submitted: " + complaint.getComplaintCode(),
                    "Your complaint '" + complaint.getTitle() + "' has been submitted to " + department.getName() + " and awaits officer assignment."
            );
        }

        return toDetailDto(complaint, Role.CITIZEN);
    }

    public int computePriorityDeadlineDays(Integer deptSlaDays, Priority priority) {
        int base = deptSlaDays != null ? deptSlaDays : 7;
        return switch (priority) {
            case HIGH -> Math.max(1, Math.min(base, 2));
            case MEDIUM -> base;
            case LOW -> base + 3;
        };
    }

    private Officer findLeastLoadedActiveOfficer(Long departmentId) {
        List<Officer> activeOfficers = officerRepository.findByDepartmentIdAndActiveTrue(departmentId);
        if (activeOfficers.isEmpty()) {
            return null;
        }
        return activeOfficers.stream()
                .min(Comparator.comparingLong(o -> complaintRepository.countActiveByOfficerId(o.getId())))
                .orElse(null);
    }

    public void storeAttachment(Complaint complaint, MultipartFile file, String attachmentType) {
        FileStorageService.StoredFile stored = fileStorageService.storeFile(file);
        if (stored == null) return;
        ComplaintAttachment attachment = new ComplaintAttachment();
        attachment.setComplaint(complaint);
        attachment.setAttachmentType(attachmentType);
        attachment.setOriginalFilename(stored.originalFilename());
        attachment.setStoredFilename(stored.storedFilename());
        attachment.setContentType(stored.contentType());
        attachment.setFileSize(stored.fileSize());
        attachmentRepository.save(attachment);
    }

    public DashboardStatsDto getCitizenStats(Long citizenId) {
        long total = complaintRepository.countByCitizenId(citizenId);
        long submitted = complaintRepository.countByCitizenIdAndStatus(citizenId, ComplaintStatus.SUBMITTED);
        long underReview = complaintRepository.countByCitizenIdAndStatus(citizenId, ComplaintStatus.UNDER_REVIEW);
        long assigned = complaintRepository.countByCitizenIdAndStatus(citizenId, ComplaintStatus.ASSIGNED);
        long inProgress = complaintRepository.countByCitizenIdAndStatus(citizenId, ComplaintStatus.IN_PROGRESS);
        long resolved = complaintRepository.countByCitizenIdAndStatus(citizenId, ComplaintStatus.RESOLVED);
        long rejected = complaintRepository.countByCitizenIdAndStatus(citizenId, ComplaintStatus.REJECTED);

        return new DashboardStatsDto(
                total,
                submitted,
                submitted + underReview + assigned,
                inProgress,
                resolved,
                rejected
        );
    }

    public List<ComplaintSummaryDto> getCitizenComplaints(Long citizenId, String statusStr, String search) {
        ComplaintStatus status = parseOptionalStatus(statusStr);
        return complaintRepository.searchCitizenComplaints(citizenId, status, search)
                .stream()
                .map(this::toSummaryDto)
                .toList();
    }

    public ComplaintDetailDto getComplaintDetail(Long userId, Role role, Long complaintId) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        verifyAccess(userId, role, complaint);
        return toDetailDto(complaint, role);
    }

    public ComplaintTrackDto trackComplaintPublic(String complaintCode) {
        if (complaintCode == null || complaintCode.isBlank()) {
            throw new BadRequestException("Please enter a valid Complaint ID.");
        }
        Complaint complaint = complaintRepository.findByComplaintCodeIgnoreCase(complaintCode.trim())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "No complaint found with ID '" + complaintCode.trim() + "'. Please verify the ID and try again."));

        List<ComplaintTrackDto.TrackStepDto> steps = historyRepository
                .findByComplaintIdOrderByUpdatedAtAsc(complaint.getId())
                .stream()
                .map(h -> new ComplaintTrackDto.TrackStepDto(h.getStatus().name(), h.getRemarks(), h.getUpdatedAt()))
                .toList();

        return new ComplaintTrackDto(
                complaint.getComplaintCode(),
                complaint.getTitle(),
                complaint.getDepartment().getName(),
                complaint.getCategory(),
                complaint.getAssignedOfficer() != null
                        ? complaint.getAssignedOfficer().getUser().getFullName()
                        : "Pending Officer Assignment",
                complaint.getStatus().name(),
                complaint.getPriority().name(),
                complaint.getExpectedResolutionDate(),
                complaint.getLatestRemark(),
                complaint.getCreatedAt(),
                complaint.getUpdatedAt(),
                steps
        );
    }

    @Transactional
    public ComplaintDetailDto addRemark(Long userId, Role role, Long complaintId, String remarkText) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        verifyAccess(userId, role, complaint);

        User author = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        ComplaintRemark remark = new ComplaintRemark();
        remark.setComplaint(complaint);
        remark.setAuthor(author);
        remark.setAuthorRole(role);
        remark.setRemarkText(remarkText.trim());
        remarkRepository.save(remark);

        complaint.setLatestRemark(remarkText.trim());
        complaintRepository.save(complaint);

        String eventType = role == Role.OFFICER ? "OFFICER_REMARK" : (role == Role.ADMIN ? "ADMIN_REMARK" : "CITIZEN_REMARK");
        recordAuditLog(complaint, eventType, author.getFullName(), role.name(), remarkText.trim());

        if (role != Role.CITIZEN) {
            notificationService.notifyUser(
                    complaint.getCitizen(),
                    complaint,
                    "New Remark on " + complaint.getComplaintCode(),
                    author.getFullName() + " added a remark: " + truncate(remarkText.trim(), 120)
            );
        }

        return toDetailDto(complaint, role);
    }

    @Transactional
    public ComplaintDetailDto submitFeedback(Long citizenId, Long complaintId, FeedbackRequest req) {
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        if (!complaint.getCitizen().getId().equals(citizenId)) {
            throw new UnauthorizedException("Only the citizen who submitted this complaint can submit feedback.");
        }
        if (complaint.getStatus() != ComplaintStatus.RESOLVED) {
            throw new BadRequestException("Feedback can only be submitted after a complaint is marked Resolved.");
        }

        User citizen = complaint.getCitizen();
        ComplaintFeedback feedback = new ComplaintFeedback();
        feedback.setComplaint(complaint);
        feedback.setCitizen(citizen);
        feedback.setRating(req.rating());
        feedback.setIssueResolved(req.issueResolved());
        feedback.setReopenRequested(req.reopenRequested());
        feedback.setComments(req.comments() != null ? req.comments().trim() : null);
        feedbackRepository.save(feedback);

        String feedbackSummary = "Rating: " + req.rating() + "/5 stars. Issue resolved: "
                + (req.issueResolved() ? "Yes" : "No")
                + (req.comments() != null && !req.comments().isBlank() ? ". Feedback: " + req.comments().trim() : "");
        recordAuditLog(complaint, "CITIZEN_FEEDBACK", citizen.getFullName(), Role.CITIZEN.name(), feedbackSummary);

        if (!req.issueResolved() || req.reopenRequested()) {
            complaint.setStatus(ComplaintStatus.UNDER_REVIEW);
            complaint.setResolvedAt(null);
            String reopenRemark = "Complaint reopened by citizen after resolution review (" + req.rating() + "/5 stars). "
                    + (req.comments() != null && !req.comments().isBlank() ? req.comments().trim() : "Citizen reported issue persists.");
            complaint.setLatestRemark(reopenRemark);
            complaint = complaintRepository.save(complaint);

            recordStatusHistory(complaint, ComplaintStatus.UNDER_REVIEW, reopenRemark, citizen);
            recordAuditLog(complaint, "COMPLAINT_REOPENED", citizen.getFullName(), Role.CITIZEN.name(), reopenRemark);

            if (complaint.getAssignedOfficer() != null) {
                notificationService.notifyUser(
                        complaint.getAssignedOfficer().getUser(),
                        complaint,
                        "Complaint Reopened: " + complaint.getComplaintCode(),
                        "Citizen requested reopening of '" + complaint.getTitle() + "': " + truncate(reopenRemark, 120)
                );
            }
            userRepository.findByRoleOrderByCreatedAtDesc(Role.ADMIN).forEach(admin ->
                    notificationService.notifyUser(
                            admin,
                            complaint,
                            "Complaint Reopened by Citizen: " + complaint.getComplaintCode(),
                            reopenRemark
                    )
            );
        }

        return toDetailDto(complaint, Role.CITIZEN);
    }

    public AuthorizedAttachment loadAuthorizedAttachment(Long userId, Role role, Long attachmentId) {
        ComplaintAttachment attachment = attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment not found."));
        verifyAccess(userId, role, attachment.getComplaint());
        Resource resource = fileStorageService.loadAsResource(attachment.getStoredFilename());
        return new AuthorizedAttachment(attachment, resource);
    }

    public void verifyAccess(Long userId, Role role, Complaint complaint) {
        if (role == Role.ADMIN) {
            return;
        }
        if (role == Role.CITIZEN) {
            if (!complaint.getCitizen().getId().equals(userId)) {
                throw new UnauthorizedException("You are not authorized to view another citizen's complaint.");
            }
            return;
        }
        if (role == Role.OFFICER) {
            Officer officer = officerRepository.findByUserId(userId)
                    .orElseThrow(() -> new UnauthorizedException("Officer profile not found."));
            boolean assignedToMe = complaint.getAssignedOfficer() != null
                    && complaint.getAssignedOfficer().getId().equals(officer.getId());
            boolean inMyDepartment = complaint.getDepartment().getId().equals(officer.getDepartment().getId());
            if (!assignedToMe && !inMyDepartment) {
                throw new UnauthorizedException("You can only access complaints belonging to your department.");
            }
            return;
        }
        throw new UnauthorizedException("Unauthorized access.");
    }

    public void recordStatusHistory(Complaint complaint, ComplaintStatus status, String remarks, User actor) {
        ComplaintStatusHistory history = new ComplaintStatusHistory();
        history.setComplaint(complaint);
        history.setStatus(status);
        history.setRemarks(remarks);
        history.setUpdatedBy(actor);
        history.setUpdatedAt(LocalDateTime.now());
        historyRepository.save(history);
    }

    public void recordAuditLog(Complaint complaint, String eventType, String actorName, String actorRole, String details) {
        ComplaintAuditLog log = new ComplaintAuditLog();
        log.setComplaint(complaint);
        log.setEventType(eventType);
        log.setActorName(actorName);
        log.setActorRole(actorRole);
        log.setDetails(truncate(details, 980));
        log.setCreatedAt(LocalDateTime.now());
        auditLogRepository.save(log);
    }

    public boolean isOverdue(Complaint c) {
        return c.getExpectedResolutionDate() != null
                && c.getExpectedResolutionDate().isBefore(LocalDate.now())
                && c.getStatus() != ComplaintStatus.RESOLVED
                && c.getStatus() != ComplaintStatus.REJECTED;
    }

    public ComplaintSummaryDto toSummaryDto(Complaint c) {
        return new ComplaintSummaryDto(
                c.getId(),
                c.getComplaintCode(),
                c.getTitle(),
                c.getCategory(),
                c.getLocation(),
                c.getDepartment().getId(),
                c.getDepartment().getName(),
                c.getAssignedOfficer() != null ? c.getAssignedOfficer().getUser().getFullName() : null,
                c.getAssignmentType(),
                c.getPriority().name(),
                c.getStatus().name(),
                c.getExpectedResolutionDate(),
                isOverdue(c),
                c.isEscalated(),
                c.getEscalationLevel(),
                c.getLatestRemark(),
                c.getCreatedAt(),
                c.getUpdatedAt()
        );
    }

    public ComplaintDetailDto toDetailDto(Complaint c) {
        return toDetailDto(c, Role.ADMIN);
    }

    public ComplaintDetailDto toDetailDto(Complaint c, Role viewerRole) {
        List<ComplaintDetailDto.AttachmentDto> attachments = attachmentRepository
                .findByComplaintIdOrderByUploadedAtAsc(c.getId())
                .stream()
                .map(a -> new ComplaintDetailDto.AttachmentDto(
                        a.getId(), a.getAttachmentType(), a.getOriginalFilename(), a.getContentType(), a.getFileSize(), a.getUploadedAt()))
                .toList();

        List<ComplaintDetailDto.StatusHistoryDto> history = historyRepository
                .findByComplaintIdOrderByUpdatedAtAsc(c.getId())
                .stream()
                .map(h -> new ComplaintDetailDto.StatusHistoryDto(
                        h.getId(),
                        h.getStatus().name(),
                        h.getRemarks(),
                        h.getUpdatedBy() != null ? h.getUpdatedBy().getFullName() : "System",
                        h.getUpdatedAt()))
                .toList();

        List<ComplaintDetailDto.RemarkDto> remarks = remarkRepository
                .findByComplaintIdOrderByCreatedAtAsc(c.getId())
                .stream()
                .map(r -> new ComplaintDetailDto.RemarkDto(
                        r.getId(), r.getAuthor().getFullName(), r.getAuthorRole().name(), r.getRemarkText(), r.getCreatedAt()))
                .toList();

        List<ComplaintDetailDto.EscalationDto> escalations = escalationRepository
                .findByComplaintIdOrderByEscalatedAtAsc(c.getId())
                .stream()
                .map(e -> new ComplaintDetailDto.EscalationDto(
                        e.getId(), e.getEscalationLevel(), e.getEscalatedTo(), e.getReason(),
                        e.getEscalatedBy() != null ? e.getEscalatedBy().getFullName() : "System",
                        e.getEscalatedAt()))
                .toList();

        List<ComplaintDetailDto.FeedbackDto> feedbacks = feedbackRepository
                .findByComplaintIdOrderByCreatedAtDesc(c.getId())
                .stream()
                .map(f -> new ComplaintDetailDto.FeedbackDto(
                        f.getId(), f.getRating(), f.isIssueResolved(), f.isReopenRequested(), f.getComments(), f.getCreatedAt()))
                .toList();

        List<ComplaintDetailDto.AuditLogDto> auditLogs = auditLogRepository
                .findByComplaintIdOrderByCreatedAtAsc(c.getId())
                .stream()
                .map(l -> new ComplaintDetailDto.AuditLogDto(
                        l.getId(), l.getEventType(), l.getActorName(), l.getActorRole(), l.getDetails(), l.getCreatedAt()))
                .toList();

        List<String> recommendations = (viewerRole == Role.OFFICER || viewerRole == Role.ADMIN)
                ? aiService.getResolutionRecommendations(c.getDepartment().getName(), c.getCategory())
                : List.of();

        return new ComplaintDetailDto(
                c.getId(),
                c.getComplaintCode(),
                c.getTitle(),
                c.getDescription(),
                c.getCategory(),
                c.getLocation(),
                c.getDepartment().getId(),
                c.getDepartment().getName(),
                c.getCitizen().getId(),
                c.getCitizen().getFullName(),
                c.getCitizen().getEmail(),
                c.getCitizen().getMobileNumber(),
                c.getAssignedOfficer() != null ? c.getAssignedOfficer().getId() : null,
                c.getAssignedOfficer() != null ? c.getAssignedOfficer().getUser().getFullName() : null,
                c.getAssignedOfficer() != null ? c.getAssignedOfficer().getDesignation() : null,
                c.getAssignedAt(),
                c.getAssignmentType(),
                c.getPriority().name(),
                c.getStatus().name(),
                c.getAiSuggestedDepartment(),
                c.getAiSummary(),
                c.getAiKeywords(),
                c.getAiReason(),
                c.getAiConfidence(),
                c.getAiClassificationMode(),
                c.getExpectedResolutionDate(),
                isOverdue(c),
                c.isEscalated(),
                c.getEscalationLevel(),
                c.getEscalatedTo(),
                c.getEscalatedAt(),
                c.getEscalationReason(),
                c.getLatestRemark(),
                c.getResolutionDetails(),
                c.getCreatedAt(),
                c.getUpdatedAt(),
                c.getResolvedAt(),
                recommendations,
                attachments,
                history,
                remarks,
                escalations,
                feedbacks,
                auditLogs
        );
    }

    private String generateUniqueComplaintCode() {
        String prefix = "GRV" + Year.now().getValue();
        List<String> existingCodes = complaintRepository.findComplaintCodesByPrefix(prefix);
        int nextSeq = 1;
        if (!existingCodes.isEmpty()) {
            String latest = existingCodes.get(0);
            try {
                nextSeq = Integer.parseInt(latest.substring(prefix.length())) + 1;
            } catch (Exception ignored) {
                nextSeq = existingCodes.size() + 1;
            }
        }
        return String.format("%s%04d", prefix, nextSeq);
    }

    private Priority parsePriority(String raw) {
        if (raw == null || raw.isBlank()) return Priority.MEDIUM;
        try {
            return Priority.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid priority value: " + raw);
        }
    }

    public ComplaintStatus parseOptionalStatus(String raw) {
        if (raw == null || raw.isBlank() || raw.equalsIgnoreCase("ALL")) {
            return null;
        }
        try {
            return ComplaintStatus.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid status filter: " + raw);
        }
    }

    private String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max) + "...";
    }

    public record AuthorizedAttachment(ComplaintAttachment metadata, Resource resource) {}
}

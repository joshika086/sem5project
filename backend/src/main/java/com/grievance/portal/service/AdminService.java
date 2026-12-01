package com.grievance.portal.service;

import com.grievance.portal.dto.*;
import com.grievance.portal.entity.*;
import com.grievance.portal.exception.BadRequestException;
import com.grievance.portal.exception.DuplicateResourceException;
import com.grievance.portal.exception.ResourceNotFoundException;
import com.grievance.portal.repository.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class AdminService {

    private final ComplaintRepository complaintRepository;
    private final DepartmentRepository departmentRepository;
    private final OfficerRepository officerRepository;
    private final UserRepository userRepository;
    private final ComplaintRemarkRepository remarkRepository;
    private final ComplaintEscalationRepository escalationRepository;
    private final ComplaintFeedbackRepository feedbackRepository;
    private final NotificationRepository notificationRepository;
    private final ComplaintService complaintService;
    private final NotificationService notificationService;
    private final PasswordEncoder passwordEncoder;

    public AdminService(ComplaintRepository complaintRepository,
                        DepartmentRepository departmentRepository,
                        OfficerRepository officerRepository,
                        UserRepository userRepository,
                        ComplaintRemarkRepository remarkRepository,
                        ComplaintEscalationRepository escalationRepository,
                        ComplaintFeedbackRepository feedbackRepository,
                        NotificationRepository notificationRepository,
                        ComplaintService complaintService,
                        NotificationService notificationService,
                        PasswordEncoder passwordEncoder) {
        this.complaintRepository = complaintRepository;
        this.departmentRepository = departmentRepository;
        this.officerRepository = officerRepository;
        this.userRepository = userRepository;
        this.remarkRepository = remarkRepository;
        this.escalationRepository = escalationRepository;
        this.feedbackRepository = feedbackRepository;
        this.notificationRepository = notificationRepository;
        this.complaintService = complaintService;
        this.notificationService = notificationService;
        this.passwordEncoder = passwordEncoder;
    }

    public DashboardStatsDto getAdminStats() {
        long total = complaintRepository.count();
        long submitted = complaintRepository.countByStatus(ComplaintStatus.SUBMITTED);
        long underReview = complaintRepository.countByStatus(ComplaintStatus.UNDER_REVIEW);
        long assigned = complaintRepository.countByStatus(ComplaintStatus.ASSIGNED);
        long inProgress = complaintRepository.countByStatus(ComplaintStatus.IN_PROGRESS);
        long resolved = complaintRepository.countByStatus(ComplaintStatus.RESOLVED);
        long rejected = complaintRepository.countByStatus(ComplaintStatus.REJECTED);

        return new DashboardStatsDto(
                total,
                submitted,
                submitted + underReview + assigned,
                inProgress,
                resolved,
                rejected
        );
    }

    public List<ComplaintSummaryDto> getAllComplaints(Long departmentId, String priorityStr, String statusStr, String search, Boolean overdueOnly) {
        Priority priority = null;
        if (priorityStr != null && !priorityStr.isBlank() && !priorityStr.equalsIgnoreCase("ALL")) {
            try {
                priority = Priority.valueOf(priorityStr.trim().toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("Invalid priority filter: " + priorityStr);
            }
        }
        ComplaintStatus status = complaintService.parseOptionalStatus(statusStr);
        return complaintRepository.searchAdminComplaints(departmentId, priority, status, search)
                .stream()
                .filter(c -> !Boolean.TRUE.equals(overdueOnly) || complaintService.isOverdue(c))
                .map(complaintService::toSummaryDto)
                .toList();
    }

    @Transactional
    public ComplaintDetailDto assignComplaint(Long adminUserId, Long complaintId, AssignComplaintRequest req) {
        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        Officer officer = officerRepository.findById(req.officerId())
                .orElseThrow(() -> new ResourceNotFoundException("Officer not found."));

        if (!officer.isActive()) {
            throw new BadRequestException("Selected officer account is currently inactive.");
        }

        boolean wasAutoAssigned = complaint.getAssignedOfficer() != null;
        complaint.setAssignedOfficer(officer);
        complaint.setDepartment(officer.getDepartment());
        complaint.setAssignedAt(LocalDateTime.now());
        complaint.setAssignmentType(wasAutoAssigned ? "ADMIN_OVERRIDE" : "ADMIN_MANUAL");
        if (complaint.getStatus() == ComplaintStatus.SUBMITTED || complaint.getStatus() == ComplaintStatus.UNDER_REVIEW) {
            complaint.setStatus(ComplaintStatus.ASSIGNED);
        }

        String remarkText = req.remarks() != null && !req.remarks().isBlank()
                ? req.remarks().trim()
                : (wasAutoAssigned ? "Administrator reassigned to " : "Assigned to ")
                        + officer.getUser().getFullName() + " (" + officer.getDepartment().getName() + ").";
        complaint.setLatestRemark(remarkText);
        complaint = complaintRepository.save(complaint);

        complaintService.recordStatusHistory(complaint, complaint.getStatus(), remarkText, admin);
        complaintService.recordAuditLog(complaint, "OFFICER_ASSIGNED", admin.getFullName(), Role.ADMIN.name(),
                (wasAutoAssigned ? "Admin override assignment: " : "Manual assignment: ") + remarkText);

        ComplaintRemark remark = new ComplaintRemark();
        remark.setComplaint(complaint);
        remark.setAuthor(admin);
        remark.setAuthorRole(Role.ADMIN);
        remark.setRemarkText(remarkText);
        remarkRepository.save(remark);

        notificationService.notifyUser(
                complaint.getCitizen(),
                complaint,
                "Complaint Assigned: " + complaint.getComplaintCode(),
                "Your complaint has been assigned to " + officer.getUser().getFullName()
                        + " in " + officer.getDepartment().getName() + "."
        );

        notificationService.notifyUser(
                officer.getUser(),
                complaint,
                "New Complaint Assigned: " + complaint.getComplaintCode(),
                "Complaint '" + complaint.getTitle() + "' has been assigned to you for action."
        );

        return complaintService.toDetailDto(complaint, Role.ADMIN);
    }

    @Transactional
    public ComplaintDetailDto updateComplaintStatus(Long adminUserId, Long complaintId, StatusUpdateRequest req) {
        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));

        ComplaintStatus newStatus;
        try {
            newStatus = ComplaintStatus.valueOf(req.status().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Invalid status: " + req.status());
        }

        ComplaintStatus prevStatus = complaint.getStatus();
        complaint.setStatus(newStatus);
        String remarkText = req.remarks() != null && !req.remarks().isBlank()
                ? req.remarks().trim()
                : "Status updated to " + newStatus.name().replace('_', ' ') + " by Administrator.";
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

        complaint = complaintRepository.save(complaint);
        complaintService.recordStatusHistory(complaint, newStatus, remarkText, admin);
        complaintService.recordAuditLog(complaint, "STATUS_CHANGED", admin.getFullName(), Role.ADMIN.name(),
                "Status changed from " + prevStatus + " to " + newStatus + ". " + remarkText);

        ComplaintRemark remark = new ComplaintRemark();
        remark.setComplaint(complaint);
        remark.setAuthor(admin);
        remark.setAuthorRole(Role.ADMIN);
        remark.setRemarkText(remarkText);
        remarkRepository.save(remark);

        notificationService.notifyUser(
                complaint.getCitizen(),
                complaint,
                Boolean.TRUE.equals(req.requestAdditionalInfo())
                        ? "Additional Information Required: " + complaint.getComplaintCode()
                        : "Status Updated: " + complaint.getComplaintCode(),
                "Your complaint status is now " + newStatus.name().replace('_', ' ') + ". Remark: " + remarkText
        );

        return complaintService.toDetailDto(complaint, Role.ADMIN);
    }

    @Transactional
    public ComplaintDetailDto escalateComplaint(Long adminUserId, Long complaintId, EscalateComplaintRequest req) {
        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));
        Complaint complaint = complaintRepository.findById(complaintId)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));

        if (complaint.getStatus() == ComplaintStatus.RESOLVED || complaint.getStatus() == ComplaintStatus.REJECTED) {
            throw new BadRequestException("Closed complaints cannot be escalated.");
        }

        int nextLevel = complaint.getEscalationLevel() + 1;
        complaint.setEscalated(true);
        complaint.setEscalationLevel(nextLevel);
        complaint.setEscalatedTo(req.escalatedTo().trim());
        complaint.setEscalatedAt(LocalDateTime.now());
        complaint.setEscalationReason(req.reason().trim());
        complaint.setPriority(Priority.HIGH);
        complaint.setLatestRemark("Escalated (Level " + nextLevel + ") to " + req.escalatedTo().trim() + ": " + req.reason().trim());
        complaint = complaintRepository.save(complaint);

        ComplaintEscalation esc = new ComplaintEscalation();
        esc.setComplaint(complaint);
        esc.setEscalationLevel(nextLevel);
        esc.setEscalatedTo(req.escalatedTo().trim());
        esc.setReason(req.reason().trim());
        esc.setEscalatedBy(admin);
        esc.setEscalatedAt(LocalDateTime.now());
        escalationRepository.save(esc);

        complaintService.recordAuditLog(complaint, "COMPLAINT_ESCALATED", admin.getFullName(), Role.ADMIN.name(),
                "Escalated to Level " + nextLevel + " (" + req.escalatedTo().trim() + "). Reason: " + req.reason().trim());

        notificationService.notifyUser(
                complaint.getCitizen(),
                complaint,
                "Complaint Escalated: " + complaint.getComplaintCode(),
                "Your complaint has been escalated (Level " + nextLevel + ") to " + req.escalatedTo().trim() + " for priority resolution."
        );
        if (complaint.getAssignedOfficer() != null) {
            notificationService.notifyUser(
                    complaint.getAssignedOfficer().getUser(),
                    complaint,
                    "URGENT Escalation: " + complaint.getComplaintCode(),
                    "Escalated to " + req.escalatedTo().trim() + ": " + req.reason().trim()
            );
        }

        return complaintService.toDetailDto(complaint, Role.ADMIN);
    }

    @Transactional
    public List<ComplaintSummaryDto> checkAndNotifyOverdueComplaints(Long adminUserId) {
        User admin = userRepository.findById(adminUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Admin user not found."));
        List<Complaint> overdueList = complaintRepository.findOverdueComplaints(LocalDate.now());
        List<Notification> existingAdminNotifs = notificationRepository.findByUserIdOrderByCreatedAtDesc(adminUserId);

        for (Complaint c : overdueList) {
            String expectedTitle = "Overdue SLA Alert: " + c.getComplaintCode();
            boolean alreadyNotifiedToday = existingAdminNotifs.stream()
                    .anyMatch(n -> n.getTitle().equals(expectedTitle)
                            && n.getCreatedAt().toLocalDate().equals(LocalDate.now()));
            if (!alreadyNotifiedToday) {
                notificationService.notifyUser(
                        admin,
                        c,
                        expectedTitle,
                        "Complaint '" + c.getTitle() + "' (" + c.getDepartment().getName()
                                + ") exceeded deadline " + c.getExpectedResolutionDate() + "."
                );
            }
        }
        return overdueList.stream().map(complaintService::toSummaryDto).toList();
    }

    public List<DepartmentDto> getAllDepartments() {
        return departmentRepository.findAllByOrderByIdAsc().stream()
                .map(d -> new DepartmentDto(
                        d.getId(),
                        d.getName(),
                        d.getCode(),
                        d.getDescription(),
                        d.getContactEmail(),
                        d.getContactPhone(),
                        d.getSlaDays(),
                        d.isActive(),
                        complaintRepository.countByDepartmentId(d.getId()),
                        complaintRepository.countByDepartmentIdAndStatus(d.getId(), ComplaintStatus.RESOLVED)
                ))
                .toList();
    }

    @Transactional
    public DepartmentDto createDepartment(DepartmentRequest req) {
        if (departmentRepository.existsByNameIgnoreCase(req.name().trim())) {
            throw new DuplicateResourceException("A department with this name already exists.");
        }
        if (departmentRepository.existsByCodeIgnoreCase(req.code().trim())) {
            throw new DuplicateResourceException("A department with this code already exists.");
        }
        Department d = new Department();
        d.setName(req.name().trim());
        d.setCode(req.code().trim().toUpperCase());
        d.setDescription(req.description());
        d.setContactEmail(req.contactEmail());
        d.setContactPhone(req.contactPhone());
        d.setSlaDays(req.slaDays() != null ? req.slaDays() : 7);
        d.setActive(req.active() == null || req.active());
        d = departmentRepository.save(d);
        return new DepartmentDto(d.getId(), d.getName(), d.getCode(), d.getDescription(),
                d.getContactEmail(), d.getContactPhone(), d.getSlaDays(), d.isActive(), 0, 0);
    }

    @Transactional
    public DepartmentDto updateDepartment(Long departmentId, DepartmentRequest req) {
        Department d = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));
        d.setName(req.name().trim());
        d.setCode(req.code().trim().toUpperCase());
        d.setDescription(req.description());
        d.setContactEmail(req.contactEmail());
        d.setContactPhone(req.contactPhone());
        if (req.slaDays() != null) {
            d.setSlaDays(req.slaDays());
        }
        if (req.active() != null) {
            d.setActive(req.active());
        }
        d = departmentRepository.save(d);
        return new DepartmentDto(d.getId(), d.getName(), d.getCode(), d.getDescription(),
                d.getContactEmail(), d.getContactPhone(), d.getSlaDays(), d.isActive(),
                complaintRepository.countByDepartmentId(d.getId()),
                complaintRepository.countByDepartmentIdAndStatus(d.getId(), ComplaintStatus.RESOLVED));
    }

    public List<OfficerDto> getAllOfficers() {
        return officerRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toOfficerDto)
                .toList();
    }

    @Transactional
    public OfficerDto createOfficer(OfficerCreateRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("An account with this email already exists.");
        }
        if (officerRepository.existsByEmployeeCodeIgnoreCase(req.employeeCode().trim())) {
            throw new DuplicateResourceException("An officer with this employee code already exists.");
        }
        Department dept = departmentRepository.findById(req.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setMobileNumber(req.mobileNumber().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(Role.OFFICER);
        user.setActive(true);
        user = userRepository.save(user);

        Officer officer = new Officer();
        officer.setUser(user);
        officer.setDepartment(dept);
        officer.setDesignation(req.designation().trim());
        officer.setEmployeeCode(req.employeeCode().trim().toUpperCase());
        officer.setActive(true);
        officer = officerRepository.save(officer);

        return toOfficerDto(officer);
    }

    @Transactional
    public OfficerDto updateOfficer(Long officerId, OfficerUpdateRequest req) {
        Officer officer = officerRepository.findById(officerId)
                .orElseThrow(() -> new ResourceNotFoundException("Officer not found."));
        Department dept = departmentRepository.findById(req.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found."));

        officer.setDepartment(dept);
        if (req.designation() != null && !req.designation().isBlank()) {
            officer.setDesignation(req.designation().trim());
        }
        if (req.active() != null) {
            officer.setActive(req.active());
            officer.getUser().setActive(req.active());
            userRepository.save(officer.getUser());
        }
        officer = officerRepository.save(officer);
        return toOfficerDto(officer);
    }

    public List<UserSummaryDto> getAllCitizens() {
        return userRepository.findByRoleOrderByCreatedAtDesc(Role.CITIZEN).stream()
                .map(u -> new UserSummaryDto(
                        u.getId(),
                        u.getFullName(),
                        u.getEmail(),
                        u.getMobileNumber(),
                        u.getRole().name(),
                        u.isActive(),
                        complaintRepository.countByCitizenId(u.getId()),
                        u.getCreatedAt()
                ))
                .toList();
    }

    @Transactional
    public UserSummaryDto toggleCitizenActive(Long userId) {
        User u = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (u.getRole() == Role.ADMIN) {
            throw new BadRequestException("Administrator accounts cannot be deactivated here.");
        }
        u.setActive(!u.isActive());
        u = userRepository.save(u);
        return new UserSummaryDto(
                u.getId(), u.getFullName(), u.getEmail(), u.getMobileNumber(),
                u.getRole().name(), u.isActive(), complaintRepository.countByCitizenId(u.getId()), u.getCreatedAt());
    }

    public AnalyticsResponse getAnalytics() {
        List<Complaint> all = complaintRepository.findAll();
        long total = all.size();
        long resolved = all.stream().filter(c -> c.getStatus() == ComplaintStatus.RESOLVED).count();
        long rejected = all.stream().filter(c -> c.getStatus() == ComplaintStatus.REJECTED).count();
        long pending = total - resolved - rejected;
        long highPriority = all.stream().filter(c -> c.getPriority() == Priority.HIGH).count();
        long overdue = all.stream().filter(complaintService::isOverdue).count();
        long escalated = all.stream().filter(Complaint::isEscalated).count();

        double avgHours = all.stream()
                .filter(c -> c.getStatus() == ComplaintStatus.RESOLVED && c.getResolvedAt() != null && c.getCreatedAt() != null)
                .mapToLong(c -> Math.max(1, Duration.between(c.getCreatedAt(), c.getResolvedAt()).toHours()))
                .average()
                .orElse(0.0);
        avgHours = Math.round(avgHours * 10.0) / 10.0;

        List<AnalyticsResponse.DepartmentStat> byDept = departmentRepository.findAllByOrderByIdAsc().stream()
                .map(d -> {
                    long deptTotal = all.stream().filter(c -> c.getDepartment().getId().equals(d.getId())).count();
                    long deptResolved = all.stream()
                            .filter(c -> c.getDepartment().getId().equals(d.getId()) && c.getStatus() == ComplaintStatus.RESOLVED)
                            .count();
                    long deptPending = all.stream()
                            .filter(c -> c.getDepartment().getId().equals(d.getId())
                                    && c.getStatus() != ComplaintStatus.RESOLVED
                                    && c.getStatus() != ComplaintStatus.REJECTED)
                            .count();
                    double rate = deptTotal == 0 ? 0.0 : Math.round((deptResolved * 1000.0) / deptTotal) / 10.0;
                    return new AnalyticsResponse.DepartmentStat(d.getId(), d.getName(), deptTotal, deptResolved, deptPending, rate);
                })
                .toList();

        List<AnalyticsResponse.PriorityStat> byPriority = List.of(
                new AnalyticsResponse.PriorityStat("HIGH", complaintRepository.countByPriority(Priority.HIGH)),
                new AnalyticsResponse.PriorityStat("MEDIUM", complaintRepository.countByPriority(Priority.MEDIUM)),
                new AnalyticsResponse.PriorityStat("LOW", complaintRepository.countByPriority(Priority.LOW))
        );

        DateTimeFormatter monthFmt = DateTimeFormatter.ofPattern("yyyy-MM");
        Map<String, long[]> monthBuckets = new TreeMap<>();
        for (Complaint c : all) {
            String key = c.getCreatedAt().format(monthFmt);
            long[] counts = monthBuckets.computeIfAbsent(key, k -> new long[2]);
            counts[0]++;
            if (c.getStatus() == ComplaintStatus.RESOLVED) {
                counts[1]++;
            }
        }
        List<AnalyticsResponse.MonthlyStat> monthlyStats = monthBuckets.entrySet().stream()
                .map(e -> new AnalyticsResponse.MonthlyStat(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();

        List<AnalyticsResponse.OfficerWorkloadStat> officerWorkload = officerRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(o -> new AnalyticsResponse.OfficerWorkloadStat(
                        o.getId(),
                        o.getUser().getFullName(),
                        o.getDepartment().getName(),
                        complaintRepository.countActiveByOfficerId(o.getId()),
                        complaintRepository.countByAssignedOfficerIdAndStatus(o.getId(), ComplaintStatus.RESOLVED),
                        complaintRepository.countByAssignedOfficerId(o.getId())
                ))
                .toList();

        List<ComplaintFeedback> allFeedbacks = feedbackRepository.findAll();
        long totalFb = allFeedbacks.size();
        double avgRating = allFeedbacks.stream().mapToInt(ComplaintFeedback::getRating).average().orElse(0.0);
        avgRating = Math.round(avgRating * 10.0) / 10.0;
        long confirmedResolved = allFeedbacks.stream().filter(ComplaintFeedback::isIssueResolved).count();
        long reopened = allFeedbacks.stream().filter(ComplaintFeedback::isReopenRequested).count();

        AnalyticsResponse.FeedbackSummaryStat fbStats = new AnalyticsResponse.FeedbackSummaryStat(
                totalFb, avgRating, confirmedResolved, reopened
        );

        return new AnalyticsResponse(
                total, resolved, pending, rejected,
                highPriority, overdue, escalated, avgHours,
                byDept, byPriority, monthlyStats, officerWorkload, fbStats
        );
    }

    public String exportComplaintsCsv() {
        List<Complaint> complaints = complaintRepository.findAll();
        StringBuilder sb = new StringBuilder();
        sb.append("Complaint ID,Title,Department,Category,Priority,Status,Escalated,Location,Citizen Name,Assigned Officer,Submitted At,Expected Resolution Date\n");
        for (Complaint c : complaints) {
            sb.append(csvEscape(c.getComplaintCode())).append(',')
              .append(csvEscape(c.getTitle())).append(',')
              .append(csvEscape(c.getDepartment().getName())).append(',')
              .append(csvEscape(c.getCategory())).append(',')
              .append(csvEscape(c.getPriority().name())).append(',')
              .append(csvEscape(c.getStatus().name())).append(',')
              .append(csvEscape(c.isEscalated() ? "Level " + c.getEscalationLevel() : "No")).append(',')
              .append(csvEscape(c.getLocation())).append(',')
              .append(csvEscape(c.getCitizen().getFullName())).append(',')
              .append(csvEscape(c.getAssignedOfficer() != null ? c.getAssignedOfficer().getUser().getFullName() : "Unassigned")).append(',')
              .append(csvEscape(c.getCreatedAt().toString())).append(',')
              .append(csvEscape(c.getExpectedResolutionDate() != null ? c.getExpectedResolutionDate().toString() : ""))
              .append('\n');
        }
        return sb.toString();
    }

    private String csvEscape(String value) {
        if (value == null) return "\"\"";
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }

    private OfficerDto toOfficerDto(Officer o) {
        return new OfficerDto(
                o.getId(),
                o.getUser().getId(),
                o.getUser().getFullName(),
                o.getUser().getEmail(),
                o.getUser().getMobileNumber(),
                o.getDepartment().getId(),
                o.getDepartment().getName(),
                o.getDesignation(),
                o.getEmployeeCode(),
                o.isActive()
        );
    }
}

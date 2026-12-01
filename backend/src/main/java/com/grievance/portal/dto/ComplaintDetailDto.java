package com.grievance.portal.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record ComplaintDetailDto(
    Long id,
    String complaintCode,
    String title,
    String description,
    String category,
    String location,
    Long departmentId,
    String departmentName,
    Long citizenId,
    String citizenName,
    String citizenEmail,
    String citizenMobile,
    Long assignedOfficerId,
    String assignedOfficerName,
    String assignedOfficerDesignation,
    LocalDateTime assignedAt,
    String assignmentType,
    String priority,
    String status,
    String aiSuggestedDepartment,
    String aiSummary,
    String aiKeywords,
    String aiReason,
    Integer aiConfidence,
    String aiClassificationMode,
    LocalDate expectedResolutionDate,
    boolean overdue,
    boolean escalated,
    int escalationLevel,
    String escalatedTo,
    LocalDateTime escalatedAt,
    String escalationReason,
    String latestRemark,
    String resolutionDetails,
    LocalDateTime createdAt,
    LocalDateTime updatedAt,
    LocalDateTime resolvedAt,
    List<String> resolutionRecommendations,
    List<AttachmentDto> attachments,
    List<StatusHistoryDto> statusHistory,
    List<RemarkDto> remarks,
    List<EscalationDto> escalations,
    List<FeedbackDto> feedbacks,
    List<AuditLogDto> auditLogs
) {
    public record AttachmentDto(Long id, String attachmentType, String originalFilename, String contentType, Long fileSize, LocalDateTime uploadedAt) {}
    public record StatusHistoryDto(Long id, String status, String remarks, String updatedByName, LocalDateTime updatedAt) {}
    public record RemarkDto(Long id, String authorName, String authorRole, String remarkText, LocalDateTime createdAt) {}
    public record EscalationDto(Long id, int escalationLevel, String escalatedTo, String reason, String escalatedByName, LocalDateTime escalatedAt) {}
    public record FeedbackDto(Long id, int rating, boolean issueResolved, boolean reopenRequested, String comments, LocalDateTime createdAt) {}
    public record AuditLogDto(Long id, String eventType, String actorName, String actorRole, String details, LocalDateTime createdAt) {}
}

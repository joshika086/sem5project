package com.grievance.portal.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Public-safe complaint tracking view. Intentionally omits citizen PII and private attachments.
 */
public record ComplaintTrackDto(
    String complaintCode,
    String title,
    String departmentName,
    String category,
    String assignedOfficerName,
    String status,
    String priority,
    LocalDate expectedResolutionDate,
    String latestRemark,
    LocalDateTime submittedAt,
    LocalDateTime updatedAt,
    List<TrackStepDto> statusHistory
) {
    public record TrackStepDto(String status, String remarks, LocalDateTime updatedAt) {}
}

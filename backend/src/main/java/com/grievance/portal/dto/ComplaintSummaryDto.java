package com.grievance.portal.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record ComplaintSummaryDto(
    Long id,
    String complaintCode,
    String title,
    String category,
    String location,
    Long departmentId,
    String departmentName,
    String assignedOfficerName,
    String assignmentType,
    String priority,
    String status,
    LocalDate expectedResolutionDate,
    boolean overdue,
    boolean escalated,
    int escalationLevel,
    String latestRemark,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {}

package com.grievance.portal.dto;

import java.time.LocalDateTime;

public record NotificationDto(
    Long id,
    Long complaintId,
    String complaintCode,
    String title,
    String description,
    boolean read,
    LocalDateTime createdAt
) {}

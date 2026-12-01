package com.grievance.portal.dto;

import java.time.LocalDateTime;

public record UserSummaryDto(
    Long id,
    String fullName,
    String email,
    String mobileNumber,
    String role,
    boolean active,
    long totalComplaints,
    LocalDateTime createdAt
) {}

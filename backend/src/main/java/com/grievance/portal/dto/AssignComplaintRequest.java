package com.grievance.portal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record AssignComplaintRequest(
    @NotNull(message = "Officer ID is required")
    Long officerId,
    String remarks
) {}

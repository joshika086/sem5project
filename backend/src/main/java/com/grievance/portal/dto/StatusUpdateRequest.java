package com.grievance.portal.dto;

import jakarta.validation.constraints.NotBlank;

public record StatusUpdateRequest(
    @NotBlank(message = "Status is required")
    String status,
    String remarks,
    String resolutionDetails,
    Boolean requestAdditionalInfo
) {}

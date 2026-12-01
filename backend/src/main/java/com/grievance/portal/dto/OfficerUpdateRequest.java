package com.grievance.portal.dto;

import jakarta.validation.constraints.NotNull;

public record OfficerUpdateRequest(
    @NotNull(message = "Department is required")
    Long departmentId,
    String designation,
    Boolean active
) {}

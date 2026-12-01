package com.grievance.portal.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DepartmentRequest(
    @NotBlank(message = "Department name is required")
    @Size(max = 150)
    String name,

    @NotBlank(message = "Department code is required")
    @Size(max = 30)
    String code,

    @Size(max = 500)
    String description,

    String contactEmail,
    String contactPhone,

    @Min(value = 1, message = "SLA days must be at least 1")
    Integer slaDays,

    Boolean active
) {}

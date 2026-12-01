package com.grievance.portal.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.List;

public record DuplicateCheckRequest(
    @NotBlank(message = "Description is required")
    String description,
    String title,
    String location,
    Long departmentId
) {}

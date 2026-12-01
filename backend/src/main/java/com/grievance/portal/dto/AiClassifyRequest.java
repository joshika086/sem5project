package com.grievance.portal.dto;

import jakarta.validation.constraints.NotBlank;

public record AiClassifyRequest(
    @NotBlank(message = "Description is required for AI classification")
    String description,
    String location
) {}

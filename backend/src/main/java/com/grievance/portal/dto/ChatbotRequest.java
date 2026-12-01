package com.grievance.portal.dto;

import jakarta.validation.constraints.NotBlank;

public record ChatbotRequest(
    @NotBlank(message = "Message is required")
    String message
) {}

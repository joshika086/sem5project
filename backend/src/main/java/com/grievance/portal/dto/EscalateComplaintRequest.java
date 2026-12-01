package com.grievance.portal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EscalateComplaintRequest(
    @NotBlank(message = "Higher authority target is required")
    @Size(max = 150)
    String escalatedTo,

    @NotBlank(message = "Escalation reason is required")
    @Size(max = 600)
    String reason
) {}

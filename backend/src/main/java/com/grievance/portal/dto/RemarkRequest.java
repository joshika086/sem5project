package com.grievance.portal.dto;

import jakarta.validation.constraints.NotBlank;

public record RemarkRequest(
    @NotBlank(message = "Remark text is required")
    String remarkText
) {}

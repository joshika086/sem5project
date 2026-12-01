package com.grievance.portal.dto;

import java.util.List;

public record AiClassifyResponse(
    Long departmentId,
    String departmentName,
    String category,
    String priority,
    String suggestedTitle,
    String summary,
    List<String> detectedKeywords,
    String selectionReason,
    Integer confidenceScore,
    String mode,
    String modeLabel
) {}

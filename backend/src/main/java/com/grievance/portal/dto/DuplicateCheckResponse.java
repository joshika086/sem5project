package com.grievance.portal.dto;

import java.util.List;

public record DuplicateCheckResponse(
    boolean duplicateFound,
    String message,
    List<DuplicateMatchDto> matches
) {
    public record DuplicateMatchDto(
        String complaintCode,
        String title,
        String departmentName,
        String location,
        String status,
        boolean ownComplaint,
        int similarityPercent
    ) {}
}

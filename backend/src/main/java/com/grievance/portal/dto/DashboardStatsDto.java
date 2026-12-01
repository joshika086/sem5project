package com.grievance.portal.dto;

public record DashboardStatsDto(
    long totalComplaints,
    long submittedComplaints,
    long pendingComplaints,
    long inProgressComplaints,
    long resolvedComplaints,
    long rejectedComplaints
) {}

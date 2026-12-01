package com.grievance.portal.dto;

import java.util.List;

public record AnalyticsResponse(
    long totalComplaints,
    long resolvedComplaints,
    long pendingComplaints,
    long rejectedComplaints,
    long highPriorityComplaints,
    long overdueComplaints,
    long escalatedComplaints,
    double averageResolutionHours,
    List<DepartmentStat> byDepartment,
    List<PriorityStat> byPriority,
    List<MonthlyStat> monthlyStats,
    List<OfficerWorkloadStat> officerWorkload,
    FeedbackSummaryStat feedbackStats
) {
    public record DepartmentStat(Long departmentId, String departmentName, long total, long resolved, long pending, double resolutionRate) {}
    public record PriorityStat(String priority, long count) {}
    public record MonthlyStat(String month, long total, long resolved) {}
    public record OfficerWorkloadStat(Long officerId, String officerName, String departmentName, long activeComplaints, long resolvedComplaints, long totalAssigned) {}
    public record FeedbackSummaryStat(long totalFeedbacks, double averageRating, long confirmedResolvedCount, long reopenedCount) {}
}

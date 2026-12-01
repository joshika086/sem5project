package com.grievance.portal.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record FeedbackRequest(
    @Min(value = 1, message = "Rating must be between 1 and 5")
    @Max(value = 5, message = "Rating must be between 1 and 5")
    int rating,

    boolean issueResolved,

    boolean reopenRequested,

    @Size(max = 1000, message = "Comments cannot exceed 1000 characters")
    String comments
) {}

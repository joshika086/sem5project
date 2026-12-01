package com.grievance.portal.dto;

public record DepartmentDto(
    Long id,
    String name,
    String code,
    String description,
    String contactEmail,
    String contactPhone,
    Integer slaDays,
    boolean active,
    long totalComplaints,
    long resolvedComplaints
) {}

package com.grievance.portal.dto;

public record UserProfileDto(
    Long id,
    String fullName,
    String email,
    String mobileNumber,
    String role,
    boolean active,
    Long departmentId,
    String departmentName,
    String designation,
    String employeeCode
) {}

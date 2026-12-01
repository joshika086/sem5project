package com.grievance.portal.dto;

public record OfficerDto(
    Long id,
    Long userId,
    String fullName,
    String email,
    String mobileNumber,
    Long departmentId,
    String departmentName,
    String designation,
    String employeeCode,
    boolean active
) {}

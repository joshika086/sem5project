package com.grievance.portal.dto;

public record AuthResponse(
    String token,
    String tokenType,
    UserProfileDto user
) {}

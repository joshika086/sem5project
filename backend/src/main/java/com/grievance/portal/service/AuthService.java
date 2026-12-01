package com.grievance.portal.service;

import com.grievance.portal.dto.*;
import com.grievance.portal.entity.Officer;
import com.grievance.portal.entity.Role;
import com.grievance.portal.entity.User;
import com.grievance.portal.exception.BadRequestException;
import com.grievance.portal.exception.DuplicateResourceException;
import com.grievance.portal.exception.ResourceNotFoundException;
import com.grievance.portal.exception.UnauthorizedException;
import com.grievance.portal.repository.OfficerRepository;
import com.grievance.portal.repository.UserRepository;
import com.grievance.portal.security.JwtTokenProvider;
import com.grievance.portal.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final OfficerRepository officerRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthService(UserRepository userRepository,
                       OfficerRepository officerRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtTokenProvider jwtTokenProvider) {
        this.userRepository = userRepository;
        this.officerRepository = officerRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (!req.password().equals(req.confirmPassword())) {
            throw new BadRequestException("Password and Confirm Password do not match.");
        }
        String normalizedEmail = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An account with this email address already exists.");
        }

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setMobileNumber(req.mobileNumber().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(Role.CITIZEN);
        user.setActive(true);
        user = userRepository.save(user);

        UserPrincipal principal = new UserPrincipal(user);
        String token = jwtTokenProvider.generateToken(principal, false);
        return new AuthResponse(token, "Bearer", toUserProfileDto(user));
    }

    public AuthResponse login(LoginRequest req) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.email().trim().toLowerCase(), req.password())
        );

        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));

        if (req.expectedRole() != null && !req.expectedRole().isBlank()) {
            String expected = req.expectedRole().trim().toUpperCase();
            if (!user.getRole().name().equals(expected)) {
                throw new UnauthorizedException(
                        "This login portal is for " + expected + " accounts. Please use the correct login tab for your role."
                );
            }
        }

        String token = jwtTokenProvider.generateToken(principal, req.rememberMe());
        return new AuthResponse(token, "Bearer", toUserProfileDto(user));
    }

    public UserProfileDto getProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return toUserProfileDto(user);
    }

    @Transactional
    public UserProfileDto updateProfile(Long userId, ProfileUpdateRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        user.setFullName(req.fullName().trim());
        user.setMobileNumber(req.mobileNumber().trim());
        user = userRepository.save(user);
        return toUserProfileDto(user);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Current password is incorrect.");
        }
        if (!req.newPassword().equals(req.confirmPassword())) {
            throw new BadRequestException("New password and confirm password do not match.");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
    }

    public String forgotPassword(ForgotPasswordRequest req) {
        // Never leak whether an account exists and never claim an email was sent without SMTP configured.
        return "If an account matches " + req.email().trim().toLowerCase()
                + ", please contact your portal administrator or use your registered account credentials. "
                + "(Automated email reset requires an SMTP mail server configuration.)";
    }

    public UserProfileDto toUserProfileDto(User user) {
        Long departmentId = null;
        String departmentName = null;
        String designation = null;
        String employeeCode = null;
        if (user.getRole() == Role.OFFICER) {
            Officer officer = officerRepository.findByUserId(user.getId()).orElse(null);
            if (officer != null) {
                departmentId = officer.getDepartment().getId();
                departmentName = officer.getDepartment().getName();
                designation = officer.getDesignation();
                employeeCode = officer.getEmployeeCode();
            }
        }
        return new UserProfileDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getMobileNumber(),
                user.getRole().name(),
                user.isActive(),
                departmentId,
                departmentName,
                designation,
                employeeCode
        );
    }
}

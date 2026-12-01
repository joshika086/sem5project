package com.grievance.portal.controller;

import com.grievance.portal.dto.*;
import com.grievance.portal.exception.BadRequestException;
import com.grievance.portal.security.UserPrincipal;
import com.grievance.portal.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;

    public ComplaintController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<ComplaintDetailDto> submitComplaint(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("title") String title,
            @RequestParam("description") String description,
            @RequestParam("departmentId") Long departmentId,
            @RequestParam(value = "category", required = false) String category,
            @RequestParam("location") String location,
            @RequestParam(value = "priority", required = false, defaultValue = "MEDIUM") String priority,
            @RequestParam(value = "aiSuggestedDepartment", required = false) String aiSuggestedDepartment,
            @RequestParam(value = "aiSummary", required = false) String aiSummary,
            @RequestParam(value = "aiKeywords", required = false) String aiKeywords,
            @RequestParam(value = "aiReason", required = false) String aiReason,
            @RequestParam(value = "aiConfidence", required = false) Integer aiConfidence,
            @RequestParam(value = "aiClassificationMode", required = false) String aiClassificationMode,
            @RequestParam(value = "file", required = false) MultipartFile file) {

        if (title == null || title.isBlank()) {
            throw new BadRequestException("Complaint title is required.");
        }
        if (description == null || description.trim().length() < 10) {
            throw new BadRequestException("Please provide a detailed complaint description (at least 10 characters).");
        }
        if (location == null || location.isBlank()) {
            throw new BadRequestException("Location is required.");
        }

        ComplaintDetailDto created = complaintService.createComplaint(
                principal.getId(), title, description, departmentId, category, location,
                priority, aiSuggestedDepartment, aiSummary, aiKeywords, aiReason, aiConfidence,
                aiClassificationMode, file
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/stats")
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<DashboardStatsDto> getCitizenStats(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(complaintService.getCitizenStats(principal.getId()));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<List<ComplaintSummaryDto>> getMyComplaints(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "search", required = false) String search) {
        return ResponseEntity.ok(complaintService.getCitizenComplaints(principal.getId(), status, search));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ComplaintDetailDto> getComplaintDetail(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(complaintService.getComplaintDetail(principal.getId(), principal.getRole(), id));
    }

    @PostMapping("/{id}/remarks")
    public ResponseEntity<ComplaintDetailDto> addRemark(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody RemarkRequest req) {
        return ResponseEntity.ok(complaintService.addRemark(principal.getId(), principal.getRole(), id, req.remarkText()));
    }

    @PostMapping("/{id}/feedback")
    @PreAuthorize("hasRole('CITIZEN')")
    public ResponseEntity<ComplaintDetailDto> submitFeedback(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody FeedbackRequest req) {
        return ResponseEntity.ok(complaintService.submitFeedback(principal.getId(), id, req));
    }
}

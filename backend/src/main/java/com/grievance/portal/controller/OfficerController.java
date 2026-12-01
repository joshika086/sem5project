package com.grievance.portal.controller;

import com.grievance.portal.dto.ComplaintDetailDto;
import com.grievance.portal.dto.ComplaintSummaryDto;
import com.grievance.portal.dto.DashboardStatsDto;
import com.grievance.portal.dto.StatusUpdateRequest;
import com.grievance.portal.security.UserPrincipal;
import com.grievance.portal.service.OfficerService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/officer")
@PreAuthorize("hasRole('OFFICER')")
public class OfficerController {

    private final OfficerService officerService;

    public OfficerController(OfficerService officerService) {
        this.officerService = officerService;
    }

    @GetMapping("/stats")
    public ResponseEntity<DashboardStatsDto> getStats(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(officerService.getOfficerStats(principal.getId()));
    }

    @GetMapping("/complaints")
    public ResponseEntity<List<ComplaintSummaryDto>> getComplaints(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "search", required = false) String search) {
        return ResponseEntity.ok(officerService.getOfficerComplaints(principal.getId(), status, search));
    }

    @PutMapping("/complaints/{id}/status")
    public ResponseEntity<ComplaintDetailDto> updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest req) {
        return ResponseEntity.ok(officerService.updateComplaintStatus(principal.getId(), id, req, null));
    }

    @PostMapping(value = "/complaints/{id}/update", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ComplaintDetailDto> updateStatusWithProof(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestParam("status") String status,
            @RequestParam(value = "remarks", required = false) String remarks,
            @RequestParam(value = "resolutionDetails", required = false) String resolutionDetails,
            @RequestParam(value = "requestAdditionalInfo", required = false, defaultValue = "false") Boolean requestAdditionalInfo,
            @RequestParam(value = "proofFile", required = false) MultipartFile proofFile) {
        StatusUpdateRequest req = new StatusUpdateRequest(status, remarks, resolutionDetails, requestAdditionalInfo);
        return ResponseEntity.ok(officerService.updateComplaintStatus(principal.getId(), id, req, proofFile));
    }
}

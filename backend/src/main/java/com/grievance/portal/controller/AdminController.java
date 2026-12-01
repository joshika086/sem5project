package com.grievance.portal.controller;

import com.grievance.portal.dto.*;
import com.grievance.portal.security.UserPrincipal;
import com.grievance.portal.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/stats")
    public ResponseEntity<DashboardStatsDto> getStats() {
        return ResponseEntity.ok(adminService.getAdminStats());
    }

    @GetMapping("/complaints")
    public ResponseEntity<List<ComplaintSummaryDto>> getAllComplaints(
            @RequestParam(value = "departmentId", required = false) Long departmentId,
            @RequestParam(value = "priority", required = false) String priority,
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "search", required = false) String search,
            @RequestParam(value = "overdueOnly", required = false) Boolean overdueOnly) {
        return ResponseEntity.ok(adminService.getAllComplaints(departmentId, priority, status, search, overdueOnly));
    }

    @PutMapping("/complaints/{id}/assign")
    public ResponseEntity<ComplaintDetailDto> assignComplaint(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody AssignComplaintRequest req) {
        return ResponseEntity.ok(adminService.assignComplaint(principal.getId(), id, req));
    }

    @PutMapping("/complaints/{id}/status")
    public ResponseEntity<ComplaintDetailDto> updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody StatusUpdateRequest req) {
        return ResponseEntity.ok(adminService.updateComplaintStatus(principal.getId(), id, req));
    }

    @PostMapping("/complaints/{id}/escalate")
    public ResponseEntity<ComplaintDetailDto> escalateComplaint(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody EscalateComplaintRequest req) {
        return ResponseEntity.ok(adminService.escalateComplaint(principal.getId(), id, req));
    }

    @PostMapping("/complaints/check-overdue")
    public ResponseEntity<List<ComplaintSummaryDto>> checkOverdue(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(adminService.checkAndNotifyOverdueComplaints(principal.getId()));
    }

    @GetMapping("/departments")
    public ResponseEntity<List<DepartmentDto>> getDepartments() {
        return ResponseEntity.ok(adminService.getAllDepartments());
    }

    @PostMapping("/departments")
    public ResponseEntity<DepartmentDto> createDepartment(@Valid @RequestBody DepartmentRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createDepartment(req));
    }

    @PutMapping("/departments/{id}")
    public ResponseEntity<DepartmentDto> updateDepartment(@PathVariable Long id,
                                                          @Valid @RequestBody DepartmentRequest req) {
        return ResponseEntity.ok(adminService.updateDepartment(id, req));
    }

    @GetMapping("/officers")
    public ResponseEntity<List<OfficerDto>> getOfficers() {
        return ResponseEntity.ok(adminService.getAllOfficers());
    }

    @PostMapping("/officers")
    public ResponseEntity<OfficerDto> createOfficer(@Valid @RequestBody OfficerCreateRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(adminService.createOfficer(req));
    }

    @PutMapping("/officers/{id}")
    public ResponseEntity<OfficerDto> updateOfficer(@PathVariable Long id,
                                                    @Valid @RequestBody OfficerUpdateRequest req) {
        return ResponseEntity.ok(adminService.updateOfficer(id, req));
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserSummaryDto>> getCitizens() {
        return ResponseEntity.ok(adminService.getAllCitizens());
    }

    @PutMapping("/users/{id}/toggle-active")
    public ResponseEntity<UserSummaryDto> toggleCitizenActive(@PathVariable Long id) {
        return ResponseEntity.ok(adminService.toggleCitizenActive(id));
    }

    @GetMapping("/analytics")
    public ResponseEntity<AnalyticsResponse> getAnalytics() {
        return ResponseEntity.ok(adminService.getAnalytics());
    }

    @GetMapping("/reports/csv")
    public ResponseEntity<byte[]> exportCsv() {
        byte[] csvBytes = adminService.exportComplaintsCsv().getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"grievance-report.csv\"")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csvBytes);
    }
}

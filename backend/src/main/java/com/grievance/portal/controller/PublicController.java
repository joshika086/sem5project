package com.grievance.portal.controller;

import com.grievance.portal.dto.ComplaintTrackDto;
import com.grievance.portal.dto.DepartmentDto;
import com.grievance.portal.repository.DepartmentRepository;
import com.grievance.portal.service.ComplaintService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final DepartmentRepository departmentRepository;
    private final ComplaintService complaintService;

    public PublicController(DepartmentRepository departmentRepository,
                            ComplaintService complaintService) {
        this.departmentRepository = departmentRepository;
        this.complaintService = complaintService;
    }

    @GetMapping("/departments")
    public ResponseEntity<List<DepartmentDto>> getActiveDepartments() {
        List<DepartmentDto> list = departmentRepository.findByActiveTrueOrderByIdAsc().stream()
                .map(d -> new DepartmentDto(
                        d.getId(), d.getName(), d.getCode(), d.getDescription(),
                        d.getContactEmail(), d.getContactPhone(), d.getSlaDays(), d.isActive(), 0, 0
                ))
                .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/track/{complaintCode}")
    public ResponseEntity<ComplaintTrackDto> trackComplaint(@PathVariable String complaintCode) {
        return ResponseEntity.ok(complaintService.trackComplaintPublic(complaintCode));
    }
}

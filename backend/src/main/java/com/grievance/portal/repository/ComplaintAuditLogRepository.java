package com.grievance.portal.repository;

import com.grievance.portal.entity.ComplaintAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintAuditLogRepository extends JpaRepository<ComplaintAuditLog, Long> {
    List<ComplaintAuditLog> findByComplaintIdOrderByCreatedAtAsc(Long complaintId);
}

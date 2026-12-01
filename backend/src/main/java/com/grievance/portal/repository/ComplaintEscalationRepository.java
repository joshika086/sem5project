package com.grievance.portal.repository;

import com.grievance.portal.entity.ComplaintEscalation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintEscalationRepository extends JpaRepository<ComplaintEscalation, Long> {
    List<ComplaintEscalation> findByComplaintIdOrderByEscalatedAtAsc(Long complaintId);
}

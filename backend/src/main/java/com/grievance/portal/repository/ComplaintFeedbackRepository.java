package com.grievance.portal.repository;

import com.grievance.portal.entity.ComplaintFeedback;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintFeedbackRepository extends JpaRepository<ComplaintFeedback, Long> {
    List<ComplaintFeedback> findByComplaintIdOrderByCreatedAtDesc(Long complaintId);
}

package com.grievance.portal.repository;

import com.grievance.portal.entity.ComplaintRemark;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintRemarkRepository extends JpaRepository<ComplaintRemark, Long> {
    List<ComplaintRemark> findByComplaintIdOrderByCreatedAtAsc(Long complaintId);
}

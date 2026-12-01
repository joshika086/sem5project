package com.grievance.portal.repository;

import com.grievance.portal.entity.Officer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface OfficerRepository extends JpaRepository<Officer, Long> {
    Optional<Officer> findByUserId(Long userId);
    List<Officer> findByDepartmentIdAndActiveTrue(Long departmentId);
    List<Officer> findAllByOrderByCreatedAtDesc();
    boolean existsByEmployeeCodeIgnoreCase(String employeeCode);
}

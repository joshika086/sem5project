package com.grievance.portal.repository;

import com.grievance.portal.entity.Complaint;
import com.grievance.portal.entity.ComplaintStatus;
import com.grievance.portal.entity.Priority;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    Optional<Complaint> findByComplaintCodeIgnoreCase(String complaintCode);

    List<Complaint> findByCitizenIdOrderByCreatedAtDesc(Long citizenId);

    @Query("SELECT c FROM Complaint c WHERE c.citizen.id = :citizenId " +
           "AND (:status IS NULL OR c.status = :status) " +
           "AND (:search IS NULL OR :search = '' OR LOWER(c.complaintCode) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(c.title) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY c.createdAt DESC")
    List<Complaint> searchCitizenComplaints(@Param("citizenId") Long citizenId,
                                            @Param("status") ComplaintStatus status,
                                            @Param("search") String search);

    @Query("SELECT c FROM Complaint c WHERE " +
           "(:departmentId IS NULL OR c.department.id = :departmentId) " +
           "AND (:priority IS NULL OR c.priority = :priority) " +
           "AND (:status IS NULL OR c.status = :status) " +
           "AND (:search IS NULL OR :search = '' OR LOWER(c.complaintCode) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(c.title) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY c.createdAt DESC")
    List<Complaint> searchAdminComplaints(@Param("departmentId") Long departmentId,
                                          @Param("priority") Priority priority,
                                          @Param("status") ComplaintStatus status,
                                          @Param("search") String search);

    @Query("SELECT c FROM Complaint c WHERE (c.assignedOfficer.id = :officerId OR (c.assignedOfficer IS NULL AND c.department.id = :departmentId)) " +
           "AND (:status IS NULL OR c.status = :status) " +
           "AND (:search IS NULL OR :search = '' OR LOWER(c.complaintCode) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(c.title) LIKE LOWER(CONCAT('%', :search, '%'))) " +
           "ORDER BY c.createdAt DESC")
    List<Complaint> searchOfficerComplaints(@Param("officerId") Long officerId,
                                            @Param("departmentId") Long departmentId,
                                            @Param("status") ComplaintStatus status,
                                            @Param("search") String search);

    @Query("SELECT c FROM Complaint c WHERE c.status NOT IN ('RESOLVED', 'REJECTED') ORDER BY c.createdAt DESC")
    List<Complaint> findActiveComplaintsForDuplicateCheck();

    @Query("SELECT COUNT(c) FROM Complaint c WHERE c.assignedOfficer.id = :officerId AND c.status NOT IN ('RESOLVED', 'REJECTED')")
    long countActiveByOfficerId(@Param("officerId") Long officerId);

    long countByAssignedOfficerId(Long officerId);
    long countByAssignedOfficerIdAndStatus(Long officerId, ComplaintStatus status);

    @Query("SELECT c FROM Complaint c WHERE c.expectedResolutionDate IS NOT NULL AND c.expectedResolutionDate < :today AND c.status NOT IN ('RESOLVED', 'REJECTED')")
    List<Complaint> findOverdueComplaints(@Param("today") LocalDate today);

    long countByCitizenId(Long citizenId);
    long countByCitizenIdAndStatus(Long citizenId, ComplaintStatus status);
    long countByStatus(ComplaintStatus status);
    long countByDepartmentId(Long departmentId);
    long countByDepartmentIdAndStatus(Long departmentId, ComplaintStatus status);
    long countByPriority(Priority priority);

    @Query("SELECT c.complaintCode FROM Complaint c WHERE c.complaintCode LIKE CONCAT(:prefix, '%') ORDER BY c.complaintCode DESC")
    List<String> findComplaintCodesByPrefix(@Param("prefix") String prefix);
}

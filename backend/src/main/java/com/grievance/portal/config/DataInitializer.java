package com.grievance.portal.config;

import com.grievance.portal.entity.*;
import com.grievance.portal.repository.*;
import com.grievance.portal.service.AiService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Seeds default departments, demonstration accounts across all three roles,
 * and 5 realistic scenario complaints (Water, Electricity, Road, Garbage, Hospital).
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final OfficerRepository officerRepository;
    private final ComplaintRepository complaintRepository;
    private final ComplaintStatusHistoryRepository historyRepository;
    private final ComplaintFeedbackRepository feedbackRepository;
    private final ComplaintAuditLogRepository auditLogRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(DepartmentRepository departmentRepository,
                           UserRepository userRepository,
                           OfficerRepository officerRepository,
                           ComplaintRepository complaintRepository,
                           ComplaintStatusHistoryRepository historyRepository,
                           ComplaintFeedbackRepository feedbackRepository,
                           ComplaintAuditLogRepository auditLogRepository,
                           NotificationRepository notificationRepository,
                           PasswordEncoder passwordEncoder) {
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
        this.officerRepository = officerRepository;
        this.complaintRepository = complaintRepository;
        this.historyRepository = historyRepository;
        this.feedbackRepository = feedbackRepository;
        this.auditLogRepository = auditLogRepository;
        this.notificationRepository = notificationRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedDepartments();
        if (userRepository.count() == 0) {
            seedDemoUsersAndSampleComplaints();
        }
    }

    private void seedDepartments() {
        List<Department> defaults = List.of(
                createDept("Electricity Department", "ELEC", "Power outages, street lights, transformers, billing, and electrical safety.", "electricity@grievance.gov.in", "1800-110-101", 3),
                createDept("Water Supply Department", "WATER", "Drinking water shortage, pipeline leakage, contamination, and water pressure.", "water@grievance.gov.in", "1800-110-102", 3),
                createDept("Roads and Transportation Department", "ROADS", "Potholes, damaged roads, traffic signals, public transit, and signage.", "roads@grievance.gov.in", "1800-110-103", 7),
                createDept("Health Department", "HEALTH", "Public hospitals, clinics, sanitation hygiene, vector control, and medical supplies.", "health@grievance.gov.in", "1800-110-104", 2),
                createDept("Education Department", "EDU", "Government schools, classroom infrastructure, teacher availability, and scholarships.", "education@grievance.gov.in", "1800-110-105", 7),
                createDept("Sanitation Department", "SANIT", "Garbage collection, drainage blockage, street sweeping, and waste disposal.", "sanitation@grievance.gov.in", "1800-110-106", 3),
                createDept("Police Department", "POLICE", "Public safety, neighborhood patrolling, traffic violations, and civic security.", "police@grievance.gov.in", "1800-110-107", 2),
                createDept("Municipal Corporation", "MUNI", "Building permits, civic parks, birth/death certificates, and property tax.", "municipal@grievance.gov.in", "1800-110-108", 7),
                createDept("Other Departments", "OTHER", "General public grievances and inter-departmental civic issues.", "support@grievance.gov.in", "1800-110-109", 10)
        );
        for (Department d : defaults) {
            if (!departmentRepository.existsByNameIgnoreCase(d.getName())) {
                departmentRepository.save(d);
            }
        }
    }

    private Department createDept(String name, String code, String desc, String email, String phone, int slaDays) {
        Department d = new Department();
        d.setName(name);
        d.setCode(code);
        d.setDescription(desc);
        d.setContactEmail(email);
        d.setContactPhone(phone);
        d.setSlaDays(slaDays);
        d.setActive(true);
        return d;
    }

    private void seedDemoUsersAndSampleComplaints() {
        User admin = new User();
        admin.setFullName("Portal Administrator");
        admin.setEmail("admin@grievance.gov.in");
        admin.setMobileNumber("9800000001");
        admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
        admin.setRole(Role.ADMIN);
        admin.setActive(true);
        admin = userRepository.save(admin);

        User citizen = new User();
        citizen.setFullName("Aarav Sharma");
        citizen.setEmail("citizen@example.com");
        citizen.setMobileNumber("9876543210");
        citizen.setPasswordHash(passwordEncoder.encode("Citizen@123"));
        citizen.setRole(Role.CITIZEN);
        citizen.setActive(true);
        citizen = userRepository.save(citizen);

        Department waterDept = departmentRepository.findByCodeIgnoreCase("WATER").orElseThrow();
        Department elecDept = departmentRepository.findByCodeIgnoreCase("ELEC").orElseThrow();
        Department roadsDept = departmentRepository.findByCodeIgnoreCase("ROADS").orElseThrow();
        Department sanitDept = departmentRepository.findByCodeIgnoreCase("SANIT").orElseThrow();
        Department healthDept = departmentRepository.findByCodeIgnoreCase("HEALTH").orElseThrow();

        Officer waterOfficer = createOfficer("Priya Nair", "officer.water@grievance.gov.in", "9800000010", "Officer@123", waterDept, "Assistant Water Engineer", "EMP-WAT-101");
        Officer elecOfficer = createOfficer("Meera Kulkarni", "officer.elec@grievance.gov.in", "9800000012", "Officer@123", elecDept, "Junior Electrical Engineer", "EMP-ELC-103");
        Officer roadsOfficer = createOfficer("Rajesh Verma", "officer.roads@grievance.gov.in", "9800000011", "Officer@123", roadsDept, "Senior Road Inspector", "EMP-RDS-102");
        Officer sanitOfficer = createOfficer("Vikram Patel", "officer.sanit@grievance.gov.in", "9800000013", "Officer@123", sanitDept, "Sanitation Supervisor", "EMP-SAN-104");
        Officer healthOfficer = createOfficer("Dr. Ananya Rao", "officer.health@grievance.gov.in", "9800000014", "Officer@123", healthDept, "District Health Officer", "EMP-HLT-105");

        // Scenario 1: Water Supply Complaint (In Progress)
        Complaint c1 = createSampleComplaint(
                "GRV20260001", citizen, waterDept, waterOfficer, "AUTOMATIC",
                "Drinking Water Supply Disruption on MG Road",
                "There is no drinking water supply in our street on MG Road Sector 4 for the last three days.",
                "Water Supply Issue", "MG Road, Sector 4", Priority.HIGH, ComplaintStatus.IN_PROGRESS,
                "water, drinking, supply", "Matched domain keywords (water, drinking, supply) to Water Supply Department.",
                LocalDate.now().plusDays(1),
                "Inspection team dispatched to check main distribution valve.", null,
                LocalDateTime.now().minusDays(2), null
        );
        saveHistory(c1, ComplaintStatus.SUBMITTED, "Complaint registered by citizen.", citizen, LocalDateTime.now().minusDays(2));
        saveHistory(c1, ComplaintStatus.ASSIGNED, "Auto-assigned to Priya Nair (Water Supply Department).", null, LocalDateTime.now().minusDays(2));
        saveHistory(c1, ComplaintStatus.IN_PROGRESS, "Inspection team dispatched to check main distribution valve.", waterOfficer.getUser(), LocalDateTime.now().minusHours(6));
        saveAudit(c1, "COMPLAINT_SUBMITTED", citizen.getFullName(), "CITIZEN", "Submitted water supply disruption complaint.", LocalDateTime.now().minusDays(2));
        saveAudit(c1, "AI_DEPARTMENT_RECOMMENDATION", "Grievance AI Assistant", "SYSTEM", "Recommended Water Supply Department via keywords (water, drinking, supply).", LocalDateTime.now().minusDays(2));
        saveAudit(c1, "OFFICER_ASSIGNED", "Auto-Assignment Engine", "SYSTEM", "Assigned to Priya Nair based on workload.", LocalDateTime.now().minusDays(2));
        saveAudit(c1, "STATUS_CHANGED", waterOfficer.getUser().getFullName(), "OFFICER", "Status moved to IN_PROGRESS.", LocalDateTime.now().minusHours(6));

        // Scenario 2: Electricity Interruption (Overdue SLA demo for escalation testing)
        Complaint c2 = createSampleComplaint(
                "GRV20260002", citizen, elecDept, elecOfficer, "AUTOMATIC",
                "Frequent Power Outage & Transformer Sparking",
                "Our neighborhood has experienced repeated power outage and transformer sparking for 48 hours.",
                "Power & Electrical Issue", "Nehru Nagar, Block C", Priority.HIGH, ComplaintStatus.ASSIGNED,
                "power, outage, transformer, spark", "Matched domain keywords (power, outage, transformer) to Electricity Department.",
                LocalDate.now().minusDays(1),
                "Pending technician crew availability from substation.", null,
                LocalDateTime.now().minusDays(3), null
        );
        saveHistory(c2, ComplaintStatus.SUBMITTED, "Complaint registered by citizen.", citizen, LocalDateTime.now().minusDays(3));
        saveHistory(c2, ComplaintStatus.ASSIGNED, "Auto-assigned to Meera Kulkarni (Electricity Department).", null, LocalDateTime.now().minusDays(3));
        saveAudit(c2, "COMPLAINT_SUBMITTED", citizen.getFullName(), "CITIZEN", "Submitted power outage & transformer sparking complaint.", LocalDateTime.now().minusDays(3));
        saveAudit(c2, "OFFICER_ASSIGNED", "Auto-Assignment Engine", "SYSTEM", "Assigned to Meera Kulkarni.", LocalDateTime.now().minusDays(3));

        // Scenario 3: Road Damage (Resolved + Citizen Feedback)
        Complaint c3 = createSampleComplaint(
                "GRV20260003", citizen, roadsDept, roadsOfficer, "AUTOMATIC",
                "Large Potholes Near Government High School",
                "There are large potholes on the main road near our school causing traffic congestion and safety risks.",
                "Road Damage", "Station Road, Near Govt High School", Priority.MEDIUM, ComplaintStatus.RESOLVED,
                "potholes, road", "Matched domain keywords (potholes, road) to Roads and Transportation Department.",
                LocalDate.now().minusDays(1),
                "Potholes patched and resurfaced with cold-mix asphalt.",
                "Road repair crew completed resurfacing of the 40-meter damaged stretch.",
                LocalDateTime.now().minusDays(5), LocalDateTime.now().minusHours(10)
        );
        saveHistory(c3, ComplaintStatus.SUBMITTED, "Complaint registered by citizen.", citizen, LocalDateTime.now().minusDays(5));
        saveHistory(c3, ComplaintStatus.ASSIGNED, "Assigned to Rajesh Verma.", admin, LocalDateTime.now().minusDays(4));
        saveHistory(c3, ComplaintStatus.IN_PROGRESS, "Road maintenance crew scheduled.", roadsOfficer.getUser(), LocalDateTime.now().minusDays(2));
        saveHistory(c3, ComplaintStatus.RESOLVED, "Potholes patched and resurfaced with cold-mix asphalt.", roadsOfficer.getUser(), LocalDateTime.now().minusHours(10));
        saveAudit(c3, "COMPLAINT_SUBMITTED", citizen.getFullName(), "CITIZEN", "Submitted road damage complaint.", LocalDateTime.now().minusDays(5));
        saveAudit(c3, "RESOLUTION_RECORDED", roadsOfficer.getUser().getFullName(), "OFFICER", "Resurfaced 40-meter stretch.", LocalDateTime.now().minusHours(10));

        ComplaintFeedback fb = new ComplaintFeedback();
        fb.setComplaint(c3);
        fb.setCitizen(citizen);
        fb.setRating(5);
        fb.setIssueResolved(true);
        fb.setReopenRequested(false);
        fb.setComments("Road repaired quickly and traffic is smooth now.");
        fb.setCreatedAt(LocalDateTime.now().minusHours(4));
        feedbackRepository.save(fb);
        saveAudit(c3, "CITIZEN_FEEDBACK", citizen.getFullName(), "CITIZEN", "Rated 5/5 stars. Issue confirmed resolved.", LocalDateTime.now().minusHours(4));

        // Scenario 4: Garbage Collection Issue (Sanitation Department)
        Complaint c4 = createSampleComplaint(
                "GRV20260004", citizen, sanitDept, sanitOfficer, "AUTOMATIC",
                "Uncollected Garbage Overflow Near Market",
                "Garbage bins have not been cleared for four days causing foul smell and blocked drainage.",
                "Sanitation & Waste Management", "Main Market Ward 7", Priority.MEDIUM, ComplaintStatus.ASSIGNED,
                "garbage, drainage, foul smell", "Matched domain keywords (garbage, drainage) to Sanitation Department.",
                LocalDate.now().plusDays(2),
                "Assigned to Sanitation Supervisor for morning collection route.", null,
                LocalDateTime.now().minusDays(1), null
        );
        saveHistory(c4, ComplaintStatus.SUBMITTED, "Complaint registered by citizen.", citizen, LocalDateTime.now().minusDays(1));
        saveHistory(c4, ComplaintStatus.ASSIGNED, "Auto-assigned to Vikram Patel (Sanitation Department).", null, LocalDateTime.now().minusDays(1));
        saveAudit(c4, "COMPLAINT_SUBMITTED", citizen.getFullName(), "CITIZEN", "Submitted garbage collection complaint.", LocalDateTime.now().minusDays(1));

        // Scenario 5: Hospital-Related Complaint (Health Department)
        Complaint c5 = createSampleComplaint(
                "GRV20260005", citizen, healthDept, healthOfficer, "AUTOMATIC",
                "Shortage of Essential Medicines at Ward Clinic",
                "The government clinic and hospital dispensary has been out of essential fever medicines for two days.",
                "Public Health & Medical Services", "Civil Hospital Ward 2", Priority.HIGH, ComplaintStatus.UNDER_REVIEW,
                "hospital, clinic, medicine", "Matched domain keywords (hospital, clinic, medicine) to Health Department.",
                LocalDate.now().plusDays(1),
                "Under review by District Health Officer with pharmacy store.", null,
                LocalDateTime.now().minusHours(12), null
        );
        saveHistory(c5, ComplaintStatus.SUBMITTED, "Complaint registered by citizen.", citizen, LocalDateTime.now().minusHours(12));
        saveHistory(c5, ComplaintStatus.ASSIGNED, "Auto-assigned to Dr. Ananya Rao (Health Department).", null, LocalDateTime.now().minusHours(12));
        saveHistory(c5, ComplaintStatus.UNDER_REVIEW, "Reviewing stock requisition with clinic pharmacy.", healthOfficer.getUser(), LocalDateTime.now().minusHours(6));
        saveAudit(c5, "COMPLAINT_SUBMITTED", citizen.getFullName(), "CITIZEN", "Submitted hospital medicine shortage complaint.", LocalDateTime.now().minusHours(12));

        Notification n1 = new Notification();
        n1.setUser(citizen);
        n1.setComplaint(c1);
        n1.setTitle("Work Started on GRV20260001");
        n1.setDescription("Priya Nair updated status to IN PROGRESS: Inspection team dispatched to check main distribution valve.");
        n1.setRead(false);
        notificationRepository.save(n1);

        Notification n2 = new Notification();
        n2.setUser(admin);
        n2.setComplaint(c2);
        n2.setTitle("Overdue SLA Alert: GRV20260002");
        n2.setDescription("Electricity complaint GRV20260002 exceeded its resolution deadline and may require escalation.");
        n2.setRead(false);
        notificationRepository.save(n2);
    }

    private Complaint createSampleComplaint(
            String code, User citizen, Department dept, Officer officer, String assignType,
            String title, String desc, String category, String location,
            Priority priority, ComplaintStatus status, String keywords, String reason,
            LocalDate deadline, String latestRemark, String resDetails,
            LocalDateTime createdAt, LocalDateTime resolvedAt) {
        Complaint c = new Complaint();
        c.setComplaintCode(code);
        c.setCitizen(citizen);
        c.setDepartment(dept);
        c.setAssignedOfficer(officer);
        c.setAssignedAt(createdAt);
        c.setAssignmentType(assignType);
        c.setTitle(title);
        c.setDescription(desc);
        c.setCategory(category);
        c.setLocation(location);
        c.setPriority(priority);
        c.setStatus(status);
        c.setAiSuggestedDepartment(dept.getName());
        c.setAiSummary(desc.length() > 140 ? desc.substring(0, 140) + "..." : desc);
        c.setAiKeywords(keywords);
        c.setAiReason(reason);
        c.setAiClassificationMode(AiService.MODE_RULE_BASED_FALLBACK);
        c.setExpectedResolutionDate(deadline);
        c.setLatestRemark(latestRemark);
        c.setResolutionDetails(resDetails);
        c.setCreatedAt(createdAt);
        c.setResolvedAt(resolvedAt);
        return complaintRepository.save(c);
    }

    private Officer createOfficer(String name, String email, String mobile, String rawPassword,
                                  Department dept, String designation, String empCode) {
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setMobileNumber(mobile);
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setRole(Role.OFFICER);
        u.setActive(true);
        u = userRepository.save(u);

        Officer o = new Officer();
        o.setUser(u);
        o.setDepartment(dept);
        o.setDesignation(designation);
        o.setEmployeeCode(empCode);
        o.setActive(true);
        return officerRepository.save(o);
    }

    private void saveHistory(Complaint complaint, ComplaintStatus status, String remarks, User actor, LocalDateTime time) {
        ComplaintStatusHistory h = new ComplaintStatusHistory();
        h.setComplaint(complaint);
        h.setStatus(status);
        h.setRemarks(remarks);
        h.setUpdatedBy(actor);
        h.setUpdatedAt(time);
        historyRepository.save(h);
    }

    private void saveAudit(Complaint complaint, String eventType, String actorName, String actorRole, String details, LocalDateTime time) {
        ComplaintAuditLog log = new ComplaintAuditLog();
        log.setComplaint(complaint);
        log.setEventType(eventType);
        log.setActorName(actorName);
        log.setActorRole(actorRole);
        log.setDetails(details);
        log.setCreatedAt(time);
        auditLogRepository.save(log);
    }
}

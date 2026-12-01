-- ============================================================================
-- Seed Data for Grievance Portal (Local Demonstration Only)
-- Note: The Spring Boot DataInitializer also seeds these departments and demo
-- accounts automatically on first boot if the database is empty.
-- ============================================================================

USE grievance_db;

INSERT IGNORE INTO departments (id, name, code, description, contact_email, contact_phone, sla_days, active) VALUES
(1, 'Electricity Department', 'ELEC', 'Power outages, street lights, transformers, billing, and electrical safety.', 'electricity@grievance.gov.in', '1800-110-101', 3, TRUE),
(2, 'Water Supply Department', 'WATER', 'Drinking water shortage, pipeline leakage, contamination, and water pressure.', 'water@grievance.gov.in', '1800-110-102', 3, TRUE),
(3, 'Roads and Transportation Department', 'ROADS', 'Potholes, damaged roads, traffic signals, public transit, and signage.', 'roads@grievance.gov.in', '1800-110-103', 7, TRUE),
(4, 'Health Department', 'HEALTH', 'Public hospitals, clinics, sanitation hygiene, vector control, and medical supplies.', 'health@grievance.gov.in', '1800-110-104', 2, TRUE),
(5, 'Education Department', 'EDU', 'Government schools, classroom infrastructure, teacher availability, and scholarships.', 'education@grievance.gov.in', '1800-110-105', 7, TRUE),
(6, 'Sanitation Department', 'SANIT', 'Garbage collection, drainage blockage, street sweeping, and waste disposal.', 'sanitation@grievance.gov.in', '1800-110-106', 3, TRUE),
(7, 'Police Department', 'POLICE', 'Public safety, neighborhood patrolling, traffic violations, and civic security.', 'police@grievance.gov.in', '1800-110-107', 2, TRUE),
(8, 'Municipal Corporation', 'MUNI', 'Building permits, civic parks, birth/death certificates, and property tax.', 'municipal@grievance.gov.in', '1800-110-108', 7, TRUE),
(9, 'Other Departments', 'OTHER', 'General public grievances and inter-departmental civic issues.', 'support@grievance.gov.in', '1800-110-109', 10, TRUE);

-- ============================================================================
-- AI-Based Solution for Easy Grievance Lodging and Tracking Across Multiple Departments
-- MySQL 8 Database Schema (Extended with Escalation, Feedback, Proof & Audit History)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS grievance_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE grievance_db;

-- 1. Users Table (Citizens, Administrators, Department Officers)
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    mobile_number VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('CITIZEN', 'ADMIN', 'OFFICER') NOT NULL DEFAULT 'CITIZEN',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_email (email),
    INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- 2. Departments Table
CREATE TABLE IF NOT EXISTS departments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    code VARCHAR(30) NOT NULL UNIQUE,
    description VARCHAR(500) NULL,
    contact_email VARCHAR(160) NULL,
    contact_phone VARCHAR(30) NULL,
    sla_days INT NOT NULL DEFAULT 7,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Officers Table
CREATE TABLE IF NOT EXISTS officers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    department_id BIGINT NOT NULL,
    designation VARCHAR(120) NOT NULL DEFAULT 'Department Grievance Officer',
    employee_code VARCHAR(50) NOT NULL UNIQUE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_officers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_officers_department FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
    INDEX idx_officers_department (department_id)
) ENGINE=InnoDB;

-- 4. Complaints Table
CREATE TABLE IF NOT EXISTS complaints (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_code VARCHAR(32) NOT NULL UNIQUE,
    citizen_id BIGINT NOT NULL,
    department_id BIGINT NOT NULL,
    assigned_officer_id BIGINT NULL,
    assigned_at TIMESTAMP NULL,
    assignment_type VARCHAR(30) NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(120) NOT NULL,
    location VARCHAR(255) NOT NULL,
    priority ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL DEFAULT 'MEDIUM',
    status ENUM('SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED') NOT NULL DEFAULT 'SUBMITTED',
    ai_suggested_department VARCHAR(150) NULL,
    ai_summary VARCHAR(500) NULL,
    ai_keywords VARCHAR(400) NULL,
    ai_reason VARCHAR(500) NULL,
    ai_confidence INT NULL,
    ai_classification_mode VARCHAR(40) NOT NULL DEFAULT 'RULE_BASED_FALLBACK',
    expected_resolution_date DATE NULL,
    escalated BOOLEAN NOT NULL DEFAULT FALSE,
    escalation_level INT NOT NULL DEFAULT 0,
    escalated_to VARCHAR(150) NULL,
    escalated_at TIMESTAMP NULL,
    escalation_reason VARCHAR(500) NULL,
    latest_remark VARCHAR(1000) NULL,
    resolution_details TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP NULL,
    CONSTRAINT fk_complaints_citizen FOREIGN KEY (citizen_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_complaints_department FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
    CONSTRAINT fk_complaints_officer FOREIGN KEY (assigned_officer_id) REFERENCES officers(id) ON DELETE SET NULL,
    INDEX idx_complaints_code (complaint_code),
    INDEX idx_complaints_citizen (citizen_id),
    INDEX idx_complaints_department (department_id),
    INDEX idx_complaints_officer (assigned_officer_id),
    INDEX idx_complaints_status (status),
    INDEX idx_complaints_priority (priority)
) ENGINE=InnoDB;

-- 5. Complaint Status History Table
CREATE TABLE IF NOT EXISTS complaint_status_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id BIGINT NOT NULL,
    status ENUM('SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED') NOT NULL,
    remarks VARCHAR(1000) NULL,
    updated_by_user_id BIGINT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_history_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    CONSTRAINT fk_history_user FOREIGN KEY (updated_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_history_complaint (complaint_id)
) ENGINE=InnoDB;

-- 6. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    complaint_id BIGINT NULL,
    title VARCHAR(180) NOT NULL,
    description VARCHAR(600) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_notifications_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    INDEX idx_notifications_user_read (user_id, is_read)
) ENGINE=InnoDB;

-- 7. Complaint Attachments Table (Citizen Evidence & Officer Resolution Proof)
CREATE TABLE IF NOT EXISTS complaint_attachments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id BIGINT NOT NULL,
    attachment_type VARCHAR(40) NOT NULL DEFAULT 'CITIZEN_EVIDENCE',
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) NOT NULL UNIQUE,
    content_type VARCHAR(120) NOT NULL,
    file_size BIGINT NOT NULL,
    uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_attachments_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    INDEX idx_attachments_complaint (complaint_id)
) ENGINE=InnoDB;

-- 8. Complaint Remarks Table
CREATE TABLE IF NOT EXISTS complaint_remarks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id BIGINT NOT NULL,
    author_user_id BIGINT NOT NULL,
    author_role ENUM('CITIZEN', 'ADMIN', 'OFFICER') NOT NULL,
    remark_text TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_remarks_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    CONSTRAINT fk_remarks_user FOREIGN KEY (author_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_remarks_complaint (complaint_id)
) ENGINE=InnoDB;

-- 9. Complaint Escalations Table
CREATE TABLE IF NOT EXISTS complaint_escalations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id BIGINT NOT NULL,
    escalation_level INT NOT NULL DEFAULT 1,
    escalated_to VARCHAR(150) NOT NULL,
    reason VARCHAR(600) NOT NULL,
    escalated_by_user_id BIGINT NULL,
    escalated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_escalations_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    CONSTRAINT fk_escalations_user FOREIGN KEY (escalated_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_escalations_complaint (complaint_id)
) ENGINE=InnoDB;

-- 10. Complaint Feedback Table
CREATE TABLE IF NOT EXISTS complaint_feedback (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id BIGINT NOT NULL,
    citizen_id BIGINT NOT NULL,
    rating INT NOT NULL,
    issue_resolved BOOLEAN NOT NULL DEFAULT TRUE,
    reopen_requested BOOLEAN NOT NULL DEFAULT FALSE,
    comments VARCHAR(1000) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_feedback_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    CONSTRAINT fk_feedback_citizen FOREIGN KEY (citizen_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_feedback_complaint (complaint_id)
) ENGINE=InnoDB;

-- 11. Complete Complaint Audit Logs Table
CREATE TABLE IF NOT EXISTS complaint_audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id BIGINT NOT NULL,
    event_type VARCHAR(60) NOT NULL,
    actor_name VARCHAR(120) NOT NULL,
    actor_role VARCHAR(30) NOT NULL,
    details VARCHAR(1000) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    INDEX idx_audit_complaint (complaint_id)
) ENGINE=InnoDB;

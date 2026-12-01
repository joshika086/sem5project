# AI-Based Solution for Easy Grievance Lodging and Tracking Across Multiple Departments

A full-stack, responsive citizen grievance redressal portal built with **React.js + Tailwind CSS** on the frontend, **Java 17 + Spring Boot 3 + Spring Security (JWT)** on the backend, and **MySQL 8** for persistence.

---

## Key Features

- **Clean White-Based Government Service Portal UI**: `#FFFFFF` background, `#1E3A8A` dark blue primary, `#EFF6FF` light blue secondary, `#1F2937` dark grey text, and semantic status badges.
- **Explainable AI Department Recommendation**:
  - Predicts department, category, priority (`LOW`, `MEDIUM`, `HIGH`), title, and short summary.
  - Displays **detected keywords**, **reason for department selection**, and **confidence score** (only when provided by an actual live AI model).
  - Supports live OpenAI-compatible LLM endpoints via `AI_API_KEY` or clearly labelled **`RULE_BASED_FALLBACK`** / **`DEMONSTRATION_MODE`** without fake AI predictions.
- **Duplicate Complaint Detection**: Checks active complaint descriptions and locations before submission, shows matching Complaint IDs when authorized, and lets the citizen choose whether to continue.
- **Automatic Workload-Balanced Assignment + Admin Override**: Automatically assigns new complaints to the active officer in that department with the lowest active workload, records assignment timestamp, notifies the officer, and lets Administrators override assignments.
- **Priority-Based Deadlines & Escalation Management**: Computes resolution deadlines by priority, identifies overdue complaints, alerts Administrators, allows escalation to higher authorities, and maintains escalation history.
- **Officer Resolution Recommendations & Proof Upload**: Suggests category-specific resolution actions (recommendations only) and allows officers to upload resolution proof files alongside status updates.
- **Citizen Feedback & Reopening**: Lets citizens rate resolved complaints (1–5 stars), submit written feedback, confirm resolution, or reopen unresolved cases.
- **Complete Complaint Audit History**: Timestamped audit trail covering submission, AI recommendation, department/officer assignment, status changes, remarks, escalations, resolution details, and citizen feedback.
- **Advanced Admin Analytics & CSV Export**: Department distribution, monthly trends, pending vs resolved, average resolution time, high-priority count, overdue/escalated count, officer-wise workload, and citizen satisfaction ratings.
- **Project Information & Help Section**: Built into the landing page About Us section covering problem statement, objectives, existing vs proposed system, AI explanation, workflow, roles, and benefits.

---

## Sample Login Credentials & 5 Demonstration Scenarios (Local Demo Only)

Use the role tabs on the **Login** page (`/login`):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Citizen** | `citizen@example.com` | `Citizen@123` |
| **Administrator** | `admin@grievance.gov.in` | `Admin@123` |
| **Department Officer (Water)** | `officer.water@grievance.gov.in` | `Officer@123` |
| **Department Officer (Electricity)** | `officer.elec@grievance.gov.in` | `Officer@123` |
| **Department Officer (Roads)** | `officer.roads@grievance.gov.in` | `Officer@123` |
| **Department Officer (Sanitation)** | `officer.sanit@grievance.gov.in` | `Officer@123` |
| **Department Officer (Health)** | `officer.health@grievance.gov.in` | `Officer@123` |

Pre-seeded sample complaint scenarios:
1. `GRV20260001` — **Water Supply Complaint** (`IN_PROGRESS`, assigned to Priya Nair)
2. `GRV20260002` — **Electricity Interruption** (`ASSIGNED`, Overdue SLA demo ready for Admin escalation)
3. `GRV20260003` — **Road Damage** (`RESOLVED`, includes 5-star Citizen Feedback)
4. `GRV20260004` — **Garbage Collection Issue** (`ASSIGNED`, Sanitation Department)
5. `GRV20260005` — **Hospital Medicine Shortage** (`UNDER_REVIEW`, Health Department)

---

## Setup & Execution Instructions

### 1. Database Setup (MySQL)

```sql
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 2. Run the Backend (Spring Boot)

```bash
cd backend
mvn spring-boot:run
```

### 3. Run the Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

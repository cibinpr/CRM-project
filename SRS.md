# Software Requirements Specification (SRS)

## Document Control

- **Project Name:** PulseCRM — Customer Relationship Management Platform
- **Document Version:** 1.0
- **Prepared By:** Antigravity Engineering
- **Date:** 2026-12-04
- **Status:** Approved

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the functional, non-functional, architectural, data, and deployment requirements for **PulseCRM**, a web-based Customer Relationship Management (CRM) platform. It serves as the authoritative reference for engineering, QA, and deployment.

### 1.2 Scope
PulseCRM enables sales teams and leadership to manage customer accounts, contacts, sales pipelines, follow-up activities, and operational analytics from a unified web interface. Key capabilities include:
- Role-Based Access Control (RBAC) across **Admin**, **Sales Manager**, **Sales Rep**, and **Viewer** roles.
- **Dashboard Analytics** with real-time KPIs, pipeline stage distribution, revenue trends, and rep performance leaderboards.
- **Reports** with filterable pipeline/activity summaries and one-click downloadable outputs.
- **CSV Import & Export** for bulk onboarding of contacts and exporting contacts, deals, and reports.
- Full **Contacts, Companies, Deals (Kanban Pipeline), and Activities/Tasks** management.

### 1.3 Intended Audience
- Product Owners and Stakeholders
- Backend and Frontend Engineers
- DevOps and Release Engineers
- QA and Security Reviewers

### 1.4 Definitions, Acronyms, and Abbreviations
- **CRM:** Customer Relationship Management
- **RBAC:** Role-Based Access Control
- **JWT:** JSON Web Token
- **CSV:** Comma-Separated Values
- **KPI:** Key Performance Indicator
- **API:** Application Programming Interface

### 1.5 References
- GitHub Repository: `https://github.com/cibinpr/CRM-project.git`
- FastAPI Documentation: `https://fastapi.tiangolo.com/`
- React & Vite Documentation: `https://vite.dev/`
- PostgreSQL 16 Documentation: `https://www.postgresql.org/docs/16/`

---

## 2. Overall Description

### 2.1 Product Perspective
PulseCRM is a containerized three-tier web application consisting of a React (Vite) Single-Page Application (SPA), a Python FastAPI REST API backend, and a PostgreSQL relational database.

### 2.2 Product Functions
1. **Authentication & RBAC:** JWT-based login/registration and role-enforced API & UI permissions.
2. **Dashboard Analytics:** Aggregated metrics for total pipeline value, closed-won revenue, win rate, active contacts, stage funnel, monthly revenue trend, and rep leaderboard.
3. **Reports & CSV Import/Export:** Filterable sales & pipeline reports; bulk CSV contact import with validation; CSV export for contacts, deals, and reports.
4. **CRM Core Entities:** CRUD management for Companies, Contacts, Deals (Kanban pipeline), and Activities/Tasks.
5. **User Administration:** Admin interface to view users and manage roles/active status.

### 2.3 User Classes and Characteristics
| Role | Description | Permissions |
| :--- | :--- | :--- |
| **Admin** | System administrator | Full access to all CRM records, CSV import/export, reports, and user/role management. |
| **Sales Manager** | Team lead overseeing pipeline | Full read/write/delete access to all Companies, Contacts, Deals, Activities, Reports, and CSV Import/Export. Cannot manage system users. |
| **Sales Rep** | Individual contributor | Read all CRM records; create records; update/delete own records; export CSVs and view reports. |
| **Viewer** | Read-only stakeholder/executive | Read-only access to Dashboard Analytics, Reports, Contacts, Companies, Deals, Activities, and CSV Export. Cannot create, edit, delete, or import. |

### 2.4 Operating Environment
- **Client:** Modern desktop and mobile browsers (Chrome, Edge, Firefox, Safari).
- **Server:** Linux/Windows Docker hosts running Docker Engine & Docker Compose.
- **Runtime:** Python 3.11+ (FastAPI/Uvicorn), Node.js 20+ (Vite build), Nginx 1.27, PostgreSQL 16.

### 2.5 Design and Implementation Constraints
- No secrets, passwords, API keys, or tokens may be committed to GitHub.
- All configuration secrets must be injected via environment variables (`.env` excluded from Git).
- All mutating endpoints must enforce JWT authentication and RBAC authorization.

### 2.6 Assumptions and Dependencies
- PostgreSQL 16 is available as a managed service or via the provided Docker Compose stack.
- HTTPS termination in production is handled by a reverse proxy or cloud load balancer in front of Nginx.

---

## 3. System Features and Functional Requirements

### 3.1 Feature: Authentication & Role-Based Access Control
- **Description:** Users authenticate with email and password to receive a signed JWT bearer token.
- **Requirement ID:** FR-001
- **Requirement:** The system shall authenticate users via `/api/auth/login` and enforce role permissions (`admin`, `sales_manager`, `sales_rep`, `viewer`) on every protected endpoint.
- **Priority:** High
- **Inputs:** Email, password, full name (for registration).
- **Processing:** Verify bcrypt password hash, issue HS256 JWT with `sub` and `role` claims.
- **Outputs:** Access token and user profile.
- **Acceptance Criteria:** Invalid credentials return `401`; unauthorized role actions return `403`.

### 3.2 Feature: Dashboard Analytics
- **Description:** Executive overview of CRM health and sales velocity.
- **Requirement ID:** FR-002
- **Requirement:** The system shall compute and display KPIs (total pipeline value, won revenue, win rate, active contacts), deals by stage, monthly revenue trends, and rep leaderboard.
- **Priority:** High
- **Inputs:** Authenticated GET request to `/api/analytics/dashboard`.
- **Processing:** Aggregate deals, contacts, and activities in PostgreSQL.
- **Outputs:** JSON analytics payload rendered as KPI cards and charts.
- **Acceptance Criteria:** Metrics update immediately when deals or contacts are added/modified.

### 3.3 Feature: Reports & CSV Import/Export
- **Description:** Bulk data onboarding and reporting for offline analysis.
- **Requirement ID:** FR-003
- **Requirement:** Users with appropriate roles shall import contacts via CSV (`/api/contacts/import`) and export contacts, deals, and filtered reports as CSV files.
- **Priority:** High
- **Inputs:** Multipart `.csv` file (import) or query filters (`stage`, `owner_id`, `date_from`, `date_to`).
- **Processing:** Parse and validate CSV rows (reporting row-level errors without crashing); stream RFC-4180 compliant CSV responses.
- **Outputs:** Import summary (`created`, `skipped`, `errors`) or `text/csv` attachment.
- **Acceptance Criteria:** Importing a valid CSV creates contacts; Viewer role is blocked (`403`) from importing.

### 3.4 Feature: Contacts, Companies, Deals & Activities Management
- **Description:** Core CRM lifecycle management.
- **Requirement ID:** FR-004
- **Requirement:** Users shall create, search, filter, update, and delete Companies, Contacts, Deals (including Kanban stage transitions), and Activities.
- **Priority:** High
- **Inputs:** Entity payloads via REST JSON APIs.
- **Processing:** Validate schemas via Pydantic, enforce ownership/RBAC rules, persist in PostgreSQL.
- **Outputs:** Updated entity JSON and HTTP status codes.
- **Acceptance Criteria:** Sales Reps can edit their own records; Viewers cannot mutate records.

---

## 4. External Interface Requirements

### 4.1 User Interfaces
Responsive React SPA with collapsible sidebar navigation, top header with user role badge and logout, KPI dashboard, Kanban board for deals, searchable data tables, and accessible modals.

### 4.2 Hardware Interfaces
None.

### 4.3 Software Interfaces
- **PostgreSQL 16:** Accessed via SQLAlchemy ORM (`psycopg2-binary`).
- **Nginx:** Serves static React build and proxies `/api/*` to FastAPI backend.

### 4.4 Communications Interfaces
- HTTP/1.1 REST over JSON (`Content-Type: application/json`) and `multipart/form-data` for CSV uploads.
- Default ports: Frontend `80` (mapped to `3000` in Docker Compose), Backend `8000`, PostgreSQL `5432`.

---

## 5. Data Requirements

### 5.1 Data Model
- **Users:** `id`, `email` (unique), `full_name`, `hashed_password`, `role`, `is_active`, `created_at`
- **Companies:** `id`, `name`, `industry`, `website`, `phone`, `address`, `annual_revenue`, `owner_id` (FK -> Users), `created_at`
- **Contacts:** `id`, `first_name`, `last_name`, `email`, `phone`, `job_title`, `status`, `source`, `company_id` (FK -> Companies), `owner_id` (FK -> Users), `created_at`
- **Deals:** `id`, `title`, `value`, `stage`, `probability`, `expected_close_date`, `company_id` (FK -> Companies), `contact_id` (FK -> Contacts), `owner_id` (FK -> Users), `created_at`
- **Activities:** `id`, `type`, `subject`, `description`, `due_date`, `completed`, `contact_id` (FK -> Contacts), `deal_id` (FK -> Deals), `owner_id` (FK -> Users), `created_at`

### 5.2 Data Storage and Retention
Data is persisted in a PostgreSQL named Docker volume (`postgres_data`). Soft or cascading deletes preserve referential integrity.

### 5.3 Data Migration
Schema initialization is automated on startup; bulk contact onboarding is supported via CSV Import.

---

## 6. Non-Functional Requirements

### 6.1 Performance
- API p95 response time under 250ms for standard CRUD and analytics queries on datasets up to 50,000 records.

### 6.2 Security
- Passwords hashed with bcrypt.
- Stateless JWT authentication with configurable expiration.
- Strict CORS origin configuration and zero hardcoded production secrets.

### 6.3 Availability and Reliability
- Container healthchecks on PostgreSQL and FastAPI (`/api/health`) with `restart: unless-stopped`.

### 6.4 Scalability
- Stateless FastAPI workers can scale horizontally behind a load balancer.

### 6.5 Usability and Accessibility
- Responsive layout supporting desktop and tablet/mobile viewports, clear status badges, and keyboard-navigable forms.

### 6.6 Compatibility and Portability
- Packaged with Docker and Docker Compose for consistent execution across Windows, macOS, and Linux.

### 6.7 Maintainability and Observability
- Structured FastAPI logging, OpenAPI/Swagger docs at `/docs`, and modular router/schema separation.

---

## 7. System Architecture and Technology

### 7.1 Architecture Overview
```
[Browser] ---> [Nginx (Frontend SPA + /api Proxy)] ---> [FastAPI Backend] ---> [PostgreSQL 16]
```

### 7.2 Technology Stack
- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons
- **Backend:** Python 3.11, FastAPI, SQLAlchemy 2.0, Pydantic v2, Passlib/Bcrypt, Python-JOSE
- **Database:** PostgreSQL 16
- **Containerization:** Docker & Docker Compose

### 7.3 API Requirements
- `GET /api/health` — Health check
- `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`
- `GET/POST/PATCH /api/users` (Admin only)
- `GET/POST/PUT/DELETE /api/companies`
- `GET/POST/PUT/DELETE /api/contacts`, `POST /api/contacts/import`, `GET /api/contacts/export`
- `GET/POST/PUT/DELETE /api/deals`, `GET /api/deals/export`
- `GET/POST/PUT/DELETE /api/activities`
- `GET /api/analytics/dashboard`, `GET /api/analytics/reports`, `GET /api/analytics/reports/export`

---

## 8. Deployment and Operations

### 8.0 Source Code Management (GitHub)
- **Repository URL:** `https://github.com/cibinpr/CRM-project.git`
- **Repository Visibility:** Public / Private (configured on GitHub)
- **Branching Strategy:** `main` for stable releases; feature branches for development.
- **Required Files:** Application source code, `SRS.md`, `README.md`, `.env.example`, `Dockerfile`s, `docker-compose.yml`.
- **Commit and Push Requirements:** Exclude `.env`, `node_modules/`, `__pycache__/`, `.venv/`, `dist/`, and any secrets.

### 8.1 Environments
- **Development:** Local Vite dev server (`5173`) + Uvicorn (`8000`) or Docker Compose.
- **Production (Azure VM):**
  - **Host / IP:** `20.41.222.98` (Hostname: `Myapp`)
  - **Operating System:** Ubuntu 24.04.5 LTS (`x86_64`)
  - **Deployment User:** `azureuser`
  - **Deployment Directory:** `/home/azureuser/crm-project`

### 8.2 Containerisation
`docker-compose.yml` defines three services on a shared Docker bridge network with `restart: unless-stopped`:
- **`db` (`postgres:16-alpine`):** Internal port `5432`, persistent volume `postgres_data`, health check via `pg_isready`.
- **`backend` (FastAPI/Uvicorn):** Exposed on port `8000`, depends on healthy `db`, health check via `GET /api/health`.
- **`frontend` (Nginx + React SPA):** Exposed on host port `3000` -> container `80`, proxies `/api/*` to `backend:8000`, depends on healthy `backend`, health check via `wget` on `127.0.0.1`.

### 8.3 CI/CD
Defined in `.github/workflows/ci-cd.yml`:
1. **Trigger:** Push or Pull Request to `main` (and `workflow_dispatch`).
2. **`test-and-build` Job:** Checks out code, installs Python 3.11 dependencies and runs `pytest -v`, installs Node 20 dependencies (`npm ci`) and runs `npm run build`.
3. **`deploy` Job (on push to `main`):** Connects to the Azure VM via SSH using `webfactory/ssh-agent`, records `.last_working_commit`, pulls `main`, runs `docker compose up -d --build --remove-orphans`, and verifies `http://localhost:8000/api/health` and `http://localhost:3000` return HTTP 200.

### 8.4 Configuration and Secrets
- **VM Runtime Secrets:** Stored only in `/home/azureuser/crm-project/.env` (excluded from Git via `.gitignore`). Never committed to GitHub.
- **GitHub Actions Secrets:**
  - `AZURE_VM_HOST`: `20.41.222.98`
  - `AZURE_VM_USER`: `azureuser`
  - `AZURE_VM_SSH_KEY`: Private SSH key contents for `azureuser`

### 8.5 Backup and Recovery
Use `pg_dump` against the `db` container (`docker compose exec db pg_dump -U crm_user pulsecrm > backup.sql`) to snapshot PostgreSQL data regularly.

### 8.6 Rollback
Run `./scripts/rollback.sh` on the Azure VM (or pass a specific commit SHA: `./scripts/rollback.sh <commit-sha>`). It checks out `.last_working_commit`, rebuilds and restarts containers via `docker compose up -d --build --remove-orphans`, and verifies health endpoints.

---

## 9. Testing and Quality Assurance

### 9.1 Test Strategy
Automated backend API & RBAC unit/integration tests with `pytest` and frontend production build verification with Vite.

### 9.2 Test Types
- **Unit & Integration:** Auth, RBAC permissions, CRUD, CSV import/export, and analytics aggregations (`backend/tests/test_api.py`).
- **Build & UI Verification:** Vite production bundle (`npm run build`) and live UI walkthrough.

### 9.3 Test Environment and Test Data
Pytest uses an isolated in-memory SQLite database override; Docker Compose seeds demo data when `SEED_DEMO_DATA=true`.

---

## 10. Acceptance Criteria
1. All 4 RBAC roles (`admin`, `sales_manager`, `sales_rep`, `viewer`) are enforced on API and UI.
2. Dashboard Analytics displays accurate pipeline, revenue, and leaderboard metrics.
3. Reports and CSV Import/Export work end-to-end.
4. Application builds and runs via Docker Compose without committed secrets.
5. Source code and documentation are pushed cleanly to `https://github.com/cibinpr/CRM-project.git`.

---

## 11. Risks and Open Issues
- **Secret Exposure:** Mitigated by `.gitignore` and `.env.example` with placeholder values only.
- **CSV Format Variations:** Mitigated by header normalization and row-level validation reporting.

---

## 12. Appendices
- Demo credentials (for local/dev seeded environments only; change immediately in production) are documented in `README.md`.

---

## 13. Approval

| Name | Role | Approval / Signature | Date |
| :--- | :--- | :--- | :--- |
| Project Owner | Stakeholder | Approved | 2026-12-04 |
| Engineering | Lead Developer | Approved | 2026-12-04 |

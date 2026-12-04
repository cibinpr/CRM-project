# PulseCRM — Customer Relationship Management Platform

A full-stack Customer Relationship Management (CRM) web application built with **React (Vite + Tailwind CSS)**, **Python (FastAPI + SQLAlchemy)**, and **PostgreSQL**, containerized with **Docker Compose**.

## Key Features

- **Role-Based Access Control (RBAC):**
  - **Admin:** Full access to all CRM data, CSV import/export, reports, and user/role management.
  - **Sales Manager:** Full access to all Companies, Contacts, Deals, Activities, Reports, and CSV Import/Export.
  - **Sales Rep:** Create records, view team records, edit/delete own records, export CSVs, and view reports.
  - **Viewer:** Read-only access to Dashboard Analytics, Reports, CRM tables, and CSV Export.
- **Dashboard Analytics:** Real-time KPIs (Pipeline Value, Closed-Won Revenue, Win Rate, Active Contacts), Pipeline Stage breakdown, Monthly Revenue trends, Sales Rep Leaderboard, and Recent Activities.
- **Reports & CSV Import/Export:**
  - Filterable pipeline and sales reports by stage, owner, and date range with one-click CSV download.
  - Bulk CSV Contact Import with validation and row-level error reporting.
  - One-click CSV Export for Contacts and Deals.
- **Core CRM Modules:** Companies/Accounts, Contacts, Kanban Sales Pipeline (Deals), and Tasks/Activities.

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons
- **Backend:** Python 3.11, FastAPI, SQLAlchemy 2.0, Pydantic v2, JWT (`python-jose`), `passlib[bcrypt]`
- **Database:** PostgreSQL 16
- **Infrastructure:** Docker, Docker Compose, Nginx

## Quick Start (Docker Compose)

1. **Clone the repository:**
   ```bash
   git clone https://github.com/cibinpr/CRM-project.git
   cd CRM-project
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` and set a strong `JWT_SECRET_KEY` and `POSTGRES_PASSWORD`.

3. **Start the stack:**
   ```bash
   docker compose up -d --build
   ```

4. **Access the application:**
   - **Frontend UI:** `http://localhost:3000`
   - **Backend API Docs (Swagger):** `http://localhost:8000/docs`
   - **Health Check:** `http://localhost:8000/api/health`

## Seeded Demo Accounts (Development)

When `SEED_DEMO_DATA=true` (enabled by default in `.env.example` for local evaluation), the following demo accounts are created:

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@pulsecrm.local` | `DemoPass123!` |
| Sales Manager | `manager@pulsecrm.local` | `DemoPass123!` |
| Sales Rep | `rep@pulsecrm.local` | `DemoPass123!` |
| Viewer | `viewer@pulsecrm.local` | `DemoPass123!` |

> **Security Note:** Disable `SEED_DEMO_DATA` or rotate all passwords before deploying to production.

## Local Development (Without Docker)

### Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Running Tests

```bash
cd backend
pytest
```

```bash
cd frontend
npm run build
```

## CI/CD & Azure VM Deployment

- **Pipeline:** [`.github/workflows/ci-cd.yml`](./.github/workflows/ci-cd.yml)
  - Runs `pytest -v` (backend) and `npm ci && npm run build` (frontend) on every push/PR to `main`.
  - On push to `main`, deploys via SSH to the Azure VM (`/home/azureuser/crm-project`), rebuilds Docker Compose services, and verifies `/api/health` and frontend HTTP 200.
- **Required GitHub Actions Secrets:**
  - `AZURE_VM_HOST` (`20.41.222.98`)
  - `AZURE_VM_USER` (`azureuser`)
  - `AZURE_VM_SSH_KEY` (private SSH key for `azureuser`)
- **Rollback Procedure:**
  ```bash
  cd /home/azureuser/crm-project
  ./scripts/rollback.sh        # Rolls back to .last_working_commit (or pass a commit SHA)
  ```

## Documentation
- [Software Requirements Specification (SRS)](./SRS.md)

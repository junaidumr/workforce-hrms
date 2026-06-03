# WorkForce HRMS

A full-stack HR management system for attendance tracking, leave workflows, employee management, and role-based portals. Built with **Next.js**, **Prisma**, and **PostgreSQL**.

**Live repo:** https://github.com/junaidumr/workforce-hrms

---

## Features

- **Dashboard** — organization overview and management actions
- **Employees** — departments, managers, and user accounts
- **Attendance** — daily records, on-time / late / absent status, filters
- **Leave** — requests with approval stages (Manager → HR → Finance)
- **Analytics** — workforce and team insights
- **Settings** — company name, address, timezone (admin)
- **Employee portal** — self-service attendance, leave, and profile
- **RBAC** — Super Admin, Admin, Manager, and Employee roles
- **Notifications** and audit logging

---

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 16, React 19, TypeScript |
| UI | Tailwind CSS, shadcn/ui, Lucide icons |
| Backend | Next.js App Router, Server Actions |
| Database | PostgreSQL 14, Prisma ORM |
| Auth | JWT sessions (`jose`), bcrypt passwords |
| Dev DB | Docker Compose |

---

## Project structure

```
workforce-hrms/
├── docker-compose.yml    # PostgreSQL for local development
├── Makefile              # db-up, migrate, dev shortcuts
├── README.md
└── attendance-system/  # Next.js application
    ├── app/              # Routes and pages
    ├── components/       # UI components
    ├── lib/              # Auth, queries, actions
    └── prisma/           # Schema, migrations, seed
```

---

## Prerequisites

- **Node.js** 20 or newer
- **npm**
- **Docker** (for PostgreSQL)
- **Make** (optional; used by root `Makefile`)

---

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/junaidumr/workforce-hrms.git
cd workforce-hrms
```

### 2. Install dependencies

```bash
cd attendance-system
npm install
cd ..
```

### 3. Environment variables

Create `attendance-system/.env`:

```env
DATABASE_URL="postgresql://root:root@localhost:5432/attendance_system_db"
AUTH_SECRET="replace-with-a-long-random-secret-at-least-32-characters"
```

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string (matches `docker-compose.yml`) |
| `AUTH_SECRET` | Yes | Secret for signing session tokens |
| `OWNER_PASSWORD` | No | Overrides super admin password when seeding |

### 4. Start everything

From the **repository root**:

```bash
make all
```

This will:

1. Start PostgreSQL in Docker  
2. Run Prisma migrations and seed demo data  
3. Start the Next.js dev server  

Open **http://localhost:3000** in your browser.

---

## Demo accounts (development only)

Use these after seeding. **Do not use in production.**

| Portal | Email | Password |
|--------|-------|----------|
| Super Admin | `superadmin@workforce.io` | `SuperAdmin@123` |
| Manager | `m.thorne@workforce.io` | `Manager@123` |
| Employee | `a.rivera@workforce.io` | `Employee@123` |

---

## Roles

| Role | Access |
|------|--------|
| **Super Admin** | Full system control |
| **Admin** | Dashboard, employees, attendance, leave, analytics, settings |
| **Manager** | Team dashboard, attendance, leave, analytics (no settings) |
| **Employee** | Personal portal: attendance, leave, profile |

---

## Commands

### From repository root (`Makefile`)

| Command | Description |
|---------|-------------|
| `make all` | Start DB, migrate, seed, and run dev server |
| `make db-up` | Start PostgreSQL container |
| `make migrate` | Run migrations and seed |
| `make dev` | Start Next.js dev server |
| `make db-wipe` | Stop containers and remove database volume |

### From `attendance-system/`

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Run production server |
| `npm run db:setup` | Generate client, migrate, seed |
| `npm run db:reset` | Reset database (destructive) |
| `npm run create-owner` | Create super admin (set `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD`, `SUPERADMIN_NAME`) |
| `npm run hash-password` | Hash a password for manual DB use |

---

## Manual setup (without `make all`)

```bash
# Terminal 1 — from repo root
docker compose up -d

# Terminal 2 — from attendance-system/
npm run db:setup
npm run dev
```

---

## Troubleshooting

- **`AUTH_SECRET is not set`** — Add `AUTH_SECRET` to `attendance-system/.env`.
- **Database connection failed** — Ensure Docker is running and `make db-up` (or `docker compose up -d`) completed.
- **Port 5432 in use** — Stop other Postgres instances or change the port in `docker-compose.yml` and `DATABASE_URL`.
- **Port 3000 in use** — Run `npm run dev -- -p 3001` from `attendance-system/`.

---

## Author

**Junaid Aziz** — [@junaidumr](https://github.com/junaidumr)

---

## License

MIT

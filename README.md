# EduManage — Full-Stack Education Management System

EduManage is a full-stack, role-based Education Management System built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **PostgreSQL**, and **Prisma ORM**.

## Features

- **Role-Based Access Control (RBAC)**: Protected routes and backend API authorization for **Administrator**, **Teacher**, and **Student** roles using HTTP-only JWT cookies (`jose`) and `bcryptjs` password hashing.
- **Admin Dashboard**: Real-time database-driven KPIs, department enrollment charts, 7-day attendance overview, fee collection summary, recent registrations, upcoming examinations, and system activity logs.
- **Student & Teacher Management**: Full CRUD, search, filtering, sorting, pagination, confirmation dialogs, and CSV export.
- **Classes, Departments & Subjects**: Manage academic years, departments, curriculum subjects, class capacities, and teacher/subject assignments.
- **Attendance Management**: Class- and date-based attendance marking (`PRESENT`, `ABSENT`, `LATE`) with duplicate prevention (`@@unique([studentId, date])`), editing, history, and charts.
- **Examinations & Results**: Schedule exams across multiple subjects, enter marks, and automatically compute totals, percentages, letter grades, and pass/fail status.
- **Fee Management**: Assign fees, record manual payment transactions, update balances (`PAID`, `PARTIALLY_PAID`, `PENDING`), and inspect payment histories.
- **Academic Records & Reports**: Centralized student academic dossiers and CSV-exportable institutional reports.

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React, Recharts, React Hook Form, Zod, Sonner
- **Backend**: Next.js Route Handlers (REST API)
- **Database**: PostgreSQL + Prisma ORM

## Getting Started

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and update `DATABASE_URL` and `JWT_SECRET`:

```bash
cp .env.example .env
```

### 3. Run Database Migrations & Seed Data

```bash
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
```

### 4. Start Development Server

```bash
npm run dev
```

Open `http://localhost:3000`.

## Demo Credentials (Non-Production)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@edumanage.edu` | `Admin@123` |
| **Teacher** | `sarah.johnson@edumanage.edu` | `Teacher@123` |
| **Student** | `student1@edumanage.edu` | `Student@123` |

# Spy Campus ERP — School Management System

A premium, production-ready School Management ERP front-end built with React, TypeScript,
Vite, Tailwind CSS and Radix UI component kit. Three roles (Admin, Teacher, Student),
fully role-based routing, REST API integration layer, and complete responsive design.

## Getting started

```bash
npm install
npm run dev
```

Open the printed local URL (typically http://localhost:5173).

To create an optimized production build:

```bash
npm run build
npm run preview
```

## Demo Credentials

The login page defaults to the **Admin** role. Click "Use demo credentials" to autofill the login for the currently selected role.

| Role    | Email                  | Password    |
|---------|------------------------|-------------|
| Admin   | admin@spycampus.edu.in | admin123    |
| Teacher | (auto-filled per demo) | teacher123  |
| Student | (auto-filled per demo) | student123  |

## Project Structure

```
src/
  components/
    ui/          Reusable primitives (Button, Card, Table, Dialog, Select, ...)
    layout/      Sidebar, Header, AppLayout (role-aware shell)
    shared/      StatCard, PageHeader, EmptyState, ConfirmDialog, DataControls, ...
    profile/     ProfileImageManager, StudentAvatar, StudentAdminAvatar
  context/       AuthContext, TeacherStudentsContext
  data/          Sample data generators (students, teachers, fees, ...)
  hooks/         useAdminLogo, useStudentProfileImage, usePagination, useClasses
  lib/           cn() + formatting utilities
  pages/
    auth/        Login page
    admin/       Admin dashboard + all admin modules
    teacher/     Teacher dashboard + modules
    student/     Student dashboard + modules
  services/      Axios client + REST API service modules
  types/         Shared TypeScript interfaces
```

## Environment Configuration

Configure `VITE_API_BASE_URL` in `.env` (refer to `.env.example`):

```bash
VITE_API_BASE_URL=http://localhost:8080/api
```

## Deployment & Production SPA Fallback

This application includes automated SPA fallback configurations:
- **Vercel**: `vercel.json`
- **Netlify**: `public/_redirects`
- **Apache / Hostinger / cPanel**: `public/.htaccess`
- **Nginx**: `nginx.conf.example`

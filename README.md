# Vidyalaya ERP — School Management System

A premium, production-ready School ERP front-end built with React, TypeScript,
Vite, Tailwind CSS and a hand-rolled shadcn-style component kit. Three roles
(Admin, Teacher, Student), fully role-based routing, realistic Indian sample
data, and an Axios service layer that's ready to be pointed at a real REST API.

## Getting started

```bash
npm install
npm run dev
```

Open the printed local URL (typically http://localhost:5173).

To create a production build:

```bash
npm run build
npm run preview
```

## Demo credentials

The login page defaults to the **Admin** role. Leave the email/password
fields blank and click Login, or click "Use demo credentials" to
autofill the correct login for the currently selected role.

| Role    | Email                          | Password    |
|---------|---------------------------------|-------------|
| Admin   | admin@vidyalaya.edu.in          | admin123    |
| Teacher | (auto-filled per demo teacher)  | teacher123  |
| Student | (auto-filled per demo student)  | student123  |

The demo Teacher account is the class teacher of the demo Student's class
(Class 8-A), so "My Students" on the teacher side and the profile on the
student side reference the same roster — useful for demoing attendance,
marks and homework flows end-to-end.

## Project structure

```
src/
  components/
    ui/          Reusable primitives (Button, Card, Table, Dialog, Select, ...)
    layout/       Sidebar, Header, AppLayout (role-aware shell)
    shared/       StatCard, PageHeader, EmptyState, ConfirmDialog, DataControls, ...
  context/         AuthContext (login/logout, persisted session)
  data/            Realistic sample data generators (students, teachers, fees, ...)
  hooks/           usePagination and other reusable hooks
  lib/             cn() + formatting utilities
  pages/
    auth/          Login page
    admin/         Admin dashboard + all admin modules
    teacher/       Teacher dashboard + modules
    student/       Student dashboard + modules
  services/        Mock service layer (students, teachers) + Axios client
  types/           Shared TypeScript interfaces
```

## Connecting a real backend

Every "service" module (see `src/services/`) currently reads/writes an
in-memory array seeded from `src/data/`. To connect a real REST API:

1. Set `VITE_API_BASE_URL` in a `.env` file to your API's base URL.
2. Replace the mock array operations inside each service module
   (e.g. `src/services/students.ts`) with calls through `apiClient`
   from `src/services/api/client.ts`, which already attaches the
   JWT bearer token from `localStorage` and handles 401s.
3. Swap `AuthContext`'s `login()` mock for a real
   `POST /auth/login` call.

No changes are required in any page or component — they only depend on
the service function signatures, not on how data is fetched.

## Notes

- All sample data is realistic Indian school data (no lorem ipsum).
- Forms use `react-hook-form` + `zod` for validation.
- Charts are built with `recharts`.
- The UI kit intentionally mirrors shadcn/ui conventions but is
  implemented directly on top of Radix primitives + Tailwind, since
  the shadcn CLI could not reach its registry in this environment.

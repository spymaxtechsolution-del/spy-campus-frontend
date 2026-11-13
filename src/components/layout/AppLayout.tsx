import * as React from "react";
import { Outlet, useLocation } from "react-router-dom";
import type { Role } from "@/types";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";

const TITLES: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/students": "Student Management",
  "/admin/teachers": "Teacher Management",
  "/admin/classes": "Class Management",
  "/admin/attendance": "Attendance Overview",
  "/admin/fees": "Fees Management",
  "/admin/fees/add": "Add Fee",
  "/admin/fees/collection": "Collection Fee",
  "/admin/reminder-mail": "Fee Reminder Mail",
  "/admin/fee-management": "Fees Management",
  "/admin/fee-management/add": "Add Fee",
  "/admin/fee-management/collection": "Collection Fee",
  "/admin/homework": "Homework",
  "/admin/examinations": "Examinations",
  "/admin/results": "Results / Marks",
  "/admin/notices": "Notice Board",
  "/admin/employees": "Employee Management",
  "/admin/salary": "Salary Management",
  "/admin/parents": "Parents",
  "/admin/reports": "Reports",
  "/admin/settings": "Settings",
  "/admin/profile": "Admin Profile",
  "/teacher": "Dashboard",
  "/teacher/students": "My Students",
  "/teacher/attendance": "Mark Attendance",
  "/teacher/marks": "Marks / Results",
  "/teacher/homework": "Homework",
  "/teacher/exams": "Examinations",
  "/teacher/notices": "Notice Board",
  "/teacher/profile": "My Profile",
  "/student": "Dashboard",
  "/student/attendance": "My Attendance",
  "/student/homework": "Homework",
  "/student/results": "My Results",
  "/student/fees": "Fee Status",
  "/student/fee-status": "Fee Status",
  "/student/notices": "Notice Board",
  "/student/exams": "Examinations",
  "/student/profile": "My Profile",
};

function resolveTitle(pathname: string) {
  if (TITLES[pathname]) return TITLES[pathname];
  const base = "/" + pathname.split("/").slice(1, 3).join("/");
  return TITLES[base] ?? "School ERP";
}

export function AppLayout({ role }: { role: Role }) {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const location = useLocation();

  React.useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar role={role} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Header onMenuClick={() => setSidebarOpen(true)} title={resolveTitle(location.pathname)} />
        <main className="flex-1 p-3 sm:p-4 md:p-6">
          <div className="animate-in-fade mx-auto max-w-[1400px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

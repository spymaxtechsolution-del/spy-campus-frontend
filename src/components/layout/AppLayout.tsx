import * as React from "react";
import { Outlet, useLocation } from "react-router-dom";
import type { Role } from "@/types";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { usePageMeta } from "@/hooks/usePageMeta";

const TITLES: Record<string, string> = {
  "/admin": "Dashboard",
  "/admin/students": "Students",
  "/admin/teachers": "Teachers",
  "/admin/classes": "Classes",
  "/admin/attendance": "Attendance",
  "/admin/fees": "Fees Management",
  "/admin/fees/add": "Add Fee",
  "/admin/fees/collection": "Fee Collection",
  "/admin/reminder-mail": "Fee Reminders",
  "/admin/fee-management": "Fees Management",
  "/admin/fee-management/add": "Add Fee",
  "/admin/fee-management/collection": "Fee Collection",
  "/admin/homework": "Homework",
  "/admin/examinations": "Examinations",
  "/admin/results": "Marks & Results",
  "/admin/notices": "Notices",
  "/admin/employees": "Employees",
  "/admin/salary": "Salary Management",
  "/admin/parents": "Parents",
  "/admin/reports": "Reports",
  "/admin/support-queries": "Support & Query",
  "/admin/settings": "Settings",
  "/admin/profile": "Profile",
  "/teacher": "Dashboard",
  "/teacher/students": "My Students",
  "/teacher/attendance": "Attendance",
  "/teacher/marks": "Marks & Results",
  "/teacher/homework": "Homework",
  "/teacher/exams": "Examinations",
  "/teacher/notices": "Notices",
  "/teacher/profile": "Profile",
  "/student": "Dashboard",
  "/student/attendance": "Attendance",
  "/student/homework": "Homework",
  "/student/results": "Marks & Results",
  "/student/fees": "Fee Status",
  "/student/fee-status": "Fee Status",
  "/student/notices": "Notices",
  "/student/exams": "Examinations",
  "/student/profile": "Profile",
};

function resolveTitle(pathname: string): string {
  if (TITLES[pathname]) return TITLES[pathname];
  if (pathname.startsWith("/admin/students/") && pathname.length > "/admin/students/".length) {
    return "Student Profile";
  }
  const base = "/" + pathname.split("/").slice(1, 3).join("/");
  return TITLES[base] ?? "Dashboard";
}

export function AppLayout({ role }: { role: Role }) {
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const location = useLocation();
  const currentTitle = resolveTitle(location.pathname);

  React.useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  usePageMeta({
    title: `${currentTitle} | Spy Campus`,
    robots: "noindex, nofollow",
  });

  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar role={role} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Header onMenuClick={() => setSidebarOpen(true)} title={currentTitle} />
        <main className="flex-1 p-3 sm:p-4 md:p-6">
          <div className="animate-in-fade mx-auto max-w-[1400px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

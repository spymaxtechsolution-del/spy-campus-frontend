import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, Users, GraduationCap, School, CalendarCheck, Wallet,
  BookOpen, FileEdit, ClipboardList, Megaphone, Briefcase, Banknote,
  UserRound, BarChart3, Settings, X, ShieldCheck, Receipt, Mail, LifeBuoy,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";
import { useSchoolBranding } from "@/hooks/useSchoolBranding";
import spyCampusLogo from "@/assets/spy-campus-logo-sm.png";

interface NavItem {
  label: string;
  to: string;
  icon: React.ElementType;
}

const adminNav: NavItem[] = [
  { label: "Dashboard", to: "/admin", icon: LayoutDashboard },
  { label: "Students", to: "/admin/students", icon: Users },
  { label: "Teachers", to: "/admin/teachers", icon: GraduationCap },
  { label: "Classes", to: "/admin/classes", icon: School },
  { label: "Attendance", to: "/admin/attendance", icon: CalendarCheck },
  { label: "Fees", to: "/admin/fees", icon: Wallet },
  { label: "Reminder Mail", to: "/admin/reminder-mail", icon: Mail },
  { label: "Homework", to: "/admin/homework", icon: BookOpen },
  { label: "Examinations", to: "/admin/examinations", icon: FileEdit },
  { label: "Results / Marks", to: "/admin/results", icon: ClipboardList },
  { label: "Notice Board", to: "/admin/notices", icon: Megaphone },
  { label: "Employees", to: "/admin/employees", icon: Briefcase },
  { label: "Salary", to: "/admin/salary", icon: Banknote },
  { label: "Parents", to: "/admin/parents", icon: UserRound },
  { label: "Reports", to: "/admin/reports", icon: BarChart3 },
  { label: "Support & Query", to: "/admin/support-queries", icon: LifeBuoy },
  { label: "Settings", to: "/admin/settings", icon: Settings },
  { label: "Profile", to: "/admin/profile", icon: UserRound },
];

const teacherNav: NavItem[] = [
  { label: "Dashboard", to: "/teacher", icon: LayoutDashboard },
  { label: "My Students", to: "/teacher/students", icon: Users },
  { label: "Attendance", to: "/teacher/attendance", icon: CalendarCheck },
  { label: "Marks / Results", to: "/teacher/marks", icon: ClipboardList },
  { label: "Homework", to: "/teacher/homework", icon: BookOpen },
  { label: "Exams", to: "/teacher/exams", icon: FileEdit },
  { label: "Notice Board", to: "/teacher/notices", icon: Megaphone },
  { label: "Profile", to: "/teacher/profile", icon: UserRound },
];

const studentNav: NavItem[] = [
  { label: "Dashboard", to: "/student", icon: LayoutDashboard },
  { label: "Attendance", to: "/student/attendance", icon: CalendarCheck },
  { label: "Homework", to: "/student/homework", icon: BookOpen },
  { label: "Results", to: "/student/results", icon: ClipboardList },
  { label: "Fee Status", to: "/student/fees", icon: Receipt },
  { label: "Notice Board", to: "/student/notices", icon: Megaphone },
  { label: "Exams", to: "/student/exams", icon: FileEdit },
  { label: "Profile", to: "/student/profile", icon: UserRound },
];

const NAV: Record<Role, NavItem[]> = { admin: adminNav, teacher: teacherNav, student: studentNav };

export function Sidebar({
  role,
  open,
  onClose,
}: {
  role: Role;
  open: boolean;
  onClose: () => void;
}) {
  const items = NAV[role];
  const { schoolName, logoUrl } = useSchoolBranding(role);

  // For Admin: preserve official Spy Campus branding with admin logo.
  // For Teacher & Student: show dynamic school name and school logo.
  const isSchoolStaffOrStudent = role === "teacher" || role === "student";
  const displayName = isSchoolStaffOrStudent
    ? (schoolName || (role === "teacher" ? "Teacher Portal" : "Student Portal"))
    : "Spy Campus";
  const displayLogo = logoUrl || spyCampusLogo;
  const displaySubtitle = `${role} Portal`;

  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-navy-950/40 lg:hidden" onClick={onClose} aria-hidden />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-navy-900 text-navy-100 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b border-white/5 px-5 py-5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg overflow-hidden bg-white/10 p-0.5 border border-white/10">
              <img
                src={displayLogo}
                alt={`${displayName} Logo`}
                width={36}
                height={36}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-contain rounded"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = spyCampusLogo;
                }}
              />
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p
                className="font-display text-sm font-bold text-white truncate"
                title={displayName}
              >
                {displayName}
              </p>
              <p className="text-[11px] text-navy-300 capitalize truncate">
                {displaySubtitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-navy-300 hover:text-white lg:hidden shrink-0 ml-1"
            aria-label="Close navigation sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="scrollbar-thin flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === `/${role}`}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-navy-800 text-white shadow-inner"
                    : "text-navy-300 hover:bg-navy-800/60 hover:text-white"
                )
              }
            >
              <item.icon className="h-4.5 w-4.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mx-3 mb-4 rounded-xl bg-navy-800/70 p-4">
          <p className="text-xs font-semibold text-gold-300">Academic Year</p>
          <p className="mt-0.5 text-sm font-semibold text-white">2025 – 2026</p>
        </div>
      </aside>
    </>
  );
}

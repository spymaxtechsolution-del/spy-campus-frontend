import * as React from "react";
import {
  Menu, Search, Bell, LogOut, User, Settings, ChevronDown, X,
  Users, GraduationCap, School, CalendarCheck, Wallet, BookOpen,
  FileEdit, ClipboardList, Megaphone, Briefcase, Banknote, UserRound,
  BarChart3, Mail, ArrowRight,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { initials, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useAdminLogo } from "@/hooks/useAdminLogo";
import { useStudentProfileImage } from "@/hooks/useStudentProfileImage";
import type { Role } from "@/types";

interface SearchItem {
  id: string;
  title: string;
  description: string;
  path: string;
  icon: React.ElementType;
  keywords: string[];
  category: "Management" | "Academic" | "Finance" | "Communication" | "Administration" | "Personal";
}

const ADMIN_SEARCH_ITEMS: SearchItem[] = [
  {
    id: "admin-students",
    title: "Students Management",
    description: "Profiles, admission records & roll list",
    path: "/admin/students",
    icon: Users,
    keywords: ["student", "students", "admission", "enroll", "enrollment", "roll", "pupil", "pupils", "kids"],
    category: "Management",
  },
  {
    id: "admin-teachers",
    title: "Teachers Management",
    description: "Faculty directory, subjects & designations",
    path: "/admin/teachers",
    icon: GraduationCap,
    keywords: ["teacher", "teachers", "faculty", "staff", "sir", "mam", "instructor"],
    category: "Management",
  },
  {
    id: "admin-classes",
    title: "Class Management",
    description: "Classes, sections & assigned class teachers",
    path: "/admin/classes",
    icon: School,
    keywords: ["class", "classes", "section", "grade", "classroom"],
    category: "Academic",
  },
  {
    id: "admin-attendance",
    title: "Attendance Overview",
    description: "School-wide daily attendance statistics",
    path: "/admin/attendance",
    icon: CalendarCheck,
    keywords: ["attendance", "present", "absent", "roll call", "daily"],
    category: "Academic",
  },
  {
    id: "admin-fees",
    title: "Fees Management",
    description: "Fee structures, student dues & receipts",
    path: "/admin/fees",
    icon: Wallet,
    keywords: ["fee", "fees", "payment", "due", "dues", "collection", "receipt", "challan"],
    category: "Finance",
  },
  {
    id: "admin-reminders",
    title: "Fee Reminder Mail",
    description: "Automated email notifications for fee dues",
    path: "/admin/reminder-mail",
    icon: Mail,
    keywords: ["reminder", "mail", "email", "notification", "pending fee", "alert"],
    category: "Finance",
  },
  {
    id: "admin-homework",
    title: "Homework",
    description: "Monitor homework assigned across all classes",
    path: "/admin/homework",
    icon: BookOpen,
    keywords: ["homework", "assignment", "assignments", "task", "tasks", "submission"],
    category: "Academic",
  },
  {
    id: "admin-exams",
    title: "Examinations",
    description: "Exam schedules, dates, rooms & timetables",
    path: "/admin/examinations",
    icon: FileEdit,
    keywords: ["exam", "exams", "examination", "test", "schedule", "timetable"],
    category: "Academic",
  },
  {
    id: "admin-results",
    title: "Results & Marks",
    description: "Student exam marks, report cards & grades",
    path: "/admin/results",
    icon: ClipboardList,
    keywords: ["result", "results", "mark", "marks", "grade", "report card", "score"],
    category: "Academic",
  },
  {
    id: "admin-notices",
    title: "Notice Board",
    description: "Publish school notices, events & circulars",
    path: "/admin/notices",
    icon: Megaphone,
    keywords: ["notice", "notices", "announcement", "circular", "event", "events"],
    category: "Communication",
  },
  {
    id: "admin-employees",
    title: "Employee Management",
    description: "Non-teaching staff & school personnel",
    path: "/admin/employees",
    icon: Briefcase,
    keywords: ["employee", "employees", "staff", "worker", "non-teaching"],
    category: "Management",
  },
  {
    id: "admin-salary",
    title: "Salary Management",
    description: "Staff payroll, monthly salaries & pay slips",
    path: "/admin/salary",
    icon: Banknote,
    keywords: ["salary", "payroll", "pay", "wage", "wages", "payslip"],
    category: "Finance",
  },
  {
    id: "admin-parents",
    title: "Parents Directory",
    description: "Parent & guardian contacts linked to students",
    path: "/admin/parents",
    icon: UserRound,
    keywords: ["parent", "parents", "guardian", "father", "mother", "family"],
    category: "Management",
  },
  {
    id: "admin-reports",
    title: "Reports Management",
    description: "Generate & export PDF/Excel reports & analytics",
    path: "/admin/reports",
    icon: BarChart3,
    keywords: ["report", "reports", "export", "pdf", "excel", "analytics", "summary", "download"],
    category: "Administration",
  },
  {
    id: "admin-settings",
    title: "Settings",
    description: "School profile, academic year & preferences",
    path: "/admin/settings",
    icon: Settings,
    keywords: ["setting", "settings", "configuration", "school profile", "logo"],
    category: "Administration",
  },
  {
    id: "admin-profile",
    title: "Admin Profile",
    description: "Account details & admin credentials",
    path: "/admin/profile",
    icon: User,
    keywords: ["profile", "admin", "account", "my profile"],
    category: "Personal",
  },
];

const TEACHER_SEARCH_ITEMS: SearchItem[] = [
  {
    id: "teacher-students",
    title: "My Students",
    description: "Assigned class students, roll list & records",
    path: "/teacher/students",
    icon: Users,
    keywords: ["student", "students", "my students", "class", "roll", "pupil", "names"],
    category: "Management",
  },
  {
    id: "teacher-attendance",
    title: "Mark Attendance",
    description: "Take daily student attendance for your class",
    path: "/teacher/attendance",
    icon: CalendarCheck,
    keywords: ["attendance", "mark", "present", "absent", "roll call"],
    category: "Academic",
  },
  {
    id: "teacher-marks",
    title: "Marks & Results",
    description: "Enter and update student test and exam marks",
    path: "/teacher/marks",
    icon: ClipboardList,
    keywords: ["mark", "marks", "result", "results", "score", "grade", "entry"],
    category: "Academic",
  },
  {
    id: "teacher-homework",
    title: "Homework",
    description: "Assign new homework and review student tasks",
    path: "/teacher/homework",
    icon: BookOpen,
    keywords: ["homework", "assignment", "assignments", "task", "tasks", "assign"],
    category: "Academic",
  },
  {
    id: "teacher-exams",
    title: "Examinations",
    description: "View class exam timetables and invigilation",
    path: "/teacher/exams",
    icon: FileEdit,
    keywords: ["exam", "exams", "test", "schedule", "timetable"],
    category: "Academic",
  },
  {
    id: "teacher-notices",
    title: "Notice Board",
    description: "School circulars, teacher updates & announcements",
    path: "/teacher/notices",
    icon: Megaphone,
    keywords: ["notice", "notices", "announcement", "circular", "event"],
    category: "Communication",
  },
  {
    id: "teacher-profile",
    title: "My Profile",
    description: "Teacher details, assigned classes & subjects",
    path: "/teacher/profile",
    icon: User,
    keywords: ["profile", "account", "teacher", "subject", "details"],
    category: "Personal",
  },
];

const STUDENT_SEARCH_ITEMS: SearchItem[] = [
  {
    id: "student-attendance",
    title: "My Attendance",
    description: "Track present days & annual attendance percentage",
    path: "/student/attendance",
    icon: CalendarCheck,
    keywords: ["attendance", "present", "absent", "days", "leave", "percentage"],
    category: "Academic",
  },
  {
    id: "student-homework",
    title: "Homework",
    description: "View pending and completed subject homework",
    path: "/student/homework",
    icon: BookOpen,
    keywords: ["homework", "assignment", "assignments", "task", "due", "subject"],
    category: "Academic",
  },
  {
    id: "student-results",
    title: "My Results",
    description: "Check exam scores, grades and report cards",
    path: "/student/results",
    icon: ClipboardList,
    keywords: ["result", "results", "mark", "marks", "grade", "score", "report card"],
    category: "Academic",
  },
  {
    id: "student-fees",
    title: "Fee Status",
    description: "View fee receipts, breakdown & pending dues",
    path: "/student/fees",
    icon: Wallet,
    keywords: ["fee", "fees", "due", "dues", "payment", "receipt", "challan"],
    category: "Finance",
  },
  {
    id: "student-notices",
    title: "Notice Board",
    description: "Read school announcements, holidays & circulars",
    path: "/student/notices",
    icon: Megaphone,
    keywords: ["notice", "notices", "announcement", "circular", "holiday", "event"],
    category: "Communication",
  },
  {
    id: "student-exams",
    title: "Examinations",
    description: "Exam timetables, schedules, timings & rooms",
    path: "/student/exams",
    icon: FileEdit,
    keywords: ["exam", "exams", "test", "timetable", "schedule", "date sheet"],
    category: "Academic",
  },
  {
    id: "student-profile",
    title: "My Profile",
    description: "Personal, academic and family details",
    path: "/student/profile",
    icon: User,
    keywords: ["profile", "details", "roll", "admission", "id card"],
    category: "Personal",
  },
];

const NOTIFICATIONS = [
  { id: 1, title: "Fee payment received", detail: "₹42,000 from Rohan Verma, Class 7-B", time: "10 min ago" },
  { id: 2, title: "New homework submitted", detail: "3 students submitted Mathematics HW", time: "1 hr ago" },
  { id: 3, title: "Notice published", detail: "Annual Sports Day 2026", time: "3 hr ago" },
];

function getSearchItemsForRole(role?: Role): SearchItem[] {
  switch (role) {
    case "admin":
      return ADMIN_SEARCH_ITEMS;
    case "teacher":
      return TEACHER_SEARCH_ITEMS;
    case "student":
      return STUDENT_SEARCH_ITEMS;
    default:
      return [];
  }
}

function getPlaceholder(role?: Role): string {
  switch (role) {
    case "admin":
      return "Search students, teachers, fees, exams…";
    case "teacher":
      return "Search students, homework, exams…";
    case "student":
      return "Search homework, exams, notices, fees…";
    default:
      return "Search…";
  }
}

export function Header({ onMenuClick, title }: { onMenuClick: () => void; title: string }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { logoUrl: adminLogoUrl } = useAdminLogo(undefined, user?.role === "admin");
  const { imageUrl: studentPhotoUrl } = useStudentProfileImage(
    user?.role === "student" ? user?.studentId : undefined,
    user?.role === "student" ? user?.schoolId : undefined,
    user?.role === "student"
  );

  const [query, setQuery] = React.useState("");
  const [isOpen, setIsOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [highlightedIndex, setHighlightedIndex] = React.useState(0);

  const desktopContainerRef = React.useRef<HTMLDivElement>(null);
  const desktopInputRef = React.useRef<HTMLInputElement>(null);
  const mobileInputRef = React.useRef<HTMLInputElement>(null);

  const items = React.useMemo(() => getSearchItemsForRole(user?.role), [user?.role]);

  const filteredItems = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // When empty, show top 6 quick suggestions
      return items.slice(0, 6);
    }
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [items, query]);

  // Global Ctrl+K / Cmd+K shortcut
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        desktopInputRef.current?.focus();
        desktopInputRef.current?.select();
        setIsOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Click outside listener for desktop dropdown
  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (desktopContainerRef.current && !desktopContainerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (item: SearchItem) => {
    navigate(item.path);
    setQuery("");
    setIsOpen(false);
    setMobileOpen(false);
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) {
      if (filteredItems.length > 0) {
        handleSelect(filteredItems[0]);
      }
      return;
    }

    if (highlightedIndex >= 0 && highlightedIndex < filteredItems.length) {
      handleSelect(filteredItems[highlightedIndex]);
      return;
    }

    if (filteredItems.length > 0) {
      handleSelect(filteredItems[0]);
      return;
    }

    // Role-based smart fallback navigation
    if (user?.role === "admin") {
      navigate("/admin/students");
    } else if (user?.role === "teacher") {
      navigate("/teacher/students");
    } else if (user?.role === "student") {
      navigate("/student/homework");
    }
    setQuery("");
    setIsOpen(false);
    setMobileOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (filteredItems.length > 0 ? (prev + 1) % filteredItems.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        filteredItems.length > 0 ? (prev - 1 + filteredItems.length) % filteredItems.length : 0
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      handleSearchSubmit();
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setMobileOpen(false);
    }
  };

  if (!user) return null;

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-navy-100 bg-white/90 px-4 backdrop-blur sm:px-6">
        <button
          onClick={onMenuClick}
          className="rounded-md p-2 text-navy-600 hover:bg-navy-50 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-lg font-semibold text-navy-900">{title}</h1>
        </div>

        {/* Desktop Search Bar & Button */}
        <div ref={desktopContainerRef} className="relative hidden max-w-sm flex-1 md:block">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <button
              type="submit"
              aria-label="Search"
              title="Click to search"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900 transition-colors"
            >
              <Search className="h-4 w-4" />
            </button>
            <input
              id="header-search-input"
              ref={desktopInputRef}
              type="text"
              aria-label={getPlaceholder(user.role)}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
                setHighlightedIndex(0);
              }}
              onFocus={() => setIsOpen(true)}
              onKeyDown={handleKeyDown}
              placeholder={getPlaceholder(user.role)}
              className="h-9 w-full rounded-lg border border-navy-200 bg-navy-50/60 pl-9 pr-20 text-sm text-navy-800 placeholder:text-slate-400 focus:border-navy-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy-400"
            />
            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setIsOpen(false);
                  }}
                  className="rounded p-0.5 text-slate-400 hover:text-slate-600 hover:bg-navy-100 transition-colors"
                  aria-label="Clear search query"
                  title="Clear"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Search button"
                title="Search"
                className="inline-flex items-center gap-1 rounded bg-navy-700 px-2.5 py-1 text-xs font-medium text-white shadow-xs transition-colors hover:bg-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-400"
              >
                <span>Search</span>
              </button>
            </div>
          </form>

          {/* Desktop Search Dropdown */}
          {isOpen && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-96 overflow-y-auto rounded-xl border border-navy-200 bg-white p-2 shadow-xl animate-in fade-in-0 zoom-in-95 duration-150">
              <div className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>{query ? "Search Results" : "Quick Shortcuts"}</span>
                <span className="text-[10px] lowercase text-slate-400">Press Enter or click Search</span>
              </div>
              {filteredItems.length === 0 ? (
                <div className="py-6 text-center text-sm text-slate-500">
                  <Search className="mx-auto mb-2 h-5 w-5 text-slate-300" />
                  <p>No direct matches for &ldquo;{query}&rdquo;</p>
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-royal-600 hover:underline"
                  >
                    Search in dashboard directory <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-0.5">
                  {filteredItems.map((item, index) => {
                    const Icon = item.icon;
                    const isSelected = index === highlightedIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item)}
                        onMouseEnter={() => setHighlightedIndex(index)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors",
                          isSelected ? "bg-navy-50 text-navy-900" : "text-navy-700 hover:bg-navy-50/70"
                        )}
                      >
                        <div
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                            isSelected ? "bg-navy-600 text-white" : "bg-navy-100/70 text-navy-700"
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-navy-900">{item.title}</p>
                          <p className="truncate text-[11px] text-slate-500">{item.description}</p>
                        </div>
                        <Badge variant="default" className="shrink-0 text-[10px] font-normal px-1.5 py-0">
                          {item.category}
                        </Badge>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Search Toggle Button */}
        <button
          onClick={() => {
            setMobileOpen(!mobileOpen);
            setTimeout(() => mobileInputRef.current?.focus(), 80);
          }}
          className="rounded-md p-2 text-navy-600 hover:bg-navy-50 md:hidden"
          aria-label="Search"
          title="Search"
        >
          <Search className="h-5 w-5" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="relative rounded-md p-2 text-navy-600 hover:bg-navy-50" aria-label="Notifications">
              <Bell className="h-5 w-5" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-error-500 ring-2 ring-white" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel className="flex items-center justify-between">
              Notifications
              <Badge variant="error">{NOTIFICATIONS.length} new</Badge>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {NOTIFICATIONS.map((n) => (
              <DropdownMenuItem key={n.id} className="flex-col items-start gap-0.5 py-2.5">
                <span className="text-sm font-medium text-navy-800">{n.title}</span>
                <span className="text-xs text-slate-500">{n.detail}</span>
                <span className="text-[11px] text-slate-400">{n.time}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              aria-label="Open user account menu"
              className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-2 hover:bg-navy-50"
            >
              <Avatar className="h-8 w-8">
                <AvatarImage
                  src={
                    user.role === "admin" && adminLogoUrl
                      ? adminLogoUrl
                      : user.role === "student" && studentPhotoUrl
                      ? studentPhotoUrl
                      : user.avatarUrl
                  }
                  alt={user.name}
                />
                <AvatarFallback>{initials(user.name)}</AvatarFallback>
              </Avatar>
              <div className="hidden text-left sm:block">
                <p className="text-sm font-semibold leading-tight text-navy-900">{user.name}</p>
                <p className={cn("text-[11px] capitalize leading-tight text-slate-500")}>{user.role}</p>
              </div>
              <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate(`/${user.role}/profile`)}>
              <User className="h-4 w-4" /> Profile
            </DropdownMenuItem>
            {user.role === "admin" && (
              <DropdownMenuItem onClick={() => navigate("/admin/settings")}>
                <Settings className="h-4 w-4" /> Settings
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              destructive
              onClick={async () => {
                await logout();
                navigate("/login");
              }}
            >
              <LogOut className="h-4 w-4" /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      {/* Mobile Search Overlay Bar */}
      {mobileOpen && (
        <div className="sticky top-16 z-20 border-b border-navy-100 bg-white p-3 shadow-md md:hidden animate-in slide-in-from-top-2 duration-150">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2">
            <div className="relative flex-1">
              <button
                type="submit"
                aria-label="Search"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <Search className="h-4 w-4" />
              </button>
              <input
                ref={mobileInputRef}
                type="text"
                aria-label={getPlaceholder(user.role)}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={getPlaceholder(user.role)}
                className="h-10 w-full rounded-lg border border-navy-200 bg-navy-50/60 pl-9 pr-9 text-sm text-navy-800 placeholder:text-slate-400 focus:border-navy-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-navy-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                  aria-label="Clear query"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="h-10 rounded-lg bg-navy-700 px-3 text-xs font-semibold text-white shadow-xs hover:bg-navy-800"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="h-10 rounded-lg border border-navy-200 px-2.5 text-xs font-medium text-navy-700 hover:bg-navy-50"
            >
              Close
            </button>
          </form>

          {/* Mobile Results */}
          <div className="mt-2 max-h-60 overflow-y-auto divide-y divide-navy-50 rounded-lg border border-navy-100 bg-white">
            {filteredItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-navy-50"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-navy-100 text-navy-700">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-navy-900">{item.title}</p>
                    <p className="truncate text-[11px] text-slate-500">{item.description}</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

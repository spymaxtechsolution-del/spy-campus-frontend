import * as React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ToastProvider } from "@/components/ui/toast";
import { CookieConsentProvider } from "@/context/CookieConsentContext";
import { CookieConsentBanner } from "@/components/shared/CookieConsentBanner";
import { ProtectedRoute } from "@/components/shared/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { TeacherStudentsProvider } from "@/context/TeacherStudentsContext";
import { RouteLoading } from "@/components/shared/RouteLoading";

// Public pages
const LoginPage = React.lazy(() => import("@/pages/auth/LoginPage"));
const PrivacyPolicyPage = React.lazy(() => import("@/pages/PrivacyPolicyPage"));
const NotFoundPage = React.lazy(() => import("@/pages/NotFoundPage"));

// Admin pages
const AdminDashboard = React.lazy(() => import("@/pages/admin/AdminDashboard"));
const StudentsListPage = React.lazy(() => import("@/pages/admin/students/StudentsListPage"));
const StudentProfilePageAdmin = React.lazy(() => import("@/pages/admin/students/StudentProfilePage"));
const TeachersListPage = React.lazy(() => import("@/pages/admin/teachers/TeachersListPage"));
const ClassesPage = React.lazy(() => import("@/pages/admin/ClassesPage"));
const AdminAttendancePage = React.lazy(() => import("@/pages/admin/AdminAttendancePage"));
const FeesPage = React.lazy(() => import("@/pages/admin/FeesPage"));
const AddFeePage = React.lazy(() => import("@/pages/admin/fees/AddFeePage"));
const CollectionFeePage = React.lazy(() => import("@/pages/admin/fees/CollectionFeePage"));
const ReminderMailPage = React.lazy(() => import("@/pages/admin/reminders/ReminderMailPage"));
const AdminHomeworkPage = React.lazy(() => import("@/pages/admin/AdminHomeworkPage"));
const ExaminationsPage = React.lazy(() => import("@/pages/admin/ExaminationsPage"));
const ResultsPage = React.lazy(() => import("@/pages/admin/ResultsPage"));
const NoticesPage = React.lazy(() => import("@/pages/admin/NoticesPage"));
const EmployeesPage = React.lazy(() => import("@/pages/admin/EmployeesPage"));
const SalaryPage = React.lazy(() => import("@/pages/admin/SalaryPage"));
const ParentsPage = React.lazy(() => import("@/pages/admin/ParentsPage"));
const ReportsPage = React.lazy(() => import("@/pages/admin/ReportsPage"));
const SupportQueryPage = React.lazy(() => import("@/pages/admin/support-query/SupportQueryPage"));
const SettingsPage = React.lazy(() => import("@/pages/admin/SettingsPage"));
const AdminProfilePage = React.lazy(() => import("@/pages/admin/AdminProfilePage"));

// Teacher pages
const TeacherDashboard = React.lazy(() => import("@/pages/teacher/TeacherDashboard"));
const MyStudentsPage = React.lazy(() => import("@/pages/teacher/MyStudentsPage"));
const TeacherAttendancePage = React.lazy(() => import("@/pages/teacher/TeacherAttendancePage"));
const TeacherMarksPage = React.lazy(() => import("@/pages/teacher/TeacherMarksPage"));
const TeacherHomeworkPage = React.lazy(() => import("@/pages/teacher/TeacherHomeworkPage"));
const TeacherExamsPage = React.lazy(() => import("@/pages/teacher/TeacherExamsPage"));
const TeacherNoticesPage = React.lazy(() => import("@/pages/teacher/TeacherNoticesPage"));
const TeacherProfilePage = React.lazy(() => import("@/pages/teacher/TeacherProfilePage"));

// Student pages
const StudentDashboard = React.lazy(() => import("@/pages/student/StudentDashboard"));
const StudentAttendancePage = React.lazy(() => import("@/pages/student/StudentAttendancePage"));
const StudentHomeworkPage = React.lazy(() => import("@/pages/student/StudentHomeworkPage"));
const StudentResultsPage = React.lazy(() => import("@/pages/student/StudentResultsPage"));
const StudentFeeStatusPage = React.lazy(() => import("@/pages/student/StudentFeeStatusPage"));
const StudentNoticesPage = React.lazy(() => import("@/pages/student/StudentNoticesPage"));
const StudentExamsPage = React.lazy(() => import("@/pages/student/StudentExamsPage"));
const StudentProfilePage = React.lazy(() => import("@/pages/student/StudentProfilePage"));

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <RouteLoading />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}`} replace />;
}

function AppRoutes() {
  return (
    <React.Suspense fallback={<RouteLoading />}>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
        <Route path="/fees" element={<Navigate to="/admin/fees" replace />} />
        <Route path="/fees/add" element={<Navigate to="/admin/fees/add" replace />} />
        <Route path="/fees/collection" element={<Navigate to="/admin/fees/collection" replace />} />

        {/* Admin Routes */}
        <Route element={<ProtectedRoute allow={["admin"]} />}>
          <Route element={<AppLayout role="admin" />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/students" element={<StudentsListPage />} />
            <Route path="/admin/students/:id" element={<StudentProfilePageAdmin />} />
            <Route path="/admin/teachers" element={<TeachersListPage />} />
            <Route path="/admin/classes" element={<ClassesPage />} />
            <Route path="/admin/attendance" element={<AdminAttendancePage />} />
            <Route path="/admin/fees" element={<FeesPage />} />
            <Route path="/admin/fees/add" element={<AddFeePage />} />
            <Route path="/admin/fees/collection" element={<CollectionFeePage />} />
            <Route path="/admin/reminder-mail" element={<ReminderMailPage />} />
            <Route path="/admin/fee-management" element={<Navigate to="/admin/fees" replace />} />
            <Route path="/admin/fee-management/add" element={<Navigate to="/admin/fees/add" replace />} />
            <Route path="/admin/fee-management/collection" element={<Navigate to="/admin/fees/collection" replace />} />
            <Route path="/admin/homework" element={<AdminHomeworkPage />} />
            <Route path="/admin/examinations" element={<ExaminationsPage />} />
            <Route path="/admin/results" element={<ResultsPage />} />
            <Route path="/admin/notices" element={<NoticesPage />} />
            <Route path="/admin/employees" element={<EmployeesPage />} />
            <Route path="/admin/salary" element={<SalaryPage />} />
            <Route path="/admin/parents" element={<ParentsPage />} />
            <Route path="/admin/reports" element={<ReportsPage />} />
            <Route path="/admin/support-queries" element={<SupportQueryPage />} />
            <Route path="/admin/settings" element={<SettingsPage />} />
            <Route path="/admin/profile" element={<AdminProfilePage />} />
          </Route>
        </Route>

        {/* Teacher Routes */}
        <Route element={<ProtectedRoute allow={["teacher"]} />}>
          <Route
            element={
              <TeacherStudentsProvider>
                <AppLayout role="teacher" />
              </TeacherStudentsProvider>
            }
          >
            <Route path="/teacher" element={<TeacherDashboard />} />
            <Route path="/teacher/students" element={<MyStudentsPage />} />
            <Route path="/teacher/attendance" element={<TeacherAttendancePage />} />
            <Route path="/teacher/marks" element={<TeacherMarksPage />} />
            <Route path="/teacher/homework" element={<TeacherHomeworkPage />} />
            <Route path="/teacher/exams" element={<TeacherExamsPage />} />
            <Route path="/teacher/notices" element={<TeacherNoticesPage />} />
            <Route path="/teacher/profile" element={<TeacherProfilePage />} />
          </Route>
        </Route>

        {/* Student Routes */}
        <Route element={<ProtectedRoute allow={["student"]} />}>
          <Route element={<AppLayout role="student" />}>
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/student/attendance" element={<StudentAttendancePage />} />
            <Route path="/student/homework" element={<StudentHomeworkPage />} />
            <Route path="/student/results" element={<StudentResultsPage />} />
            <Route path="/student/fees" element={<StudentFeeStatusPage />} />
            <Route path="/student/fee-status" element={<StudentFeeStatusPage />} />
            <Route path="/student/notices" element={<StudentNoticesPage />} />
            <Route path="/student/exams" element={<StudentExamsPage />} />
            <Route path="/student/profile" element={<StudentProfilePage />} />
          </Route>
        </Route>

        {/* 404 Catch-All */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </React.Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <CookieConsentProvider>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
            <CookieConsentBanner />
          </AuthProvider>
        </ToastProvider>
      </CookieConsentProvider>
    </BrowserRouter>
  );
}

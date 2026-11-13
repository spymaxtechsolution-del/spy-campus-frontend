import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ToastProvider } from "@/components/ui/toast";
import { ProtectedRoute } from "@/components/shared/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { TeacherStudentsProvider } from "@/context/TeacherStudentsContext";

import LoginPage from "@/pages/auth/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage";

import AdminDashboard from "@/pages/admin/AdminDashboard";
import StudentsListPage from "@/pages/admin/students/StudentsListPage";
import StudentProfilePageAdmin from "@/pages/admin/students/StudentProfilePage";
import TeachersListPage from "@/pages/admin/teachers/TeachersListPage";
import ClassesPage from "@/pages/admin/ClassesPage";
import AdminAttendancePage from "@/pages/admin/AdminAttendancePage";
import FeesPage from "@/pages/admin/FeesPage";
import AddFeePage from "@/pages/admin/fees/AddFeePage";
import CollectionFeePage from "@/pages/admin/fees/CollectionFeePage";
import ReminderMailPage from "@/pages/admin/reminders/ReminderMailPage";
import AdminHomeworkPage from "@/pages/admin/AdminHomeworkPage";
import ExaminationsPage from "@/pages/admin/ExaminationsPage";
import ResultsPage from "@/pages/admin/ResultsPage";
import NoticesPage from "@/pages/admin/NoticesPage";
import EmployeesPage from "@/pages/admin/EmployeesPage";
import SalaryPage from "@/pages/admin/SalaryPage";
import ParentsPage from "@/pages/admin/ParentsPage";
import ReportsPage from "@/pages/admin/ReportsPage";
import SettingsPage from "@/pages/admin/SettingsPage";
import AdminProfilePage from "@/pages/admin/AdminProfilePage";

import TeacherDashboard from "@/pages/teacher/TeacherDashboard";
import MyStudentsPage from "@/pages/teacher/MyStudentsPage";
import TeacherAttendancePage from "@/pages/teacher/TeacherAttendancePage";
import TeacherMarksPage from "@/pages/teacher/TeacherMarksPage";
import TeacherHomeworkPage from "@/pages/teacher/TeacherHomeworkPage";
import TeacherExamsPage from "@/pages/teacher/TeacherExamsPage";
import TeacherNoticesPage from "@/pages/teacher/TeacherNoticesPage";
import TeacherProfilePage from "@/pages/teacher/TeacherProfilePage";

import StudentDashboard from "@/pages/student/StudentDashboard";
import StudentAttendancePage from "@/pages/student/StudentAttendancePage";
import StudentHomeworkPage from "@/pages/student/StudentHomeworkPage";
import StudentResultsPage from "@/pages/student/StudentResultsPage";
import StudentFeeStatusPage from "@/pages/student/StudentFeeStatusPage";
import StudentNoticesPage from "@/pages/student/StudentNoticesPage";
import StudentExamsPage from "@/pages/student/StudentExamsPage";
import StudentProfilePage from "@/pages/student/StudentProfilePage";

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`/${user.role}`} replace />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/fees" element={<Navigate to="/admin/fees" replace />} />
      <Route path="/fees/add" element={<Navigate to="/admin/fees/add" replace />} />
      <Route path="/fees/collection" element={<Navigate to="/admin/fees/collection" replace />} />

      {/* Admin */}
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
          <Route path="/admin/settings" element={<SettingsPage />} />
          <Route path="/admin/profile" element={<AdminProfilePage />} />
        </Route>
      </Route>

      {/* Teacher */}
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

      {/* Student */}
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

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

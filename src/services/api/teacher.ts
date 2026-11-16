import { apiClient, type ApiEnvelope, getTeacherToken } from "./client";
import type { ApiExamItem, ApiNoticeItem, ApiHomeworkItem } from "./admin";

export interface TeacherLoginResponseData {
  token: string;
  schoolId: string;
  teacherId: string;
}

export interface TeacherProfileResponseData {
  schoolId: string;
  schoolName?: string;
  adminLogo?: string;
  teacherId: string;
  name: string;
  subject: string;
  assignClass: string | string[];
  email: string;
  phone: string;
  joiningDate: string;
  qualification: string;
  experience: number;
  address: string;
  dateOfBirth?: string;
  dob?: string;
  gender?: string;
  status?: string;
}

export interface TeacherAssignedStudent {
  studentId: string;
  studentName: string;
  rollNumber: string;
  classSection: string;
  dateOfBirth: string;
  gender: string;
  parentName: string;
  parentPhone: string;
}

/**
 * POST /teacher/auth/login
 * Body: { email, password, role: "TEACHER" }
 */
export function teacherLogin(email: string, password: string, role = "TEACHER") {
  return apiClient.post<ApiEnvelope<TeacherLoginResponseData>>("/teacher/auth/login", {
    email,
    password,
    role,
  });
}

/**
 * GET /teacher/profile?schoolId={schoolId}
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 */
export function getTeacherProfile(schoolId: string) {
  return apiClient.get<ApiEnvelope<TeacherProfileResponseData>>("/teacher/profile", {
    params: { schoolId },
  });
}

/**
 * GET /teacher/profile/image?schoolId={schoolId}
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 * Returns image bytes as binary Blob.
 */
export function getTeacherSchoolLogoBlob(schoolId: string) {
  return apiClient.get<Blob>("/teacher/profile/image", {
    params: { schoolId },
    responseType: "blob",
  });
}

/**
 * POST /teacher/auth/logout
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 */
export function teacherLogout() {
  return apiClient.post<ApiEnvelope<null>>("/teacher/auth/logout");
}

/**
 * GET /teacher/students?schoolId={schoolId}
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 */
export function getTeacherAssignedStudents(schoolId: string) {
  return apiClient.get<ApiEnvelope<TeacherAssignedStudent[]>>("/teacher/students", {
    params: { schoolId },
  });
}

export interface MarkTeacherAttendancePayload {
  schoolId: string;
  teacherId: string;
  studentId: string;
  class: string;
  date: string;
  subject: string;
  studentName: string;
  status: "PRESENT" | "ABSENT" | "LATE";
}

export interface MarkTeacherAttendanceResponseData {
  date: string;
  class: string;
}

export interface TeacherAttendanceSummaryData {
  totalStudents: number;
  totalPresent: number;
  totalAbsent: number;
  attendancePercentage: number;
}

/**
 * POST /teacher/attendance
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 */
export function markTeacherAttendance(payload: MarkTeacherAttendancePayload) {
  return apiClient.post<ApiEnvelope<MarkTeacherAttendanceResponseData>>("/teacher/attendance", payload);
}

/**
 * GET /teacher/attendance/summary?schoolId={schoolId}&teacherId={teacherId}
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 */
export function getTeacherAttendanceSummary(schoolId: string, teacherId: string) {
  return apiClient.get<ApiEnvelope<TeacherAttendanceSummaryData>>("/teacher/attendance/summary", {
    params: { schoolId, teacherId },
  });
}

/**
 * GET /teacher/exams?schoolId={schoolId}&teacherId={teacherId}
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 */
export function getTeacherExams(schoolId: string, teacherId: string) {
  return apiClient.get<ApiEnvelope<ApiExamItem[]>>("/teacher/exams", {
    params: { schoolId, teacherId },
  });
}

/**
 * GET /teacher/notices?schoolId={schoolId}&teacherId={teacherId}
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 */
export function getTeacherNotices(schoolId: string, teacherId: string) {
  return apiClient.get<ApiEnvelope<ApiNoticeItem[]>>("/teacher/notices", {
    params: { schoolId, teacherId },
  });
}

export interface CreateTeacherHomeworkPayload {
  schoolId: string;
  teacherId: string;
  className: string;
  subject: string;
  title: string;
  description: string;
  dueDate: string;
  priority: "HIGH" | "MEDIUM" | "LOW" | string;
}

export interface CreateTeacherHomeworkResponseData {
  homeworkId: string;
}

/**
 * POST /teacher/homework
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 */
export function createTeacherHomework(payload: CreateTeacherHomeworkPayload) {
  return apiClient.post<ApiEnvelope<CreateTeacherHomeworkResponseData>>("/teacher/homework", payload);
}

/**
 * GET /teacher/homework?schoolId={schoolId}&teacherId={teacherId}
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 */
export function getTeacherHomework(schoolId: string, teacherId: string) {
  return apiClient.get<ApiEnvelope<ApiHomeworkItem[]>>("/teacher/homework", {
    params: { schoolId, teacherId },
  });
}

/**
 * PATCH /teacher/homework/{homeworkId}/complete?schoolId={schoolId}&teacherId={teacherId}
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 */
export function completeTeacherHomework(homeworkId: string, schoolId: string, teacherId: string) {
  return apiClient.patch<ApiEnvelope<null>>(
    `/teacher/homework/${encodeURIComponent(homeworkId)}/complete`,
    null,
    {
      params: { schoolId, teacherId },
    }
  );
}

/**
 * DELETE /teacher/homework/{homeworkId}?schoolId={schoolId}&teacherId={teacherId}
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 */
export function deleteTeacherHomework(homeworkId: string, schoolId: string, teacherId: string) {
  return apiClient.delete<ApiEnvelope<null>>(`/teacher/homework/${encodeURIComponent(homeworkId)}`, {
    params: { schoolId, teacherId },
  });
}

export interface TeacherClassData {
  classId: string;
  schoolId: string;
  className: string;
  section: string;
  totalStudents: number;
  classTeacher: string | null;
}

/**
 * GET /api/teacher/classes/all?schoolId={schoolId}
 * Requires Authorization: Bearer <TEACHER_TOKEN>
 */
export function getTeacherClasses(schoolId: string) {
  const token = getTeacherToken();
  const path = apiClient.defaults.baseURL?.endsWith("/api")
    ? "/teacher/classes/all"
    : "/api/teacher/classes/all";

  return apiClient.get<ApiEnvelope<TeacherClassData[]>>(path, {
    params: { schoolId },
    headers: token ? { Authorization: `Bearer ${token.trim().replace(/^Bearer\s+/i, "")}` } : undefined,
  });
}





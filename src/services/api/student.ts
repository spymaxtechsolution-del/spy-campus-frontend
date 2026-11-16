import { apiClient, type ApiEnvelope } from "./client";
import type { ApiExamItem, ApiNoticeItem, ApiHomeworkItem } from "./admin";

export interface StudentLoginResponseData {
  token: string;
  schoolId: string;
  studentId: string;
  studentName: string;
}

export interface StudentProfileData {
  schoolId?: string;
  schoolName?: string;
  adminLogo?: string;
  studentId: string;
  studentName: string;
  classSection: string;
  rollNumber: string;
  email: string;
  phone: string;
  address: string;
  bloodGroup: string;
  dateOfBirth: string;
  fatherName: string;
  motherName: string;
  fatherMobile: string;
  motherMobile: string;
  occupation: string;
  contactName: string;
  relationship: string;
  contactPhone: string;
  admissionNumber: string;
  admissionDate: string;
  previousSchool: string;
  previousBoard: string;
  city?: string;
  state?: string;
  pincode?: string;
  gender?: string;
  status?: string;
  hostel?: boolean | string;
  transport?: boolean | string;
}

/**
 * POST /student/auth/login
 * Request: { email, password, role: "STUDENT" }
 */
export function studentLogin(email: string, password: string, role = "STUDENT") {
  return apiClient.post<ApiEnvelope<StudentLoginResponseData>>("/student/auth/login", {
    email,
    password,
    role,
  });
}

/**
 * POST /student/auth/logout
 * Requires Authorization: Bearer <STUDENT_TOKEN>
 */
export function studentLogout() {
  return apiClient.post<ApiEnvelope<null>>("/student/auth/logout");
}

/**
 * GET /student/profile
 * Requires Authorization: Bearer <STUDENT_TOKEN>
 */
export function getStudentProfile() {
  return apiClient.get<ApiEnvelope<StudentProfileData>>("/student/profile");
}

/**
 * GET /student/profile/logo?schoolId={schoolId}
 * Requires Authorization: Bearer <STUDENT_TOKEN>
 * Returns image bytes as binary Blob.
 */
export function getStudentSchoolLogoBlob(schoolId: string) {
  return apiClient.get<Blob>("/student/profile/logo", {
    params: { schoolId },
    responseType: "blob",
  });
}

export interface StudentAttendanceData {
  attendancePercentage: number;
  totalAttendanceDays: number;
  presentDays: number;
  absentDays: number;
  todayAttendance: "PRESENT" | "ABSENT" | "LATE" | string;
}

/**
 * GET /student/attendance?schoolId={schoolId}&studentId={studentId}
 * Requires Authorization: Bearer <STUDENT_TOKEN>
 */
export function getStudentAttendance(schoolId: string, studentId: string) {
  return apiClient.get<ApiEnvelope<StudentAttendanceData>>("/student/attendance", {
    params: { schoolId, studentId },
  });
}

/**
 * GET /student/exams?schoolId={schoolId}&studentId={studentId}
 * Requires Authorization: Bearer <STUDENT_TOKEN>
 */
export function getStudentExams(schoolId: string, studentId: string) {
  return apiClient.get<ApiEnvelope<ApiExamItem[]>>("/student/exams", {
    params: { schoolId, studentId },
  });
}

/**
 * GET /student/notices?schoolId={schoolId}&studentId={studentId}
 * Requires Authorization: Bearer <STUDENT_TOKEN>
 */
export function getStudentNotices(schoolId: string, studentId: string) {
  return apiClient.get<ApiEnvelope<ApiNoticeItem[]>>("/student/notices", {
    params: { schoolId, studentId },
  });
}

/**
 * GET /student/homework?schoolId={schoolId}&studentId={studentId}
 * Requires Authorization: Bearer <STUDENT_TOKEN>
 */
export function getStudentHomework(schoolId: string, studentId: string) {
  return apiClient.get<ApiEnvelope<ApiHomeworkItem[]>>("/student/homework", {
    params: { schoolId, studentId },
  });
}





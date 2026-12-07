import { apiClient, type ApiEnvelope } from "./client";
import type { StudentProfileData } from "./student";

/** Shape returned by GET /admin/profile — field names match the backend exactly. */
export interface AdminProfileResponseData {
  schoolId: string;
  adminfullname: string;
  primaryemail: string;
  contactphone: string;
  schoolName: string;
  affiliationboard: string;
  cbseaffiliationNo: string;
  schoolCode: string;
  campusaddress: string;
  academicYear: string;
}

/** GET /admin/profile — requires Authorization: Bearer <token> (added by the interceptor). */
export function getAdminProfile() {
  return apiClient.get<ApiEnvelope<AdminProfileResponseData>>("/admin/profile");
}

export interface CreateTeacherPayload {
  name: string;
  dateOfBirth: string;
  phone: string;
  email: string;
  address: string;
  employeeId: string;
  qualification: string;
  subject: string;
  experience: number;
  joiningDate: string;
  assignClass: string;
  username: string;
  password: string;
  role: "TEACHER";
}

export interface ApiTeacherItem {
  schoolId: string;
  teacherId: string;
  name: string;
  subject: string;
  assignClass: string;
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
  employeeId?: string;
  username?: string;
}

export interface UpdateTeacherPayload {
  subject: string;
  assignClass: string;
  phone: string;
}

/**
 * POST /admin/teachers
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function createTeacher(data: CreateTeacherPayload) {
  return apiClient.post<ApiEnvelope<any>>("/admin/teachers", data);
}

/**
 * GET /admin/teachers?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getTeachers(schoolId: string) {
  return apiClient.get<ApiEnvelope<ApiTeacherItem[]>>("/admin/teachers", {
    params: { schoolId },
  });
}

/**
 * PUT /admin/teachers/{teacherId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function updateTeacher(teacherId: string, data: UpdateTeacherPayload) {
  return apiClient.put<ApiEnvelope<null>>(`/admin/teachers/${encodeURIComponent(teacherId)}`, data);
}

/**
 * DELETE /admin/teachers/{teacherId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function deleteTeacher(teacherId: string) {
  return apiClient.delete<ApiEnvelope<any>>(`/admin/teachers/${encodeURIComponent(teacherId)}`);
}

// ----------------- ADMIN STUDENT APIS -----------------

export interface CreateStudentPayload {
  studentName: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  admissionNumber: string;
  admissionDate: string;
  classSection: string;
  rollNumber: string;
  previousSchool?: string;
  previousBoard?: string;
  fatherName: string;
  motherName: string;
  guardianName?: string;
  fatherMobile: string;
  motherMobile?: string;
  parentEmail?: string;
  occupation?: string;
  userId: string;
  password: string;
  role: "STUDENT";
  address: string;
  city: string;
  state: string;
  pincode: string;
  contactName: string;
  relationship: string;
  contactPhone: string;
  hostel: string;
  transport: string;
}

export interface CreateStudentResponseData {
  studentId: string;
  studentName: string;
  classSection: string;
  rollNumber: string;
  hostel?: boolean | string;
  transport?: boolean | string;
}

export interface ApiStudentListItem {
  studentId: string;
  studentName: string;
  classSection: string;
  rollNumber: string;
  parentPhone: string;
  hostel?: boolean | string;
  transport?: boolean | string;
}

export interface StudentCountResponseData {
  totalStudents: number;
}

/**
 * POST /admin/students
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function createStudent(data: CreateStudentPayload) {
  return apiClient.post<ApiEnvelope<CreateStudentResponseData>>("/admin/students", data);
}

/**
 * GET /admin/students?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getStudents(schoolId: string) {
  return apiClient.get<ApiEnvelope<ApiStudentListItem[]>>("/admin/students", {
    params: { schoolId },
  });
}

/**
 * GET /admin/students/{studentId}?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminStudentProfile(studentId: string, schoolId: string) {
  return apiClient.get<ApiEnvelope<StudentProfileData>>(`/admin/students/${encodeURIComponent(studentId)}`, {
    params: { schoolId },
  });
}

export interface UpdateStudentPayload {
  classSection: string;
  rollNumber: string;
  phone: string;
}

/**
 * PUT /admin/students/{studentId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function updateStudent(studentId: string, data: UpdateStudentPayload) {
  return apiClient.put<ApiEnvelope<null>>(`/admin/students/${encodeURIComponent(studentId)}`, data);
}

/**
 * DELETE /admin/students/{studentId}?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function deleteStudent(studentId: string, schoolId: string) {
  return apiClient.delete<ApiEnvelope<any>>(`/admin/students/${encodeURIComponent(studentId)}`, {
    params: { schoolId },
  });
}

/**
 * GET /admin/students/count?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getStudentCount(schoolId: string) {
  return apiClient.get<ApiEnvelope<StudentCountResponseData>>("/admin/students/count", {
    params: { schoolId },
  });
}

/**
 * GET /admin/teachers/count
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getTeacherCount() {
  return apiClient.get<ApiEnvelope<number>>("/admin/teachers/count");
}

export interface AdminAttendanceSummaryData {
  totalPresentToday: number;
  totalAbsentToday: number;
  totalLateToday: number;
}

export interface AdminClassAttendanceItem {
  classTeacher: string;
  totalStudents: number;
  present: number;
  absent: number;
  attendancePercentage: number;
  class: string;
}

export interface AdminClassSnapshotData {
  totalPresent: number;
  totalStudents: number;
  attendancePercentage: number;
  class: string;
}

export interface AdminWeeklyAttendanceItem {
  day: string;
  date: string;
  totalPresent: number;
  totalAbsent: number;
}

/**
 * GET /admin/attendance/summary?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminAttendanceSummary(schoolId: string) {
  return apiClient.get<ApiEnvelope<AdminAttendanceSummaryData>>("/admin/attendance/summary", {
    params: { schoolId },
  });
}

/**
 * GET /admin/attendance/classes?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminClassAttendance(schoolId: string) {
  return apiClient.get<ApiEnvelope<AdminClassAttendanceItem[]>>("/admin/attendance/classes", {
    params: { schoolId },
  });
}

/**
 * GET /admin/attendance/class-snapshot?schoolId={schoolId}&class={className}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminClassSnapshot(schoolId: string, className: string) {
  return apiClient.get<ApiEnvelope<AdminClassSnapshotData>>("/admin/attendance/class-snapshot", {
    params: { schoolId, class: className },
  });
}

/**
 * GET /admin/attendance/weekly?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminWeeklyAttendance(schoolId: string) {
  return apiClient.get<ApiEnvelope<AdminWeeklyAttendanceItem[]>>("/admin/attendance/weekly", {
    params: { schoolId },
  });
}

export interface CreateExamPayload {
  schoolId: string;
  examName: string;
  subject: string;
  className: string;
  date: string;
  startTime: string;
  endTime: string;
  roomNo: string;
  assignedTeacherId: string;
}

export interface CreateExamResponseData {
  id: number | string;
}

export interface ApiExamItem {
  id: number | string;
  examName: string;
  subject: string;
  date: string;
  startTime: string;
  endTime: string;
  roomNo: string;
  assignedTeacher: string;
  className: string;
}

/**
 * POST /admin/exams
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function createExam(payload: CreateExamPayload) {
  return apiClient.post<ApiEnvelope<CreateExamResponseData>>("/admin/exams", payload);
}

/**
 * GET /admin/exams?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminExams(schoolId: string) {
  return apiClient.get<ApiEnvelope<ApiExamItem[]>>("/admin/exams", {
    params: { schoolId },
  });
}

/**
 * DELETE /admin/exams/{examId}?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function deleteExam(examId: string | number, schoolId: string) {
  return apiClient.delete<ApiEnvelope<null>>(`/admin/exams/${encodeURIComponent(String(examId))}`, {
    params: { schoolId },
  });
}

export type TargetAudienceType = "ALL" | "STUDENT" | "TEACHER" | "CLASS";

export interface CreateNoticePayload {
  schoolId: string;
  title: string;
  description: string;
  category: string;
  targetAudience: TargetAudienceType;
  targetClass: string;
}

export interface CreateNoticeResponseData {
  id: number | string;
}

export interface ApiNoticeItem {
  id: number | string;
  title: string;
  description: string;
  category: string;
  targetAudience: string;
  targetClass?: string | null;
  createdAt: string;
}

/**
 * POST /admin/notices
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function createNotice(payload: CreateNoticePayload) {
  return apiClient.post<ApiEnvelope<CreateNoticeResponseData>>("/admin/notices", payload);
}

/**
 * GET /admin/notices?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminNotices(schoolId: string) {
  return apiClient.get<ApiEnvelope<ApiNoticeItem[]>>("/admin/notices", {
    params: { schoolId },
  });
}

/**
 * DELETE /admin/notices/{noticeId}?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function deleteNotice(noticeId: string | number, schoolId: string) {
  return apiClient.delete<ApiEnvelope<null>>(`/admin/notices/${encodeURIComponent(String(noticeId))}`, {
    params: { schoolId },
  });
}

export interface ApiHomeworkItem {
  homeworkId: string;
  className: string;
  subject: string;
  title: string;
  description: string;
  dueDate: string;
  priority: string;
  status: string;
  teacherName?: string;
  assignedDate?: string;
}

/**
 * GET /admin/homework?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminHomework(schoolId: string) {
  return apiClient.get<ApiEnvelope<ApiHomeworkItem[]>>("/admin/homework", {
    params: { schoolId },
  });
}

export interface ApiEmployeeItem {
  employeeId: string;
  employeeName: string;
  department: string;
  contactNumber: string;
  email: string;
  joiningDate: string;
  salary: number;
  designation: string;
}

export interface CreateEmployeePayload {
  schoolId: string;
  employeeName: string;
  department: string;
  contactNumber: string;
  email: string;
  joiningDate: string;
  salary: number;
  designation: string;
}

export interface CreateEmployeeResponseData {
  employeeId: string;
}

export interface UpdateEmployeePayload {
  schoolId: string;
  employeeName?: string;
  department?: string;
  contactNumber: string;
  email: string;
  joiningDate?: string;
  salary: number;
  designation?: string;
}

/**
 * GET /admin/employees?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminEmployees(schoolId: string) {
  return apiClient.get<ApiEnvelope<ApiEmployeeItem[]>>("/admin/employees", {
    params: { schoolId },
  });
}

/**
 * POST /admin/employees
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function createAdminEmployee(payload: CreateEmployeePayload) {
  return apiClient.post<ApiEnvelope<CreateEmployeeResponseData>>("/admin/employees", payload);
}

/**
 * PUT /admin/employees/{employeeId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function updateAdminEmployee(employeeId: string, payload: UpdateEmployeePayload) {
  return apiClient.put<ApiEnvelope<null>>(`/admin/employees/${encodeURIComponent(employeeId)}`, payload);
}

/**
 * DELETE /admin/employees/{employeeId}?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function deleteAdminEmployee(employeeId: string, schoolId: string) {
  return apiClient.delete<ApiEnvelope<null>>(`/admin/employees/${encodeURIComponent(employeeId)}`, {
    params: { schoolId },
  });
}

// ----------------- ADMIN SALARY APIS -----------------

export interface ApiSalarySummaryData {
  paymentMonth?: string;
  totalMonthlyPayout?: number;
  totalPaid?: number;
  totalPending?: number;
  totalEmployeesPaid?: number;
  totalEmployeesPending?: number;
}

export interface ApiSalaryItem {
  salaryId: string;
  receiptId?: string;
  schoolId?: string;
  employeeId: string;
  employeeName?: string;
  designation?: string;
  department?: string;
  paymentMonth: string;
  paymentDate: string;
  paymentMode: string;
  basicSalary: number;
  allowance?: number;
  allowances?: number;
  deduction?: number;
  deductions?: number;
  netSalary: number;
  transactionId?: string;
  remarks?: string;
}

export interface PaySalaryRequestPayload {
  schoolId: string;
  employeeId: string;
  paymentMonth: string;
  paymentDate: string;
  paymentMode: string;
  basicSalary: number;
  allowance: number;
  deduction: number;
  remarks?: string;
}

export interface ApiSalaryReceiptData {
  receiptId: string;
  salaryId?: string;
  schoolId?: string;
  employeeId: string;
  employeeName?: string;
  designation?: string;
  department?: string;
  paymentMonth: string;
  paymentDate: string;
  paymentMode: string;
  basicSalary: number;
  allowance?: number;
  allowances?: number;
  deduction?: number;
  deductions?: number;
  netSalary: number;
  transactionId?: string;
  remarks?: string;
}

/**
 * GET /admin/salary/summary?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminSalarySummary(schoolId: string) {
  return apiClient.get<ApiEnvelope<ApiSalarySummaryData>>("/admin/salary/summary", {
    params: { schoolId },
  });
}

/**
 * GET /admin/salary?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminSalaries(schoolId: string) {
  return apiClient.get<ApiEnvelope<ApiSalaryItem[]>>("/admin/salary", {
    params: { schoolId },
  });
}

/**
 * POST /admin/salary/pay
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function payAdminSalary(payload: PaySalaryRequestPayload) {
  return apiClient.post<ApiEnvelope<ApiSalaryItem>>("/admin/salary/pay", payload);
}

/**
 * GET /admin/salary/employee/{employeeId}?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminEmployeeSalaryHistory(employeeId: string, schoolId: string) {
  return apiClient.get<ApiEnvelope<ApiSalaryItem[]>>(
    `/admin/salary/employee/${encodeURIComponent(employeeId)}`,
    {
      params: { schoolId },
    }
  );
}

/**
 * GET /admin/salary/receipt/{receiptId}?schoolId={schoolId}
 * Requires Authorization: Bearer <ADMIN_TOKEN>
 */
export function getAdminSalaryReceipt(receiptId: string, schoolId: string) {
  return apiClient.get<ApiEnvelope<ApiSalaryReceiptData>>(
    `/admin/salary/receipt/${encodeURIComponent(receiptId)}`,
    {
      params: { schoolId },
    }
  );
}





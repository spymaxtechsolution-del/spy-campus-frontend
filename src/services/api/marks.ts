import {
  apiClient,
  type ApiEnvelope,
  getTeacherToken,
  getTeacherSchoolId,
  getAdminToken,
  getAdminSchoolId,
  getStudentToken,
  getStudentSchoolId,
} from "./client";

function authHeader(token: string | null): Record<string, string> {
  if (!token) return {};
  const cleaned = token.trim().replace(/^Bearer\s+/i, "");
  return { Authorization: `Bearer ${cleaned}` };
}

// --------------------------------------------------
// 1. TEACHER MARKS TYPES & APIS
// --------------------------------------------------

export interface ApiTeacherClassStudent {
  studentId: string;
  studentName: string;
  rollNo?: string;
  rollNumber?: string;
  className: string;
  classSection?: string;
  dateOfBirth?: string;
  gender?: string;
  parentName?: string;
  parentPhone?: string;
}

export interface SaveStudentMarksPayload {
  schoolId: string;
  className: string;
  subject: string;
  examName: string;
  maximumMarks: number;
  rollNo: string;
  studentName: string;
  obtainedMarks: number;
}

export interface SaveStudentMarksResponseData {
  studentId: string;
  rollNo: string;
  studentName: string;
  className: string;
  subject: string;
  examName: string;
  maximumMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: string;
  result: string;
}

/**
 * GET /api/teacher/marks/class/{className}/students?schoolId={schoolId}
 * Requires Teacher Bearer Token
 */
export function getTeacherClassStudents(className: string, schoolId?: string) {
  const sId = schoolId || getTeacherSchoolId() || "SCH000001";
  const token = getTeacherToken();
  return apiClient.get<ApiEnvelope<ApiTeacherClassStudent[]>>(
    `/teacher/marks/class/${encodeURIComponent(className)}/students`,
    {
      params: { schoolId: sId },
      headers: authHeader(token),
    }
  );
}

/**
 * POST /api/teacher/marks
 * Requires Teacher Bearer Token
 */
export function saveStudentMarks(payload: SaveStudentMarksPayload) {
  const token = getTeacherToken();
  return apiClient.post<ApiEnvelope<SaveStudentMarksResponseData>>(
    "/teacher/marks",
    payload,
    {
      headers: authHeader(token),
    }
  );
}

export interface ApiTeacherMarkEntry {
  id: number;
  subject: string;
  examName: string;
  maximumMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: string;
  result: string;
  enteredByTeacherId?: string;
}

export interface ApiTeacherStudentWithMarks {
  studentId: string;
  studentName: string;
  rollNo?: string;
  rollNumber?: string;
  className: string;
  totalMaximumMarks?: number;
  totalObtainedMarks?: number;
  overallPercentage?: number;
  overallGrade?: string;
  overallResult?: string;
  totalSubjects?: number;
  marks: ApiTeacherMarkEntry[];
}

export interface GetTeacherAllMarksParams {
  className: string;
  examName: string;
  subject: string;
}

export interface UpdateTeacherStudentMarksPayload {
  obtainedMarks: number;
  maximumMarks: number;
}

export interface UpdateTeacherStudentMarksResponseData {
  id: number;
  studentId: string;
  rollNo?: string;
  rollNumber?: string;
  studentName: string;
  className: string;
  subject: string;
  examName: string;
  maximumMarks: number;
  obtainedMarks: number;
  percentage: number;
  grade: string;
  result: string;
}

/**
 * GET /api/teacher/marks/all?className={className}&examName={examName}&subject={subject}
 * Requires Teacher Bearer Token
 */
export function getTeacherAllMarks(params: GetTeacherAllMarksParams) {
  const token = getTeacherToken();
  return apiClient.get<ApiEnvelope<ApiTeacherStudentWithMarks[]>>(
    "/teacher/marks/all",
    {
      params: {
        className: params.className,
        examName: params.examName,
        subject: params.subject,
      },
      headers: authHeader(token),
    }
  );
}

/**
 * PUT /api/teacher/marks/{id}
 * Requires Teacher Bearer Token
 */
export function updateTeacherStudentMarks(
  id: number | string,
  payload: UpdateTeacherStudentMarksPayload
) {
  const token = getTeacherToken();
  return apiClient.put<ApiEnvelope<UpdateTeacherStudentMarksResponseData>>(
    `/teacher/marks/${encodeURIComponent(String(id))}`,
    {
      obtainedMarks: payload.obtainedMarks,
      maximumMarks: payload.maximumMarks,
    },
    {
      headers: authHeader(token),
    }
  );
}

// --------------------------------------------------
// 2. ADMIN MARKS & RESULTS TYPES & APIS
// --------------------------------------------------

export interface ApiClassResultsStudent {
  studentId: string;
  rollNo: string;
  studentName: string;
  totalMaximumMarks: number;
  totalObtainedMarks: number;
  percentage: number;
  grade: string;
  result: string; // "PASS" | "FAIL" | "NO_MARKS"
}

export interface ApiClassTopper {
  studentId: string;
  studentName: string;
  percentage: number;
}

export interface ApiClassResultsData {
  schoolId: string;
  className: string;
  examName: string;
  totalStudents: number;
  classAveragePercentage: number;
  classTopper: ApiClassTopper | null;
  passRate: number;
  students: ApiClassResultsStudent[];
  published?: boolean;
  publishedAt?: string;
}

export interface ApiSubjectMark {
  subjectName: string;
  maximumMarks: number;
  obtainedMarks: number;
  percentage?: number;
  grade: string;
  result: string;
}

export interface ApiStudentSubjectMarksData {
  studentId: string;
  studentName: string;
  rollNo: string | null;
  className: string | null;
  overallPercentage: number | null;
  bestSubject: string | null;
  totalSubjects: number | null;
  result: string | null;
  subjects: ApiSubjectMark[];
}

export interface ApiMarksheetSubject {
  subjectName: string;
  maximumMarks: number;
  obtainedMarks: number;
  grade: string;
  result: string;
}

export interface ApiStudentMarksheetData {
  studentId: string;
  studentName: string;
  rollNo: string | null;
  className: string | null;
  section: string | null;
  fatherName: string | null;
  motherName: string | null;
  dateOfBirth: string | null;
  attendancePercentage: number | null;
  examName: string;
  totalMaximumMarks: number;
  totalObtainedMarks: number;
  overallPercentage: number;
  grade: string;
  result: string;
  subjects: ApiMarksheetSubject[];
}

export interface PublishResultsPayload {
  schoolId: string;
  className: string;
  examName: string;
}

export interface PublishResultsResponseData {
  schoolId: string;
  className: string;
  examName: string;
  published: boolean;
  publishedAt?: string;
}

/**
 * GET /api/admin/marks/class-results?schoolId={schoolId}&className={className}&examName={examName}
 * Requires Admin Bearer Token
 */
export function getAdminClassResults(className: string, examName: string, schoolId?: string) {
  const sId = schoolId || getAdminSchoolId() || "SCH000001";
  const token = getAdminToken();
  return apiClient.get<ApiEnvelope<ApiClassResultsData>>("/admin/marks/class-results", {
    params: { schoolId: sId, className, examName },
    headers: authHeader(token),
  });
}

/**
 * GET /api/admin/marks/student/{studentId}?schoolId={schoolId}
 * Requires Admin Bearer Token
 */
export function getAdminStudentSubjectMarks(studentId: string, schoolId?: string) {
  const sId = schoolId || getAdminSchoolId() || "SCH000001";
  const token = getAdminToken();
  return apiClient.get<ApiEnvelope<ApiStudentSubjectMarksData>>(
    `/admin/marks/student/${encodeURIComponent(studentId)}`,
    {
      params: { schoolId: sId },
      headers: authHeader(token),
    }
  );
}

/**
 * GET /api/admin/marks/student/{studentId}/marksheet?schoolId={schoolId}
 * Requires Admin Bearer Token
 */
export function getAdminStudentMarksheet(studentId: string, schoolId?: string) {
  const sId = schoolId || getAdminSchoolId() || "SCH000001";
  const token = getAdminToken();
  return apiClient.get<ApiEnvelope<ApiStudentMarksheetData>>(
    `/admin/marks/student/${encodeURIComponent(studentId)}/marksheet`,
    {
      params: { schoolId: sId },
      headers: authHeader(token),
    }
  );
}

/**
 * PUT /api/admin/marks/publish
 * Requires Admin Bearer Token
 */
export function publishAdminResults(payload: PublishResultsPayload) {
  const token = getAdminToken();
  return apiClient.put<ApiEnvelope<PublishResultsResponseData>>(
    "/admin/marks/publish",
    payload,
    {
      headers: authHeader(token),
    }
  );
}

/**
 * PUT /api/admin/marks/unpublish
 * Requires Admin Bearer Token
 */
export function unpublishAdminResults(payload: PublishResultsPayload) {
  const token = getAdminToken();
  return apiClient.put<ApiEnvelope<PublishResultsResponseData>>(
    "/admin/marks/unpublish",
    payload,
    {
      headers: authHeader(token),
    }
  );
}

// --------------------------------------------------
// 3. STUDENT RESULTS TYPES & APIS
// --------------------------------------------------

export interface ApiStudentResultsData {
  studentId: string;
  studentName: string;
  rollNo: string | null;
  className: string | null;
  overallPercentage: number;
  bestSubject: string | null;
  totalSubjects: number;
  result: string;
  subjects: ApiSubjectMark[];
}

/**
 * GET /api/student/results?schoolId={schoolId}
 * Requires Student Bearer Token
 */
export function getStudentResults(schoolId?: string) {
  const sId = schoolId || getStudentSchoolId() || "SCH000001";
  const token = getStudentToken();
  return apiClient.get<ApiEnvelope<ApiStudentResultsData>>("/student/results", {
    params: { schoolId: sId },
    headers: authHeader(token),
  });
}

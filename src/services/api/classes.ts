import {
  apiClient,
  type ApiEnvelope,
  getAdminToken,
  getAdminSchoolId,
} from "./client";

export interface ClassData {
  classId: string;
  schoolId: string;
  className: string;
  section: string;
  totalStudents: number;
  classTeacher: string | null;
}

export interface CreateClassPayload {
  schoolId: string;
  className: string;
  section: string;
}

/**
 * POST /api/admin/classes
 * Creates a new class for the specified school.
 * Requires Admin Bearer token.
 */
export function createAdminClass(payload: CreateClassPayload) {
  return apiClient.post<ApiEnvelope<ClassData>>("/admin/classes", payload);
}

/**
 * GET /api/admin/classes?schoolId={schoolId}
 * Fetches all classes for the specified school.
 * Requires Admin Bearer token.
 */
export function getAdminClasses(schoolId?: string) {
  return apiClient.get<ApiEnvelope<ClassData[]>>("/admin/classes", {
    params: schoolId ? { schoolId } : undefined,
  });
}

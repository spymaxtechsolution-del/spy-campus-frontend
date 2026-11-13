import {
  getAdminAttendanceSummary,
  getAdminClassAttendance,
  getAdminClassSnapshot,
  getAdminWeeklyAttendance,
  type AdminAttendanceSummaryData,
  type AdminClassAttendanceItem,
  type AdminClassSnapshotData,
  type AdminWeeklyAttendanceItem,
} from "./api/admin";
import {
  markTeacherAttendance,
  getTeacherAttendanceSummary,
  type MarkTeacherAttendancePayload,
  type MarkTeacherAttendanceResponseData,
  type TeacherAttendanceSummaryData,
} from "./api/teacher";
import {
  getStudentAttendance,
  type StudentAttendanceData,
} from "./api/student";
import {
  getAdminSchoolId,
  getTeacherSchoolId,
  getTeacherId,
  getStudentSchoolId,
  getStudentId,
  getSchoolId,
} from "./api/client";
import { resolveAdminSchoolId } from "./teachers";

export {
  getAdminAttendanceSummary,
  getAdminClassAttendance,
  getAdminClassSnapshot,
  getAdminWeeklyAttendance,
  markTeacherAttendance,
  getTeacherAttendanceSummary,
  getStudentAttendance,
};

export type {
  AdminAttendanceSummaryData,
  AdminClassAttendanceItem,
  AdminClassSnapshotData,
  AdminWeeklyAttendanceItem,
  MarkTeacherAttendancePayload,
  MarkTeacherAttendanceResponseData,
  TeacherAttendanceSummaryData,
  StudentAttendanceData,
};

export function resolveTeacherSchoolId(): string {
  return getTeacherSchoolId() || getSchoolId() || "SCH000001";
}

export function resolveTeacherId(): string {
  return getTeacherId() || "TCH000002";
}

export function resolveStudentSchoolId(): string {
  return getStudentSchoolId() || getSchoolId() || "";
}

export function resolveStudentId(): string {
  return getStudentId() || "";
}

export const attendanceService = {
  // --- Admin ---
  async getAdminSummary(schoolId?: string): Promise<AdminAttendanceSummaryData> {
    const sId = schoolId || (await resolveAdminSchoolId());
    const res = await getAdminAttendanceSummary(sId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch attendance summary");
    }
    return res.data.data;
  },

  async getAdminClasses(schoolId?: string): Promise<AdminClassAttendanceItem[]> {
    const sId = schoolId || (await resolveAdminSchoolId());
    const res = await getAdminClassAttendance(sId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch class attendance");
    }
    return res.data.data || [];
  },

  async getAdminSnapshot(className: string, schoolId?: string): Promise<AdminClassSnapshotData> {
    const sId = schoolId || (await resolveAdminSchoolId());
    const res = await getAdminClassSnapshot(sId, className);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch class snapshot");
    }
    return res.data.data;
  },

  async getAdminWeekly(schoolId?: string): Promise<AdminWeeklyAttendanceItem[]> {
    const sId = schoolId || (await resolveAdminSchoolId());
    const res = await getAdminWeeklyAttendance(sId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch weekly attendance");
    }
    return res.data.data || [];
  },

  // --- Student ---
  async getStudent(schoolId?: string, studentId?: string): Promise<StudentAttendanceData> {
    const sId = schoolId || resolveStudentSchoolId();
    const stId = studentId || resolveStudentId();
    const res = await getStudentAttendance(sId, stId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch student attendance");
    }
    return res.data.data;
  },

  // --- Teacher ---
  async markTeacher(payload: MarkTeacherAttendancePayload): Promise<MarkTeacherAttendanceResponseData> {
    const res = await markTeacherAttendance(payload);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to mark attendance");
    }
    return res.data.data;
  },

  async getTeacherSummary(schoolId?: string, teacherId?: string): Promise<TeacherAttendanceSummaryData> {
    const sId = schoolId || resolveTeacherSchoolId();
    const tId = teacherId || resolveTeacherId();
    const res = await getTeacherAttendanceSummary(sId, tId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch teacher attendance summary");
    }
    return res.data.data;
  },
};

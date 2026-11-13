import {
  createExam,
  getAdminExams,
  deleteExam,
  type CreateExamPayload,
  type CreateExamResponseData,
  type ApiExamItem,
} from "./api/admin";
import { getTeacherExams } from "./api/teacher";
import { getStudentExams } from "./api/student";
import { resolveAdminSchoolId } from "./teachers";
import {
  resolveTeacherSchoolId,
  resolveTeacherId,
  resolveStudentSchoolId,
  resolveStudentId,
} from "./attendance";
import type { ExamSchedule } from "@/types";

export {
  createExam,
  getAdminExams,
  deleteExam,
  getTeacherExams,
  getStudentExams,
};

export type {
  CreateExamPayload,
  CreateExamResponseData,
  ApiExamItem,
};

/**
 * Maps backend ApiExamItem to frontend ExamSchedule format.
 */
export function mapApiExamToExamSchedule(item: ApiExamItem): ExamSchedule {
  const time =
    item.startTime && item.endTime
      ? `${item.startTime} - ${item.endTime}`
      : item.startTime || item.endTime || "";

  return {
    id: String(item.id),
    subject: item.subject,
    classId: item.className,
    className: item.className,
    examName: item.examName,
    date: item.date,
    time,
    room: item.roomNo,
    assignedTeacher: item.assignedTeacher || "",
  };
}

export const examsService = {
  // --- Admin ---
  async createExam(data: CreateExamPayload): Promise<CreateExamResponseData> {
    const res = await createExam(data);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to schedule exam");
    }
    // Notify any components listening for updates
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("exams-updated"));
    }
    return res.data.data;
  },

  async getAdminExams(schoolId?: string): Promise<ExamSchedule[]> {
    const sId = schoolId || (await resolveAdminSchoolId());
    const res = await getAdminExams(sId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch exams");
    }
    const list = res.data.data || [];
    return list.map(mapApiExamToExamSchedule);
  },

  async deleteExam(examId: string | number, schoolId?: string): Promise<void> {
    const sId = schoolId || (await resolveAdminSchoolId());
    const res = await deleteExam(examId, sId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to delete exam");
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("exams-updated"));
    }
  },

  // --- Teacher ---
  async getTeacherExams(schoolId?: string, teacherId?: string): Promise<ExamSchedule[]> {
    const sId = schoolId || resolveTeacherSchoolId();
    const tId = teacherId || resolveTeacherId();
    const res = await getTeacherExams(sId, tId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch teacher exams");
    }
    const list = res.data.data || [];
    return list.map(mapApiExamToExamSchedule);
  },

  // --- Student ---
  async getStudentExams(schoolId?: string, studentId?: string): Promise<ExamSchedule[]> {
    const sId = schoolId || resolveStudentSchoolId();
    const stId = studentId || resolveStudentId();
    const res = await getStudentExams(sId, stId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch student exams");
    }
    const list = res.data.data || [];
    return list.map(mapApiExamToExamSchedule);
  },
};

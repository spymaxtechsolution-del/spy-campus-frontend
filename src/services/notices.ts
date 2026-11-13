import {
  createNotice,
  getAdminNotices,
  deleteNotice,
  type CreateNoticePayload,
  type CreateNoticeResponseData,
  type ApiNoticeItem,
  type TargetAudienceType,
} from "./api/admin";
import { getTeacherNotices } from "./api/teacher";
import { getStudentNotices } from "./api/student";
import { resolveAdminSchoolId } from "./teachers";
import {
  resolveTeacherSchoolId,
  resolveTeacherId,
  resolveStudentSchoolId,
  resolveStudentId,
} from "./attendance";
import type { Notice } from "@/types";

export {
  createNotice,
  getAdminNotices,
  deleteNotice,
  getTeacherNotices,
  getStudentNotices,
  resolveAdminSchoolId,
  resolveTeacherSchoolId,
  resolveTeacherId,
  resolveStudentSchoolId,
  resolveStudentId,
};

export type {
  CreateNoticePayload,
  CreateNoticeResponseData,
  ApiNoticeItem,
  TargetAudienceType,
};

/**
 * Converts frontend audience selection to the backend API requirement:
 * "ALL" | "STUDENT" | "TEACHER" | "CLASS"
 */
export function formatAudienceForApi(audience: string): TargetAudienceType {
  const norm = (audience || "").toUpperCase();
  if (norm === "STUDENTS" || norm === "STUDENT") return "STUDENT";
  if (norm === "TEACHERS" || norm === "TEACHER") return "TEACHER";
  if (norm === "SPECIFIC CLASS" || norm === "CLASS") return "CLASS";
  return "ALL";
}

/**
 * Normalizes backend audience to frontend display audience
 */
export function formatAudienceForDisplay(audience: string): Notice["targetAudience"] {
  const norm = (audience || "").toUpperCase();
  if (norm === "STUDENT" || norm === "STUDENTS") return "Students";
  if (norm === "TEACHER" || norm === "TEACHERS") return "Teachers";
  if (norm === "CLASS" || norm === "SPECIFIC CLASS") return "Specific Class";
  return "Everyone";
}

/**
 * Normalizes backend category to frontend category
 */
export function normalizeCategory(category: string): Notice["category"] {
  const cat = (category || "").trim();
  if (cat.toLowerCase() === "events" || cat.toLowerCase() === "event") return "Event";
  if (cat.toLowerCase() === "exams" || cat.toLowerCase() === "exam") return "Exam";
  if (cat.toLowerCase() === "holidays" || cat.toLowerCase() === "holiday") return "Holiday";
  if (cat.toLowerCase() === "urgent") return "Urgent";
  return "General";
}

/**
 * Maps backend ApiNoticeItem to frontend Notice format.
 */
export function mapApiNoticeToNotice(item: ApiNoticeItem): Notice {
  const category = normalizeCategory(item.category);
  const targetAudience = formatAudienceForDisplay(item.targetAudience);
  const date = item.createdAt
    ? item.createdAt.slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  return {
    id: String(item.id),
    title: item.title,
    description: item.description,
    category,
    date,
    targetAudience,
    targetClass: item.targetClass || undefined,
    status: "Published",
  };
}

export const noticesService = {
  // --- Admin ---
  async createNotice(data: {
    schoolId?: string;
    title: string;
    description: string;
    category: string;
    targetAudience: TargetAudienceType;
    targetClass?: string;
  }): Promise<CreateNoticeResponseData> {
    const sId = data.schoolId || (await resolveAdminSchoolId());
    const payload: CreateNoticePayload = {
      schoolId: sId,
      title: data.title.trim(),
      description: data.description.trim(),
      category: data.category,
      targetAudience: data.targetAudience,
      targetClass: data.targetAudience === "CLASS" ? (data.targetClass || "").trim() : "",
    };

    const res = await createNotice(payload);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to create notice");
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("notices-updated"));
    }
    return res.data.data;
  },

  async getAdminNotices(schoolId?: string): Promise<Notice[]> {
    const sId = schoolId || (await resolveAdminSchoolId());
    const res = await getAdminNotices(sId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch notices");
    }
    const list = res.data.data || [];
    return list.map(mapApiNoticeToNotice);
  },

  async deleteNotice(noticeId: string | number, schoolId?: string): Promise<void> {
    const sId = schoolId || (await resolveAdminSchoolId());
    const res = await deleteNotice(noticeId, sId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to delete notice");
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("notices-updated"));
    }
  },

  // --- Teacher ---
  async getTeacherNotices(schoolId?: string, teacherId?: string): Promise<Notice[]> {
    const sId = schoolId || resolveTeacherSchoolId();
    const tId = teacherId || resolveTeacherId();
    const res = await getTeacherNotices(sId, tId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch teacher notices");
    }
    const list = res.data.data || [];
    return list.map(mapApiNoticeToNotice);
  },

  // --- Student ---
  async getStudentNotices(schoolId?: string, studentId?: string): Promise<Notice[]> {
    const sId = schoolId || resolveStudentSchoolId();
    const stId = studentId || resolveStudentId();
    const res = await getStudentNotices(sId, stId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch student notices");
    }
    const list = res.data.data || [];
    return list.map(mapApiNoticeToNotice);
  },
};

import {
  getAdminHomework,
  type ApiHomeworkItem,
} from "./api/admin";
import {
  createTeacherHomework,
  getTeacherHomework,
  completeTeacherHomework,
  deleteTeacherHomework,
  type CreateTeacherHomeworkPayload,
  type CreateTeacherHomeworkResponseData,
} from "./api/teacher";
import { getStudentHomework } from "./api/student";
import { resolveAdminSchoolId } from "./teachers";
import {
  resolveTeacherSchoolId,
  resolveTeacherId,
  resolveStudentSchoolId,
  resolveStudentId,
} from "./attendance";
import type { HomeworkItem } from "@/types";
import {
  initialHomework,
  getStoredHomework,
  saveStoredHomework,
} from "@/data/homework";

export {
  getAdminHomework,
  createTeacherHomework,
  getTeacherHomework,
  completeTeacherHomework,
  deleteTeacherHomework,
  getStudentHomework,
  resolveAdminSchoolId,
  resolveTeacherSchoolId,
  resolveTeacherId,
  resolveStudentSchoolId,
  resolveStudentId,
};

export type {
  ApiHomeworkItem,
  CreateTeacherHomeworkPayload,
  CreateTeacherHomeworkResponseData,
};

/**
 * Maps a backend ApiHomeworkItem to the frontend HomeworkItem structure.
 */
export function mapApiHomeworkToHomeworkItem(item: ApiHomeworkItem): HomeworkItem {
  const rawClass = item.className || "";
  let name = rawClass;
  let section = "A";

  if (rawClass.includes("-")) {
    const parts = rawClass.split("-");
    name = parts[0] || rawClass;
    section = parts[1] || "A";
  }

  const pUpper = (item.priority || "").toUpperCase();
  const priority: HomeworkItem["priority"] =
    pUpper === "HIGH" ? "High" : pUpper === "LOW" ? "Low" : "Medium";

  const sUpper = (item.status || "").toUpperCase();
  const status: HomeworkItem["status"] =
    sUpper === "COMPLETED" ? "Completed" : "Pending";

  return {
    id: item.homeworkId,
    homeworkId: item.homeworkId,
    classId: rawClass,
    className: name,
    section,
    subject: item.subject,
    title: item.title,
    description: item.description,
    assignedDate: item.assignedDate || new Date().toISOString().slice(0, 10),
    dueDate: item.dueDate,
    priority,
    status,
    teacherName: item.teacherName || "Assigned Teacher",
  };
}

export const homeworkService = {
  // --- Student ---
  async getStudentHomework(schoolId?: string, studentId?: string): Promise<HomeworkItem[]> {
    const sId = schoolId || resolveStudentSchoolId();
    const stId = studentId || resolveStudentId();
    if (!sId || !stId) {
      return getStoredHomework();
    }

    try {
      const res = await getStudentHomework(sId, stId);
      if (res.data.success && Array.isArray(res.data.data)) {
        const mapped = res.data.data.map(mapApiHomeworkToHomeworkItem);
        if (mapped.length > 0) {
          saveStoredHomework(mapped);
          return mapped;
        }
      }
      return getStoredHomework();
    } catch (err) {
      console.warn("Failed to fetch student homework from backend API, using local fallback:", err);
      return getStoredHomework();
    }
  },

  // --- Teacher ---
  async createTeacherHomework(payload: CreateTeacherHomeworkPayload): Promise<CreateTeacherHomeworkResponseData> {
    const res = await createTeacherHomework(payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to create homework");
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("homework-updated"));
    }
    const data = (res.data && (res.data as any).data) ? (res.data as any).data : res.data;
    return (data || {}) as CreateTeacherHomeworkResponseData;
  },

  async getTeacherHomework(schoolId?: string, teacherId?: string): Promise<HomeworkItem[]> {
    const sId = schoolId || resolveTeacherSchoolId();
    const tId = teacherId || resolveTeacherId();
    if (!sId || !tId) {
      return getStoredHomework();
    }

    try {
      const res = await getTeacherHomework(sId, tId);
      if (res.data.success && Array.isArray(res.data.data)) {
        const mapped = res.data.data.map(mapApiHomeworkToHomeworkItem);
        if (mapped.length > 0) {
          return mapped;
        }
      }
      return getStoredHomework();
    } catch (err) {
      console.warn("Failed to fetch teacher homework from backend API, using local fallback:", err);
      return getStoredHomework();
    }
  },

  async completeTeacherHomework(homeworkId: string, schoolId?: string, teacherId?: string): Promise<void> {
    const sId = schoolId || resolveTeacherSchoolId();
    const tId = teacherId || resolveTeacherId();
    const res = await completeTeacherHomework(homeworkId, sId, tId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to mark homework as completed");
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("homework-updated"));
    }
  },

  async deleteTeacherHomework(homeworkId: string, schoolId?: string, teacherId?: string): Promise<void> {
    const sId = schoolId || resolveTeacherSchoolId();
    const tId = teacherId || resolveTeacherId();
    const res = await deleteTeacherHomework(homeworkId, sId, tId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to delete homework");
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("homework-updated"));
    }
  },

  // --- Admin ---
  async getAdminHomework(schoolId?: string): Promise<HomeworkItem[]> {
    const sId = schoolId || (await resolveAdminSchoolId());
    if (!sId) {
      return getStoredHomework();
    }

    try {
      const res = await getAdminHomework(sId);
      if (res.data.success && Array.isArray(res.data.data)) {
        const mapped = res.data.data.map(mapApiHomeworkToHomeworkItem);
        if (mapped.length > 0) {
          return mapped;
        }
      }
      return getStoredHomework();
    } catch (err) {
      console.warn("Failed to fetch admin homework from backend API, using local fallback:", err);
      return getStoredHomework();
    }
  },
};

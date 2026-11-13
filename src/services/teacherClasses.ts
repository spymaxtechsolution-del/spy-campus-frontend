import {
  getTeacherClasses,
  type TeacherClassData,
} from "./api/teacher";
import { getTeacherSchoolId, getSchoolId } from "./api/client";

export type { TeacherClassData };

// In-memory cache isolated by schoolId with 60s TTL
const teacherClassesCache: Map<string, { data: TeacherClassData[]; timestamp: number }> = new Map();
const CACHE_TTL_MS = 60000;

/**
 * Format className and section into a standard display label: e.g. "5-A", "6-B".
 */
export function formatClassLabel(c?: { className?: string; section?: string } | null): string {
  if (!c) return "";
  const cls = (c.className || "").trim();
  const sec = (c.section || "").trim();
  if (cls && sec) return `${cls}-${sec}`;
  return cls || sec || "";
}

/**
 * Format total student count display: e.g. "0 Students", "1 Student", "3 Students".
 */
export function formatStudentCount(count?: number | null): string {
  const n = typeof count === "number" && !isNaN(count) ? count : 0;
  return `${n} ${n === 1 ? "Student" : "Students"}`;
}

/**
 * Format class teacher name or fallback to "Not Assigned".
 */
export function formatClassTeacher(teacher?: string | null): string {
  if (!teacher || !teacher.trim()) return "Not Assigned";
  return teacher.trim();
}

/**
 * Format full descriptive text for a class selector option:
 * e.g. "Class 5-A" or "Class 6-B"
 */
export function formatClassOptionText(c: TeacherClassData): string {
  const label = formatClassLabel(c);
  return `Class ${label}`;
}

export const teacherClassesService = {
  /**
   * Fetch all classes assigned or available to the authenticated teacher.
   * GET /api/teacher/classes/all?schoolId={schoolId}
   */
  async getTeacherClasses(
    schoolId?: string,
    forceRefresh = false
  ): Promise<TeacherClassData[]> {
    const resolvedSchoolId = schoolId || getTeacherSchoolId() || getSchoolId() || "SCH000001";
    const cacheKey = resolvedSchoolId;

    if (!forceRefresh && teacherClassesCache.has(cacheKey)) {
      const cached = teacherClassesCache.get(cacheKey)!;
      if (Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return cached.data;
      }
    }

    const res = await getTeacherClasses(resolvedSchoolId);

    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch teacher classes");
    }

    const rawData =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as TeacherClassData[]);

    const list = Array.isArray(rawData) ? rawData : [];

    // Cache the fresh data
    teacherClassesCache.set(cacheKey, { data: list, timestamp: Date.now() });

    return list;
  },

  /**
   * Invalidate cached teacher classes
   */
  invalidateCache(schoolId?: string): void {
    if (schoolId) {
      teacherClassesCache.delete(schoolId);
    } else {
      teacherClassesCache.clear();
    }
  },
};

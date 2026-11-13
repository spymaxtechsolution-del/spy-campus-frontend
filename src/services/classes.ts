import {
  createAdminClass,
  getAdminClasses,
  type ClassData,
  type CreateClassPayload,
} from "./api/classes";
import { getAdminSchoolId, getAdminToken } from "./api/client";

export type { ClassData, CreateClassPayload };

// In-memory cache isolated by schoolId
const classesCache: Map<string, { data: ClassData[]; timestamp: number }> = new Map();
const CACHE_TTL_MS = 60000; // 1 minute TTL

export const classesService = {
  /**
   * API 1: Create a new class
   * POST /api/admin/classes
   */
  async createClass(
    payload: CreateClassPayload
  ): Promise<{ data: ClassData; message: string }> {
    const res = await createAdminClass(payload);

    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to create class");
    }

    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as ClassData);

    const message = res.data?.message || "Class created successfully";

    // Invalidate school cache and notify listeners
    if (payload.schoolId) {
      classesCache.delete(payload.schoolId);
    }
    classesCache.delete("DEFAULT");

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("classes-updated", {
          detail: { schoolId: payload.schoolId, createdClass: data },
        })
      );
    }

    return { data, message };
  },

  /**
   * API 2: Get all classes for the school
   * GET /api/admin/classes?schoolId={schoolId}
   */
  async getAllClasses(
    schoolId?: string,
    forceRefresh = false
  ): Promise<ClassData[]> {
    const resolvedSchoolId = schoolId || getAdminSchoolId() || "SCH000001";
    const cacheKey = resolvedSchoolId;

    if (!forceRefresh && classesCache.has(cacheKey)) {
      const cached = classesCache.get(cacheKey)!;
      if (Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return cached.data;
      }
    }

    const res = await getAdminClasses(resolvedSchoolId);

    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch classes");
    }

    const rawData =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as ClassData[]);

    const list = Array.isArray(rawData) ? rawData : [];

    // Cache the fresh data
    classesCache.set(cacheKey, { data: list, timestamp: Date.now() });

    return list;
  },

  /**
   * Alias for getAllClasses
   */
  async getAvailableClasses(schoolId?: string): Promise<ClassData[]> {
    return this.getAllClasses(schoolId);
  },

  /**
   * Invalidate cached classes for a school or all schools
   */
  invalidateCache(schoolId?: string): void {
    if (schoolId) {
      classesCache.delete(schoolId);
    } else {
      classesCache.clear();
    }
  },

  /**
   * Format class and section as combined label (e.g. "6-A")
   */
  formatClassLabel(className: string, section?: string): string {
    const trimmedClass = (className || "").trim();
    const trimmedSection = (section || "").trim();
    if (!trimmedSection) return trimmedClass;
    return `${trimmedClass}-${trimmedSection}`;
  },

  /**
   * Format class and section for display (e.g. "Class 6-A")
   */
  formatClassDisplay(className: string, section?: string): string {
    const label = this.formatClassLabel(className, section);
    return label ? `Class ${label}` : "";
  },
};

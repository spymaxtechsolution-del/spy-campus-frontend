import type { Teacher } from "@/types";
import {
  getTeachers,
  createTeacher,
  updateTeacher,
  deleteTeacher,
  getAdminProfile,
  getTeacherCount,
  type ApiTeacherItem,
  type CreateTeacherPayload,
  type UpdateTeacherPayload,
} from "./api/admin";
import { getAdminSchoolId, getSchoolId, setAdminSchoolId } from "./api/client";

export function mapApiTeacherToFrontend(item: ApiTeacherItem): Teacher {
  const classesList: string[] = item.assignClass
    ? Array.isArray(item.assignClass)
      ? item.assignClass
      : [item.assignClass]
    : [];

  return {
    id: item.teacherId,
    employeeId: item.employeeId || item.teacherId,
    name: item.name,
    photoUrl: undefined,
    gender: (item.gender as any) || "Other",
    dob: item.dateOfBirth || item.dob || "",
    phone: item.phone,
    email: item.email,
    address: item.address,
    qualification: item.qualification,
    subject: item.subject,
    experienceYears: typeof item.experience === "number" ? item.experience : Number(item.experience) || 0,
    joiningDate: item.joiningDate,
    assignedClasses: classesList,
    username: item.username || item.email,
    role: "teacher",
    status: (item.status as any) || "Active",
  };
}

export async function resolveAdminSchoolId(): Promise<string> {
  let schoolId = getAdminSchoolId() || getSchoolId();
  if (!schoolId) {
    try {
      const profileRes = await getAdminProfile();
      if (profileRes.data.success && profileRes.data.data?.schoolId) {
        schoolId = profileRes.data.data.schoolId;
        setAdminSchoolId(schoolId);
      }
    } catch {
      // ignore error if profile fetch fails
    }
  }
  return schoolId || "";
}

export const teachersService = {
  async list(): Promise<Teacher[]> {
    const schoolId = await resolveAdminSchoolId();
    const res = await getTeachers(schoolId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch teachers");
    }
    const rawList = res.data.data || [];
    return rawList.map(mapApiTeacherToFrontend);
  },

  async getById(id: string): Promise<Teacher | undefined> {
    const all = await this.list();
    return all.find((t) => t.id === id || t.employeeId === id);
  },

  async create(data: CreateTeacherPayload) {
    const res = await createTeacher(data);
    return res.data;
  },

  async update(teacherId: string, data: UpdateTeacherPayload) {
    const res = await updateTeacher(teacherId, data);
    return res.data;
  },

  async remove(teacherId: string) {
    const res = await deleteTeacher(teacherId);
    return res.data;
  },

  async getCount(): Promise<number> {
    const res = await getTeacherCount();
    if (res.data.success && typeof res.data.data === "number") {
      return res.data.data;
    }
    return 0;
  },
};

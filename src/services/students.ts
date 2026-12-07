import type { Student } from "@/types";
import {
  createStudent,
  getStudents,
  getAdminStudentProfile,
  updateStudent,
  deleteStudent,
  getStudentCount,
  type CreateStudentPayload,
  type UpdateStudentPayload,
  type ApiStudentListItem,
} from "./api/admin";
import type { StudentProfileData } from "./api/student";
import { resolveAdminSchoolId } from "./teachers";

export function mapApiStudentListItemToFrontend(item: ApiStudentListItem): Student {
  const parts = (item.classSection || "").split("-");
  const className = parts[0] || item.classSection || "";
  const section = parts[1] || "";

  return {
    id: item.studentId,
    admissionNo: item.studentId,
    name: item.studentName,
    photoUrl: undefined,
    gender: "Other",
    dob: "",
    bloodGroup: "",
    classId: item.classSection,
    className,
    section,
    rollNo: Number(item.rollNumber) || 0,
    academicYear: "2026-2027",
    fatherName: "",
    motherName: "",
    fatherPhone: item.parentPhone || "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    emergencyContactName: "",
    emergencyContactRelation: "",
    emergencyContactPhone: "",
    attendancePercent: 100,
    status: "Active",
    admissionDate: "",
    role: "student",
    hostel: formatServiceFlag(item.hostel),
    transport: formatServiceFlag(item.transport),
  };
}

function formatServiceFlag(val?: boolean | string): string | undefined {
  if (val === undefined || val === null) return undefined;
  if (typeof val === "boolean") return val ? "Yes" : "No";
  const s = String(val).trim().toUpperCase();
  if (s === "YES" || s === "TRUE") return "Yes";
  if (s === "NO" || s === "FALSE") return "No";
  return String(val);
}

export function mapStudentProfileDataToFrontend(p: StudentProfileData): Student {
  const parts = (p.classSection || "").split("-");
  const className = parts[0] || p.classSection || "";
  const section = parts[1] || "";

  return {
    id: p.studentId,
    admissionNo: p.admissionNumber || p.studentId,
    name: p.studentName,
    photoUrl: undefined,
    gender: (p.gender as any) || "Other",
    dob: p.dateOfBirth || "",
    bloodGroup: p.bloodGroup || "",
    classId: p.classSection,
    className,
    section,
    rollNo: Number(p.rollNumber) || 0,
    academicYear: "2026-2027",
    previousSchool: p.previousSchool,
    previousBoard: p.previousBoard,
    fatherName: p.fatherName || "",
    motherName: p.motherName || "",
    guardianName: "",
    fatherPhone: p.fatherMobile || p.phone || "",
    motherPhone: p.motherMobile || "",
    parentEmail: p.email || "",
    occupation: p.occupation || "",
    address: p.address || "",
    city: p.city || "",
    state: p.state || "",
    pincode: p.pincode || "",
    emergencyContactName: p.contactName || "",
    emergencyContactRelation: p.relationship || "",
    emergencyContactPhone: p.contactPhone || "",
    attendancePercent: 100,
    status: (p.status as any) || "Active",
    admissionDate: p.admissionDate || "",
    role: "student",
    hostel: formatServiceFlag(p.hostel),
    transport: formatServiceFlag(p.transport),
  };
}

export const studentsService = {
  async list(): Promise<Student[]> {
    const schoolId = await resolveAdminSchoolId();
    const res = await getStudents(schoolId);
    if (!res.data.success) {
      throw new Error(res.data.message || "Failed to fetch students");
    }
    const rawList = res.data.data || [];
    return rawList.map(mapApiStudentListItemToFrontend);
  },

  async getById(studentId: string): Promise<Student | undefined> {
    const schoolId = await resolveAdminSchoolId();
    const res = await getAdminStudentProfile(studentId, schoolId);
    if (!res.data.success || !res.data.data) {
      return undefined;
    }
    return mapStudentProfileDataToFrontend(res.data.data);
  },

  async create(data: CreateStudentPayload) {
    const res = await createStudent(data);
    return res.data;
  },

  async update(studentId: string, data: UpdateStudentPayload) {
    const res = await updateStudent(studentId, data);
    return res.data;
  },

  async remove(studentId: string) {
    const schoolId = await resolveAdminSchoolId();
    const res = await deleteStudent(studentId, schoolId);
    return res.data;
  },

  async getCount(): Promise<number> {
    const schoolId = await resolveAdminSchoolId();
    const res = await getStudentCount(schoolId);
    if (res.data.success && res.data.data) {
      return res.data.data.totalStudents;
    }
    return 0;
  },
};

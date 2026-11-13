import {
  getAdminSalarySummary,
  getAdminSalaries,
  payAdminSalary,
  getAdminEmployeeSalaryHistory,
  getAdminSalaryReceipt,
  type ApiSalarySummaryData,
  type ApiSalaryItem,
  type PaySalaryRequestPayload,
  type ApiSalaryReceiptData,
} from "./api/admin";
import { resolveAdminSchoolId } from "./teachers";
import { employeesService } from "./employees";
import { teachersService } from "./teachers";
import { getAllStaffForSalary } from "@/data/salary";

export { resolveAdminSchoolId };

export type {
  ApiSalarySummaryData,
  ApiSalaryItem,
  PaySalaryRequestPayload,
  ApiSalaryReceiptData,
};

export interface StaffOption {
  employeeId: string;
  name: string;
  designation: string;
  department: string;
  basicSalary: number;
}

export const salaryService = {
  async getSummary(schoolId?: string): Promise<ApiSalarySummaryData> {
    const sId = schoolId || (await resolveAdminSchoolId()) || "SCH000001";
    const res = await getAdminSalarySummary(sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch salary summary");
    }
    const data = res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data;
    return (data || {}) as ApiSalarySummaryData;
  },

  async list(schoolId?: string): Promise<ApiSalaryItem[]> {
    const sId = schoolId || (await resolveAdminSchoolId()) || "SCH000001";
    const res = await getAdminSalaries(sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch salary records");
    }
    const data = res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data;
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  },

  async pay(payload: PaySalaryRequestPayload): Promise<{ data: ApiSalaryItem; message: string }> {
    const res = await payAdminSalary(payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to process salary payment");
    }
    const data = (res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data) as ApiSalaryItem;
    const message = res.data?.message || "Salary paid successfully";

    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("salaries-updated", { detail: data }));
    }

    return { data, message };
  },

  async getEmployeeHistory(employeeId: string, schoolId?: string): Promise<ApiSalaryItem[]> {
    const sId = schoolId || (await resolveAdminSchoolId()) || "SCH000001";
    const res = await getAdminEmployeeSalaryHistory(employeeId, sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch employee salary history");
    }
    const data = res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data;
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  },

  async getReceipt(receiptId: string, schoolId?: string): Promise<ApiSalaryReceiptData> {
    const sId = schoolId || (await resolveAdminSchoolId()) || "SCH000001";
    const res = await getAdminSalaryReceipt(receiptId, sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch salary receipt");
    }
    const data = (res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data) as ApiSalaryReceiptData;
    return data;
  },

  async getStaffOptions(): Promise<StaffOption[]> {
    const map = new Map<string, StaffOption>();

    try {
      const [empList, teacherList] = await Promise.all([
        employeesService.list().catch(() => []),
        teachersService.list().catch(() => []),
      ]);

      empList.forEach((e) => {
        if (e.employeeId) {
          map.set(e.employeeId.toUpperCase(), {
            employeeId: e.employeeId,
            name: e.name,
            designation: e.designation || "Staff",
            department: e.department || "Other",
            basicSalary: e.salary || 0,
          });
        }
      });

      teacherList.forEach((t) => {
        const tId = (t.employeeId || t.id || "").toUpperCase();
        if (tId && !map.has(tId)) {
          map.set(tId, {
            employeeId: t.employeeId || t.id,
            name: t.name,
            designation: `${t.subject || ""} Teacher`.trim(),
            department: "Teaching",
            basicSalary: 35000,
          });
        }
      });
    } catch {
      // ignore
    }

    // Fallback to static staff list if none resolved from API
    if (map.size === 0) {
      try {
        const fallbacks = getAllStaffForSalary();
        fallbacks.forEach((s) => {
          map.set(s.employeeId.toUpperCase(), {
            employeeId: s.employeeId,
            name: s.name,
            designation: s.designation,
            department: s.department,
            basicSalary: s.basicSalary,
          });
        });
      } catch {
        // ignore
      }
    }

    return Array.from(map.values()).sort((a, b) => a.employeeId.localeCompare(b.employeeId));
  },
};

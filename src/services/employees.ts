import type { Employee } from "@/types";
import {
  getAdminEmployees,
  createAdminEmployee,
  updateAdminEmployee,
  deleteAdminEmployee,
  type ApiEmployeeItem,
  type CreateEmployeePayload,
  type CreateEmployeeResponseData,
  type UpdateEmployeePayload,
} from "./api/admin";
import { resolveAdminSchoolId } from "./teachers";

export {
  getAdminEmployees,
  createAdminEmployee,
  updateAdminEmployee,
  deleteAdminEmployee,
  resolveAdminSchoolId,
};

export type {
  ApiEmployeeItem,
  CreateEmployeePayload,
  CreateEmployeeResponseData,
  UpdateEmployeePayload,
};

export function mapApiEmployeeToFrontend(item: any): Employee {
  const empId = item?.employeeId || item?.id || "";
  return {
    id: empId,
    employeeId: empId,
    name: item?.employeeName || item?.name || "",
    department: (item?.department as any) || "Other",
    designation: item?.designation || "",
    phone: item?.contactNumber || item?.phone || "",
    email: item?.email || "",
    joiningDate: item?.joiningDate || "",
    salary: typeof item?.salary === "number" ? item.salary : Number(item?.salary) || 0,
    status: (item?.status as any) || "Active",
  };
}

export const employeesService = {
  async list(schoolId?: string): Promise<Employee[]> {
    const sId = schoolId || (await resolveAdminSchoolId());
    if (!sId) return [];
    const res = await getAdminEmployees(sId);
    const rawData =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : res.data;
    return Array.isArray(rawData) ? rawData.map(mapApiEmployeeToFrontend) : [];
  },

  async create(payload: CreateEmployeePayload): Promise<{ employeeId: string; message: string }> {
    const res = await createAdminEmployee(payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to register employee");
    }
    const data = res.data && (res.data as any).data ? (res.data as any).data : res.data;
    const empId = data?.employeeId || "";
    const message = res.data?.message || "Employee registered successfully";

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("employees-updated"));
    }
    return { employeeId: empId, message };
  },

  async update(employeeId: string, payload: UpdateEmployeePayload): Promise<{ message: string }> {
    const res = await updateAdminEmployee(employeeId, payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to update employee");
    }
    const message = res.data?.message || "Employee updated successfully";

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("employees-updated"));
    }
    return { message };
  },

  async delete(employeeId: string, schoolId?: string): Promise<{ message: string }> {
    const sId = schoolId || (await resolveAdminSchoolId());
    const res = await deleteAdminEmployee(employeeId, sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to delete employee");
    }
    const message = res.data?.message || "Employee deleted successfully";

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("employees-updated"));
    }
    return { message };
  },
};

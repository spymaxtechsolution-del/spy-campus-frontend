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
import {
  getStoredEmployees,
  saveStoredEmployees,
  addEmployee,
  updateEmployee,
  deleteEmployee,
} from "@/data/employees";

export {
  getAdminEmployees,
  createAdminEmployee,
  updateAdminEmployee,
  deleteAdminEmployee,
  resolveAdminSchoolId,
  addEmployee,
  updateEmployee,
  deleteEmployee,
};

export type {
  ApiEmployeeItem,
  CreateEmployeePayload,
  CreateEmployeeResponseData,
  UpdateEmployeePayload,
};

export function mapApiEmployeeToFrontend(item: any): Employee {
  const empId = item?.employeeId || item?.id || `EMP${Date.now().toString().slice(-4)}`;
  return {
    id: empId,
    employeeId: empId,
    name: item?.employeeName || item?.name || "Staff Member",
    department: (item?.department as any) || "Other",
    designation: item?.designation || "Staff",
    phone: item?.contactNumber || item?.phone || "",
    email: item?.email || "",
    joiningDate: item?.joiningDate || new Date().toISOString().slice(0, 10),
    salary: typeof item?.salary === "number" ? item.salary : Number(item?.salary) || 0,
    status: (item?.status as any) || "Active",
  };
}

export const employeesService = {
  async list(schoolId?: string): Promise<Employee[]> {
    const sId = schoolId || (await resolveAdminSchoolId()) || "SCH000001";
    try {
      const res = await getAdminEmployees(sId);
      const rawData = res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data;
      if (Array.isArray(rawData)) {
        const mapped = rawData.map(mapApiEmployeeToFrontend);
        saveStoredEmployees(mapped);
        return mapped;
      }
      return getStoredEmployees();
    } catch (err) {
      console.warn("Failed to fetch employees from backend, using local fallback:", err);
      return getStoredEmployees();
    }
  },

  async create(payload: CreateEmployeePayload): Promise<{ employeeId: string; message: string }> {
    const res = await createAdminEmployee(payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to register employee");
    }
    const data = (res.data && (res.data as any).data) ? (res.data as any).data : res.data;
    const empId = data?.employeeId || `EMP${Date.now().toString().slice(-4)}`;
    const message = res.data?.message || "Employee registered successfully";

    addEmployee({
      id: empId,
      employeeId: empId,
      name: payload.employeeName,
      department: (payload.department as any) || "Other",
      designation: payload.designation,
      phone: payload.contactNumber,
      email: payload.email,
      joiningDate: payload.joiningDate,
      salary: Number(payload.salary) || 0,
      status: "Active",
    });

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

    const stored = getStoredEmployees();
    const existing = stored.find((e) => e.employeeId === employeeId || e.id === employeeId);
    if (existing) {
      updateEmployee({
        ...existing,
        name: payload.employeeName || existing.name,
        department: (payload.department as any) || existing.department,
        designation: payload.designation || existing.designation,
        phone: payload.contactNumber || existing.phone,
        email: payload.email || existing.email,
        joiningDate: payload.joiningDate || existing.joiningDate,
        salary: typeof payload.salary === "number" ? payload.salary : existing.salary,
      });
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("employees-updated"));
    }
    return { message };
  },

  async delete(employeeId: string, schoolId?: string): Promise<{ message: string }> {
    const sId = schoolId || (await resolveAdminSchoolId()) || "SCH000001";
    const res = await deleteAdminEmployee(employeeId, sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to delete employee");
    }
    const message = res.data?.message || "Employee deleted successfully";

    deleteEmployee(employeeId);

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("employees-updated"));
    }
    return { message };
  },
};

import type { SalaryRecord } from "@/types";
import { employees } from "./employees";
import { teachers } from "./teachers";
import { randInt } from "./names";

export interface StaffSalaryProfile {
  employeeId: string;
  name: string;
  designation: string;
  department: string;
  staffType: "Teaching" | "Non-Teaching";
  basicSalary: number;
  email: string;
  phone: string;
}

function buildRecord(
  id: string,
  employeeId: string,
  name: string,
  designation: string,
  department: string,
  base: number,
  i: number
): SalaryRecord {
  const allowances = Math.round(base * 0.22);
  const deductions = Math.round(base * 0.08);
  const netSalary = base + allowances - deductions;
  const statuses: SalaryRecord["status"][] = ["Paid", "Paid", "Paid", "Processing", "Pending"];
  const status = statuses[i % statuses.length];

  return {
    id,
    employeeId,
    employeeName: name,
    designation,
    department,
    basicSalary: base,
    allowances,
    deductions,
    netSalary,
    paymentDate: status === "Paid" ? "2026-08-01" : "",
    paymentMonth: "August 2026",
    paymentMethod: status === "Paid" ? (i % 2 === 0 ? "Bank Transfer (NEFT)" : "Direct Deposit") : undefined,
    transactionId: status === "Paid" ? `TXN${(82349100 + i).toString()}` : undefined,
    status,
  };
}

export const initialSalaries: SalaryRecord[] = [
  ...teachers.map((t, i) =>
    buildRecord(
      `SAL-T${(i + 1).toString().padStart(3, "0")}`,
      t.employeeId,
      t.name,
      `${t.subject} Teacher`,
      "Teaching",
      35000 + randInt(0, 20000),
      i
    )
  ),
  ...employees.map((e, i) =>
    buildRecord(
      `SAL-E${(i + 1).toString().padStart(3, "0")}`,
      e.employeeId,
      e.name,
      e.designation,
      e.department,
      e.salary,
      i + 2
    )
  ),
];

const STORAGE_KEY = "spy_campus_salaries_list";
const LEGACY_STORAGE_KEY = "vidyalaya_salaries_list";

function loadSalaries(): SalaryRecord[] {
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
  }
  return [...initialSalaries];
}

let activeSalaries: SalaryRecord[] = loadSalaries();

export const salaries: SalaryRecord[] = activeSalaries;

export function getStoredSalaries(): SalaryRecord[] {
  activeSalaries = loadSalaries();
  return activeSalaries;
}

export function getAllStaffForSalary(): StaffSalaryProfile[] {
  const staffList: StaffSalaryProfile[] = [];

  // Teaching staff
  teachers.forEach((t, i) => {
    // Find if teacher has an existing salary record base or assign base
    const existingRec = activeSalaries.find((s) => s.employeeId === t.employeeId);
    const base = existingRec ? existingRec.basicSalary : 35000 + ((i * 1200) % 15000);
    staffList.push({
      employeeId: t.employeeId,
      name: t.name,
      designation: `${t.subject} Teacher`,
      department: "Teaching",
      staffType: "Teaching",
      basicSalary: base,
      email: t.email,
      phone: t.phone,
    });
  });

  // Non-teaching staff
  employees.forEach((e) => {
    const existingRec = activeSalaries.find((s) => s.employeeId === e.employeeId);
    const base = existingRec ? existingRec.basicSalary : e.salary;
    staffList.push({
      employeeId: e.employeeId,
      name: e.name,
      designation: e.designation,
      department: e.department,
      staffType: "Non-Teaching",
      basicSalary: base,
      email: e.email,
      phone: e.phone,
    });
  });

  // Sort staff by employee ID
  return staffList.sort((a, b) => a.employeeId.localeCompare(b.employeeId));
}

export interface PaySalaryPayload {
  employeeId: string;
  paymentMonth: string;
  paymentDate: string;
  paymentMethod: string;
  transactionId?: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  remarks?: string;
}

export function processSalaryPayment(payload: PaySalaryPayload): {
  updatedRecord: SalaryRecord;
  allSalaries: SalaryRecord[];
} {
  const allStaff = getAllStaffForSalary();
  const staff = allStaff.find((s) => s.employeeId.trim().toUpperCase() === payload.employeeId.trim().toUpperCase());

  const currentSalaries = loadSalaries();
  const netSalary = Math.max(0, payload.basicSalary + payload.allowances - payload.deductions);
  const now = new Date();
  const generatedTxn =
    payload.transactionId?.trim() ||
    `TXN-${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, "0")}-${Math.floor(
      100000 + Math.random() * 900000
    )}`;

  // Check if an existing record matches employee and payment month
  const existingIndex = currentSalaries.findIndex(
    (s) =>
      s.employeeId.toUpperCase() === payload.employeeId.trim().toUpperCase() &&
      (!s.paymentMonth || s.paymentMonth.toLowerCase() === payload.paymentMonth.toLowerCase())
  );

  let updatedRecord: SalaryRecord;

  if (existingIndex >= 0) {
    // Update existing record to Paid
    updatedRecord = {
      ...currentSalaries[existingIndex],
      basicSalary: payload.basicSalary,
      allowances: payload.allowances,
      deductions: payload.deductions,
      netSalary,
      paymentDate: payload.paymentDate,
      paymentMonth: payload.paymentMonth,
      paymentMethod: payload.paymentMethod,
      transactionId: generatedTxn,
      status: "Paid",
      remarks: payload.remarks || currentSalaries[existingIndex].remarks,
      paidAt: now.toISOString(),
      department: staff?.department || currentSalaries[existingIndex].department || "General",
    };
    currentSalaries[existingIndex] = updatedRecord;
  } else {
    // Create new record
    const id = `SAL-${now.getFullYear().toString().slice(-2)}${(now.getMonth() + 1)
      .toString()
      .padStart(2, "0")}-${payload.employeeId.toUpperCase()}`;

    updatedRecord = {
      id,
      employeeId: payload.employeeId.toUpperCase(),
      employeeName: staff ? staff.name : `Staff Member (${payload.employeeId.toUpperCase()})`,
      designation: staff ? staff.designation : "Staff",
      department: staff ? staff.department : "General",
      basicSalary: payload.basicSalary,
      allowances: payload.allowances,
      deductions: payload.deductions,
      netSalary,
      paymentDate: payload.paymentDate,
      paymentMonth: payload.paymentMonth,
      paymentMethod: payload.paymentMethod,
      transactionId: generatedTxn,
      status: "Paid",
      remarks: payload.remarks,
      paidAt: now.toISOString(),
    };
    // Add to top of list
    currentSalaries.unshift(updatedRecord);
  }

  activeSalaries = currentSalaries;

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentSalaries));
      window.dispatchEvent(new CustomEvent("salaries-updated", { detail: updatedRecord }));
    } catch {
      // ignore
    }
  }

  return { updatedRecord, allSalaries: currentSalaries };
}

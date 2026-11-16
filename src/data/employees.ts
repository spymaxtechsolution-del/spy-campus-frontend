import type { Employee, Department } from "@/types";
import { fullName, phone, randInt } from "./names";

const nonTeachingRoles: { designation: string; department: Department; salaryRange: [number, number] }[] = [
  { designation: "Office Administrator", department: "Administration", salaryRange: [28000, 38000] },
  { designation: "Accountant", department: "Accounts", salaryRange: [32000, 45000] },
  { designation: "Accounts Clerk", department: "Accounts", salaryRange: [20000, 28000] },
  { designation: "Front Desk Executive", department: "Administration", salaryRange: [18000, 25000] },
  { designation: "Security Guard", department: "Security", salaryRange: [15000, 20000] },
  { designation: "Security Supervisor", department: "Security", salaryRange: [22000, 28000] },
  { designation: "Facilities Manager", department: "Maintenance", salaryRange: [25000, 34000] },
  { designation: "Housekeeping Staff", department: "Maintenance", salaryRange: [13000, 18000] },
  { designation: "Lab Assistant", department: "Other", salaryRange: [18000, 24000] },
  { designation: "Librarian", department: "Other", salaryRange: [24000, 32000] },
  { designation: "Bus Driver", department: "Other", salaryRange: [17000, 23000] },
  { designation: "IT Support Executive", department: "Administration", salaryRange: [26000, 36000] },
];

export const initialEmployees: Employee[] = nonTeachingRoles.map((role, i) => {
  const gender: "Male" | "Female" = i % 2 === 0 ? "Male" : "Female";
  const name = fullName(gender);
  return {
    id: `NTS${(i + 1).toString().padStart(3, "0")}`,
    employeeId: `EMP${(2000 + i).toString()}`,
    name,
    department: role.department,
    designation: role.designation,
    phone: phone(),
    email: `${name.split(" ")[0].toLowerCase()}.${name.split(" ")[1].toLowerCase()}@spycampus.edu.in`,
    joiningDate: `20${randInt(14, 24)}-0${randInt(1, 9)}-1${randInt(0, 8)}`,
    salary: randInt(role.salaryRange[0], role.salaryRange[1]),
    status: "Active",
  } as Employee;
});

const STORAGE_KEY = "spy_campus_employees_list";
const LEGACY_STORAGE_KEY = "vidyalaya_employees_list";

function loadEmployees(): Employee[] {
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
  return [...initialEmployees];
}

export const employees: Employee[] = loadEmployees();

export function getStoredEmployees(): Employee[] {
  return employees;
}

function persist() {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(employees));
      window.dispatchEvent(new Event("employees-updated"));
    } catch {
      // ignore
    }
  }
}

export function addEmployee(item: Employee): void {
  employees.unshift(item);
  persist();
}

export function updateEmployee(item: Employee): void {
  const index = employees.findIndex((e) => e.id === item.id || e.employeeId === item.employeeId);
  if (index !== -1) {
    employees[index] = item;
  } else {
    employees.unshift(item);
  }
  persist();
}

export function deleteEmployee(id: string): void {
  const index = employees.findIndex((e) => e.id === id || e.employeeId === id);
  if (index !== -1) {
    employees.splice(index, 1);
    persist();
  }
}

export function saveStoredEmployees(items: Employee[]): void {
  employees.length = 0;
  employees.push(...items);
  persist();
}

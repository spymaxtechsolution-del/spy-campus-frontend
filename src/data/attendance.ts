import type { AttendanceStatus } from "@/types";
import { students } from "./students";
import { randInt } from "./names";

export const weeklyAttendanceTrend = [
  { day: "Mon", present: 1148, absent: 62 },
  { day: "Tue", present: 1162, absent: 48 },
  { day: "Wed", present: 1130, absent: 80 },
  { day: "Thu", present: 1175, absent: 35 },
  { day: "Fri", present: 1120, absent: 90 },
  { day: "Sat", present: 980, absent: 40 },
];

export const monthlyFeeCollection = [
  { month: "Apr", collected: 1820000 },
  { month: "May", collected: 1650000 },
  { month: "Jun", collected: 2100000 },
  { month: "Jul", collected: 1940000 },
  { month: "Aug", collected: 2260000 },
  { month: "Sep", collected: 1480000 },
];

export const examPerformance = [
  { exam: "Unit Test 1", average: 72 },
  { exam: "Unit Test 2", average: 76 },
  { exam: "Half-Yearly", average: 69 },
  { exam: "Unit Test 3", average: 78 },
  { exam: "Mid-Term", average: 74 },
];

export interface StudentAttendanceRow {
  studentId: string;
  name: string;
  rollNo: number;
  status: AttendanceStatus;
}

export function generateAttendanceSheet(classId: string): StudentAttendanceRow[] {
  const roster = students.filter((s) => s.classId === classId).sort((a, b) => a.rollNo - b.rollNo);
  return roster.map((s) => ({
    studentId: s.id,
    name: s.name,
    rollNo: s.rollNo,
    status: (["Present", "Present", "Present", "Absent", "Late"] as AttendanceStatus[])[randInt(0, 4)],
  }));
}

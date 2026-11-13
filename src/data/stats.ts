import { classes } from "./classes";
import { students } from "./students";
import { teachers } from "./teachers";
import { employees } from "./employees";
import { fees } from "./fees";
import { exams } from "./exams";

export const classDistribution = classes
  .filter((c) => !["Nursery", "LKG", "UKG"].includes(c.name))
  .map((c) => ({ name: `${c.name}-${c.section}`, students: c.studentCount }));

export const totalStudents = classes.reduce((sum, c) => sum + c.studentCount, 0);
export const totalTeachers = teachers.length;
export const totalEmployees = employees.length + teachers.length;
export const totalClasses = classes.length;

export const presentToday = Math.round(totalStudents * 0.93);
export const absentToday = totalStudents - presentToday;

export const pendingFeesCount = fees.filter((f) => f.status === "Pending" || f.status === "Overdue").length;
export const upcomingExamsCount = exams.length;

export const enrolledStudents = students; // students with full demo profiles (classes 5-10)

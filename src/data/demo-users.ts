import type { AuthUser, Role } from "@/types";
import { teachers } from "./teachers";
import { students } from "./students";
import { classes } from "./classes";

const demoClass = classes.find((c) => c.name === "8" && c.section === "A")!;
export const demoTeacher = teachers.find((t) => t.name === demoClass.classTeacherName)!;
export const demoStudent = students.find((s) => s.classId === demoClass.id)!;

export const DEMO_USERS: Record<Role, AuthUser & { password: string }> = {
  admin: {
    id: "ADM001",
    name: "Rakesh Malhotra",
    email: "admin@spycampus.edu.in",
    role: "admin",
    password: "admin123",
  },
  teacher: {
    id: demoTeacher.id,
    name: demoTeacher.name,
    email: demoTeacher.email,
    role: "teacher",
    teacherId: demoTeacher.id,
    password: "teacher123",
  },
  student: {
    id: demoStudent.id,
    name: demoStudent.name,
    email: demoStudent.parentEmail || "student.parent@gmail.com",
    role: "student",
    studentId: demoStudent.id,
    password: "student123",
  },
};

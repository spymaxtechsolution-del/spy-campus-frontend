import type { Teacher } from "@/types";
import { classTeacherNames } from "./classes";
import { teacherSubjects, pick, randInt, phone, cities } from "./names";

const qualifications = ["B.Ed, M.A.", "B.Ed, M.Sc.", "M.A., NET", "B.Ed, B.Sc.", "M.Ed", "Ph.D."];

export const teachers: Teacher[] = Object.values(classTeacherNames).map((name, i) => {
  const gender: "Male" | "Female" = name.match(/a$|i$|u$/i) ? "Female" : "Male";
  const loc = pick(cities);
  const assigned = Object.entries(classTeacherNames)
    .filter(([, t]) => t === name)
    .map(([key]) => key);
  return {
    id: `TCH${(i + 1).toString().padStart(3, "0")}`,
    employeeId: `EMP${(1000 + i).toString()}`,
    name,
    gender,
    dob: `19${randInt(75, 95)}-${randInt(1, 12).toString().padStart(2, "0")}-${randInt(1, 28)
      .toString()
      .padStart(2, "0")}`,
    phone: phone(),
    email: `${name.split(" ")[0].toLowerCase()}.${name.split(" ")[1].toLowerCase()}@vidyalaya.edu.in`,
    address: `${randInt(1, 300)}, ${loc.city}`,
    qualification: pick(qualifications),
    subject: teacherSubjects[i % teacherSubjects.length],
    experienceYears: randInt(2, 20),
    joiningDate: `20${randInt(12, 24)}-0${randInt(1, 9)}-1${randInt(0, 8)}`,
    assignedClasses: assigned.length ? assigned : [`${(i % 12) + 1}-A`],
    username: name.toLowerCase().replace(/\s+/g, "."),
    status: "Active",
  };
});

export function getTeacherById(id: string) {
  return teachers.find((t) => t.id === id);
}

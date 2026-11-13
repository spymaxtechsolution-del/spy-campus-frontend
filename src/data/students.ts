import type { Student } from "@/types";
import { classes, ACADEMIC_YEAR } from "./classes";
import { fullName, pick, randInt, phone, pincode, cities } from "./names";

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// Focus sample data on the classes a teacher/student demo account would use (Class 6-10)
const activeClasses = classes.filter((c) => ["5", "6", "7", "8", "9", "10"].includes(c.name));

export const students: Student[] = [];

let sid = 1;
activeClasses.forEach((cls) => {
  const count = randInt(5, 8);
  for (let r = 1; r <= count; r++) {
    const gender: "Male" | "Female" = sid % 2 === 0 ? "Female" : "Male";
    const name = fullName(gender);
    const loc = pick(cities);
    const attendancePercent = randInt(78, 99);
    const student: Student = {
      id: `STU${sid.toString().padStart(4, "0")}`,
      admissionNo: `ADM${(2000 + sid).toString()}`,
      name,
      gender,
      dob: `20${randInt(10, 14)}-${randInt(1, 12).toString().padStart(2, "0")}-${randInt(1, 28)
        .toString()
        .padStart(2, "0")}`,
      bloodGroup: pick(bloodGroups),
      classId: cls.id,
      className: cls.name,
      section: cls.section,
      rollNo: r,
      academicYear: ACADEMIC_YEAR,
      previousSchool: sid % 4 === 0 ? "Delhi Public School" : undefined,
      previousBoard: sid % 4 === 0 ? "CBSE" : undefined,
      fatherName: fullName("Male"),
      motherName: fullName("Female"),
      guardianName: undefined,
      fatherPhone: phone(),
      motherPhone: phone(),
      parentEmail: `${name.split(" ")[0].toLowerCase()}.parent@gmail.com`,
      occupation: pick(["Software Engineer", "Business Owner", "Doctor", "Bank Manager", "Government Employee", "Teacher"]),
      address: `${randInt(1, 400)}, ${pick(["MG Road", "Park Street", "Church Street", "Lake View", "Green Avenue"])}`,
      city: loc.city,
      state: loc.state,
      pincode: pincode(),
      emergencyContactName: fullName("Male"),
      emergencyContactRelation: pick(["Uncle", "Grandfather", "Family Friend", "Aunt"]),
      emergencyContactPhone: phone(),
      attendancePercent,
      status: "Active",
      admissionDate: `20${randInt(18, 24)}-06-${randInt(1, 28).toString().padStart(2, "0")}`,
    };
    students.push(student);
    sid++;
  }
});

// Backfill class student counts
activeClasses.forEach((cls) => {
  cls.studentCount = students.filter((s) => s.classId === cls.id).length;
});
classes.forEach((cls) => {
  if (!activeClasses.includes(cls)) {
    cls.studentCount = randInt(18, 32);
  }
});

export function getStudentById(id: string) {
  return students.find((s) => s.id === id) ?? students[0];
}

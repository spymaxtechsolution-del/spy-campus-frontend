import type { MarkEntry, Student, Gender } from "@/types";
import { students } from "./students";
import { classes, classNames } from "./classes";
import { fullName, pick, randInt } from "./names";

export { classNames };

export interface SubjectResult {
  subject: string;
  maxMarks: number;
  obtainedMarks: number;
  grade: string;
  gradePoint: number;
  remarks?: string;
}

export interface StudentWithResults {
  studentId: string;
  admissionNo: string;
  name: string;
  gender: Gender;
  rollNo: number;
  className: string;
  section: string;
  fatherName: string;
  motherName: string;
  dob: string;
  attendancePercent: number;
  subjects: SubjectResult[];
  totalMarks: number;
  maxTotalMarks: number;
  percentage: number;
  overallGrade: string;
  gradePointAverage: number;
  status: "Distinction" | "Pass" | "Fail";
  examName: string;
}

export function getSubjectsForClass(className: string): string[] {
  if (["Nursery", "LKG", "UKG"].includes(className)) {
    return [
      "English Phonics & Reading",
      "Mathematics & Numbers",
      "Rhymes & Conversation",
      "Drawing & Art Craft",
      "General Awareness",
    ];
  }
  if (["1", "2", "3", "4", "5"].includes(className)) {
    return [
      "English",
      "Hindi",
      "Mathematics",
      "Environmental Studies (EVS)",
      "Computer Science",
      "Art & Craft",
    ];
  }
  if (["6", "7", "8", "9", "10"].includes(className)) {
    return [
      "English",
      "Hindi",
      "Mathematics",
      "Science",
      "Social Science",
      "Information Technology",
    ];
  }
  // Senior Secondary: Classes 11 and 12
  return [
    "English Core",
    "Physics",
    "Chemistry",
    "Mathematics",
    "Computer Science",
  ];
}

export function gradeFor(percent: number): { grade: string; gradePoint: number; remark: string } {
  if (percent >= 91) return { grade: "A1", gradePoint: 10.0, remark: "Outstanding performance" };
  if (percent >= 81) return { grade: "A2", gradePoint: 9.0, remark: "Excellent conceptual clarity" };
  if (percent >= 71) return { grade: "B1", gradePoint: 8.0, remark: "Very good understanding" };
  if (percent >= 61) return { grade: "B2", gradePoint: 7.0, remark: "Good effort & active learner" };
  if (percent >= 51) return { grade: "C1", gradePoint: 6.0, remark: "Fair performance, keep improving" };
  if (percent >= 33) return { grade: "C2", gradePoint: 5.0, remark: "Pass with basic understanding" };
  return { grade: "D", gradePoint: 0.0, remark: "Needs remedial support" };
}

// Generate deterministic synthetic students for classes where students.ts didn't generate entries
const syntheticStudentsCache: Record<string, Student[]> = {};

function getOrGenerateStudentsForClass(clsName: string, section: string = "A"): Student[] {
  const key = `${clsName}-${section}`;
  const existing = students.filter((s) => s.className === clsName && s.section === section);
  if (existing.length > 0) return existing;

  if (syntheticStudentsCache[key]) {
    return syntheticStudentsCache[key];
  }

  const generated: Student[] = [];
  const targetClass = classes.find((c) => c.name === clsName && c.section === section) || {
    id: `CLS-${clsName}-${section}`,
    name: clsName,
    section,
  };

  const count = 7;
  for (let r = 1; r <= count; r++) {
    const gender: "Male" | "Female" = r % 2 === 0 ? "Female" : "Male";
    const name = fullName(gender);
    const hash = (clsName.charCodeAt(0) * 31 + r * 17) % 1000;
    const student: Student = {
      id: `STU-${clsName.toUpperCase()}-${r.toString().padStart(2, "0")}`,
      admissionNo: `ADM${(3000 + hash).toString()}`,
      name,
      gender,
      dob: `201${Math.min(9, Math.max(0, 8 - (parseInt(clsName) || 0)))}-05-${(10 + r).toString()}`,
      bloodGroup: "B+",
      classId: targetClass.id,
      className: clsName,
      section,
      rollNo: r,
      academicYear: "2025-26",
      fatherName: fullName("Male"),
      motherName: fullName("Female"),
      fatherPhone: `98765${(10000 + hash).toString()}`,
      motherPhone: `98765${(20000 + hash).toString()}`,
      parentEmail: `${name.split(" ")[0].toLowerCase()}.parent@gmail.com`,
      address: `House No. ${r * 12}, Knowledge Park Avenue, New Delhi`,
      city: "New Delhi",
      state: "Delhi",
      pincode: "110001",
      emergencyContactName: fullName("Male"),
      emergencyContactRelation: "Father",
      emergencyContactPhone: `98765${(30000 + hash).toString()}`,
      attendancePercent: 88 + (r % 11),
      status: "Active",
      admissionDate: "2025-06-10",
    };
    generated.push(student);
  }

  syntheticStudentsCache[key] = generated;
  return generated;
}

/**
 * Returns the roster of students in a class with complete computed subject results
 */
export function getClassRosterWithResults(
  className: string = "8",
  section: string = "A",
  examName: string = "Mid-Term Examination"
): StudentWithResults[] {
  const studentsInClass = getOrGenerateStudentsForClass(className, section);
  const subjects = getSubjectsForClass(className);

  return studentsInClass.map((s, sIndex) => {
    let totalObtained = 0;
    const maxTotal = subjects.length * 100;

    const subjectsResults: SubjectResult[] = subjects.map((sub, subIndex) => {
      // Deterministic marks based on student rollNo and subject index
      const seed = (s.rollNo * 23 + subIndex * 19 + className.charCodeAt(0) * 7) % 45;
      // High-performing curve between 48 and 98
      const obtained = Math.min(98, Math.max(48, 55 + seed));
      totalObtained += obtained;

      const evalInfo = gradeFor(obtained);
      return {
        subject: sub,
        maxMarks: 100,
        obtainedMarks: obtained,
        grade: evalInfo.grade,
        gradePoint: evalInfo.gradePoint,
        remarks: evalInfo.remark,
      };
    });

    const percentage = Math.round((totalObtained / maxTotal) * 1000) / 10;
    const overall = gradeFor(percentage);
    const avgGp =
      Math.round(
        (subjectsResults.reduce((acc, curr) => acc + curr.gradePoint, 0) / subjects.length) * 10
      ) / 10;

    return {
      studentId: s.id,
      admissionNo: s.admissionNo,
      name: s.name,
      gender: s.gender,
      rollNo: s.rollNo,
      className,
      section,
      fatherName: s.fatherName,
      motherName: s.motherName,
      dob: s.dob,
      attendancePercent: s.attendancePercent,
      subjects: subjectsResults,
      totalMarks: totalObtained,
      maxTotalMarks: maxTotal,
      percentage,
      overallGrade: overall.grade,
      gradePointAverage: avgGp,
      status: percentage >= 75 ? "Distinction" : percentage >= 33 ? "Pass" : "Fail",
      examName,
    };
  });
}

/**
 * Retrieves full marksheet data for any student across all classes
 */
export function getStudentFullMarksheet(
  studentId: string,
  preferredClass?: string
): StudentWithResults | null {
  // Check if student belongs to preferred class
  if (preferredClass) {
    const roster = getClassRosterWithResults(preferredClass, "A");
    const found = roster.find((s) => s.studentId === studentId);
    if (found) return found;
  }

  // Search across all classes
  for (const c of classNames) {
    for (const sec of ["A", "B"]) {
      const roster = getClassRosterWithResults(c, sec);
      const match = roster.find((s) => s.studentId === studentId);
      if (match) return match;
    }
  }

  // Fallback: generate for Class 8
  const defaultRoster = getClassRosterWithResults("8", "A");
  return defaultRoster[0] || null;
}

// Backward compatibility for existing marks array used by StudentResultsPage or TeacherMarksPage
export const marks: MarkEntry[] = [];
let mid = 1;
const defaultClass8Students = students.filter((s) => s.className === "8");
const defaultStudents = defaultClass8Students.length > 0 ? defaultClass8Students : getOrGenerateStudentsForClass("8", "A");

defaultStudents.forEach((s) => {
  const subjects = getSubjectsForClass("8");
  subjects.forEach((subject, subIdx) => {
    const maxMarks = 100;
    const obtained = Math.min(98, 52 + ((s.rollNo * 17 + subIdx * 13) % 44));
    const evalGrade = gradeFor(obtained);
    marks.push({
      id: `MRK${(mid++).toString().padStart(4, "0")}`,
      studentId: s.id,
      studentName: s.name,
      rollNo: s.rollNo,
      classId: s.classId,
      subject,
      exam: "Mid-Term Examination",
      maxMarks,
      obtainedMarks: obtained,
      grade: evalGrade.grade,
      remarks: evalGrade.remark,
    });
  });
});

export function getMarksForStudent(studentId: string): MarkEntry[] {
  const existing = marks.filter((m) => m.studentId === studentId);
  if (existing.length > 0) return existing;

  const full = getStudentFullMarksheet(studentId);
  if (!full) return [];

  return full.subjects.map((sub, i) => ({
    id: `MRK-${studentId}-${i}`,
    studentId: full.studentId,
    studentName: full.name,
    rollNo: full.rollNo,
    classId: `CLS-${full.className}`,
    subject: sub.subject,
    exam: full.examName,
    maxMarks: sub.maxMarks,
    obtainedMarks: sub.obtainedMarks,
    grade: sub.grade,
    remarks: sub.remarks,
  }));
}

export function getMarksForClass(classId: string, subject?: string, exam?: string): MarkEntry[] {
  return marks.filter(
    (m) => m.classId === classId && (!subject || m.subject === subject) && (!exam || m.exam === exam)
  );
}

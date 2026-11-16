import type { ExamSchedule } from "@/types";
import { classes } from "./classes";

function classId(name: string, section: string) {
  return classes.find((c) => c.name === name && c.section === section)?.id ?? "CLS018";
}

export const initialExams: ExamSchedule[] = [
  {
    id: "EX001",
    subject: "Mathematics",
    classId: classId("8", "A"),
    className: "8-A",
    examName: "Mid-Term Examination",
    date: "2026-09-14",
    time: "09:00 AM - 11:00 AM",
    room: "Room 204",
    assignedTeacher: "Anita Bose",
  },
  {
    id: "EX002",
    subject: "Science",
    classId: classId("8", "A"),
    className: "8-A",
    examName: "Mid-Term Examination",
    date: "2026-09-16",
    time: "09:00 AM - 11:00 AM",
    room: "Room 204",
    assignedTeacher: "Kiran Desai",
  },
  {
    id: "EX003",
    subject: "English",
    classId: classId("8", "A"),
    className: "8-A",
    examName: "Mid-Term Examination",
    date: "2026-09-18",
    time: "09:00 AM - 11:00 AM",
    room: "Room 204",
    assignedTeacher: "Anita Bose",
  },
  {
    id: "EX004",
    subject: "Social Studies",
    classId: classId("8", "A"),
    className: "8-A",
    examName: "Mid-Term Examination",
    date: "2026-09-20",
    time: "09:00 AM - 11:00 AM",
    room: "Room 204",
    assignedTeacher: "Anita Bose",
  },
  {
    id: "EX005",
    subject: "Hindi",
    classId: classId("8", "A"),
    className: "8-A",
    examName: "Mid-Term Examination",
    date: "2026-09-22",
    time: "09:00 AM - 11:00 AM",
    room: "Room 204",
    assignedTeacher: "Anita Bose",
  },
  {
    id: "EX006",
    subject: "Mathematics",
    classId: classId("9", "A"),
    className: "9-A",
    examName: "Mid-Term Examination",
    date: "2026-09-14",
    time: "11:15 AM - 01:15 PM",
    room: "Room 301",
    assignedTeacher: "Ashok Kumar",
  },
  {
    id: "EX007",
    subject: "Science",
    classId: classId("10", "A"),
    className: "10-A",
    examName: "Pre-Board Examination",
    date: "2026-09-21",
    time: "09:00 AM - 12:00 PM",
    room: "Room 105",
    assignedTeacher: "Geeta Chatterjee",
  },
];

const STORAGE_KEY = "spy_campus_exams_list";
const LEGACY_STORAGE_KEY = "vidyalaya_exams_list";

function loadExams(): ExamSchedule[] {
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
  return [...initialExams];
}

export const exams: ExamSchedule[] = loadExams();

export function getStoredExams(): ExamSchedule[] {
  return exams;
}

function persist() {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(exams));
      window.dispatchEvent(new Event("exams-updated"));
    } catch {
      // ignore
    }
  }
}

export function addExam(item: ExamSchedule): void {
  exams.unshift(item);
  persist();
}

export function deleteExam(id: string): void {
  const index = exams.findIndex((e) => e.id === id);
  if (index !== -1) {
    exams.splice(index, 1);
    persist();
  }
}

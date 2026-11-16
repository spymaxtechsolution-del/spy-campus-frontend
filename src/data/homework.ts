import type { HomeworkItem } from "@/types";
import { classes } from "./classes";

function findClassId(name: string, section: string) {
  return classes.find((c) => c.name === name && c.section === section)?.id ?? "CLS018";
}

export const initialHomework: HomeworkItem[] = [
  {
    id: "HW001",
    classId: findClassId("8", "A"),
    className: "8",
    section: "A",
    subject: "Mathematics",
    title: "Chapter 4 — Linear Equations Practice Set",
    description: "Solve exercises 4.1 to 4.3 from the textbook. Show all steps clearly in your notebook. Focus on variable isolation and graphical interpretation.",
    assignedDate: "2026-08-26",
    dueDate: "2026-08-31",
    priority: "High",
    status: "Pending",
    teacherName: "Anita Bose",
  },
  {
    id: "HW002",
    classId: findClassId("8", "A"),
    className: "8",
    section: "A",
    subject: "Science",
    title: "Diagram: Human Digestive System",
    description: "Draw and label the human digestive system with a short note on each organ's function. Use colored pencils for diagrams.",
    assignedDate: "2026-08-25",
    dueDate: "2026-08-29",
    attachmentName: "digestive-system-reference.pdf",
    priority: "Medium",
    status: "Pending",
    teacherName: "Kiran Desai",
  },
  {
    id: "HW003",
    classId: findClassId("8", "A"),
    className: "8",
    section: "A",
    subject: "English",
    title: "Essay: My Favourite Festival",
    description: "Write a 250-word essay describing your favourite Indian festival and why it is special to you. Pay attention to paragraph transitions and punctuation.",
    assignedDate: "2026-08-20",
    dueDate: "2026-08-24",
    priority: "Low",
    status: "Completed",
    teacherName: "Anita Bose",
  },
  {
    id: "HW004",
    classId: findClassId("8", "A"),
    className: "8",
    section: "A",
    subject: "Social Studies",
    title: "Map Work — Indian Freedom Movement",
    description: "Mark important locations related to the 1857 revolt on the outline map provided. Highlight Meerut, Jhansi, Kanpur, and Delhi.",
    assignedDate: "2026-08-18",
    dueDate: "2026-08-22",
    attachmentName: "india-outline-map.pdf",
    priority: "Medium",
    status: "Completed",
    teacherName: "Anita Bose",
  },
  {
    id: "HW005",
    classId: findClassId("8", "A"),
    className: "8",
    section: "A",
    subject: "Hindi",
    title: "व्याकरण अभ्यास — संधि विच्छेद",
    description: "पाठ्यपुस्तक से संधि विच्छेद के 15 उदाहरण हल करें और प्रत्येक का नियम लिखें।",
    assignedDate: "2026-08-27",
    dueDate: "2026-09-02",
    priority: "Low",
    status: "Pending",
    teacherName: "Anita Bose",
  },
  {
    id: "HW006",
    classId: findClassId("9", "A"),
    className: "9",
    section: "A",
    subject: "Mathematics",
    title: "Polynomials — Worksheet 3",
    description: "Complete worksheet 3 covering factor theorem and remainder theorem questions.",
    assignedDate: "2026-08-27",
    dueDate: "2026-09-01",
    priority: "Medium",
    status: "Pending",
    teacherName: "Ashok Kumar",
  },
  {
    id: "HW007",
    classId: findClassId("10", "A"),
    className: "10",
    section: "A",
    subject: "Science",
    title: "Light: Reflection and Refraction",
    description: "Solve numericals 1 to 8 from NCERT chapter on reflection through spherical mirrors.",
    assignedDate: "2026-08-26",
    dueDate: "2026-09-03",
    priority: "High",
    status: "Pending",
    teacherName: "Geeta Chatterjee",
  },
  {
    id: "HW008",
    classId: findClassId("7", "A"),
    className: "7",
    section: "A",
    subject: "Mathematics",
    title: "Fractions and Decimals Exercise 2.4",
    description: "Solve questions 1 through 10 on division of fractions and decimal word problems.",
    assignedDate: "2026-08-25",
    dueDate: "2026-08-30",
    priority: "Medium",
    status: "Pending",
    teacherName: "Ramesh Bhatt",
  },
];

const STORAGE_KEY = "spy_campus_homework_list";
const LEGACY_STORAGE_KEY = "vidyalaya_homework_list";

function loadHomework(): HomeworkItem[] {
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
  return [...initialHomework];
}

// In-memory array initialized from localStorage or initial seed
export const homework: HomeworkItem[] = loadHomework();

export function getStoredHomework(): HomeworkItem[] {
  return homework;
}

export function saveStoredHomework(items: HomeworkItem[]): void {
  homework.length = 0;
  homework.push(...items);
  persist();
}

function persist() {
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(homework));
      window.dispatchEvent(new Event("homework-updated"));
    } catch {
      // ignore
    }
  }
}

export function getHomeworkForClass(
  classId?: string,
  className?: string,
  section?: string
): HomeworkItem[] {
  // 1. Direct classId match
  if (classId) {
    const byClassId = homework.filter((h) => h.classId === classId);
    if (byClassId.length > 0) return byClassId;
  }

  // 2. Class name and section match
  if (className) {
    const cleanClass = String(className).trim().toLowerCase();
    const cleanSection = section ? String(section).trim().toLowerCase() : "";

    const byClassAndSec = homework.filter((h) => {
      const matchClass = String(h.className).trim().toLowerCase() === cleanClass;
      const matchSec = !cleanSection || !h.section || String(h.section).trim().toLowerCase() === cleanSection;
      return matchClass && matchSec;
    });
    if (byClassAndSec.length > 0) return byClassAndSec;

    // 3. Class name only match
    const byClassOnly = homework.filter(
      (h) => String(h.className).trim().toLowerCase() === cleanClass
    );
    if (byClassOnly.length > 0) return byClassOnly;
  }

  // 4. If classId provided matches nothing, fallback to all homework or default seed so student view is never empty
  return homework.length > 0 ? homework : initialHomework;
}

export function addHomework(item: HomeworkItem): void {
  homework.unshift(item);
  persist();
}

export function updateHomework(updated: HomeworkItem): void {
  const index = homework.findIndex((h) => h.id === updated.id);
  if (index !== -1) {
    homework[index] = updated;
  } else {
    homework.unshift(updated);
  }
  persist();
}

export function deleteHomework(id: string): void {
  const index = homework.findIndex((h) => h.id === id);
  if (index !== -1) {
    homework.splice(index, 1);
    persist();
  }
}

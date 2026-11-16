import type { Notice } from "@/types";

export const initialNotices: Notice[] = [
  {
    id: "NOT001",
    title: "Annual Sports Day 2026",
    description:
      "The Annual Sports Day will be held on the school grounds. All students must report by 7:30 AM in their house colours. Parents are cordially invited to attend track and field events.",
    category: "Event",
    date: "2026-09-12",
    targetAudience: "Everyone",
    status: "Published",
  },
  {
    id: "NOT002",
    title: "Parent Teacher Meeting - Term 2",
    description:
      "PTMs for classes 1 to 12 will be conducted in the respective classrooms. Please collect your ward's progress report from the class teacher.",
    category: "General",
    date: "2026-09-05",
    targetAudience: "Everyone",
    status: "Published",
  },
  {
    id: "NOT003",
    title: "Mid-Term Examination Schedule Released",
    description:
      "The mid-term examination datesheet for classes 6 to 12 has been published. Students can view subject-wise timings on the Examinations page.",
    category: "Exam",
    date: "2026-09-02",
    targetAudience: "Students",
    status: "Published",
  },
  {
    id: "NOT004",
    title: "Ganesh Chaturthi Holiday",
    description:
      "The school will remain closed on account of Ganesh Chaturthi. Classes resume the following Monday.",
    category: "Holiday",
    date: "2026-09-06",
    targetAudience: "Everyone",
    status: "Published",
  },
  {
    id: "NOT005",
    title: "Fee Payment Reminder - Quarter 2",
    description:
      "Parents are requested to clear pending Quarter 2 fee dues before the due date to avoid a late payment surcharge.",
    category: "Urgent",
    date: "2026-08-28",
    targetAudience: "Students",
    status: "Published",
  },
  {
    id: "NOT006",
    title: "Staff Meeting - Curriculum Review",
    description:
      "All teaching staff are requested to attend the curriculum review meeting in the staff room.",
    category: "General",
    date: "2026-08-30",
    targetAudience: "Teachers",
    status: "Published",
  },
  {
    id: "NOT007",
    title: "Inter-House Science Exhibition",
    description:
      "Classes 8-A and 8-B will showcase their science projects in the auditorium. Best entries will represent the school at the district level.",
    category: "Event",
    date: "2026-09-18",
    targetAudience: "Specific Class",
    targetClass: "8-A",
    status: "Published",
  },
];

const STORAGE_KEY = "spy_campus_notices_list";
const LEGACY_STORAGE_KEY = "vidyalaya_notices_list";

function loadNotices(): Notice[] {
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
  return [...initialNotices];
}

export let notices: Notice[] = loadNotices();

export function getStoredNotices(): Notice[] {
  notices = loadNotices();
  return notices;
}

export function saveNotice(notice: Notice): Notice[] {
  const current = loadNotices();
  const updated = [notice, ...current.filter((n) => n.id !== notice.id)];
  notices = updated;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent("notices-updated", { detail: updated }));
    } catch {
      // ignore
    }
  }
  return updated;
}

export function deleteNotice(id: string): Notice[] {
  const current = loadNotices();
  const updated = current.filter((n) => n.id !== id);
  notices = updated;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent("notices-updated", { detail: updated }));
    } catch {
      // ignore
    }
  }
  return updated;
}

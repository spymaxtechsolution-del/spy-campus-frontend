import type { SchoolClass } from "@/types";

export const classNames = ["Nursery", "LKG", "UKG", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];
export const sections = ["A", "B", "C"];
export const ACADEMIC_YEAR = "2025-26";

export const classTeacherNames: Record<string, string> = {
  "Nursery-A": "Priya Sharma",
  "LKG-A": "Kavita Menon",
  "UKG-A": "Sunita Rao",
  "1-A": "Anjali Gupta",
  "1-B": "Rekha Iyer",
  "2-A": "Meena Joshi",
  "2-B": "Neha Kapoor",
  "3-A": "Deepa Nair",
  "3-B": "Pooja Das",
  "4-A": "Ritu Malhotra",
  "4-B": "Swati Chauhan",
  "5-A": "Arvind Verma",
  "5-B": "Sanjay Reddy",
  "6-A": "Vikram Singh",
  "6-B": "Manoj Patel",
  "7-A": "Ramesh Bhatt",
  "7-B": "Suresh Rao",
  "8-A": "Anita Bose",
  "8-B": "Kiran Desai",
  "9-A": "Ashok Kumar",
  "9-B": "Prakash Iyer",
  "10-A": "Geeta Chatterjee",
  "10-B": "Nandini Pillai",
  "11-A": "Rajesh Mehta",
  "11-B": "Vinod Agarwal",
  "12-A": "Shalini Nair",
  "12-B": "Dinesh Joshi",
};

export const classes: SchoolClass[] = Object.entries(classTeacherNames).map(([key, teacher], i) => {
  const [name, section] = key.split("-");
  return {
    id: `CLS${(i + 1).toString().padStart(3, "0")}`,
    name,
    section,
    classTeacherId: `TCH${((i % 20) + 1).toString().padStart(3, "0")}`,
    classTeacherName: teacher,
    studentCount: 0,
    academicYear: ACADEMIC_YEAR,
    status: "Active",
  };
});

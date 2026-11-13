export type Role = "admin" | "teacher" | "student";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl?: string;
  // role-specific linkage
  studentId?: string;
  teacherId?: string;
  schoolId?: string;
}

export type Gender = "Male" | "Female" | "Other";

export interface Student {
  id: string;
  admissionNo: string;
  name: string;
  photoUrl?: string;
  gender: Gender;
  dob: string;
  bloodGroup: string;
  classId: string;
  className: string;
  section: string;
  rollNo: number;
  academicYear: string;
  previousSchool?: string;
  previousBoard?: string;
  fatherName: string;
  motherName: string;
  guardianName?: string;
  fatherPhone: string;
  motherPhone?: string;
  parentEmail?: string;
  occupation?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  attendancePercent: number;
  status: "Active" | "Inactive" | "Alumni";
  admissionDate: string;
  userId?: string;
  role?: Role;
  transport?: string;
  hostel?: string;
}

export interface Teacher {
  id: string;
  employeeId: string;
  name: string;
  photoUrl?: string;
  gender: Gender;
  dob: string;
  phone: string;
  email: string;
  address: string;
  qualification: string;
  subject: string;
  experienceYears: number;
  joiningDate: string;
  assignedClasses: string[];
  username: string;
  role?: Role;
  status: "Active" | "Inactive" | "On Leave";
}

export interface SchoolClass {
  id: string;
  name: string;
  section: string;
  classTeacherId: string;
  classTeacherName: string;
  studentCount: number;
  academicYear: string;
  status: "Active" | "Inactive";
}

export type AttendanceStatus = "Present" | "Absent" | "Late";

export interface AttendanceRecord {
  id: string;
  studentId: string;
  classId: string;
  date: string;
  subject: string;
  status: AttendanceStatus;
}

export interface HomeworkItem {
  id: string;
  homeworkId?: string;
  classId: string;
  className: string;
  section: string;
  subject: string;
  title: string;
  description: string;
  assignedDate: string;
  dueDate: string;
  attachmentName?: string;
  priority: "Low" | "Medium" | "High";
  status: "Pending" | "Completed";
  teacherName: string;
}

export interface MarkEntry {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: number;
  classId: string;
  subject: string;
  exam: string;
  maxMarks: number;
  obtainedMarks: number;
  grade: string;
  remarks?: string;
}

export interface Notice {
  id: string;
  title: string;
  description: string;
  category: "General" | "Exam" | "Event" | "Holiday" | "Urgent";
  date: string;
  targetAudience: "Everyone" | "Students" | "Teachers" | "Specific Class";
  targetClass?: string;
  attachmentName?: string;
  status: "Published" | "Draft";
}

export type FeeStatus = "Paid" | "Partial" | "Pending" | "Overdue";

export interface FeeRecord {
  id: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  totalFee: number;
  paid: number;
  pending: number;
  dueDate: string;
  status: FeeStatus;
  lastPaymentDate?: string;
}

export type Department = "Teaching" | "Administration" | "Accounts" | "Security" | "Maintenance" | "Other";

export interface Employee {
  id: string;
  employeeId: string;
  name: string;
  photoUrl?: string;
  department: Department;
  designation: string;
  phone: string;
  email: string;
  joiningDate: string;
  salary: number;
  status: "Active" | "Inactive";
}

export interface SalaryRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  designation: string;
  basicSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
  paymentDate: string;
  status: "Paid" | "Pending" | "Processing";
  department?: string;
  paymentMonth?: string;
  paymentMethod?: string;
  transactionId?: string;
  remarks?: string;
  paidAt?: string;
}

export interface ExamSchedule {
  id: string;
  subject: string;
  classId: string;
  className: string;
  examName: string;
  date: string;
  time: string;
  room: string;
  assignedTeacher?: string;
}

export interface ActivityItem {
  id: string;
  type: "student" | "teacher" | "fee" | "homework" | "notice" | "attendance";
  message: string;
  timestamp: string;
}

export interface Parent {
  id: string;
  name: string;
  relation: "Father" | "Mother" | "Guardian";
  phone: string;
  email: string;
  studentIds: string[];
  occupation?: string;
}

import { fees as seedFeeRecords } from "@/data/fees";
import { classes } from "@/data/classes";
import { apiClient, mockDelay } from "@/services/api/client";
import { studentsService } from "@/services/students";
import type { FeeRecord, FeeStatus, Student } from "@/types";

type ApiResponse<T> = { success: boolean; message?: string; data: T };

export type FeeType = "MONTHLY" | "QUARTERLY" | "ANNUAL" | "EXAM" | "TRANSPORT" | "HOSTEL" | "OTHER";
export type PaymentMode = "Cash" | "UPI" | "Bank Transfer" | "Cheque";

export interface FeeStructure {
  id: string;
  classId: string;
  className: string;
  section: string;
  feeName: string;
  feeType: FeeType;
  amount: number;
  dueDate: string;
  description?: string;
  status: "Active";
}

export interface PendingFee {
  id: string;
  feeRecordId: string;
  feeName: string;
  section?: string;
  total: number;
  paid: number;
  pending: number;
  dueDate?: string;
  status: FeeStatus;
}

export interface FeePaymentReceipt {
  id: string;
  receiptNo: string;
  studentId: string;
  studentName: string;
  rollNo?: number;
  className: string;
  section?: string;
  feeName: string;
  totalFee: number;
  paid: number;
  amountPaid: number;
  pending: number;
  paymentMode: PaymentMode;
  paymentDate: string;
  referenceNo?: string;
}

export interface FeePaymentInput {
  student: Student;
  fee: PendingFee;
  amount: number;
  paymentMode: PaymentMode;
  referenceNo?: string;
}

const hasLiveApi = Boolean(import.meta.env.VITE_API_BASE_URL);

// Seed initial fee structures
const initialStructures: FeeStructure[] = [
  {
    id: "FST0001",
    classId: "CLS015",
    className: "8",
    section: "A",
    feeName: "Tuition Fee",
    feeType: "MONTHLY",
    amount: 1500,
    dueDate: "2026-09-30",
    description: "September tuition fee",
    status: "Active",
  },
  {
    id: "FST0002",
    classId: "CLS015",
    className: "8",
    section: "A",
    feeName: "Exam Fee",
    feeType: "EXAM",
    amount: 500,
    dueDate: "2026-10-15",
    description: "Mid-Term examination and assessment fee",
    status: "Active",
  },
  {
    id: "FST0003",
    classId: "CLS015",
    className: "8",
    section: "A",
    feeName: "Transport Fee",
    feeType: "MONTHLY",
    amount: 1000,
    dueDate: "2026-09-30",
    description: "School bus commute service",
    status: "Active",
  },
  {
    id: "FST0004",
    classId: "CLS019",
    className: "10",
    section: "A",
    feeName: "Tuition Fee",
    feeType: "MONTHLY",
    amount: 2500,
    dueDate: "2026-09-30",
    description: "Senior secondary tuition fee",
    status: "Active",
  },
  {
    id: "FST0005",
    classId: "CLS019",
    className: "10",
    section: "A",
    feeName: "Computer & AI Lab",
    feeType: "QUARTERLY",
    amount: 1800,
    dueDate: "2026-10-31",
    description: "Quarterly lab and software licensing fee",
    status: "Active",
  },
  {
    id: "FST0006",
    classId: "CLS011",
    className: "6",
    section: "A",
    feeName: "Tuition Fee",
    feeType: "MONTHLY",
    amount: 1200,
    dueDate: "2026-09-30",
    description: "Class 6 monthly tuition",
    status: "Active",
  },
];

let structureStore: FeeStructure[] = [...initialStructures];
let recordStore: FeeRecord[] = seedFeeRecords.map((record) => ({ ...record }));
let receiptHistoryStore: FeePaymentReceipt[] = [
  {
    id: "REC-202609-01",
    receiptNo: "REC-202609-01",
    studentId: "STU0001",
    studentName: "Aarav Sharma",
    rollNo: 1,
    className: "8",
    section: "A",
    feeName: "Tuition Fee",
    totalFee: 1500,
    paid: 1000,
    amountPaid: 1000,
    pending: 500,
    paymentMode: "UPI",
    paymentDate: "2026-09-18",
    referenceNo: "UPI/987654321234",
  },
  {
    id: "REC-202609-02",
    receiptNo: "REC-202609-02",
    studentId: "STU0002",
    studentName: "Diya Patel",
    rollNo: 2,
    className: "8",
    section: "A",
    feeName: "Exam Fee",
    totalFee: 500,
    paid: 500,
    amountPaid: 500,
    pending: 0,
    paymentMode: "Cash",
    paymentDate: "2026-09-19",
  },
];

// In-memory student pending fee breakdown
const studentFeesStore: Record<string, PendingFee[]> = {};

function toFeeRecord(record: FeeRecord): FeeRecord {
  return { ...record, status: record.status as FeeStatus };
}

function currentDate() {
  return new Date().toISOString().slice(0, 10);
}

function computeStatus(total: number, paid: number, dueDate?: string): FeeStatus {
  if (paid >= total) return "Paid";
  if (paid > 0) return "Partial";
  if (dueDate && new Date(`${dueDate}T00:00:00`) < new Date()) return "Overdue";
  return "Pending";
}

function getDefaultPendingFeesForStudent(student: Student): PendingFee[] {
  // Check if fee structures exist for student's class
  const classStructures = structureStore.filter(
    (s) => s.classId === student.classId || (s.className === student.className && s.section === student.section)
  );

  if (classStructures.length > 0) {
    return classStructures.map((struct, idx) => {
      // Create realistic pending fee for demo
      const total = struct.amount;
      const paid = idx === 0 ? Math.min(total, Math.round(total * 0.6)) : 0;
      const pending = Math.max(0, total - paid);
      return {
        id: `PF-${student.id}-${struct.id}`,
        feeRecordId: struct.id,
        feeName: struct.feeName,
        section: struct.section || student.section,
        total,
        paid,
        pending,
        dueDate: struct.dueDate,
        status: computeStatus(total, paid, struct.dueDate),
      };
    });
  }

  // Fallback default fees
  return [
    {
      id: `PF-${student.id}-1`,
      feeRecordId: `FEE-${student.id}-1`,
      feeName: "Tuition Fee",
      section: student.section,
      total: 1500,
      paid: 1000,
      pending: 500,
      dueDate: "2026-09-30",
      status: "Partial",
    },
    {
      id: `PF-${student.id}-2`,
      feeRecordId: `FEE-${student.id}-2`,
      feeName: "Exam Fee",
      section: student.section,
      total: 500,
      paid: 0,
      pending: 500,
      dueDate: "2026-10-15",
      status: "Pending",
    },
    {
      id: `PF-${student.id}-3`,
      feeRecordId: `FEE-${student.id}-3`,
      feeName: "Transport",
      section: student.section,
      total: 1000,
      paid: 500,
      pending: 500,
      dueDate: "2026-09-30",
      status: "Partial",
    },
  ];
}

export const feeManagementService = {
  async listStructures(): Promise<FeeStructure[]> {
    return mockDelay([...structureStore]);
  },

  async createStructure(data: Omit<FeeStructure, "id" | "status">): Promise<FeeStructure> {
    const created: FeeStructure = {
      ...data,
      id: `FST${String(structureStore.length + 1).padStart(4, "0")}`,
      status: "Active",
    };
    structureStore = [created, ...structureStore];
    return mockDelay(created);
  },

  async deleteStructure(id: string): Promise<boolean> {
    structureStore = structureStore.filter((s) => s.id !== id);
    return mockDelay(true);
  },

  async listRecords(): Promise<FeeRecord[]> {
    if (hasLiveApi) {
      const response = await apiClient.get<ApiResponse<FeeRecord[]>>("/v1/fees");
      return response.data.data.map(toFeeRecord);
    }
    return mockDelay(recordStore.map(toFeeRecord));
  },

  async listReceipts(): Promise<FeePaymentReceipt[]> {
    return mockDelay([...receiptHistoryStore]);
  },

  async findStudent(rollNo: string, classIdentifier: string): Promise<Student | undefined> {
    const cleanRoll = rollNo.trim();
    const cleanClass = classIdentifier.trim().toLowerCase();

    if (hasLiveApi) {
      const response = await apiClient.get<ApiResponse<Student[]>>("/v1/students", {
        params: { query: cleanRoll, classId: classIdentifier },
      });
      return response.data.data.find((student) => String(student.rollNo) === cleanRoll);
    }

    const students = await studentsService.list();
    return students.find((student) => {
      const matchesRoll = String(student.rollNo) === cleanRoll;
      if (!matchesRoll) return false;

      // Match class by ID, name, or composite Name-Section
      const matchesId = student.classId.toLowerCase() === cleanClass;
      const matchesName = student.className.toLowerCase() === cleanClass;
      const matchesComposite = `${student.className}-${student.section}`.toLowerCase() === cleanClass;
      const matchesDisplay = `class ${student.className}`.toLowerCase() === cleanClass;

      return matchesId || matchesName || matchesComposite || matchesDisplay;
    });
  },

  async getPendingFees(student: Student): Promise<PendingFee[]> {
    if (hasLiveApi) {
      try {
        const response = await apiClient.get<ApiResponse<FeeRecord | null>>(`/v1/fees/student/${student.id}`);
        const record = response.data.data;
        if (record) {
          return [
            {
              id: record.id,
              feeRecordId: record.id,
              feeName: "School Fee",
              section: student.section,
              total: record.totalFee,
              paid: record.paid,
              pending: record.pending,
              dueDate: record.dueDate,
              status: record.status,
            },
          ];
        }
      } catch {
        // fallback to in-memory store on error
      }
    }

    if (!studentFeesStore[student.id]) {
      studentFeesStore[student.id] = getDefaultPendingFeesForStudent(student);
    }

    return mockDelay([...studentFeesStore[student.id]]);
  },

  async recordPayment(input: FeePaymentInput): Promise<FeePaymentReceipt> {
    if (hasLiveApi) {
      const response = await apiClient.post<ApiResponse<FeeRecord>>("/v1/fees/payment", {
        studentId: input.student.id,
        amount: input.amount,
        paymentDate: currentDate(),
        paymentMethod: input.paymentMode,
        referenceNo: input.referenceNo,
      });
      const receipt = response.data.data;
      const receiptObj: FeePaymentReceipt = {
        id: receipt.id,
        receiptNo: receipt.id.startsWith("REC-") ? receipt.id : `REC-${receipt.id}`,
        studentId: input.student.id,
        studentName: receipt.studentName,
        rollNo: input.student.rollNo,
        className: receipt.className,
        section: input.student.section,
        feeName: input.fee.feeName,
        totalFee: receipt.totalFee,
        paid: receipt.paid,
        amountPaid: input.amount,
        pending: receipt.pending,
        paymentMode: input.paymentMode,
        paymentDate: receipt.lastPaymentDate ?? currentDate(),
        referenceNo: input.referenceNo,
      };
      receiptHistoryStore = [receiptObj, ...receiptHistoryStore];
      return receiptObj;
    }

    // Update pending fees store for this student
    if (!studentFeesStore[input.student.id]) {
      studentFeesStore[input.student.id] = getDefaultPendingFeesForStudent(input.student);
    }

    const items = studentFeesStore[input.student.id];
    const targetItem = items.find((f) => f.id === input.fee.id);

    let updatedPending = 0;
    let updatedPaid = input.fee.paid + input.amount;
    let totalAmount = input.fee.total;

    if (targetItem) {
      updatedPaid = Math.min(targetItem.total, targetItem.paid + input.amount);
      updatedPending = Math.max(0, targetItem.total - updatedPaid);
      totalAmount = targetItem.total;
      targetItem.paid = updatedPaid;
      targetItem.pending = updatedPending;
      targetItem.status = computeStatus(targetItem.total, updatedPaid, targetItem.dueDate);
    }

    // Also synchronize aggregate fee record in recordStore
    const aggregateRecord = recordStore.find((r) => r.studentId === input.student.id);
    if (aggregateRecord) {
      const newPaid = Math.min(aggregateRecord.totalFee, aggregateRecord.paid + input.amount);
      const newPending = Math.max(0, aggregateRecord.totalFee - newPaid);
      aggregateRecord.paid = newPaid;
      aggregateRecord.pending = newPending;
      aggregateRecord.lastPaymentDate = currentDate();
      aggregateRecord.status = computeStatus(aggregateRecord.totalFee, newPaid, aggregateRecord.dueDate);
    }

    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const receiptNo = `REC-${randomSuffix}`;
    const paymentDate = currentDate();

    const receipt: FeePaymentReceipt = {
      id: receiptNo,
      receiptNo,
      studentId: input.student.id,
      studentName: input.student.name,
      rollNo: input.student.rollNo,
      className: input.student.className,
      section: input.student.section,
      feeName: input.fee.feeName,
      totalFee: totalAmount,
      paid: updatedPaid,
      amountPaid: input.amount,
      pending: updatedPending,
      paymentMode: input.paymentMode,
      paymentDate,
      referenceNo: input.referenceNo,
    };

    receiptHistoryStore = [receipt, ...receiptHistoryStore];
    return mockDelay(receipt, 400);
  },

  getClass(className: string, section: string) {
    return classes.find((schoolClass) => schoolClass.name === className && schoolClass.section === section);
  },
};

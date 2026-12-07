import { apiClient } from "@/services/api/client";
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

function toFeeRecord(record: FeeRecord): FeeRecord {
  return { ...record, status: record.status as FeeStatus };
}

function currentDate() {
  return new Date().toISOString().slice(0, 10);
}

export const feeManagementService = {
  async listStructures(): Promise<FeeStructure[]> {
    return [];
  },

  async createStructure(data: Omit<FeeStructure, "id" | "status">): Promise<FeeStructure> {
    return {
      ...data,
      id: `FST${Date.now().toString().slice(-4)}`,
      status: "Active",
    };
  },

  async deleteStructure(_id: string): Promise<boolean> {
    return true;
  },

  async listRecords(): Promise<FeeRecord[]> {
    if (hasLiveApi) {
      const response = await apiClient.get<ApiResponse<FeeRecord[]>>("/v1/fees");
      return Array.isArray(response.data?.data) ? response.data.data.map(toFeeRecord) : [];
    }
    return [];
  },

  async listReceipts(): Promise<FeePaymentReceipt[]> {
    return [];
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

      const matchesId = student.classId.toLowerCase() === cleanClass;
      const matchesName = student.className.toLowerCase() === cleanClass;
      const matchesComposite = `${student.className}-${student.section}`.toLowerCase() === cleanClass;
      const matchesDisplay = `class ${student.className}`.toLowerCase() === cleanClass;

      return matchesId || matchesName || matchesComposite || matchesDisplay;
    });
  },

  async getPendingFees(student: Student): Promise<PendingFee[]> {
    if (hasLiveApi) {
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
    }
    return [];
  },

  async recordPayment(input: FeePaymentInput): Promise<FeePaymentReceipt> {
    const response = await apiClient.post<ApiResponse<FeeRecord>>("/v1/fees/payment", {
      studentId: input.student.id,
      amount: input.amount,
      paymentDate: currentDate(),
      paymentMethod: input.paymentMode,
      referenceNo: input.referenceNo,
    });
    const receipt = response.data.data;
    return {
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
  },
};

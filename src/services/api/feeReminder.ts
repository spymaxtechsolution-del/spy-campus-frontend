import { apiClient, type ApiEnvelope } from "./client";

// ============================================================================
// 1. DATA TYPES
// ============================================================================

export interface FeeReminderFeeItem {
  feeId: string;
  feeName: string;
  feeType: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  dueDate: string;
}

export interface FeeReminderStudentItem {
  studentId: string;
  studentName: string;
  className: string;
  rollNo: string;
  recipientEmail: string | null;
  hasEligibleEmail: boolean;
  totalPending: number;
  fees: FeeReminderFeeItem[];
}

export interface FeeReminderBreakdown {
  tuitionPending: number;
  transportPending: number;
  hostelPending: number;
  otherPending: number;
}

export interface FeeReminderPreviewData {
  schoolId: string;
  selectedClass: string;
  studentsWithPendingFees: number;
  eligibleRecipients: number;
  totalOutstandingAmount: number;
  breakdown: FeeReminderBreakdown;
  students: FeeReminderStudentItem[];
}

export interface SendFeeReminderPayload {
  className: string;
}

export interface FeeReminderJobData {
  jobId: string;
  schoolId: string;
  selectedClass: string;
  status: "QUEUED" | "PROCESSING" | "COMPLETED" | "FAILED" | string;
  eligibleStudents: number;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  skippedCount: number;
  totalPendingAmount: number;
  createdAt: string;
  completedAt: string | null;
}

export interface FeeReminderHistoryItem {
  id: number | string;
  schoolId: string;
  studentId: string;
  studentName: string;
  className: string;
  feeAssignmentId?: string;
  recipientEmail: string | null;
  feeType: string;
  pendingAmount: number;
  dueDate: string;
  reminderType: string;
  status: "SENT" | "FAILED" | "SKIPPED" | "SUCCESS" | "QUEUED" | string;
  sentAt: string | null;
  retryCount: number;
  errorMessage: string | null;
  jobId: string;
  createdAt: string;
}

export interface PageableInfo {
  pageNumber: number;
  pageSize: number;
}

export interface PaginatedFeeReminderHistory {
  content: FeeReminderHistoryItem[];
  pageable?: PageableInfo;
  last: boolean;
  totalElements: number;
  totalPages: number;
  first: boolean;
  size: number;
  number: number;
  numberOfElements: number;
  empty: boolean;
}

export interface FeeReminderSummaryData {
  schoolId: string;
  totalRemindersSent: number;
  totalRemindersFailed: number;
  totalRemindersSkipped: number;
  studentsWithPendingFees: number;
  totalOutstandingAmount: number;
  lastAutomaticRun: string | null;
  lastManualRun: string | null;
}

// ============================================================================
// 2. RAW API CALLS
// ============================================================================

/**
 * API 1: Get Available Classes
 * GET /api/admin/fee-reminders/classes?schoolId={schoolId}
 */
export function getFeeReminderClassesApi(schoolId: string) {
  return apiClient.get<ApiEnvelope<string[]>>("/admin/fee-reminders/classes", {
    params: { schoolId },
  });
}

/**
 * API 2: Preview Fee Reminders
 * GET /api/admin/fee-reminders/preview?schoolId={schoolId}&className={className}
 */
export function getFeeReminderPreviewApi(schoolId: string, className: string) {
  return apiClient.get<ApiEnvelope<FeeReminderPreviewData>>("/admin/fee-reminders/preview", {
    params: {
      schoolId,
      className,
    },
  });
}

/**
 * API 3: Send Fee Reminders
 * POST /api/admin/fee-reminders/send?schoolId={schoolId}
 */
export function sendFeeRemindersApi(schoolId: string, payload: SendFeeReminderPayload) {
  return apiClient.post<ApiEnvelope<FeeReminderJobData>>("/admin/fee-reminders/send", payload, {
    params: { schoolId },
  });
}

/**
 * API 4: Get Reminder Job Status
 * GET /api/admin/fee-reminders/jobs/{jobId}?schoolId={schoolId}
 */
export function getFeeReminderJobStatusApi(schoolId: string, jobId: string) {
  return apiClient.get<ApiEnvelope<FeeReminderJobData>>(
    `/admin/fee-reminders/jobs/${encodeURIComponent(jobId)}`,
    {
      params: { schoolId },
    }
  );
}

/**
 * API 5: Get Reminder History
 * GET /api/admin/fee-reminders/history?schoolId={schoolId}&page={page}&size={size}
 */
export function getFeeReminderHistoryApi(schoolId: string, page = 0, size = 20) {
  return apiClient.get<ApiEnvelope<PaginatedFeeReminderHistory>>("/admin/fee-reminders/history", {
    params: {
      schoolId,
      page,
      size,
    },
  });
}

/**
 * API 6: Get Reminder Summary
 * GET /api/admin/fee-reminders/summary?schoolId={schoolId}
 */
export function getFeeReminderSummaryApi(schoolId: string) {
  return apiClient.get<ApiEnvelope<FeeReminderSummaryData>>("/admin/fee-reminders/summary", {
    params: { schoolId },
  });
}

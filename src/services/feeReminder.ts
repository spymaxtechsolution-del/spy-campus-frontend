import {
  getFeeReminderClassesApi,
  getFeeReminderPreviewApi,
  sendFeeRemindersApi,
  getFeeReminderJobStatusApi,
  getFeeReminderHistoryApi,
  getFeeReminderSummaryApi,
  type FeeReminderFeeItem,
  type FeeReminderStudentItem,
  type FeeReminderBreakdown,
  type FeeReminderPreviewData,
  type SendFeeReminderPayload,
  type FeeReminderJobData,
  type FeeReminderHistoryItem,
  type PageableInfo,
  type PaginatedFeeReminderHistory,
  type FeeReminderSummaryData,
} from "./api/feeReminder";
import { getAdminSchoolId } from "./api/client";
import { resolveAdminSchoolId } from "./teachers";

export type {
  FeeReminderFeeItem,
  FeeReminderStudentItem,
  FeeReminderBreakdown,
  FeeReminderPreviewData,
  SendFeeReminderPayload,
  FeeReminderJobData,
  FeeReminderHistoryItem,
  PageableInfo,
  PaginatedFeeReminderHistory,
  FeeReminderSummaryData,
};

export const feeReminderService = {
  /**
   * API 1: Fetch Available Classes
   * GET /api/admin/fee-reminders/classes?schoolId={schoolId}
   */
  async getClasses(schoolId?: string): Promise<string[]> {
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    const res = await getFeeReminderClassesApi(sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch available classes");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as string[]);
    return Array.isArray(data) ? data : [];
  },

  /**
   * API 2: Preview Fee Reminders for a Selected Class
   * GET /api/admin/fee-reminders/preview?schoolId={schoolId}&className={className}
   */
  async getPreview(className: string, schoolId?: string): Promise<FeeReminderPreviewData> {
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    const res = await getFeeReminderPreviewApi(sId, className);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || `Failed to fetch fee reminder preview for class ${className}`);
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as FeeReminderPreviewData);
    return data;
  },

  /**
   * API 3: Send Fee Reminders for a Selected Class
   * POST /api/admin/fee-reminders/send?schoolId={schoolId}
   */
  async sendReminders(
    className: string,
    schoolId?: string
  ): Promise<{ data: FeeReminderJobData; message: string }> {
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    const res = await sendFeeRemindersApi(sId, { className });
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || `Failed to queue fee reminders for class ${className}`);
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as FeeReminderJobData);
    const message = res.data?.message || "Fee reminder job queued successfully";
    return { data, message };
  },

  /**
   * API 4: Get Status of a Reminder Job
   * GET /api/admin/fee-reminders/jobs/{jobId}?schoolId={schoolId}
   */
  async getJobStatus(jobId: string, schoolId?: string): Promise<FeeReminderJobData> {
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    const res = await getFeeReminderJobStatusApi(sId, jobId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || `Failed to get status for job ${jobId}`);
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as FeeReminderJobData);
    return data;
  },

  /**
   * API 5: Get Paginated Reminder History
   * GET /api/admin/fee-reminders/history?schoolId={schoolId}&page={page}&size={size}
   */
  async getHistory(
    page = 0,
    size = 20,
    schoolId?: string
  ): Promise<PaginatedFeeReminderHistory> {
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    const res = await getFeeReminderHistoryApi(sId, page, size);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch fee reminder history");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as PaginatedFeeReminderHistory);
    return data;
  },

  /**
   * API 6: Get Overall Reminder Summary
   * GET /api/admin/fee-reminders/summary?schoolId={schoolId}
   */
  async getSummary(schoolId?: string): Promise<FeeReminderSummaryData> {
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    const res = await getFeeReminderSummaryApi(sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch fee reminder summary");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as FeeReminderSummaryData);
    return data;
  },
};

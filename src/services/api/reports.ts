import { apiClient, type ApiEnvelope } from "./client";

export interface ReportSummaryData {
  schoolId: string;
  totalStudents: number;
  totalTeachers: number;
  totalFeeCollected: number;
  totalPendingFees: number;
  attendancePercentage: number;
  totalSalaryPaid: number;
  totalSalaryPending: number;
  totalExaminations: number;
  availableReportCategories: string[];
}

export interface ReportPreviewPayload {
  reportType: string;
  reportName: string;
  fromDate?: string;
  toDate?: string;
  filters?: Record<string, any>;
}

export interface ReportPreviewData {
  reportType: string;
  reportName: string;
  schoolId: string;
  fromDate?: string;
  toDate?: string;
  totalRecords: number;
  summary?: Record<string, any>;
  headers: string[];
  records: Array<Record<string, any> | any[]>;
}

export interface ReportGeneratePayload {
  reportType: string;
  reportName: string;
  fromDate?: string;
  toDate?: string;
  filters?: Record<string, any>;
  format: "PDF" | "EXCEL";
}

export interface ReportGenerateResponseData {
  reportId: string;
  reportName: string;
  reportType: string;
  format: "PDF" | "EXCEL" | string;
  fileName: string;
  fileSizeBytes: number;
  downloadUrl: string;
  generatedAt: string;
  totalRecords: number;
  status: "COMPLETED" | "PENDING" | "FAILED" | string;
}

export interface ReportHistoryItem {
  reportId: string;
  reportName: string;
  reportCategory: string;
  fileFormat: "PDF" | "EXCEL" | string;
  fileName: string;
  fileSizeBytes: number;
  generatedBy: string;
  generatedAt: string;
  status: "COMPLETED" | "PENDING" | "FAILED" | string;
  totalRecords: number;
  downloadUrl: string;
}

export interface PaginatedReportHistory {
  content: ReportHistoryItem[];
  pageable?: {
    pageNumber: number;
    pageSize: number;
  };
  totalElements: number;
  totalPages: number;
  last?: boolean;
  first?: boolean;
  size?: number;
  number?: number;
  numberOfElements?: number;
  empty?: boolean;
}

/**
 * 1. GET /api/admin/reports/summary?schoolId={schoolId}
 */
export function getReportSummaryApi(schoolId: string) {
  return apiClient.get<ApiEnvelope<ReportSummaryData>>("/admin/reports/summary", {
    params: { schoolId },
  });
}

/**
 * 2. POST /api/admin/reports/preview?schoolId={schoolId}
 */
export function previewReportApi(schoolId: string, payload: ReportPreviewPayload) {
  return apiClient.post<ApiEnvelope<ReportPreviewData>>("/admin/reports/preview", payload, {
    params: { schoolId },
  });
}

/**
 * 3. POST /api/admin/reports/generate?schoolId={schoolId}
 */
export function generateReportApi(schoolId: string, payload: ReportGeneratePayload) {
  return apiClient.post<ApiEnvelope<ReportGenerateResponseData>>("/admin/reports/generate", payload, {
    params: { schoolId },
  });
}

/**
 * 4. GET /api/admin/reports/{reportId}/download?schoolId={schoolId}
 */
export function downloadReportApi(schoolId: string, reportId: string) {
  return apiClient.get<Blob>(`/admin/reports/${encodeURIComponent(reportId)}/download`, {
    params: { schoolId },
    responseType: "blob",
  });
}

/**
 * 5. GET /api/admin/reports/history?schoolId={schoolId}&page={page}&size={size}
 */
export function getReportHistoryApi(schoolId: string, page = 0, size = 10) {
  return apiClient.get<ApiEnvelope<PaginatedReportHistory>>("/admin/reports/history", {
    params: { schoolId, page, size },
  });
}

import {
  getReportSummaryApi,
  previewReportApi,
  generateReportApi,
  downloadReportApi,
  getReportHistoryApi,
  type ReportSummaryData,
  type ReportPreviewPayload,
  type ReportPreviewData,
  type ReportGeneratePayload,
  type ReportGenerateResponseData,
  type ReportHistoryItem,
  type PaginatedReportHistory,
} from "./api/reports";
import { getAdminSchoolId } from "./api/client";
import { resolveAdminSchoolId } from "./teachers";

export type {
  ReportSummaryData,
  ReportPreviewPayload,
  ReportPreviewData,
  ReportGeneratePayload,
  ReportGenerateResponseData,
  ReportHistoryItem,
  PaginatedReportHistory,
};

async function getEffectiveSchoolId(providedId?: string): Promise<string> {
  if (providedId && typeof providedId === "string" && providedId.trim()) {
    return providedId.trim();
  }
  const fromStorage = getAdminSchoolId();
  if (fromStorage && typeof fromStorage === "string" && fromStorage.trim()) {
    return fromStorage.trim();
  }
  const resolved = await resolveAdminSchoolId();
  return resolved || "";
}

export const reportService = {
  /**
   * 1. GET Report Summary KPIs & Available Categories
   * GET /api/admin/reports/summary?schoolId={schoolId}
   */
  async getReportSummary(schoolId?: string): Promise<ReportSummaryData> {
    const sId = await getEffectiveSchoolId(schoolId);
    const res = await getReportSummaryApi(sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch report summary");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as ReportSummaryData);
    return data;
  },

  /**
   * 2. POST Preview Report
   * POST /api/admin/reports/preview?schoolId={schoolId}
   */
  async previewReport(
    arg1: string | ReportPreviewPayload,
    arg2?: string | ReportPreviewPayload
  ): Promise<ReportPreviewData> {
    let schoolId: string | undefined;
    let payload: ReportPreviewPayload;

    if (typeof arg1 === "string") {
      schoolId = arg1;
      payload = arg2 as ReportPreviewPayload;
    } else {
      payload = arg1;
      schoolId = arg2 as string | undefined;
    }

    const sId = await getEffectiveSchoolId(schoolId);
    const res = await previewReportApi(sId, payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to generate report preview");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as ReportPreviewData);
    return data;
  },

  /**
   * 3. POST Generate PDF / Excel Report
   * POST /api/admin/reports/generate?schoolId={schoolId}
   */
  async generateReport(
    arg1: string | ReportGeneratePayload,
    arg2?: string | ReportGeneratePayload
  ): Promise<ReportGenerateResponseData> {
    let schoolId: string | undefined;
    let payload: ReportGeneratePayload;

    if (typeof arg1 === "string") {
      schoolId = arg1;
      payload = arg2 as ReportGeneratePayload;
    } else {
      payload = arg1;
      schoolId = arg2 as string | undefined;
    }

    const sId = await getEffectiveSchoolId(schoolId);
    const res = await generateReportApi(sId, payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to generate report");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as ReportGenerateResponseData);
    return data;
  },

  /**
   * 4. GET Download PDF / Excel Binary File
   * GET /api/admin/reports/{reportId}/download?schoolId={schoolId}
   */
  async downloadReport(
    schoolIdOrReportId: string,
    reportIdOrFallbackName?: string,
    optionalFallbackName?: string
  ): Promise<{ fileName: string; size: number }> {
    let schoolId: string | undefined;
    let reportId: string;
    let fallbackFileName: string | undefined;

    // Support both downloadReport(schoolId, reportId, fallbackName)
    // and downloadReport(reportId, fallbackName)
    if (optionalFallbackName !== undefined) {
      schoolId = schoolIdOrReportId;
      reportId = reportIdOrFallbackName as string;
      fallbackFileName = optionalFallbackName;
    } else if (
      schoolIdOrReportId.startsWith("REP") ||
      schoolIdOrReportId.length > 5
    ) {
      // Looks like reportId as first argument
      reportId = schoolIdOrReportId;
      fallbackFileName = reportIdOrFallbackName;
      schoolId = undefined;
    } else {
      schoolId = schoolIdOrReportId;
      reportId = reportIdOrFallbackName as string;
    }

    const sId = await getEffectiveSchoolId(schoolId);
    const res = await downloadReportApi(sId, reportId);

    // If server returned an error encoded as JSON blob
    if (res.data instanceof Blob && res.data.type.includes("application/json")) {
      try {
        const text = await res.data.text();
        const json = JSON.parse(text);
        throw new Error(json.message || "Report download failed");
      } catch (err: any) {
        if (err.message && !err.message.includes("Unexpected token")) {
          throw err;
        }
      }
    }

    // Determine filename from Content-Disposition header
    let fileName = fallbackFileName || `report-${reportId}.pdf`;
    const disposition =
      res.headers?.["content-disposition"] ||
      res.headers?.["Content-Disposition"];

    if (disposition) {
      // Try UTF-8 filename first (filename*=UTF-8''...)
      const utf8Match = disposition.match(/filename\*=UTF-8''([^;\n]+)/i);
      if (utf8Match && utf8Match[1]) {
        try {
          fileName = decodeURIComponent(utf8Match[1].trim());
        } catch {
          fileName = utf8Match[1].trim();
        }
      } else {
        const standardMatch = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
        if (standardMatch && standardMatch[1]) {
          fileName = standardMatch[1].replace(/['"]/g, "").trim();
        }
      }
    }

    const blob = new Blob([res.data], {
      type: String(res.headers?.["content-type"] || "application/octet-stream"),
    });

    const objectUrl = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.style.display = "none";
    anchor.href = objectUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();

    setTimeout(() => {
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(objectUrl);
    }, 200);

    return { fileName, size: blob.size };
  },

  /**
   * 5. GET Report History
   * GET /api/admin/reports/history?schoolId={schoolId}&page={page}&size={size}
   */
  async getReportHistory(
    arg1?: string | number,
    arg2?: number,
    arg3?: string | number
  ): Promise<PaginatedReportHistory> {
    let schoolId: string | undefined;
    let page = 0;
    let size = 10;

    if (typeof arg1 === "string" && isNaN(Number(arg1))) {
      schoolId = arg1;
      page = arg2 !== undefined ? arg2 : 0;
      size = arg3 !== undefined ? Number(arg3) : 10;
    } else {
      page = typeof arg1 === "number" ? arg1 : Number(arg1) || 0;
      size = arg2 !== undefined ? arg2 : 10;
      schoolId = typeof arg3 === "string" ? arg3 : undefined;
    }

    const sId = await getEffectiveSchoolId(schoolId);
    const res = await getReportHistoryApi(sId, page, size);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch report history");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as PaginatedReportHistory);

    return {
      content: Array.isArray(data?.content) ? data.content : [],
      pageable: data?.pageable,
      totalElements: typeof data?.totalElements === "number" ? data.totalElements : 0,
      totalPages: typeof data?.totalPages === "number" ? data.totalPages : 1,
      last: Boolean(data?.last),
      first: Boolean(data?.first),
      size: typeof data?.size === "number" ? data.size : size,
      number: typeof data?.number === "number" ? data.number : page,
      numberOfElements: data?.numberOfElements,
      empty: Boolean(data?.empty),
    };
  },
};

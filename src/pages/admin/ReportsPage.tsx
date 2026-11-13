import * as React from "react";
import {
  RotateCw,
  CheckCircle2,
  Download,
} from "lucide-react";
import { PageHeader } from "@/components/shared/Shared";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/AuthContext";
import { getAdminSchoolId } from "@/services/api/client";
import { resolveAdminSchoolId } from "@/services/teachers";
import {
  reportService,
  type ReportSummaryData,
  type ReportPreviewPayload,
  type ReportPreviewData,
  type ReportGeneratePayload,
  type ReportGenerateResponseData,
  type PaginatedReportHistory,
} from "@/services/reportService";
import { ReportSummaryCards } from "@/components/reports/ReportSummaryCards";
import { ReportGenerator } from "@/components/reports/ReportGenerator";
import { ReportPreview } from "@/components/reports/ReportPreview";
import { ReportHistory } from "@/components/reports/ReportHistory";
import { formatDate } from "@/lib/utils";

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ReportsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  // Resolved schoolId
  const [resolvedSchoolId, setResolvedSchoolId] = React.useState<string>(
    user?.schoolId || getAdminSchoolId() || "SCH000001"
  );

  // Section A: Summary State
  const [summary, setSummary] = React.useState<ReportSummaryData | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = React.useState<boolean>(true);
  const [summaryError, setSummaryError] = React.useState<string | null>(null);

  // Section B: Generator Selected Category
  const [selectedCategory, setSelectedCategory] = React.useState<string>("FEES");

  // Section C: Preview State
  const [previewData, setPreviewData] = React.useState<ReportPreviewData | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = React.useState<boolean>(false);
  const previewRef = React.useRef<HTMLDivElement>(null);

  // Section D: Generation State & Post-Generation Modal
  const [isGenerateLoading, setIsGenerateLoading] = React.useState<boolean>(false);
  const [generatedResult, setGeneratedResult] = React.useState<ReportGenerateResponseData | null>(null);
  const [showSuccessModal, setShowSuccessModal] = React.useState<boolean>(false);

  // Section F: History State
  const [historyData, setHistoryData] = React.useState<PaginatedReportHistory | null>(null);
  const [isHistoryLoading, setIsHistoryLoading] = React.useState<boolean>(true);
  const [historyError, setHistoryError] = React.useState<string | null>(null);
  const [historyPage, setHistoryPage] = React.useState<number>(0);
  const [downloadingId, setDownloadingId] = React.useState<string | null>(null);

  // Resolve authentic schoolId on mount
  React.useEffect(() => {
    let isMounted = true;
    resolveAdminSchoolId()
      .then((sId) => {
        if (isMounted && sId) {
          setResolvedSchoolId(sId);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // 1. Fetch Summary Data (Section A)
  const fetchSummary = React.useCallback(async (schoolId: string) => {
    setIsSummaryLoading(true);
    setSummaryError(null);
    try {
      const data = await reportService.getReportSummary(schoolId);
      setSummary(data);
      if (
        Array.isArray(data.availableReportCategories) &&
        data.availableReportCategories.length > 0
      ) {
        setSelectedCategory((curr) =>
          data.availableReportCategories.includes(curr)
            ? curr
            : data.availableReportCategories[0]
        );
      }
    } catch (err: any) {
      console.error("Failed to load report summary:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Unable to fetch report summary metrics from server.";
      setSummaryError(msg);
    } finally {
      setIsSummaryLoading(false);
    }
  }, []);

  // 2. Fetch History Data (Section F)
  const fetchHistory = React.useCallback(
    async (page: number, schoolId: string) => {
      setIsHistoryLoading(true);
      setHistoryError(null);
      try {
        const data = await reportService.getReportHistory(schoolId, page, 10);
        setHistoryData(data);
        setHistoryPage(page);
      } catch (err: any) {
        console.error("Failed to load report history:", err);
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Unable to retrieve report history log.";
        setHistoryError(msg);
      } finally {
        setIsHistoryLoading(false);
      }
    },
    []
  );

  // Load initial data on schoolId resolution
  React.useEffect(() => {
    if (resolvedSchoolId) {
      fetchSummary(resolvedSchoolId);
      fetchHistory(0, resolvedSchoolId);
    }
  }, [resolvedSchoolId, fetchSummary, fetchHistory]);

  // Handle Refresh All
  const handleRefreshAll = () => {
    fetchSummary(resolvedSchoolId);
    fetchHistory(historyPage, resolvedSchoolId);
    toast({
      title: "Data Refreshed",
      description: "Report metrics and historical logs have been updated.",
      variant: "info",
    });
  };

  // Handle Category Selection from KPI Section or Generator
  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
  };

  // Handle Preview Action (Section C)
  const handlePreview = async (payload: ReportPreviewPayload) => {
    setIsPreviewLoading(true);
    try {
      const res = await reportService.previewReport(resolvedSchoolId, payload);
      setPreviewData(res);
      toast({
        title: "Preview Ready",
        description: `Loaded ${res.totalRecords ?? res.records?.length ?? 0} records for preview.`,
        variant: "success",
      });

      // Scroll smoothly down to preview section
      setTimeout(() => {
        previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err: any) {
      console.error("Preview generation failed:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to generate report preview.";
      toast({
        title: "Preview Failed",
        description: msg,
        variant: "error",
      });
    } finally {
      setIsPreviewLoading(false);
    }
  };

  // Handle Generate Action (Section D)
  const handleGenerate = async (payload: ReportGeneratePayload) => {
    setIsGenerateLoading(true);
    try {
      const res = await reportService.generateReport(resolvedSchoolId, payload);
      setGeneratedResult(res);
      setShowSuccessModal(true);

      toast({
        title: "Report Generated Successfully",
        description: `${res.reportName} (${res.format}) is ready for download.`,
        variant: "success",
      });

      // Refresh Report History to show newly generated report
      fetchHistory(0, resolvedSchoolId);
    } catch (err: any) {
      console.error("Report generation failed:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to compile report document.";
      toast({
        title: "Generation Failed",
        description: msg,
        variant: "error",
      });
    } finally {
      setIsGenerateLoading(false);
    }
  };

  // Handle Direct Download (Section E)
  const handleDownload = async (item: {
    reportId: string;
    fileName?: string;
    reportName?: string;
  }) => {
    setDownloadingId(item.reportId);
    try {
      await reportService.downloadReport(
        resolvedSchoolId,
        item.reportId,
        item.fileName
      );
      toast({
        title: "Download Started",
        description: `Downloading ${item.fileName || item.reportName || "report"}…`,
        variant: "success",
      });
    } catch (err: any) {
      console.error("Download failed:", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to download report binary.";
      toast({
        title: "Download Failed",
        description: msg,
        variant: "error",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Section Header */}
      <PageHeader
        title="Report Management"
        description="Compile, audit, preview, and generate high-fidelity institutional reports across students, teachers, fees, payroll, and academic examinations."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefreshAll}
            disabled={isSummaryLoading || isHistoryLoading}
            className="gap-2 text-xs border-navy-200 text-slate-700 hover:text-navy-900"
          >
            <RotateCw
              className={`h-3.5 w-3.5 ${
                isSummaryLoading || isHistoryLoading ? "animate-spin text-royal-600" : ""
              }`}
            />
            <span>Refresh All</span>
          </Button>
        }
      />

      {/* Section A: Report Dashboard (KPIs & Available Categories) */}
      <ReportSummaryCards
        summary={summary}
        loading={isSummaryLoading}
        error={summaryError}
        onRetry={() => fetchSummary(resolvedSchoolId)}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
      />

      {/* Section B: Report Generator Form */}
      <ReportGenerator
        categories={
          summary?.availableReportCategories || [
            "STUDENTS",
            "TEACHERS",
            "FEES",
            "ATTENDANCE",
            "SALARY",
            "MARKS_RESULTS",
          ]
        }
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        onPreview={handlePreview}
        onGenerate={handleGenerate}
        isPreviewLoading={isPreviewLoading}
        isGenerateLoading={isGenerateLoading}
        schoolId={resolvedSchoolId}
      />

      {/* Section C: Report Preview (Conditional) */}
      <div ref={previewRef}>
        <ReportPreview
          data={previewData}
          loading={isPreviewLoading}
          onClose={() => setPreviewData(null)}
          onGenerate={(format) => {
            if (previewData) {
              handleGenerate({
                reportType: previewData.reportType,
                reportName: previewData.reportName,
                fromDate: previewData.fromDate,
                toDate: previewData.toDate,
                format,
              });
            }
          }}
          isGenerateLoading={isGenerateLoading}
        />
      </div>

      {/* Section F: Report History Table */}
      <ReportHistory
        historyData={historyData}
        loading={isHistoryLoading}
        error={historyError}
        onRefresh={() => fetchHistory(historyPage, resolvedSchoolId)}
        onPageChange={(page) => fetchHistory(page, resolvedSchoolId)}
        onDownload={handleDownload}
        downloadingId={downloadingId}
      />

      {/* Section D: Generation Success Modal */}
      <Dialog open={showSuccessModal} onOpenChange={setShowSuccessModal}>
        <DialogContent className="max-w-md p-6">
          <DialogHeader className="pb-3 border-b border-navy-100">
            <div className="flex items-center gap-2.5 text-success-600 mb-1">
              <CheckCircle2 className="h-5 w-5" />
              <DialogTitle className="text-base font-bold text-navy-900">
                Report Generated Successfully
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-500">
              The institutional report has been compiled and is ready for download.
            </DialogDescription>
          </DialogHeader>

          {generatedResult && (
            <div className="space-y-3.5 my-2 text-xs">
              <div className="rounded-xl border border-navy-100 bg-navy-50/60 p-4 space-y-2.5">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                    Report Title
                  </span>
                  <p className="font-bold text-navy-900 text-sm mt-0.5">
                    {generatedResult.reportName}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-navy-100">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Format
                    </span>
                    <Badge
                      variant={generatedResult.format === "PDF" ? "error" : "success"}
                      className="text-[9px] font-bold font-mono mt-0.5"
                    >
                      {generatedResult.format}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Total Records
                    </span>
                    <span className="font-mono font-semibold text-navy-800">
                      {generatedResult.totalRecords ?? "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      File Size
                    </span>
                    <span className="font-mono text-slate-700">
                      {formatBytes(generatedResult.fileSizeBytes)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Generated At
                    </span>
                    <span className="text-slate-700">
                      {generatedResult.generatedAt
                        ? formatDate(generatedResult.generatedAt)
                        : "Just now"}
                    </span>
                  </div>
                </div>

                <div className="pt-1 border-t border-navy-100">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                    Compiled File
                  </span>
                  <p className="font-mono text-[11px] text-royal-700 truncate mt-0.5" title={generatedResult.fileName}>
                    {generatedResult.fileName}
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="pt-2 gap-2 sm:justify-between border-t border-navy-100">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSuccessModal(false)}
              className="text-xs"
            >
              Close
            </Button>
            {generatedResult && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  handleDownload({
                    reportId: generatedResult.reportId,
                    fileName: generatedResult.fileName,
                    reportName: generatedResult.reportName,
                  });
                }}
                disabled={downloadingId === generatedResult.reportId}
                className="gap-1.5 text-xs font-semibold"
              >
                {downloadingId === generatedResult.reportId ? (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>Download {generatedResult.format}</span>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

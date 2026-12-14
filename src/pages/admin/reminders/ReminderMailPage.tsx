import * as React from "react";
import {
  Mail,
  Send,
  Eye,
  RotateCw,
  AlertCircle,
  CheckCircle2,
  Clock,
  Users,
  Wallet,
  Calendar,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Info,
  ShieldAlert,
  Search,
  Filter,
  RefreshCw,
  Building,
  Bus,
  Home,
  Layers,
} from "lucide-react";
import { PageHeader, EmptyState, ErrorState } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  feeReminderService,
  type FeeReminderPreviewData,
  type FeeReminderJobData,
  type FeeReminderHistoryItem,
  type FeeReminderSummaryData,
  type PaginatedFeeReminderHistory,
} from "@/services/feeReminder";
import { resolveAdminSchoolId } from "@/services/teachers";
import { getAdminSchoolId } from "@/services/api/client";

export default function ReminderMailPage() {
  const { toast } = useToast();

  // Dynamic School ID
  const [schoolId, setSchoolId] = React.useState<string>(getAdminSchoolId() || "");

  // ==========================================================================
  // 1. SUMMARY DASHBOARD STATE (API 6)
  // ==========================================================================
  const [summary, setSummary] = React.useState<FeeReminderSummaryData | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = React.useState<boolean>(true);
  const [summaryError, setSummaryError] = React.useState<string | null>(null);

  // ==========================================================================
  // 2. AVAILABLE CLASSES STATE (API 1)
  // ==========================================================================
  const [classes, setClasses] = React.useState<string[]>([]);
  const [isClassesLoading, setIsClassesLoading] = React.useState<boolean>(true);
  const [classesError, setClassesError] = React.useState<string | null>(null);
  const [selectedClass, setSelectedClass] = React.useState<string>("");

  // ==========================================================================
  // 3. PREVIEW STATE (API 2)
  // ==========================================================================
  const [preview, setPreview] = React.useState<FeeReminderPreviewData | null>(null);
  const [previewClass, setPreviewClass] = React.useState<string>("");
  const [isPreviewLoading, setIsPreviewLoading] = React.useState<boolean>(false);
  const [previewError, setPreviewError] = React.useState<string | null>(null);
  const [expandedStudentIds, setExpandedStudentIds] = React.useState<Set<string>>(new Set());

  // ==========================================================================
  // 4. SEND REMINDERS & CONFIRMATION STATE (API 3)
  // ==========================================================================
  const [isConfirmOpen, setIsConfirmOpen] = React.useState<boolean>(false);
  const [isSending, setIsSending] = React.useState<boolean>(false);

  // ==========================================================================
  // 5. JOB TRACKING STATE (API 4)
  // ==========================================================================
  const [activeJob, setActiveJob] = React.useState<FeeReminderJobData | null>(null);
  const [isJobLoading, setIsJobLoading] = React.useState<boolean>(false);
  const [jobLookupId, setJobLookupId] = React.useState<string>("");

  // ==========================================================================
  // 6. HISTORY STATE (API 5)
  // ==========================================================================
  const [historyPageData, setHistoryPageData] = React.useState<PaginatedFeeReminderHistory | null>(null);
  const [historyPage, setHistoryPage] = React.useState<number>(0);
  const [historyPageSize] = React.useState<number>(10);
  const [isHistoryLoading, setIsHistoryLoading] = React.useState<boolean>(true);
  const [historyError, setHistoryError] = React.useState<string | null>(null);
  const [historyQuery, setHistoryQuery] = React.useState<string>("");
  const [historyStatusFilter, setHistoryStatusFilter] = React.useState<string>("ALL");
  const [selectedErrorItem, setSelectedErrorItem] = React.useState<FeeReminderHistoryItem | null>(null);

  // ==========================================================================
  // DATA LOADERS
  // ==========================================================================

  // Resolve dynamic school ID on mount
  React.useEffect(() => {
    let active = true;
    resolveAdminSchoolId().then((id) => {
      if (active && id) {
        setSchoolId(id);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Fetch summary
  const loadSummary = React.useCallback(async (sId?: string) => {
    try {
      setIsSummaryLoading(true);
      setSummaryError(null);
      const data = await feeReminderService.getSummary(sId);
      setSummary(data);
    } catch (err: any) {
      console.error("Failed to load fee reminder summary", err);
      setSummaryError(err?.response?.data?.message || err?.message || "Failed to load summary");
    } finally {
      setIsSummaryLoading(false);
    }
  }, []);

  // Fetch classes
  const loadClasses = React.useCallback(async (sId?: string) => {
    try {
      setIsClassesLoading(true);
      setClassesError(null);
      const data = await feeReminderService.getClasses(sId);
      setClasses(data);
    } catch (err: any) {
      console.error("Failed to load available classes", err);
      setClassesError(err?.response?.data?.message || err?.message || "Failed to load classes");
    } finally {
      setIsClassesLoading(false);
    }
  }, []);

  // Fetch history
  const loadHistory = React.useCallback(async (page = 0, size = 10, sId?: string) => {
    try {
      setIsHistoryLoading(true);
      setHistoryError(null);
      const data = await feeReminderService.getHistory(page, size, sId);
      setHistoryPageData(data);
    } catch (err: any) {
      console.error("Failed to load reminder history", err);
      setHistoryError(err?.response?.data?.message || err?.message || "Failed to load history");
    } finally {
      setIsHistoryLoading(false);
    }
  }, []);

  // Initial load
  React.useEffect(() => {
    loadSummary(schoolId);
    loadClasses(schoolId);
    loadHistory(historyPage, historyPageSize, schoolId);
  }, [loadSummary, loadClasses, loadHistory, schoolId, historyPage, historyPageSize]);

  // Overall manual refresh action
  const handleRefreshAll = () => {
    loadSummary(schoolId);
    loadClasses(schoolId);
    loadHistory(historyPage, historyPageSize, schoolId);
    if (activeJob?.jobId) {
      checkJobStatus(activeJob.jobId, schoolId);
    }
    toast({
      title: "Data Refreshed",
      description: "Fee reminder summary, classes, and history have been refreshed.",
      variant: "info",
    });
  };

  // ==========================================================================
  // PREVIEW HANDLER (API 2)
  // ==========================================================================
  const handleFetchPreview = async (classToPreview?: string) => {
    const targetClass = classToPreview || selectedClass;
    if (!targetClass) {
      toast({
        title: "Class Required",
        description: "Please select an available class before requesting a preview.",
        variant: "warning",
      });
      return;
    }

    try {
      setIsPreviewLoading(true);
      setPreviewError(null);
      const data = await feeReminderService.getPreview(targetClass, schoolId);
      setPreview(data);
      setPreviewClass(targetClass);
      // Reset expanded student rows
      setExpandedStudentIds(new Set());
    } catch (err: any) {
      console.error("Failed to load reminder preview", err);
      const msg = err?.response?.data?.message || err?.message || "Failed to generate reminder preview";
      setPreviewError(msg);
      toast({
        title: "Preview Failed",
        description: msg,
        variant: "error",
      });
    } finally {
      setIsPreviewLoading(false);
    }
  };

  // Class Selection Change Handler
  const handleSelectClass = (cls: string) => {
    setSelectedClass(cls);
    // Mark previous preview as stale if selecting a different class
    if (preview && cls !== previewClass) {
      setPreview(null);
      setPreviewClass("");
    }
  };

  // Expand / Collapse student fee details in preview
  const toggleStudentExpand = (studentId: string) => {
    setExpandedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }
      return next;
    });
  };

  // ==========================================================================
  // SEND REMINDERS HANDLER (API 3)
  // ==========================================================================
  const handleConfirmSend = async () => {
    if (!selectedClass || !preview || previewClass !== selectedClass) {
      toast({
        title: "Valid Preview Required",
        description: "Please preview reminders for the selected class before sending.",
        variant: "warning",
      });
      return;
    }

    try {
      setIsSending(true);
      setIsConfirmOpen(false);

      const res = await feeReminderService.sendReminders(selectedClass, schoolId);

      toast({
        title: "Reminder Job Queued",
        description: `${res.message} (Job ID: ${res.data.jobId})`,
        variant: "success",
      });

      // Track the job
      setActiveJob(res.data);
      setJobLookupId(res.data.jobId);

      // Refresh summary & history to reflect the latest queued state
      loadSummary(schoolId);
      loadHistory(0, historyPageSize, schoolId);
      setHistoryPage(0);
    } catch (err: any) {
      console.error("Failed to queue fee reminders", err);
      const msg = err?.response?.data?.message || err?.message || "Failed to queue fee reminders";
      toast({
        title: "Send Request Failed",
        description: msg,
        variant: "error",
      });
    } finally {
      setIsSending(false);
    }
  };

  // ==========================================================================
  // JOB STATUS POLLING & LOOKUP (API 4)
  // ==========================================================================
  const checkJobStatus = async (jobId: string, sId?: string) => {
    if (!jobId.trim()) return;
    try {
      setIsJobLoading(true);
      const data = await feeReminderService.getJobStatus(jobId.trim(), sId || schoolId);
      setActiveJob(data);

      // If job completed, refresh summary and history
      if (data.status === "COMPLETED" || data.status === "FAILED") {
        loadSummary(schoolId);
        loadHistory(historyPage, historyPageSize, schoolId);
      }
    } catch (err: any) {
      console.error("Failed to fetch job status", err);
      toast({
        title: "Job Status Lookup Failed",
        description: err?.response?.data?.message || err?.message || "Could not retrieve job status",
        variant: "error",
      });
    } finally {
      setIsJobLoading(false);
    }
  };

  // Auto-polling for active job while in QUEUED or PROCESSING state
  const activeJobId = activeJob?.jobId;
  const activeJobStatus = activeJob?.status;

  React.useEffect(() => {
    if (!activeJobId || !activeJobStatus) return;
    const isTerminal = activeJobStatus === "COMPLETED" || activeJobStatus === "FAILED";
    if (isTerminal) return;

    const interval = setInterval(() => {
      feeReminderService
        .getJobStatus(activeJobId, schoolId)
        .then((updated) => {
          setActiveJob(updated);
          if (updated.status === "COMPLETED" || updated.status === "FAILED") {
            loadSummary(schoolId);
            loadHistory(historyPage, historyPageSize, schoolId);
          }
        })
        .catch((err) => {
          console.warn("Polling job status encountered an issue:", err);
        });
    }, 3500);

    return () => clearInterval(interval);
  }, [activeJobId, activeJobStatus, schoolId, historyPage, historyPageSize, loadSummary, loadHistory]);

  // ==========================================================================
  // FILTERED HISTORY RECORDS (API 5)
  // ==========================================================================
  const historyContent = historyPageData?.content;
  const filteredHistory = React.useMemo(() => {
    if (!historyContent) return [];
    const q = historyQuery.trim().toLowerCase();
    const status = historyStatusFilter.toUpperCase();

    return historyContent.filter((item) => {
      const matchesStatus =
        status === "ALL" ||
        (item.status && item.status.toUpperCase() === status) ||
        (status === "SUCCESS" && (item.status === "SENT" || item.status === "SUCCESS"));

      const matchesQuery =
        !q ||
        (item.studentName && item.studentName.toLowerCase().includes(q)) ||
        (item.studentId && item.studentId.toLowerCase().includes(q)) ||
        (item.recipientEmail && item.recipientEmail.toLowerCase().includes(q)) ||
        (item.jobId && item.jobId.toLowerCase().includes(q)) ||
        (item.className && item.className.toLowerCase().includes(q)) ||
        (item.feeType && item.feeType.toLowerCase().includes(q));

      return matchesStatus && matchesQuery;
    });
  }, [historyContent, historyQuery, historyStatusFilter]);

  // Check if current preview matches selected class
  const isPreviewValidForSelectedClass =
    Boolean(preview) && previewClass === selectedClass && Boolean(selectedClass);

  return (
    <div className="space-y-6">
      {/* ===================================================================== */}
      {/* PAGE HEADER */}
      {/* ===================================================================== */}
      <PageHeader
        title="Fee Reminder Mail"
        description="Preview pending fees, send class-wise reminders, and track email delivery."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefreshAll}
            disabled={isSummaryLoading || isClassesLoading || isHistoryLoading}
            className="gap-2"
          >
            <RefreshCw
              className={`h-4 w-4 ${
                isSummaryLoading || isClassesLoading || isHistoryLoading ? "animate-spin" : ""
              }`}
            />
            <span>Refresh All</span>
          </Button>
        }
      />

      {/* ===================================================================== */}
      {/* SECTION A: OVERALL REMINDER SUMMARY CARDS (API 6) */}
      {/* ===================================================================== */}
      <section aria-labelledby="summary-heading">
        <h3 id="summary-heading" className="sr-only">
          Fee Reminder Summary
        </h3>
        {summaryError ? (
          <div className="mb-4">
            <ErrorState message={`Failed to load summary statistics: ${summaryError}`} />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
            <Card className="p-4 bg-white shadow-card transition-shadow hover:shadow-card-hover border-navy-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Sent Reminders</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-success-50 text-success-600">
                  <Send className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-navy-900">
                {isSummaryLoading ? "…" : summary?.totalRemindersSent ?? 0}
              </p>
              <p className="mt-0.5 text-[11px] text-success-600 font-medium">Successfully delivered</p>
            </Card>

            <Card className="p-4 bg-white shadow-card transition-shadow hover:shadow-card-hover border-navy-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Failed Reminders</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-error-50 text-error-600">
                  <AlertCircle className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-navy-900">
                {isSummaryLoading ? "…" : summary?.totalRemindersFailed ?? 0}
              </p>
              <p className="mt-0.5 text-[11px] text-error-600 font-medium">Mail server / error</p>
            </Card>

            <Card className="p-4 bg-white shadow-card transition-shadow hover:shadow-card-hover border-navy-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Skipped Reminders</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-warning-50 text-warning-600">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-navy-900">
                {isSummaryLoading ? "…" : summary?.totalRemindersSkipped ?? 0}
              </p>
              <p className="mt-0.5 text-[11px] text-warning-600 font-medium">Ineligible or skipped</p>
            </Card>

            <Card className="p-4 bg-white shadow-card transition-shadow hover:shadow-card-hover border-navy-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Pending Students</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-navy-900">
                {isSummaryLoading ? "…" : summary?.studentsWithPendingFees ?? 0}
              </p>
              <p className="mt-0.5 text-[11px] text-sky-600 font-medium">With unpaid dues</p>
            </Card>

            <Card className="p-4 bg-white shadow-card transition-shadow hover:shadow-card-hover border-navy-100 col-span-2 sm:col-span-1 xl:col-span-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Total Outstanding</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
                  <Wallet className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 font-display text-xl font-bold text-navy-900">
                {isSummaryLoading ? "…" : formatCurrency(summary?.totalOutstandingAmount ?? 0)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500 font-medium">Accumulated dues</p>
            </Card>

            <Card className="p-4 bg-white shadow-card transition-shadow hover:shadow-card-hover border-navy-100 col-span-2 sm:col-span-1 xl:col-span-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Last Runs</span>
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-50 text-gold-600">
                  <Calendar className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2 space-y-1 text-[11px]">
                <div className="flex justify-between text-slate-600">
                  <span>Manual:</span>
                  <span className="font-semibold text-navy-900">
                    {summary?.lastManualRun ? formatDate(summary.lastManualRun) : "Never"}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Auto:</span>
                  <span className="font-semibold text-navy-900">
                    {summary?.lastAutomaticRun ? formatDate(summary.lastAutomaticRun) : "Never"}
                  </span>
                </div>
              </div>
            </Card>
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* SECTION B: CLASS SELECTOR & ACTIONS (API 1 & API 3) */}
      {/* ===================================================================== */}
      <Card className="border-navy-100 shadow-card">
        <CardHeader className="pb-3 border-b border-navy-100">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold text-navy-900 flex items-center gap-2">
                <Mail className="h-5 w-5 text-royal-600" />
                <span>Send Class-Wise Fee Reminders</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Select an available academic class, preview outstanding fee items and eligible recipients, then queue email reminders.
              </CardDescription>
            </div>
            {selectedClass && (
              <Badge variant="default" className="self-start sm:self-auto text-xs px-2.5 py-1">
                Selected Class: <strong className="ml-1 font-mono text-gold-300">{selectedClass}</strong>
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-6 lg:col-span-5 space-y-1.5">
              <Label htmlFor="class-select" className="text-xs font-semibold text-navy-900">
                Select Class <span className="text-error-500">*</span>
              </Label>
              {isClassesLoading ? (
                <div className="h-10 flex items-center px-3 border border-navy-100 rounded-lg text-xs text-slate-400">
                  <RotateCw className="h-3.5 w-3.5 animate-spin mr-2" />
                  Loading available classes…
                </div>
              ) : classesError ? (
                <div className="flex items-center gap-2 text-xs text-error-600 bg-error-50 p-2.5 rounded-lg border border-error-200">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{classesError}</span>
                  <Button variant="ghost" size="sm" onClick={() => loadClasses(schoolId)} className="h-6 px-2 text-xs ml-auto">
                    Retry
                  </Button>
                </div>
              ) : classes.length === 0 ? (
                <div className="h-10 flex items-center px-3 border border-dashed border-navy-200 rounded-lg text-xs text-slate-500">
                  No classes available with pending fees.
                </div>
              ) : (
                <Select value={selectedClass} onValueChange={handleSelectClass}>
                  <SelectTrigger id="class-select" className="h-10 font-semibold text-xs">
                    <SelectValue placeholder="Choose a class (e.g. 6-B)" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((c) => (
                      <SelectItem key={c} value={c} className="font-medium text-xs">
                        Class {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="md:col-span-6 lg:col-span-7 flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => handleFetchPreview()}
                disabled={!selectedClass || isPreviewLoading}
                className="gap-2 h-10 text-xs font-semibold"
              >
                {isPreviewLoading ? (
                  <>
                    <RotateCw className="h-4 w-4 animate-spin text-royal-600" />
                    <span>Generating Preview…</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-4 w-4 text-royal-600" />
                    <span>Preview Reminders</span>
                  </>
                )}
              </Button>

              <Button
                variant="primary"
                onClick={() => setIsConfirmOpen(true)}
                disabled={!isPreviewValidForSelectedClass || isSending || isPreviewLoading}
                className="gap-2 h-10 text-xs font-semibold bg-navy-900 hover:bg-navy-800 text-gold-300"
              >
                {isSending ? (
                  <>
                    <RotateCw className="h-4 w-4 animate-spin text-gold-300" />
                    <span>Queueing Reminders…</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Send Fee Reminders</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {!selectedClass && (
            <p className="text-xs text-slate-400 italic">
              * Select a class to inspect pending fee amounts, recipient email addresses, and fee breakdowns before dispatching.
            </p>
          )}

          {selectedClass && !preview && !isPreviewLoading && (
            <div className="flex items-center gap-2 p-3 bg-navy-50/70 border border-navy-100 rounded-lg text-xs text-slate-600">
              <Info className="h-4 w-4 text-royal-600 shrink-0" />
              <span>
                Class <strong>{selectedClass}</strong> selected. Click <strong>Preview Reminders</strong> above to inspect recipient list and pending fee schedules.
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ===================================================================== */}
      {/* SECTION C: PREVIEW COMPONENT (API 2) */}
      {/* ===================================================================== */}
      {isPreviewLoading && (
        <Card className="border-navy-100 p-8 text-center space-y-2">
          <RotateCw className="mx-auto h-8 w-8 animate-spin text-royal-600" />
          <p className="text-sm font-semibold text-navy-900">Fetching Fee Reminder Preview for Class {selectedClass}…</p>
          <p className="text-xs text-slate-500">Checking student balances, fee schedules, and registered guardian emails.</p>
        </Card>
      )}

      {previewError && !isPreviewLoading && (
        <Card className="border-error-200 bg-error-50 p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-6 w-6 text-error-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-error-900">Failed to Generate Preview</h4>
              <p className="text-xs text-error-700">{previewError}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleFetchPreview()}
                className="mt-2 text-xs bg-white"
              >
                Retry Preview
              </Button>
            </div>
          </div>
        </Card>
      )}

      {preview && isPreviewValidForSelectedClass && !isPreviewLoading && (
        <Card className="border-navy-100 shadow-card animate-in-fade">
          <CardHeader className="pb-3 border-b border-navy-100">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="text-base font-bold text-navy-900 flex items-center gap-2">
                  <span>Class {preview.selectedClass} Fee Reminder Preview</span>
                  <Badge variant="success" className="text-[11px] font-semibold">
                    {preview.studentsWithPendingFees} Students with Pending Fees
                  </Badge>
                </CardTitle>
                <CardDescription className="text-xs">
                  Review student fee details and verify registered email eligibility before queuing the reminder job.
                </CardDescription>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Total Outstanding
                </span>
                <span className="font-mono text-lg font-bold text-error-700">
                  {formatCurrency(preview.totalOutstandingAmount)}
                </span>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-4 space-y-5">
            {/* Breakdown Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-navy-100 bg-navy-50/60 p-3">
                <div className="flex items-center gap-2 text-slate-600 text-xs mb-1">
                  <Building className="h-3.5 w-3.5 text-royal-600" />
                  <span>Tuition Pending</span>
                </div>
                <p className="font-mono text-base font-bold text-navy-900">
                  {formatCurrency(preview.breakdown?.tuitionPending ?? 0)}
                </p>
              </div>

              <div className="rounded-lg border border-navy-100 bg-navy-50/60 p-3">
                <div className="flex items-center gap-2 text-slate-600 text-xs mb-1">
                  <Bus className="h-3.5 w-3.5 text-royal-600" />
                  <span>Transport Pending</span>
                </div>
                <p className="font-mono text-base font-bold text-navy-900">
                  {formatCurrency(preview.breakdown?.transportPending ?? 0)}
                </p>
              </div>

              <div className="rounded-lg border border-navy-100 bg-navy-50/60 p-3">
                <div className="flex items-center gap-2 text-slate-600 text-xs mb-1">
                  <Home className="h-3.5 w-3.5 text-royal-600" />
                  <span>Hostel Pending</span>
                </div>
                <p className="font-mono text-base font-bold text-navy-900">
                  {formatCurrency(preview.breakdown?.hostelPending ?? 0)}
                </p>
              </div>

              <div className="rounded-lg border border-navy-100 bg-navy-50/60 p-3">
                <div className="flex items-center gap-2 text-slate-600 text-xs mb-1">
                  <Layers className="h-3.5 w-3.5 text-royal-600" />
                  <span>Other Pending</span>
                </div>
                <p className="font-mono text-base font-bold text-navy-900">
                  {formatCurrency(preview.breakdown?.otherPending ?? 0)}
                </p>
              </div>
            </div>

            {/* Email Eligibility Warning if any student has no valid email */}
            {preview.studentsWithPendingFees > preview.eligibleRecipients && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg border border-warning-200 bg-warning-50/70 text-xs text-warning-900">
                <ShieldAlert className="h-4 w-4 text-warning-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Missing or Ineligible Email Notice</p>
                  <p className="mt-0.5 text-warning-800">
                    {preview.studentsWithPendingFees - preview.eligibleRecipients} student(s) in this class do not have an eligible email address.
                    Fee reminder emails will only be sent to the {preview.eligibleRecipients} eligible recipient(s).
                  </p>
                </div>
              </div>
            )}

            {/* Students Table */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider">
                Students with Pending Fees ({preview.students.length})
              </h4>

              {preview.students.length === 0 ? (
                <EmptyState
                  title="No Pending Dues"
                  description="All students in this class have cleared their dues."
                />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-navy-200">
                  <Table>
                    <TableHeader className="bg-navy-50/80">
                      <TableRow>
                        <TableHead className="w-8"></TableHead>
                        <TableHead className="text-xs font-bold text-navy-900">Student</TableHead>
                        <TableHead className="text-xs font-bold text-navy-900">Class & Roll</TableHead>
                        <TableHead className="text-xs font-bold text-navy-900">Recipient Email</TableHead>
                        <TableHead className="text-xs font-bold text-navy-900 text-center">Email Eligible</TableHead>
                        <TableHead className="text-xs font-bold text-navy-900 text-right">Total Pending</TableHead>
                        <TableHead className="text-xs font-bold text-navy-900 text-right">Fee Heads</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.students.map((st) => {
                        const isExpanded = expandedStudentIds.has(st.studentId);
                        return (
                          <React.Fragment key={st.studentId}>
                            <TableRow className="hover:bg-navy-50/40">
                              <TableCell className="w-8 pl-3 pr-0">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => toggleStudentExpand(st.studentId)}
                                  className="h-6 w-6 text-slate-400 hover:text-navy-900"
                                >
                                  {isExpanded ? (
                                    <ChevronUp className="h-3.5 w-3.5" />
                                  ) : (
                                    <ChevronDown className="h-3.5 w-3.5" />
                                  )}
                                </Button>
                              </TableCell>
                              <TableCell className="font-medium text-navy-900">
                                <div>
                                  <p className="font-semibold text-xs text-navy-900 capitalize">{st.studentName}</p>
                                  <p className="font-mono text-[11px] text-slate-400">{st.studentId}</p>
                                </div>
                              </TableCell>
                              <TableCell className="text-xs">
                                <div>
                                  <p className="font-medium text-navy-800">Class {st.className}</p>
                                  <p className="text-[11px] text-slate-400">Roll No. {st.rollNo || "—"}</p>
                                </div>
                              </TableCell>
                              <TableCell className="text-xs">
                                <span className="font-mono text-slate-700">
                                  {st.recipientEmail || <span className="text-slate-400 italic">No email on file</span>}
                                </span>
                              </TableCell>
                              <TableCell className="text-center">
                                {st.hasEligibleEmail ? (
                                  <Badge variant="success" className="text-[10px] font-semibold gap-1">
                                    <CheckCircle2 className="h-3 w-3" />
                                    Eligible
                                  </Badge>
                                ) : (
                                  <Badge variant="error" className="text-[10px] font-semibold gap-1">
                                    <AlertCircle className="h-3 w-3" />
                                    Ineligible
                                  </Badge>
                                )}
                              </TableCell>
                              <TableCell className="text-right font-mono text-xs font-bold text-error-700">
                                {formatCurrency(st.totalPending)}
                              </TableCell>
                              <TableCell className="text-right text-xs">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => toggleStudentExpand(st.studentId)}
                                  className="h-7 text-xs font-semibold text-royal-600 gap-1"
                                >
                                  <span>{st.fees?.length || 0} Fee(s)</span>
                                  {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                </Button>
                              </TableCell>
                            </TableRow>

                            {/* Nested Expandable Fee Breakdown Row */}
                            {isExpanded && (
                              <TableRow className="bg-navy-50/30">
                                <TableCell colSpan={7} className="p-3 pl-10">
                                  <div className="rounded-lg border border-navy-200 bg-white p-3 space-y-2">
                                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                      Pending Fee Breakdown for {st.studentName} ({st.studentId})
                                    </p>
                                    <Table>
                                      <TableHeader className="bg-slate-50">
                                        <TableRow>
                                          <TableHead className="text-[10px] font-bold">Fee Name</TableHead>
                                          <TableHead className="text-[10px] font-bold">Type</TableHead>
                                          <TableHead className="text-[10px] font-bold text-right">Total Amount</TableHead>
                                          <TableHead className="text-[10px] font-bold text-right">Paid Amount</TableHead>
                                          <TableHead className="text-[10px] font-bold text-right">Pending Amount</TableHead>
                                          <TableHead className="text-[10px] font-bold text-right">Due Date</TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {st.fees?.map((f) => (
                                          <TableRow key={f.feeId}>
                                            <TableCell className="text-xs font-semibold text-navy-900">
                                              {f.feeName}
                                            </TableCell>
                                            <TableCell className="text-xs">
                                              <Badge variant="default" className="text-[10px]">
                                                {f.feeType}
                                              </Badge>
                                            </TableCell>
                                            <TableCell className="text-xs text-right font-mono">
                                              {formatCurrency(f.totalAmount)}
                                            </TableCell>
                                            <TableCell className="text-xs text-right font-mono text-emerald-700">
                                              {formatCurrency(f.paidAmount)}
                                            </TableCell>
                                            <TableCell className="text-xs text-right font-mono font-bold text-error-700">
                                              {formatCurrency(f.pendingAmount)}
                                            </TableCell>
                                            <TableCell className="text-xs text-right text-slate-500">
                                              {formatDate(f.dueDate)}
                                            </TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </div>
                                </TableCell>
                              </TableRow>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ===================================================================== */}
      {/* SECTION D: JOB STATUS TRACKING (API 4) */}
      {/* ===================================================================== */}
      <Card className="border-navy-100 shadow-card">
        <CardHeader className="pb-3 border-b border-navy-100">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold text-navy-900 flex items-center gap-2">
                <Clock className="h-5 w-5 text-royal-600" />
                <span>Reminder Job Tracking</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Track status of background reminder dispatch jobs, monitor sent, failed and skipped email counters.
              </CardDescription>
            </div>
            {/* Quick Job Lookup Input */}
            <div className="flex items-center gap-2">
              <Input
                placeholder="Job ID (e.g. FRJ000010)"
                value={jobLookupId}
                onChange={(e) => setJobLookupId(e.target.value)}
                className="h-8 text-xs font-mono w-44"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => checkJobStatus(jobLookupId)}
                disabled={!jobLookupId.trim() || isJobLoading}
                className="h-8 text-xs"
              >
                {isJobLoading ? <RotateCw className="h-3 w-3 animate-spin" /> : "Lookup"}
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {!activeJob ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No active or recently queued reminder job. Send reminders above or enter a Job ID to track delivery status.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-navy-100 bg-navy-50/50">
                <div className="flex items-center gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Job Identifier</span>
                    <span className="font-mono text-sm font-bold text-navy-900">{activeJob.jobId}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Target Class</span>
                    <span className="text-xs font-semibold text-navy-800">Class {activeJob.selectedClass}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Job Status</span>
                    <Badge
                      variant={
                        activeJob.status === "COMPLETED"
                          ? "success"
                          : activeJob.status === "FAILED"
                          ? "error"
                          : "warning"
                      }
                      className="font-bold text-xs"
                    >
                      {activeJob.status === "QUEUED" && <RotateCw className="h-3 w-3 animate-spin mr-1" />}
                      {activeJob.status}
                    </Badge>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => checkJobStatus(activeJob.jobId)}
                    disabled={isJobLoading}
                    className="h-7 text-xs"
                  >
                    <RotateCw className={`h-3 w-3 mr-1 ${isJobLoading ? "animate-spin" : ""}`} />
                    Refresh Status
                  </Button>
                </div>
              </div>

              {/* Job Counters Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 text-xs">
                <div className="p-3 rounded-lg border border-navy-100 bg-white">
                  <span className="text-slate-500 block text-[11px]">Eligible Students</span>
                  <span className="font-bold text-sm text-navy-900">{activeJob.eligibleStudents}</span>
                </div>

                <div className="p-3 rounded-lg border border-navy-100 bg-white">
                  <span className="text-slate-500 block text-[11px]">Total Recipients</span>
                  <span className="font-bold text-sm text-navy-900">{activeJob.totalRecipients}</span>
                </div>

                <div className="p-3 rounded-lg border border-success-200 bg-success-50/50">
                  <span className="text-success-700 block text-[11px] font-medium">Delivered / Sent</span>
                  <span className="font-bold text-sm text-success-800">{activeJob.sentCount}</span>
                </div>

                <div className="p-3 rounded-lg border border-error-200 bg-error-50/50">
                  <span className="text-error-700 block text-[11px] font-medium">Failed</span>
                  <span className="font-bold text-sm text-error-800">{activeJob.failedCount}</span>
                </div>

                <div className="p-3 rounded-lg border border-warning-200 bg-warning-50/50">
                  <span className="text-warning-700 block text-[11px] font-medium">Skipped</span>
                  <span className="font-bold text-sm text-warning-800">{activeJob.skippedCount}</span>
                </div>

                <div className="p-3 rounded-lg border border-navy-100 bg-white">
                  <span className="text-slate-500 block text-[11px]">Pending Amount</span>
                  <span className="font-mono font-bold text-sm text-navy-900">
                    {formatCurrency(activeJob.totalPendingAmount)}
                  </span>
                </div>
              </div>

              {/* Job Timestamps */}
              <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 border-t border-navy-100 pt-2">
                <span>Queued At: <strong>{formatDate(activeJob.createdAt)}</strong></span>
                <span>
                  Completed At:{" "}
                  <strong>{activeJob.completedAt ? formatDate(activeJob.completedAt) : "In Progress…"}</strong>
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ===================================================================== */}
      {/* SECTION E: REMINDER HISTORY (API 5) */}
      {/* ===================================================================== */}
      <Card className="border-navy-100 shadow-card">
        <CardHeader className="pb-3 border-b border-navy-100">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold text-navy-900 flex items-center gap-2">
                <Layers className="h-5 w-5 text-royal-600" />
                <span>Reminder Dispatch History</span>
              </CardTitle>
              <CardDescription className="text-xs">
                Comprehensive log of individual fee reminder dispatch attempts, delivery outcomes, and server responses.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadHistory(historyPage, historyPageSize, schoolId)}
              disabled={isHistoryLoading}
              className="gap-1.5 self-start sm:self-auto text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isHistoryLoading ? "animate-spin" : ""}`} />
              <span>Refresh History</span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          {/* Controls: Search and Status Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search student, email, job ID…"
                value={historyQuery}
                onChange={(e) => setHistoryQuery(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Filter className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <Select value={historyStatusFilter} onValueChange={setHistoryStatusFilter}>
                <SelectTrigger className="h-9 w-full sm:w-36 text-xs font-semibold">
                  <SelectValue placeholder="Status Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="SUCCESS">Sent / Success</SelectItem>
                  <SelectItem value="FAILED">Failed</SelectItem>
                  <SelectItem value="SKIPPED">Skipped</SelectItem>
                  <SelectItem value="QUEUED">Queued</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Table */}
          {isHistoryLoading ? (
            <div className="py-12 text-center text-xs text-slate-500 space-y-2">
              <RotateCw className="mx-auto h-6 w-6 animate-spin text-royal-600" />
              <p>Loading reminder history records…</p>
            </div>
          ) : historyError ? (
            <ErrorState message={`Failed to load history: ${historyError}`} />
          ) : filteredHistory.length === 0 ? (
            <EmptyState
              title="No Reminder History"
              description="No fee reminder email dispatch logs match your search criteria."
            />
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border border-navy-200">
                <Table>
                  <TableHeader className="bg-navy-50/80">
                    <TableRow>
                      <TableHead className="text-xs font-bold text-navy-900">Student</TableHead>
                      <TableHead className="text-xs font-bold text-navy-900">Class</TableHead>
                      <TableHead className="text-xs font-bold text-navy-900">Recipient Email</TableHead>
                      <TableHead className="text-xs font-bold text-navy-900">Fee Head</TableHead>
                      <TableHead className="text-xs font-bold text-navy-900 text-right">Pending Amount</TableHead>
                      <TableHead className="text-xs font-bold text-navy-900">Due Date</TableHead>
                      <TableHead className="text-xs font-bold text-navy-900 text-center">Status</TableHead>
                      <TableHead className="text-xs font-bold text-navy-900">Job ID</TableHead>
                      <TableHead className="text-xs font-bold text-navy-900">Sent At</TableHead>
                      <TableHead className="text-xs font-bold text-navy-900 text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredHistory.map((item) => (
                      <TableRow key={item.id} className="hover:bg-navy-50/40">
                        <TableCell className="font-medium text-navy-900">
                          <div>
                            <p className="font-semibold text-xs text-navy-900 capitalize">{item.studentName}</p>
                            <p className="font-mono text-[11px] text-slate-400">{item.studentId}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs font-medium">Class {item.className}</TableCell>
                        <TableCell className="text-xs font-mono text-slate-700">
                          {item.recipientEmail || <span className="text-slate-400 italic">None</span>}
                        </TableCell>
                        <TableCell className="text-xs">
                          <div>
                            <span className="font-semibold text-navy-800">{item.feeType}</span>
                            {item.feeAssignmentId && (
                              <p className="font-mono text-[10px] text-slate-400">{item.feeAssignmentId}</p>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-right font-mono font-bold text-error-700">
                          {formatCurrency(item.pendingAmount)}
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">{formatDate(item.dueDate)}</TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant={
                              item.status === "SUCCESS" || item.status === "SENT"
                                ? "success"
                                : item.status === "FAILED"
                                ? "error"
                                : item.status === "SKIPPED"
                                ? "warning"
                                : "default"
                            }
                            className="text-[10px] font-bold"
                          >
                            {item.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs font-mono font-semibold text-royal-700">
                          {item.jobId}
                        </TableCell>
                        <TableCell className="text-xs text-slate-500">
                          {item.sentAt ? formatDate(item.sentAt) : <span className="text-slate-400">—</span>}
                        </TableCell>
                        <TableCell className="text-right">
                          {item.errorMessage ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedErrorItem(item)}
                              className="h-7 text-error-600 hover:text-error-700 font-semibold text-xs gap-1"
                            >
                              <AlertCircle className="h-3 w-3" />
                              <span>Error</span>
                            </Button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination Controls */}
              {historyPageData && historyPageData.totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-navy-100 pt-3">
                  <p className="text-xs text-slate-500">
                    Showing page <span className="font-bold text-navy-900">{historyPage + 1}</span> of{" "}
                    <span className="font-bold text-navy-900">{historyPageData.totalPages}</span> (
                    {historyPageData.totalElements} records)
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setHistoryPage((p) => Math.max(0, p - 1))}
                      disabled={historyPage === 0 || isHistoryLoading}
                      className="text-xs"
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setHistoryPage((p) => Math.min(historyPageData.totalPages - 1, p + 1))
                      }
                      disabled={historyPageData.last || historyPage >= historyPageData.totalPages - 1 || isHistoryLoading}
                      className="text-xs"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* ===================================================================== */}
      {/* CONFIRMATION DIALOG (BEFORE SENDING) */}
      {/* ===================================================================== */}
      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader className="border-b border-navy-100 pb-3">
            <div className="flex items-center gap-2 text-royal-600">
              <Mail className="h-5 w-5" />
              <DialogTitle className="text-base font-bold text-navy-900">
                Confirm Sending Fee Reminders
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-500">
              Please review the batch details before queueing the email dispatch job.
            </DialogDescription>
          </DialogHeader>

          {preview && (
            <div className="space-y-3 py-2 text-xs">
              <div className="rounded-lg border border-navy-100 bg-navy-50/70 p-3 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Target Class:</span>
                  <span className="font-bold text-navy-900">Class {preview.selectedClass}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Students with Pending Fees:</span>
                  <span className="font-semibold text-navy-900">{preview.studentsWithPendingFees}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Eligible Email Recipients:</span>
                  <span className="font-bold text-success-700">{preview.eligibleRecipients}</span>
                </div>
                {preview.studentsWithPendingFees > preview.eligibleRecipients && (
                  <div className="flex justify-between text-warning-700">
                    <span>Missing / Ineligible Email:</span>
                    <span className="font-bold">
                      {preview.studentsWithPendingFees - preview.eligibleRecipients}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-navy-200/70 pt-2">
                  <span className="font-semibold text-slate-700">Total Outstanding Amount:</span>
                  <span className="font-mono font-bold text-error-700">
                    {formatCurrency(preview.totalOutstandingAmount)}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-lg border border-sky-200 bg-sky-50 text-[11px] text-sky-900">
                <p className="font-semibold">Notice on Email Queueing:</p>
                <p className="mt-0.5 text-sky-800">
                  This request will submit a background job. The system will process each student reminder asynchronously and record delivery results in the history ledger.
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="border-t border-navy-100 pt-3 gap-2 sm:justify-between">
            <Button
              variant="outline"
              onClick={() => setIsConfirmOpen(false)}
              disabled={isSending}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmSend}
              disabled={isSending}
              className="gap-2 text-xs font-semibold bg-navy-900 text-gold-300 hover:bg-navy-800"
            >
              {isSending ? (
                <>
                  <RotateCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Queueing Job…</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Confirm &amp; Queue Reminders</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===================================================================== */}
      {/* ERROR DETAILS MODAL */}
      {/* ===================================================================== */}
      <Dialog open={Boolean(selectedErrorItem)} onOpenChange={(v) => !v && setSelectedErrorItem(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader className="border-b border-navy-100 pb-3">
            <div className="flex items-center gap-2 text-error-600">
              <AlertCircle className="h-5 w-5" />
              <DialogTitle className="text-base font-bold text-navy-900">
                Reminder Dispatch Failure Details
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-500">
              System diagnostics for the failed email delivery attempt.
            </DialogDescription>
          </DialogHeader>

          {selectedErrorItem && (
            <div className="space-y-3 py-2 text-xs">
              <div className="grid grid-cols-1 gap-2 rounded-lg border border-navy-100 bg-slate-50/80 p-3 sm:grid-cols-2">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Student</span>
                  <span className="font-bold text-navy-900 capitalize">{selectedErrorItem.studentName}</span>
                  <span className="font-mono text-[10px] text-slate-500 block">({selectedErrorItem.studentId})</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Class</span>
                  <span className="font-medium text-navy-900">Class {selectedErrorItem.className}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Recipient Email</span>
                  <span className="font-mono text-navy-900">{selectedErrorItem.recipientEmail || "None"}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Job Identifier</span>
                  <span className="font-mono text-royal-700 font-semibold">{selectedErrorItem.jobId}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Fee Head</span>
                  <span className="font-medium text-navy-900">{selectedErrorItem.feeType}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Pending Amount</span>
                  <span className="font-mono font-bold text-error-700">
                    {formatCurrency(selectedErrorItem.pendingAmount)}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-error-200 bg-error-50 p-3 space-y-1">
                <span className="text-[10px] uppercase font-bold text-error-800 tracking-wider block">
                  Server Error Message
                </span>
                <p className="font-mono text-xs text-error-900 break-words font-medium">
                  {selectedErrorItem.errorMessage || "Unknown dispatch failure occurred."}
                </p>
              </div>

              <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                <span>Attempted At: <strong>{formatDate(selectedErrorItem.createdAt)}</strong></span>
                <span>Retry Count: <strong>{selectedErrorItem.retryCount}</strong></span>
              </div>
            </div>
          )}

          <DialogFooter className="border-t border-navy-100 pt-3">
            <Button variant="outline" onClick={() => setSelectedErrorItem(null)} className="text-xs">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

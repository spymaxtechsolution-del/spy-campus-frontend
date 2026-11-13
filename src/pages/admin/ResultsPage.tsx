import * as React from "react";
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  FileText,
  GraduationCap,
  Layers,
  Printer,
  Search,
  Users,
  ChevronRight,
  TrendingUp,
  Percent,
  RotateCw,
  AlertCircle,
  Eye,
  Send,
  EyeOff,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { SearchBar, Pagination } from "@/components/shared/DataControls";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { StatCard } from "@/components/shared/StatCard";
import { usePagination } from "@/hooks/usePagination";
import { initials } from "@/lib/utils";
import { getAdminSchoolId } from "@/services/api/client";
import {
  adminMarksService,
  type ApiClassResultsData,
  type ApiClassResultsStudent,
  type ApiStudentSubjectMarksData,
  type ApiStudentMarksheetData,
} from "@/services/marks";
import { StudentMarksheetModal } from "@/components/results/StudentMarksheetModal";
import { StudentSubjectMarksModal } from "@/components/results/StudentSubjectMarksModal";
import { useToast } from "@/components/ui/toast";
import { useClasses } from "@/hooks/useClasses";

const CLASS_OPTIONS = [
  "6-B",
  "6-A",
  "7-A",
  "7-B",
  "8-A",
  "8-B",
  "9-A",
  "9-B",
  "10-A",
  "10-B",
];

const EXAM_OPTIONS = [
  "First Term Examination",
  "Mid-Term Examination",
  "Half-Yearly Examination",
  "Annual Examination",
  "Unit Test 1",
  "Unit Test 2",
];

function gradeVariant(grade?: string) {
  if (!grade) return "default" as const;
  const g = grade.toUpperCase();
  if (g.startsWith("A")) return "success" as const;
  if (g.startsWith("B")) return "sky" as const;
  if (g.startsWith("C")) return "warning" as const;
  return "error" as const;
}

function resultBadgeVariant(result?: string) {
  if (!result) return "default" as const;
  const r = result.toUpperCase();
  if (r === "PASS") return "success" as const;
  if (r === "FAIL") return "error" as const;
  return "default" as const;
}

export default function ResultsPage() {
  const { toast } = useToast();
  const schoolId = getAdminSchoolId() || "SCH000001";
  const { classOptions: apiClassOptions } = useClasses({ schoolId });
  const classOptions = apiClassOptions.length > 0 ? apiClassOptions : CLASS_OPTIONS;

  // Filter states
  const [selectedClass, setSelectedClass] = React.useState<string>("6-B");
  const [selectedExam, setSelectedExam] = React.useState<string>("First Term Examination");
  const [query, setQuery] = React.useState<string>("");

  // Data states
  const [resultsData, setResultsData] = React.useState<ApiClassResultsData | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);
  const [fetchError, setFetchError] = React.useState<string | null>(null);

  // Publication state
  const [isPublishing, setIsPublishing] = React.useState<boolean>(false);
  const [confirmPublishOpen, setConfirmPublishOpen] = React.useState<boolean>(false);
  const [confirmUnpublishOpen, setConfirmUnpublishOpen] = React.useState<boolean>(false);

  // Subject marks modal state (API 4)
  const [subjectMarksOpen, setSubjectMarksOpen] = React.useState<boolean>(false);
  const [subjectMarksData, setSubjectMarksData] = React.useState<ApiStudentSubjectMarksData | null>(
    null
  );
  const [isLoadingSubjectMarks, setIsLoadingSubjectMarks] = React.useState<boolean>(false);

  // Marksheet modal state (API 5)
  const [marksheetOpen, setMarksheetOpen] = React.useState<boolean>(false);
  const [marksheetData, setMarksheetData] = React.useState<ApiStudentMarksheetData | null>(null);
  const [isLoadingMarksheet, setIsLoadingMarksheet] = React.useState<boolean>(false);

  // Fetch Class Results (API 3)
  const fetchClassResults = React.useCallback(
    async (cls: string, exm: string, isRefresh = false) => {
      if (!cls || !exm) return;

      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setFetchError(null);

      try {
        const data = await adminMarksService.getClassResults(cls, exm, schoolId);
        setResultsData(data);
      } catch (err: any) {
        console.error("Failed to load class results:", err);
        setFetchError(
          err?.response?.data?.message || err?.message || "Failed to load class results from backend"
        );
        setResultsData(null);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [schoolId]
  );

  React.useEffect(() => {
    fetchClassResults(selectedClass, selectedExam);
  }, [selectedClass, selectedExam, fetchClassResults]);

  // Handle Publish Results (API 6)
  async function handlePublishResults() {
    setIsPublishing(true);
    try {
      const res = await adminMarksService.publishResults({
        schoolId,
        className: selectedClass,
        examName: selectedExam,
      });

      toast({
        title: "Results Published",
        description: res.message || `Published results for Class ${selectedClass} (${selectedExam}).`,
        variant: "success",
      });

      setConfirmPublishOpen(false);
      // Update local publication state
      setResultsData((prev) =>
        prev
          ? {
              ...prev,
              published: true,
              publishedAt: res.data?.publishedAt || new Date().toISOString(),
            }
          : prev
      );
    } catch (err: any) {
      console.error("Failed to publish results:", err);
      toast({
        title: "Publication Failed",
        description:
          err?.response?.data?.message || err?.message || "Could not publish results to student portal.",
        variant: "error",
      });
    } finally {
      setIsPublishing(false);
    }
  }

  // Handle Unpublish Results (API 7)
  async function handleUnpublishResults() {
    setIsPublishing(true);
    try {
      const res = await adminMarksService.unpublishResults({
        schoolId,
        className: selectedClass,
        examName: selectedExam,
      });

      toast({
        title: "Results Unpublished",
        description:
          res.message || `Unpublished results for Class ${selectedClass} (${selectedExam}).`,
        variant: "success",
      });

      setConfirmUnpublishOpen(false);
      // Update local publication state
      setResultsData((prev) =>
        prev
          ? {
              ...prev,
              published: false,
            }
          : prev
      );
    } catch (err: any) {
      console.error("Failed to unpublish results:", err);
      toast({
        title: "Unpublish Failed",
        description:
          err?.response?.data?.message || err?.message || "Could not unpublish results.",
        variant: "error",
      });
    } finally {
      setIsPublishing(false);
    }
  }

  // Open Subject Marks Modal (API 4)
  async function handleOpenSubjectMarks(studentId: string) {
    setSubjectMarksOpen(true);
    setIsLoadingSubjectMarks(true);
    setSubjectMarksData(null);

    try {
      const data = await adminMarksService.getStudentSubjectMarks(studentId, schoolId);
      setSubjectMarksData(data);
    } catch (err: any) {
      console.error("Failed to load student subject marks:", err);
      toast({
        title: "Failed to Fetch Subject Marks",
        description:
          err?.response?.data?.message || err?.message || `Could not load marks for ${studentId}.`,
        variant: "error",
      });
      setSubjectMarksOpen(false);
    } finally {
      setIsLoadingSubjectMarks(false);
    }
  }

  // Open Marksheet Modal (API 5)
  async function handleOpenMarksheet(studentId: string) {
    setMarksheetOpen(true);
    setIsLoadingMarksheet(true);
    setMarksheetData(null);

    try {
      const data = await adminMarksService.getStudentMarksheet(studentId, schoolId);
      setMarksheetData(data);
    } catch (err: any) {
      console.error("Failed to generate student marksheet:", err);
      toast({
        title: "Marksheet Generation Failed",
        description:
          err?.response?.data?.message || err?.message || `Could not generate marksheet for ${studentId}.`,
        variant: "error",
      });
      setMarksheetOpen(false);
    } finally {
      setIsLoadingMarksheet(false);
    }
  }

  // Filter students by search query
  const studentList = resultsData?.students || [];

  const filteredStudents = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return studentList;
    return studentList.filter((s) => {
      return (
        (s.studentName && s.studentName.toLowerCase().includes(q)) ||
        (s.studentId && s.studentId.toLowerCase().includes(q)) ||
        (s.rollNo && s.rollNo.toString().toLowerCase().includes(q))
      );
    });
  }, [studentList, query]);

  const { page, setPage, pageCount, pageItems, totalItems, pageSize } = usePagination(
    filteredStudents,
    10
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Results & Marks Management"
          description="View class exam performance, examine subject-wise scores, generate official marksheets, and publish results to the student portal."
        />

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchClassResults(selectedClass, selectedExam, true)}
            disabled={isLoading || isRefreshing}
            className="gap-2 text-xs border-navy-200 text-slate-700 hover:text-navy-900"
          >
            <RotateCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-royal-600" : ""}`} />
            <span>Reload</span>
          </Button>

          {/* Publish / Unpublish Actions */}
          {resultsData?.published ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmUnpublishOpen(true)}
              className="gap-2 text-xs border-amber-300 text-amber-700 hover:bg-amber-50"
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>Unpublish Results</span>
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setConfirmPublishOpen(true)}
              disabled={isLoading || studentList.length === 0}
              className="gap-2 text-xs shadow-sm font-semibold"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Publish Results</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filter Card */}
      <Card className="border-navy-100 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row gap-4 items-end justify-between">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full sm:max-w-xl">
              {/* Class Selection */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Select Class
                </Label>
                <div className="relative">
                  <input
                    list="classes-datalist"
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    placeholder="e.g. 6-B"
                    className="h-9 w-full rounded-md border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 focus:border-navy-400 focus:outline-none"
                  />
                  <datalist id="classes-datalist">
                    {classOptions.map((c) => (
                      <option key={c} value={c}>
                        Class {c}
                      </option>
                    ))}
                  </datalist>
                </div>
              </div>

              {/* Examination Selection */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Examination Name
                </Label>
                <div className="relative">
                  <input
                    list="exams-datalist"
                    value={selectedExam}
                    onChange={(e) => setSelectedExam(e.target.value)}
                    placeholder="Select or type exam name"
                    className="h-9 w-full rounded-md border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 focus:border-navy-400 focus:outline-none"
                  />
                  <datalist id="exams-datalist">
                    {EXAM_OPTIONS.map((e) => (
                      <option key={e} value={e} />
                    ))}
                  </datalist>
                </div>
              </div>
            </div>

            {/* Publication Status Display Banner */}
            <div className="flex items-center gap-2 rounded-lg border border-navy-100 bg-navy-50/70 px-3.5 py-2 text-xs">
              <span className="text-slate-500 font-medium">Status:</span>
              {resultsData?.published ? (
                <div className="flex items-center gap-1.5">
                  <Badge variant="success" className="text-[10px] font-bold">
                    PUBLISHED
                  </Badge>
                  {resultsData.publishedAt && (
                    <span className="text-[10px] text-slate-500 hidden md:inline">
                      ({new Date(resultsData.publishedAt).toLocaleDateString("en-IN")})
                    </span>
                  )}
                </div>
              ) : (
                <Badge variant="default" className="text-[10px] font-semibold bg-slate-200 text-slate-700">
                  UNPUBLISHED
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error Banner */}
      {fetchError && (
        <div className="flex items-center justify-between rounded-lg border border-error-200 bg-error-50 p-4 text-xs text-error-800">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-error-600" />
            <span>{fetchError}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchClassResults(selectedClass, selectedExam)}
            className="h-7 text-xs border-error-300 text-error-700 hover:bg-error-100"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Performance Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Total Students"
          value={resultsData?.totalStudents ?? 0}
          icon={Users}
          tone="navy"
        />
        <StatCard
          label="Class Average"
          value={
            resultsData?.classAveragePercentage != null
              ? `${resultsData.classAveragePercentage}%`
              : "—"
          }
          icon={Percent}
          tone="navy"
        />
        <StatCard
          label="Class Topper"
          value={
            resultsData?.classTopper
              ? `${resultsData.classTopper.studentName} (${resultsData.classTopper.percentage}%)`
              : "—"
          }
          icon={Award}
          tone="gold"
        />
        <StatCard
          label="Pass Rate"
          value={resultsData?.passRate != null ? `${resultsData.passRate}%` : "—"}
          icon={TrendingUp}
          tone="success"
        />
      </div>

      {/* Class Results Table Card */}
      <Card className="border-navy-100 shadow-sm overflow-hidden">
        {/* Table Search & Title Header */}
        <div className="flex flex-col gap-3 border-b border-navy-100 p-4 sm:flex-row sm:items-center sm:justify-between bg-white">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-royal-600" />
            <h3 className="font-bold text-sm text-navy-900">
              Students Result Ledger &bull; Class {selectedClass} &bull; {selectedExam}
            </h3>
          </div>

          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search student by name, ID, or roll number…"
            className="w-full sm:max-w-xs"
          />
        </div>

        {isLoading ? (
          <div className="py-16 text-center">
            <RotateCw className="mx-auto h-8 w-8 animate-spin text-royal-600 mb-2" />
            <p className="text-xs text-slate-500">Loading class results from server…</p>
          </div>
        ) : filteredStudents.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No student results found"
            description={
              query
                ? "No student records match your search query."
                : `No results have been recorded for Class ${selectedClass} under "${selectedExam}".`
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-navy-50/70">
                  <TableRow>
                    <TableHead className="text-[11px] font-bold text-navy-900">Student ID</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900">Roll No</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 min-w-[160px]">
                      Student Name
                    </TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                      Max Marks
                    </TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                      Obtained Marks
                    </TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                      Percentage
                    </TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-center">
                      Grade
                    </TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-center">
                      Result
                    </TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageItems.map((s) => {
                    const isNoMarks = s.result === "NO_MARKS";
                    return (
                      <TableRow key={s.studentId} className="hover:bg-navy-50/40">
                        {/* Student ID */}
                        <TableCell className="font-mono text-xs font-bold text-royal-700">
                          {s.studentId}
                        </TableCell>

                        {/* Roll Number */}
                        <TableCell className="font-mono text-xs font-semibold text-slate-700">
                          {s.rollNo || "—"}
                        </TableCell>

                        {/* Student Name */}
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-7 w-7 text-[10px] font-bold bg-royal-100 text-royal-800">
                              <AvatarFallback>{initials(s.studentName)}</AvatarFallback>
                            </Avatar>
                            <span className="font-semibold text-xs text-navy-900">
                              {s.studentName}
                            </span>
                          </div>
                        </TableCell>

                        {/* Total Maximum Marks */}
                        <TableCell className="font-mono text-xs text-right text-slate-500">
                          {s.totalMaximumMarks}
                        </TableCell>

                        {/* Total Obtained Marks */}
                        <TableCell className="font-mono text-xs text-right font-bold text-royal-700">
                          {s.totalObtainedMarks}
                        </TableCell>

                        {/* Percentage */}
                        <TableCell className="font-mono text-xs text-right font-semibold">
                          {s.percentage}%
                        </TableCell>

                        {/* Grade */}
                        <TableCell className="text-center">
                          <Badge variant={gradeVariant(s.grade)} className="text-[10px] font-bold">
                            {s.grade || "N/A"}
                          </Badge>
                        </TableCell>

                        {/* Result - Show "Marks Not Entered" if NO_MARKS, not PASS/FAIL */}
                        <TableCell className="text-center">
                          {isNoMarks ? (
                            <Badge
                              variant="default"
                              className="text-[10px] font-medium bg-amber-50 text-amber-700 ring-amber-300"
                            >
                              Marks Not Entered
                            </Badge>
                          ) : (
                            <Badge
                              variant={resultBadgeVariant(s.result)}
                              className="text-[10px] font-bold"
                            >
                              {s.result}
                            </Badge>
                          )}
                        </TableCell>

                        {/* Actions */}
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenSubjectMarks(s.studentId)}
                              className="h-7 gap-1 text-[11px] font-medium border-navy-200 text-navy-800 hover:bg-navy-50"
                              title="View Subject Marks"
                            >
                              <BookOpen className="h-3 w-3 text-royal-600" />
                              <span className="hidden sm:inline">Subject Marks</span>
                            </Button>

                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenMarksheet(s.studentId)}
                              className="h-7 gap-1 text-[11px] font-medium border-royal-200 text-royal-700 hover:bg-royal-50"
                              title="View Marksheet"
                            >
                              <FileText className="h-3 w-3" />
                              <span>Marksheet</span>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <div className="border-t border-navy-100 p-2">
              <Pagination
                page={page}
                pageCount={pageCount}
                onPageChange={setPage}
                totalItems={totalItems}
                pageSize={pageSize}
              />
            </div>
          </>
        )}
      </Card>

      {/* Confirmation Dialog: Publish Results */}
      <Dialog open={confirmPublishOpen} onOpenChange={setConfirmPublishOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-navy-900">
              <Send className="h-5 w-5 text-royal-600" />
              <span>Confirm Publish Results</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Are you sure you want to publish results for <strong>Class {selectedClass}</strong> (
              {selectedExam})?
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 text-xs text-slate-600 space-y-2">
            <p>
              Once published, all students in Class {selectedClass} will be able to view their marks, percentages, grades, and subject-wise scorecards in their student portal.
            </p>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmPublishOpen(false)}
              disabled={isPublishing}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handlePublishResults}
              disabled={isPublishing}
              className="gap-2 font-semibold"
            >
              {isPublishing ? (
                <RotateCw className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span>{isPublishing ? "Publishing…" : "Yes, Publish Results"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog: Unpublish Results */}
      <Dialog open={confirmUnpublishOpen} onOpenChange={setConfirmUnpublishOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-700">
              <EyeOff className="h-5 w-5" />
              <span>Confirm Unpublish Results</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Are you sure you want to unpublish results for <strong>Class {selectedClass}</strong> (
              {selectedExam})?
            </DialogDescription>
          </DialogHeader>
          <div className="py-2 text-xs text-slate-600 space-y-2">
            <p>
              Unpublishing will hide these results from the student portal. Existing student marks and records in the database will <strong>not</strong> be deleted.
            </p>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmUnpublishOpen(false)}
              disabled={isPublishing}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleUnpublishResults}
              disabled={isPublishing}
              className="gap-2 font-semibold bg-amber-600 hover:bg-amber-700"
            >
              {isPublishing ? (
                <RotateCw className="h-4 w-4 animate-spin" />
              ) : (
                <EyeOff className="h-4 w-4" />
              )}
              <span>{isPublishing ? "Unpublishing…" : "Yes, Unpublish Results"}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal 1: Student Subject-Wise Marks Modal (API 4) */}
      <StudentSubjectMarksModal
        data={subjectMarksData}
        loading={isLoadingSubjectMarks}
        open={subjectMarksOpen}
        onOpenChange={setSubjectMarksOpen}
      />

      {/* Modal 2: Student Marksheet Modal (API 5) */}
      <StudentMarksheetModal
        data={marksheetData}
        loading={isLoadingMarksheet}
        open={marksheetOpen}
        onOpenChange={setMarksheetOpen}
      />
    </div>
  );
}

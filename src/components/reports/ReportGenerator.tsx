import * as React from "react";
import {
  FileText,
  FileSpreadsheet,
  Eye,
  Download,
  Filter,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { useClasses } from "@/hooks/useClasses";
import { employeesService } from "@/services/employees";
import { examsService } from "@/services/exams";
import { teachersService } from "@/services/teachers";
import type { ReportPreviewPayload, ReportGeneratePayload } from "@/services/api/reports";
import type { Employee, ExamSchedule, Teacher } from "@/types";

interface ReportGeneratorProps {
  categories: string[];
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  onPreview: (payload: ReportPreviewPayload) => Promise<void>;
  onGenerate: (payload: ReportGeneratePayload) => Promise<void>;
  isPreviewLoading: boolean;
  isGenerateLoading: boolean;
  schoolId: string;
}

export function ReportGenerator({
  categories,
  selectedCategory,
  onCategoryChange,
  onPreview,
  onGenerate,
  isPreviewLoading,
  isGenerateLoading,
  schoolId,
}: ReportGeneratorProps) {
  const { classes: apiClasses, loading: classesLoading } = useClasses({ schoolId });

  // Live auxiliary data for dynamic filters
  const [employees, setEmployees] = React.useState<Employee[]>([]);
  const [exams, setExams] = React.useState<ExamSchedule[]>([]);
  const [teachers, setTeachers] = React.useState<Teacher[]>([]);

  // Form Fields
  const [reportName, setReportName] = React.useState<string>(() => {
    const today = new Date();
    return `Comprehensive Report ${today.getFullYear()}`;
  });
  const [fromDate, setFromDate] = React.useState<string>(() => {
    const currentYear = new Date().getFullYear();
    return `${currentYear}-04-01`;
  });
  const [toDate, setToDate] = React.useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });
  const [format, setFormat] = React.useState<"PDF" | "EXCEL">("PDF");

  // Dynamic Filters State
  const [filters, setFilters] = React.useState<Record<string, any>>({});
  const [validationError, setValidationError] = React.useState<string | null>(null);

  // Update default report name when category changes
  React.useEffect(() => {
    const currentYear = new Date().getFullYear();
    const titleCased = selectedCategory
      ? selectedCategory
          .split("_")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(" ")
      : "General";

    setReportName(`${titleCased} Comprehensive Audit Report ${currentYear}`);
    setFilters({});
    setValidationError(null);
  }, [selectedCategory]);

  // Load auxiliary data for filters
  React.useEffect(() => {
    let active = true;

    if (selectedCategory === "SALARY") {
      employeesService
        .list(schoolId)
        .then((data) => {
          if (active && Array.isArray(data)) setEmployees(data);
        })
        .catch(() => {});
    } else if (selectedCategory === "MARKS_RESULTS") {
      examsService
        .getAdminExams(schoolId)
        .then((data) => {
          if (active && Array.isArray(data)) setExams(data);
        })
        .catch(() => {});
    } else if (selectedCategory === "TEACHERS") {
      teachersService
        .list()
        .then((data) => {
          if (active && Array.isArray(data)) setTeachers(data);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [selectedCategory, schoolId]);

  // Handle single filter change
  const handleFilterChange = (key: string, value: any) => {
    setFilters((prev) => {
      const updated = { ...prev };
      if (value === "ALL" || value === "" || value === null || value === undefined) {
        updated[key] = "ALL";
      } else {
        updated[key] = value;
      }
      return updated;
    });
  };

  // Compile sanitized filter payload
  const buildSanitizedFilters = () => {
    const cleaned: Record<string, any> = {};
    for (const [key, val] of Object.entries(filters)) {
      if (val !== undefined && val !== null && String(val).trim() !== "") {
        cleaned[key] = val;
      }
    }
    return cleaned;
  };

  // Validate form before submitting
  const validate = (): boolean => {
    if (!selectedCategory) {
      setValidationError("Please select a report category.");
      return false;
    }
    if (!reportName.trim()) {
      setValidationError("Report name is required.");
      return false;
    }
    if (fromDate && toDate && fromDate > toDate) {
      setValidationError("From Date cannot be later than To Date.");
      return false;
    }
    setValidationError(null);
    return true;
  };

  const handlePreviewClick = () => {
    if (!validate()) return;
    const payload: ReportPreviewPayload = {
      reportType: selectedCategory,
      reportName: reportName.trim(),
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      filters: Object.keys(filters).length > 0 ? buildSanitizedFilters() : undefined,
    };
    onPreview(payload);
  };

  const handleGenerateClick = () => {
    if (!validate()) return;
    const payload: ReportGeneratePayload = {
      reportType: selectedCategory,
      reportName: reportName.trim(),
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      filters: Object.keys(filters).length > 0 ? buildSanitizedFilters() : undefined,
      format,
    };
    onGenerate(payload);
  };

  // Available classes list sorted cleanly
  const sortedClasses = React.useMemo(() => {
    return (apiClasses || []).map((c) => ({
      value: c.section ? `${c.className}-${c.section}` : c.className,
      label: c.section ? `Class ${c.className}-${c.section}` : `Class ${c.className}`,
    }));
  }, [apiClasses]);

  return (
    <Card className="border-navy-200 shadow-sm overflow-hidden">
      <CardHeader className="bg-navy-50/50 border-b border-navy-100 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-royal-600" />
              <CardTitle className="text-base font-bold text-navy-900">
                Report Generator
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-slate-500 mt-0.5">
              Select category, customize parameters, filter dynamically, preview, or export.
            </CardDescription>
          </div>
          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            <span className="text-[11px] font-semibold text-slate-500 uppercase mr-1">
              Format:
            </span>
            <div className="inline-flex rounded-lg border border-navy-200 bg-white p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={() => setFormat("PDF")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                  format === "PDF"
                    ? "bg-navy-900 text-white shadow-xs"
                    : "text-slate-600 hover:text-navy-900 hover:bg-navy-50"
                }`}
              >
                <FileText className="h-3.5 w-3.5 text-error-400" />
                <span>PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setFormat("EXCEL")}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                  format === "EXCEL"
                    ? "bg-navy-900 text-white shadow-xs"
                    : "text-slate-600 hover:text-navy-900 hover:bg-navy-50"
                }`}
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
                <span>Excel</span>
              </button>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 space-y-5">
        {/* Validation Error Alert */}
        {validationError && (
          <div className="rounded-lg border border-error-200 bg-error-50/70 p-3 flex items-start gap-2.5 text-xs text-error-700">
            <AlertCircle className="h-4 w-4 text-error-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-semibold">Validation Error: </span>
              {validationError}
            </div>
          </div>
        )}

        {/* Primary Row: Category, Name, Dates */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Category Selector */}
          <div className="md:col-span-4 space-y-1.5">
            <Label htmlFor="category-select" className="text-xs font-semibold text-navy-900">
              Report Category <span className="text-error-600">*</span>
            </Label>
            <Select value={selectedCategory} onValueChange={onCategoryChange}>
              <SelectTrigger id="category-select" className="h-9 text-xs">
                <SelectValue placeholder="Choose Category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat} className="text-xs">
                    {cat.replace("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Custom Report Name */}
          <div className="md:col-span-8 space-y-1.5">
            <Label htmlFor="report-name" className="text-xs font-semibold text-navy-900">
              Report Name / Document Title <span className="text-error-600">*</span>
            </Label>
            <Input
              id="report-name"
              type="text"
              value={reportName}
              onChange={(e) => setReportName(e.target.value)}
              placeholder="e.g. Annual Student Enrollment Report"
              className="h-9 text-xs"
            />
          </div>

          {/* From Date */}
          <div className="md:col-span-6 space-y-1.5">
            <Label htmlFor="from-date" className="text-xs font-semibold text-navy-900">
              From Date
            </Label>
            <Input
              id="from-date"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-9 text-xs font-mono"
            />
          </div>

          {/* To Date */}
          <div className="md:col-span-6 space-y-1.5">
            <Label htmlFor="to-date" className="text-xs font-semibold text-navy-900">
              To Date
            </Label>
            <Input
              id="to-date"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-9 text-xs font-mono"
            />
          </div>
        </div>

        {/* Dynamic Category-Specific Filters Section */}
        <div className="rounded-xl border border-navy-100 bg-navy-50/30 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-navy-900">
            <Filter className="h-3.5 w-3.5 text-royal-600" />
            <span>Category-Specific Dynamic Filters ({selectedCategory.replace("_", " ")})</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {/* 1. STUDENTS Category Filters */}
            {selectedCategory === "STUDENTS" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">Gender</Label>
                  <Select
                    value={filters.gender || "ALL"}
                    onValueChange={(val) => handleFilterChange("gender", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Genders" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Genders</SelectItem>
                      <SelectItem value="MALE">Male</SelectItem>
                      <SelectItem value="FEMALE">Female</SelectItem>
                      <SelectItem value="OTHER">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">Class</Label>
                  <Select
                    value={filters.className || "ALL"}
                    onValueChange={(val) => handleFilterChange("className", val)}
                    disabled={classesLoading}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Classes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Classes</SelectItem>
                      {sortedClasses.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* 2. TEACHERS Category Filters */}
            {selectedCategory === "TEACHERS" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">
                    Employment Status
                  </Label>
                  <Select
                    value={filters.status || "ALL"}
                    onValueChange={(val) => handleFilterChange("status", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Statuses</SelectItem>
                      <SelectItem value="ACTIVE">Active</SelectItem>
                      <SelectItem value="INACTIVE">Inactive / On Leave</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">
                    Specific Teacher
                  </Label>
                  <Select
                    value={filters.teacherId || "ALL"}
                    onValueChange={(val) => handleFilterChange("teacherId", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Teachers" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Teachers</SelectItem>
                      {teachers.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.name} ({t.subject || "General"})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">
                    Assigned Class
                  </Label>
                  <Select
                    value={filters.className || "ALL"}
                    onValueChange={(val) => handleFilterChange("className", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Classes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Classes</SelectItem>
                      {sortedClasses.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* 3. FEES Category Filters */}
            {selectedCategory === "FEES" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">Class</Label>
                  <Select
                    value={filters.className || "ALL"}
                    onValueChange={(val) => handleFilterChange("className", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Classes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Classes</SelectItem>
                      {sortedClasses.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">Fee Type</Label>
                  <Select
                    value={filters.feeType || "ALL"}
                    onValueChange={(val) => handleFilterChange("feeType", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Fee Types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Fee Types</SelectItem>
                      <SelectItem value="TUITION">Tuition Fee</SelectItem>
                      <SelectItem value="TRANSPORT">Transport Fee</SelectItem>
                      <SelectItem value="EXAM">Examination Fee</SelectItem>
                      <SelectItem value="HOSTEL">Hostel Fee</SelectItem>
                      <SelectItem value="LIBRARY">Library Fee</SelectItem>
                      <SelectItem value="OTHER">Other Fees</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">
                    Payment Status
                  </Label>
                  <Select
                    value={filters.status || "ALL"}
                    onValueChange={(val) => handleFilterChange("status", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Statuses</SelectItem>
                      <SelectItem value="PAID">Paid</SelectItem>
                      <SelectItem value="PENDING">Pending</SelectItem>
                      <SelectItem value="PARTIAL">Partial</SelectItem>
                      <SelectItem value="OVERDUE">Overdue</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* 4. ATTENDANCE Category Filters */}
            {selectedCategory === "ATTENDANCE" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">Class</Label>
                  <Select
                    value={filters.className || "ALL"}
                    onValueChange={(val) => handleFilterChange("className", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Classes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Classes</SelectItem>
                      {sortedClasses.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">Section</Label>
                  <Select
                    value={filters.section || "ALL"}
                    onValueChange={(val) => handleFilterChange("section", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Sections" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Sections</SelectItem>
                      <SelectItem value="A">Section A</SelectItem>
                      <SelectItem value="B">Section B</SelectItem>
                      <SelectItem value="C">Section C</SelectItem>
                      <SelectItem value="D">Section D</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">
                    Attendance Status
                  </Label>
                  <Select
                    value={filters.status || "ALL"}
                    onValueChange={(val) => handleFilterChange("status", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Statuses</SelectItem>
                      <SelectItem value="PRESENT">Present</SelectItem>
                      <SelectItem value="ABSENT">Absent</SelectItem>
                      <SelectItem value="LATE">Late</SelectItem>
                      <SelectItem value="HALF_DAY">Half Day</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* 5. SALARY Category Filters */}
            {selectedCategory === "SALARY" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">
                    Employee / Staff Member
                  </Label>
                  <Select
                    value={filters.employee || filters.employeeId || "ALL"}
                    onValueChange={(val) => handleFilterChange("employee", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Employees" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Employees</SelectItem>
                      {employees.map((emp) => (
                        <SelectItem key={emp.employeeId || emp.id} value={emp.employeeId || emp.id}>
                          {emp.name} ({emp.employeeId || emp.id})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">Salary Month</Label>
                  <Input
                    type="month"
                    value={filters.month || ""}
                    onChange={(e) => handleFilterChange("month", e.target.value)}
                    className="h-8 text-xs bg-white"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">
                    Payment Status
                  </Label>
                  <Select
                    value={filters.status || "ALL"}
                    onValueChange={(val) => handleFilterChange("status", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Statuses</SelectItem>
                      <SelectItem value="PAID">Paid</SelectItem>
                      <SelectItem value="PENDING">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* 6. MARKS_RESULTS Category Filters */}
            {selectedCategory === "MARKS_RESULTS" && (
              <>
                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">Class</Label>
                  <Select
                    value={filters.className || "ALL"}
                    onValueChange={(val) => handleFilterChange("className", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Classes" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Classes</SelectItem>
                      {sortedClasses.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">Examination</Label>
                  <Select
                    value={filters.exam || "ALL"}
                    onValueChange={(val) => handleFilterChange("exam", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Examinations" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Examinations</SelectItem>
                      {exams.map((ex) => (
                        <SelectItem key={ex.id} value={ex.subject || ex.id}>
                          {ex.subject} ({ex.className})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-[11px] font-semibold text-slate-600">
                    Result Status
                  </Label>
                  <Select
                    value={filters.status || "ALL"}
                    onValueChange={(val) => handleFilterChange("status", val)}
                  >
                    <SelectTrigger className="h-8 text-xs bg-white">
                      <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All Statuses</SelectItem>
                      <SelectItem value="PASS">Passed</SelectItem>
                      <SelectItem value="FAIL">Failed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
          </div>
        </div>
      </CardContent>

      <CardFooter className="bg-slate-50/80 border-t border-navy-100 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Preview generates an interactive in-browser view. Generate compiles the final {format} document.
        </p>
        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <Button
            type="button"
            variant="outline"
            onClick={handlePreviewClick}
            disabled={isPreviewLoading || isGenerateLoading}
            className="flex-1 sm:flex-initial gap-2 text-xs font-semibold text-navy-800 border-navy-200 hover:bg-navy-50"
          >
            {isPreviewLoading ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-navy-700 border-t-transparent" />
            ) : (
              <Eye className="h-3.5 w-3.5 text-royal-600" />
            )}
            <span>Preview Report</span>
          </Button>

          <Button
            type="button"
            variant="primary"
            onClick={handleGenerateClick}
            disabled={isPreviewLoading || isGenerateLoading}
            className="flex-1 sm:flex-initial gap-2 text-xs font-semibold shadow-sm"
          >
            {isGenerateLoading ? (
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : format === "PDF" ? (
              <Download className="h-3.5 w-3.5 text-gold-300" />
            ) : (
              <Download className="h-3.5 w-3.5 text-emerald-300" />
            )}
            <span>Generate {format}</span>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}

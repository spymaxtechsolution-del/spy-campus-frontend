import * as React from "react";
import {
  Users,
  GraduationCap,
  Wallet,
  Clock,
  UserCheck,
  Banknote,
  BookOpen,
  RotateCw,
  AlertCircle,
  FileText,
  CalendarCheck,
  Award,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/shared/StatCard";
import { formatCurrency } from "@/lib/utils";
import type { ReportSummaryData } from "@/services/api/reports";

interface ReportSummaryCardsProps {
  summary: ReportSummaryData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
}

const CATEGORY_META: Record<
  string,
  { label: string; icon: React.ElementType; color: string }
> = {
  STUDENTS: { label: "Students", icon: Users, color: "text-royal-600 bg-royal-50" },
  TEACHERS: { label: "Teachers", icon: GraduationCap, color: "text-sky-600 bg-sky-50" },
  FEES: { label: "Fees", icon: Wallet, color: "text-gold-600 bg-gold-50" },
  ATTENDANCE: { label: "Attendance", icon: CalendarCheck, color: "text-success-600 bg-success-50" },
  SALARY: { label: "Salary", icon: Banknote, color: "text-emerald-600 bg-emerald-50" },
  MARKS_RESULTS: { label: "Marks & Results", icon: Award, color: "text-navy-600 bg-navy-50" },
};

export function ReportSummaryCards({
  summary,
  loading,
  error,
  onRetry,
  selectedCategory,
  onSelectCategory,
}: ReportSummaryCardsProps) {
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <Skeleton className="h-4 w-12" />
              </div>
              <Skeleton className="h-7 w-24" />
              <Skeleton className="h-3 w-16" />
            </Card>
          ))}
        </div>
        <Card className="p-4">
          <Skeleton className="h-4 w-40 mb-3" />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-24 rounded-full" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-error-200 bg-error-50/50 p-6 text-center space-y-3">
        <AlertCircle className="mx-auto h-8 w-8 text-error-500" />
        <div>
          <h4 className="font-semibold text-sm text-error-800">
            Failed to Load Report Summary
          </h4>
          <p className="text-xs text-error-600 mt-1 max-w-md mx-auto">{error}</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5 text-xs">
          <RotateCw className="h-3.5 w-3.5" />
          <span>Retry Loading Summary</span>
        </Button>
      </Card>
    );
  }

  if (!summary) {
    return null;
  }

  const attendanceFormatted =
    summary.attendancePercentage != null
      ? `${Number(summary.attendancePercentage).toFixed(1)}%`
      : "—";

  const categories = Array.isArray(summary.availableReportCategories)
    ? summary.availableReportCategories
    : [];

  return (
    <div className="space-y-4">
      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Students"
          value={summary.totalStudents != null ? summary.totalStudents.toLocaleString("en-IN") : "—"}
          icon={Users}
          tone="navy"
        />
        <StatCard
          label="Total Teachers"
          value={summary.totalTeachers != null ? summary.totalTeachers.toLocaleString("en-IN") : "—"}
          icon={GraduationCap}
          tone="sky"
        />
        <StatCard
          label="Total Fee Collected"
          value={summary.totalFeeCollected != null ? formatCurrency(summary.totalFeeCollected) : "—"}
          icon={Wallet}
          tone="success"
        />
        <StatCard
          label="Total Pending Fees"
          value={summary.totalPendingFees != null ? formatCurrency(summary.totalPendingFees) : "—"}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Attendance Percentage"
          value={attendanceFormatted}
          icon={UserCheck}
          tone="success"
        />
        <StatCard
          label="Total Salary Paid"
          value={summary.totalSalaryPaid != null ? formatCurrency(summary.totalSalaryPaid) : "—"}
          icon={Banknote}
          tone="success"
        />
        <StatCard
          label="Total Salary Pending"
          value={summary.totalSalaryPending != null ? formatCurrency(summary.totalSalaryPending) : "—"}
          icon={Banknote}
          tone={summary.totalSalaryPending > 0 ? "error" : "navy"}
        />
        <StatCard
          label="Total Examinations"
          value={summary.totalExaminations != null ? summary.totalExaminations.toLocaleString("en-IN") : "—"}
          icon={BookOpen}
          tone="gold"
        />
      </div>

      {/* Available Report Categories Section */}
      {categories.length > 0 && (
        <Card className="p-4 bg-navy-50/40 border-navy-100 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-navy-900">
                Available Report Categories
              </p>
              <p className="text-[11px] text-slate-500">
                Click a category below to configure dynamic filters and generate documentation.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => {
                const meta = CATEGORY_META[cat] || {
                  label: cat,
                  icon: FileText,
                  color: "text-navy-700 bg-navy-100",
                };
                const Icon = meta.icon;
                const isSelected = selectedCategory === cat;

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                      isSelected
                        ? "bg-navy-900 text-white border-navy-900 shadow-xs ring-2 ring-navy-800/20"
                        : "bg-white text-navy-800 border-navy-200/80 hover:bg-navy-50 hover:border-navy-300"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{meta.label}</span>
                    {isSelected && (
                      <span className="h-1.5 w-1.5 rounded-full bg-gold-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

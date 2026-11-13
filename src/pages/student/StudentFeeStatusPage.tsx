import * as React from "react";
import {
  CheckCircle2,
  AlertCircle,
  Receipt,
  RotateCw,
  Wallet,
  Clock,
  TrendingUp,
  User,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { StatCard } from "@/components/shared/StatCard";
import { StudentAvatar } from "@/components/profile/StudentAvatar";
import { useAuth } from "@/context/AuthContext";
import { formatCurrency, formatDate } from "@/lib/utils";
import { feesService, type StudentFeeDetailsData } from "@/services/fees";
import { getStudentSchoolId } from "@/services/api/client";

function statusVariant(status?: string) {
  if (!status) return "default" as const;
  const s = status.toUpperCase();
  if (s === "PAID") return "success" as const;
  if (s === "PARTIAL") return "warning" as const;
  if (s === "OVERDUE") return "error" as const;
  return "default" as const;
}

export default function StudentFeeStatusPage() {
  const { user } = useAuth();
  const schoolId = user?.schoolId || getStudentSchoolId() || "SCH000001";

  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);
  const [feeData, setFeeData] = React.useState<StudentFeeDetailsData | null>(null);

  const fetchStudentFees = React.useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const data = await feesService.getStudentFees(schoolId);
        setFeeData(data);
      } catch (err: any) {
        console.error("Failed to load student fees:", err);
        setError(
          err?.response?.data?.message ||
            err?.message ||
            "Unable to retrieve your fee records from the server."
        );
        setFeeData(null);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [schoolId]
  );

  React.useEffect(() => {
    fetchStudentFees();
  }, [fetchStudentFees]);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <PageHeader
          title="My Fees & Dues"
          description="View your institutional fee schedules, breakdown of tuition & activity heads, payment records, and outstanding dues."
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => fetchStudentFees(true)}
          disabled={isLoading || isRefreshing}
          className="gap-2 text-xs self-start sm:self-auto border-navy-200 text-slate-700 hover:text-navy-900"
        >
          <RotateCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-royal-600" : ""}`} />
          <span>Refresh Fees</span>
        </Button>
      </div>

      {isLoading ? (
        <div className="py-20 text-center space-y-2">
          <RotateCw className="mx-auto h-8 w-8 animate-spin text-royal-600" />
          <p className="text-xs text-slate-500">Loading your fee details from server…</p>
        </div>
      ) : error ? (
        <Card className="border-error-200 bg-error-50/50 shadow-sm">
          <CardContent className="py-12 px-6 text-center space-y-3">
            <AlertCircle className="mx-auto h-10 w-10 text-error-500" />
            <h3 className="font-bold text-base text-navy-900">Failed to Load Fee Details</h3>
            <p className="mx-auto max-w-md text-xs text-slate-600">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchStudentFees(false)}
              className="border-error-300 text-error-700 hover:bg-error-100 text-xs"
            >
              Try Again
            </Button>
          </CardContent>
        </Card>
      ) : !feeData ? (
        <EmptyState
          icon={Receipt}
          title="No fee records available"
          description="There are currently no fee records assigned to your account."
        />
      ) : (
        <div className="space-y-6 animate-in-fade">
          {/* Student Profile & Overall Status Card */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-navy-100 bg-white p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <StudentAvatar
                studentId={feeData.studentId || user?.studentId}
                studentName={feeData.studentName}
                schoolId={schoolId}
                className="h-11 w-11 rounded-xl text-sm border border-navy-200"
              />
              <div>
                <h3 className="font-bold text-base text-navy-900">{feeData.studentName}</h3>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5 text-xs text-slate-500">
                  <span>
                    Student ID:{" "}
                    <strong className="font-mono text-royal-700 font-semibold">
                      {feeData.studentId}
                    </strong>
                  </span>
                  <span>
                    &bull; Roll No: <strong className="text-navy-900">{feeData.rollNo}</strong>
                  </span>
                  <span>
                    &bull; Class: <strong className="text-navy-900">Class {feeData.className}</strong>
                  </span>
                  {feeData.fatherName && (
                    <span>
                      &bull; Father: <strong className="text-navy-800">{feeData.fatherName}</strong>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium hidden sm:inline">Overall Status:</span>
              <Badge
                variant={statusVariant(feeData.status)}
                className="text-xs uppercase font-bold tracking-wide"
              >
                {feeData.status}
              </Badge>
            </div>
          </div>

          {/* 4 Summary Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              label="Total Fees"
              value={formatCurrency(feeData.totalFees)}
              icon={Wallet}
              tone="navy"
            />
            <StatCard
              label="Total Paid"
              value={formatCurrency(feeData.totalPaid)}
              icon={TrendingUp}
              tone="success"
            />
            <StatCard
              label="Total Pending"
              value={formatCurrency(feeData.totalPending)}
              icon={Clock}
              tone="warning"
            />
            <StatCard
              label="Total Due"
              value={formatCurrency(feeData.totalDue)}
              icon={AlertCircle}
              tone={feeData.totalDue > 0 ? "error" : "success"}
            />
          </div>

          {/* Fee Breakdown Table */}
          <Card className="border-navy-100 shadow-sm overflow-hidden">
            <CardHeader className="border-b border-navy-100 pb-3 bg-navy-50/50">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold text-navy-900">
                    Fee Schedules &amp; Payment Breakdown
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Official breakdown of all term and category fees for the current academic session.
                  </CardDescription>
                </div>
                <Badge variant="default" className="text-[10px] font-mono">
                  {feeData.fees?.length || 0} Records
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {!feeData.fees || feeData.fees.length === 0 ? (
                <EmptyState
                  icon={Receipt}
                  title="No fee records available"
                  description="No fees have been scheduled for your class."
                />
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-navy-50/70">
                      <TableRow>
                        <TableHead className="text-[11px] font-bold text-navy-900">Fee Name</TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900">Fee Type</TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                          Total Amount
                        </TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                          Paid Amount
                        </TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                          Pending Amount
                        </TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900">Due Date</TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900 text-center">
                          Status
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {feeData.fees.map((fee) => (
                        <TableRow key={fee.feeId} className="hover:bg-navy-50/40">
                          {/* Fee Name */}
                          <TableCell className="font-semibold text-xs text-navy-900">
                            {fee.feeName}
                          </TableCell>

                          {/* Fee Type */}
                          <TableCell className="text-xs">
                            <span className="inline-flex items-center rounded-md bg-navy-100/80 px-2 py-0.5 text-[11px] font-semibold text-navy-800">
                              {fee.feeType}
                            </span>
                          </TableCell>

                          {/* Total Amount */}
                          <TableCell className="font-mono text-xs text-right font-medium text-slate-700">
                            {formatCurrency(fee.totalAmount)}
                          </TableCell>

                          {/* Paid Amount */}
                          <TableCell className="font-mono text-xs text-right font-semibold text-emerald-700">
                            {formatCurrency(fee.paidAmount)}
                          </TableCell>

                          {/* Pending Amount */}
                          <TableCell className="font-mono text-xs text-right font-bold text-error-700">
                            {formatCurrency(fee.pendingAmount)}
                          </TableCell>

                          {/* Due Date */}
                          <TableCell className="text-xs text-slate-600">
                            {formatDate(fee.dueDate)}
                          </TableCell>

                          {/* Status */}
                          <TableCell className="text-center">
                            <Badge
                              variant={statusVariant(fee.status)}
                              className="text-[10px] font-bold"
                            >
                              {fee.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

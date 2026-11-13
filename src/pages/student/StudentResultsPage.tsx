import * as React from "react";
import {
  Award,
  BookOpen,
  ClipboardList,
  TrendingUp,
  Percent,
  RotateCw,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileQuestion,
  User,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { StatCard } from "@/components/shared/StatCard";
import { StudentAvatar } from "@/components/profile/StudentAvatar";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useAuth } from "@/context/AuthContext";
import { getStudentSchoolId } from "@/services/api/client";
import { studentResultsService, type ApiStudentResultsData } from "@/services/marks";

function gradeVariant(grade?: string) {
  if (!grade) return "default" as const;
  const g = grade.toUpperCase();
  if (g.startsWith("A")) return "success" as const;
  if (g.startsWith("B")) return "sky" as const;
  if (g.startsWith("C")) return "warning" as const;
  return "error" as const;
}

export default function StudentResultsPage() {
  const { user } = useAuth();
  const schoolId = user?.schoolId || getStudentSchoolId() || "SCH000001";

  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);
  const [resultsData, setResultsData] = React.useState<ApiStudentResultsData | null>(null);
  const [isPublished, setIsPublished] = React.useState<boolean>(false);
  const [statusMessage, setStatusMessage] = React.useState<string>(
    "Loading your published results…"
  );

  const fetchResults = React.useCallback(
    async (showRefreshIndicator = false) => {
      if (showRefreshIndicator) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const res = await studentResultsService.getResults(schoolId);
        setIsPublished(res.published);
        setResultsData(res.data);
        setStatusMessage(res.message);
      } catch (err: any) {
        console.error("Failed to load student results:", err);
        setIsPublished(false);
        setResultsData(null);
        setStatusMessage(
          err?.response?.data?.message ||
            err?.message ||
            "No published results available for your class at this time"
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [schoolId]
  );

  React.useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  // Chart data
  const chartData = React.useMemo(() => {
    if (!resultsData?.subjects) return [];
    return resultsData.subjects.map((s) => ({
      subject: s.subjectName,
      marks: s.obtainedMarks,
      max: s.maximumMarks,
    }));
  }, [resultsData]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="My Examination Results"
          description="View your officially published examination scorecards, performance analytics, and subject marks."
        />

        <Button
          variant="outline"
          size="sm"
          onClick={() => fetchResults(true)}
          disabled={isLoading || isRefreshing}
          className="gap-2 text-xs border-navy-200 text-slate-700 hover:text-navy-900 self-start sm:self-auto"
        >
          <RotateCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-royal-600" : ""}`} />
          <span>Refresh Results</span>
        </Button>
      </div>

      {isLoading ? (
        <div className="py-20 text-center">
          <RotateCw className="mx-auto h-8 w-8 animate-spin text-royal-600 mb-2" />
          <p className="text-xs text-slate-500">Checking for published results…</p>
        </div>
      ) : !isPublished || !resultsData ? (
        /* Friendly No-Published-Results Empty State */
        <Card className="border-navy-100 shadow-sm">
          <CardContent className="py-16 px-6 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <Clock className="h-7 w-7" />
            </div>
            <h3 className="font-display text-lg font-bold text-navy-900 mb-1.5">
              Results Not Published Yet
            </h3>
            <p className="mx-auto max-w-md text-xs text-slate-600 mb-6">
              {statusMessage ||
                "No published results are available for your class at this time. The school administration will publish results once all examination evaluations are finalized."}
            </p>
            <div className="inline-flex gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchResults(true)}
                disabled={isRefreshing}
                className="gap-1.5 text-xs text-royal-700 border-royal-200 hover:bg-royal-50"
              >
                <RotateCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
                <span>Check Again</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        /* Published Results Content */
        <div className="space-y-6">
          {/* Student Profile & Result Status Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-navy-100 bg-white p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <StudentAvatar
                studentId={resultsData.studentId || user?.studentId}
                studentName={resultsData.studentName}
                schoolId={schoolId}
                className="h-11 w-11 rounded-xl text-sm border border-navy-200"
              />
              <div>
                <h3 className="font-bold text-base text-navy-900">{resultsData.studentName}</h3>
                <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-slate-500">
                  <span>
                    Student ID:{" "}
                    <strong className="font-mono text-royal-700 font-semibold">
                      {resultsData.studentId}
                    </strong>
                  </span>
                  {resultsData.rollNo && (
                    <span>
                      &bull; Roll No: <strong className="text-navy-900">{resultsData.rollNo}</strong>
                    </span>
                  )}
                  {resultsData.className && (
                    <span>
                      &bull; Class: <strong className="text-navy-900">{resultsData.className}</strong>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="success" className="text-xs uppercase font-bold tracking-wide">
                PUBLISHED
              </Badge>
              <Badge
                variant={resultsData.result?.toUpperCase() === "PASS" ? "success" : "error"}
                className="text-xs font-bold"
              >
                {resultsData.result || "PASS"}
              </Badge>
            </div>
          </div>

          {/* Performance Stat Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              label="Overall Percentage"
              value={`${resultsData.overallPercentage}%`}
              icon={Percent}
              tone="navy"
            />
            <StatCard
              label="Best Subject"
              value={resultsData.bestSubject || "—"}
              icon={Award}
              tone="gold"
            />
            <StatCard
              label="Total Subjects"
              value={resultsData.totalSubjects}
              icon={ClipboardList}
              tone="sky"
            />
            <StatCard
              label="Final Result"
              value={resultsData.result}
              icon={TrendingUp}
              tone={resultsData.result?.toUpperCase() === "PASS" ? "success" : "error"}
            />
          </div>

          {/* Subject-Wise Performance Visuals */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Chart: Left 2 cols */}
            <Card className="lg:col-span-2 border-navy-100 shadow-sm">
              <CardHeader className="border-b border-navy-100 pb-3">
                <CardTitle className="text-sm font-bold text-navy-900">
                  Subject-Wise Score Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis
                        dataKey="subject"
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        axisLine={false}
                        tickLine={false}
                        domain={[0, 100]}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 8,
                          border: "1px solid #cbd5e1",
                          fontSize: 12,
                        }}
                      />
                      <Bar
                        dataKey="marks"
                        fill="#1d4ed8"
                        radius={[6, 6, 0, 0]}
                        name="Obtained Marks"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="py-12 text-center text-xs text-slate-400">
                    No score chart data available.
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Grade Distribution: Right 1 col */}
            <Card className="border-navy-100 shadow-sm">
              <CardHeader className="border-b border-navy-100 pb-3">
                <CardTitle className="text-sm font-bold text-navy-900">
                  Grade Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-4">
                {resultsData.subjects && resultsData.subjects.length > 0 ? (
                  resultsData.subjects.map((m, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-lg bg-navy-50/60 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-navy-900 block">{m.subjectName}</span>
                        <span className="text-[11px] text-slate-500 font-mono">
                          {m.obtainedMarks} / {m.maximumMarks}
                        </span>
                      </div>
                      <Badge variant={gradeVariant(m.grade)} className="text-[10px] font-bold">
                        {m.grade}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">No grades recorded.</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Detailed Subject-Wise Marks Table */}
          <Card className="border-navy-100 shadow-sm overflow-hidden">
            <CardHeader className="border-b border-navy-100 pb-3 bg-navy-50/50">
              <CardTitle className="text-sm font-bold text-navy-900">
                Detailed Subject Scorecard
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-navy-50/80">
                  <TableRow>
                    <TableHead className="text-[11px] font-bold text-navy-900">Subject Name</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-right">Max Marks</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-right">Obtained Marks</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-right">Percentage</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-center">Grade</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-center">Result</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {resultsData.subjects && resultsData.subjects.length > 0 ? (
                    resultsData.subjects.map((sub, idx) => (
                      <TableRow key={idx} className="hover:bg-navy-50/40">
                        <TableCell className="font-semibold text-xs text-navy-900">
                          {sub.subjectName}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-right text-slate-500">
                          {sub.maximumMarks}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-right font-bold text-royal-700">
                          {sub.obtainedMarks}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-right font-semibold">
                          {sub.percentage != null ? `${sub.percentage}%` : "—"}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={gradeVariant(sub.grade)} className="text-[10px] font-bold">
                            {sub.grade || "—"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant={sub.result?.toUpperCase() === "PASS" ? "success" : "error"}
                            className="text-[10px] font-bold"
                          >
                            {sub.result || "—"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-xs text-slate-400">
                        No subject marks entered yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

import * as React from "react";
import {
  Users, GraduationCap, Briefcase, School, UserCheck, UserX, Wallet, CalendarClock,
  UserPlus, ReceiptText, BookPlus, Megaphone, CalendarCheck2, PartyPopper,
} from "lucide-react";
import { getStudentCount, getTeacherCount } from "@/services/api/admin";
import { resolveAdminSchoolId } from "@/services/teachers";
import { attendanceService, type AdminAttendanceSummaryData } from "@/services/attendance";
import { examsService } from "@/services/exams";
import { noticesService } from "@/services/notices";
import { employeesService } from "@/services/employees";
import { feesService } from "@/services/fees";
import type { ExamSchedule, Notice } from "@/types";
import { useClasses } from "@/hooks/useClasses";
import { useAuth } from "@/context/AuthContext";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { StatCard } from "@/components/shared/StatCard";
import { ChartCard, PageHeader } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  totalStudents, totalTeachers, totalEmployees, totalClasses,
  presentToday, absentToday, pendingFeesCount, upcomingExamsCount, classDistribution,
} from "@/data/stats";
import { fees as demoFees } from "@/data/fees";
import { weeklyAttendanceTrend, monthlyFeeCollection, examPerformance } from "@/data/attendance";
import { recentActivity } from "@/data/activity";
import { exams } from "@/data/exams";
import { notices } from "@/data/notices";
import { formatDate, formatCurrency } from "@/lib/utils";

const ACTIVITY_ICON: Record<string, React.ElementType> = {
  student: UserPlus,
  teacher: GraduationCap,
  fee: ReceiptText,
  homework: BookPlus,
  notice: Megaphone,
  attendance: CalendarCheck2,
};

const PIE_COLORS = ["#1e3a86", "#2451c9", "#46a1f5", "#dcaa2c", "#1f9d55", "#d97a15"];

function timeAgo(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const hours = Math.round(diffMs / 3600000);
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/**
 * Custom hook to animate numeric values smoothly from 0 (or previous) to target.
 * Uses requestAnimationFrame with a quartic ease-out deceleration curve.
 */
function useAnimatedNumber(target: number, duration: number = 1000): number {
  const [displayValue, setDisplayValue] = React.useState<number>(0);
  const currentRef = React.useRef<number>(0);
  const startTimestampRef = React.useRef<number | null>(null);
  const startValRef = React.useRef<number>(0);

  React.useEffect(() => {
    let animationFrameId: number;
    const startVal = currentRef.current;
    const diff = target - startVal;

    if (diff === 0) {
      setDisplayValue(target);
      currentRef.current = target;
      return;
    }

    startTimestampRef.current = null;
    startValRef.current = startVal;

    const animate = (timestamp: number) => {
      if (startTimestampRef.current === null) {
        startTimestampRef.current = timestamp;
      }
      const elapsed = timestamp - startTimestampRef.current;
      const progress = Math.min(elapsed / duration, 1);

      // Quartic ease-out curve: 1 - (1 - progress)^4
      const ease = 1 - Math.pow(1 - progress, 4);
      const nextValue = Math.round(startValRef.current + diff * ease);

      currentRef.current = nextValue;
      setDisplayValue(nextValue);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      } else {
        currentRef.current = target;
        setDisplayValue(target);
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [target, duration]);

  return displayValue;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const { classes: liveClasses } = useClasses();
  const [liveStudentCount, setLiveStudentCount] = React.useState<number | null>(null);
  const [liveTeacherCount, setLiveTeacherCount] = React.useState<number | null>(null);
  const [liveEmployeeCount, setLiveEmployeeCount] = React.useState<number | null>(null);
  const [liveTotalPending, setLiveTotalPending] = React.useState<number | null>(null);
  const [livePendingCount, setLivePendingCount] = React.useState<number | null>(null);
  const [liveAttendanceSummary, setLiveAttendanceSummary] = React.useState<AdminAttendanceSummaryData | null>(null);
  const [liveWeeklyTrend, setLiveWeeklyTrend] = React.useState<{ day: string; date?: string; present: number; absent: number }[]>([]);
  const [liveExams, setLiveExams] = React.useState<ExamSchedule[]>([]);
  const [liveNotices, setLiveNotices] = React.useState<Notice[]>([]);

  React.useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const schoolId = await resolveAdminSchoolId();
        if (schoolId) {
          // 1. Student count
          try {
            const res = await getStudentCount(schoolId);
            if (isMounted && res.data.success && res.data.data) {
              setLiveStudentCount(res.data.data.totalStudents);
            }
          } catch {
            // Fallback
          }

          // 2. Attendance summary
          try {
            const sumData = await attendanceService.getAdminSummary(schoolId);
            if (isMounted) setLiveAttendanceSummary(sumData);
          } catch {
            // Fallback
          }

          // 3. Weekly attendance
          try {
            const weeklyData = await attendanceService.getAdminWeekly(schoolId);
            if (isMounted && weeklyData.length > 0) {
              setLiveWeeklyTrend(
                weeklyData.map((w) => ({
                  day: w.day,
                  date: w.date,
                  present: w.totalPresent,
                  absent: w.totalAbsent,
                }))
              );
            }
          } catch {
            // Fallback
          }

          // 4. Exams
          try {
            const examsData = await examsService.getAdminExams(schoolId);
            if (isMounted) setLiveExams(examsData);
          } catch {
            // Fallback
          }

          // 5. Notices
          try {
            const noticesData = await noticesService.getAdminNotices(schoolId);
            if (isMounted) setLiveNotices(noticesData);
          } catch {
            // Fallback
          }

          // 6. Employees count
          try {
            const emps = await employeesService.list(schoolId);
            if (isMounted && Array.isArray(emps)) {
              setLiveEmployeeCount(emps.length);
            }
          } catch {
            // Fallback
          }

          // 7. Total Pending fees
          try {
            const feeRecords = await feesService.getAllFees(schoolId);
            if (isMounted && Array.isArray(feeRecords) && feeRecords.length > 0) {
              const pendingSum = feeRecords.reduce((sum, f) => sum + (Number(f.pending) || 0), 0);
              const countPending = feeRecords.filter(
                (f) =>
                  (Number(f.pending) || 0) > 0 ||
                  f.status?.toUpperCase() === "PENDING" ||
                  f.status?.toUpperCase() === "OVERDUE"
              ).length;
              setLiveTotalPending(pendingSum);
              setLivePendingCount(countPending);
            }
          } catch {
            // Fallback
          }
        }
      } catch {
        // Fallback
      }

      try {
        const teacherRes = await getTeacherCount();
        if (isMounted && teacherRes.data.success && typeof teacherRes.data.data === "number") {
          setLiveTeacherCount(teacherRes.data.data);
        }
      } catch {
        // Fallback to static count
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  React.useEffect(() => {
    const refreshNotices = async () => {
      try {
        const sId = await resolveAdminSchoolId();
        if (sId) {
          const data = await noticesService.getAdminNotices(sId);
          setLiveNotices(data);
        }
      } catch {
        // Fallback
      }
    };
    window.addEventListener("notices-updated", refreshNotices);
    return () => window.removeEventListener("notices-updated", refreshNotices);
  }, []);

  React.useEffect(() => {
    const refreshEmployees = async () => {
      try {
        const sId = await resolveAdminSchoolId();
        if (sId) {
          const emps = await employeesService.list(sId);
          setLiveEmployeeCount(emps.length);
        }
      } catch {
        // Fallback
      }
    };
    window.addEventListener("employees-updated", refreshEmployees);
    return () => window.removeEventListener("employees-updated", refreshEmployees);
  }, []);

  // Compute raw target values
  const rawStudentCount = liveStudentCount !== null ? liveStudentCount : totalStudents;
  const rawTeacherCount = liveTeacherCount !== null ? liveTeacherCount : totalTeachers;
  const rawEmployeeCount = liveEmployeeCount !== null ? liveEmployeeCount : totalEmployees;
  const rawClassCount = liveClasses.length > 0 ? liveClasses.length : totalClasses;
  const rawPresentCount = liveAttendanceSummary !== null ? liveAttendanceSummary.totalPresentToday : presentToday;
  const rawAbsentCount = liveAttendanceSummary !== null ? liveAttendanceSummary.totalAbsentToday : absentToday;

  const fallbackTotalPending = React.useMemo(() => {
    return demoFees.reduce((sum, f) => sum + (Number(f.pending) || 0), 0);
  }, []);
  const fallbackPendingCount = React.useMemo(() => {
    return demoFees.filter((f) => f.status === "Pending" || f.status === "Overdue").length;
  }, []);

  const rawTotalPending = liveTotalPending !== null ? liveTotalPending : fallbackTotalPending;
  const rawPendingCount = livePendingCount !== null ? livePendingCount : fallbackPendingCount;
  const rawExamsCount = liveExams.length > 0 ? liveExams.length : upcomingExamsCount;

  // Animate numeric statistics smoothly
  const animatedStudents = useAnimatedNumber(rawStudentCount);
  const animatedTeachers = useAnimatedNumber(rawTeacherCount);
  const animatedEmployees = useAnimatedNumber(rawEmployeeCount);
  const animatedClasses = useAnimatedNumber(rawClassCount);
  const animatedPresent = useAnimatedNumber(rawPresentCount);
  const animatedAbsent = useAnimatedNumber(rawAbsentCount);
  const animatedTotalPending = useAnimatedNumber(rawTotalPending);
  const animatedUpcomingExams = useAnimatedNumber(rawExamsCount);

  // Formatted displayed values
  const displayedStudentCount = animatedStudents.toLocaleString("en-IN");
  const displayedTeacherCount = animatedTeachers.toLocaleString("en-IN");
  const displayedEmployeeCount = animatedEmployees.toLocaleString("en-IN");
  const displayedClassCount = animatedClasses.toLocaleString("en-IN");
  const displayedPresent = animatedPresent.toLocaleString("en-IN");
  const displayedAbsent = animatedAbsent.toLocaleString("en-IN");
  const displayedTotalPending = formatCurrency(animatedTotalPending);
  const displayedUpcomingExamsCount = animatedUpcomingExams.toLocaleString("en-IN");

  const chartTrend = liveWeeklyTrend.length > 0 ? liveWeeklyTrend : weeklyAttendanceTrend;
  const displayedExams = liveExams.length > 0 ? liveExams : exams;
  const displayedNotices = liveNotices.length > 0 ? liveNotices : notices;

  const presentPercentage = liveAttendanceSummary
    ? Math.round(
        (liveAttendanceSummary.totalPresentToday /
          (liveAttendanceSummary.totalPresentToday + liveAttendanceSummary.totalAbsentToday || 1)) *
          100
      )
    : 93.1;

  const adminFirstName = user?.name ? user.name.split(" ")[0] : "Admin";
  const todayFormatted = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${adminFirstName}`}
        description={`Here's what's happening across the school today, ${todayFormatted}.`}
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Students" value={displayedStudentCount} icon={Users} tone="navy" trend={{ value: "4.2%", positive: true }} />
        <StatCard label="Total Teachers" value={displayedTeacherCount} icon={GraduationCap} tone="sky" trend={{ value: "2 new", positive: true }} />
        <StatCard label="Total Employees" value={displayedEmployeeCount} icon={Briefcase} tone="gold" />
        <StatCard label="Total Classes" value={displayedClassCount} icon={School} tone="navy" />
        <StatCard label="Present Today" value={displayedPresent} icon={UserCheck} tone="success" trend={{ value: `${presentPercentage}%`, positive: true }} />
        <StatCard label="Absent Today" value={displayedAbsent} icon={UserX} tone="error" />
        <StatCard label="Total Pending" value={displayedTotalPending} icon={Wallet} tone="warning" trend={{ value: `${rawPendingCount} dues`, positive: false }} />
        <StatCard label="Upcoming Exams" value={displayedUpcomingExamsCount} icon={CalendarClock} tone="sky" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartCard title="Weekly Attendance" description="Present vs. absent students, last 6 school days">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={chartTrend}>
              <defs>
                <linearGradient id="presentGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2451c9" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#2451c9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d7e0f4" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #d7e0f4", fontSize: 12 }} />
              <Area type="monotone" dataKey="present" stroke="#2451c9" strokeWidth={2} fill="url(#presentGrad)" name="Present" />
              <Line type="monotone" dataKey="absent" stroke="#d33a3a" strokeWidth={2} dot={false} name="Absent" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Monthly Fee Collection" description="Total fees collected per month (₹)">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={monthlyFeeCollection}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d7e0f4" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 12, fill: "#64748b" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
              />
              <Tooltip
                contentStyle={{ borderRadius: 10, border: "1px solid #d7e0f4", fontSize: 12 }}
                formatter={(v) => formatCurrency(Number(Array.isArray(v) ? v[0] : v))}
              />
              <Bar dataKey="collected" fill="#dcaa2c" radius={[6, 6, 0, 0]} name="Collected" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Student Distribution" description="Enrollment by class (5th–10th shown in detail)">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={classDistribution.slice(0, 8)}
                dataKey="students"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={2}
              >
                {classDistribution.slice(0, 8).map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #d7e0f4", fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Examination Performance" description="Average class score trend across recent exams">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={examPerformance}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d7e0f4" />
              <XAxis dataKey="exam" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} domain={[50, 90]} />
              <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #d7e0f4", fontSize: 12 }} />
              <Line type="monotone" dataKey="average" stroke="#1f9d55" strokeWidth={2.5} dot={{ r: 4 }} name="Average %" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            {recentActivity.map((a) => {
              const Icon = ACTIVITY_ICON[a.type];
              return (
                <div key={a.id} className="flex items-start gap-3 rounded-lg px-1 py-2.5 hover:bg-navy-50/60">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-50 text-navy-600">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-navy-800">{a.message}</p>
                    <p className="text-xs text-slate-400">{timeAgo(a.timestamp)}</p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upcoming</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                <CalendarClock className="h-3.5 w-3.5" /> Exams
              </p>
              <div className="space-y-2">
                {displayedExams.slice(0, 2).map((e) => (
                  <div key={e.id} className="flex items-center justify-between rounded-lg bg-navy-50/60 px-3 py-2">
                    <div>
                      <p className="text-sm font-medium text-navy-800">{e.subject}</p>
                      <p className="text-xs text-slate-500">{e.className} · {e.room}</p>
                    </div>
                    <Badge variant="sky">{formatDate(e.date, { day: "2-digit", month: "short" })}</Badge>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                <PartyPopper className="h-3.5 w-3.5" /> Events &amp; Notices
              </p>
              <div className="space-y-2">
                {displayedNotices.slice(0, 3).map((n) => (
                  <div key={n.id} className="flex items-center justify-between rounded-lg bg-navy-50/60 px-3 py-2">
                    <p className="truncate pr-2 text-sm font-medium text-navy-800">{n.title}</p>
                    <Badge variant={n.category === "Urgent" ? "error" : "gold"}>
                      {formatDate(n.date, { day: "2-digit", month: "short" })}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

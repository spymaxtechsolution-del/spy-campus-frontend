import * as React from "react";
import { CalendarCheck2, Users, UserCheck, UserX, Clock } from "lucide-react";
import { PageHeader } from "@/components/shared/Shared";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/DataControls";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useAuth } from "@/context/AuthContext";
import { resolveAdminSchoolId } from "@/services/teachers";
import { getStudentCount } from "@/services/api/admin";
import {
  attendanceService,
  type AdminAttendanceSummaryData,
  type AdminClassAttendanceItem,
  type AdminClassSnapshotData,
  type AdminWeeklyAttendanceItem,
} from "@/services/attendance";
import { weeklyAttendanceTrend as fallbackWeeklyTrend } from "@/data/attendance";
import { totalStudents as fallbackTotalStudents, presentToday as fallbackPresent, absentToday as fallbackAbsent } from "@/data/stats";

export default function AdminAttendancePage() {
  const { user } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [schoolId, setSchoolId] = React.useState<string>("");

  const [summary, setSummary] = React.useState<AdminAttendanceSummaryData | null>(null);
  const [totalStudentsCount, setTotalStudentsCount] = React.useState<number | null>(null);
  const [classesList, setClassesList] = React.useState<AdminClassAttendanceItem[]>([]);
  const [weeklyTrend, setWeeklyTrend] = React.useState<{ day: string; date?: string; present: number; absent: number }[]>([]);

  const [classFilter, setClassFilter] = React.useState("all");
  const [selectedSnapshot, setSelectedSnapshot] = React.useState<AdminClassSnapshotData | null>(null);
  const [snapshotLoading, setSnapshotLoading] = React.useState(false);

  React.useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const resolvedSchoolId = user?.schoolId || (await resolveAdminSchoolId());
        if (!isMounted) return;
        setSchoolId(resolvedSchoolId);

        if (resolvedSchoolId) {
          // 1. Attendance Summary
          try {
            const sumData = await attendanceService.getAdminSummary(resolvedSchoolId);
            if (isMounted) setSummary(sumData);
          } catch {
            // fallback
          }

          // 2. Student Count
          try {
            const countRes = await getStudentCount(resolvedSchoolId);
            if (isMounted && countRes.data.success && countRes.data.data) {
              setTotalStudentsCount(countRes.data.data.totalStudents);
            }
          } catch {
            // fallback
          }

          // 3. Class Attendance
          try {
            const classData = await attendanceService.getAdminClasses(resolvedSchoolId);
            if (isMounted) setClassesList(classData);
          } catch {
            // fallback
          }

          // 4. Weekly Attendance
          try {
            const weeklyData = await attendanceService.getAdminWeekly(resolvedSchoolId);
            if (isMounted && weeklyData.length > 0) {
              setWeeklyTrend(
                weeklyData.map((w) => ({
                  day: w.day,
                  date: w.date,
                  present: w.totalPresent,
                  absent: w.totalAbsent,
                }))
              );
            }
          } catch {
            // fallback
          }
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [user]);

  // Handle Class Snapshot fetch on selection
  React.useEffect(() => {
    if (classFilter === "all" || !schoolId) {
      setSelectedSnapshot(null);
      return;
    }

    let isMounted = true;
    setSnapshotLoading(true);
    (async () => {
      try {
        const snap = await attendanceService.getAdminSnapshot(classFilter, schoolId);
        if (isMounted) {
          setSelectedSnapshot(snap);
        }
      } catch {
        if (isMounted) {
          setSelectedSnapshot(null);
        }
      } finally {
        if (isMounted) setSnapshotLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [classFilter, schoolId]);

  // Stats values
  const displayedTotalStudents =
    totalStudentsCount !== null
      ? totalStudentsCount.toLocaleString("en-IN")
      : summary
      ? (summary.totalPresentToday + summary.totalAbsentToday + summary.totalLateToday).toLocaleString("en-IN")
      : fallbackTotalStudents.toLocaleString("en-IN");

  const displayedPresent =
    summary !== null ? summary.totalPresentToday.toLocaleString("en-IN") : fallbackPresent.toLocaleString("en-IN");
  const displayedAbsent =
    summary !== null ? summary.totalAbsentToday.toLocaleString("en-IN") : fallbackAbsent.toLocaleString("en-IN");
  const displayedLate = summary !== null ? summary.totalLateToday.toLocaleString("en-IN") : "0";

  // Chart data
  const chartData = weeklyTrend.length > 0 ? weeklyTrend : fallbackWeeklyTrend;

  // Available class names for filter
  const availableClassNames = React.useMemo(() => {
    const set = new Set<string>();
    classesList.forEach((c) => {
      if (c.class) set.add(c.class);
    });
    return Array.from(set);
  }, [classesList]);

  // Filtered classes for table and snapshot list
  const filteredClasses = React.useMemo(() => {
    if (classFilter === "all") return classesList;
    return classesList.filter((c) => c.class === classFilter);
  }, [classesList, classFilter]);

  return (
    <div>
      <PageHeader title="Attendance Overview" description="School-wide attendance summary." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Students" value={displayedTotalStudents} icon={Users} tone="navy" />
        <StatCard label="Present Today" value={displayedPresent} icon={UserCheck} tone="success" />
        <StatCard label="Absent Today" value={displayedAbsent} icon={UserX} tone="error" />
        <StatCard label="Late Arrivals" value={displayedLate} icon={Clock} tone="warning" />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Weekly Attendance Trend</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d7e0f4" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #d7e0f4", fontSize: 12 }} />
                <Bar dataKey="present" stackId="a" fill="#2451c9" radius={[0, 0, 0, 0]} name="Present" />
                <Bar dataKey="absent" stackId="a" fill="#d33a3a" radius={[6, 6, 0, 0]} name="Absent" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-col items-start gap-2">
            <CardTitle className="flex items-center gap-2">
              <CalendarCheck2 className="h-4 w-4 text-royal-600" /> Class-wise Snapshot
            </CardTitle>
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Select class" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {availableClassNames.map((cls) => (
                  <SelectItem key={cls} value={cls}>Class {cls}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardHeader>
          <CardContent className="max-h-[260px] space-y-2 overflow-y-auto scrollbar-thin">
            {snapshotLoading ? (
              <div className="space-y-2 p-2">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : selectedSnapshot ? (
              <div className="rounded-lg bg-navy-50/60 p-3 text-sm space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-navy-800">Class {selectedSnapshot.class}</span>
                  <StatusBadge status={selectedSnapshot.attendancePercentage >= 90 ? "Active" : selectedSnapshot.attendancePercentage >= 75 ? "Pending" : "Overdue"} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                  <div>Total Students: <span className="font-medium text-navy-900">{selectedSnapshot.totalStudents}</span></div>
                  <div>Present: <span className="font-medium text-success-600">{selectedSnapshot.totalPresent}</span></div>
                  <div>Attendance: <span className="font-semibold text-navy-900">{selectedSnapshot.attendancePercentage}%</span></div>
                </div>
              </div>
            ) : filteredClasses.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-400">No class attendance data available</p>
            ) : (
              filteredClasses.slice(0, 10).map((c) => (
                <div key={c.class} className="flex items-center justify-between rounded-lg bg-navy-50/60 px-3 py-2 text-sm">
                  <span className="font-medium text-navy-800">{c.class}</span>
                  <span className="text-slate-500">{c.present}/{c.totalStudents}</span>
                  <StatusBadge status={c.attendancePercentage >= 90 ? "Active" : c.attendancePercentage >= 75 ? "Pending" : "Overdue"} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader><CardTitle>Detailed Class Attendance</CardTitle></CardHeader>
        <CardContent className="pt-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Class</TableHead>
                <TableHead>Class Teacher</TableHead>
                <TableHead>Total Students</TableHead>
                <TableHead>Present</TableHead>
                <TableHead>Absent</TableHead>
                <TableHead>Attendance %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6}><Skeleton className="h-8 w-full" /></TableCell>
                  </TableRow>
                ))
              ) : filteredClasses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-xs text-slate-400 py-6">
                    No class attendance records found
                  </TableCell>
                </TableRow>
              ) : (
                filteredClasses.map((c) => (
                  <TableRow key={c.class}>
                    <TableCell className="font-medium text-navy-900">{c.class}</TableCell>
                    <TableCell>{c.classTeacher || "—"}</TableCell>
                    <TableCell>{c.totalStudents}</TableCell>
                    <TableCell className="text-success-600">{c.present}</TableCell>
                    <TableCell className="text-error-600">{c.absent}</TableCell>
                    <TableCell className="font-semibold">{c.attendancePercentage}%</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}


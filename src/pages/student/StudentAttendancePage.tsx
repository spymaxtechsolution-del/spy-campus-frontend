import * as React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { PageHeader } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { getStudentById } from "@/data/students";
import { weeklyAttendanceTrend } from "@/data/attendance";
import {
  attendanceService,
  resolveStudentSchoolId,
  resolveStudentId,
  type StudentAttendanceData,
} from "@/services/attendance";

export default function StudentAttendancePage() {
  const { user } = useAuth();
  const [attendance, setAttendance] = React.useState<StudentAttendanceData | null>(null);
  const [loading, setLoading] = React.useState(true);

  const student = getStudentById(user?.studentId ?? "");

  React.useEffect(() => {
    let isMounted = true;
    const schoolId = user?.schoolId || resolveStudentSchoolId();
    const studentId = user?.studentId || resolveStudentId();

    if (schoolId && studentId) {
      attendanceService
        .getStudent(schoolId, studentId)
        .then((data) => {
          if (isMounted) setAttendance(data);
        })
        .catch(() => {})
        .finally(() => {
          if (isMounted) setLoading(false);
        });
    } else {
      setLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, [user]);

  const totalDays = attendance ? attendance.totalAttendanceDays : 180;
  const presentDays = attendance ? attendance.presentDays : Math.round(((student?.attendancePercent ?? 100) / 100) * totalDays);
  const absentDays = attendance ? attendance.absentDays : totalDays - presentDays;
  const attendancePct = attendance ? attendance.attendancePercentage : (student?.attendancePercent ?? 100);

  const pieData = [
    { name: "Present", value: Math.max(0, presentDays) },
    { name: "Absent", value: Math.max(0, absentDays) },
  ];

  return (
    <div>
      <PageHeader title="My Attendance" description="Your attendance record for the current academic year." />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Overall Attendance</CardTitle>
            {attendance?.todayAttendance && (
              <Badge
                variant={
                  attendance.todayAttendance === "PRESENT"
                    ? "success"
                    : attendance.todayAttendance === "ABSENT"
                    ? "error"
                    : "warning"
                }
              >
                Today: {attendance.todayAttendance}
              </Badge>
            )}
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            {loading ? (
              <div className="flex flex-col items-center justify-center p-8 space-y-4">
                <Skeleton className="h-44 w-44 rounded-full" />
                <Skeleton className="h-8 w-48" />
              </div>
            ) : (
              <>
                <div className="relative h-48 w-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        innerRadius={65}
                        outerRadius={90}
                        startAngle={90}
                        endAngle={-270}
                        paddingAngle={2}
                      >
                        <Cell fill="#2451c9" />
                        <Cell fill="#e5e9f4" />
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <p className="font-display text-3xl font-bold text-navy-900">{attendancePct}%</p>
                    <p className="text-xs text-slate-500">Attendance</p>
                  </div>
                </div>
                <div className="mt-5 grid w-full grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-navy-50/60 py-2">
                    <p className="font-display font-bold text-navy-900">{totalDays}</p>
                    <p className="text-[11px] text-slate-500">Total Days</p>
                  </div>
                  <div className="rounded-lg bg-success-50 py-2">
                    <p className="font-display font-bold text-success-600">{presentDays}</p>
                    <p className="text-[11px] text-slate-500">Present</p>
                  </div>
                  <div className="rounded-lg bg-error-50 py-2">
                    <p className="font-display font-bold text-error-600">{absentDays}</p>
                    <p className="text-[11px] text-slate-500">Absent</p>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Weekly Trend</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={weeklyAttendanceTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#d7e0f4" />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #d7e0f4", fontSize: 12 }} />
                <Bar dataKey="present" fill="#2451c9" radius={[6, 6, 0, 0]} name="Present (School-wide)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

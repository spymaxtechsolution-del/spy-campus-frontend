import * as React from "react";
import { CalendarCheck, Check, X, Clock, Users, UserCheck, UserX, Percent } from "lucide-react";
import { PageHeader } from "@/components/shared/Shared";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { StatCard } from "@/components/shared/StatCard";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useTeacherStudents } from "@/context/TeacherStudentsContext";
import {
  attendanceService,
  resolveTeacherSchoolId,
  resolveTeacherId,
  type TeacherAttendanceSummaryData,
} from "@/services/attendance";
import { teachers } from "@/data/teachers";
import { classes } from "@/data/classes";
import { teacherSubjects } from "@/data/names";
import { useToast } from "@/components/ui/toast";
import type { AttendanceStatus } from "@/types";

export interface TeacherAttendanceRow {
  studentId: string;
  name: string;
  rollNo: number | string;
  status: AttendanceStatus;
}

const STATUS_OPTIONS: { value: AttendanceStatus; icon: React.ElementType; activeClass: string }[] = [
  { value: "Present", icon: Check, activeClass: "bg-success-500 text-white border-success-500" },
  { value: "Absent", icon: X, activeClass: "bg-error-500 text-white border-error-500" },
  { value: "Late", icon: Clock, activeClass: "bg-warning-500 text-white border-warning-500" },
];

export default function TeacherAttendancePage() {
  const { user } = useAuth();
  const { students: assignedStudents, loading } = useTeacherStudents();
  const teacher = teachers.find((t) => t.id === user?.teacherId) ?? teachers[0];
  const myClass = classes.find((c) => teacher.assignedClasses.includes(`${c.name}-${c.section}`)) ?? classes[0];

  const classDisplay = assignedStudents[0]?.classSection || `${myClass.name}-${myClass.section}`;
  const [date, setDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [subject, setSubject] = React.useState(teacher.subject);
  const [rows, setRows] = React.useState<TeacherAttendanceRow[]>([]);
  const [saving, setSaving] = React.useState(false);
  const [summary, setSummary] = React.useState<TeacherAttendanceSummaryData | null>(null);
  const { toast } = useToast();

  const schoolId = user?.schoolId || resolveTeacherSchoolId();
  const teacherId = user?.teacherId || resolveTeacherId();

  const fetchSummary = React.useCallback(async () => {
    if (!schoolId || !teacherId) return;
    try {
      const sum = await attendanceService.getTeacherSummary(schoolId, teacherId);
      setSummary(sum);
    } catch {
      // fallback
    }
  }, [schoolId, teacherId]);

  React.useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  React.useEffect(() => {
    if (assignedStudents.length > 0) {
      setRows(
        assignedStudents.map((s) => ({
          studentId: s.studentId,
          name: s.studentName,
          rollNo: s.rollNumber,
          status: "Present" as AttendanceStatus,
        }))
      );
    }
  }, [assignedStudents]);

  function setStatus(studentId: string, status: AttendanceStatus) {
    setRows((prev) => prev.map((r) => (r.studentId === studentId ? { ...r, status } : r)));
  }

  function markAllPresent() {
    setRows((prev) => prev.map((r) => ({ ...r, status: "Present" as AttendanceStatus })));
  }

  async function saveAttendance() {
    if (rows.length === 0) return;
    setSaving(true);
    try {
      let successCount = 0;
      let backendMessage = "Attendance marked/updated successfully";

      for (const r of rows) {
        const studentData = assignedStudents.find((s) => s.studentId === r.studentId);
        const studentClass = studentData?.classSection || classDisplay;
        const studentName = studentData?.studentName || r.name;
        const statusUpper = (r.status === "Present" ? "PRESENT" : r.status === "Absent" ? "ABSENT" : "LATE") as "PRESENT" | "ABSENT" | "LATE";

        try {
          const res = await attendanceService.markTeacher({
            schoolId,
            teacherId,
            studentId: r.studentId,
            class: studentClass,
            date,
            subject,
            studentName,
            status: statusUpper,
          });
          if (res) {
            successCount++;
          }
        } catch (err: any) {
          console.error("Failed marking attendance for", r.studentId, err);
        }
      }

      if (successCount > 0) {
        toast({
          title: "Attendance saved",
          description: backendMessage,
          variant: "success",
        });
        await fetchSummary();
      } else {
        toast({
          title: "Error",
          description: "Failed to mark attendance. Please check network or try again.",
          variant: "error",
        });
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to record attendance.";
      toast({ title: "Error", description: msg, variant: "error" });
    } finally {
      setSaving(false);
    }
  }

  const localPresent = rows.filter((r) => r.status === "Present").length;
  const localAbsent = rows.filter((r) => r.status === "Absent").length;
  const localPct = rows.length ? Math.round((localPresent / rows.length) * 100) : 0;

  const totalStudentsVal = summary ? summary.totalStudents : rows.length;
  const presentVal = summary ? summary.totalPresent : localPresent;
  const absentVal = summary ? summary.totalAbsent : localAbsent;
  const pctVal = summary ? `${summary.attendancePercentage}%` : `${localPct}%`;

  return (
    <div>
      <PageHeader title="Mark Attendance" description="Select class, section, date and subject, then mark each student." />

      <Card className="mb-5">
        <CardContent className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Class</label>
            <Select value={classDisplay} disabled>
              <SelectTrigger><SelectValue placeholder={classDisplay} /></SelectTrigger>
              <SelectContent><SelectItem value={classDisplay}>{classDisplay}</SelectItem></SelectContent>
            </Select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Date</label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Subject</label>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {teacherSubjects.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end gap-2">
            <Button variant="outline" className="flex-1" onClick={markAllPresent}>Mark All Present</Button>
          </div>
        </CardContent>
      </Card>

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Students" value={totalStudentsVal} icon={Users} tone="navy" />
        <StatCard label="Present" value={presentVal} icon={UserCheck} tone="success" />
        <StatCard label="Absent" value={absentVal} icon={UserX} tone="error" />
        <StatCard label="Attendance %" value={pctVal} icon={Percent} tone="sky" />
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-500">No assigned students found for attendance.</p>
          ) : (
            <div className="divide-y divide-navy-100">
              {rows.map((r) => (
                <div key={r.studentId} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-50 text-xs font-semibold text-navy-700">
                      {r.rollNo}
                    </span>
                    <div>
                      <p className="font-medium text-navy-900">{r.name}</p>
                      <p className="text-xs text-slate-400">{r.studentId}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {STATUS_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStatus(r.studentId, opt.value)}
                        className={cn(
                          "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                          r.status === opt.value ? opt.activeClass : "border-navy-200 bg-white text-slate-500 hover:bg-navy-50"
                        )}
                      >
                        <opt.icon className="h-3.5 w-3.5" /> {opt.value}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mt-5 flex justify-end">
        <Button variant="primary" size="lg" onClick={saveAttendance} disabled={rows.length === 0 || saving}>
          <CalendarCheck className="h-4 w-4" /> {saving ? "Saving..." : "Save Attendance"}
        </Button>
      </div>
    </div>
  );
}

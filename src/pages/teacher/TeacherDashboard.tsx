import * as React from "react";
import { Users, CalendarDays, UserCheck, UserX, BookOpen, CalendarClock } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/Shared";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/DataControls";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { useTeacherStudents } from "@/context/TeacherStudentsContext";
import { teachers } from "@/data/teachers";
import { classes } from "@/data/classes";
import { homework } from "@/data/homework";
import { exams } from "@/data/exams";
import { formatDate } from "@/lib/utils";
import type { ExamSchedule, HomeworkItem } from "@/types";
import { examsService } from "@/services/exams";
import { homeworkService } from "@/services/homework";
import { getTeacherProfile, type TeacherProfileResponseData } from "@/services/api/teacher";
import {
  attendanceService,
  resolveTeacherSchoolId,
  resolveTeacherId,
  type TeacherAttendanceSummaryData,
} from "@/services/attendance";

export default function TeacherDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { students: myStudents, loading } = useTeacherStudents();
  const [teacherProfile, setTeacherProfile] = React.useState<TeacherProfileResponseData | null>(null);
  const [summary, setSummary] = React.useState<TeacherAttendanceSummaryData | null>(null);
  const [teacherExams, setTeacherExams] = React.useState<ExamSchedule[]>([]);
  const [teacherHomework, setTeacherHomework] = React.useState<HomeworkItem[]>([]);

  const teacher = teachers.find((t) => t.id === user?.teacherId) ?? teachers[0];
  const myClass = classes.find((c) => teacher.assignedClasses.includes(`${c.name}-${c.section}`));
  const classDisplay = myStudents[0]?.classSection || (myClass ? `${myClass.name}-${myClass.section}` : "—");
  const fallbackHomework = homework.filter((h) => h.classId === myClass?.id && h.status === "Pending");
  const displayedHomework = teacherHomework.length > 0 ? teacherHomework : homework.filter((h) => h.classId === myClass?.id);
  const pendingHomework = teacherHomework.length > 0 ? teacherHomework.filter((h) => h.status === "Pending") : fallbackHomework;
  const fallbackExams = exams.filter((e) => e.classId === myClass?.id);
  const displayedExams = teacherExams.length > 0 ? teacherExams : fallbackExams;

  React.useEffect(() => {
    let isMounted = true;
    const schoolId = user?.schoolId || resolveTeacherSchoolId();
    const teacherId = user?.teacherId || resolveTeacherId();

    if (schoolId) {
      getTeacherProfile(schoolId)
        .then((res) => {
          if (isMounted && res.data?.success && res.data?.data) {
            setTeacherProfile(res.data.data);
          }
        })
        .catch(() => {});
    }
    if (schoolId && teacherId) {
      attendanceService
        .getTeacherSummary(schoolId, teacherId)
        .then((res) => {
          if (isMounted) setSummary(res);
        })
        .catch(() => {});

      examsService
        .getTeacherExams(schoolId, teacherId)
        .then((res) => {
          if (isMounted) setTeacherExams(res);
        })
        .catch(() => {});

      homeworkService
        .getTeacherHomework(schoolId, teacherId)
        .then((res) => {
          if (isMounted && res.length > 0) setTeacherHomework(res);
        })
        .catch(() => {});
    }
    return () => {
      isMounted = false;
    };
  }, [user]);

  React.useEffect(() => {
    const refreshData = () => {
      const schoolId = user?.schoolId || resolveTeacherSchoolId();
      const teacherId = user?.teacherId || resolveTeacherId();
      if (schoolId && teacherId) {
        examsService.getTeacherExams(schoolId, teacherId).then(setTeacherExams).catch(() => {});
        homeworkService.getTeacherHomework(schoolId, teacherId).then((res) => {
          if (res.length > 0) setTeacherHomework(res);
        }).catch(() => {});
      }
    };
    window.addEventListener("exams-updated", refreshData);
    window.addEventListener("homework-updated", refreshData);
    return () => {
      window.removeEventListener("exams-updated", refreshData);
      window.removeEventListener("homework-updated", refreshData);
    };
  }, [user]);

  const totalAssigned = summary ? summary.totalStudents : myStudents.length;
  const presentCount = summary ? summary.totalPresent : Math.round(myStudents.length * 0.91);
  const absentCount = summary ? summary.totalAbsent : Math.max(0, totalAssigned - presentCount);

  const teacherName = teacherProfile?.name || user?.name || teacher.name;
  const teacherFirstName = teacherName.split(" ")[0];
  const teacherSubject = teacherProfile?.subject || teacher.subject;
  const teacherClass = teacherProfile?.assignClass || classDisplay;

  return (
    <div>
      <PageHeader
        title={`Welcome, ${teacherFirstName}`}
        description={`Class Teacher, ${teacherClass}${teacherSubject ? ` · ${teacherSubject}` : ""}`}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Assigned Students" value={totalAssigned} icon={Users} tone="navy" />
        <StatCard label="Today's Classes" value={5} icon={CalendarDays} tone="sky" />
        <StatCard label="Present Students" value={presentCount} icon={UserCheck} tone="success" />
        <StatCard label="Absent Students" value={absentCount} icon={UserX} tone="error" />
        <StatCard label="Pending Homework" value={pendingHomework.length} icon={BookOpen} tone="warning" />
        <StatCard label="Upcoming Exams" value={displayedExams.length} icon={CalendarClock} tone="gold" />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="items-center justify-between">
            <CardTitle>My Students</CardTitle>
            <Button variant="outline" size="sm" onClick={() => navigate("/teacher/students")}>View All</Button>
          </CardHeader>
          <CardContent className="pt-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Roll No.</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Attendance</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={4}><Skeleton className="h-8 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : myStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-xs text-slate-400 py-6">
                      No assigned students found
                    </TableCell>
                  </TableRow>
                ) : (
                  myStudents.slice(0, 6).map((s) => (
                    <TableRow key={s.studentId}>
                      <TableCell>{s.rollNumber}</TableCell>
                      <TableCell className="font-medium text-navy-900">{s.studentName}</TableCell>
                      <TableCell>100%</TableCell>
                      <TableCell><StatusBadge status="Active" /></TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Upcoming Exams</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {displayedExams.slice(0, 4).map((e) => (
              <div key={e.id} className="flex items-center justify-between rounded-lg bg-navy-50/60 px-3 py-2">
                <div>
                  <p className="text-sm font-medium text-navy-800">{e.subject}</p>
                  <p className="text-xs text-slate-500">{e.room}</p>
                </div>
                <Badge variant="sky">{formatDate(e.date, { day: "2-digit", month: "short" })}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

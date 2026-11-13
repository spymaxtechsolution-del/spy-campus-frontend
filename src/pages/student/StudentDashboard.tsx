import * as React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { CalendarClock, BookOpen, Megaphone, Receipt, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/DataControls";
import { StudentAvatar } from "@/components/profile/StudentAvatar";
import { useAuth } from "@/context/AuthContext";
import { getStudentById, students } from "@/data/students";
import { demoStudent } from "@/data/demo-users";
import { getHomeworkForClass } from "@/data/homework";
import { notices } from "@/data/notices";
import { exams } from "@/data/exams";
import { getFeeForStudent, fees } from "@/data/fees";
import { formatDate, formatCurrency } from "@/lib/utils";
import type { ExamSchedule, Notice, HomeworkItem } from "@/types";
import { examsService } from "@/services/exams";
import { noticesService } from "@/services/notices";
import { feesService, type StudentFeeDetailsData } from "@/services/fees";
import { homeworkService } from "@/services/homework";
import { getStudentProfile, type StudentProfileData } from "@/services/api/student";
import {
  attendanceService,
  resolveStudentSchoolId,
  resolveStudentId,
  type StudentAttendanceData,
} from "@/services/attendance";

export default function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = React.useState<StudentProfileData | null>(null);
  const [attendance, setAttendance] = React.useState<StudentAttendanceData | null>(null);
  const [liveExams, setLiveExams] = React.useState<ExamSchedule[]>([]);
  const [liveNotices, setLiveNotices] = React.useState<Notice[]>([]);
  const [liveHomework, setLiveHomework] = React.useState<HomeworkItem[]>([]);

  const student = (user?.studentId ? getStudentById(user.studentId) : null) || demoStudent || students[0];
  const fallbackHomework = getHomeworkForClass(student?.classId, student?.className, student?.section);
  const displayedHomework = liveHomework.length > 0 ? liveHomework : fallbackHomework;
  const todayHomework = displayedHomework.slice(0, 2);
  const pendingHomework = displayedHomework.filter((h) => h.status === "Pending");
  const completedHomework = displayedHomework.filter((h) => h.status === "Completed");
  const fallbackNotices = notices.filter((n) => n.targetAudience === "Everyone" || n.targetAudience === "Students").slice(0, 4);
  const displayedNotices = liveNotices.length > 0 ? liveNotices.slice(0, 4) : fallbackNotices;
  const fallbackExams = exams.filter((e) => e.classId === student.classId);
  const displayedExams = liveExams.length > 0 ? liveExams : fallbackExams;
  const feeRecord = getFeeForStudent(student.id) || fees[0];

  React.useEffect(() => {
    let isMounted = true;
    getStudentProfile()
      .then((res) => {
        if (isMounted && res.data?.success && res.data?.data) {
          setProfile(res.data.data);
        }
      })
      .catch(() => {});
    const schoolId = user?.schoolId || resolveStudentSchoolId();
    const studentId = user?.studentId || resolveStudentId();
    if (schoolId && studentId) {
      attendanceService
        .getStudent(schoolId, studentId)
        .then((data) => {
          if (isMounted) setAttendance(data);
        })
        .catch(() => {});

      examsService
        .getStudentExams(schoolId, studentId)
        .then((data) => {
          if (isMounted) setLiveExams(data);
        })
        .catch(() => {});

      noticesService
        .getStudentNotices(schoolId, studentId)
        .then((data) => {
          if (isMounted) setLiveNotices(data);
        })
        .catch(() => {});

      homeworkService
        .getStudentHomework(schoolId, studentId)
        .then((data) => {
          if (isMounted && data.length > 0) setLiveHomework(data);
        })
        .catch(() => {});
    }
    return () => {
      isMounted = false;
    };
  }, [user]);

  React.useEffect(() => {
    const refreshStudentData = () => {
      const schoolId = user?.schoolId || resolveStudentSchoolId();
      const studentId = user?.studentId || resolveStudentId();
      if (schoolId && studentId) {
        examsService.getStudentExams(schoolId, studentId).then(setLiveExams).catch(() => {});
        noticesService.getStudentNotices(schoolId, studentId).then(setLiveNotices).catch(() => {});
        homeworkService.getStudentHomework(schoolId, studentId).then((data) => {
          if (data.length > 0) setLiveHomework(data);
        }).catch(() => {});
      }
    };
    window.addEventListener("exams-updated", refreshStudentData);
    window.addEventListener("notices-updated", refreshStudentData);
    window.addEventListener("homework-updated", refreshStudentData);
    return () => {
      window.removeEventListener("exams-updated", refreshStudentData);
      window.removeEventListener("notices-updated", refreshStudentData);
      window.removeEventListener("homework-updated", refreshStudentData);
    };
  }, [user]);

  const [feeData, setFeeData] = React.useState<StudentFeeDetailsData | null>(null);
  const [isFeeLoading, setIsFeeLoading] = React.useState<boolean>(false);

  React.useEffect(() => {
    let isMounted = true;
    async function loadFeeData() {
      const schoolId = user?.schoolId || resolveStudentSchoolId() || "SCH000001";
      setIsFeeLoading(true);
      try {
        const data = await feesService.getStudentFees(schoolId);
        if (isMounted) {
          setFeeData(data);
        }
      } catch (err) {
        console.warn("Failed to fetch live student fee data:", err);
      } finally {
        if (isMounted) {
          setIsFeeLoading(false);
        }
      }
    }
    loadFeeData();
    const handleFeeUpdate = () => {
      loadFeeData();
    };
    window.addEventListener("fees-updated", handleFeeUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener("fees-updated", handleFeeUpdate);
    };
  }, [user]);

  const totalDays = attendance ? attendance.totalAttendanceDays : 180;
  const presentDays = attendance ? attendance.presentDays : Math.round((student.attendancePercent / 100) * totalDays);
  const absentDays = attendance ? attendance.absentDays : totalDays - presentDays;
  const attendancePct = attendance ? attendance.attendancePercentage : student.attendancePercent;
  const pieData = [
    { name: "Present", value: Math.max(0, presentDays) },
    { name: "Absent", value: Math.max(0, absentDays) },
  ];

  const totalFeeAmount = feeData ? feeData.totalFees : feeRecord ? (feeRecord.totalFee ?? (feeRecord as any).total) : 42000;
  const paidAmount = feeData ? feeData.totalPaid : feeRecord ? feeRecord.paid : 34000;
  const pendingDues = feeData ? feeData.totalPending : feeRecord ? feeRecord.pending : 8000;
  const effectiveFeeStatus = feeData ? feeData.status : feeRecord?.status || "Partial";

  const studentDisplayName = profile?.studentName || user?.name || student.name;
  const studentFirstName = studentDisplayName.split(" ")[0];
  const studentClassDisplay = profile?.classSection
    ? `Class ${profile.classSection}`
    : `Class ${student.className}-${student.section}`;
  const studentRollNo = profile?.rollNumber || student.rollNo;
  const studentAdmissionNo = profile?.admissionNumber || profile?.studentId || user?.studentId || student.admissionNo;

  return (
    <div>
      <PageHeader title={`Welcome, ${studentFirstName}`} description={`${studentClassDisplay} · Roll No. ${studentRollNo}`} />

      {/* Row 1: Student Profile Card & Fee Status Card */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Student Profile Card (lg:col-span-1) */}
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center p-6 text-center">
            <StudentAvatar
              studentId={user?.studentId || studentAdmissionNo}
              studentName={studentDisplayName}
              className="h-16 w-16 text-lg border-2 border-white shadow-md"
            />
            <p className="mt-3 font-display font-semibold text-navy-900">{studentDisplayName}</p>
            <p className="text-xs text-slate-500">{studentAdmissionNo}</p>
            <div className="mt-3 flex gap-2">
              <Badge variant="sky">{studentClassDisplay}</Badge>
              <Badge variant="gold">Roll {studentRollNo}</Badge>
            </div>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate("/student/profile")}>
              View Full Profile
            </Button>
          </CardContent>
        </Card>

        {/* Fee Status Card (lg:col-span-2) */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-royal-600" /> Fee Status
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Current academic session fee summary and dues status
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate("/student/fees")}>
              View Fee Details
            </Button>
          </CardHeader>
          <CardContent>
            {isFeeLoading && !feeData ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Loading fee summary...
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-sky-100 bg-sky-50/40 p-4">
                  <p className="text-xs text-slate-500">Total Fees</p>
                  <p className="mt-1 font-display text-xl font-bold text-navy-900">
                    {formatCurrency(totalFeeAmount)}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700">
                    Academic Year
                  </span>
                </div>
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4">
                  <p className="text-xs text-slate-500">Paid Amount</p>
                  <p className="mt-1 font-display text-xl font-bold text-emerald-700">
                    {formatCurrency(paidAmount)}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Verified
                  </span>
                </div>
                <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-4">
                  <p className="text-xs text-slate-500">Pending Dues</p>
                  <p className="mt-1 font-display text-xl font-bold text-amber-800">
                    {formatCurrency(pendingDues)}
                  </p>
                  <Badge
                    variant={
                      effectiveFeeStatus.toLowerCase() === "paid"
                        ? "success"
                        : effectiveFeeStatus.toLowerCase() === "overdue"
                        ? "error"
                        : "warning"
                    }
                    className="mt-2 text-[10px]"
                  >
                    Status: {effectiveFeeStatus}
                  </Badge>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Attendance Overview Card */}
      <Card className="mt-5">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Attendance Overview</CardTitle>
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
        <CardContent className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative h-40 w-40 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" innerRadius={55} outerRadius={75} startAngle={90} endAngle={-270} paddingAngle={2}>
                  <Cell fill="#2451c9" />
                  <Cell fill="#e5e9f4" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="font-display text-2xl font-bold text-navy-900">{attendancePct}%</p>
              <p className="text-[11px] text-slate-500">Attendance</p>
            </div>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Total School Days" value={totalDays} />
            <Stat label="Present Days" value={presentDays} tone="success" />
            <Stat label="Absent Days" value={absentDays} tone="error" />
            <Stat label="Attendance" value={`${attendancePct}%`} tone="sky" />
          </div>
        </CardContent>
      </Card>

      {/* Row 3: Others - Homework, Notice Board, Upcoming Exams */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-royal-600" /> Homework</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Pending: <b className="text-warning-600">{pendingHomework.length}</b></span>
              <span>Completed: <b className="text-success-600">{completedHomework.length}</b></span>
            </div>
            {todayHomework.map((h) => (
              <div key={h.id} className="rounded-lg bg-navy-50/60 px-3 py-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-navy-800">{h.title}</p>
                  <StatusBadge status={h.status} />
                </div>
                <p className="text-xs text-slate-500">{h.subject} · Due {formatDate(h.dueDate)}</p>
              </div>
            ))}
            <Button variant="ghost" size="sm" className="w-full" onClick={() => navigate("/student/homework")}>View All Homework</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Megaphone className="h-4 w-4 text-royal-600" /> Notice Board</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {displayedNotices.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">No notices found</p>
            ) : (
              displayedNotices.map((n) => (
                <div key={n.id} className="rounded-lg bg-navy-50/60 px-3 py-2">
                  <p className="truncate text-sm font-medium text-navy-800">{n.title}</p>
                  <p className="text-xs text-slate-400">{formatDate(n.date)}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><CalendarClock className="h-4 w-4 text-royal-600" /> Upcoming Exams</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {displayedExams.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">No upcoming exams</p>
            ) : (
              displayedExams.slice(0, 4).map((e) => (
                <div key={e.id} className="flex items-center justify-between rounded-lg bg-navy-50/60 px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-navy-800">{e.subject}</p>
                    <p className="text-xs text-slate-500">{e.room} · {e.time}</p>
                  </div>
                  <Badge variant="sky">{formatDate(e.date, { day: "2-digit", month: "short" })}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value, tone = "navy" }: { label: string; value: string | number; tone?: "navy" | "success" | "error" | "sky" }) {
  const toneClass = {
    navy: "text-navy-900", success: "text-success-600", error: "text-error-600", sky: "text-sky-500",
  }[tone];
  return (
    <div className="rounded-lg bg-navy-50/60 px-3 py-2.5">
      <p className={`font-display text-lg font-bold ${toneClass}`}>{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}

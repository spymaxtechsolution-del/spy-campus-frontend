import * as React from "react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { CalendarClock, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { teachers } from "@/data/teachers";
import { classes } from "@/data/classes";
import { getStoredExams } from "@/data/exams";
import { Skeleton } from "@/components/ui/skeleton";
import { examsService } from "@/services/exams";
import { formatDate } from "@/lib/utils";
import type { ExamSchedule } from "@/types";

export default function TeacherExamsPage() {
  const { user } = useAuth();
  const teacher = teachers.find((t) => t.id === user?.teacherId) ?? teachers[0];
  const myClass = classes.find((c) => teacher.assignedClasses.includes(`${c.name}-${c.section}`)) ?? classes[0];

  const [loading, setLoading] = React.useState(true);
  const [examList, setExamList] = React.useState<ExamSchedule[]>([]);
  const [isFromApi, setIsFromApi] = React.useState(false);

  const fetchExams = React.useCallback(async () => {
    try {
      setLoading(true);
      const data = await examsService.getTeacherExams(user?.schoolId, user?.teacherId);
      setExamList(data);
      setIsFromApi(true);
    } catch (err) {
      console.warn("Failed to fetch teacher exams from API, using fallback:", err);
      setExamList(getStoredExams());
      setIsFromApi(false);
    } finally {
      setLoading(false);
    }
  }, [user?.schoolId, user?.teacherId]);

  React.useEffect(() => {
    fetchExams();
    const refresh = () => {
      fetchExams();
    };
    window.addEventListener("exams-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("exams-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [fetchExams]);

  const myExams = React.useMemo(() => {
    if (isFromApi) return examList;
    return examList.filter(
      (e) =>
        e.classId === myClass.id ||
        e.className === `${myClass.name}-${myClass.section}` ||
        (e.assignedTeacher && e.assignedTeacher.toLowerCase() === teacher.name.toLowerCase())
    );
  }, [isFromApi, examList, myClass, teacher.name]);

  return (
    <div>
      <PageHeader
        title="Examinations"
        description={`Exam schedule and invigilation duties for Class ${myClass.name}-${myClass.section}.`}
      />
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : myExams.length === 0 ? (
            <div className="p-8">
              <EmptyState icon={CalendarClock} title="No exams scheduled" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Exam</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Room</TableHead>
                    <TableHead>Assigned Teacher</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {myExams.map((e) => (
                    <TableRow key={e.id}>
                      <TableCell className="font-medium text-navy-900">{e.examName}</TableCell>
                      <TableCell>{e.subject}</TableCell>
                      <TableCell>{formatDate(e.date)}</TableCell>
                      <TableCell>{e.time}</TableCell>
                      <TableCell>{e.room}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-navy-900">
                          <User className="h-3.5 w-3.5 text-royal-600" />
                          <span>{e.assignedTeacher || "Anita Bose"}</span>
                        </div>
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
  );
}

import * as React from "react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarClock, Clock, MapPin, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getStudentById, students } from "@/data/students";
import { getStoredExams } from "@/data/exams";
import { formatDate } from "@/lib/utils";
import type { ExamSchedule } from "@/types";
import { examsService } from "@/services/exams";

export default function StudentExamsPage() {
  const { user } = useAuth();
  const student = getStudentById(user?.studentId ?? "") ?? students[0];
  const [loading, setLoading] = React.useState(true);
  const [examList, setExamList] = React.useState<ExamSchedule[]>([]);
  const [isFromApi, setIsFromApi] = React.useState(false);

  const fetchExams = React.useCallback(async () => {
    try {
      setLoading(true);
      const data = await examsService.getStudentExams(user?.schoolId, user?.studentId);
      setExamList(data);
      setIsFromApi(true);
    } catch (err) {
      console.warn("Failed to fetch student exams from API, using fallback:", err);
      setExamList(getStoredExams());
      setIsFromApi(false);
    } finally {
      setLoading(false);
    }
  }, [user?.schoolId, user?.studentId]);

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
    const matched = examList.filter(
      (e) =>
        e.classId === student.classId ||
        e.className === `${student.className}-${student.section}` ||
        e.className.startsWith(student.className)
    );
    return matched.length > 0 ? matched : examList;
  }, [isFromApi, examList, student.classId, student.className, student.section]);

  return (
    <div>
      <PageHeader
        title="Examinations"
        description={`Upcoming exam schedule for Class ${student.className}-${student.section}.`}
      />
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="border-navy-100 p-5">
              <Skeleton className="h-5 w-24 mb-3" />
              <Skeleton className="h-6 w-3/4 mb-4" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </Card>
          ))}
        </div>
      ) : myExams.length === 0 ? (
        <EmptyState icon={CalendarClock} title="No exams scheduled" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {myExams.map((e) => (
            <Card key={e.id} className="border-navy-100 hover:shadow-card-hover transition-all">
              <CardContent className="p-5">
                <Badge variant="sky">{e.examName}</Badge>
                <p className="mt-3 font-display text-lg font-semibold text-navy-900">{e.subject}</p>
                <div className="mt-3 space-y-1.5 text-sm text-slate-500">
                  <p className="flex items-center gap-1.5">
                    <CalendarClock className="h-3.5 w-3.5 text-slate-400" /> {formatDate(e.date)}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-slate-400" /> {e.time}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" /> {e.room}
                  </p>
                  {e.assignedTeacher && (
                    <p className="flex items-center gap-1.5 text-navy-800 font-medium pt-1 border-t border-navy-50">
                      <User className="h-3.5 w-3.5 text-royal-600" /> Invigilator: {e.assignedTeacher}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

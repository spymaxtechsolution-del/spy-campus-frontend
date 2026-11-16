import * as React from "react";
import { Calendar, Paperclip, BookOpen, Clock, CheckCircle2 } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/DataControls";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAuth } from "@/context/AuthContext";
import { getStudentById, students } from "@/data/students";
import { demoStudent } from "@/data/demo-users";
import { getHomeworkForClass, updateHomework } from "@/data/homework";
import { formatDate } from "@/lib/utils";
import { HomeworkDetailsModal } from "@/components/homework/HomeworkDetailsModal";
import { useToast } from "@/components/ui/toast";
import {
  homeworkService,
  resolveStudentSchoolId,
  resolveStudentId,
} from "@/services/homework";
import type { HomeworkItem } from "@/types";

const PRIORITY_VARIANT = { High: "error", Medium: "warning", Low: "sky" } as const;

export default function StudentHomeworkPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const student = React.useMemo(() => {
    return (
      (user?.studentId ? getStudentById(user.studentId) : null) ||
      demoStudent ||
      students[0] || {
        id: "STU001",
        name: user?.name || "Demo Student",
        className: "8",
        section: "A",
        classId: "CLS018",
        admissionNo: "ADM2001",
        rollNo: 1,
        attendancePercent: 92,
      }
    );
  }, [user]);

  const [items, setItems] = React.useState<HomeworkItem[]>(() =>
    getHomeworkForClass(student?.classId, student?.className, student?.section)
  );
  const [selected, setSelected] = React.useState<HomeworkItem | null>(null);

  React.useEffect(() => {
    let isMounted = true;
    const fetchHomework = async () => {
      const sId = user?.schoolId || resolveStudentSchoolId();
      const stId = user?.studentId || resolveStudentId();
      if (sId && stId) {
        try {
          const data = await homeworkService.getStudentHomework(sId, stId);
          if (isMounted && data.length > 0) {
            setItems(data);
            return;
          }
        } catch {
          // Fall back to local
        }
      }
      if (isMounted) {
        setItems(getHomeworkForClass(student?.classId, student?.className, student?.section));
      }
    };

    fetchHomework();

    const handleUpdate = () => {
      fetchHomework();
    };

    window.addEventListener("homework-updated", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener("homework-updated", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, [user?.schoolId, user?.studentId, student?.classId, student?.className, student?.section]);

  function handleToggleStatus(id: string) {
    setItems((prev) =>
      prev.map((h) => {
        if (h.id === id) {
          const nextStatus: HomeworkItem["status"] = h.status === "Pending" ? "Completed" : "Pending";
          const updated: HomeworkItem = { ...h, status: nextStatus };
          updateHomework(updated);
          if (selected?.id === id) {
            setSelected(updated);
          }
          toast({
            title: nextStatus === "Completed" ? "Marked as Completed" : "Marked as Pending",
            description: h.title,
            variant: "success",
          });
          return updated;
        }
        return h;
      })
    );
  }

  const { pending, completed, dueSoon } = React.useMemo(() => {
    const pend = items.filter((h) => h.status === "Pending");
    const comp = items.filter((h) => h.status === "Completed");
    const now = Date.now();
    const soon = pend.filter((h) => {
      const dueTime = new Date(h.dueDate).getTime();
      return dueTime - now > 0 && dueTime - now < 3 * 86400000;
    });
    return { pending: pend, completed: comp, dueSoon: soon };
  }, [items]);

  function renderGrid(homeworkList: HomeworkItem[]) {
    if (homeworkList.length === 0) {
      return (
        <EmptyState
          icon={BookOpen}
          title="No homework assignments"
          description="There are currently no assignments in this category."
        />
      );
    }
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {homeworkList.map((h) => (
          <Card
            key={h.id}
            className="cursor-pointer border-navy-100 transition-all hover:border-royal-400 hover:shadow-card-hover"
            onClick={() => setSelected(h)}
          >
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-2">
                <Badge variant={PRIORITY_VARIANT[h.priority]}>{h.priority}</Badge>
                <StatusBadge status={h.status} />
              </div>
              <p className="mt-3 font-display font-semibold text-navy-900 line-clamp-1">{h.title}</p>
              <p className="text-xs text-slate-500">
                {h.subject} · {h.teacherName}
              </p>
              <p className="mt-2 line-clamp-2 text-sm text-slate-600 leading-relaxed">
                {h.description}
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-navy-50 pt-2.5 text-xs text-slate-400">
                <span className="flex items-center gap-1 font-medium text-slate-600">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" /> Due {formatDate(h.dueDate)}
                </span>
                {h.attachmentName ? (
                  <span className="flex items-center gap-1 rounded bg-navy-50 px-1.5 py-0.5 text-navy-600">
                    <Paperclip className="h-3 w-3" /> Attached
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">Class {h.className}-{h.section}</span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Homework"
        description={`Assignments, due dates, and submissions for Class ${student.className}-${student.section}.`}
      />

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList className="w-full sm:w-auto overflow-x-auto">
          <TabsTrigger value="all">All ({items.length})</TabsTrigger>
          <TabsTrigger value="pending">
            Pending ({pending.length})
          </TabsTrigger>
          <TabsTrigger value="due-soon">
            <Clock className="mr-1.5 h-3.5 w-3.5" /> Due Soon ({dueSoon.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-emerald-500" /> Completed ({completed.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="all">{renderGrid(items)}</TabsContent>
        <TabsContent value="pending">{renderGrid(pending)}</TabsContent>
        <TabsContent value="due-soon">{renderGrid(dueSoon)}</TabsContent>
        <TabsContent value="completed">{renderGrid(completed)}</TabsContent>
      </Tabs>

      <HomeworkDetailsModal
        homework={selected}
        open={Boolean(selected)}
        onOpenChange={(v) => !v && setSelected(null)}
        onToggleStatus={handleToggleStatus}
      />
    </div>
  );
}

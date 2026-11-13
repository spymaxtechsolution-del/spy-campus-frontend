import * as React from "react";
import {
  CalendarClock,
  Plus,
  Trash2,
  Clock,
  User,
  School,
  BookOpen,
  Calendar,
  Building,
  CheckCircle2,
} from "lucide-react";
import { PageHeader, EmptyState, ConfirmDialog } from "@/components/shared/Shared";
import { SearchBar } from "@/components/shared/DataControls";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/AuthContext";
import { examsService } from "@/services/exams";
import { teachersService, resolveAdminSchoolId } from "@/services/teachers";
import { classes } from "@/data/classes";
import { useClasses } from "@/hooks/useClasses";
import { teachers as fallbackTeachers } from "@/data/teachers";
import { formatDate } from "@/lib/utils";
import type { ExamSchedule, Teacher } from "@/types";

const COMMON_SUBJECTS = [
  "Mathematics",
  "Science",
  "English",
  "Social Studies",
  "Hindi",
  "Physics",
  "Chemistry",
  "Biology",
  "Computer Science",
  "Economics",
  "History",
  "Geography",
];

const EXAM_PRESETS = [
  "Mid-Term Examination",
  "Final Term Examination",
  "Unit Test 1",
  "Unit Test 2",
  "Quarterly Examination",
  "Pre-Board Examination",
];

function to12h(timeStr: string): string {
  if (!timeStr) return "";
  if (timeStr.includes("AM") || timeStr.includes("PM")) return timeStr;
  const [h, m] = timeStr.split(":");
  const hour = parseInt(h, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const h12 = hour % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${m} ${ampm}`;
}

export default function ExaminationsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [resolvedSchoolId, setResolvedSchoolId] = React.useState<string>(user?.schoolId || "");

  React.useEffect(() => {
    let active = true;
    if (!user?.schoolId) {
      resolveAdminSchoolId().then((id) => {
        if (active && id) setResolvedSchoolId(id);
      });
    }
    return () => {
      active = false;
    };
  }, [user?.schoolId]);

  const { classes: apiClasses } = useClasses({ schoolId: resolvedSchoolId || undefined });
  const availableClasses = React.useMemo(() => {
    return apiClasses.length > 0
      ? apiClasses.map((c) => ({
          id: c.classId,
          name: c.className,
          section: c.section,
        }))
      : classes;
  }, [apiClasses]);

  const [examList, setExamList] = React.useState<ExamSchedule[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [teachersList, setTeachersList] = React.useState<Teacher[]>([]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [classFilter, setClassFilter] = React.useState("all");

  // Modal & form state
  const [scheduleOpen, setScheduleOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  // Delete modal state
  const [deleteTarget, setDeleteTarget] = React.useState<{ id: string; subject: string } | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const initialClassName = classes[0] ? `${classes[0].name}-${classes[0].section}` : "6-B";

  const [formData, setFormData] = React.useState({
    examName: "Mid-Term Examination",
    subject: "",
    className: initialClassName,
    date: "",
    startTime: "09:30",
    endTime: "12:30",
    room: "",
    assignedTeacherId: "",
  });

  // Fetch teachers for dropdown
  React.useEffect(() => {
    let isMounted = true;
    teachersService
      .list()
      .then((data) => {
        if (isMounted && data && data.length > 0) {
          setTeachersList(data);
          setFormData((prev) => ({
            ...prev,
            assignedTeacherId: prev.assignedTeacherId || data[0]?.id || "",
          }));
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const availableTeachers = teachersList.length > 0 ? teachersList : fallbackTeachers;

  // Set default teacher ID once available
  React.useEffect(() => {
    if (!formData.assignedTeacherId && availableTeachers.length > 0) {
      setFormData((prev) => ({
        ...prev,
        assignedTeacherId: availableTeachers[0]?.id || "",
      }));
    }
  }, [availableTeachers, formData.assignedTeacherId]);

  // Fetch exams from real API
  const fetchExams = React.useCallback(async () => {
    try {
      const sId = user?.schoolId || (await resolveAdminSchoolId());
      if (sId) {
        const data = await examsService.getAdminExams(sId);
        setExamList(data);
      }
    } catch {
      // fallback
    } finally {
      setLoading(false);
    }
  }, [user]);

  React.useEffect(() => {
    fetchExams();
    window.addEventListener("exams-updated", fetchExams);
    return () => {
      window.removeEventListener("exams-updated", fetchExams);
    };
  }, [fetchExams]);

  // Filtered exams
  const filteredExams = React.useMemo(() => {
    return examList.filter((e) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        e.examName.toLowerCase().includes(q) ||
        e.subject.toLowerCase().includes(q) ||
        e.room.toLowerCase().includes(q) ||
        (e.assignedTeacher && e.assignedTeacher.toLowerCase().includes(q));

      const matchesClass =
        classFilter === "all" ||
        e.classId === classFilter ||
        e.className === classFilter;

      return matchesQuery && matchesClass;
    });
  }, [examList, searchQuery, classFilter]);

  // Quick stats
  const totalExams = examList.length;
  const uniqueClasses = new Set(examList.map((e) => e.className)).size;
  const uniqueTeachers = new Set(examList.map((e) => e.assignedTeacher).filter(Boolean)).size;

  async function handleScheduleExam(e: React.FormEvent) {
    e.preventDefault();

    if (
      !formData.examName.trim() ||
      !formData.subject.trim() ||
      !formData.className.trim() ||
      !formData.date ||
      !formData.startTime ||
      !formData.endTime ||
      !formData.room.trim() ||
      !formData.assignedTeacherId
    ) {
      toast({
        title: "Missing fields",
        description: "Please fill in all details before scheduling the examination.",
        variant: "error",
      });
      return;
    }

    setSubmitting(true);
    try {
      const sId = user?.schoolId || (await resolveAdminSchoolId());
      await examsService.createExam({
        schoolId: sId,
        examName: formData.examName.trim(),
        subject: formData.subject.trim(),
        className: formData.className.trim(),
        date: formData.date,
        startTime: to12h(formData.startTime),
        endTime: to12h(formData.endTime),
        roomNo: formData.room.trim(),
        assignedTeacherId: formData.assignedTeacherId,
      });

      toast({
        title: "Exam Scheduled",
        description: `${formData.subject} (${formData.examName}) for Class ${formData.className} scheduled on ${formatDate(formData.date)}.`,
        variant: "success",
      });

      setScheduleOpen(false);
      setFormData({
        examName: "Mid-Term Examination",
        subject: "",
        className: initialClassName,
        date: "",
        startTime: "09:30",
        endTime: "12:30",
        room: "",
        assignedTeacherId: availableTeachers[0]?.id || "",
      });

      await fetchExams();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to schedule exam.";
      toast({
        title: "Error",
        description: msg,
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const sId = user?.schoolId || (await resolveAdminSchoolId());
      await examsService.deleteExam(deleteTarget.id, sId);
      toast({
        title: "Exam Deleted",
        description: `Exam schedule for ${deleteTarget.subject} has been deleted.`,
        variant: "success",
      });
      setExamList((prev) => prev.filter((e) => e.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to delete exam.";
      toast({
        title: "Error",
        description: msg,
        variant: "error",
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header with Schedule Exam Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Examinations"
          description="School-wide examination schedule, room allocation, and invigilation management."
        />
        <Button
          variant="primary"
          onClick={() => setScheduleOpen(true)}
          className="gap-2 self-start sm:self-auto shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Schedule Exam</span>
        </Button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-navy-100">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-royal-50 text-royal-600">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Scheduled Exams</p>
              <p className="font-display text-2xl font-bold text-navy-900">{totalExams}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-navy-100">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-50 text-gold-600">
              <School className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Classes Covered</p>
              <p className="font-display text-2xl font-bold text-navy-900">{uniqueClasses}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-navy-100">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <User className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Assigned Teachers</p>
              <p className="font-display text-2xl font-bold text-navy-900">{uniqueTeachers}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="border-navy-100 shadow-card">
        <div className="flex flex-col gap-3 border-b border-navy-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by exam, subject, room, or teacher…"
            className="sm:max-w-sm"
          />
          <div className="flex items-center gap-2">
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="All Classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {availableClasses.map((c) => (
                  <SelectItem key={c.id} value={`${c.name}-${c.section}`}>
                    Class {c.name}-{c.section}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-3 p-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : filteredExams.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={CalendarClock}
                title="No examinations found"
                description={
                  searchQuery || classFilter !== "all"
                    ? "Try adjusting your search query or class filter."
                    : "Click the 'Schedule Exam' button to create your first examination schedule."
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Exam Name</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Room No</TableHead>
                    <TableHead>Assigned Teacher</TableHead>
                    <TableHead className="w-16 text-center">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredExams.map((e) => (
                    <TableRow key={e.id} className="hover:bg-slate-50/80 transition-colors">
                      <TableCell className="font-semibold text-navy-900">
                        {e.examName}
                      </TableCell>
                      <TableCell className="font-medium text-slate-800">
                        <div className="flex items-center gap-1.5">
                          <BookOpen className="h-3.5 w-3.5 text-royal-600" />
                          <span>{e.subject}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="sky">Class {e.className}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>{formatDate(e.date)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-slate-600">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          <span>{e.time}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <Building className="h-3.5 w-3.5 text-slate-400" />
                          <span className="font-medium">{e.room}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-navy-900">
                          <User className="h-3.5 w-3.5 text-royal-600" />
                          <span className="font-medium">
                            {e.assignedTeacher || "Anita Bose"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          title="Delete Exam"
                          onClick={() => setDeleteTarget({ id: e.id, subject: e.subject })}
                          className="h-8 w-8 p-0 text-slate-400 hover:text-error-600 hover:bg-error-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Schedule Exam Dialog */}
      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-navy-900 flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-royal-600" />
              Schedule Exam
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Enter exam details including subject, class, date, time, room number, and assigned teacher.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleScheduleExam} className="space-y-4 py-2">
            {/* Exam Name & Subject */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="exam-name">
                  Exam Name <span className="text-error-500">*</span>
                </Label>
                <div className="space-y-1.5">
                  <Input
                    id="exam-name"
                    list="exam-presets"
                    placeholder="e.g. Mid-Term Examination"
                    value={formData.examName}
                    onChange={(e) => setFormData({ ...formData, examName: e.target.value })}
                  />
                  <datalist id="exam-presets">
                    {EXAM_PRESETS.map((preset) => (
                      <option key={preset} value={preset} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="exam-subject">
                  Subject <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="exam-subject"
                  list="subject-presets"
                  placeholder="e.g. Mathematics"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                />
                <datalist id="subject-presets">
                  {COMMON_SUBJECTS.map((subj) => (
                    <option key={subj} value={subj} />
                  ))}
                </datalist>
              </div>
            </div>

            {/* Class & Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="exam-class">
                  Class <span className="text-error-500">*</span>
                </Label>
                <Select
                  value={formData.className}
                  onValueChange={(val) => setFormData({ ...formData, className: val })}
                >
                  <SelectTrigger id="exam-class">
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableClasses.map((c) => (
                      <SelectItem key={c.id} value={`${c.name}-${c.section}`}>
                        Class {c.name}-{c.section}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="exam-date">
                  Date <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="exam-date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                />
              </div>
            </div>

            {/* Time: Start & End Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="exam-start-time">
                  Start Time <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="exam-start-time"
                  type="time"
                  value={formData.startTime}
                  onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="exam-end-time">
                  End Time <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="exam-end-time"
                  type="time"
                  value={formData.endTime}
                  onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                />
              </div>
            </div>

            {/* Room No & Assigned Teacher */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="exam-room">
                  Room No <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="exam-room"
                  placeholder="e.g. Room 204 or Examination Hall A"
                  value={formData.room}
                  onChange={(e) => setFormData({ ...formData, room: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="exam-teacher">
                  Assigned Teacher <span className="text-error-500">*</span>
                </Label>
                <Select
                  value={formData.assignedTeacherId}
                  onValueChange={(val) => setFormData({ ...formData, assignedTeacherId: val })}
                >
                  <SelectTrigger id="exam-teacher">
                    <SelectValue placeholder="Select teacher" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTeachers.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.name} ({t.subject})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-navy-100 gap-2 sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => setScheduleOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" className="gap-2" disabled={submitting}>
                <CheckCircle2 className="h-4 w-4" />
                <span>{submitting ? "Saving..." : "Save Schedule"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Exam"
        description={`Are you sure you want to delete the exam schedule for ${deleteTarget?.subject || "this exam"}?`}
        confirmLabel={deleting ? "Deleting..." : "Delete Exam"}
        destructive
        onConfirm={confirmDelete}
      />
    </div>
  );
}

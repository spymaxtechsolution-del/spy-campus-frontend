import * as React from "react";
import { Plus, BookOpen, Pencil, Trash2, Calendar, Paperclip, MoreHorizontal, AlertCircle, RotateCw } from "lucide-react";
import { PageHeader, EmptyState, ConfirmDialog } from "@/components/shared/Shared";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/DataControls";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { FormField } from "@/components/shared/FormField";
import { useAuth } from "@/context/AuthContext";
import { teachers } from "@/data/teachers";
import {
  getHomeworkForClass,
  addHomework,
  updateHomework,
  deleteHomework,
} from "@/data/homework";
import { teacherSubjects } from "@/data/names";
import { formatDate } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import { HomeworkDetailsModal } from "@/components/homework/HomeworkDetailsModal";
import {
  homeworkService,
  resolveTeacherSchoolId,
  resolveTeacherId,
} from "@/services/homework";
import {
  teacherClassesService,
  formatClassLabel,
  type TeacherClassData,
} from "@/services/teacherClasses";
import type { HomeworkItem } from "@/types";

const PRIORITY_VARIANT = { High: "error", Medium: "warning", Low: "sky" } as const;

export default function TeacherHomeworkPage() {
  const { user } = useAuth();
  const teacher = teachers.find((t) => t.id === user?.teacherId) ?? teachers[0];

  const schoolId = user?.schoolId || resolveTeacherSchoolId();
  const teacherId = user?.teacherId || resolveTeacherId();

  // Dynamic Classes State
  const [classes, setClasses] = React.useState<TeacherClassData[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = React.useState<boolean>(true);
  const [classesError, setClassesError] = React.useState<string | null>(null);
  const [selectedClassFilter, setSelectedClassFilter] = React.useState<string>("ALL");

  const [items, setItems] = React.useState<HomeworkItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [addOpen, setAddOpen] = React.useState(false);
  const [selectedHomework, setSelectedHomework] = React.useState<HomeworkItem | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<HomeworkItem | null>(null);
  const [isCustomSubject, setIsCustomSubject] = React.useState<boolean>(false);
  const [customSubject, setCustomSubject] = React.useState<string>("");
  const [form, setForm] = React.useState({
    classId: "",
    subject: teacher?.subject || "English",
    title: "",
    description: "",
    dueDate: "",
    priority: "Medium" as HomeworkItem["priority"],
  });
  const { toast } = useToast();

  const loadClasses = React.useCallback(
    async (force = false) => {
      setIsLoadingClasses(true);
      setClassesError(null);
      try {
        const data = await teacherClassesService.getTeacherClasses(schoolId, force);
        setClasses(data);
        if (data.length > 0) {
          setForm((prev) => {
            const exists = data.some((c) => c.classId === prev.classId);
            return exists ? prev : { ...prev, classId: data[0].classId };
          });
        } else {
          setForm((prev) => ({ ...prev, classId: "" }));
        }
      } catch (err: any) {
        console.error("Failed to load teacher classes:", err);
        const msg =
          err?.response?.status === 403
            ? "Access denied. You are not authorized to view classes for this school."
            : err?.response?.data?.message || err?.message || "Failed to load classes from server.";
        setClassesError(msg);
        setClasses([]);
        setForm((prev) => ({ ...prev, classId: "" }));
      } finally {
        setIsLoadingClasses(false);
      }
    },
    [schoolId]
  );

  React.useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const fetchHomework = React.useCallback(async () => {
    if (!schoolId || !teacherId) {
      return;
    }
    try {
      setLoading(true);
      const data = await homeworkService.getTeacherHomework(schoolId, teacherId);
      if (data && data.length > 0) {
        setItems(data);
      } else {
        setItems([]);
      }
    } catch (err) {
      console.warn("Failed to fetch teacher homework:", err);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [schoolId, teacherId]);

  React.useEffect(() => {
    fetchHomework();
    window.addEventListener("homework-updated", fetchHomework);
    window.addEventListener("storage", fetchHomework);
    return () => {
      window.removeEventListener("homework-updated", fetchHomework);
      window.removeEventListener("storage", fetchHomework);
    };
  }, [fetchHomework]);

  const filteredItems = React.useMemo(() => {
    if (selectedClassFilter === "ALL") return items;
    const targetClass = classes.find((c) => c.classId === selectedClassFilter);
    if (!targetClass) return items;
    const targetLabel = formatClassLabel(targetClass).toLowerCase();
    return items.filter((h) => {
      if (h.classId === targetClass.classId) return true;
      const itemClass = `${h.className || ""}-${h.section || ""}`.toLowerCase();
      const itemRawClass = (h.className || "").toLowerCase();
      return itemClass === targetLabel || itemRawClass === targetLabel;
    });
  }, [items, selectedClassFilter, classes]);

  async function handleCreate() {
    const finalSubject = isCustomSubject ? customSubject.trim() : form.subject.trim();
    if (!form.title || !form.description || !form.dueDate || !form.classId || !finalSubject) {
      toast({ title: "Missing information", description: "Please fill in all required fields.", variant: "error" });
      return;
    }
    const targetClass = classes.find((c) => c.classId === form.classId);
    if (!targetClass) {
      toast({ title: "Invalid class", description: "Please select a valid class from the list.", variant: "error" });
      return;
    }
    const currentSchoolId = user?.schoolId || resolveTeacherSchoolId();
    const currentTeacherId = user?.teacherId || resolveTeacherId();
    const priorityUpper = (form.priority || "MEDIUM").toUpperCase();
    const classNameForApi = formatClassLabel(targetClass);

    try {
      setCreating(true);
      const res = await homeworkService.createTeacherHomework({
        schoolId: currentSchoolId,
        teacherId: currentTeacherId,
        className: classNameForApi,
        subject: finalSubject,
        title: form.title,
        description: form.description,
        dueDate: form.dueDate,
        priority: priorityUpper,
      });

      const newId = res?.homeworkId || `HW${Date.now().toString().slice(-4)}`;
      const created: HomeworkItem = {
        id: newId,
        homeworkId: newId,
        classId: targetClass.classId,
        className: targetClass.className,
        section: targetClass.section,
        subject: finalSubject,
        title: form.title,
        description: form.description,
        assignedDate: new Date().toISOString().slice(0, 10),
        dueDate: form.dueDate,
        priority: form.priority,
        status: "Pending",
        teacherName: user?.name || teacher?.name || "Teacher",
      };

      addHomework(created);
      setItems((prev) => [created, ...prev]);
      toast({ title: "Homework created", description: created.title, variant: "success" });
      setAddOpen(false);
      setIsCustomSubject(false);
      setCustomSubject("");
      setForm({
        classId: classes[0]?.classId || "",
        subject: teacher?.subject || "English",
        title: "",
        description: "",
        dueDate: "",
        priority: "Medium",
      });
      fetchHomework();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to create homework";
      toast({ title: "Error creating homework", description: msg, variant: "error" });
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const targetId = deleteTarget.homeworkId || deleteTarget.id;
    try {
      const currentSchoolId = user?.schoolId || resolveTeacherSchoolId();
      const currentTeacherId = user?.teacherId || resolveTeacherId();
      await homeworkService.deleteTeacherHomework(targetId, currentSchoolId, currentTeacherId);
      deleteHomework(deleteTarget.id);
      setItems((prev) => prev.filter((h) => (h.homeworkId || h.id) !== targetId));
      toast({ title: "Homework deleted", variant: "success" });
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to delete homework";
      toast({ title: "Error deleting homework", description: msg, variant: "error" });
    } finally {
      setDeleteTarget(null);
    }
  }

  async function toggleStatus(id: string) {
    const target = items.find((h) => h.id === id || h.homeworkId === id);
    if (!target) return;
    const targetId = target.homeworkId || target.id;
    const nextStatus: HomeworkItem["status"] = target.status === "Pending" ? "Completed" : "Pending";

    if (nextStatus === "Completed") {
      try {
        const currentSchoolId = user?.schoolId || resolveTeacherSchoolId();
        const currentTeacherId = user?.teacherId || resolveTeacherId();
        await homeworkService.completeTeacherHomework(targetId, currentSchoolId, currentTeacherId);
        toast({ title: "Homework marked as completed", variant: "success" });
      } catch (err: any) {
        console.warn("Failed to mark completed via API, applying locally:", err);
      }
    }

    const updated: HomeworkItem = { ...target, status: nextStatus };
    updateHomework(updated);
    setItems((prev) =>
      prev.map((h) => (h.id === id || h.homeworkId === id ? updated : h))
    );
    if (selectedHomework?.id === id || selectedHomework?.homeworkId === id) {
      setSelectedHomework(updated);
    }
  }

  return (
    <div>
      <PageHeader
        title="Homework"
        description="Create and manage homework assignments across your assigned classes."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {classes.length > 0 && (
              <Select value={selectedClassFilter} onValueChange={setSelectedClassFilter}>
                <SelectTrigger className="w-[170px] h-9 text-xs font-semibold bg-white border-navy-200">
                  <SelectValue placeholder="All Classes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Classes ({items.length})</SelectItem>
                  {classes.map((c) => {
                    const label = formatClassLabel(c);
                    return (
                      <SelectItem key={c.classId} value={c.classId}>
                        Class {label}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            )}
            <Button
              variant="primary"
              onClick={() => setAddOpen(true)}
              disabled={creating || (classes.length === 0 && !isLoadingClasses)}
            >
              <Plus className="h-4 w-4" /> Create Homework
            </Button>
          </div>
        }
      />

      {classesError && (
        <div className="rounded-lg border border-error-200 bg-error-50 p-3 mb-4 text-xs text-error-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-error-600 shrink-0" />
            <span>{classesError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => loadClasses(true)}
            className="h-7 text-xs border-error-300 text-error-700 hover:bg-error-100"
          >
            Retry
          </Button>
        </div>
      )}

      {classes.length === 0 && !isLoadingClasses && !classesError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 mb-4 text-xs text-amber-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>No classes available for this teacher account. Contact your administrator to assign classes.</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => loadClasses(true)}
            className="h-7 text-xs border-amber-300 text-amber-800 hover:bg-amber-100"
          >
            Refresh
          </Button>
        </div>
      )}

      {filteredItems.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={selectedClassFilter !== "ALL" ? "No homework for this class" : "No homework yet"}
          description={
            selectedClassFilter !== "ALL"
              ? "No homework assignments match the selected class filter."
              : "Create your first homework assignment."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((h) => (
            <Card
              key={h.id}
              className="cursor-pointer transition-all hover:border-royal-400 hover:shadow-card-hover"
              onClick={() => setSelectedHomework(h)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                  <Badge variant={PRIORITY_VARIANT[h.priority]}>{h.priority}</Badge>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-4 w-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => toggleStatus(h.id)}>
                        <Pencil className="h-4 w-4" /> Mark as {h.status === "Pending" ? "Completed" : "Pending"}
                      </DropdownMenuItem>
                      <DropdownMenuItem destructive onClick={() => setDeleteTarget(h)}>
                        <Trash2 className="h-4 w-4" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <p className="mt-3 font-display font-semibold text-navy-900">{h.title}</p>
                <p className="text-xs text-slate-500">{h.subject}</p>
                <p className="mt-2 line-clamp-2 text-sm text-slate-600">{h.description}</p>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> Due {formatDate(h.dueDate)}</span>
                  {h.attachmentName && <span className="flex items-center gap-1"><Paperclip className="h-3 w-3" /> Attached</span>}
                </div>
                <div className="mt-3"><StatusBadge status={h.status} /></div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <HomeworkDetailsModal
        homework={selectedHomework}
        open={Boolean(selectedHomework)}
        onOpenChange={(v) => !v && setSelectedHomework(null)}
        onToggleStatus={toggleStatus}
        isTeacher
      />

      <Dialog
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open);
          if (!open) {
            setIsCustomSubject(false);
            setCustomSubject("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Homework</DialogTitle>
            <DialogDescription>Assign homework and practice tasks for the selected class.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Class" htmlFor="hw-class" required>
                <Select
                  value={form.classId}
                  onValueChange={(v) => setForm({ ...form, classId: v })}
                  disabled={isLoadingClasses || classes.length === 0}
                >
                  <SelectTrigger id="hw-class">
                    <SelectValue
                      placeholder={
                        isLoadingClasses
                          ? "Loading classes…"
                          : classes.length === 0
                          ? "No classes available"
                          : "Select class"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((c) => {
                      const label = formatClassLabel(c);
                      return (
                        <SelectItem key={c.classId} value={c.classId}>
                          Class {label}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                {classes.length === 0 && !isLoadingClasses && (
                  <p className="text-[11px] text-amber-600 mt-1">
                    No classes available.
                  </p>
                )}
              </FormField>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="hw-subject" className="text-xs font-semibold text-navy-900">
                    Subject <span className="text-error-500">*</span>
                  </Label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomSubject(!isCustomSubject);
                      if (isCustomSubject) {
                        setCustomSubject("");
                      }
                    }}
                    className="text-[11px] font-semibold text-royal-600 hover:underline"
                  >
                    {isCustomSubject ? "Presets" : "+ Custom"}
                  </button>
                </div>

                {!isCustomSubject ? (
                  <Select
                    value={form.subject}
                    onValueChange={(v) => setForm({ ...form, subject: v })}
                  >
                    <SelectTrigger id="hw-subject">
                      <SelectValue placeholder="Select Subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {teacherSubjects.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id="hw-subject"
                    placeholder="e.g. Moral Science"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    autoFocus
                  />
                )}
              </div>
            </div>
            <FormField label="Title" htmlFor="hw-title" required>
              <Input id="hw-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Chapter 5 Practice Set" />
            </FormField>
            <FormField label="Description" htmlFor="hw-desc" required>
              <textarea
                id="hw-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe the homework…"
                className="flex w-full rounded-lg border border-navy-200 bg-white px-3.5 py-2 text-sm text-navy-900 placeholder:text-slate-400 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-400"
              />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Due Date" htmlFor="hw-due" required>
                <Input id="hw-due" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              </FormField>
              <FormField label="Priority" htmlFor="hw-priority">
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v as HomeworkItem["priority"] })}>
                  <SelectTrigger id="hw-priority"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Low">Low</SelectItem>
                    <SelectItem value="Medium">Medium</SelectItem>
                    <SelectItem value="High">High</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={handleCreate}
              disabled={
                creating ||
                classes.length === 0 ||
                !form.classId ||
                (isCustomSubject && !customSubject.trim())
              }
            >
              {creating ? "Creating…" : "Create Homework"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Delete homework?"
        description={`"${deleteTarget?.title}" will be permanently removed.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}

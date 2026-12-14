import * as React from "react";
import {
  Plus,
  School,
  RotateCw,
  GraduationCap,
  Users,
  AlertCircle,
  CheckCircle2,
  Eye,
  Hash,
  Building,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { SearchBar } from "@/components/shared/DataControls";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/AuthContext";
import { getAdminSchoolId } from "@/services/api/client";
import {
  classesService,
  type ClassData,
  type CreateClassPayload,
} from "@/services/classes";

export default function ClassesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const schoolId = user?.schoolId || getAdminSchoolId() || "SCH000001";

  // Data state (API 2)
  const [classes, setClasses] = React.useState<ClassData[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Search & Filter
  const [query, setQuery] = React.useState("");

  // Add Class Modal State (API 1)
  const [addOpen, setAddOpen] = React.useState(false);
  const [classNameInput, setClassNameInput] = React.useState("");
  const [sectionInput, setSectionInput] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [addError, setAddError] = React.useState<string | null>(null);
  const [createdResult, setCreatedResult] = React.useState<ClassData | null>(null);

  // View Details Modal State
  const [viewClass, setViewClass] = React.useState<ClassData | null>(null);

  // Fetch classes from backend (API 2)
  const fetchClasses = React.useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const data = await classesService.getAllClasses(schoolId, isRefresh);
        setClasses(data);
      } catch (err: any) {
        console.error("Failed to load classes:", err);
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Failed to load classes from the server. Please check backend connection.";
        setError(msg);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [schoolId]
  );

  React.useEffect(() => {
    fetchClasses();

    const handleClassesUpdated = () => {
      fetchClasses(true);
    };

    window.addEventListener("classes-updated", handleClassesUpdated);
    return () => {
      window.removeEventListener("classes-updated", handleClassesUpdated);
    };
  }, [fetchClasses]);

  // Handle Add Class Submission (API 1)
  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);

    const trimmedClass = classNameInput.trim();
    const trimmedSection = sectionInput.trim().toUpperCase();

    if (!trimmedClass) {
      setAddError("Class Name is required.");
      return;
    }

    if (!trimmedSection) {
      setAddError("Section is required.");
      return;
    }

    setIsSubmitting(true);

    const payload: CreateClassPayload = {
      schoolId,
      className: trimmedClass,
      section: trimmedSection,
    };

    try {
      const res = await classesService.createClass(payload);

      toast({
        title: "Class Created Successfully",
        description: `${res.message} (Class ID: ${res.data.classId})`,
        variant: "success",
      });

      // Show created result with generated classId
      setCreatedResult(res.data);

      // Reset form on success
      setClassNameInput("");
      setSectionInput("");
      setAddOpen(false);

      // Refresh classes list
      fetchClasses(true);
    } catch (err: any) {
      console.error("Failed to create class:", err);
      const statusCode = err?.response?.status;
      const backendMessage =
        err?.response?.data?.message || err?.message || "Failed to create class.";

      let displayMessage = backendMessage;
      if (statusCode === 409) {
        displayMessage = backendMessage || `Class ${trimmedClass} section ${trimmedSection} already exists for this school`;
      } else if (statusCode === 401) {
        displayMessage = backendMessage || "Admin is not authorized for this school";
      }

      setAddError(displayMessage);
      toast({
        title: "Class Creation Failed",
        description: displayMessage,
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filtered rows for search
  const filtered = React.useMemo(() => {
    if (!query.trim()) return classes;
    const q = query.toLowerCase();
    return classes.filter(
      (c) =>
        c.classId.toLowerCase().includes(q) ||
        c.className.toLowerCase().includes(q) ||
        c.section.toLowerCase().includes(q) ||
        `${c.className}-${c.section}`.toLowerCase().includes(q) ||
        (c.classTeacher && c.classTeacher.toLowerCase().includes(q))
    );
  }, [classes, query]);

  // Metric aggregates
  const totalClassesCount = classes.length;
  const totalEnrolledStudents = classes.reduce(
    (sum, c) => sum + (Number(c.totalStudents) || 0),
    0
  );
  const assignedTeachersCount = classes.filter(
    (c) => c.classTeacher && c.classTeacher.trim() !== ""
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <PageHeader
          title="Classes Management"
          description="Manage institutional classes, sections, student capacities, and class teacher assignments."
        />
        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchClasses(true)}
            disabled={loading || refreshing}
            className="gap-2 text-xs border-navy-200 text-slate-700 hover:text-navy-900"
          >
            <RotateCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-royal-600" : ""}`} />
            <span>Refresh</span>
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setAddError(null);
              setAddOpen(true);
            }}
            className="gap-2 text-xs shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Add Class</span>
          </Button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Classes"
          value={totalClassesCount}
          icon={School}
          tone="navy"
        />
        <StatCard
          label="Total Enrolled Students"
          value={totalEnrolledStudents}
          icon={Users}
          tone="success"
        />
        <StatCard
          label="Assigned Class Teachers"
          value={assignedTeachersCount}
          icon={GraduationCap}
          tone="sky"
        />
      </div>

      {/* Success banner if a class was just created */}
      {createdResult && (
        <Card className="border-emerald-200 bg-emerald-50/70 shadow-sm animate-in-fade">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-emerald-950">
                  Class Created: Class {createdResult.className} - Section {createdResult.section}
                </p>
                <p className="text-emerald-800">
                  Assigned Class ID:{" "}
                  <strong className="font-mono text-emerald-950">{createdResult.classId}</strong>{" "}
                  &bull; School ID: <strong className="font-mono">{createdResult.schoolId}</strong>
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCreatedResult(null)}
              className="text-xs shrink-0"
            >
              Dismiss
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Classes Table Card */}
      <Card className="border-navy-100 shadow-sm">
        <div className="border-b border-navy-100 p-4">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search by Class ID, Name, Section, or Teacher…"
            className="sm:max-w-sm"
          />
        </div>

        {loading ? (
          <div className="py-20 text-center space-y-2">
            <RotateCw className="mx-auto h-7 w-7 animate-spin text-royal-600" />
            <p className="text-xs text-slate-500">Loading classes from server…</p>
          </div>
        ) : error ? (
          <div className="py-12 px-6 text-center space-y-3">
            <AlertCircle className="mx-auto h-8 w-8 text-error-500" />
            <p className="text-sm font-semibold text-navy-900">Failed to load classes</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">{error}</p>
            <Button variant="outline" size="sm" onClick={() => fetchClasses(true)}>
              Retry Loading
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={School}
            title={classes.length === 0 ? "No classes created yet" : "No matching classes found"}
            description={
              classes.length === 0
                ? "Get started by adding your institution's classes and sections."
                : "Try adjusting your search query."
            }
            action={
              classes.length === 0 ? (
                <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
                  <Plus className="h-4 w-4" /> Add First Class
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-navy-50/70">
                <TableRow>
                  <TableHead className="text-[11px] font-bold text-navy-900">Class ID</TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900">School ID</TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900">Class Name</TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900">Section</TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900 text-center">
                    Total Students
                  </TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900">Class Teacher</TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c) => {
                  const teacherDisplay =
                    c.classTeacher && c.classTeacher.trim() !== "" ? (
                      <span className="font-medium text-navy-900 flex items-center gap-1.5">
                        <GraduationCap className="h-3.5 w-3.5 text-royal-600 shrink-0" />
                        <span>{c.classTeacher}</span>
                      </span>
                    ) : (
                      <span className="text-slate-400 italic">Not Assigned</span>
                    );

                  const studentsCount = Number(c.totalStudents) || 0;

                  return (
                    <TableRow
                      key={c.classId}
                      className="cursor-pointer transition-colors hover:bg-navy-50/50"
                      onClick={() => setViewClass(c)}
                    >
                      {/* Column 1: Class ID */}
                      <TableCell className="font-mono text-xs font-bold text-royal-700">
                        {c.classId}
                      </TableCell>

                      {/* Column 2: School ID */}
                      <TableCell className="font-mono text-xs text-slate-500">
                        {c.schoolId}
                      </TableCell>

                      {/* Column 3: Class Name */}
                      <TableCell className="font-semibold text-xs text-navy-900">
                        Class {c.className}
                      </TableCell>

                      {/* Column 4: Section */}
                      <TableCell className="text-xs">
                        <Badge variant="outline" className="font-semibold font-mono text-[11px]">
                          {c.section}
                        </Badge>
                      </TableCell>

                      {/* Column 5: Total Students */}
                      <TableCell className="font-mono text-xs text-center font-semibold text-navy-900">
                        {studentsCount}
                      </TableCell>

                      {/* Column 6: Class Teacher */}
                      <TableCell className="text-xs">
                        {teacherDisplay}
                      </TableCell>

                      {/* Column 7: Action */}
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setViewClass(c)}
                          className="h-8 gap-1.5 text-xs text-royal-700 hover:text-royal-800 hover:bg-royal-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Add New Class Modal (API 1) */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <School className="h-5 w-5 text-royal-600" />
              <span>Add New Class</span>
            </DialogTitle>
            <DialogDescription>
              Create a new class and section under the authenticated school context.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateClass} className="space-y-4 py-2">
            {addError && (
              <div className="rounded-lg border border-error-200 bg-error-50 p-3 text-xs text-error-800 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-error-600 shrink-0 mt-0.5" />
                <span className="font-medium">{addError}</span>
              </div>
            )}

            {/* School ID (Read-only context) */}
            <div className="space-y-1.5">
              <Label htmlFor="cls-school-id" className="text-xs font-semibold text-slate-700">
                School ID
              </Label>
              <Input
                id="cls-school-id"
                value={schoolId}
                disabled
                className="bg-navy-50 font-mono text-xs font-semibold text-navy-800 cursor-not-allowed"
              />
              <p className="text-[11px] text-slate-400">
                Derived from authenticated Admin session context.
              </p>
            </div>

            {/* Class Name */}
            <div className="space-y-1.5">
              <Label htmlFor="cls-name" className="text-xs font-semibold text-navy-900">
                Class Name <span className="text-error-500">*</span>
              </Label>
              <Input
                id="cls-name"
                value={classNameInput}
                onChange={(e) => {
                  setClassNameInput(e.target.value);
                  if (addError) setAddError(null);
                }}
                placeholder="e.g. 6"
                className="text-xs font-semibold"
                required
                disabled={isSubmitting}
              />
              <p className="text-[11px] text-slate-400">
                Enter numerical standard or grade level (e.g. 6, 7, 8, 9, 10, 11, 12).
              </p>
            </div>

            {/* Section */}
            <div className="space-y-1.5">
              <Label htmlFor="cls-section" className="text-xs font-semibold text-navy-900">
                Section <span className="text-error-500">*</span>
              </Label>
              <Input
                id="cls-section"
                value={sectionInput}
                onChange={(e) => {
                  setSectionInput(e.target.value);
                  if (addError) setAddError(null);
                }}
                placeholder="e.g. A"
                className="text-xs font-semibold uppercase"
                required
                maxLength={5}
                disabled={isSubmitting}
              />
              <p className="text-[11px] text-slate-400">
                Enter section designation (e.g. A, B, C, D).
              </p>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting || !classNameInput.trim() || !sectionInput.trim()}
                className="gap-2"
              >
                {isSubmitting && <RotateCw className="h-3.5 w-3.5 animate-spin" />}
                <span>{isSubmitting ? "Creating Class…" : "Create Class"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Class Details View Modal */}
      <Dialog open={Boolean(viewClass)} onOpenChange={(v) => !v && setViewClass(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <School className="h-5 w-5 text-royal-600" />
              <span>Class Information</span>
            </DialogTitle>
            <DialogDescription>
              Backend record details &bull; Spy Campus ERP
            </DialogDescription>
          </DialogHeader>

          {viewClass && (
            <Card className="border-navy-200 bg-gradient-to-br from-white to-navy-50/30 shadow-sm">
              <CardContent className="space-y-4 p-5">
                {/* Header Badge */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-navy-100 pb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                      <School className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-navy-900 truncate">
                        Class {viewClass.className} - {viewClass.section}
                      </h3>
                      <p className="text-xs font-mono text-royal-700 font-semibold truncate">
                        Class ID: {viewClass.classId}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono text-xs shrink-0">
                    {viewClass.schoolId}
                  </Badge>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                  <div className="rounded-lg border border-navy-100 bg-white p-3 shadow-2xs">
                    <span className="text-slate-500 block mb-1 font-medium">Class Name</span>
                    <p className="text-base font-bold text-navy-900">Class {viewClass.className}</p>
                  </div>

                  <div className="rounded-lg border border-navy-100 bg-white p-3 shadow-2xs">
                    <span className="text-slate-500 block mb-1 font-medium">Section</span>
                    <p className="text-base font-bold text-navy-900">Section {viewClass.section}</p>
                  </div>

                  <div className="rounded-lg border border-navy-100 bg-white p-3 shadow-2xs">
                    <span className="text-slate-500 block mb-1 font-medium">Total Students</span>
                    <p className="text-sm font-bold text-success-700 flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-success-600 shrink-0" />
                      <span>{Number(viewClass.totalStudents) || 0} Enrolled</span>
                    </p>
                  </div>

                  <div className="rounded-lg border border-navy-100 bg-white p-3 shadow-2xs">
                    <span className="text-slate-500 block mb-1 font-medium">Class Teacher</span>
                    <p className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
                      <GraduationCap className="h-4 w-4 text-royal-600 shrink-0" />
                      <span className="truncate">
                        {viewClass.classTeacher && viewClass.classTeacher.trim() !== ""
                          ? viewClass.classTeacher
                          : "Not Assigned"}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="rounded-lg bg-navy-50/70 p-3 text-xs text-slate-600 space-y-1.5 border border-navy-100">
                  <div className="flex justify-between">
                    <span className="text-slate-500">School ID:</span>
                    <span className="font-mono font-semibold text-navy-900">{viewClass.schoolId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Class ID:</span>
                    <span className="font-mono font-semibold text-royal-700">{viewClass.classId}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setViewClass(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

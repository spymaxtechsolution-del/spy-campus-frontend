import * as React from "react";
import {
  ClipboardList,
  Save,
  Users,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  Award,
  BookOpen,
  GraduationCap,
  Sparkles,
  PlusCircle,
  FileCheck,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { useAuth } from "@/context/AuthContext";
import { getTeacherSchoolId } from "@/services/api/client";
import {
  teacherMarksService,
  type ApiTeacherClassStudent,
  type ApiTeacherStudentWithMarks,
  type SaveStudentMarksResponseData,
  type UpdateTeacherStudentMarksResponseData,
} from "@/services/marks";
import {
  teacherClassesService,
  formatClassLabel,
  formatClassOptionText,
  type TeacherClassData,
} from "@/services/teacherClasses";
import { examsService } from "@/services/exams";
import { getTeacherProfile } from "@/services/api/teacher";
import { TeacherMarksTable } from "./TeacherMarksTable";
import { initials } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

const COMMON_SUBJECTS = [
  "English",
  "Mathematics",
  "Physics",
  "Chemistry",
  "Biology",
  "Science",
  "Social Science",
  "Hindi",
  "Computer Science",
];

const COMMON_EXAMS = [
  "First Term Examination",
  "Mid-Term Examination",
  "Half-Yearly Examination",
  "Annual Examination",
  "Unit Test 1",
  "Unit Test 2",
];

export default function TeacherMarksPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const schoolId = user?.schoolId || getTeacherSchoolId() || "SCH000001";

  // Dynamic Class State from Backend
  const [classes, setClasses] = React.useState<TeacherClassData[]>([]);
  const [isLoadingClasses, setIsLoadingClasses] = React.useState<boolean>(true);
  const [classesError, setClassesError] = React.useState<string | null>(null);
  const [selectedClassId, setSelectedClassId] = React.useState<string>("");
  const [customClass, setCustomClass] = React.useState<string>("");
  const [isCustomClass, setIsCustomClass] = React.useState<boolean>(false);

  const [subject, setSubject] = React.useState<string>("");
  const [examName, setExamName] = React.useState<string>("");
  const [isCustomSubject, setIsCustomSubject] = React.useState<boolean>(false);
  const [isCustomExam, setIsCustomExam] = React.useState<boolean>(false);
  const [subjectOptions, setSubjectOptions] = React.useState<string[]>([]);
  const [examOptions, setExamOptions] = React.useState<string[]>([]);
  const [isLoadingContextMeta, setIsLoadingContextMeta] = React.useState<boolean>(true);
  const userTouchedSubjectRef = React.useRef<boolean>(false);
  const userTouchedExamRef = React.useRef<boolean>(false);

  const [maximumMarks, setMaximumMarks] = React.useState<number>(90);
  const [obtainedMarks, setObtainedMarks] = React.useState<number | "">("");

  // Student list state (for marks entry dropdown)
  const [students, setStudents] = React.useState<ApiTeacherClassStudent[]>([]);
  const [selectedStudentId, setSelectedStudentId] = React.useState<string>("");
  const [studentName, setStudentName] = React.useState<string>("");
  const [rollNo, setRollNo] = React.useState<string>("");

  // All Students with Marks state (GET /api/teacher/marks/all)
  const [studentsWithMarks, setStudentsWithMarks] = React.useState<ApiTeacherStudentWithMarks[]>([]);
  const [isLoadingMarks, setIsLoadingMarks] = React.useState<boolean>(false);
  const [marksError, setMarksError] = React.useState<string | null>(null);

  // Loading & Submission states
  const [isLoadingStudents, setIsLoadingStudents] = React.useState<boolean>(false);
  const [studentsError, setStudentsError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);

  // Result feedback state
  const [lastSavedResult, setLastSavedResult] = React.useState<SaveStudentMarksResponseData | null>(
    null
  );
  const [sessionEntries, setSessionEntries] = React.useState<SaveStudentMarksResponseData[]>([]);

  const selectedClassObj = React.useMemo(() => {
    return classes.find((c) => c.classId === selectedClassId) || null;
  }, [classes, selectedClassId]);

  const activeClassName = isCustomClass
    ? customClass.trim()
    : selectedClassObj
    ? formatClassLabel(selectedClassObj)
    : "";

  // Fetch dynamic classes from backend on mount
  const loadClasses = React.useCallback(
    async (force = false) => {
      setIsLoadingClasses(true);
      setClassesError(null);
      try {
        const data = await teacherClassesService.getTeacherClasses(schoolId, force);
        setClasses(data);
        if (data.length > 0) {
          setSelectedClassId((prev) => {
            const exists = data.some((c) => c.classId === prev);
            return exists ? prev : data[0].classId;
          });
        } else {
          setSelectedClassId("");
        }
      } catch (err: any) {
        console.error("Failed to fetch teacher classes:", err);
        const msg =
          err?.response?.status === 403
            ? "Access denied. You are not authorized to view classes for this school."
            : err?.response?.data?.message || err?.message || "Failed to load classes from server.";
        setClassesError(msg);
        setClasses([]);
        setSelectedClassId("");
      } finally {
        setIsLoadingClasses(false);
      }
    },
    [schoolId]
  );

  React.useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  // Dynamically load Examinations and Teacher Subjects from backend APIs
  React.useEffect(() => {
    let active = true;
    setIsLoadingContextMeta(true);

    Promise.allSettled([
      examsService.getTeacherExams(schoolId, user?.teacherId),
      getTeacherProfile(schoolId),
    ])
      .then(([examsRes, profileRes]) => {
        if (!active) return;

        const examSet = new Set<string>();
        const subjectSet = new Set<string>();

        if (profileRes.status === "fulfilled" && profileRes.value.data?.success && profileRes.value.data?.data) {
          const profSub = profileRes.value.data.data.subject;
          if (profSub) {
            profSub
              .split(/[,/&]+/)
              .map((s) => s.trim())
              .filter(Boolean)
              .forEach((s) => subjectSet.add(s));
          }
        }

        if (examsRes.status === "fulfilled" && Array.isArray(examsRes.value)) {
          examsRes.value.forEach((ex) => {
            if (ex.examName && ex.examName.trim()) {
              examSet.add(ex.examName.trim());
            }
            if (ex.subject && ex.subject.trim()) {
              subjectSet.add(ex.subject.trim());
            }
          });
        }

        const resolvedExams = examSet.size > 0 ? Array.from(examSet) : COMMON_EXAMS;
        const resolvedSubjects = subjectSet.size > 0 ? Array.from(subjectSet) : COMMON_SUBJECTS;

        setExamOptions(resolvedExams);
        setSubjectOptions(resolvedSubjects);

        if (!userTouchedExamRef.current && resolvedExams.length > 0) {
          setExamName((prev) => prev || resolvedExams[0]);
        }
        if (!userTouchedSubjectRef.current && resolvedSubjects.length > 0) {
          setSubject((prev) => prev || resolvedSubjects[0]);
        }
      })
      .finally(() => {
        if (active) setIsLoadingContextMeta(false);
      });

    return () => {
      active = false;
    };
  }, [schoolId, user?.teacherId]);

  // Fetch all students with marks via GET /api/teacher/marks/all
  const fetchAllMarks = React.useCallback(
    async (cls: string, exam: string, subj: string) => {
      const cleanCls = cls.trim();
      const cleanExam = exam.trim();
      const cleanSubj = subj.trim();

      if (!cleanCls || !cleanExam || !cleanSubj) {
        setStudentsWithMarks([]);
        setMarksError(null);
        return;
      }

      setIsLoadingMarks(true);
      setMarksError(null);

      try {
        const list = await teacherMarksService.getAllMarks({
          className: cleanCls,
          examName: cleanExam,
          subject: cleanSubj,
        });
        setStudentsWithMarks(list);
      } catch (err: any) {
        console.error("Failed to fetch students with marks:", err);
        const status = err?.response?.status;
        let msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Failed to load student marks from server.";

        if (!err?.response) {
          msg = "Network error: Unable to reach the server.";
        } else if (status === 401) {
          msg = "Unauthorized: Your teacher session has expired. Please log in again.";
        } else if (status === 403) {
          msg = "Access denied: You are not authorized to view marks for this class.";
        } else if (status >= 500) {
          msg = "Internal server error occurred while fetching student marks.";
        }

        setMarksError(msg);
        setStudentsWithMarks([]);
      } finally {
        setIsLoadingMarks(false);
      }
    },
    []
  );

  React.useEffect(() => {
    if (!activeClassName.trim() || !examName.trim() || !subject.trim()) {
      setStudentsWithMarks([]);
      return;
    }

    const timer = window.setTimeout(() => {
      fetchAllMarks(activeClassName, examName, subject);
    }, isCustomClass || isCustomSubject || isCustomExam ? 350 : 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [activeClassName, examName, subject, isCustomClass, isCustomSubject, isCustomExam, fetchAllMarks]);

  // Immediately update the matching student's marks record after PUT /api/teacher/marks/{id}
  const handleMarksUpdated = React.useCallback(
    (updated: UpdateTeacherStudentMarksResponseData) => {
      setStudentsWithMarks((prev) =>
        prev.map((st) => {
          const matchesMarkId = Array.isArray(st.marks) && st.marks.some((m) => m.id === updated.id);
          if (!matchesMarkId && st.studentId !== updated.studentId) {
            return st;
          }

          const nextMarks = (st.marks || []).map((m) =>
            m.id === updated.id
              ? {
                  ...m,
                  subject: updated.subject ?? m.subject,
                  examName: updated.examName ?? m.examName,
                  maximumMarks: updated.maximumMarks,
                  obtainedMarks: updated.obtainedMarks,
                  percentage: updated.percentage,
                  grade: updated.grade,
                  result: updated.result,
                }
              : m
          );

          const totalMax = nextMarks.reduce(
            (sum, m) => sum + (Number(m.maximumMarks) || 0),
            0
          );
          const totalObt = nextMarks.reduce(
            (sum, m) => sum + (Number(m.obtainedMarks) || 0),
            0
          );

          return {
            ...st,
            marks: nextMarks,
            totalMaximumMarks: totalMax,
            totalObtainedMarks: totalObt,
            overallPercentage:
              nextMarks.length === 1 ? updated.percentage : st.overallPercentage,
            overallGrade:
              nextMarks.length === 1 ? updated.grade : st.overallGrade,
            overallResult:
              nextMarks.length === 1 ? updated.result : st.overallResult,
          };
        })
      );
    },
    []
  );

  // Fetch students when active class changes
  const fetchStudents = React.useCallback(
    async (classNameToFetch: string) => {
      const cls = classNameToFetch.trim();
      if (!cls) {
        setStudents([]);
        return;
      }

      setIsLoadingStudents(true);
      setStudentsError(null);
      setSelectedStudentId("");
      setStudentName("");
      setRollNo("");

      try {
        const studentList = await teacherMarksService.getClassStudents(cls, schoolId);
        setStudents(studentList);
      } catch (err: any) {
        console.error("Failed to fetch class students:", err);
        setStudentsError(
          err?.response?.data?.message || err?.message || "Failed to load students for this class"
        );
        setStudents([]);
      } finally {
        setIsLoadingStudents(false);
      }
    },
    [schoolId]
  );

  React.useEffect(() => {
    fetchStudents(activeClassName);
  }, [activeClassName, fetchStudents]);

  // When student is selected in dropdown
  function handleSelectStudent(studentId: string) {
    setSelectedStudentId(studentId);
    const found = students.find((s) => s.studentId === studentId);
    if (found) {
      setStudentName(found.studentName);
      const r = found.rollNo || found.rollNumber || "";
      setRollNo(r);
    } else {
      setStudentName("");
      setRollNo("");
    }
  }

  // Selected student profile info
  const selectedStudentObj = React.useMemo(() => {
    return students.find((s) => s.studentId === selectedStudentId) || null;
  }, [students, selectedStudentId]);

  // Save Marks Submission
  async function handleSubmitMarks(e: React.FormEvent) {
    e.preventDefault();

    if (!activeClassName) {
      toast({ title: "Class Required", description: "Please select or enter a valid class.", variant: "error" });
      return;
    }

    if (!subject.trim()) {
      toast({ title: "Subject Required", description: "Please enter or select a subject name.", variant: "error" });
      return;
    }

    if (!examName.trim()) {
      toast({ title: "Exam Name Required", description: "Please enter or select an exam name.", variant: "error" });
      return;
    }

    if (!selectedStudentId && (!studentName.trim() || !rollNo.trim())) {
      toast({
        title: "Student Required",
        description: "Please select a student from the class roster.",
        variant: "error",
      });
      return;
    }

    if (maximumMarks <= 0) {
      toast({
        title: "Invalid Maximum Marks",
        description: "Maximum marks must be greater than zero.",
        variant: "error",
      });
      return;
    }

    if (obtainedMarks === "" || obtainedMarks < 0) {
      toast({
        title: "Invalid Obtained Marks",
        description: "Obtained marks cannot be empty or negative.",
        variant: "error",
      });
      return;
    }

    if (obtainedMarks > maximumMarks) {
      toast({
        title: "Marks Exceed Maximum",
        description: `Obtained marks (${obtainedMarks}) cannot exceed maximum marks (${maximumMarks}).`,
        variant: "error",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        schoolId,
        className: activeClassName,
        subject: subject.trim(),
        examName: examName.trim(),
        maximumMarks: Number(maximumMarks),
        rollNo: rollNo.trim(),
        studentName: studentName.trim(),
        obtainedMarks: Number(obtainedMarks),
      };

      const result = await teacherMarksService.saveMarks(payload);

      toast({
        title: "Marks Saved Successfully",
        description: result.message || `Recorded marks for ${payload.studentName} (${payload.subject}).`,
        variant: "success",
      });

      setLastSavedResult(result.data);
      setSessionEntries((prev) => [result.data, ...prev.filter((entry) => !(entry.studentId === result.data.studentId && entry.subject === result.data.subject && entry.examName === result.data.examName))]);

      // Refresh full marks table so newly entered marks appear immediately with their backend ID
      fetchAllMarks(activeClassName, examName, subject);

      // Keep class, subject, exam, and maxMarks; reset student selection for next entry
      setSelectedStudentId("");
      setStudentName("");
      setRollNo("");
      setObtainedMarks("");
    } catch (err: any) {
      console.error("Failed to save student marks:", err);
      toast({
        title: "Save Failed",
        description:
          err?.response?.data?.message || err?.message || "Could not save student marks to server.",
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Marks Entry"
        description="Select class, choose student, and enter exam subject marks with real-time backend grade and result validation."
      />

      {/* Class & Context Selector Card */}
      <Card className="border-navy-100 shadow-sm">
        <CardContent className="p-4 sm:p-5">
          {classesError ? (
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
          ) : classes.length === 0 && !isLoadingClasses ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 mb-4 text-xs text-amber-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                <span>No classes available for this teacher account.</span>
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
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
            {/* Class Selection */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="teacher-class-select" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Class / Section
                </Label>
                {isLoadingClasses && (
                  <span className="text-[10px] text-royal-600 flex items-center gap-1 font-medium">
                    <RotateCw className="h-3 w-3 animate-spin" /> Loading…
                  </span>
                )}
              </div>
              {!isCustomClass ? (
                <div className="flex gap-2">
                  <select
                    id="teacher-class-select"
                    value={selectedClassId}
                    onChange={(e) => {
                      if (e.target.value === "__custom__") {
                        setIsCustomClass(true);
                        setCustomClass("");
                      } else {
                        setSelectedClassId(e.target.value);
                      }
                    }}
                    disabled={isLoadingClasses || classes.length === 0}
                    className="h-9 w-full rounded-md border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 focus:border-navy-400 focus:outline-none disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    {isLoadingClasses ? (
                      <option value="">Loading classes from server…</option>
                    ) : classes.length === 0 ? (
                      <option value="">No classes available</option>
                    ) : (
                      classes.map((cls) => (
                        <option key={cls.classId} value={cls.classId}>
                          {formatClassOptionText(cls)}
                        </option>
                      ))
                    )}
                    <option value="__custom__">+ Enter Custom Class…</option>
                  </select>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g. 6-B"
                    value={customClass}
                    onChange={(e) => setCustomClass(e.target.value)}
                    className="h-9 text-xs font-semibold"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsCustomClass(false);
                      if (classes.length > 0) {
                        setSelectedClassId(classes[0].classId);
                      }
                    }}
                    className="h-9 text-xs shrink-0"
                  >
                    Class List
                  </Button>
                </div>
              )}
            </div>

            {/* Subject */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="teacher-subject-select" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Subject
                </Label>
                {isLoadingContextMeta && (
                  <span className="text-[10px] text-royal-600 flex items-center gap-1 font-medium">
                    <RotateCw className="h-3 w-3 animate-spin" /> Loading…
                  </span>
                )}
              </div>
              {!isCustomSubject ? (
                <select
                  id="teacher-subject-select"
                  value={subject}
                  onChange={(e) => {
                    userTouchedSubjectRef.current = true;
                    if (e.target.value === "__custom__") {
                      setIsCustomSubject(true);
                      setSubject("");
                    } else {
                      setSubject(e.target.value);
                    }
                  }}
                  className="h-9 w-full rounded-md border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 focus:border-navy-400 focus:outline-none"
                >
                  {subjectOptions.length === 0 ? (
                    <option value="">Select Subject</option>
                  ) : (
                    subjectOptions.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))
                  )}
                  <option value="__custom__">+ Enter Custom Subject…</option>
                </select>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g. Chemistry"
                    value={subject}
                    onChange={(e) => {
                      userTouchedSubjectRef.current = true;
                      setSubject(e.target.value);
                    }}
                    className="h-9 text-xs font-semibold"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsCustomSubject(false);
                      if (subjectOptions.length > 0) {
                        setSubject(subjectOptions[0]);
                      }
                    }}
                    className="h-9 text-xs shrink-0"
                  >
                    List
                  </Button>
                </div>
              )}
            </div>

            {/* Examination */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="teacher-exam-select" className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Examination
                </Label>
                {isLoadingContextMeta && (
                  <span className="text-[10px] text-royal-600 flex items-center gap-1 font-medium">
                    <RotateCw className="h-3 w-3 animate-spin" /> Loading…
                  </span>
                )}
              </div>
              {!isCustomExam ? (
                <select
                  id="teacher-exam-select"
                  value={examName}
                  onChange={(e) => {
                    userTouchedExamRef.current = true;
                    if (e.target.value === "__custom__") {
                      setIsCustomExam(true);
                      setExamName("");
                    } else {
                      setExamName(e.target.value);
                    }
                  }}
                  className="h-9 w-full rounded-md border border-navy-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 focus:border-navy-400 focus:outline-none"
                >
                  {examOptions.length === 0 ? (
                    <option value="">Select Examination</option>
                  ) : (
                    examOptions.map((ex) => (
                      <option key={ex} value={ex}>
                        {ex}
                      </option>
                    ))
                  )}
                  <option value="__custom__">+ Enter Custom Exam…</option>
                </select>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="e.g. First Term Examination"
                    value={examName}
                    onChange={(e) => {
                      userTouchedExamRef.current = true;
                      setExamName(e.target.value);
                    }}
                    className="h-9 text-xs font-semibold"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsCustomExam(false);
                      if (examOptions.length > 0) {
                        setExamName(examOptions[0]);
                      }
                    }}
                    className="h-9 text-xs shrink-0"
                  >
                    List
                  </Button>
                </div>
              )}
            </div>

            {/* Refresh Class Students & Marks Button */}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  fetchStudents(activeClassName);
                  fetchAllMarks(activeClassName, examName, subject);
                }}
                disabled={isLoadingStudents || isLoadingMarks || !activeClassName}
                className="h-9 w-full gap-1.5 text-xs text-navy-800 border-navy-200 hover:bg-navy-50"
              >
                <RotateCw className={`h-3.5 w-3.5 ${(isLoadingStudents || isLoadingMarks) ? "animate-spin text-royal-600" : ""}`} />
                <span>Reload Data ({studentsWithMarks.length || students.length})</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Grid: Marks Entry Form + Results Display */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Marks Entry Form Card (2 cols) */}
        <Card className="lg:col-span-2 border-navy-100 shadow-sm">
          <CardHeader className="border-b border-navy-100 bg-navy-50/50 pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-royal-600" />
                <CardTitle className="text-sm font-bold text-navy-900">
                  Student Marks Entry Form
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="default" className="text-[11px] font-mono">
                  Class {activeClassName || "—"}
                </Badge>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-5">
            {studentsError ? (
              <div className="rounded-lg border border-error-200 bg-error-50 p-4 text-xs text-error-800 space-y-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-error-600" />
                  <span className="font-semibold">{studentsError}</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fetchStudents(activeClassName)}
                  className="h-7 text-xs border-error-300 text-error-700"
                >
                  Retry Loading Students
                </Button>
              </div>
            ) : null}

            <form onSubmit={handleSubmitMarks} className="space-y-4">
              {/* Student Dropdown Selector */}
              <div className="space-y-1.5 rounded-lg border border-navy-100 bg-navy-50/40 p-3.5">
                <Label htmlFor="student-select" className="text-xs font-semibold text-navy-900">
                  Select Student from Class Roster <span className="text-error-500">*</span>
                </Label>
                <select
                  id="student-select"
                  value={selectedStudentId}
                  onChange={(e) => handleSelectStudent(e.target.value)}
                  disabled={isLoadingStudents || students.length === 0}
                  className="h-10 w-full rounded-md border border-navy-200 bg-white px-3 py-2 text-xs font-medium text-navy-900 focus:border-navy-400 focus:outline-none"
                >
                  <option value="">
                    {isLoadingStudents
                      ? "Loading students from server…"
                      : students.length === 0
                      ? "-- No students found in this class --"
                      : "-- Choose a Student --"}
                  </option>
                  {students.map((st) => {
                    const r = st.rollNo || st.rollNumber || "-";
                    return (
                      <option key={st.studentId} value={st.studentId}>
                        [Roll No. {r}] {st.studentName} ({st.studentId})
                      </option>
                    );
                  })}
                </select>

                {/* Auto-filled Student Details Display */}
                {selectedStudentObj ? (
                  <div className="mt-2.5 flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 bg-emerald-600 text-white text-xs font-bold">
                        <AvatarFallback>{initials(selectedStudentObj.studentName)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-navy-900">
                            {selectedStudentObj.studentName}
                          </span>
                          <Badge variant="default" className="text-[10px] font-mono">
                            {selectedStudentObj.studentId}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-slate-600">
                          Roll No:{" "}
                          <strong className="text-navy-900">
                            {selectedStudentObj.rollNo || selectedStudentObj.rollNumber || "-"}
                          </strong>{" "}
                          &bull; Gender: {selectedStudentObj.gender || "-"}
                          {selectedStudentObj.parentName && ` • Parent: ${selectedStudentObj.parentName}`}
                        </p>
                      </div>
                    </div>
                    <Badge variant="success" className="text-[10px] font-semibold">
                      Verified
                    </Badge>
                  </div>
                ) : null}
              </div>

              {/* Student Name & Roll No Fields (Auto-populated from selection, also editable) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label htmlFor="student-name" className="text-xs font-medium text-slate-600">
                    Student Name <span className="text-error-500">*</span>
                  </Label>
                  <Input
                    id="student-name"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Student Name"
                    className="h-9 text-xs"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="roll-no" className="text-xs font-medium text-slate-600">
                    Roll Number <span className="text-error-500">*</span>
                  </Label>
                  <Input
                    id="roll-no"
                    value={rollNo}
                    onChange={(e) => setRollNo(e.target.value)}
                    placeholder="Roll Number (e.g. 10)"
                    className="h-9 text-xs font-mono"
                    required
                  />
                </div>
              </div>

              {/* Maximum Marks and Obtained Marks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-navy-100 p-4 bg-white">
                <div className="space-y-1">
                  <Label htmlFor="max-marks" className="text-xs font-semibold text-navy-800">
                    Maximum Marks <span className="text-error-500">*</span>
                  </Label>
                  <Input
                    id="max-marks"
                    type="number"
                    min={1}
                    value={maximumMarks}
                    onChange={(e) => setMaximumMarks(Number(e.target.value))}
                    className="h-10 text-sm font-mono font-bold"
                    required
                  />
                  <p className="text-[11px] text-slate-400">Total possible marks for this exam.</p>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="obtained-marks" className="text-xs font-semibold text-navy-800">
                    Obtained Marks <span className="text-error-500">*</span>
                  </Label>
                  <Input
                    id="obtained-marks"
                    type="number"
                    min={0}
                    max={maximumMarks}
                    step="any"
                    value={obtainedMarks}
                    onChange={(e) =>
                      setObtainedMarks(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    placeholder="Enter obtained marks"
                    className="h-10 text-sm font-mono font-bold text-royal-700"
                    required
                  />
                  <p className="text-[11px] text-slate-400">
                    Must be between 0 and {maximumMarks}.
                  </p>
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500">
                  {students.length > 0
                    ? `${students.length} students loaded in Class ${activeClassName}`
                    : "No students in roster"}
                </span>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={
                    isSubmitting ||
                    !activeClassName ||
                    !studentName ||
                    !rollNo ||
                    obtainedMarks === "" ||
                    (classes.length === 0 && !isCustomClass)
                  }
                  className="gap-2 shadow-sm font-semibold"
                >
                  {isSubmitting ? (
                    <RotateCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>{isSubmitting ? "Saving Marks…" : "Save Student Marks"}</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Right: Returned Result Card from Backend */}
        <div className="space-y-4">
          <Card className="border-navy-100 shadow-sm overflow-hidden">
            <CardHeader className="bg-royal-50/70 border-b border-royal-100 pb-3">
              <div className="flex items-center gap-2 text-royal-800">
                <Award className="h-4 w-4" />
                <CardTitle className="text-sm font-bold">Latest Submission Result</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {lastSavedResult ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div>
                      <h4 className="font-bold text-sm text-navy-900">
                        {lastSavedResult.studentName}
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Roll: <span className="font-mono font-bold text-navy-800">{lastSavedResult.rollNo}</span> &bull; {lastSavedResult.className}
                      </p>
                    </div>
                    <Badge
                      variant={lastSavedResult.result.toUpperCase() === "PASS" ? "success" : "error"}
                      className="text-xs font-bold"
                    >
                      {lastSavedResult.result}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded bg-navy-50/60 p-2">
                      <span className="text-[10px] text-slate-400 uppercase block font-medium">Subject</span>
                      <span className="font-semibold text-navy-900">{lastSavedResult.subject}</span>
                    </div>
                    <div className="rounded bg-navy-50/60 p-2">
                      <span className="text-[10px] text-slate-400 uppercase block font-medium">Marks</span>
                      <span className="font-mono font-bold text-royal-700">
                        {lastSavedResult.obtainedMarks} / {lastSavedResult.maximumMarks}
                      </span>
                    </div>
                    <div className="rounded bg-navy-50/60 p-2">
                      <span className="text-[10px] text-slate-400 uppercase block font-medium">Percentage</span>
                      <span className="font-mono font-bold text-navy-900">{lastSavedResult.percentage}%</span>
                    </div>
                    <div className="rounded bg-navy-50/60 p-2">
                      <span className="text-[10px] text-slate-400 uppercase block font-medium">Grade</span>
                      <span className="font-mono font-bold text-emerald-700">{lastSavedResult.grade}</span>
                    </div>
                  </div>

                  <div className="rounded border border-emerald-200 bg-emerald-50/50 p-2.5 text-[11px] text-emerald-900 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Backend verified and recorded to official marks repository.</span>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-slate-400 space-y-2">
                  <FileCheck className="mx-auto h-8 w-8 text-slate-300" />
                  <p>No marks saved in this session yet.</p>
                  <p className="text-[11px] text-slate-400">Fill the form on the left and click "Save Student Marks".</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Info Box */}
          <div className="rounded-lg border border-navy-100 bg-white p-4 text-xs text-slate-600 space-y-2">
            <h5 className="font-bold text-navy-900 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-gold-500" />
              Teacher Workflow Tip
            </h5>
            <p className="text-[11px] leading-relaxed text-slate-500">
              When entering marks for an entire class, select the student, enter obtained marks, and submit. The form automatically keeps the class, subject, and examination selected so you can smoothly enter the next student's marks.
            </p>
          </div>
        </div>
      </div>

      {/* Class Student Marks & Update Table (GET /api/teacher/marks/all & PUT /api/teacher/marks/{id}) */}
      <TeacherMarksTable
        studentsWithMarks={studentsWithMarks}
        loading={isLoadingMarks}
        error={marksError}
        selectedClass={activeClassName}
        selectedExam={examName}
        selectedSubject={subject}
        onRefresh={() => fetchAllMarks(activeClassName, examName, subject)}
        onMarksUpdated={handleMarksUpdated}
      />

      {/* Session Marks Entry History Table */}
      {sessionEntries.length > 0 && (
        <Card className="border-navy-100 shadow-sm">
          <CardHeader className="border-b border-navy-100 pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-bold text-navy-900">
                Recently Recorded Marks ({sessionEntries.length})
              </CardTitle>
              <Badge variant="default" className="text-[10px]">
                Current Session
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-navy-50/70">
                <TableRow>
                  <TableHead className="text-[11px]">Roll No</TableHead>
                  <TableHead className="text-[11px]">Student Name</TableHead>
                  <TableHead className="text-[11px]">Subject</TableHead>
                  <TableHead className="text-[11px]">Exam</TableHead>
                  <TableHead className="text-[11px] text-right">Obtained</TableHead>
                  <TableHead className="text-[11px] text-right">Max</TableHead>
                  <TableHead className="text-[11px] text-right">Percentage</TableHead>
                  <TableHead className="text-[11px] text-center">Grade</TableHead>
                  <TableHead className="text-[11px] text-center">Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sessionEntries.map((item, idx) => (
                  <TableRow key={idx} className="hover:bg-navy-50/40">
                    <TableCell className="font-mono text-xs font-bold text-navy-900">
                      {item.rollNo}
                    </TableCell>
                    <TableCell className="text-xs font-medium text-navy-900">
                      {item.studentName}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700">{item.subject}</TableCell>
                    <TableCell className="text-xs text-slate-600">{item.examName}</TableCell>
                    <TableCell className="font-mono text-xs text-right font-bold text-royal-700">
                      {item.obtainedMarks}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-right text-slate-500">
                      {item.maximumMarks}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-right font-semibold">
                      {item.percentage}%
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="default" className="text-[10px] font-bold">
                        {item.grade}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={item.result.toUpperCase() === "PASS" ? "success" : "error"}
                        className="text-[10px] font-bold"
                      >
                        {item.result}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

import * as React from "react";
import {
  AlertCircle,
  ClipboardList,
  Pencil,
  RotateCw,
  Users,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/Shared";
import { SearchBar, Pagination } from "@/components/shared/DataControls";
import { usePagination } from "@/hooks/usePagination";
import type {
  ApiTeacherMarkEntry,
  ApiTeacherStudentWithMarks,
  UpdateTeacherStudentMarksResponseData,
} from "@/services/marks";
import { EditMarksDialog, type EditMarksTarget } from "./EditMarksDialog";

interface DisplayMarkRow {
  rowKey: string;
  student: ApiTeacherStudentWithMarks;
  mark: ApiTeacherMarkEntry | null;
}

export interface TeacherMarksTableProps {
  studentsWithMarks: ApiTeacherStudentWithMarks[];
  loading: boolean;
  error: string | null;
  selectedClass: string;
  selectedExam: string;
  selectedSubject: string;
  onRefresh: () => void;
  onMarksUpdated: (updated: UpdateTeacherStudentMarksResponseData) => void;
}

function gradeBadgeVariant(grade?: string) {
  if (!grade) return "default" as const;
  const g = grade.toUpperCase();
  if (g.startsWith("A")) return "success" as const;
  if (g.startsWith("B")) return "sky" as const;
  if (g.startsWith("C") || g.startsWith("D")) return "warning" as const;
  return "error" as const;
}

function resultBadgeVariant(result?: string) {
  if (!result) return "default" as const;
  const r = result.toUpperCase();
  if (r === "PASS") return "success" as const;
  if (r === "FAIL") return "error" as const;
  return "default" as const;
}

export function TeacherMarksTable({
  studentsWithMarks,
  loading,
  error,
  selectedClass,
  selectedExam,
  selectedSubject,
  onRefresh,
  onMarksUpdated,
}: TeacherMarksTableProps) {
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [editTarget, setEditTarget] = React.useState<EditMarksTarget | null>(null);
  const [editDialogOpen, setEditDialogOpen] = React.useState<boolean>(false);

  // Summary metrics from fetched students list
  const summaryStats = React.useMemo(() => {
    const totalStudents = studentsWithMarks.length;
    const enteredCount = studentsWithMarks.filter(
      (s) => Array.isArray(s.marks) && s.marks.length > 0
    ).length;
    const pendingCount = totalStudents - enteredCount;
    return { totalStudents, enteredCount, pendingCount };
  }, [studentsWithMarks]);

  // Filter students by search query, then expand marks entries (preserving empty marks students)
  const flattenedRows = React.useMemo<DisplayMarkRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const filteredStudents = studentsWithMarks.filter((s) => {
      if (!q) return true;
      const roll = (s.rollNo || s.rollNumber || "").toString().toLowerCase();
      return (
        (s.studentName && s.studentName.toLowerCase().includes(q)) ||
        (s.studentId && s.studentId.toLowerCase().includes(q)) ||
        roll.includes(q)
      );
    });

    const rows: DisplayMarkRow[] = [];
    for (const st of filteredStudents) {
      if (Array.isArray(st.marks) && st.marks.length > 0) {
        st.marks.forEach((m, idx) => {
          rows.push({
            rowKey: `${st.studentId}-mark-${m.id ?? idx}`,
            student: st,
            mark: m,
          });
        });
      } else {
        rows.push({
          rowKey: `${st.studentId}-no-marks`,
          student: st,
          mark: null,
        });
      }
    }
    return rows;
  }, [studentsWithMarks, searchQuery]);

  const {
    page,
    setPage,
    pageCount,
    pageItems,
    totalItems,
    pageSize,
  } = usePagination(flattenedRows, 10);

  const handleOpenEdit = (student: ApiTeacherStudentWithMarks, mark: ApiTeacherMarkEntry) => {
    if (mark.id === undefined || mark.id === null) return;
    setEditTarget({ student, mark });
    setEditDialogOpen(true);
  };

  const missingFilters = !selectedClass.trim() || !selectedExam.trim() || !selectedSubject.trim();

  return (
    <Card className="border-navy-100 shadow-sm overflow-hidden">
      <CardHeader className="border-b border-navy-100 bg-navy-50/40 pb-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-navy-900 p-2 text-white">
              <ClipboardList className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-navy-900">
                Class Student Marks &amp; Update
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                {missingFilters
                  ? "Select Class Section, Examination, and Subject above to fetch student marks."
                  : `Showing marks for Class ${selectedClass} • ${selectedExam} • ${selectedSubject}`}
              </CardDescription>
            </div>
          </div>

          {/* Summary Badges & Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="gap-1 text-xs font-semibold text-navy-800 bg-white">
              <Users className="h-3 w-3 text-royal-600" />
              <span>Total: {summaryStats.totalStudents}</span>
            </Badge>
            <Badge variant="success" className="gap-1 text-xs font-semibold">
              <CheckCircle2 className="h-3 w-3" />
              <span>Entered: {summaryStats.enteredCount}</span>
            </Badge>
            <Badge variant="warning" className="gap-1 text-xs font-semibold">
              <Clock className="h-3 w-3" />
              <span>Not Entered: {summaryStats.pendingCount}</span>
            </Badge>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={loading || missingFilters}
              className="h-8 gap-1.5 text-xs bg-white"
            >
              <RotateCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-royal-600" : ""}`} />
              <span>Refresh</span>
            </Button>
          </div>
        </div>

        {/* Search Toolbar */}
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by Roll Number, Student ID, or Name…"
            className="w-full sm:max-w-xs bg-white"
          />
          {searchQuery.trim() && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-xs font-semibold text-royal-600 hover:text-royal-800 self-start sm:self-auto"
            >
              Clear Search
            </button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {missingFilters ? (
          <div className="p-8">
            <EmptyState
              icon={ClipboardList}
              title="Select filters to view marks"
              description="Choose Class Section, Examination Name, and Subject above to load students and their marks."
            />
          </div>
        ) : loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 text-center space-y-3">
            <AlertCircle className="h-8 w-8 text-error-500 mx-auto" />
            <p className="text-sm font-medium text-error-600">{error}</p>
            <Button type="button" variant="outline" size="sm" onClick={onRefresh} className="gap-1.5">
              <RotateCw className="h-3.5 w-3.5" />
              <span>Try Again</span>
            </Button>
          </div>
        ) : flattenedRows.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Users}
              title="No students found"
              description={
                searchQuery.trim()
                  ? "No students match your search query."
                  : `No students returned for Class ${selectedClass} (${selectedExam} - ${selectedSubject}).`
              }
              action={
                searchQuery.trim() ? (
                  <Button variant="outline" size="sm" onClick={() => setSearchQuery("")}>
                    Clear Search
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-navy-50/70">
                  <TableRow>
                    <TableHead className="text-xs font-bold text-navy-900 whitespace-nowrap">
                      Roll Number
                    </TableHead>
                    <TableHead className="text-xs font-bold text-navy-900 whitespace-nowrap">
                      Student ID
                    </TableHead>
                    <TableHead className="text-xs font-bold text-navy-900 whitespace-nowrap">
                      Student Name
                    </TableHead>
                    <TableHead className="text-xs font-bold text-navy-900 whitespace-nowrap">
                      Class
                    </TableHead>
                    <TableHead className="text-xs font-bold text-navy-900 whitespace-nowrap">
                      Subject
                    </TableHead>
                    <TableHead className="text-xs font-bold text-navy-900 text-right whitespace-nowrap">
                      Maximum Marks
                    </TableHead>
                    <TableHead className="text-xs font-bold text-navy-900 text-right whitespace-nowrap">
                      Obtained Marks
                    </TableHead>
                    <TableHead className="text-xs font-bold text-navy-900 text-right whitespace-nowrap">
                      Percentage
                    </TableHead>
                    <TableHead className="text-xs font-bold text-navy-900 text-center whitespace-nowrap">
                      Grade
                    </TableHead>
                    <TableHead className="text-xs font-bold text-navy-900 text-center whitespace-nowrap">
                      Result
                    </TableHead>
                    <TableHead className="text-xs font-bold text-navy-900 text-right whitespace-nowrap">
                      Action
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageItems.map(({ rowKey, student, mark }) => {
                    const rollDisplay = student.rollNo || student.rollNumber || "—";
                    const hasValidMark = Boolean(
                      mark && mark.id !== undefined && mark.id !== null
                    );

                    return (
                      <TableRow key={rowKey} className="hover:bg-navy-50/30 transition-colors">
                        {/* 1. Roll Number */}
                        <TableCell className="font-mono text-xs font-bold text-navy-900">
                          {rollDisplay}
                        </TableCell>

                        {/* 2. Student ID */}
                        <TableCell className="font-mono text-xs font-semibold text-royal-700">
                          {student.studentId}
                        </TableCell>

                        {/* 3. Student Name */}
                        <TableCell className="text-xs font-semibold text-navy-900 whitespace-nowrap">
                          {student.studentName}
                        </TableCell>

                        {/* 4. Class */}
                        <TableCell className="text-xs font-medium text-navy-800 whitespace-nowrap">
                          {student.className}
                        </TableCell>

                        {/* 5. Subject */}
                        <TableCell className="text-xs text-slate-700 whitespace-nowrap">
                          {mark ? (
                            <span className="font-medium text-navy-800">{mark.subject}</span>
                          ) : (
                            <span className="text-slate-400">{selectedSubject || "—"}</span>
                          )}
                        </TableCell>

                        {/* 6. Maximum Marks */}
                        <TableCell className="font-mono text-xs text-right text-slate-700">
                          {mark ? mark.maximumMarks : "—"}
                        </TableCell>

                        {/* 7. Obtained Marks */}
                        <TableCell className="font-mono text-xs text-right font-bold text-royal-700">
                          {mark ? mark.obtainedMarks : "—"}
                        </TableCell>

                        {/* 8. Percentage */}
                        <TableCell className="font-mono text-xs text-right font-semibold text-navy-900">
                          {mark ? `${mark.percentage}%` : "—"}
                        </TableCell>

                        {/* 9. Grade */}
                        <TableCell className="text-center">
                          {mark ? (
                            <Badge
                              variant={gradeBadgeVariant(mark.grade)}
                              className="font-mono text-[10px] font-bold"
                            >
                              {mark.grade}
                            </Badge>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </TableCell>

                        {/* 10. Result */}
                        <TableCell className="text-center">
                          {mark ? (
                            <Badge
                              variant={resultBadgeVariant(mark.result)}
                              className="text-[10px] font-bold uppercase"
                            >
                              {mark.result}
                            </Badge>
                          ) : (
                            <Badge
                              variant="default"
                              className="text-[10px] font-semibold text-slate-500"
                              title="NO_MARKS"
                            >
                              Not Entered
                            </Badge>
                          )}
                        </TableCell>

                        {/* 11. Action */}
                        <TableCell className="text-right whitespace-nowrap">
                          {hasValidMark && mark ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenEdit(student, mark)}
                              className="h-7 px-2.5 text-xs gap-1.5 border-royal-200 text-royal-700 hover:bg-royal-50 hover:border-royal-300"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>Edit Marks</span>
                            </Button>
                          ) : (
                            <span className="text-[11px] italic text-slate-400">
                              Marks Not Entered
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <div className="border-t border-navy-100 p-2">
              <Pagination
                page={page}
                pageCount={pageCount}
                onPageChange={setPage}
                totalItems={totalItems}
                pageSize={pageSize}
              />
            </div>
          </>
        )}
      </CardContent>

      {/* Edit Marks Modal */}
      <EditMarksDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        target={editTarget}
        onSaved={onMarksUpdated}
      />
    </Card>
  );
}

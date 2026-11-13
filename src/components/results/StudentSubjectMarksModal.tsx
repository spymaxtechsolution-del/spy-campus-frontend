import * as React from "react";
import {
  BookOpen,
  Award,
  CheckCircle2,
  Percent,
  RotateCw,
  User,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import type { ApiStudentSubjectMarksData } from "@/services/marks";

interface StudentSubjectMarksModalProps {
  data: ApiStudentSubjectMarksData | null;
  loading?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function gradeVariant(grade?: string) {
  if (!grade) return "default" as const;
  const g = grade.toUpperCase();
  if (g.startsWith("A")) return "success" as const;
  if (g.startsWith("B")) return "sky" as const;
  if (g.startsWith("C")) return "warning" as const;
  return "error" as const;
}

export function StudentSubjectMarksModal({
  data,
  loading = false,
  open,
  onOpenChange,
}: StudentSubjectMarksModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b border-navy-100 pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-royal-700">
              <BookOpen className="h-5 w-5" />
              <DialogTitle className="text-base sm:text-lg font-bold text-navy-900">
                Student Subject-Wise Marks
              </DialogTitle>
            </div>
            {data?.result && (
              <Badge
                variant={data.result.toUpperCase() === "PASS" ? "success" : "error"}
                className="text-xs uppercase font-bold"
              >
                {data.result}
              </Badge>
            )}
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Detailed breakdown of examination performance across all enrolled subjects.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-16 text-center">
            <RotateCw className="mx-auto h-8 w-8 animate-spin text-royal-600 mb-2" />
            <p className="text-xs text-slate-500">Fetching subject-wise marks from server…</p>
          </div>
        ) : data ? (
          <div className="space-y-4 py-2">
            {/* Student Info Card */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-navy-100 bg-navy-50/60 p-3.5 text-xs">
              <div>
                <span className="font-bold text-sm text-navy-900 block">{data.studentName}</span>
                <span className="text-slate-500">
                  Student ID: <strong className="font-mono text-royal-700">{data.studentId}</strong>
                </span>
              </div>
              <div className="flex items-center gap-3">
                {data.rollNo && (
                  <Badge variant="default" className="text-xs font-mono font-bold">
                    Roll No: {data.rollNo}
                  </Badge>
                )}
                {data.className && (
                  <Badge variant="outline" className="text-xs font-semibold">
                    Class {data.className}
                  </Badge>
                )}
              </div>
            </div>

            {/* Overall indicators - only show values if NOT null */}
            {(data.overallPercentage !== null ||
              data.bestSubject !== null ||
              data.totalSubjects !== null ||
              data.result !== null) && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                {data.overallPercentage !== null && (
                  <div className="rounded-lg border border-navy-100 bg-white p-3">
                    <span className="text-[10px] text-slate-400 uppercase block font-medium">Overall %</span>
                    <span className="font-mono text-sm font-bold text-navy-900">
                      {data.overallPercentage}%
                    </span>
                  </div>
                )}
                {data.bestSubject !== null && (
                  <div className="rounded-lg border border-navy-100 bg-white p-3">
                    <span className="text-[10px] text-slate-400 uppercase block font-medium">Best Subject</span>
                    <span className="font-semibold text-sm text-navy-900 truncate block">
                      {data.bestSubject}
                    </span>
                  </div>
                )}
                {data.totalSubjects !== null && (
                  <div className="rounded-lg border border-navy-100 bg-white p-3">
                    <span className="text-[10px] text-slate-400 uppercase block font-medium">Total Subjects</span>
                    <span className="font-mono text-sm font-bold text-navy-900">
                      {data.totalSubjects}
                    </span>
                  </div>
                )}
                {data.result !== null && (
                  <div className="rounded-lg border border-navy-100 bg-white p-3">
                    <span className="text-[10px] text-slate-400 uppercase block font-medium">Status</span>
                    <span className="font-bold text-sm text-emerald-600 block">
                      {data.result}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Subject-Wise Table */}
            <div className="rounded-lg border border-navy-100 overflow-hidden">
              <Table>
                <TableHeader className="bg-navy-50/70">
                  <TableRow>
                    <TableHead className="text-[11px] font-bold text-navy-900">Subject</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-right">Max Marks</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-right">Obtained</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-right">Percentage</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-center">Grade</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-center">Result</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.subjects && data.subjects.length > 0 ? (
                    data.subjects.map((sub, idx) => (
                      <TableRow key={idx} className="hover:bg-navy-50/40">
                        <TableCell className="font-semibold text-xs text-navy-900">
                          {sub.subjectName}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-right text-slate-500">
                          {sub.maximumMarks}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-right font-bold text-royal-700">
                          {sub.obtainedMarks}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-right font-semibold">
                          {sub.percentage != null ? `${sub.percentage}%` : "—"}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={gradeVariant(sub.grade)} className="text-[10px] font-bold">
                            {sub.grade || "—"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge
                            variant={sub.result?.toUpperCase() === "PASS" ? "success" : "error"}
                            className="text-[10px] font-bold"
                          >
                            {sub.result || "—"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-xs text-slate-400">
                        No subject marks entered yet for this student.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </div>
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-slate-500">
            No subject marks found for this student.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

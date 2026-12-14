import * as React from "react";
import { Eye, CalendarCheck, ClipboardEdit, Users } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { SearchBar, StatusBadge } from "@/components/shared/DataControls";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { useTeacherStudents } from "@/context/TeacherStudentsContext";
import { initials, formatDate } from "@/lib/utils";
import type { TeacherAssignedStudent } from "@/services/api/teacher";

export default function MyStudentsPage() {
  const { students, loading } = useTeacherStudents();
  const [query, setQuery] = React.useState("");
  const [viewStudent, setViewStudent] = React.useState<TeacherAssignedStudent | null>(null);

  const filtered = React.useMemo(() => {
    return students.filter((s) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        (s.rollNumber ? s.rollNumber.toLowerCase().includes(q) : false) ||
        (s.classSection ? s.classSection.toLowerCase().includes(q) : false)
      );
    });
  }, [students, query]);

  const classSectionDisplay = students[0]?.classSection || "—";

  return (
    <div>
      <PageHeader
        title="My Students"
        description={`Students assigned to Class ${classSectionDisplay}.`}
      />

      <Card>
        <div className="border-b border-navy-100 p-4">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search by student name, ID, roll no, class…"
            className="sm:max-w-sm"
          />
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={Users} title="No students found" description="No students match your search criteria." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Roll No.</TableHead>
                <TableHead>Attendance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s) => (
                <TableRow key={s.studentId}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarFallback>{initials(s.studentName)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <span className="font-medium text-navy-900">{s.studentName}</span>
                        <p className="text-xs text-slate-400">{s.studentId}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{s.classSection}</TableCell>
                  <TableCell>{s.rollNumber}</TableCell>
                  <TableCell>100%</TableCell>
                  <TableCell><StatusBadge status="Active" /></TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => setViewStudent(s)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Dialog open={!!viewStudent} onOpenChange={(v) => !v && setViewStudent(null)}>
        <DialogContent>
          {viewStudent && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>{initials(viewStudent.studentName)}</AvatarFallback>
                  </Avatar>
                  {viewStudent.studentName}
                </DialogTitle>
                <DialogDescription>
                  Student ID: {viewStudent.studentId} · Roll No. {viewStudent.rollNumber} · Class {viewStudent.classSection}
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase text-slate-400">Date of Birth</p>
                  <p className="font-medium text-navy-900">{viewStudent.dateOfBirth ? formatDate(viewStudent.dateOfBirth) : "—"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-slate-400">Gender</p>
                  <p className="font-medium text-navy-900">{viewStudent.gender || "—"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-slate-400">Parent Name</p>
                  <p className="font-medium text-navy-900">{viewStudent.parentName || "—"}</p>
                </div>
                <div>
                  <p className="text-xs uppercase text-slate-400">Parent Phone</p>
                  <p className="font-medium text-navy-900">{viewStudent.parentPhone || "—"}</p>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => setViewStudent(null)}>
                  <CalendarCheck className="h-4 w-4" /> Close
                </Button>
                <Button variant="primary" size="sm" className="flex-1" onClick={() => setViewStudent(null)}>
                  <ClipboardEdit className="h-4 w-4" /> Done
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

import * as React from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Eye, Trash2, Users, MoreHorizontal, Phone } from "lucide-react";
import { PageHeader, EmptyState, ConfirmDialog } from "@/components/shared/Shared";
import { SearchBar, Pagination } from "@/components/shared/DataControls";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { usePagination } from "@/hooks/usePagination";
import { studentsService } from "@/services/students";
import { classes } from "@/data/classes";
import { useClasses } from "@/hooks/useClasses";
import { initials } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import type { Student } from "@/types";
import { AddStudentDialog } from "./AddStudentDialog";

export default function StudentsListPage() {
  const [students, setStudents] = React.useState<Student[] | null>(null);
  const [query, setQuery] = React.useState("");
  const [classFilter, setClassFilter] = React.useState<string>("all");
  const [addOpen, setAddOpen] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<Student | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  const load = React.useCallback(() => {
    studentsService
      .list()
      .then((data) => {
        setStudents(data);
      })
      .catch((err) => {
        setStudents([]);
        const message = err?.response?.data?.message || err?.message || "Failed to load students.";
        toast({ title: "Error", description: message, variant: "error" });
      });
  }, [toast]);

  React.useEffect(() => {
    load();
  }, [load]);

  const { classes: apiClasses } = useClasses();
  const eligibleClasses = React.useMemo(() => {
    return apiClasses.length > 0
      ? apiClasses.map((c) => ({
          id: c.classId,
          name: c.className,
          section: c.section,
        }))
      : classes.filter((c) => !["Nursery", "LKG", "UKG"].includes(c.name));
  }, [apiClasses]);

  const filtered = React.useMemo(() => {
    if (!students) return [];
    return students.filter((s) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        q.length === 0 ||
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        (s.fatherPhone ? s.fatherPhone.toLowerCase().includes(q) : false);

      const targetClass = `${s.className}${s.section ? `-${s.section}` : ""}`;
      const matchesClass =
        classFilter === "all" ||
        s.classId === classFilter ||
        targetClass === classFilter ||
        s.className === classFilter;

      return matchesQuery && matchesClass;
    });
  }, [students, query, classFilter]);

  const { page, setPage, pageCount, pageItems, totalItems, pageSize } = usePagination(filtered, 8);

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const res = await studentsService.remove(deleteTarget.id);
      const msg = res?.message || `${deleteTarget.name} has been deleted.`;
      toast({ title: "Student removed", description: msg, variant: "success" });
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to delete student.";
      toast({ title: "Error", description: msg, variant: "error" });
    }
  }

  return (
    <div>
      <PageHeader
        title="Student Management"
        description="View, add and manage every enrolled student across the school."
        action={
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add Student
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-navy-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar value={query} onChange={setQuery} placeholder="Search by name, ID or phone…" className="sm:max-w-sm" />
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="sm:w-48"><SelectValue placeholder="Filter by class" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {eligibleClasses.map((c) => (
                <SelectItem key={c.id} value={`${c.name}-${c.section}`}>Class {c.name} - {c.section}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {students === null ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No students found"
            description="Try adjusting your search or filters, or add a new student."
            action={<Button variant="primary" size="sm" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Add Student</Button>}
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Class &amp; Section</TableHead>
                  <TableHead>Roll Number</TableHead>
                  <TableHead>Parent Phone</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.map((s) => (
                  <TableRow key={s.id} className="cursor-pointer" onClick={() => navigate(`/admin/students/${s.id}`)}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback>{initials(s.name)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-navy-900">{s.name}</p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-xs text-slate-400">{s.id}</span>
                            {s.hostel === "Yes" && (
                              <span className="inline-flex items-center rounded px-1 py-0.2 text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                                Hostel
                              </span>
                            )}
                            {s.transport === "Yes" && (
                              <span className="inline-flex items-center rounded px-1 py-0.2 text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                Transport
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{s.className}{s.section ? `-${s.section}` : ""}</TableCell>
                    <TableCell>{s.rollNo}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1.5 text-xs text-slate-600">
                        <Phone className="h-3 w-3 text-navy-400" /> {s.fatherPhone || "—"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => navigate(`/admin/students/${s.id}`)}>
                            <Eye className="h-4 w-4" /> View Profile
                          </DropdownMenuItem>
                          <DropdownMenuItem destructive onClick={() => setDeleteTarget(s)}>
                            <Trash2 className="h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination page={page} pageCount={pageCount} onPageChange={setPage} totalItems={totalItems} pageSize={pageSize} />
          </>
        )}
      </Card>

      <AddStudentDialog open={addOpen} onOpenChange={setAddOpen} onSaved={load} />
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Delete student record?"
        description={`This will permanently remove ${deleteTarget?.name ?? "this student"}'s record. This action cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}

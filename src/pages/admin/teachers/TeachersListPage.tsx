import * as React from "react";
import { Plus, Eye, Pencil, Trash2, GraduationCap, MoreHorizontal, Mail, Phone } from "lucide-react";
import { PageHeader, EmptyState, ConfirmDialog } from "@/components/shared/Shared";
import { SearchBar, Pagination, StatusBadge } from "@/components/shared/DataControls";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { usePagination } from "@/hooks/usePagination";
import { teachersService } from "@/services/teachers";
import { initials, formatDate } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import type { Teacher } from "@/types";
import { AddTeacherDialog } from "./AddTeacherDialog";
import { EditTeacherDialog } from "./EditTeacherDialog";

export default function TeachersListPage() {
  const [teachers, setTeachers] = React.useState<Teacher[] | null>(null);
  const [query, setQuery] = React.useState("");
  const [addOpen, setAddOpen] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<Teacher | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Teacher | null>(null);
  const { toast } = useToast();

  const load = React.useCallback(() => {
    teachersService
      .list()
      .then(setTeachers)
      .catch((err) => {
        setTeachers([]);
        const message = err?.response?.data?.message || err?.message || "Failed to load teachers.";
        toast({ title: "Error", description: message, variant: "error" });
      });
  }, [toast]);

  React.useEffect(() => {
    load();
  }, [load]);

  const filtered = React.useMemo(() => {
    if (!teachers) return [];
    return teachers.filter(
      (t) =>
        query.trim().length === 0 ||
        t.name.toLowerCase().includes(query.toLowerCase()) ||
        t.subject.toLowerCase().includes(query.toLowerCase()) ||
        t.employeeId.toLowerCase().includes(query.toLowerCase())
    );
  }, [teachers, query]);

  const { page, setPage, pageCount, pageItems, totalItems, pageSize } = usePagination(filtered, 8);

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      const res = await teachersService.remove(deleteTarget.id);
      const msg = res?.message || `${deleteTarget.name} has been removed.`;
      toast({ title: "Teacher removed", description: msg, variant: "success" });
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to delete teacher.";
      toast({ title: "Error", description: msg, variant: "error" });
    }
  }

  return (
    <div>
      <PageHeader
        title="Teacher Management"
        description="Manage teaching staff, subjects and class assignments."
        action={<Button variant="primary" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Add Teacher</Button>}
      />

      <Card>
        <div className="border-b border-navy-100 p-4">
          <SearchBar value={query} onChange={setQuery} placeholder="Search by name, subject or employee ID…" className="sm:max-w-sm" />
        </div>

        {teachers === null ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={GraduationCap} title="No teachers found" description="Try a different search term, or add a new teacher." />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Teacher</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Assigned Class</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Joining Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar><AvatarFallback>{initials(t.name)}</AvatarFallback></Avatar>
                        <div>
                          <p className="font-medium text-navy-900">{t.name}</p>
                          <p className="text-xs text-slate-400">{t.employeeId}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{t.subject}</TableCell>
                    <TableCell>{t.assignedClasses.join(", ")}</TableCell>
                    <TableCell>
                      <div className="space-y-0.5 text-xs text-slate-500">
                        <p className="flex items-center gap-1"><Mail className="h-3 w-3" /> {t.email}</p>
                        <p className="flex items-center gap-1"><Phone className="h-3 w-3" /> {t.phone}</p>
                      </div>
                    </TableCell>
                    <TableCell>{formatDate(t.joiningDate)}</TableCell>
                    <TableCell><StatusBadge status={t.status} /></TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => toast({ title: t.name, description: `${t.subject} · ${t.qualification}` })}>
                            <Eye className="h-4 w-4" /> View Profile
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setEditTarget(t)}>
                            <Pencil className="h-4 w-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem destructive onClick={() => setDeleteTarget(t)}>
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

      <AddTeacherDialog open={addOpen} onOpenChange={setAddOpen} onSaved={load} />
      <EditTeacherDialog open={!!editTarget} onOpenChange={(v) => !v && setEditTarget(null)} teacher={editTarget} onSaved={load} />
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        title="Remove teacher?"
        description={`This will remove ${deleteTarget?.name ?? "this teacher"} from the staff directory.`}
        confirmLabel="Remove"
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}

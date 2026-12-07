import * as React from "react";
import { UserRound, Phone, Mail } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { SearchBar, Pagination } from "@/components/shared/DataControls";
import { Card } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { usePagination } from "@/hooks/usePagination";
import { studentsService } from "@/services/students";
import { initials } from "@/lib/utils";
import type { Student } from "@/types";

export default function ParentsPage() {
  const [studentsList, setStudentsList] = React.useState<Student[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    let active = true;
    studentsService
      .list()
      .then((data) => {
        if (active) setStudentsList(data);
      })
      .catch(() => {
        if (active) setStudentsList([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const parents = React.useMemo(
    () =>
      studentsList.map((s) => ({
        id: `PAR-${s.id}`,
        name: s.fatherName || `Parent of ${s.name}`,
        relation: "Parent / Guardian" as const,
        phone: s.fatherPhone || "—",
        email: s.parentEmail || "—",
        studentName: s.name,
        className: s.section ? `${s.className}-${s.section}` : s.className,
      })),
    [studentsList]
  );

  const filtered = parents.filter(
    (p) =>
      query.trim().length === 0 ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.studentName.toLowerCase().includes(query.toLowerCase())
  );
  const { page, setPage, pageCount, pageItems, totalItems, pageSize } = usePagination(filtered, 10);

  return (
    <div>
      <PageHeader title="Parents" description="Directory of parent and guardian contacts linked to enrolled students." />
      <Card>
        <div className="border-b border-navy-100 p-4">
          <SearchBar value={query} onChange={setQuery} placeholder="Search by parent or student name…" className="sm:max-w-sm" />
        </div>
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={UserRound} title="No parents found" />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Parent</TableHead>
                  <TableHead>Relation</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Contact</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageItems.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar><AvatarFallback>{initials(p.name)}</AvatarFallback></Avatar>
                        <span className="font-medium text-navy-900">{p.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>{p.relation}</TableCell>
                    <TableCell>{p.studentName}</TableCell>
                    <TableCell>{p.className}</TableCell>
                    <TableCell>
                      <div className="space-y-0.5 text-xs text-slate-500">
                        <p className="flex items-center gap-1"><Phone className="h-3 w-3" /> {p.phone}</p>
                        <p className="flex items-center gap-1"><Mail className="h-3 w-3" /> {p.email}</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination page={page} pageCount={pageCount} onPageChange={setPage} totalItems={totalItems} pageSize={pageSize} />
          </>
        )}
      </Card>
    </div>
  );
}

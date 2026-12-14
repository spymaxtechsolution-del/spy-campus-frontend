import * as React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Phone, Mail, MapPin, Droplet, Cake, Hash, Pencil } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { StatusBadge } from "@/components/shared/DataControls";
import { EmptyState } from "@/components/shared/Shared";
import { Skeleton } from "@/components/ui/skeleton";
import { getAdminStudentProfile, type UpdateStudentPayload } from "@/services/api/admin";
import type { StudentProfileData } from "@/services/api/student";
import { resolveAdminSchoolId } from "@/services/teachers";
import { initials, formatDate, formatCurrency } from "@/lib/utils";
import type { MarkEntry, HomeworkItem, FeeRecord, Notice } from "@/types";
import { useToast } from "@/components/ui/toast";
import { StudentAdminAvatar } from "@/components/profile/StudentAdminAvatar";
import { EditStudentDialog } from "./EditStudentDialog";

export default function StudentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [student, setStudent] = React.useState<StudentProfileData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [editDialogOpen, setEditDialogOpen] = React.useState(false);

  const handleProfileSaved = React.useCallback(
    (updatedData: UpdateStudentPayload) => {
      // Optimistically update the UI immediately
      setStudent((prev) =>
        prev
          ? {
              ...prev,
              classSection: updatedData.classSection,
              rollNumber: updatedData.rollNumber,
              phone: updatedData.phone,
            }
          : null
      );

      // Silently sync latest data from server
      if (id) {
        (async () => {
          try {
            const schoolId = await resolveAdminSchoolId();
            const res = await getAdminStudentProfile(id, schoolId);
            if (res.data.success && res.data.data) {
              setStudent(res.data.data);
            }
          } catch {
            // Keep optimistic update if re-fetch fails
          }
        })();
      }
    },
    [id]
  );

  React.useEffect(() => {
    if (!id) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    (async () => {
      try {
        const schoolId = await resolveAdminSchoolId();
        const res = await getAdminStudentProfile(id, schoolId);
        if (isMounted) {
          if (res.data.success && res.data.data) {
            setStudent(res.data.data);
          } else {
            toast({
              title: "Error",
              description: res.data.message || "Failed to load student profile.",
              variant: "error",
            });
          }
        }
      } catch (err: any) {
        if (isMounted) {
          const msg = err?.response?.data?.message || err?.message || "Failed to load student profile.";
          toast({ title: "Error", description: msg, variant: "error" });
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [id, toast]);

  if (loading) {
    return (
      <div>
        <Button variant="ghost" size="sm" className="mb-4" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" /> Back to Students
        </Button>
        <Card className="mb-5 p-6">
          <div className="flex items-center gap-5">
            <Skeleton className="h-20 w-20 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-64" />
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card className="p-6">
            <Skeleton className="h-40 w-full" />
          </Card>
          <Card className="p-6">
            <Skeleton className="h-40 w-full" />
          </Card>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <EmptyState
        title="Student not found"
        description="This student record doesn't exist or may have been removed."
        action={<Button onClick={() => navigate(-1)}>Go back</Button>}
      />
    );
  }

  const marks: MarkEntry[] = [];
  const homework: HomeworkItem[] = [];
  const fee = null as FeeRecord | null;
  const relevantNotices: Notice[] = [];

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" /> Back to Students
        </Button>
        <Button
          variant="primary"
          size="sm"
          className="gap-2"
          onClick={() => setEditDialogOpen(true)}
        >
          <Pencil className="h-4 w-4" /> Edit Profile
        </Button>
      </div>

      <Card className="mb-5">
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <StudentAdminAvatar
            studentId={student.studentId}
            studentName={student.studentName}
            className="h-20 w-20 text-xl"
          />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-navy-900">{student.studentName}</h2>
              <StatusBadge status="Active" />
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2 text-xs gap-1.5"
                onClick={() => setEditDialogOpen(true)}
              >
                <Pencil className="h-3 w-3" /> Edit
              </Button>
            </div>
            <p className="text-sm text-slate-500">
              {student.admissionNumber || student.studentId} · Class {student.classSection} · Roll No. {student.rollNumber}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
              <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-navy-400" /> {student.phone || student.fatherMobile || "—"}</span>
              <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-navy-400" /> {student.email || "—"}</span>
              <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-navy-400" /> {student.address || "—"}</span>
              <span className="flex items-center gap-1.5"><Droplet className="h-3.5 w-3.5 text-navy-400" /> {student.bloodGroup || "—"}</span>
              <span className="flex items-center gap-1.5"><Cake className="h-3.5 w-3.5 text-navy-400" /> {student.dateOfBirth ? formatDate(student.dateOfBirth) : "—"}</span>
            </div>
          </div>
          <div className="rounded-xl bg-navy-50 p-4 text-center sm:min-w-[140px]">
            <p className="font-display text-2xl font-bold text-navy-900">100%</p>
            <p className="text-xs text-slate-500">Attendance</p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="details">
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="marks">Marks</TabsTrigger>
          <TabsTrigger value="homework">Homework</TabsTrigger>
          <TabsTrigger value="fees">Fees</TabsTrigger>
          <TabsTrigger value="notices">Notices</TabsTrigger>
        </TabsList>

        <TabsContent value="details">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Parent Information</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <InfoRow label="Father's Name" value={student.fatherName || "—"} />
                <InfoRow label="Mother's Name" value={student.motherName || "—"} />
                <InfoRow label="Father's Mobile" value={student.fatherMobile || "—"} />
                <InfoRow label="Mother's Mobile" value={student.motherMobile || "—"} />
                <InfoRow label="Occupation" value={student.occupation || "—"} />
                <InfoRow label="Parent Email" value={student.email || "—"} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Address &amp; Emergency Contact</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <InfoRow label="Address" value={student.address || "—"} full />
                <InfoRow label="Emergency Contact" value={student.contactName || "—"} />
                <InfoRow label="Relationship" value={student.relationship || "—"} />
                <InfoRow label="Emergency Phone" value={student.contactPhone || "—"} />
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader><CardTitle>Academic &amp; Facility Details</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3 lg:grid-cols-6">
                <InfoRow label="Admission Number" value={student.admissionNumber || student.studentId} />
                <InfoRow label="Admission Date" value={student.admissionDate ? formatDate(student.admissionDate) : "—"} />
                <InfoRow label="Previous School" value={student.previousSchool || "—"} />
                <InfoRow label="Previous Board" value={student.previousBoard || "—"} />
                <InfoRow
                  label="Hostel"
                  value={
                    student.hostel !== undefined
                      ? (typeof student.hostel === "boolean" ? (student.hostel ? "Yes" : "No") : String(student.hostel))
                      : "No"
                  }
                />
                <InfoRow
                  label="Transport"
                  value={
                    student.transport !== undefined
                      ? (typeof student.transport === "boolean" ? (student.transport ? "Yes" : "No") : String(student.transport))
                      : "No"
                  }
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="marks">
          <Card>
            <CardHeader><CardTitle>Mid-Term Examination Results</CardTitle></CardHeader>
            <CardContent className="pt-0">
              {marks.length === 0 ? (
                <EmptyState title="No marks recorded" description="Results for this student haven't been entered yet." />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Subject</TableHead>
                      <TableHead>Max Marks</TableHead>
                      <TableHead>Obtained</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>Remarks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {marks.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell className="font-medium text-navy-800">{m.subject}</TableCell>
                        <TableCell>{m.maxMarks}</TableCell>
                        <TableCell>{m.obtainedMarks}</TableCell>
                        <TableCell><StatusBadge status={m.obtainedMarks >= 33 ? "Paid" : "Overdue"} /> <span className="ml-1">{m.grade}</span></TableCell>
                        <TableCell className="text-slate-500">{m.remarks ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="homework">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {homework.map((h) => (
              <Card key={h.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium text-navy-900">{h.title}</p>
                    <StatusBadge status={h.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{h.subject} · Due {formatDate(h.dueDate)}</p>
                  <p className="mt-2 text-sm text-slate-600">{h.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="fees">
          <Card>
            <CardContent className="p-5">
              {fee ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <InfoRow label="Total Fee" value={formatCurrency(fee.totalFee)} />
                    <InfoRow label="Paid" value={formatCurrency(fee.paid)} />
                    <InfoRow label="Pending" value={formatCurrency(fee.pending)} />
                    <InfoRow label="Due Date" value={formatDate(fee.dueDate)} />
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
                      <span>Payment Progress</span>
                      <StatusBadge status={fee.status} />
                    </div>
                    <Progress value={Math.round((fee.paid / fee.totalFee) * 100)} />
                  </div>
                </div>
              ) : (
                <EmptyState title="No fee record" />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notices">
          <div className="space-y-3">
            {relevantNotices.map((n) => (
              <Card key={n.id}>
                <CardContent className="flex items-start justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium text-navy-900">{n.title}</p>
                    <p className="mt-1 text-sm text-slate-500">{n.description}</p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{formatDate(n.date)}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <EditStudentDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        student={student}
        onSaved={handleProfileSaved}
      />
    </div>
  );
}

function InfoRow({ label, value, full }: { label: string; value: string; full?: boolean }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
        <Hash className="h-3 w-3" /> {label}
      </p>
      <p className="mt-0.5 font-medium text-navy-800">{value}</p>
    </div>
  );
}

import * as React from "react";
import { Plus, Megaphone, Calendar, Users2, ArrowRight } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FormField } from "@/components/shared/FormField";
import { getStoredNotices } from "@/data/notices";
import { classes } from "@/data/classes";
import { useClasses } from "@/hooks/useClasses";
import { formatDate } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/context/AuthContext";
import { NoticeDetailsModal } from "@/components/notices/NoticeDetailsModal";
import { noticesService, formatAudienceForApi, normalizeCategory } from "@/services/notices";
import { resolveAdminSchoolId } from "@/services/teachers";
import type { Notice } from "@/types";

const CATEGORY_VARIANT = {
  General: "default",
  Exam: "sky",
  Event: "gold",
  Holiday: "success",
  Urgent: "error",
} as const;

export default function NoticesPage() {
  const { user } = useAuth();
  const { classes: apiClasses } = useClasses();
  const availableClasses = React.useMemo(() => {
    return apiClasses.length > 0
      ? apiClasses.map((c) => ({
          id: c.classId,
          name: c.className,
          section: c.section,
        }))
      : classes;
  }, [apiClasses]);

  const [noticesList, setNoticesList] = React.useState<Notice[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [addOpen, setAddOpen] = React.useState(false);
  const [selectedNotice, setSelectedNotice] = React.useState<Notice | null>(null);

  const [form, setForm] = React.useState({
    title: "",
    description: "",
    category: "General" as Notice["category"],
    targetAudience: "Everyone" as Notice["targetAudience"],
    targetClass: "",
  });
  const { toast } = useToast();

  const fetchNotices = React.useCallback(async () => {
    try {
      setLoading(true);
      const sId = user?.schoolId || (await resolveAdminSchoolId());
      const data = await noticesService.getAdminNotices(sId);
      setNoticesList(data);
    } catch (err) {
      console.warn("Failed to fetch notices from API, using fallback:", err);
      setNoticesList(getStoredNotices());
    } finally {
      setLoading(false);
    }
  }, [user?.schoolId]);

  React.useEffect(() => {
    fetchNotices();
    window.addEventListener("notices-updated", fetchNotices);
    return () => window.removeEventListener("notices-updated", fetchNotices);
  }, [fetchNotices]);

  async function handleCreate() {
    if (!form.title.trim() || !form.description.trim()) {
      toast({
        title: "Missing information",
        description: "Title and description are required.",
        variant: "error",
      });
      return;
    }

    const apiAudience = formatAudienceForApi(form.targetAudience);
    if (apiAudience === "CLASS" && !form.targetClass.trim()) {
      toast({
        title: "Missing Class",
        description: "Please select a target class for class-specific notice.",
        variant: "error",
      });
      return;
    }

    setSubmitting(true);
    try {
      const sId = user?.schoolId || (await resolveAdminSchoolId());
      await noticesService.createNotice({
        schoolId: sId,
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        targetAudience: apiAudience,
        targetClass: apiAudience === "CLASS" ? form.targetClass : "",
      });

      toast({
        title: "Notice published",
        description: form.title,
        variant: "success",
      });
      setAddOpen(false);
      setForm({
        title: "",
        description: "",
        category: "General",
        targetAudience: "Everyone",
        targetClass: "",
      });
      await fetchNotices();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to publish notice.";
      toast({
        title: "Error",
        description: msg,
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteNotice(id: string) {
    try {
      const sId = user?.schoolId || (await resolveAdminSchoolId());
      await noticesService.deleteNotice(id, sId);
      toast({
        title: "Notice deleted",
        description: "Notice removed successfully.",
        variant: "success",
      });
      setNoticesList((prev) => prev.filter((n) => n.id !== id));
      setSelectedNotice(null);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to delete notice.";
      toast({
        title: "Error",
        description: msg,
        variant: "error",
      });
      throw err;
    }
  }

  return (
    <div>
      <PageHeader
        title="Notice Board"
        description="Publish and manage announcements for students, teachers or the whole school."
        action={
          <Button variant="primary" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> New Notice
          </Button>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="p-5">
              <div className="flex items-center justify-between mb-3">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-6 w-3/4 mb-2" />
              <Skeleton className="h-4 w-full mb-1" />
              <Skeleton className="h-4 w-2/3 mb-4" />
              <div className="pt-3 border-t border-navy-50 flex justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-16" />
              </div>
            </Card>
          ))}
        </div>
      ) : noticesList.length === 0 ? (
        <EmptyState icon={Megaphone} title="No notices published" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {noticesList.map((n) => (
            <Card
              key={n.id}
              onClick={() => setSelectedNotice(n)}
              className="cursor-pointer transition-all hover:border-royal-300 hover:shadow-md active:scale-[0.99] group flex flex-col justify-between"
            >
              <CardContent className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <Badge variant={CATEGORY_VARIANT[normalizeCategory(n.category)]}>{n.category}</Badge>
                    <span className="flex items-center gap-1 text-xs text-slate-400">
                      <Calendar className="h-3 w-3" /> {formatDate(n.date)}
                    </span>
                  </div>
                  <p className="mt-3 font-display font-semibold text-navy-900 group-hover:text-royal-700 transition-colors">
                    {n.title}
                  </p>
                  <p className="mt-1.5 line-clamp-3 text-sm text-slate-600">{n.description}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-navy-50 flex items-center justify-between text-xs text-slate-400 group-hover:text-royal-600 transition-colors">
                  <div className="flex items-center gap-1.5">
                    <Users2 className="h-3 w-3" />
                    <span>
                      {n.targetAudience === "Specific Class"
                        ? `Class ${n.targetClass}`
                        : n.targetAudience}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-medium text-royal-600 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span>View Notice</span>
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Notice Details Modal (Opens when clicking any notice card) */}
      <NoticeDetailsModal
        notice={selectedNotice}
        open={!!selectedNotice}
        onOpenChange={(open) => !open && setSelectedNotice(null)}
        onDelete={handleDeleteNotice}
        isAdmin
      />

      {/* Create Notice Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Notice</DialogTitle>
            <DialogDescription>Publish an announcement to the selected audience.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <FormField label="Title" htmlFor="n-title" required>
              <Input
                id="n-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Annual Day Celebration"
              />
            </FormField>
            <FormField label="Description" htmlFor="n-desc" required>
              <textarea
                id="n-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={4}
                placeholder="Write the notice details…"
                className="flex w-full rounded-lg border border-navy-200 bg-white px-3.5 py-2 text-sm text-navy-900 placeholder:text-slate-400 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-400"
              />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Category" htmlFor="n-cat">
                <Select
                  value={form.category}
                  onValueChange={(v) =>
                    setForm({ ...form, category: v as Notice["category"] })
                  }
                >
                  <SelectTrigger id="n-cat">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(["General", "Exam", "Event", "Holiday", "Urgent"] as const).map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
              <FormField label="Target Audience" htmlFor="n-target">
                <Select
                  value={form.targetAudience}
                  onValueChange={(v) =>
                    setForm({ ...form, targetAudience: v as Notice["targetAudience"] })
                  }
                >
                  <SelectTrigger id="n-target">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(["Everyone", "Students", "Teachers", "Specific Class"] as const).map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            </div>
            {form.targetAudience === "Specific Class" && (
              <FormField label="Class" htmlFor="n-class">
                <Select
                  value={form.targetClass}
                  onValueChange={(v) => setForm({ ...form, targetClass: v })}
                >
                  <SelectTrigger id="n-class">
                    <SelectValue placeholder="Select class" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableClasses.map((c) => (
                      <SelectItem key={c.id} value={`${c.name}-${c.section}`}>
                        {c.name}-{c.section}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormField>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleCreate} disabled={submitting}>
              {submitting ? "Publishing..." : "Publish Notice"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

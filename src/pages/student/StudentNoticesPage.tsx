import * as React from "react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Megaphone, Calendar, Users2, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getStudentById } from "@/data/students";
import { getStoredNotices } from "@/data/notices";
import { formatDate } from "@/lib/utils";
import { NoticeDetailsModal } from "@/components/notices/NoticeDetailsModal";
import { noticesService, normalizeCategory } from "@/services/notices";
import type { Notice } from "@/types";

const CATEGORY_VARIANT = {
  General: "default",
  Exam: "sky",
  Event: "gold",
  Holiday: "success",
  Urgent: "error",
} as const;

export default function StudentNoticesPage() {
  const { user } = useAuth();
  const student = getStudentById(user?.studentId ?? "");
  const [noticesList, setNoticesList] = React.useState<Notice[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [selectedNotice, setSelectedNotice] = React.useState<Notice | null>(null);
  const [isFromApi, setIsFromApi] = React.useState(false);

  const fetchNotices = React.useCallback(async () => {
    try {
      setLoading(true);
      const data = await noticesService.getStudentNotices(user?.schoolId, user?.studentId);
      setNoticesList(data);
      setIsFromApi(true);
    } catch (err) {
      console.warn("Failed to fetch student notices from API, using fallback:", err);
      setNoticesList(getStoredNotices());
      setIsFromApi(false);
    } finally {
      setLoading(false);
    }
  }, [user?.schoolId, user?.studentId]);

  React.useEffect(() => {
    fetchNotices();
    window.addEventListener("notices-updated", fetchNotices);
    return () => window.removeEventListener("notices-updated", fetchNotices);
  }, [fetchNotices]);

  const relevant = React.useMemo(() => {
    if (isFromApi) return noticesList;
    return noticesList.filter(
      (n) =>
        n.targetAudience === "Everyone" ||
        n.targetAudience === "Students" ||
        (student &&
          n.targetAudience === "Specific Class" &&
          n.targetClass === `${student.className}-${student.section}`)
    );
  }, [isFromApi, noticesList, student]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notice Board"
        description="Official school announcements, exam dates, holiday schedules, and event updates."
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
      ) : relevant.length === 0 ? (
        <EmptyState icon={Megaphone} title="No notices for you" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {relevant.map((n) => (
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
                      {n.targetClass
                        ? `Class ${n.targetClass}`
                        : n.targetAudience === "Specific Class"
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

      {/* Notice Details Modal */}
      <NoticeDetailsModal
        notice={selectedNotice}
        open={!!selectedNotice}
        onOpenChange={(open) => !open && setSelectedNotice(null)}
      />
    </div>
  );
}

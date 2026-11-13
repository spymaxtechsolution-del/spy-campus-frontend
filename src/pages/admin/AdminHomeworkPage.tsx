import * as React from "react";
import { BookOpen, Calendar, Paperclip } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { SearchBar, StatusBadge } from "@/components/shared/DataControls";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { homework } from "@/data/homework";
import { classes } from "@/data/classes";
import { useClasses } from "@/hooks/useClasses";
import { formatDate } from "@/lib/utils";
import { HomeworkDetailsModal } from "@/components/homework/HomeworkDetailsModal";
import { useAuth } from "@/context/AuthContext";
import { homeworkService, resolveAdminSchoolId } from "@/services/homework";
import type { HomeworkItem } from "@/types";

const PRIORITY_VARIANT = { High: "error", Medium: "warning", Low: "sky" } as const;

export default function AdminHomeworkPage() {
  const { user } = useAuth();
  const [items, setItems] = React.useState<HomeworkItem[]>(homework);
  const [query, setQuery] = React.useState("");
  const [classFilter, setClassFilter] = React.useState("all");
  const [selectedHomework, setSelectedHomework] = React.useState<HomeworkItem | null>(null);

  React.useEffect(() => {
    let isMounted = true;
    const fetchHomework = async () => {
      try {
        const schoolId = user?.schoolId || (await resolveAdminSchoolId());
        if (schoolId) {
          const data = await homeworkService.getAdminHomework(schoolId);
          if (isMounted && data.length > 0) {
            setItems(data);
          }
        }
      } catch (err) {
        console.error("Failed to load admin homework:", err);
      }
    };

    fetchHomework();

    const handleUpdate = () => {
      fetchHomework();
    };

    window.addEventListener("homework-updated", handleUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener("homework-updated", handleUpdate);
    };
  }, [user]);

  const { classes: apiClasses } = useClasses();

  const involvedClasses = React.useMemo(() => {
    const list: { key: string; label: string }[] = [];
    const seen = new Set<string>();

    items.forEach((h) => {
      const key = h.className && h.section ? `${h.className}-${h.section}` : h.className || h.classId;
      if (key && !seen.has(key)) {
        seen.add(key);
        list.push({ key, label: `Class ${key}` });
      }
    });

    const classSource =
      apiClasses.length > 0
        ? apiClasses.map((c) => ({ name: c.className, section: c.section }))
        : classes;

    classSource.forEach((c) => {
      const key = `${c.name}-${c.section}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ key, label: `Class ${key}` });
      }
    });

    return list;
  }, [items, apiClasses]);

  const filtered = items.filter((h) => {
    const matchesQuery =
      query.trim().length === 0 ||
      h.title.toLowerCase().includes(query.toLowerCase()) ||
      h.subject.toLowerCase().includes(query.toLowerCase()) ||
      (h.teacherName && h.teacherName.toLowerCase().includes(query.toLowerCase()));

    const itemKey = h.className && h.section ? `${h.className}-${h.section}` : h.className;
    const matchesClass =
      classFilter === "all" ||
      h.classId === classFilter ||
      itemKey === classFilter ||
      h.className === classFilter;

    return matchesQuery && matchesClass;
  });

  return (
    <div>
      <PageHeader title="Homework" description="Monitor homework assigned by teachers across all classes." />

      <Card>
        <div className="flex flex-col gap-3 border-b border-navy-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar value={query} onChange={setQuery} placeholder="Search by title or subject…" className="sm:max-w-sm" />
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="sm:w-44"><SelectValue placeholder="Class" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {involvedClasses.map((c) => (
                <SelectItem key={c.key} value={c.key}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <CardContent className="p-4">
          {filtered.length === 0 ? (
            <EmptyState icon={BookOpen} title="No homework found" />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((h) => (
                <Card
                  key={h.id}
                  className="border-navy-100 cursor-pointer transition-all hover:border-royal-400 hover:shadow-card-hover"
                  onClick={() => setSelectedHomework(h)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <Badge variant={PRIORITY_VARIANT[h.priority]}>{h.priority} Priority</Badge>
                      <StatusBadge status={h.status} />
                    </div>
                    <p className="mt-3 font-display font-semibold text-navy-900">{h.title}</p>
                    <p className="text-xs text-slate-500">{h.subject} · Class {h.className}-{h.section}</p>
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">{h.description}</p>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> Due {formatDate(h.dueDate)}</span>
                      {h.attachmentName && <span className="flex items-center gap-1"><Paperclip className="h-3 w-3" /> Attached</span>}
                    </div>
                    <p className="mt-2 text-xs text-slate-400">By {h.teacherName}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <HomeworkDetailsModal
        homework={selectedHomework}
        open={Boolean(selectedHomework)}
        onOpenChange={(v) => !v && setSelectedHomework(null)}
      />
    </div>
  );
}

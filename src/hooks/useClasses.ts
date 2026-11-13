import * as React from "react";
import { classesService, type ClassData } from "@/services/classes";
import { getAdminSchoolId, getAdminToken } from "@/services/api/client";

export interface UseClassesOptions {
  schoolId?: string;
  enabled?: boolean;
}

export function useClasses(options: UseClassesOptions = {}) {
  const { schoolId, enabled = true } = options;
  const [classes, setClasses] = React.useState<ClassData[]>([]);
  const [loading, setLoading] = React.useState<boolean>(enabled);
  const [error, setError] = React.useState<string | null>(null);

  const resolvedSchoolId = schoolId || getAdminSchoolId() || "SCH000001";
  const hasAdminToken = Boolean(getAdminToken());

  const fetchClasses = React.useCallback(
    async (forceRefresh = false) => {
      // Classes API requires Admin JWT
      if (!enabled || !hasAdminToken) {
        setLoading(false);
        return [];
      }

      setLoading(true);
      setError(null);
      try {
        const data = await classesService.getAllClasses(resolvedSchoolId, forceRefresh);
        setClasses(data);
        return data;
      } catch (err: any) {
        const msg =
          err?.response?.data?.message || err?.message || "Failed to load classes";
        setError(msg);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [enabled, hasAdminToken, resolvedSchoolId]
  );

  React.useEffect(() => {
    fetchClasses();

    const handleUpdate = () => {
      fetchClasses(true);
    };

    window.addEventListener("classes-updated", handleUpdate);
    return () => {
      window.removeEventListener("classes-updated", handleUpdate);
    };
  }, [fetchClasses]);

  // Combined sorted class options e.g. ["6-A", "6-B", ...]
  const classOptions = React.useMemo(() => {
    return Array.from(
      new Set(
        classes
          .map((c) => classesService.formatClassLabel(c.className, c.section))
          .filter(Boolean)
      )
    ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [classes]);

  // Unique class names e.g. ["6", "7", "8", ...]
  const classNames = React.useMemo(() => {
    return Array.from(new Set(classes.map((c) => c.className).filter(Boolean))).sort(
      (a, b) => a.localeCompare(b, undefined, { numeric: true })
    );
  }, [classes]);

  // Unique sections e.g. ["A", "B", ...]
  const sections = React.useMemo(() => {
    return Array.from(new Set(classes.map((c) => c.section).filter(Boolean))).sort();
  }, [classes]);

  return {
    classes,
    loading,
    error,
    refresh: () => fetchClasses(true),
    classOptions,
    classNames,
    sections,
    formatClassLabel: classesService.formatClassLabel,
    formatClassDisplay: classesService.formatClassDisplay,
  };
}

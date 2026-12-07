export function formatSupportDateTime(value?: string | null): string {
  if (!value) return "—";
  try {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(value);
  }
}

export const SUPPORT_CATEGORIES: { value: string; label: string }[] = [
  { value: "FEES", label: "Fees" },
  { value: "TECHNICAL", label: "Technical" },
  { value: "ACADEMIC", label: "Academic" },
  { value: "ATTENDANCE", label: "Attendance" },
  { value: "GENERAL", label: "General" },
  { value: "OTHER", label: "Other" },
];

export const SUPPORT_PRIORITIES: { value: "LOW" | "MEDIUM" | "HIGH" | "URGENT"; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "URGENT", label: "Urgent" },
];

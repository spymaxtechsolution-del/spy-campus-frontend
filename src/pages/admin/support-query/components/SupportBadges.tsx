import { cn } from "@/lib/utils";

export function SupportStatusBadge({ status }: { status?: string | null }) {
  const normalized = (status || "PENDING").toUpperCase();

  let style =
    "bg-warning-50 text-warning-700 ring-warning-500/30";
  let dotColor = "bg-warning-500";
  let label = normalized;

  if (normalized === "IN_PROGRESS") {
    style = "bg-blue-50 text-blue-700 ring-blue-500/30";
    dotColor = "bg-blue-600";
    label = "IN_PROGRESS";
  } else if (normalized === "RESOLVED") {
    style = "bg-success-50 text-success-700 ring-success-500/30";
    dotColor = "bg-success-600";
    label = "RESOLVED";
  } else if (normalized === "PENDING") {
    style = "bg-amber-50 text-amber-700 ring-amber-400/40";
    dotColor = "bg-amber-500";
    label = "PENDING";
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap",
        style
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dotColor)} />
      {label}
    </span>
  );
}

export function SupportPriorityBadge({ priority }: { priority?: string | null }) {
  const normalized = (priority || "LOW").toUpperCase();

  let style = "bg-slate-100 text-slate-700 ring-slate-300/70";
  if (normalized === "MEDIUM") {
    style = "bg-blue-50 text-blue-700 ring-blue-400/40";
  } else if (normalized === "HIGH") {
    style = "bg-orange-50 text-orange-700 ring-orange-400/40";
  } else if (normalized === "URGENT") {
    style = "bg-red-50 text-red-700 ring-red-400/40";
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ring-1 ring-inset whitespace-nowrap",
        style
      )}
    >
      {normalized}
    </span>
  );
}

import * as React from "react";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function SearchBar({
  value,
  onChange,
  placeholder = "Search…",
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pl-9"
      />
    </div>
  );
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
  totalItems,
  pageSize,
}: {
  page: number;
  pageCount: number;
  onPageChange: (p: number) => void;
  totalItems: number;
  pageSize: number;
}) {
  if (pageCount <= 1) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-navy-100 px-1 py-4 sm:flex-row">
      <p className="text-xs text-slate-500">
        Showing <span className="font-medium text-navy-700">{start}-{end}</span> of{" "}
        <span className="font-medium text-navy-700">{totalItems}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <Button variant="outline" size="icon" disabled={page === 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="px-2 text-xs font-medium text-slate-600">
          Page {page} of {pageCount}
        </span>
        <Button variant="outline" size="icon" disabled={page === pageCount} onClick={() => onPageChange(page + 1)}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

const STATUS_MAP: Record<string, { variant: "success" | "warning" | "error" | "default" | "sky" | "gold"; }> = {
  Active: { variant: "success" },
  Present: { variant: "success" },
  Paid: { variant: "success" },
  PAID: { variant: "success" },
  Published: { variant: "success" },
  Completed: { variant: "success" },
  Late: { variant: "warning" },
  Partial: { variant: "warning" },
  PARTIAL: { variant: "warning" },
  Pending: { variant: "warning" },
  PENDING: { variant: "warning" },
  Processing: { variant: "sky" },
  "On Leave": { variant: "warning" },
  Inactive: { variant: "default" },
  Absent: { variant: "error" },
  Overdue: { variant: "error" },
  OVERDUE: { variant: "error" },
  Draft: { variant: "default" },
  Alumni: { variant: "sky" },
};

export function StatusBadge({ status }: { status: string }) {
  const config = STATUS_MAP[status] ?? { variant: "default" as const };
  return (
    <Badge variant={config.variant} dot>
      {status}
    </Badge>
  );
}

import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { SupportQueryStatus } from "@/services/supportQueryService";

export type SupportStatusFilter = "ALL" | SupportQueryStatus;

const STATUS_TABS: { value: SupportStatusFilter; label: string }[] = [
  { value: "ALL", label: "All Queries" },
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "RESOLVED", label: "Resolved" },
];

export interface SupportQueryFiltersProps {
  status: SupportStatusFilter;
  onStatusChange: (nextStatus: SupportStatusFilter) => void;
  pageSize: number;
  onPageSizeChange: (nextSize: number) => void;
  loading?: boolean;
  onRefresh: () => void;
}

export function SupportQueryFilters({
  status,
  onStatusChange,
  pageSize,
  onPageSizeChange,
  loading,
  onRefresh,
}: SupportQueryFiltersProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-navy-100 bg-navy-50/40 p-4 sm:flex-row sm:items-center sm:justify-between">
      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter support queries by status">
        {STATUS_TABS.map((tab) => {
          const active = status === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onStatusChange(tab.value)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all",
                active
                  ? "bg-navy-900 text-white shadow-sm"
                  : "bg-white text-slate-600 ring-1 ring-navy-100 hover:bg-navy-50 hover:text-navy-900"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Page Size + Refresh */}
      <div className="flex items-center gap-2 self-start sm:self-auto">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Rows:</span>
          <Select
            value={String(pageSize)}
            onValueChange={(val) => onPageSizeChange(Number(val))}
          >
            <SelectTrigger className="h-8 w-20 bg-white text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="20">20</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={loading}
          className="h-8 gap-1.5 bg-white text-xs"
        >
          <RotateCw className={cn("h-3.5 w-3.5", loading && "animate-spin text-royal-600")} />
          <span>Refresh</span>
        </Button>
      </div>
    </div>
  );
}

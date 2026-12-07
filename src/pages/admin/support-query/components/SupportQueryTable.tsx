import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  LifeBuoy,
  Plus,
  RotateCw,
} from "lucide-react";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/Shared";
import type {
  SupportQueryItem,
  SupportQueryPageData,
} from "@/services/supportQueryService";
import { SupportPriorityBadge, SupportStatusBadge } from "./SupportBadges";
import { formatSupportDateTime } from "../utils";

export interface SupportQueryTableProps {
  pageData: SupportQueryPageData;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onPageChange: (nextPageZeroIndexed: number) => void;
  onViewDetails: (queryId: string) => void;
  onCreateNew: () => void;
}

export function SupportQueryTable({
  pageData,
  loading,
  error,
  onRetry,
  onPageChange,
  onViewDetails,
  onCreateNew,
}: SupportQueryTableProps) {
  const { content, pageable, totalElements, totalPages, first, last } = pageData;

  if (loading) {
    return (
      <div className="space-y-3 p-5">
        {Array.from({ length: 5 }).map((_, idx) => (
          <Skeleton key={idx} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-error-50 text-error-600">
          <AlertCircle className="h-6 w-6" />
        </div>
        <div className="max-w-md space-y-1">
          <p className="font-display text-sm font-semibold text-navy-900">
            Unable to load support queries
          </p>
          <p className="text-xs text-error-600">{error}</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
          <RotateCw className="h-3.5 w-3.5" />
          Try Again
        </Button>
      </div>
    );
  }

  if (content.length === 0) {
    return (
      <div className="p-6">
        <EmptyState
          icon={LifeBuoy}
          title="No support queries found"
          description="You haven't submitted any support queries matching this filter yet."
          action={
            <Button type="button" variant="primary" size="sm" onClick={onCreateNew} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Create New Query
            </Button>
          }
        />
      </div>
    );
  }

  const currentPage = pageable.pageNumber;
  const pageSize = pageable.pageSize || 10;
  const startItem = currentPage * pageSize + 1;
  const endItem = Math.min((currentPage + 1) * pageSize, totalElements);

  return (
    <>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-navy-50/70">
            <TableRow>
              <TableHead className="text-xs font-bold text-navy-900 whitespace-nowrap">
                Query ID
              </TableHead>
              <TableHead className="text-xs font-bold text-navy-900 whitespace-nowrap">
                Subject
              </TableHead>
              <TableHead className="text-xs font-bold text-navy-900 whitespace-nowrap">
                Category
              </TableHead>
              <TableHead className="text-xs font-bold text-navy-900 whitespace-nowrap">
                Priority
              </TableHead>
              <TableHead className="text-xs font-bold text-navy-900 whitespace-nowrap">
                Status
              </TableHead>
              <TableHead className="text-xs font-bold text-navy-900 whitespace-nowrap">
                Created Date
              </TableHead>
              <TableHead className="text-xs font-bold text-navy-900 whitespace-nowrap">
                Updated Date
              </TableHead>
              <TableHead className="text-xs font-bold text-navy-900 text-right whitespace-nowrap">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {content.map((q: SupportQueryItem) => (
              <TableRow key={q.queryId} className="hover:bg-navy-50/40 transition-colors">
                <TableCell className="font-mono text-xs font-bold text-royal-700 whitespace-nowrap">
                  {q.queryId}
                </TableCell>
                <TableCell className="max-w-xs text-xs font-semibold text-navy-900">
                  <p className="truncate" title={q.subject}>
                    {q.subject}
                  </p>
                </TableCell>
                <TableCell className="text-xs whitespace-nowrap">
                  <span className="inline-flex items-center rounded-md bg-navy-100/80 px-2 py-0.5 text-[11px] font-semibold text-navy-800">
                    {q.category}
                  </span>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <SupportPriorityBadge priority={q.priority} />
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <SupportStatusBadge status={q.status} />
                </TableCell>
                <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                  {formatSupportDateTime(q.createdAt)}
                </TableCell>
                <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                  {formatSupportDateTime(q.updatedAt || q.createdAt)}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onViewDetails(q.queryId)}
                    className="h-7 gap-1.5 border-royal-200 px-2.5 text-xs text-royal-700 hover:border-royal-300 hover:bg-royal-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>View Details</span>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Backend Pagination Bar */}
      <div className="flex flex-col items-center justify-between gap-3 border-t border-navy-100 px-4 py-3 sm:flex-row">
        <p className="text-xs text-slate-500">
          Showing{" "}
          <span className="font-semibold text-navy-800">
            {totalElements === 0 ? 0 : startItem}–{endItem}
          </span>{" "}
          of <span className="font-semibold text-navy-800">{totalElements}</span> queries
        </p>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={first || currentPage <= 0}
            onClick={() => onPageChange(currentPage - 1)}
            className="h-8 gap-1 px-2.5 text-xs"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Previous</span>
          </Button>

          <span className="px-2.5 text-xs font-medium text-slate-600">
            Page {Math.min(currentPage + 1, Math.max(1, totalPages))} of{" "}
            {Math.max(1, totalPages)}
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={last || currentPage + 1 >= totalPages}
            onClick={() => onPageChange(currentPage + 1)}
            className="h-8 gap-1 px-2.5 text-xs"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </>
  );
}

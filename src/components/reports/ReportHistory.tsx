import * as React from "react";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  History,
  RotateCw,
  Download,
  FileText,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
} from "lucide-react";
import { EmptyState } from "@/components/shared/Shared";
import { formatDate } from "@/lib/utils";
import type { PaginatedReportHistory, ReportHistoryItem } from "@/services/api/reports";

interface ReportHistoryProps {
  historyData: PaginatedReportHistory | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onPageChange: (newPage: number) => void;
  onDownload: (item: ReportHistoryItem) => Promise<void>;
  downloadingId: string | null;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatStatusBadge(status?: string) {
  const s = (status || "").toUpperCase();
  if (s === "COMPLETED" || s === "SUCCESS") {
    return <Badge variant="success" className="text-[10px] font-bold">COMPLETED</Badge>;
  }
  if (s === "PENDING" || s === "PROCESSING" || s === "QUEUED") {
    return <Badge variant="warning" className="text-[10px] font-bold">{s}</Badge>;
  }
  if (s === "FAILED" || s === "ERROR") {
    return <Badge variant="error" className="text-[10px] font-bold">FAILED</Badge>;
  }
  return <Badge variant="default" className="text-[10px] font-bold">{s || "UNKNOWN"}</Badge>;
}

export function ReportHistory({
  historyData,
  loading,
  error,
  onRefresh,
  onPageChange,
  onDownload,
  downloadingId,
}: ReportHistoryProps) {
  const items = historyData?.content || [];
  const currentPage = historyData?.pageable?.pageNumber ?? historyData?.number ?? 0;
  const totalPages = historyData?.totalPages ?? 1;
  const totalElements = historyData?.totalElements ?? items.length;

  return (
    <Card className="border-navy-200 shadow-sm overflow-hidden">
      <CardHeader className="bg-navy-50/50 border-b border-navy-100 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-royal-600" />
              <CardTitle className="text-base font-bold text-navy-900">
                Generated Report History
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-slate-500 mt-0.5">
              Historical log of compiled reports available for instant download and audits.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">
              Total Reports: <strong className="font-semibold text-navy-900">{totalElements}</strong>
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={loading}
              className="gap-1.5 text-xs h-8 border-navy-200"
            >
              <RotateCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-royal-600" : ""}`} />
              <span>Refresh History</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {loading && items.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <RotateCw className="mx-auto h-7 w-7 animate-spin text-royal-600" />
            <p className="text-xs text-slate-500">Loading historical reports from server…</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center space-y-3">
            <AlertCircle className="mx-auto h-8 w-8 text-error-500" />
            <p className="text-xs font-semibold text-error-700">{error}</p>
            <Button variant="outline" size="sm" onClick={onRefresh} className="text-xs">
              Retry Loading History
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No Generated Reports Yet"
              description="No reports have been generated for this school session yet. Use the generator above to compile your first report."
              icon={FileText}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-navy-50/80">
                <TableRow className="border-b border-navy-200">
                  <TableHead className="text-[11px] font-bold text-navy-900">Report Name</TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900">Category</TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900">Format</TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900">File Name</TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900">Generated By</TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900">Generated At</TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900 text-center">
                    Records
                  </TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                    Size
                  </TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900 text-center">
                    Status
                  </TableHead>
                  <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                    Action
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-navy-100">
                {items.map((item) => {
                  const isPdf = (item.fileFormat || "").toUpperCase() === "PDF";
                  const isDownloading = downloadingId === item.reportId;

                  return (
                    <TableRow key={item.reportId} className="hover:bg-navy-50/40 text-xs">
                      {/* Report Name */}
                      <TableCell className="font-semibold text-navy-900 py-3">
                        <div className="flex items-center gap-2">
                          {isPdf ? (
                            <FileText className="h-4 w-4 text-error-500 shrink-0" />
                          ) : (
                            <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0" />
                          )}
                          <span className="truncate max-w-[200px]" title={item.reportName}>
                            {item.reportName}
                          </span>
                        </div>
                      </TableCell>

                      {/* Category */}
                      <TableCell>
                        <span className="inline-block rounded bg-navy-100/70 px-2 py-0.5 font-semibold text-[10px] text-navy-800">
                          {item.reportCategory || "GENERAL"}
                        </span>
                      </TableCell>

                      {/* Format */}
                      <TableCell>
                        <Badge
                          variant={isPdf ? "error" : "success"}
                          className="text-[9px] font-bold font-mono uppercase"
                        >
                          {item.fileFormat || (isPdf ? "PDF" : "EXCEL")}
                        </Badge>
                      </TableCell>

                      {/* File Name */}
                      <TableCell className="font-mono text-[11px] text-slate-600 max-w-[160px] truncate" title={item.fileName}>
                        {item.fileName || "—"}
                      </TableCell>

                      {/* Generated By */}
                      <TableCell className="text-slate-600 truncate max-w-[140px]" title={item.generatedBy}>
                        {item.generatedBy || "—"}
                      </TableCell>

                      {/* Generated At */}
                      <TableCell className="text-slate-600 whitespace-nowrap">
                        {item.generatedAt ? formatDate(item.generatedAt) : "—"}
                      </TableCell>

                      {/* Total Records */}
                      <TableCell className="text-center font-mono font-semibold text-navy-900">
                        {item.totalRecords ?? "—"}
                      </TableCell>

                      {/* File Size */}
                      <TableCell className="text-right font-mono text-slate-600">
                        {formatBytes(item.fileSizeBytes)}
                      </TableCell>

                      {/* Status */}
                      <TableCell className="text-center">
                        {formatStatusBadge(item.status)}
                      </TableCell>

                      {/* Action */}
                      <TableCell className="text-right py-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onDownload(item)}
                          disabled={isDownloading || item.status?.toUpperCase() === "FAILED"}
                          className="h-7 text-xs px-2.5 gap-1.5 font-semibold text-navy-800 hover:text-royal-700 border-navy-200"
                        >
                          {isDownloading ? (
                            <span className="h-3 w-3 animate-spin rounded-full border-2 border-navy-700 border-t-transparent" />
                          ) : (
                            <Download className="h-3.5 w-3.5 text-royal-600" />
                          )}
                          <span>Download</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-navy-100 px-4 py-3 text-xs text-slate-500">
            <span>
              Page {currentPage + 1} of {totalPages} ({totalElements} items)
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage <= 0 || loading}
                className="h-7 text-xs px-2.5 gap-1"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage >= totalPages - 1 || loading}
                className="h-7 text-xs px-2.5 gap-1"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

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
import { Input } from "@/components/ui/input";
import {
  FileText,
  Search,
  Calendar,
  Layers,
  ChevronLeft,
  ChevronRight,
  X,
  FileSpreadsheet,
} from "lucide-react";
import { EmptyState } from "@/components/shared/Shared";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { ReportPreviewData } from "@/services/api/reports";

interface ReportPreviewProps {
  data: ReportPreviewData | null;
  loading: boolean;
  onClose: () => void;
  onGenerate: (format: "PDF" | "EXCEL") => void;
  isGenerateLoading: boolean;
}

/**
 * Intelligent value resolver matching a header string to any object/array record representation.
 */
function resolveCell(record: any, header: string, colIndex: number): any {
  if (record == null) return "—";

  // Case 1: Record is array of values
  if (Array.isArray(record)) {
    const val = record[colIndex];
    return val !== undefined && val !== null ? val : "—";
  }

  // Case 2: Direct match with exact header string
  if (record[header] !== undefined && record[header] !== null) {
    return record[header];
  }

  // Case 3: camelCase property match (e.g., "Student Name" -> "studentName", "Fee ID" -> "feeId")
  const camel = header
    .trim()
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, chr) => chr.toUpperCase())
    .replace(/^[A-Z]/, (c) => c.toLowerCase());
  if (record[camel] !== undefined && record[camel] !== null) {
    return record[camel];
  }

  // Case 4: snake_case property match (e.g., "due_date")
  const snake = header
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
  if (record[snake] !== undefined && record[snake] !== null) {
    return record[snake];
  }

  // Case 5: Normalized alphanumeric match
  const strippedHeader = header.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const k of Object.keys(record)) {
    if (k.toLowerCase().replace(/[^a-z0-9]/g, "") === strippedHeader) {
      if (record[k] !== undefined && record[k] !== null) {
        return record[k];
      }
    }
  }

  // Fallback: Index into values
  const vals = Object.values(record);
  if (vals[colIndex] !== undefined && vals[colIndex] !== null) {
    return vals[colIndex];
  }

  return "—";
}

/**
 * Formats a cell value based on header context and value type.
 */
function formatCellValue(val: any, header: string): React.ReactNode {
  if (val === "—" || val === null || val === undefined || val === "") {
    return <span className="text-slate-400">—</span>;
  }

  const headerLower = header.toLowerCase();

  // Monetary currency formatting
  if (
    typeof val === "number" &&
    (headerLower.includes("amount") ||
      headerLower.includes("fee") ||
      headerLower.includes("paid") ||
      headerLower.includes("pending") ||
      headerLower.includes("salary") ||
      headerLower.includes("assigned") ||
      headerLower.includes("due"))
  ) {
    return (
      <span className="font-mono font-semibold text-navy-900">
        {formatCurrency(val)}
      </span>
    );
  }

  // Status badges
  if (
    headerLower.includes("status") ||
    headerLower.includes("result") ||
    val === "PAID" ||
    val === "PENDING" ||
    val === "OVERDUE" ||
    val === "PARTIAL" ||
    val === "ACTIVE" ||
    val === "INACTIVE" ||
    val === "PRESENT" ||
    val === "ABSENT" ||
    val === "PASS" ||
    val === "FAIL"
  ) {
    const s = String(val).toUpperCase();
    let variant: "success" | "warning" | "error" | "default" = "default";
    if (s === "PAID" || s === "ACTIVE" || s === "PRESENT" || s === "PASS" || s === "COMPLETED") {
      variant = "success";
    } else if (s === "PENDING" || s === "PARTIAL" || s === "LATE") {
      variant = "warning";
    } else if (s === "OVERDUE" || s === "INACTIVE" || s === "ABSENT" || s === "FAIL" || s === "FAILED") {
      variant = "error";
    }

    return (
      <Badge variant={variant} className="text-[10px] font-bold">
        {s}
      </Badge>
    );
  }

  // Dates
  if (
    (headerLower.includes("date") || headerLower.includes("at")) &&
    typeof val === "string" &&
    val.length >= 8 &&
    !isNaN(Date.parse(val))
  ) {
    return <span className="text-xs text-slate-700">{formatDate(val)}</span>;
  }

  // Code or IDs (monospace)
  if (
    headerLower.includes("id") ||
    headerLower.includes("code") ||
    headerLower.includes("roll")
  ) {
    return <span className="font-mono text-xs font-semibold text-royal-700">{String(val)}</span>;
  }

  return <span className="text-xs text-navy-900">{String(val)}</span>;
}

export function ReportPreview({
  data,
  loading,
  onClose,
  onGenerate,
  isGenerateLoading,
}: ReportPreviewProps) {
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [currentPage, setCurrentPage] = React.useState<number>(0);
  const pageSize = 15;

  if (loading) {
    return (
      <Card className="border-royal-200 shadow-sm p-8 text-center space-y-3 bg-white">
        <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-3 border-royal-600 border-t-transparent" />
        <div>
          <p className="text-sm font-bold text-navy-900">Generating Report Preview…</p>
          <p className="text-xs text-slate-500 mt-0.5">
            Querying backend report engine and compiling itemized records.
          </p>
        </div>
      </Card>
    );
  }

  if (!data) {
    return null;
  }

  const headers = Array.isArray(data.headers) ? data.headers : [];
  const rawRecords = Array.isArray(data.records) ? data.records : [];

  // Filter preview records locally by search query
  const filteredRecords = rawRecords.filter((rec) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return headers.some((h, i) => {
      const cell = resolveCell(rec, h, i);
      return cell != null && String(cell).toLowerCase().includes(q);
    });
  });

  // Local pagination for preview table
  const totalPages = Math.ceil(filteredRecords.length / pageSize) || 1;
  const paginatedRecords = filteredRecords.slice(
    currentPage * pageSize,
    (currentPage + 1) * pageSize
  );

  return (
    <Card className="border-navy-300 shadow-md overflow-hidden bg-white">
      {/* Top Header */}
      <CardHeader className="bg-navy-900 text-white p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="gold" className="text-[10px] uppercase font-bold tracking-wider">
                {data.reportType || "REPORT"}
              </Badge>
              <span className="text-xs text-slate-300">
                School ID: <strong className="font-mono text-white">{data.schoolId}</strong>
              </span>
            </div>
            <CardTitle className="text-lg sm:text-xl font-bold text-white tracking-tight">
              {data.reportName || "Official Report Preview"}
            </CardTitle>
            <CardDescription className="text-xs text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
              {(data.fromDate || data.toDate) && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-gold-400" />
                  <span>
                    Range: {data.fromDate ? formatDate(data.fromDate) : "Earliest"} –{" "}
                    {data.toDate ? formatDate(data.toDate) : "Latest"}
                  </span>
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Layers className="h-3 w-3 text-royal-300" />
                <span>
                  Total Records: <strong>{data.totalRecords ?? rawRecords.length}</strong>
                </span>
              </span>
            </CardDescription>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onGenerate("PDF")}
              disabled={isGenerateLoading}
              className="gap-1.5 text-xs bg-white/10 hover:bg-white/20 text-white border-white/20"
            >
              <FileText className="h-3.5 w-3.5 text-error-400" />
              <span>Export PDF</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onGenerate("EXCEL")}
              disabled={isGenerateLoading}
              className="gap-1.5 text-xs bg-white/10 hover:bg-white/20 text-white border-white/20"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
              <span>Export Excel</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0 bg-white/10 hover:bg-white/20 text-white border-white/20"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 space-y-4">
        {/* Dynamic Summary Cards (data.summary) */}
        {data.summary && Object.keys(data.summary).length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {Object.entries(data.summary).map(([key, val]) => {
              const keyLower = key.toLowerCase();
              let displayVal: React.ReactNode = String(val);

              if (typeof val === "number") {
                if (
                  keyLower.includes("amount") ||
                  keyLower.includes("paid") ||
                  keyLower.includes("pending") ||
                  keyLower.includes("assigned") ||
                  keyLower.includes("salary") ||
                  keyLower.includes("fee")
                ) {
                  displayVal = formatCurrency(val);
                } else if (keyLower.includes("percentage") || keyLower.includes("%")) {
                  displayVal = `${val.toFixed(1)}%`;
                } else {
                  displayVal = val.toLocaleString("en-IN");
                }
              }

              return (
                <div
                  key={key}
                  className="rounded-lg border border-navy-100 bg-navy-50/60 p-3 text-xs"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    {key}
                  </span>
                  <p className="mt-1 font-display text-base font-bold text-navy-900">
                    {displayVal}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Filter bar for preview table */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <Input
              type="text"
              placeholder="Search in preview records…"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(0);
              }}
              className="h-8 pl-8 text-xs bg-slate-50"
            />
          </div>
          <div className="text-xs text-slate-500 self-end sm:self-auto font-medium">
            Showing {filteredRecords.length === 0 ? 0 : currentPage * pageSize + 1}–
            {Math.min((currentPage + 1) * pageSize, filteredRecords.length)} of{" "}
            {filteredRecords.length} records
          </div>
        </div>

        {/* Dynamic Table Renderer */}
        {headers.length === 0 || filteredRecords.length === 0 ? (
          <EmptyState
            title="No Records Found"
            description="The selected date range and filter parameters returned zero records."
            icon={FileText}
          />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-navy-200">
            <Table>
              <TableHeader className="bg-navy-50 text-navy-900">
                <TableRow className="border-b border-navy-200 hover:bg-transparent">
                  <TableHead className="w-12 text-center text-[11px] font-bold text-navy-900">
                    #
                  </TableHead>
                  {headers.map((h, idx) => (
                    <TableHead
                      key={idx}
                      className="text-[11px] font-bold text-navy-900 whitespace-nowrap px-3 py-2.5"
                    >
                      {h}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-navy-100">
                {paginatedRecords.map((record, rIdx) => {
                  const globalRowIdx = currentPage * pageSize + rIdx + 1;
                  return (
                    <TableRow key={rIdx} className="hover:bg-navy-50/40">
                      <TableCell className="text-center font-mono text-[11px] text-slate-400 py-2.5">
                        {globalRowIdx.toString().padStart(2, "0")}
                      </TableCell>
                      {headers.map((h, cIdx) => (
                        <TableCell key={cIdx} className="whitespace-nowrap px-3 py-2.5">
                          {formatCellValue(resolveCell(record, h, cIdx), h)}
                        </TableCell>
                      ))}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Local Pagination controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-navy-100 pt-3 text-xs text-slate-500">
            <span>
              Page {currentPage + 1} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                disabled={currentPage === 0}
                className="h-7 text-xs px-2.5 gap-1"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Prev</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={currentPage >= totalPages - 1}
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

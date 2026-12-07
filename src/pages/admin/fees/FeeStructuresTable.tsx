import * as React from "react";
import {
  FileSpreadsheet,
  Search,
  Pencil,
  RotateCw,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/Shared";
import { Pagination } from "@/components/shared/DataControls";
import { usePagination } from "@/hooks/usePagination";
import { formatCurrency, formatDate } from "@/lib/utils";
import { feesService, type FeeStructureData } from "@/services/fees";
import { useClasses } from "@/hooks/useClasses";
import { useToast } from "@/components/ui/toast";
import { EditFeeStructureDialog } from "./EditFeeStructureDialog";

export interface FeeStructuresTableProps {
  refreshTrigger?: number;
  className?: string;
  onStructureUpdated?: (updated: FeeStructureData) => void;
}

export function FeeStructuresTable({
  refreshTrigger,
  className,
  onStructureUpdated,
}: FeeStructuresTableProps) {
  const { toast } = useToast();
  const { classOptions } = useClasses();

  const [structures, setStructures] = React.useState<FeeStructureData[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  // Search & Filters
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [classFilter, setClassFilter] = React.useState<string>("all");
  const [feeTypeFilter, setFeeTypeFilter] = React.useState<string>("all");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");

  // Edit Modal State
  const [editingStructure, setEditingStructure] = React.useState<FeeStructureData | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState<boolean>(false);

  // Load fee structures from API
  const loadStructures = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await feesService.getFeeStructures();
      setStructures(data);
    } catch (err: any) {
      console.error("Failed to load fee structures:", err);
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to load fee structures from server.";
      setError(msg);
      toast({
        title: "Error Loading Fee Structures",
        description: msg,
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Initial fetch and on refreshTrigger update
  React.useEffect(() => {
    loadStructures();
  }, [loadStructures, refreshTrigger]);

  // Dynamic Class Names combined from existing classes and loaded data
  const availableClasses = React.useMemo(() => {
    const set = new Set<string>();
    classOptions.forEach((c) => {
      if (c) set.add(c.trim());
    });
    structures.forEach((s) => {
      if (s.className) set.add(s.className.trim());
      if (s.targetClass) set.add(s.targetClass.trim());
    });
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }, [classOptions, structures]);

  // Dynamic Fee Types from data + standard defaults
  const availableFeeTypes = React.useMemo(() => {
    const set = new Set<string>(["MONTHLY", "HOSTEL", "TRANSPORT", "QUARTERLY", "ANNUAL", "EXAM"]);
    structures.forEach((s) => {
      if (s.feeType) set.add(s.feeType.toUpperCase().trim());
    });
    return Array.from(set).sort();
  }, [structures]);

  // Multi-field Combined Filtering
  const filteredStructures = React.useMemo(() => {
    return structures.filter((s) => {
      const q = searchQuery.trim().toLowerCase();

      // Search by Fee ID or Fee Name
      const matchesSearch =
        q.length === 0 ||
        (s.feeId && s.feeId.toLowerCase().includes(q)) ||
        (s.feeName && s.feeName.toLowerCase().includes(q));

      // Filter by Class
      const targetClass = (s.className || s.targetClass || "").toLowerCase().trim();
      const cleanClassFilter = classFilter.toLowerCase().trim();
      const matchesClass =
        classFilter === "all" ||
        targetClass === cleanClassFilter ||
        targetClass.replace(/^class\s+/i, "") === cleanClassFilter.replace(/^class\s+/i, "");

      // Filter by Fee Type
      const matchesFeeType =
        feeTypeFilter === "all" ||
        (s.feeType && s.feeType.toUpperCase() === feeTypeFilter.toUpperCase());

      // Filter by Status
      const currentStatus = (s.status || "ACTIVE").toUpperCase();
      const matchesStatus =
        statusFilter === "all" || currentStatus === statusFilter.toUpperCase();

      return matchesSearch && matchesClass && matchesFeeType && matchesStatus;
    });
  }, [structures, searchQuery, classFilter, feeTypeFilter, statusFilter]);

  // Pagination
  const {
    page,
    setPage,
    pageCount,
    pageItems,
    totalItems,
    pageSize,
  } = usePagination(filteredStructures, 10);

  // Handle Edit Action
  const handleEditClick = (struct: FeeStructureData) => {
    setEditingStructure(struct);
    setIsEditDialogOpen(true);
  };

  // Immediate update after edit save
  const handleSaved = (updated: FeeStructureData) => {
    setStructures((prev) =>
      prev.map((item) => (item.feeId === updated.feeId ? { ...item, ...updated } : item))
    );
    if (onStructureUpdated) {
      onStructureUpdated(updated);
    }
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    classFilter !== "all" ||
    feeTypeFilter !== "all" ||
    statusFilter !== "all";

  const handleResetFilters = () => {
    setSearchQuery("");
    setClassFilter("all");
    setFeeTypeFilter("all");
    setStatusFilter("all");
  };

  return (
    <Card className={`border-navy-100 shadow-sm overflow-hidden ${className || ""}`}>
      {/* Header with Title & Stats */}
      <CardHeader className="border-b border-navy-100 pb-3 bg-navy-50/40">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-navy-900 p-2 text-white">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-navy-900">
                Fee Structure Directory
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                View, filter, and manage institutional fee structures across academic classes.
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Badge variant="outline" className="font-mono text-xs font-semibold text-navy-800">
              Total: {structures.length}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={loadStructures}
              disabled={loading}
              className="h-8 gap-1.5 text-xs text-slate-600 hover:text-navy-900"
            >
              <RotateCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </Button>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-12 pt-1">
          {/* Search by Fee ID or Fee Name */}
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Fee ID or Fee Name..."
              className="pl-8 text-xs h-9 bg-white"
            />
          </div>

          {/* Filter by Class */}
          <div className="md:col-span-3">
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="text-xs h-9 bg-white">
                <SelectValue placeholder="All Classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Classes</SelectItem>
                {availableClasses.map((c) => (
                  <SelectItem key={c} value={c}>
                    Class {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Filter by Fee Type */}
          <div className="md:col-span-3">
            <Select value={feeTypeFilter} onValueChange={setFeeTypeFilter}>
              <SelectTrigger className="text-xs h-9 bg-white">
                <SelectValue placeholder="All Fee Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Fee Types</SelectItem>
                {availableFeeTypes.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Filter by Status */}
          <div className="md:col-span-2">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="text-xs h-9 bg-white">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Filter Summary / Clear */}
        {hasActiveFilters && (
          <div className="mt-2 flex items-center justify-between text-xs text-slate-500 pt-1">
            <span>
              Showing {filteredStructures.length} of {structures.length} fee structures
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-royal-600 hover:text-royal-800 font-semibold text-xs"
            >
              Reset Filters
            </button>
          </div>
        )}
      </CardHeader>

      {/* Table Content */}
      <CardContent className="p-0">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500 space-y-2">
            <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-royal-600 border-t-transparent" />
            <p>Fetching fee structures from server…</p>
          </div>
        ) : error ? (
          <div className="p-12 text-center space-y-3">
            <AlertTriangle className="h-8 w-8 text-error-500 mx-auto" />
            <p className="text-sm font-medium text-error-600">{error}</p>
            <Button variant="outline" size="sm" onClick={loadStructures} className="gap-2">
              <RotateCw className="h-3.5 w-3.5" />
              <span>Try Again</span>
            </Button>
          </div>
        ) : filteredStructures.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={FileSpreadsheet}
              title="No fee structures found"
              description={
                hasActiveFilters
                  ? "No fee structures match your search or filter criteria. Try adjusting or resetting filters."
                  : "No fee structures are currently configured in the system."
              }
              action={
                hasActiveFilters ? (
                  <Button variant="outline" size="sm" onClick={handleResetFilters}>
                    Clear Filters
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-navy-50/70">
                  <TableRow>
                    <TableHead className="font-bold text-navy-900 text-xs">Fee ID</TableHead>
                    <TableHead className="font-bold text-navy-900 text-xs">Class</TableHead>
                    <TableHead className="font-bold text-navy-900 text-xs">Fee Name</TableHead>
                    <TableHead className="font-bold text-navy-900 text-xs">Fee Type</TableHead>
                    <TableHead className="font-bold text-navy-900 text-xs text-right">Amount</TableHead>
                    <TableHead className="font-bold text-navy-900 text-xs">Due Date</TableHead>
                    <TableHead className="font-bold text-navy-900 text-xs text-center">Status</TableHead>
                    <TableHead className="font-bold text-navy-900 text-xs text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageItems.map((s) => {
                    const isStatusActive = (s.status || "").toUpperCase() === "ACTIVE";

                    return (
                      <TableRow key={s.feeId} className="hover:bg-navy-50/30 transition-colors">
                        {/* 1. Fee ID */}
                        <TableCell className="font-mono text-xs font-bold text-royal-700">
                          {s.feeId}
                        </TableCell>

                        {/* 2. Class */}
                        <TableCell className="text-xs font-semibold text-navy-900 whitespace-nowrap">
                          Class {s.className}
                          {s.targetClass && s.targetClass !== s.className && (
                            <span className="text-[11px] text-slate-400 font-normal ml-1">
                              ({s.targetClass})
                            </span>
                          )}
                        </TableCell>

                        {/* 3. Fee Name */}
                        <TableCell className="text-xs font-medium text-navy-900">
                          <div>
                            <p>{s.feeName}</p>
                            {s.description && (
                              <p className="text-[11px] text-slate-400 truncate max-w-xs" title={s.description}>
                                {s.description}
                              </p>
                            )}
                          </div>
                        </TableCell>

                        {/* 4. Fee Type */}
                        <TableCell className="text-xs">
                          <span className="inline-flex items-center rounded-md bg-navy-100/80 px-2 py-0.5 text-[11px] font-semibold text-navy-800">
                            {s.feeType || "—"}
                          </span>
                        </TableCell>

                        {/* 5. Amount (Rupees format) */}
                        <TableCell className="font-mono text-xs font-bold text-navy-900 text-right whitespace-nowrap">
                          {formatCurrency(s.amount)}
                        </TableCell>

                        {/* 6. Due Date */}
                        <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                          {formatDate(s.dueDate)}
                        </TableCell>

                        {/* 7. Status */}
                        <TableCell className="text-center">
                          <Badge
                            variant={isStatusActive ? "success" : "neutral"}
                            className="font-mono text-[10px] uppercase font-bold"
                          >
                            {s.status || "ACTIVE"}
                          </Badge>
                        </TableCell>

                        {/* 8. Action (Edit) */}
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditClick(s)}
                            className="h-7 px-2.5 text-xs gap-1.5 border-royal-200 text-royal-700 hover:bg-royal-50 hover:border-royal-300"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Pagination Controls */}
            <div className="border-t border-navy-100 p-2">
              <Pagination
                page={page}
                pageCount={pageCount}
                onPageChange={setPage}
                totalItems={totalItems}
                pageSize={pageSize}
              />
            </div>
          </>
        )}
      </CardContent>

      {/* Edit Fee Structure Dialog */}
      <EditFeeStructureDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        structure={editingStructure}
        onSaved={handleSaved}
      />
    </Card>
  );
}

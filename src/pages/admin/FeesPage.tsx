import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  Wallet,
  PlusCircle,
  CreditCard,
  Receipt,
  MoreHorizontal,
  TrendingUp,
  Eye,
  FileSpreadsheet,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { SearchBar, Pagination, StatusBadge } from "@/components/shared/DataControls";
import { StatCard } from "@/components/shared/StatCard";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { usePagination } from "@/hooks/usePagination";
import { formatCurrency, formatDate } from "@/lib/utils";
import { classNames } from "@/data/classes";
import { useClasses } from "@/hooks/useClasses";
import {
  feeManagementService,
  type FeePaymentReceipt,
  type FeeStructure,
} from "@/services/feeManagement";
import { FeeReceiptModal } from "@/components/fees/FeeReceiptModal";
import { feesService, type AdminAllFeeRecord } from "@/services/fees";
import { resolveAdminSchoolId } from "@/services/teachers";
import { useToast } from "@/components/ui/toast";

type ActiveTab = "records" | "receipts" | "structures";

export default function FeesPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { classNames: apiClassNames } = useClasses();

  // Data stores
  const [feeRecords, setFeeRecords] = React.useState<AdminAllFeeRecord[]>([]);
  const [receipts, setReceipts] = React.useState<FeePaymentReceipt[]>([]);
  const [structures, setStructures] = React.useState<FeeStructure[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Tab state
  const [activeTab, setActiveTab] = React.useState<ActiveTab>("records");

  // Filters for Student Records tab
  const [recordQuery, setRecordQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [classFilter, setClassFilter] = React.useState("all");
  const [feeTypeFilter, setFeeTypeFilter] = React.useState("all");

  // Receipt Modal State
  const [selectedReceipt, setSelectedReceipt] = React.useState<FeePaymentReceipt | null>(null);
  const [selectedReceiptId, setSelectedReceiptId] = React.useState<string | null>(null);

  // Structure View Modal State
  const [viewStructure, setViewStructure] = React.useState<FeeStructure | null>(null);

  // Dynamic Class Names from API and actual fee records
  const availableClassNames = React.useMemo(() => {
    const set = new Set<string>();
    apiClassNames.forEach((c) => set.add(c));
    classNames.forEach((c) => set.add(c));
    feeRecords.forEach((f) => {
      if (f.className) {
        set.add(f.className.replace(/^class\s+/i, "").trim());
      }
    });
    return Array.from(set).filter(Boolean).sort();
  }, [apiClassNames, feeRecords]);

  // Load initial data
  const loadData = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const schoolId = await resolveAdminSchoolId();
      const [recordsData, receiptsData, structuresData] = await Promise.all([
        feesService.getAllFees(schoolId),
        feeManagementService.listReceipts(),
        feeManagementService.listStructures(),
      ]);
      setFeeRecords(recordsData);
      setReceipts(receiptsData);
      setStructures(structuresData);
    } catch (err: any) {
      console.error("Failed to load fee data", err);
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to load student fee records";
      setError(msg);
      setFeeRecords([]);
      toast({ title: "Error", description: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  // Aggregate metrics
  const totalCollected = feeRecords.reduce((sum, f) => sum + (Number(f.paid) || 0), 0);
  const totalPending = feeRecords.reduce((sum, f) => sum + (Number(f.pending) || 0), 0);
  const overdueCount = feeRecords.filter(
    (f) =>
      f.status?.toUpperCase() === "OVERDUE" ||
      (f.status?.toUpperCase() === "PENDING" && f.dueDate && new Date(f.dueDate) < new Date())
  ).length;

  // Filtered Student Fee Records
  const filteredRecords = React.useMemo(() => {
    return feeRecords.filter((f) => {
      const q = recordQuery.trim().toLowerCase();
      const matchesQuery =
        q.length === 0 ||
        (f.studentName && f.studentName.toLowerCase().includes(q)) ||
        (f.studentId && f.studentId.toLowerCase().includes(q)) ||
        (f.rollNo && String(f.rollNo).toLowerCase().includes(q)) ||
        (f.className && f.className.toLowerCase().includes(q)) ||
        (f.feeName && f.feeName.toLowerCase().includes(q)) ||
        (f.feeType && f.feeType.toLowerCase().includes(q)) ||
        (f.feeId && f.feeId.toLowerCase().includes(q)) ||
        (f.status && f.status.toLowerCase().includes(q));

      const matchesStatus =
        statusFilter === "all" ||
        f.status?.toLowerCase() === statusFilter.toLowerCase();

      const cleanClassFilter = classFilter.toLowerCase().replace(/^class\s+/i, "").trim();
      const cleanClassName = (f.className || "").toLowerCase().replace(/^class\s+/i, "").trim();
      const matchesClass =
        classFilter === "all" ||
        cleanClassName === cleanClassFilter ||
        cleanClassName.startsWith(cleanClassFilter);

      const matchesFeeType =
        feeTypeFilter === "all" ||
        f.feeType?.toLowerCase() === feeTypeFilter.toLowerCase();

      return matchesQuery && matchesStatus && matchesClass && matchesFeeType;
    });
  }, [feeRecords, recordQuery, statusFilter, classFilter, feeTypeFilter]);

  const {
    page: recordPage,
    setPage: setRecordPage,
    pageCount: recordPageCount,
    pageItems: recordPageItems,
    totalItems: recordTotalItems,
    pageSize: recordPageSize,
  } = usePagination(filteredRecords, 8);

  // Pagination for Receipts
  const {
    page: receiptPage,
    setPage: setReceiptPage,
    pageCount: receiptPageCount,
    pageItems: receiptPageItems,
    totalItems: receiptTotalItems,
    pageSize: receiptPageSize,
  } = usePagination(receipts, 8);

  // Pagination for Structures
  const {
    page: structPage,
    setPage: setStructPage,
    pageCount: structPageCount,
    pageItems: structPageItems,
    totalItems: structTotalItems,
    pageSize: structPageSize,
  } = usePagination(structures, 8);

  return (
    <div className="space-y-6">
      {/* Top Header with Two Primary Action Buttons */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Fees Management"
          description="Monitor academic fees, configure fee structures, record student collections, and print official receipts."
        />

        {/* TWO PRIMARY BUTTONS */}
        <div className="flex flex-wrap items-center gap-2.5 sm:self-auto">
          <Button
            variant="outline"
            onClick={() => navigate("/admin/fees/add")}
            className="border-royal-200 bg-white text-royal-700 hover:bg-royal-50 hover:border-royal-300 shadow-sm"
          >
            <span className="font-semibold">Fee Structure</span>
          </Button>
          <Button
            variant="primary"
            onClick={() => navigate("/admin/fees/collection")}
            className="shadow-sm"
          >
            <span className="font-semibold">Fee Collection</span>
          </Button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Collected"
          value={formatCurrency(totalCollected)}
          icon={TrendingUp}
          tone="success"
        />
        <StatCard
          label="Pending Dues"
          value={formatCurrency(totalPending)}
          icon={Wallet}
          tone="warning"
        />
        <StatCard
          label="Overdue Accounts"
          value={overdueCount}
          icon={Wallet}
          tone="error"
        />
        <StatCard
          label="Receipts Issued"
          value={receipts.length}
          icon={Receipt}
          tone="sky"
        />
      </div>

      {/* Tabs / Navigation Section */}
      <div className="space-y-4">
        {/* Responsive Tab Bar */}
        <div className="flex flex-wrap gap-2 border-b border-navy-100 pb-2">
          <button
            onClick={() => setActiveTab("records")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
              activeTab === "records"
                ? "bg-navy-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-navy-50 hover:text-navy-900"
            }`}
          >
            <Wallet className="h-4 w-4" />
            <span>Student Fee Records</span>
            <span className={`ml-1 rounded-full px-2 py-0.2 text-[11px] ${
              activeTab === "records" ? "bg-navy-800 text-gold-300" : "bg-navy-100 text-navy-700"
            }`}>
              {feeRecords.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("receipts")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
              activeTab === "receipts"
                ? "bg-navy-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-navy-50 hover:text-navy-900"
            }`}
          >
            <Receipt className="h-4 w-4" />
            <span>Recent Receipts</span>
            <span className={`ml-1 rounded-full px-2 py-0.2 text-[11px] ${
              activeTab === "receipts" ? "bg-navy-800 text-gold-300" : "bg-navy-100 text-navy-700"
            }`}>
              {receipts.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("structures")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
              activeTab === "structures"
                ? "bg-navy-900 text-white shadow-sm"
                : "text-slate-600 hover:bg-navy-50 hover:text-navy-900"
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Fee Structures</span>
            <span className={`ml-1 rounded-full px-2 py-0.2 text-[11px] ${
              activeTab === "structures" ? "bg-navy-800 text-gold-300" : "bg-navy-100 text-navy-700"
            }`}>
              {structures.length}
            </span>
          </button>
        </div>

        {/* TAB 1: Student Fee Records */}
        {activeTab === "records" && (
          <Card className="animate-in-fade shadow-card">
            <div className="flex flex-col gap-3 border-b border-navy-100 p-4 sm:flex-row sm:items-center sm:justify-between">
              <SearchBar
                value={recordQuery}
                onChange={setRecordQuery}
                placeholder="Search by student, ID, roll no, fee, class…"
                className="w-full sm:max-w-xs"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Select value={classFilter} onValueChange={setClassFilter}>
                  <SelectTrigger className="w-full sm:w-36">
                    <SelectValue placeholder="Class" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Classes</SelectItem>
                    {availableClassNames.map((c) => (
                      <SelectItem key={c} value={c}>
                        Class {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={feeTypeFilter} onValueChange={setFeeTypeFilter}>
                  <SelectTrigger className="w-full sm:w-36">
                    <SelectValue placeholder="Fee Type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Fee Types</SelectItem>
                    <SelectItem value="ANNUAL">Annual</SelectItem>
                    <SelectItem value="MONTHLY">Monthly</SelectItem>
                    <SelectItem value="QUARTERLY">Quarterly</SelectItem>
                    <SelectItem value="EXAM">Exam</SelectItem>
                    <SelectItem value="TRANSPORT">Transport</SelectItem>
                    <SelectItem value="HOSTEL">Hostel</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full sm:w-36">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="PAID">Paid</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="PARTIAL">Partial</SelectItem>
                    <SelectItem value="OVERDUE">Overdue</SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={loadData}
                  disabled={loading}
                  className="h-10 text-xs"
                >
                  Refresh
                </Button>
              </div>
            </div>

            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">
                <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-royal-600 border-t-transparent mb-2" />
                <p>Loading student fee records…</p>
              </div>
            ) : error ? (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-medium text-error-600">{error}</p>
                <Button variant="outline" size="sm" onClick={loadData}>
                  Try Again
                </Button>
              </div>
            ) : filteredRecords.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title="No fee records found"
                description={
                  feeRecords.length === 0
                    ? "No student fee records found from the server."
                    : "Try adjusting your search query or filter selection."
                }
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fee ID</TableHead>
                        <TableHead>Student Name</TableHead>
                        <TableHead>Student ID</TableHead>
                        <TableHead>Roll Number</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead>Fee Name</TableHead>
                        <TableHead>Fee Type</TableHead>
                        <TableHead className="text-right">Total Amount</TableHead>
                        <TableHead className="text-right">Amount Paid</TableHead>
                        <TableHead className="text-right">Pending Amount</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Payment Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {recordPageItems.map((f, index) => (
                        <TableRow key={`${f.feeId}-${f.studentId}-${f.rollNo || index}-${index}`}>
                          <TableCell className="font-mono text-xs font-bold text-royal-700">
                            {f.feeId}
                          </TableCell>
                          <TableCell className="font-medium text-xs text-navy-900">
                            {f.studentName}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-slate-500">
                            {f.studentId}
                          </TableCell>
                          <TableCell className="text-xs font-medium text-slate-700">
                            {f.rollNo || "—"}
                          </TableCell>
                          <TableCell className="text-xs font-medium text-navy-800">
                            {f.className ? (f.className.toLowerCase().startsWith("class") ? f.className : `Class ${f.className}`) : "—"}
                          </TableCell>
                          <TableCell className="text-xs font-medium text-slate-800">
                            {f.feeName || "—"}
                          </TableCell>
                          <TableCell className="text-xs">
                            <span className="inline-flex items-center rounded-md bg-navy-100/80 px-2 py-0.5 text-[11px] font-semibold text-navy-800">
                              {f.feeType || "—"}
                            </span>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right font-medium text-slate-700">
                            {formatCurrency(f.amount)}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right font-semibold text-success-600">
                            {formatCurrency(f.paid)}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right font-semibold text-error-600">
                            {formatCurrency(f.pending)}
                          </TableCell>
                          <TableCell className="text-xs text-slate-600">
                            {formatDate(f.dueDate)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={f.status} />
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => navigate("/admin/fees/collection")}
                                >
                                  <CreditCard className="h-4 w-4" /> Collect Payment
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <Pagination
                  page={recordPage}
                  pageCount={recordPageCount}
                  onPageChange={setRecordPage}
                  totalItems={recordTotalItems}
                  pageSize={recordPageSize}
                />
              </>
            )}
          </Card>
        )}

        {/* TAB 2: Recent Receipts */}
        {activeTab === "receipts" && (
          <Card className="animate-in-fade shadow-card">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-navy-100 pb-3">
              <div>
                <CardTitle className="text-base font-bold text-navy-900">Recent Fee Receipts</CardTitle>
                <CardDescription className="text-xs">
                  Official system records of student payment transactions and issued receipts.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/admin/fees/collection")}
                className="gap-1.5 self-start sm:self-auto"
              >
                <CreditCard className="h-3.5 w-3.5 text-royal-600" />
                <span>New Collection</span>
              </Button>
            </CardHeader>

            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">Loading collection receipts…</div>
            ) : receipts.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="No receipts generated yet"
                description="Fee receipts will appear here once student payments are processed via Collection Fee."
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Receipt No</TableHead>
                        <TableHead>Student</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead>Section</TableHead>
                        <TableHead>Fee Description</TableHead>
                        <TableHead>Amount Paid</TableHead>
                        <TableHead>Mode</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {receiptPageItems.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="font-mono text-xs font-semibold text-navy-800">
                            {r.receiptNo}
                          </TableCell>
                          <TableCell className="font-medium text-navy-900">
                            <div>
                              <p>{r.studentName}</p>
                              {r.rollNo && (
                                <p className="text-[11px] text-slate-400">Roll No. {r.rollNo}</p>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            Class {r.className}
                          </TableCell>
                          <TableCell>{r.section || "—"}</TableCell>
                          <TableCell>{r.feeName}</TableCell>
                          <TableCell className="font-semibold text-success-600">
                            {formatCurrency(r.amountPaid)}
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex items-center rounded-md bg-navy-100/80 px-2 py-0.5 text-xs font-medium text-navy-800">
                              {r.paymentMode}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs text-slate-500">
                            {formatDate(r.paymentDate)}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-royal-600 hover:text-royal-700 font-medium text-xs gap-1"
                              onClick={() => {
                                setSelectedReceipt(r);
                                setSelectedReceiptId(r.receiptNo || r.id);
                              }}
                            >
                              <Receipt className="h-3.5 w-3.5" />
                              View Receipt
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <Pagination
                  page={receiptPage}
                  pageCount={receiptPageCount}
                  onPageChange={setReceiptPage}
                  totalItems={receiptTotalItems}
                  pageSize={receiptPageSize}
                />
              </>
            )}
          </Card>
        )}

        {/* TAB 3: Fee Structures */}
        {activeTab === "structures" && (
          <Card className="animate-in-fade shadow-card">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-navy-100 pb-3">
              <div>
                <CardTitle className="text-base font-bold text-navy-900">
                  Configured Fee Structures
                </CardTitle>
                <CardDescription className="text-xs">
                  Active fee components and schedules applicable to classes across the institution.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/admin/fees/add")}
                className="gap-1.5 self-start sm:self-auto"
              >
                <PlusCircle className="h-3.5 w-3.5 text-royal-600" />
                <span>Configure New Fee</span>
              </Button>
            </CardHeader>

            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">Loading fee structures…</div>
            ) : structures.length === 0 ? (
              <EmptyState
                icon={FileSpreadsheet}
                title="No fee structures configured"
                description="Click 'Add Fee' above to set up class-wise fee structures."
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fee ID</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead>Section</TableHead>
                        <TableHead>Fee Name</TableHead>
                        <TableHead>Fee Type</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {structPageItems.map((s) => (
                        <TableRow key={s.id}>
                          <TableCell className="font-mono text-xs font-semibold text-navy-800">
                            {s.id}
                          </TableCell>
                          <TableCell className="font-medium text-navy-900">
                            Class {s.className}
                          </TableCell>
                          <TableCell>{s.section}</TableCell>
                          <TableCell className="font-semibold text-navy-900">{s.feeName}</TableCell>
                          <TableCell>
                            <span className="inline-flex items-center rounded-md bg-navy-100/70 px-2 py-0.5 text-xs font-medium text-navy-800">
                              {s.feeType}
                            </span>
                          </TableCell>
                          <TableCell className="font-semibold text-navy-900">
                            {formatCurrency(s.amount)}
                          </TableCell>
                          <TableCell className="text-xs text-slate-600">
                            {formatDate(s.dueDate)}
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={s.status} />
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-royal-600 hover:text-royal-700 h-8 gap-1 text-xs"
                              onClick={() => setViewStructure(s)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <Pagination
                  page={structPage}
                  pageCount={structPageCount}
                  onPageChange={setStructPage}
                  totalItems={structTotalItems}
                  pageSize={structPageSize}
                />
              </>
            )}
          </Card>
        )}
      </div>

      {/* Official Fee Receipt Modal */}
      <FeeReceiptModal
        receiptId={selectedReceiptId}
        receipt={selectedReceipt}
        open={Boolean(selectedReceipt || selectedReceiptId)}
        onOpenChange={(v) => {
          if (!v) {
            setSelectedReceipt(null);
            setSelectedReceiptId(null);
          }
        }}
      />

      {/* View Fee Structure Modal */}
      <Dialog open={Boolean(viewStructure)} onOpenChange={(v) => !v && setViewStructure(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Fee Structure Details</DialogTitle>
            <DialogDescription>
              {viewStructure?.id} &bull; School ERP
            </DialogDescription>
          </DialogHeader>
          {viewStructure && (
            <div className="space-y-3 rounded-lg border border-navy-100 p-4 text-xs">
              <div className="flex justify-between border-b border-navy-100 pb-2">
                <span className="text-slate-500">Fee Head Name</span>
                <span className="font-bold text-navy-900 text-sm">{viewStructure.feeName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Class & Section</span>
                <span className="font-medium text-navy-800">
                  Class {viewStructure.className} - {viewStructure.section}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Fee Type</span>
                <span className="font-medium text-navy-800">{viewStructure.feeType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Amount</span>
                <span className="font-bold text-navy-900">{formatCurrency(viewStructure.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Due Date</span>
                <span className="font-medium text-navy-800">{formatDate(viewStructure.dueDate)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <StatusBadge status={viewStructure.status} />
              </div>
              {viewStructure.description && (
                <div className="border-t border-navy-100 pt-2">
                  <span className="text-slate-500 block mb-1">Description</span>
                  <p className="text-slate-700 italic">{viewStructure.description}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewStructure(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Search,
  CreditCard,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Receipt,
  Printer,
  Eye,
  RotateCw,
  Wallet,
  Clock,
  TrendingUp,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/shared/StatCard";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  feesService,
  type StudentFeeDetailsData,
  type FeeItem,
  type PayFeeResponseData,
} from "@/services/fees";
import { FeeReceiptModal } from "@/components/fees/FeeReceiptModal";
import { getAdminSchoolId } from "@/services/api/client";
import { resolveAdminSchoolId } from "@/services/teachers";
import { useClasses } from "@/hooks/useClasses";

const COMMON_CLASSES = [
  "6-B",
  "6-A",
  "7-A",
  "7-B",
  "8-A",
  "8-B",
  "9-A",
  "9-B",
  "10-A",
  "10-B",
  "11-A",
  "11-B",
  "12-A",
  "12-B",
];

const PAYMENT_MODES = [
  { label: "Cash (CASH)", value: "CASH" },
  { label: "UPI (UPI)", value: "UPI" },
  { label: "Bank Transfer (BANK_TRANSFER)", value: "BANK_TRANSFER" },
  { label: "Cheque (CHEQUE)", value: "CHEQUE" },
];

function statusVariant(status?: string) {
  if (!status) return "default" as const;
  const s = status.toUpperCase();
  if (s === "PAID") return "success" as const;
  if (s === "PARTIAL") return "warning" as const;
  if (s === "OVERDUE") return "error" as const;
  return "default" as const;
}

export default function CollectionFeePage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [schoolId, setSchoolId] = React.useState<string>(getAdminSchoolId() || "");

  React.useEffect(() => {
    resolveAdminSchoolId().then((sId) => {
      if (sId) setSchoolId(sId);
    });
  }, []);

  const { classOptions: apiClassOptions } = useClasses({ schoolId });
  const classOptions = apiClassOptions.length > 0 ? apiClassOptions : COMMON_CLASSES;

  // Search Controls (API 2)
  const [rollNo, setRollNo] = React.useState<string>("10");
  const [className, setClassName] = React.useState<string>("6-B");
  const [isCustomClass, setIsCustomClass] = React.useState<boolean>(false);
  const [customClassName, setCustomClassName] = React.useState<string>("");
  const [isSearching, setIsSearching] = React.useState<boolean>(false);
  const [searchError, setSearchError] = React.useState<string | null>(null);

  // Student Fee Details State (API 2 result)
  const [studentFeeData, setStudentFeeData] = React.useState<StudentFeeDetailsData | null>(null);

  // Pay Fee Modal State (API 3)
  const [selectedFee, setSelectedFee] = React.useState<FeeItem | null>(null);
  const [payModalOpen, setPayModalOpen] = React.useState<boolean>(false);
  const [amountPaid, setAmountPaid] = React.useState<string>("");
  const [paymentDate, setPaymentDate] = React.useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [paymentMode, setPaymentMode] = React.useState<string>("CASH");
  const [remarks, setRemarks] = React.useState<string>("");
  const [isPaying, setIsPaying] = React.useState<boolean>(false);
  const [payError, setPayError] = React.useState<string | null>(null);

  // Successful Payment Result State
  const [paymentSuccessData, setPaymentSuccessData] = React.useState<PayFeeResponseData | null>(null);

  // View Receipt Modal State (API 4)
  const [viewReceiptId, setViewReceiptId] = React.useState<string | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = React.useState<boolean>(false);

  const activeClassName = isCustomClass ? customClassName.trim() : className.trim();

  // Search Student Fee Details (API 2)
  const handleSearch = React.useCallback(
    async (rNo: string, cls: string) => {
      if (!rNo.trim()) {
        setSearchError("Please enter a student Roll Number.");
        return;
      }
      if (!cls.trim()) {
        setSearchError("Please enter or select a Class Name.");
        return;
      }

      setIsSearching(true);
      setSearchError(null);

      try {
        const data = await feesService.getFeeCollection(rNo.trim(), cls.trim(), schoolId);
        setStudentFeeData(data);
      } catch (err: any) {
        console.error("Failed to fetch student fee details:", err);
        setStudentFeeData(null);
        setSearchError(
          err?.response?.data?.message ||
            err?.message ||
            `No fee details found for Roll No ${rNo} in Class ${cls}.`
        );
      } finally {
        setIsSearching(false);
      }
    },
    [schoolId]
  );

  // Handle Search Form Submit
  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentSuccessData(null);
    handleSearch(rollNo, activeClassName);
  };

  // Open Pay Fee Dialog
  const handleOpenPayModal = (fee: FeeItem) => {
    setSelectedFee(fee);
    setAmountPaid(String(fee.pendingAmount > 0 ? fee.pendingAmount : fee.totalAmount));
    setPaymentDate(new Date().toISOString().slice(0, 10));
    setPaymentMode("CASH");
    setRemarks("Payment received in full. Book issued.");
    setPayError(null);
    setPayModalOpen(true);
  };

  // Submit Fee Payment (API 3)
  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentFeeData || !selectedFee) return;

    const numAmount = parseFloat(amountPaid);
    if (!amountPaid || isNaN(numAmount) || numAmount <= 0) {
      setPayError("Amount paid must be greater than 0.");
      return;
    }

    setIsPaying(true);
    setPayError(null);

    try {
      const activeSchoolId = schoolId || (await resolveAdminSchoolId());
      const payload = {
        schoolId: activeSchoolId,
        studentId: studentFeeData.studentId,
        rollNo: studentFeeData.rollNo,
        className: studentFeeData.className,
        feeId: selectedFee.feeId,
        feeName: selectedFee.feeName,
        amountPaid: numAmount,
        paymentDate,
        paymentMode,
        remarks: remarks.trim() || undefined,
      };

      const res = await feesService.payFee(payload);

      toast({
        title: "Fee Payment Successful",
        description: `${res.message} (Receipt: ${res.data.receiptId})`,
        variant: "success",
      });

      setPayModalOpen(false);
      setPaymentSuccessData(res.data);

      // Refresh student fee details from server (API 2)
      handleSearch(studentFeeData.rollNo, studentFeeData.className);
    } catch (err: any) {
      console.error("Fee payment failed:", err);
      setPayError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to record fee payment. Please try again."
      );
    } finally {
      setIsPaying(false);
    }
  };

  // View Receipt handler
  const handleViewReceipt = (receiptId: string) => {
    setViewReceiptId(receiptId);
    setReceiptModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <PageHeader
          title="Fee Collection"
          description="Look up student fee schedules, inspect dues, record payments with real-time backend verification, and issue receipts."
        />
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/admin/fees")}
            className="gap-2 text-xs"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Fees</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/admin/fees/add")}
            className="gap-2 text-xs"
          >
            <span>+ Create Fee Structure</span>
          </Button>
        </div>
      </div>

      {/* Student Search Section (API 2) */}
      <Card className="border-navy-100 shadow-sm">
        <CardHeader className="border-b border-navy-100 pb-3 bg-navy-50/40">
          <div className="flex items-center gap-2 text-royal-600">
            <Search className="h-4 w-4" />
            <CardTitle className="text-sm font-bold text-navy-900">
              Student Fee Lookup
            </CardTitle>
          </div>
          <CardDescription className="text-xs text-slate-500">
            Enter the student's Roll Number and Class to fetch fee records from the server.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-4 sm:p-5">
          <form onSubmit={onSearchSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            {/* Roll Number Input */}
            <div className="space-y-1.5">
              <Label htmlFor="search-roll" className="text-xs font-semibold text-navy-900">
                Roll Number <span className="text-error-500">*</span>
              </Label>
              <Input
                id="search-roll"
                placeholder="e.g. 10"
                value={rollNo}
                onChange={(e) => {
                  setRollNo(e.target.value);
                  if (searchError) setSearchError(null);
                }}
                className="h-9 text-xs font-mono font-semibold"
                required
              />
            </div>

            {/* Class Name Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="search-class" className="text-xs font-semibold text-navy-900">
                  Class Name <span className="text-error-500">*</span>
                </Label>
                <button
                  type="button"
                  onClick={() => setIsCustomClass(!isCustomClass)}
                  className="text-[11px] font-semibold text-royal-600 hover:underline"
                >
                  {isCustomClass ? "Presets" : "+ Custom"}
                </button>
              </div>

              {!isCustomClass ? (
                <Select
                  value={className}
                  onValueChange={(val) => {
                    setClassName(val);
                    if (searchError) setSearchError(null);
                  }}
                >
                  <SelectTrigger id="search-class" className="h-9 text-xs font-semibold">
                    <SelectValue placeholder="Select Class" />
                  </SelectTrigger>
                  <SelectContent>
                    {classOptions.map((name) => (
                      <SelectItem key={name} value={name}>
                        Class {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  placeholder="e.g. 6-B"
                  value={customClassName}
                  onChange={(e) => {
                    setCustomClassName(e.target.value);
                    if (searchError) setSearchError(null);
                  }}
                  className="h-9 text-xs font-semibold"
                />
              )}
            </div>

            {/* Search Button */}
            <div>
              <Button
                type="submit"
                variant="primary"
                disabled={isSearching || !rollNo || !activeClassName}
                className="w-full gap-2 h-9 text-xs font-semibold shadow-sm"
              >
                {isSearching ? (
                  <RotateCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                <span>{isSearching ? "Searching..." : "Search Student Dues"}</span>
              </Button>
            </div>
          </form>

          {/* Search Error Message */}
          {searchError && (
            <div className="mt-3.5 flex items-center justify-between rounded-lg border border-error-200 bg-error-50 p-3 text-xs text-error-800">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-error-600" />
                <span>{searchError}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSearch(rollNo, activeClassName)}
                className="h-7 text-xs border-error-300 text-error-700 hover:bg-error-100"
              >
                Retry
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Success Result Banner (API 3) */}
      {paymentSuccessData && (
        <Card className="border-2 border-emerald-300 bg-emerald-50/60 shadow-sm animate-in-fade">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-emerald-950">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <h3 className="font-bold text-sm">Payment Recorded Successfully</h3>
                  <Badge variant="success" className="font-mono text-[10px] font-bold">
                    {paymentSuccessData.paymentId}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-emerald-900 pt-1">
                  <span>
                    Receipt: <strong className="font-mono">{paymentSuccessData.receiptId}</strong>
                  </span>
                  <span>
                    Amount Paid:{" "}
                    <strong className="font-bold font-mono">
                      {formatCurrency(paymentSuccessData.amountPaid)}
                    </strong>
                  </span>
                  <span>
                    Remaining Balance:{" "}
                    <strong className="font-mono">
                      {formatCurrency(paymentSuccessData.remainingBalance)}
                    </strong>
                  </span>
                  {paymentSuccessData.transactionId && (
                    <span>
                      Txn: <strong className="font-mono">{paymentSuccessData.transactionId}</strong>
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleViewReceipt(paymentSuccessData.receiptId)}
                  className="gap-1.5 text-xs font-semibold shadow-sm"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>View &amp; Print Receipt</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPaymentSuccessData(null)}
                  className="text-xs"
                >
                  Dismiss
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Student Fee Details & Summary Section (API 2) */}
      {studentFeeData && (
        <div className="space-y-6 animate-in-fade">
          {/* Student Profile Card */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-navy-100 bg-white p-4 sm:p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-royal-100 text-royal-700 font-bold">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-navy-900">
                  {studentFeeData.studentName}
                </h3>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-0.5 text-xs text-slate-500">
                  <span>
                    Student ID:{" "}
                    <strong className="font-mono text-royal-700 font-semibold">
                      {studentFeeData.studentId}
                    </strong>
                  </span>
                  <span>
                    &bull; Roll No: <strong className="text-navy-900">{studentFeeData.rollNo}</strong>
                  </span>
                  <span>
                    &bull; Class: <strong className="text-navy-900">Class {studentFeeData.className}</strong>
                  </span>
                  {studentFeeData.fatherName && (
                    <span>
                      &bull; Father: <strong className="text-navy-800">{studentFeeData.fatherName}</strong>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge
                variant={statusVariant(studentFeeData.status)}
                className="text-xs uppercase font-bold tracking-wide"
              >
                {studentFeeData.status}
              </Badge>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              label="Total Fees"
              value={formatCurrency(studentFeeData.totalFees)}
              icon={Wallet}
              tone="navy"
            />
            <StatCard
              label="Total Paid"
              value={formatCurrency(studentFeeData.totalPaid)}
              icon={TrendingUp}
              tone="success"
            />
            <StatCard
              label="Total Pending"
              value={formatCurrency(studentFeeData.totalPending)}
              icon={Clock}
              tone="warning"
            />
            <StatCard
              label="Total Due"
              value={formatCurrency(studentFeeData.totalDue)}
              icon={AlertCircle}
              tone={studentFeeData.totalDue > 0 ? "error" : "success"}
            />
          </div>

          {/* Fees Breakdown Table */}
          <Card className="border-navy-100 shadow-sm overflow-hidden">
            <CardHeader className="border-b border-navy-100 pb-3 bg-navy-50/50">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-bold text-navy-900">
                    Fee Heads &amp; Schedules Breakdown
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    Itemized list of fee heads, amounts, payment records, and payment actions.
                  </CardDescription>
                </div>
                <Badge variant="default" className="text-[10px] font-mono">
                  {studentFeeData.fees?.length || 0} Fee Heads
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {!studentFeeData.fees || studentFeeData.fees.length === 0 ? (
                <EmptyState
                  icon={Receipt}
                  title="No fee records available"
                  description="There are currently no fee records assigned to this student."
                />
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-navy-50/70">
                      <TableRow>
                        <TableHead className="text-[11px] font-bold text-navy-900">Fee ID</TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900">Fee Name</TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900">Fee Type</TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                          Total Amount
                        </TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                          Paid Amount
                        </TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                          Pending Amount
                        </TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900">Due Date</TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900 text-center">
                          Status
                        </TableHead>
                        <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                          Action
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {studentFeeData.fees.map((f) => {
                        const isPaidInFull =
                          f.status?.toUpperCase() === "PAID" || f.pendingAmount <= 0;

                        return (
                          <TableRow key={f.feeId} className="hover:bg-navy-50/40">
                            {/* Fee ID */}
                            <TableCell className="font-mono text-xs font-bold text-royal-700">
                              {f.feeId}
                            </TableCell>

                            {/* Fee Name */}
                            <TableCell className="font-semibold text-xs text-navy-900">
                              {f.feeName}
                            </TableCell>

                            {/* Fee Type */}
                            <TableCell className="text-xs">
                              <span className="inline-flex items-center rounded-md bg-navy-100/80 px-2 py-0.5 text-[11px] font-semibold text-navy-800">
                                {f.feeType}
                              </span>
                            </TableCell>

                            {/* Total Amount */}
                            <TableCell className="font-mono text-xs text-right font-medium text-slate-700">
                              {formatCurrency(f.totalAmount)}
                            </TableCell>

                            {/* Paid Amount */}
                            <TableCell className="font-mono text-xs text-right font-semibold text-emerald-700">
                              {formatCurrency(f.paidAmount)}
                            </TableCell>

                            {/* Pending Amount */}
                            <TableCell className="font-mono text-xs text-right font-bold text-error-700">
                              {formatCurrency(f.pendingAmount)}
                            </TableCell>

                            {/* Due Date */}
                            <TableCell className="text-xs text-slate-600">
                              {formatDate(f.dueDate)}
                            </TableCell>

                            {/* Status */}
                            <TableCell className="text-center">
                              <Badge
                                variant={statusVariant(f.status)}
                                className="text-[10px] font-bold"
                              >
                                {f.status}
                              </Badge>
                            </TableCell>

                            {/* Action */}
                            <TableCell className="text-right">
                              {isPaidInFull ? (
                                <div className="flex items-center justify-end gap-2">
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                                    <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                    Cleared
                                  </span>
                                  {Boolean((f as any).receiptId || (f as any).receiptNo) && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 text-royal-600 hover:text-royal-700 font-medium text-xs gap-1"
                                      onClick={() =>
                                        handleViewReceipt((f as any).receiptId || (f as any).receiptNo)
                                      }
                                    >
                                      <Receipt className="h-3 w-3" />
                                      <span>Receipt</span>
                                    </Button>
                                  )}
                                </div>
                              ) : (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() => handleOpenPayModal(f)}
                                  className="h-7 gap-1 text-[11px] font-semibold shadow-xs"
                                >
                                  <CreditCard className="h-3 w-3" />
                                  <span>Pay Fee</span>
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Pay Fee Dialog (API 3) */}
      <Dialog open={payModalOpen} onOpenChange={setPayModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader className="border-b border-navy-100 pb-3">
            <div className="flex items-center gap-2 text-royal-600">
              <CreditCard className="h-5 w-5" />
              <DialogTitle className="text-base font-bold text-navy-900">
                Record Fee Payment
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-500">
              Record payment for student dues. All transactions are logged to the official ledger.
            </DialogDescription>
          </DialogHeader>

          {studentFeeData && selectedFee && (
            <form onSubmit={handleSubmitPayment} className="space-y-4 pt-2">
              {payError && (
                <div className="flex items-center gap-2 rounded-lg border border-error-200 bg-error-50 p-3 text-xs text-error-800">
                  <AlertCircle className="h-4 w-4 shrink-0 text-error-600" />
                  <span>{payError}</span>
                </div>
              )}

              {/* Student and Fee Summary Card */}
              <div className="rounded-lg border border-navy-100 bg-navy-50/60 p-3 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Student:</span>
                  <span className="font-bold text-navy-900">
                    {studentFeeData.studentName} (Roll {studentFeeData.rollNo})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Class:</span>
                  <span className="font-semibold text-navy-900">Class {studentFeeData.className}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Fee Head:</span>
                  <span className="font-semibold text-royal-700">{selectedFee.feeName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Fee ID:</span>
                  <span className="font-mono text-royal-700 font-bold">{selectedFee.feeId}</span>
                </div>
                <div className="flex justify-between border-t border-navy-200/70 pt-1">
                  <span className="text-slate-600 font-semibold">Total Fee:</span>
                  <span className="font-mono font-bold text-navy-900">
                    {formatCurrency(selectedFee.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600 font-semibold">Outstanding Due:</span>
                  <span className="font-mono font-bold text-error-700">
                    {formatCurrency(selectedFee.pendingAmount)}
                  </span>
                </div>
              </div>

              {/* Amount Paid Field */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="amount-paid" className="text-xs font-semibold text-navy-900">
                    Amount to Pay (₹) <span className="text-error-500">*</span>
                  </Label>
                  <button
                    type="button"
                    onClick={() =>
                      setAmountPaid(String(selectedFee.pendingAmount > 0 ? selectedFee.pendingAmount : selectedFee.totalAmount))
                    }
                    className="text-[11px] font-semibold text-royal-600 hover:underline"
                  >
                    Pay Full ({formatCurrency(selectedFee.pendingAmount)})
                  </button>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-500">
                    ₹
                  </span>
                  <Input
                    id="amount-paid"
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="1500"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    className="pl-7 font-mono font-bold text-navy-900"
                    required
                  />
                </div>
              </div>

              {/* Payment Date & Mode */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="payment-date" className="text-xs font-semibold text-navy-900">
                    Payment Date <span className="text-error-500">*</span>
                  </Label>
                  <Input
                    id="payment-date"
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="text-xs font-medium"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="payment-mode" className="text-xs font-semibold text-navy-900">
                    Payment Mode <span className="text-error-500">*</span>
                  </Label>
                  <Select value={paymentMode} onValueChange={setPaymentMode}>
                    <SelectTrigger id="payment-mode" className="text-xs font-semibold">
                      <SelectValue placeholder="Payment Mode" />
                    </SelectTrigger>
                    <SelectContent>
                      {PAYMENT_MODES.map((m) => (
                        <SelectItem key={m.value} value={m.value}>
                          {m.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Remarks */}
              <div className="space-y-1.5">
                <Label htmlFor="remarks" className="text-xs font-semibold text-navy-900">
                  Remarks / Notes <span className="text-slate-400 font-normal">(optional)</span>
                </Label>
                <Input
                  id="remarks"
                  placeholder="e.g. Payment received in full. Book issued."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="text-xs"
                />
              </div>

              <DialogFooter className="border-t border-navy-100 pt-3 gap-2 sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPayModalOpen(false)}
                  disabled={isPaying}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isPaying || !amountPaid}
                  className="gap-2 font-semibold min-w-[130px]"
                >
                  {isPaying ? (
                    <RotateCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  <span>{isPaying ? "Processing..." : "Confirm Payment"}</span>
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* View & Print Receipt Modal (API 4) */}
      <FeeReceiptModal
        receiptId={viewReceiptId}
        open={receiptModalOpen}
        onOpenChange={setReceiptModalOpen}
      />
    </div>
  );
}

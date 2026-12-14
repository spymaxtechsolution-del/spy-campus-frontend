import * as React from "react";
import {
  Banknote,
  Printer,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Building2,
  Receipt,
  RotateCw,
  Search,
  User,
  History,
  Calendar,
  Layers,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { SearchBar, Pagination } from "@/components/shared/DataControls";
import { StatCard } from "@/components/shared/StatCard";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { usePagination } from "@/hooks/usePagination";
import { useAdminLogo } from "@/hooks/useAdminLogo";
import { getAdminProfile, type AdminProfileResponseData } from "@/services/api/admin";
import {
  salaryService,
  resolveAdminSchoolId,
  type ApiSalarySummaryData,
  type ApiSalaryItem,
  type ApiSalaryReceiptData,
  type StaffOption,
} from "@/services/salary";
import { formatCurrency, formatDate, initials } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

const PAYMENT_MODES = [
  { value: "BANK_TRANSFER", label: "Bank Transfer (NEFT/RTGS)" },
  { value: "CASH", label: "Cash" },
  { value: "CHEQUE", label: "Cheque" },
  { value: "UPI", label: "UPI / Online Transfer" },
];

function getPaymentModeLabel(mode?: string): string {
  if (!mode) return "-";
  const found = PAYMENT_MODES.find(
    (m) => m.value.toUpperCase() === mode.toUpperCase()
  );
  return found ? found.label : mode;
}

function numberToWords(amount: number): string {
  if (amount <= 0) return "Zero Rupees Only";
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  function convert(n: number): string {
    if (n < 20) return ones[n];
    if (n < 100)
      return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
    if (n < 1000)
      return (
        ones[Math.floor(n / 100)] +
        " Hundred" +
        (n % 100 ? " and " + convert(n % 100) : "")
      );
    if (n < 100000)
      return (
        convert(Math.floor(n / 1000)) +
        " Thousand" +
        (n % 1000 ? " " + convert(n % 1000) : "")
      );
    if (n < 10000000)
      return (
        convert(Math.floor(n / 100000)) +
        " Lakh" +
        (n % 100000 ? " " + convert(n % 100000) : "")
      );
    return (
      convert(Math.floor(n / 10000000)) +
      " Crore" +
      (n % 10000000 ? " " + convert(n % 10000000) : "")
    );
  }
  return convert(Math.round(amount)) + " Rupees Only";
}

function safeDisplayDate(dateStr?: string): string {
  if (!dateStr || !dateStr.trim()) return "-";
  return formatDate(dateStr, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/**
 * Dedicated high-fidelity salary receipt printing function using an isolated hidden iframe.
 */
function printSalaryReceiptDocument(
  receipt: ApiSalaryReceiptData | ApiSalaryItem,
  schoolDetails?: AdminProfileResponseData | null,
  logoUrl?: string | null
) {
  const existingFrame = document.getElementById("salary-receipt-frame");
  if (existingFrame) {
    existingFrame.remove();
  }

  const iframe = document.createElement("iframe");
  iframe.id = "salary-receipt-frame";
  iframe.setAttribute(
    "style",
    "position:fixed;top:-9999px;left:-9999px;width:0;height:0;border:none;"
  );
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    window.print();
    return;
  }

  const basic = receipt.basicSalary || 0;
  const allowance = receipt.allowance ?? receipt.allowances ?? 0;
  const deduction = receipt.deduction ?? receipt.deductions ?? 0;
  const net = receipt.netSalary || Math.max(0, basic + allowance - deduction);
  const words = numberToWords(net);
  const dateFormatted = safeDisplayDate(receipt.paymentDate);
  const modeLabel = getPaymentModeLabel(receipt.paymentMode);

  const receiptHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Salary Receipt - ${receipt.employeeName || receipt.employeeId} (${receipt.receiptId || receipt.salaryId})</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: #ffffff;
      color: #0f172a;
      padding: 32px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .receipt-box {
      max-width: 760px;
      margin: 0 auto;
      border: 2px solid #0f172a;
      border-radius: 8px;
      padding: 24px;
      background: #ffffff;
      position: relative;
      overflow: hidden;
    }
    .watermark-container {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 280px;
      height: 280px;
      pointer-events: none;
      opacity: 0.07;
      z-index: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .watermark-img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }
    .receipt-content {
      position: relative;
      z-index: 1;
    }
    .header {
      position: relative;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 14px;
      margin-bottom: 16px;
      min-height: 3.8cm;
    }
    .header-logo {
      position: absolute;
      left: 0;
      top: 0;
      width: 3.5cm;
      height: 3.5cm;
      object-fit: contain;
      border-radius: 4px;
    }
    .school-name {
      font-size: 24px;
      font-weight: 800;
      letter-spacing: 0.5px;
      color: #0f172a;
      text-transform: uppercase;
    }
    .affiliation {
      font-size: 12px;
      color: #334155;
      margin-top: 4px;
      font-weight: 500;
    }
    .address {
      font-size: 11px;
      color: #64748b;
      margin-top: 2px;
    }
    .receipt-title {
      display: inline-block;
      background: #0f172a;
      color: #ffffff;
      font-size: 12px;
      font-weight: 700;
      padding: 5px 16px;
      border-radius: 4px;
      margin-top: 10px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 12px 16px;
      font-size: 12px;
      margin-bottom: 16px;
    }
    .meta-row {
      display: flex;
      margin-bottom: 6px;
    }
    .meta-row:last-child {
      margin-bottom: 0;
    }
    .meta-label {
      width: 130px;
      color: #64748b;
      font-weight: 500;
    }
    .meta-value {
      font-weight: 600;
      color: #0f172a;
    }
    .mono {
      font-family: monospace;
      color: #1d4ed8;
    }
    .badge-paid {
      display: inline-block;
      background: #ecfdf5;
      color: #047857;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 4px;
      border: 1px solid #a7f3d0;
      font-size: 11px;
    }
    .table-card {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      overflow: hidden;
      margin-bottom: 16px;
      font-size: 12px;
    }
    .table-head {
      display: grid;
      grid-template-columns: 1fr 1fr;
      background: #e2e8f0;
      font-weight: 700;
      color: #0f172a;
      padding: 8px 14px;
      border-bottom: 1px solid #cbd5e1;
    }
    .table-body {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }
    .earning-col {
      border-right: 1px solid #cbd5e1;
      padding: 12px 14px;
      background: #ffffff;
    }
    .deduct-col {
      padding: 12px 14px;
      background: #ffffff;
    }
    .item-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
    }
    .item-row:last-child {
      margin-bottom: 0;
    }
    .item-row.gross {
      border-top: 1px solid #e2e8f0;
      padding-top: 8px;
      margin-top: 8px;
      font-weight: 700;
    }
    .net-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #0f172a;
      color: #ffffff;
      padding: 14px 16px;
      border-top: 2px solid #0f172a;
    }
    .net-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #e2e8f0;
    }
    .net-words {
      font-size: 11px;
      color: #fde047;
      margin-top: 3px;
      font-weight: 500;
    }
    .net-val {
      font-size: 22px;
      font-weight: 800;
      color: #fde047;
      font-family: monospace;
    }
    .ref-bar {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 8px 12px;
      font-size: 11px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      color: #475569;
    }
    .ref-bar strong {
      color: #0f172a;
    }
    .footer {
      border-top: 1px dashed #cbd5e1;
      padding-top: 14px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      font-size: 11px;
      color: #64748b;
    }
    .disclaimer {
      font-size: 10px;
      color: #94a3b8;
      font-style: italic;
      margin-top: 3px;
    }
    .sig-area {
      text-align: right;
    }
    .sig-line {
      display: inline-block;
      border-bottom: 2px solid #0f172a;
      padding: 0 24px 4px 24px;
      font-weight: 700;
      color: #0f172a;
    }
    .sig-title {
      font-size: 10px;
      color: #64748b;
      margin-top: 3px;
      text-transform: uppercase;
    }
  </style>
</head>
<body>
  <div class="receipt-box">
    ${logoUrl ? `
    <div class="watermark-container">
      <img src="${logoUrl}" alt="Watermark" class="watermark-img" />
    </div>` : ""}
    <div class="receipt-content">
      <div class="header">
        ${logoUrl ? `<img src="${logoUrl}" alt="School Logo" class="header-logo" />` : ""}
        <div style="text-align: center; ${logoUrl ? "padding: 0 3.8cm;" : ""}">
          <div class="school-name">${schoolDetails?.schoolName || ""}</div>
          <div class="affiliation">${[
            schoolDetails?.affiliationboard || "Affiliated to CBSE",
            schoolDetails?.cbseaffiliationNo ? `Affiliation No: <strong>${schoolDetails.cbseaffiliationNo}</strong>` : "",
            schoolDetails?.schoolCode ? `School Code: <strong>${schoolDetails.schoolCode}</strong>` : "",
          ].filter(Boolean).join(" &bull; ")}</div>
          <div class="address">${[
            schoolDetails?.campusaddress || "",
            schoolDetails?.contactphone ? `Phone: ${schoolDetails.contactphone}` : "",
            schoolDetails?.primaryemail ? `Email: ${schoolDetails.primaryemail}` : "",
          ].filter(Boolean).join(" &bull; ")}</div>
          <div><span class="receipt-title">Official Salary Receipt &bull; ${receipt.paymentMonth || "-"}</span></div>
        </div>
      </div>

      <div class="meta-grid">
        <div>
          <div class="meta-row"><span class="meta-label">Receipt ID:</span><span class="meta-value mono">${receipt.receiptId || "-"}</span></div>
          <div class="meta-row"><span class="meta-label">Salary ID:</span><span class="meta-value mono">${receipt.salaryId || "-"}</span></div>
          <div class="meta-row"><span class="meta-label">Employee ID:</span><span class="meta-value mono">${receipt.employeeId}</span></div>
          <div class="meta-row"><span class="meta-label">Employee Name:</span><span class="meta-value">${receipt.employeeName || "-"}</span></div>
          <div class="meta-row"><span class="meta-label">Designation:</span><span class="meta-value">${receipt.designation || "-"}</span></div>
          <div class="meta-row"><span class="meta-label">Department:</span><span class="meta-value">${receipt.department || "-"}</span></div>
        </div>
        <div>
          <div class="meta-row"><span class="meta-label">Payment Month:</span><span class="meta-value">${receipt.paymentMonth || "-"}</span></div>
          <div class="meta-row"><span class="meta-label">Payment Date:</span><span class="meta-value">${dateFormatted}</span></div>
          <div class="meta-row"><span class="meta-label">Payment Mode:</span><span class="meta-value">${modeLabel}</span></div>
          <div class="meta-row"><span class="meta-label">Transaction ID:</span><span class="meta-value mono">${receipt.transactionId || "-"}</span></div>
          <div class="meta-row"><span class="meta-label">Disbursement:</span><span class="badge-paid">PAID &bull; VERIFIED</span></div>
        </div>
      </div>

      <div class="table-card">
        <div class="table-head">
          <div>Earnings &amp; Allowances</div>
          <div>Statutory Deductions</div>
        </div>
        <div class="table-body">
          <div class="earning-col">
            <div class="item-row"><span>Basic Salary</span><span>₹${basic.toLocaleString("en-IN")}</span></div>
            <div class="item-row"><span style="color:#16a34a;">Allowance</span><span style="color:#16a34a;">+₹${allowance.toLocaleString("en-IN")}</span></div>
            <div class="item-row gross"><span>Gross Salary Earnings</span><span>₹${(basic + allowance).toLocaleString("en-IN")}</span></div>
          </div>
          <div class="deduct-col">
            <div class="item-row"><span>Statutory Deductions</span><span style="color:#dc2626;">-₹${deduction.toLocaleString("en-IN")}</span></div>
            <div class="item-row gross"><span>Total Deductions</span><span style="color:#dc2626;">-₹${deduction.toLocaleString("en-IN")}</span></div>
          </div>
        </div>
        <div class="net-bar">
          <div>
            <div class="net-title">Total Net Salary Disbursed</div>
            <div class="net-words">${words}</div>
          </div>
          <div class="net-val">₹${net.toLocaleString("en-IN")}</div>
        </div>
      </div>

      <div class="ref-bar">
        <span>Remarks: <strong>${receipt.remarks || "Regular Monthly Salary Disbursement"}</strong></span>
        <span>Issued On: <strong>${new Date().toLocaleDateString("en-IN")}</strong></span>
      </div>

      <div class="footer">
        <div>
          <div><strong>${schoolDetails?.schoolName ? `${schoolDetails.schoolName} Administration` : "School Administration"}</strong></div>
          <div class="disclaimer">* This is a computer-generated salary receipt and does not require an ink signature.</div>
        </div>
        <div class="sig-area">
          <div class="sig-line">Accounts Department</div>
          <div class="sig-title">Authorized Signatory</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  doc.open();
  doc.write(receiptHtml);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 250);
}

export default function SalaryPage() {
  const { toast } = useToast();

  // Root data states
  const [schoolId, setSchoolId] = React.useState<string>("SCH000001");
  const [summary, setSummary] = React.useState<ApiSalarySummaryData | null>(null);
  const [salariesList, setSalariesList] = React.useState<ApiSalaryItem[]>([]);
  const [staffOptions, setStaffOptions] = React.useState<StaffOption[]>([]);

  // Loading states
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = React.useState<boolean>(false);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  // Tabs: "all" for All Records, "history" for Employee Salary History
  const [activeTab, setActiveTab] = React.useState<string>("all");

  // Filters & Search for Tab 1 (All Records)
  const [query, setQuery] = React.useState<string>("");
  const [monthFilter, setMonthFilter] = React.useState<string>("All");
  const [modeFilter, setModeFilter] = React.useState<string>("All");

  // Employee Salary History Ledger State (Tab 2)
  const [historyEmpId, setHistoryEmpId] = React.useState<string>("");
  const [historyRecords, setHistoryRecords] = React.useState<ApiSalaryItem[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = React.useState<boolean>(false);
  const [historyLoaded, setHistoryLoaded] = React.useState<boolean>(false);

  // Pay Salary Modal State
  const [payModalOpen, setPayModalOpen] = React.useState<boolean>(false);
  const [paySchoolId, setPaySchoolId] = React.useState<string>("SCH000001");
  const [payEmployeeId, setPayEmployeeId] = React.useState<string>("");
  const [payPaymentMonth, setPayPaymentMonth] = React.useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, "0")}`;
  });
  const [payPaymentDate, setPayPaymentDate] = React.useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });
  const [payPaymentMode, setPayPaymentMode] = React.useState<string>("BANK_TRANSFER");
  const [payBasicSalary, setPayBasicSalary] = React.useState<number>(50000);
  const [payAllowance, setPayAllowance] = React.useState<number>(5000);
  const [payDeduction, setPayDeduction] = React.useState<number>(2000);
  const [payRemarks, setPayRemarks] = React.useState<string>("");
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);

  // Receipt Modal State
  const [receiptModalOpen, setReceiptModalOpen] = React.useState<boolean>(false);
  const [activeReceipt, setActiveReceipt] = React.useState<
    ApiSalaryReceiptData | ApiSalaryItem | null
  >(null);
  const [isReceiptLoading, setIsReceiptLoading] = React.useState<boolean>(false);
  const [schoolDetails, setSchoolDetails] = React.useState<AdminProfileResponseData | null>(null);
  const { logoUrl: schoolLogoUrl } = useAdminLogo(schoolDetails?.schoolId);

  React.useEffect(() => {
    let isMounted = true;
    getAdminProfile()
      .then((res) => {
        if (isMounted && res.data?.success && res.data?.data) {
          setSchoolDetails(res.data.data);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  // Initialize and load core data
  const loadData = React.useCallback(
    async (showRefreshIndicator = false) => {
      if (showRefreshIndicator) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setLoadError(null);

      try {
        const resolvedId = (await resolveAdminSchoolId()) || "SCH000001";
        setSchoolId(resolvedId);
        setPaySchoolId(resolvedId);

        const [sumRes, listRes, staffRes] = await Promise.all([
          salaryService.getSummary(resolvedId).catch((err) => {
            console.error("Salary summary fetch error:", err);
            return null;
          }),
          salaryService.list(resolvedId).catch((err) => {
            console.error("Salary list fetch error:", err);
            return [];
          }),
          salaryService.getStaffOptions().catch((err) => {
            console.error("Staff options fetch error:", err);
            return [];
          }),
        ]);

        if (sumRes) {
          setSummary(sumRes);
        }
        setSalariesList(listRes || []);
        setStaffOptions(staffRes || []);
      } catch (err: any) {
        console.error("Failed to load salary module data:", err);
        setLoadError(err?.message || "Failed to load salary data from backend");
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  // Sync when payment event fired
  React.useEffect(() => {
    function handleUpdate() {
      loadData(true);
    }
    window.addEventListener("salaries-updated", handleUpdate);
    return () => window.removeEventListener("salaries-updated", handleUpdate);
  }, [loadData]);

  // Active staff details for Pay Salary form
  const activeStaffForPay = React.useMemo(() => {
    if (!payEmployeeId.trim()) return null;
    return (
      staffOptions.find(
        (s) => s.employeeId.toUpperCase() === payEmployeeId.trim().toUpperCase()
      ) || null
    );
  }, [payEmployeeId, staffOptions]);

  // When staff selection changes in Pay Modal, suggest salary defaults
  function handleSelectStaffForPay(empId: string) {
    setPayEmployeeId(empId);
    const staff = staffOptions.find(
      (s) => s.employeeId.toUpperCase() === empId.toUpperCase()
    );
    if (staff) {
      const base = staff.basicSalary > 0 ? staff.basicSalary : 50000;
      setPayBasicSalary(base);
      setPayAllowance(Math.round(base * 0.1));
      setPayDeduction(Math.round(base * 0.04));
    }
  }

  // Open Pay Modal prefilled for an employee
  function openPayModal(empId?: string) {
    if (empId) {
      handleSelectStaffForPay(empId);
    } else if (staffOptions.length > 0 && !payEmployeeId) {
      handleSelectStaffForPay(staffOptions[0].employeeId);
    }
    setPayPaymentDate(new Date().toISOString().split("T")[0]);
    setPayRemarks("");
    setPayModalOpen(true);
  }

  // Pay Salary Form Submit
  async function handlePaySalarySubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!payEmployeeId.trim()) {
      toast({
        title: "Employee ID Required",
        description: "Please select or enter a valid Employee ID.",
        variant: "error",
      });
      return;
    }

    if (payBasicSalary <= 0) {
      toast({
        title: "Invalid Basic Salary",
        description: "Basic salary must be greater than zero.",
        variant: "error",
      });
      return;
    }

    if (!payPaymentMonth.trim()) {
      toast({
        title: "Payment Month Required",
        description: "Please specify the payment month (e.g. 2026-10).",
        variant: "error",
      });
      return;
    }

    if (!payPaymentDate.trim()) {
      toast({
        title: "Payment Date Required",
        description: "Please select the date of payment disbursement.",
        variant: "error",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        schoolId: paySchoolId || schoolId || "SCH000001",
        employeeId: payEmployeeId.trim().toUpperCase(),
        paymentMonth: payPaymentMonth.trim(),
        paymentDate: payPaymentDate.trim(),
        paymentMode: payPaymentMode,
        basicSalary: Number(payBasicSalary),
        allowance: Number(payAllowance || 0),
        deduction: Number(payDeduction || 0),
        remarks: payRemarks.trim() || undefined,
      };

      const result = await salaryService.pay(payload);

      toast({
        title: "Salary Paid Successfully",
        description: result.message || `Salary disbursed to ${payload.employeeId}.`,
        variant: "success",
      });

      setPayModalOpen(false);

      // Refresh list & summary
      await loadData(true);

      // If we are currently viewing history for this employee, refresh history
      if (
        historyEmpId.trim().toUpperCase() === payload.employeeId.toUpperCase()
      ) {
        fetchEmployeeHistory(payload.employeeId);
      }

      // Automatically open receipt modal with the newly created receipt
      if (result.data) {
        setActiveReceipt(result.data);
        setReceiptModalOpen(true);
      }
    } catch (err: any) {
      console.error("Salary payment failed:", err);
      toast({
        title: "Payment Failed",
        description:
          err?.response?.data?.message ||
          err?.message ||
          "Could not process salary payment.",
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  // View Receipt Handler
  async function handleViewReceipt(receiptId?: string, fallbackRecord?: ApiSalaryItem) {
    if (!receiptId && !fallbackRecord) return;

    setReceiptModalOpen(true);

    if (receiptId) {
      setIsReceiptLoading(true);
      try {
        const receiptData = await salaryService.getReceipt(receiptId, schoolId);
        setActiveReceipt(receiptData);
      } catch (err) {
        console.warn("Could not fetch remote receipt, using row record:", err);
        if (fallbackRecord) {
          setActiveReceipt(fallbackRecord);
        }
      } finally {
        setIsReceiptLoading(false);
      }
    } else if (fallbackRecord) {
      setActiveReceipt(fallbackRecord);
    }
  }

  // Fetch Employee History for Tab 2
  async function fetchEmployeeHistory(empIdToFetch: string) {
    const id = empIdToFetch.trim();
    if (!id) {
      toast({
        title: "Select an Employee",
        description: "Please select or enter an Employee ID to view history.",
        variant: "error",
      });
      return;
    }

    setIsHistoryLoading(true);
    setHistoryLoaded(true);

    try {
      const records = await salaryService.getEmployeeHistory(id, schoolId);
      setHistoryRecords(records);
    } catch (err: any) {
      console.error("Failed to load employee history:", err);
      toast({
        title: "History Retrieval Failed",
        description:
          err?.response?.data?.message ||
          err?.message ||
          `Failed to fetch salary history for ${id}.`,
        variant: "error",
      });
      setHistoryRecords([]);
    } finally {
      setIsHistoryLoading(false);
    }
  }

  // Filtered salary records for Tab 1
  const uniqueMonths = React.useMemo(() => {
    const months = new Set<string>();
    salariesList.forEach((s) => {
      if (s.paymentMonth) months.add(s.paymentMonth);
    });
    return Array.from(months).sort().reverse();
  }, [salariesList]);

  const filteredSalaries = React.useMemo(() => {
    return salariesList.filter((s) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        (s.employeeName && s.employeeName.toLowerCase().includes(q)) ||
        (s.employeeId && s.employeeId.toLowerCase().includes(q)) ||
        (s.designation && s.designation.toLowerCase().includes(q)) ||
        (s.department && s.department.toLowerCase().includes(q)) ||
        (s.salaryId && s.salaryId.toLowerCase().includes(q)) ||
        (s.receiptId && s.receiptId.toLowerCase().includes(q)) ||
        (s.transactionId && s.transactionId.toLowerCase().includes(q));

      const matchesMonth =
        monthFilter === "All" || s.paymentMonth === monthFilter;

      const matchesMode =
        modeFilter === "All" ||
        (s.paymentMode &&
          s.paymentMode.toUpperCase() === modeFilter.toUpperCase());

      return matchesQuery && matchesMonth && matchesMode;
    });
  }, [salariesList, query, monthFilter, modeFilter]);

  const {
    page,
    setPage,
    pageCount,
    pageItems,
    totalItems,
    pageSize,
  } = usePagination(filteredSalaries, 10);

  // Live net salary calculation in Pay modal
  const computedNetSalary = Math.max(
    0,
    (payBasicSalary || 0) + (payAllowance || 0) - (payDeduction || 0)
  );

  // Selected history employee metadata
  const selectedHistoryStaff = React.useMemo(() => {
    if (!historyEmpId.trim()) return null;
    return (
      staffOptions.find(
        (s) => s.employeeId.toUpperCase() === historyEmpId.trim().toUpperCase()
      ) || null
    );
  }, [historyEmpId, staffOptions]);

  // Aggregate stats for history view
  const historyTotalPaid = React.useMemo(() => {
    return historyRecords.reduce((acc, r) => acc + (r.netSalary || 0), 0);
  }, [historyRecords]);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Salary Management"
          description="Manage institutional staff payroll, disburse monthly salaries with automated Net calculation, view ledgers, and issue official payment receipts."
        />
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadData(true)}
            disabled={isLoading || isRefreshing}
            className="gap-2 text-xs text-slate-700 hover:text-navy-900 border-navy-200"
          >
            <RotateCw
              className={`h-3.5 w-3.5 ${
                isRefreshing ? "animate-spin text-royal-600" : ""
              }`}
            />
            <span>Refresh</span>
          </Button>

          <Button
            variant="primary"
            onClick={() => openPayModal()}
            className="gap-2 shadow-sm text-xs font-semibold"
          >
            <CreditCard className="h-4 w-4" />
            <span>Pay Salary</span>
          </Button>
        </div>
      </div>

      {/* Load Error Banner if API failed */}
      {loadError && (
        <div className="flex items-center justify-between rounded-lg border border-error-200 bg-error-50 p-4 text-xs text-error-800">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-error-600" />
            <span>{loadError}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadData(true)}
            className="h-7 text-xs border-error-300 text-error-700 hover:bg-error-100"
          >
            Retry Connection
          </Button>
        </div>
      )}

      {/* Section A: 6 Summary Stat Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard
          label="Payment Month"
          value={summary?.paymentMonth || "Current Cycle"}
          icon={Calendar}
          tone="navy"
        />
        <StatCard
          label="Monthly Payout"
          value={formatCurrency(summary?.totalMonthlyPayout ?? 0)}
          icon={Banknote}
          tone="navy"
        />
        <StatCard
          label="Total Paid"
          value={formatCurrency(summary?.totalPaid ?? 0)}
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          label="Total Pending"
          value={formatCurrency(summary?.totalPending ?? 0)}
          icon={AlertCircle}
          tone="warning"
        />
        <StatCard
          label="Staff Paid"
          value={summary?.totalEmployeesPaid ?? 0}
          icon={User}
          tone="success"
        />
        <StatCard
          label="Staff Pending"
          value={summary?.totalEmployeesPending ?? 0}
          icon={User}
          tone="warning"
        />
      </div>

      {/* Navigation Tabs: All Records vs Employee Ledger */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex items-center justify-between border-b border-navy-100 pb-2">
          <TabsList className="bg-navy-50/70 p-1 border border-navy-100">
            <TabsTrigger
              value="all"
              className="gap-2 text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-navy-900 data-[state=active]:shadow-sm"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>All Salary Records ({salariesList.length})</span>
            </TabsTrigger>
            <TabsTrigger
              value="history"
              className="gap-2 text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-navy-900 data-[state=active]:shadow-sm"
            >
              <History className="h-3.5 w-3.5" />
              <span>Employee Salary History Ledger</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* TAB 1: ALL SALARY RECORDS (16 COLUMNS) */}
        <TabsContent value="all" className="mt-4 space-y-4">
          <Card className="border-navy-100 shadow-sm overflow-hidden">
            {/* Table Search & Filters Bar */}
            <div className="flex flex-col gap-3 border-b border-navy-100 p-4 lg:flex-row lg:items-center lg:justify-between bg-white">
              <SearchBar
                value={query}
                onChange={setQuery}
                placeholder="Search by Employee ID, Name, Designation, Receipt ID, Salary ID…"
                className="w-full lg:max-w-md"
              />

              <div className="flex flex-wrap items-center gap-3">
                {/* Month Filter */}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-500">Month:</span>
                  <select
                    value={monthFilter}
                    onChange={(e) => setMonthFilter(e.target.value)}
                    className="h-8 rounded-md border border-navy-200 bg-white px-2 py-1 text-xs text-navy-900 focus:border-navy-400 focus:outline-none"
                  >
                    <option value="All">All Months</option>
                    {uniqueMonths.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Payment Mode Filter */}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-slate-500">Mode:</span>
                  <select
                    value={modeFilter}
                    onChange={(e) => setModeFilter(e.target.value)}
                    className="h-8 rounded-md border border-navy-200 bg-white px-2 py-1 text-xs text-navy-900 focus:border-navy-400 focus:outline-none"
                  >
                    <option value="All">All Modes</option>
                    {PAYMENT_MODES.map((pm) => (
                      <option key={pm.value} value={pm.value}>
                        {pm.label}
                      </option>
                    ))}
                  </select>
                </div>

                {(query || monthFilter !== "All" || modeFilter !== "All") && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setQuery("");
                      setMonthFilter("All");
                      setModeFilter("All");
                    }}
                    className="h-8 text-xs text-slate-500 hover:text-navy-900"
                  >
                    Reset
                  </Button>
                )}
              </div>
            </div>

            {/* Table Content */}
            {isLoading ? (
              <div className="py-16 text-center">
                <RotateCw className="mx-auto h-8 w-8 animate-spin text-royal-600 mb-2" />
                <p className="text-xs font-medium text-slate-500">
                  Loading salary records from backend…
                </p>
              </div>
            ) : filteredSalaries.length === 0 ? (
              <EmptyState
                icon={Banknote}
                title="No salary records found"
                description={
                  query || monthFilter !== "All" || modeFilter !== "All"
                    ? "Try adjusting your search query or month/mode filters."
                    : "No staff salary records have been disbursed yet. Click 'Pay Salary' to record a payment."
                }
              />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table className="min-w-[1400px]">
                    <TableHeader className="bg-navy-50/80">
                      <TableRow className="border-b border-navy-100">
                        {/* 1 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap">
                          Salary ID
                        </TableHead>
                        {/* 2 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap">
                          Receipt ID
                        </TableHead>
                        {/* 3 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap">
                          Employee ID
                        </TableHead>
                        {/* 4 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap min-w-[160px]">
                          Employee Name
                        </TableHead>
                        {/* 5 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap">
                          Designation
                        </TableHead>
                        {/* 6 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap">
                          Department
                        </TableHead>
                        {/* 7 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap">
                          Month
                        </TableHead>
                        {/* 8 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap">
                          Payment Date
                        </TableHead>
                        {/* 9 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap">
                          Mode
                        </TableHead>
                        {/* 10 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap text-right">
                          Basic Salary
                        </TableHead>
                        {/* 11 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap text-right text-success-700">
                          Allowance
                        </TableHead>
                        {/* 12 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap text-right text-error-700">
                          Deduction
                        </TableHead>
                        {/* 13 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap text-right text-navy-950 font-mono">
                          Net Salary
                        </TableHead>
                        {/* 14 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap">
                          Transaction ID
                        </TableHead>
                        {/* 15 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] whitespace-nowrap max-w-[160px]">
                          Remarks
                        </TableHead>
                        {/* 16 */}
                        <TableHead className="font-bold text-navy-900 text-[11px] text-right whitespace-nowrap sticky right-0 bg-navy-50/90 backdrop-blur-sm">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {pageItems.map((s, idx) => {
                        const allowanceVal = s.allowance ?? s.allowances ?? 0;
                        const deductionVal = s.deduction ?? s.deductions ?? 0;
                        return (
                          <TableRow
                            key={s.salaryId || s.receiptId || idx}
                            className="hover:bg-navy-50/40 border-b border-navy-50 transition-colors"
                          >
                            {/* 1. Salary ID */}
                            <TableCell className="font-mono text-xs font-bold text-royal-700 whitespace-nowrap">
                              {s.salaryId || "-"}
                            </TableCell>

                            {/* 2. Receipt ID */}
                            <TableCell className="font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                              {s.receiptId ? (
                                <Badge
                                  variant="default"
                                  className="font-mono text-[10px] bg-navy-100 text-navy-800 border-none cursor-pointer hover:bg-navy-200"
                                  onClick={() => handleViewReceipt(s.receiptId, s)}
                                >
                                  {s.receiptId}
                                </Badge>
                              ) : (
                                "-"
                              )}
                            </TableCell>

                            {/* 3. Employee ID */}
                            <TableCell className="font-mono text-xs font-bold text-navy-900 whitespace-nowrap">
                              {s.employeeId}
                            </TableCell>

                            {/* 4. Employee Name */}
                            <TableCell className="whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <Avatar className="h-7 w-7 text-[10px] font-bold bg-royal-100 text-royal-800">
                                  <AvatarFallback>
                                    {initials(s.employeeName || s.employeeId)}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="font-medium text-xs text-navy-900">
                                  {s.employeeName || "-"}
                                </span>
                              </div>
                            </TableCell>

                            {/* 5. Designation */}
                            <TableCell className="text-xs text-slate-700 whitespace-nowrap">
                              {s.designation || "-"}
                            </TableCell>

                            {/* 6. Department */}
                            <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                              <Badge
                                variant="outline"
                                className="text-[10px] font-normal border-navy-200 text-slate-700"
                              >
                                {s.department || "General"}
                              </Badge>
                            </TableCell>

                            {/* 7. Payment Month */}
                            <TableCell className="text-xs font-medium text-navy-800 whitespace-nowrap">
                              {s.paymentMonth || "-"}
                            </TableCell>

                            {/* 8. Payment Date */}
                            <TableCell className="text-xs text-slate-700 whitespace-nowrap">
                              {safeDisplayDate(s.paymentDate)}
                            </TableCell>

                            {/* 9. Payment Mode */}
                            <TableCell className="whitespace-nowrap">
                              <Badge
                                variant="outline"
                                className="text-[10px] font-medium border-navy-200 bg-white"
                              >
                                {getPaymentModeLabel(s.paymentMode)}
                              </Badge>
                            </TableCell>

                            {/* 10. Basic Salary */}
                            <TableCell className="text-right font-mono text-xs text-slate-800 whitespace-nowrap">
                              {formatCurrency(s.basicSalary || 0)}
                            </TableCell>

                            {/* 11. Allowance */}
                            <TableCell className="text-right font-mono text-xs text-success-600 whitespace-nowrap">
                              +{formatCurrency(allowanceVal)}
                            </TableCell>

                            {/* 12. Deduction */}
                            <TableCell className="text-right font-mono text-xs text-error-600 whitespace-nowrap">
                              -{formatCurrency(deductionVal)}
                            </TableCell>

                            {/* 13. Net Salary */}
                            <TableCell className="text-right font-mono text-xs font-bold text-navy-900 whitespace-nowrap bg-navy-50/20">
                              {formatCurrency(s.netSalary || 0)}
                            </TableCell>

                            {/* 14. Transaction ID */}
                            <TableCell className="font-mono text-[11px] text-slate-500 whitespace-nowrap">
                              {s.transactionId || "-"}
                            </TableCell>

                            {/* 15. Remarks */}
                            <TableCell className="text-[11px] text-slate-500 max-w-[160px] truncate" title={s.remarks || ""}>
                              {s.remarks || "-"}
                            </TableCell>

                            {/* 16. Actions */}
                            <TableCell className="text-right whitespace-nowrap sticky right-0 bg-white/95 backdrop-blur-sm shadow-[-4px_0_6px_-2px_rgba(0,0,0,0.04)]">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleViewReceipt(s.receiptId, s)}
                                className="h-7 gap-1 text-[11px] font-medium border-royal-200 text-royal-700 hover:bg-royal-50"
                              >
                                <Receipt className="h-3 w-3" />
                                <span>Receipt</span>
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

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
          </Card>
        </TabsContent>

        {/* TAB 2: EMPLOYEE SALARY HISTORY LEDGER (SECTION D) */}
        <TabsContent value="history" className="mt-4 space-y-4">
          <Card className="border-navy-100 p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-bold text-navy-900">
                Staff Individual Salary History Ledger
              </h3>
              <p className="text-xs text-slate-500">
                Select or enter an Employee ID to view all historical payroll disbursements, allowances, deductions, and payment receipts.
              </p>
            </div>

            {/* Staff Selector Bar */}
            <div className="flex flex-col sm:flex-row gap-3 items-end bg-navy-50/50 p-4 rounded-lg border border-navy-100">
              <div className="w-full sm:flex-1 space-y-1">
                <Label htmlFor="history-emp-select" className="text-xs font-semibold text-navy-800">
                  Select Staff Member
                </Label>
                <select
                  id="history-emp-select"
                  value={historyEmpId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setHistoryEmpId(id);
                    if (id) fetchEmployeeHistory(id);
                  }}
                  className="h-9 w-full rounded-md border border-navy-200 bg-white px-3 py-1.5 text-xs text-navy-900 focus:border-navy-400 focus:outline-none"
                >
                  <option value="">-- Choose Staff Member --</option>
                  {staffOptions.map((st) => (
                    <option key={st.employeeId} value={st.employeeId}>
                      [{st.employeeId}] {st.name} — {st.designation} ({st.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-full sm:w-48 space-y-1">
                <Label htmlFor="history-emp-input" className="text-xs font-semibold text-navy-800">
                  Or Employee ID
                </Label>
                <Input
                  id="history-emp-input"
                  placeholder="e.g. EMP000001"
                  value={historyEmpId}
                  onChange={(e) => setHistoryEmpId(e.target.value)}
                  className="h-9 text-xs font-mono uppercase"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      fetchEmployeeHistory(historyEmpId);
                    }
                  }}
                />
              </div>

              <Button
                variant="primary"
                onClick={() => fetchEmployeeHistory(historyEmpId)}
                disabled={isHistoryLoading || !historyEmpId.trim()}
                className="h-9 gap-1.5 text-xs font-semibold shrink-0"
              >
                {isHistoryLoading ? (
                  <RotateCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                <span>Fetch History</span>
              </Button>
            </div>

            {/* Employee Summary Card if loaded */}
            {selectedHistoryStaff && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-royal-200 bg-royal-50/40 p-4 text-xs text-navy-900">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10 text-xs font-bold bg-royal-600 text-white">
                    <AvatarFallback>{initials(selectedHistoryStaff.name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-navy-900">
                        {selectedHistoryStaff.name}
                      </span>
                      <Badge variant="default" className="font-mono text-[10px]">
                        {selectedHistoryStaff.employeeId}
                      </Badge>
                    </div>
                    <p className="text-slate-600 text-[11px] mt-0.5">
                      {selectedHistoryStaff.designation} &bull; {selectedHistoryStaff.department}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-6 border-t sm:border-t-0 pt-3 sm:pt-0 border-royal-100">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block font-medium">
                      Total Disbursed
                    </span>
                    <span className="font-mono font-bold text-sm text-navy-900">
                      {formatCurrency(historyTotalPaid)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block font-medium">
                      Payments Recorded
                    </span>
                    <span className="font-mono font-bold text-sm text-royal-700">
                      {historyRecords.length}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openPayModal(selectedHistoryStaff.employeeId)}
                    className="h-8 gap-1 text-xs border-royal-300 text-royal-700 hover:bg-royal-100"
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Pay New</span>
                  </Button>
                </div>
              </div>
            )}

            {/* History Table */}
            {isHistoryLoading ? (
              <div className="py-12 text-center">
                <RotateCw className="mx-auto h-7 w-7 animate-spin text-royal-600 mb-2" />
                <p className="text-xs text-slate-500">
                  Retrieving history ledger for {historyEmpId}…
                </p>
              </div>
            ) : !historyLoaded ? (
              <div className="rounded-lg border border-dashed border-navy-200 py-12 text-center text-xs text-slate-500">
                <History className="mx-auto h-8 w-8 text-slate-300 mb-2" />
                Select an employee from the dropdown or type an Employee ID above to view their salary ledger.
              </div>
            ) : historyRecords.length === 0 ? (
              <EmptyState
                icon={History}
                title={`No salary records found for ${historyEmpId}`}
                description="This staff member has no salary disbursement history in the system yet."
              />
            ) : (
              <div className="overflow-x-auto rounded-lg border border-navy-100">
                <Table>
                  <TableHeader className="bg-navy-50/80">
                    <TableRow>
                      <TableHead className="text-[11px] font-bold text-navy-900">
                        Salary ID
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-navy-900">
                        Receipt ID
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-navy-900">
                        Month
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-navy-900">
                        Payment Date
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-navy-900">
                        Mode
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                        Basic
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-navy-900 text-right text-success-700">
                        Allowance
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-navy-900 text-right text-error-700">
                        Deduction
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-navy-900 text-right font-mono">
                        Net Salary
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-navy-900">
                        Transaction ID
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-navy-900">
                        Remarks
                      </TableHead>
                      <TableHead className="text-[11px] font-bold text-navy-900 text-right">
                        Action
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {historyRecords.map((r, idx) => {
                      const allowanceVal = r.allowance ?? r.allowances ?? 0;
                      const deductionVal = r.deduction ?? r.deductions ?? 0;
                      return (
                        <TableRow key={r.salaryId || r.receiptId || idx} className="hover:bg-navy-50/40">
                          <TableCell className="font-mono text-xs font-bold text-royal-700">
                            {r.salaryId || "-"}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {r.receiptId ? (
                              <Badge variant="default" className="text-[10px] font-mono">
                                {r.receiptId}
                              </Badge>
                            ) : (
                              "-"
                            )}
                          </TableCell>
                          <TableCell className="text-xs font-semibold text-navy-800">
                            {r.paymentMonth}
                          </TableCell>
                          <TableCell className="text-xs text-slate-700">
                            {safeDisplayDate(r.paymentDate)}
                          </TableCell>
                          <TableCell className="text-xs">
                            <Badge variant="outline" className="text-[10px] font-normal">
                              {getPaymentModeLabel(r.paymentMode)}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right">
                            {formatCurrency(r.basicSalary)}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right text-success-600">
                            +{formatCurrency(allowanceVal)}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right text-error-600">
                            -{formatCurrency(deductionVal)}
                          </TableCell>
                          <TableCell className="font-mono text-xs font-bold text-navy-900 text-right">
                            {formatCurrency(r.netSalary)}
                          </TableCell>
                          <TableCell className="font-mono text-[11px] text-slate-500">
                            {r.transactionId || "-"}
                          </TableCell>
                          <TableCell className="text-[11px] text-slate-500 max-w-[140px] truncate">
                            {r.remarks || "-"}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewReceipt(r.receiptId, r)}
                              className="h-7 gap-1 text-[11px] border-royal-200 text-royal-700 hover:bg-royal-50"
                            >
                              <Receipt className="h-3 w-3" />
                              <span>Receipt</span>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* SECTION B: PAY SALARY MODAL */}
      <Dialog open={payModalOpen} onOpenChange={setPayModalOpen}>
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-bold text-navy-900">
              <CreditCard className="h-5 w-5 text-royal-600" />
              <span>Disburse Staff Salary</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Calculate earnings and deductions, disburse monthly staff salary, and generate an official verifiable salary payment receipt.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePaySalarySubmit} className="space-y-4 py-2">
            {/* Step 1: School ID & Employee Selection */}
            <div className="space-y-3 rounded-lg border border-navy-100 bg-navy-50/40 p-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="pay-school-id" className="text-xs font-medium text-slate-600">
                    School ID <span className="text-error-500">*</span>
                  </Label>
                  <Input
                    id="pay-school-id"
                    value={paySchoolId}
                    onChange={(e) => setPaySchoolId(e.target.value)}
                    className="h-9 text-xs font-mono uppercase bg-slate-50"
                    placeholder="SCH000001"
                    required
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <Label htmlFor="pay-emp-select" className="text-xs font-medium text-slate-600">
                    Select Staff / Employee <span className="text-error-500">*</span>
                  </Label>
                  <select
                    id="pay-emp-select"
                    value={payEmployeeId}
                    onChange={(e) => handleSelectStaffForPay(e.target.value)}
                    className="h-9 w-full rounded-md border border-navy-200 bg-white px-2.5 py-1.5 text-xs text-navy-900 focus:border-navy-400 focus:outline-none"
                  >
                    <option value="">-- Choose Employee ID --</option>
                    {staffOptions.map((st) => (
                      <option key={st.employeeId} value={st.employeeId}>
                        [{st.employeeId}] {st.name} — {st.designation} ({st.department})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Employee ID direct input fallback */}
              <div className="space-y-1">
                <Label htmlFor="pay-emp-id-input" className="text-xs font-medium text-slate-600">
                  Or Direct Employee ID
                </Label>
                <div className="relative">
                  <Input
                    id="pay-emp-id-input"
                    placeholder="e.g. EMP000001 or TCH000002"
                    value={payEmployeeId}
                    onChange={(e) => setPayEmployeeId(e.target.value)}
                    className="h-9 font-mono text-xs uppercase"
                    required
                  />
                  {activeStaffForPay && (
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-success-600 flex items-center gap-1 text-[11px] font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Verified Staff Card */}
              {activeStaffForPay && (
                <div className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs text-emerald-950">
                  <div className="flex items-center gap-2.5">
                    <Avatar className="h-8 w-8 bg-emerald-600 text-white text-xs font-bold">
                      <AvatarFallback>{initials(activeStaffForPay.name)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-navy-900">
                          {activeStaffForPay.name}
                        </span>
                        <Badge variant="default" className="font-mono text-[10px]">
                          {activeStaffForPay.employeeId}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        {activeStaffForPay.designation} &bull; {activeStaffForPay.department}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 uppercase block font-medium">
                      Registered Base
                    </span>
                    <span className="font-bold font-mono text-navy-900">
                      {formatCurrency(activeStaffForPay.basicSalary)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Payment Month, Date & Mode */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="pay-month" className="text-xs font-medium text-slate-600">
                  Payment Month (YYYY-MM) <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="pay-month"
                  placeholder="2026-10"
                  value={payPaymentMonth}
                  onChange={(e) => setPayPaymentMonth(e.target.value)}
                  className="h-9 text-xs font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="pay-date" className="text-xs font-medium text-slate-600">
                  Disbursement Date <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="pay-date"
                  type="date"
                  value={payPaymentDate}
                  onChange={(e) => setPayPaymentDate(e.target.value)}
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="pay-mode" className="text-xs font-medium text-slate-600">
                  Payment Mode <span className="text-error-500">*</span>
                </Label>
                <select
                  id="pay-mode"
                  value={payPaymentMode}
                  onChange={(e) => setPayPaymentMode(e.target.value)}
                  className="h-9 w-full rounded-md border border-navy-200 bg-white px-2.5 py-1.5 text-xs text-navy-900 focus:border-navy-400 focus:outline-none"
                  required
                >
                  {PAYMENT_MODES.map((mode) => (
                    <option key={mode.value} value={mode.value}>
                      {mode.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Step 3: Financial Computation (Basic, Allowance, Deduction, Net Preview) */}
            <div className="rounded-lg border border-navy-100 p-3.5 bg-white space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-navy-900">
                  Salary Structure &amp; Computation (₹)
                </span>
                <span className="text-[11px] text-slate-500 font-mono">
                  Net = Basic + Allowance - Deduction
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="pay-basic" className="text-[11px] text-slate-600 font-medium">
                    Basic Salary <span className="text-error-500">*</span>
                  </Label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      ₹
                    </span>
                    <Input
                      id="pay-basic"
                      type="number"
                      min={0}
                      step="any"
                      value={payBasicSalary}
                      onChange={(e) => setPayBasicSalary(Number(e.target.value))}
                      className="h-9 pl-6 text-xs font-mono font-medium"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="pay-allowance" className="text-[11px] text-slate-600 font-medium">
                    Allowance (+HRA/DA/Bonus)
                  </Label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-success-600">
                      +₹
                    </span>
                    <Input
                      id="pay-allowance"
                      type="number"
                      min={0}
                      step="any"
                      value={payAllowance}
                      onChange={(e) => setPayAllowance(Number(e.target.value))}
                      className="h-9 pl-7 text-xs font-mono text-success-700 font-medium"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="pay-deduction" className="text-[11px] text-slate-600 font-medium">
                    Deduction (-PF/Tax/Leave)
                  </Label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-error-600">
                      -₹
                    </span>
                    <Input
                      id="pay-deduction"
                      type="number"
                      min={0}
                      step="any"
                      value={payDeduction}
                      onChange={(e) => setPayDeduction(Number(e.target.value))}
                      className="h-9 pl-7 text-xs font-mono text-error-700 font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* Net Salary Preview Banner */}
              <div className="flex items-center justify-between rounded-lg bg-navy-900 p-3.5 text-white shadow-sm">
                <div>
                  <span className="text-[11px] font-semibold text-navy-300 block uppercase tracking-wider">
                    Authoritative Net Payable Salary Preview
                  </span>
                  <span className="text-[11px] text-gold-300 block font-medium">
                    {numberToWords(computedNetSalary)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-display text-xl sm:text-2xl font-bold text-gold-400 font-mono">
                    {formatCurrency(computedNetSalary)}
                  </span>
                </div>
              </div>
            </div>

            {/* Step 4: Remarks */}
            <div className="space-y-1">
              <Label htmlFor="pay-remarks" className="text-xs font-medium text-slate-600">
                Remarks / Payment Notes
              </Label>
              <Input
                id="pay-remarks"
                placeholder="e.g. October salary paid with festival allowance"
                value={payRemarks}
                onChange={(e) => setPayRemarks(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <DialogFooter className="pt-3 border-t border-navy-100 gap-2 sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPayModalOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting || !payEmployeeId.trim() || payBasicSalary <= 0}
                className="gap-2"
              >
                {isSubmitting ? (
                  <RotateCw className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span>{isSubmitting ? "Processing Payment…" : "Confirm & Disburse Salary"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* SECTION E: OFFICIAL SALARY RECEIPT MODAL AND PRINT */}
      <Dialog
        open={receiptModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setReceiptModalOpen(false);
            setActiveReceipt(null);
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-0 sm:p-2">
          <DialogHeader className="no-print border-b border-navy-100 px-5 pt-4 pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-royal-700">
                <Receipt className="h-5 w-5" />
                <DialogTitle className="text-base sm:text-lg font-bold text-navy-900">
                  Official Salary Payment Receipt
                </DialogTitle>
              </div>
              <Badge variant="success" className="text-xs uppercase font-mono font-bold">
                PAID &bull; VERIFIED
              </Badge>
            </div>
            <DialogDescription className="text-xs text-slate-500">
              Institutional payment voucher issued by {schoolDetails?.schoolName || "Institutional"} Accounts Department.
            </DialogDescription>
          </DialogHeader>

          {isReceiptLoading ? (
            <div className="py-16 text-center">
              <RotateCw className="mx-auto h-8 w-8 animate-spin text-royal-600 mb-2" />
              <p className="text-xs text-slate-500">Fetching receipt details from server…</p>
            </div>
          ) : activeReceipt ? (
            <div className="p-3 sm:p-5 space-y-4">
              {/* Receipt Visual Container */}
              <div
                id="printable-salary-receipt"
                className="relative overflow-hidden rounded-xl border border-navy-200 bg-white p-5 sm:p-6 shadow-sm text-navy-950 font-sans space-y-4"
              >
                {/* Watermark */}
                {schoolLogoUrl && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06] select-none z-0">
                    <img
                      src={schoolLogoUrl}
                      alt="Watermark"
                      className="max-h-64 max-w-64 object-contain"
                    />
                  </div>
                )}

                <div className="relative z-10 space-y-4">
                  {/* Header: School Letterhead */}
                  <div className="relative border-b-2 border-navy-900 pb-3 text-center space-y-1 min-h-[3.8cm]">
                    {schoolLogoUrl && (
                      <div className="absolute left-0 top-0">
                        <img
                          src={schoolLogoUrl}
                          alt="School Logo"
                          className="object-contain rounded"
                          style={{ width: "3.5cm", height: "3.5cm" }}
                        />
                      </div>
                    )}
                    <div className={schoolLogoUrl ? "px-14 sm:px-[3.8cm]" : ""}>
                      <div className="flex items-center justify-center gap-2 text-royal-800 mb-1">
                        {!schoolLogoUrl && (
                          <div className="flex h-7 w-7 items-center justify-center rounded bg-navy-900 text-gold-400">
                            <Building2 className="h-4 w-4" />
                          </div>
                        )}
                        <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-navy-900 uppercase">
                          {schoolDetails?.schoolName || ""}
                        </h2>
                      </div>
                      <p className="text-xs text-slate-600">
                        {schoolDetails?.affiliationboard || "Affiliated to CBSE"}
                        {schoolDetails?.cbseaffiliationNo && (
                          <>
                            {" "}&bull; Affiliation No:{" "}
                            <span className="font-mono font-bold text-navy-900">{schoolDetails.cbseaffiliationNo}</span>
                          </>
                        )}
                        {schoolDetails?.schoolCode && (
                          <>
                            {" "}&bull; School Code:{" "}
                            <span className="font-mono font-semibold text-navy-900">{schoolDetails.schoolCode}</span>
                          </>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {[
                          schoolDetails?.campusaddress,
                          schoolDetails?.contactphone ? `Phone: ${schoolDetails.contactphone}` : "",
                          schoolDetails?.primaryemail ? `Email: ${schoolDetails.primaryemail}` : "",
                        ].filter(Boolean).join(" • ")}
                      </p>
                      <div className="pt-2">
                        <span className="inline-block rounded bg-navy-900 px-3 py-1 font-display text-xs font-bold uppercase tracking-wider text-white">
                          Salary Payment Receipt &bull; {activeReceipt.paymentMonth || "-"}
                        </span>
                      </div>
                    </div>
                  </div>

                {/* Receipt Meta Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-navy-100 bg-navy-50/60 p-3.5 text-xs">
                  <div className="space-y-1.5">
                    <div className="flex justify-between sm:justify-start">
                      <span className="w-28 text-slate-500 font-medium">Receipt ID:</span>
                      <span className="font-mono font-bold text-royal-700">
                        {activeReceipt.receiptId || "-"}
                      </span>
                    </div>
                    <div className="flex justify-between sm:justify-start">
                      <span className="w-28 text-slate-500 font-medium">Salary ID:</span>
                      <span className="font-mono font-semibold text-slate-800">
                        {activeReceipt.salaryId || "-"}
                      </span>
                    </div>
                    <div className="flex justify-between sm:justify-start">
                      <span className="w-28 text-slate-500 font-medium">Employee ID:</span>
                      <span className="font-mono font-bold text-navy-900">
                        {activeReceipt.employeeId}
                      </span>
                    </div>
                    <div className="flex justify-between sm:justify-start">
                      <span className="w-28 text-slate-500 font-medium">Staff Name:</span>
                      <span className="font-bold text-navy-900">
                        {activeReceipt.employeeName || "-"}
                      </span>
                    </div>
                    <div className="flex justify-between sm:justify-start">
                      <span className="w-28 text-slate-500 font-medium">Designation:</span>
                      <span className="text-slate-800">{activeReceipt.designation || "-"}</span>
                    </div>
                    <div className="flex justify-between sm:justify-start">
                      <span className="w-28 text-slate-500 font-medium">Department:</span>
                      <span className="text-slate-800">{activeReceipt.department || "-"}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t sm:border-t-0 pt-2 sm:pt-0 border-navy-200">
                    <div className="flex justify-between sm:justify-start">
                      <span className="w-28 text-slate-500 font-medium">School ID:</span>
                      <span className="font-mono text-slate-700">
                        {activeReceipt.schoolId || schoolId}
                      </span>
                    </div>
                    <div className="flex justify-between sm:justify-start">
                      <span className="w-28 text-slate-500 font-medium">Payment Month:</span>
                      <span className="font-semibold text-navy-900">
                        {activeReceipt.paymentMonth}
                      </span>
                    </div>
                    <div className="flex justify-between sm:justify-start">
                      <span className="w-28 text-slate-500 font-medium">Payment Date:</span>
                      <span className="text-navy-900">
                        {safeDisplayDate(activeReceipt.paymentDate)}
                      </span>
                    </div>
                    <div className="flex justify-between sm:justify-start">
                      <span className="w-28 text-slate-500 font-medium">Payment Mode:</span>
                      <span className="text-navy-900 font-medium">
                        {getPaymentModeLabel(activeReceipt.paymentMode)}
                      </span>
                    </div>
                    <div className="flex justify-between sm:justify-start">
                      <span className="w-28 text-slate-500 font-medium">Transaction ID:</span>
                      <span className="font-mono text-royal-700 font-semibold">
                        {activeReceipt.transactionId || "-"}
                      </span>
                    </div>
                    <div className="flex justify-between sm:justify-start">
                      <span className="w-28 text-slate-500 font-medium">Status:</span>
                      <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[11px]">
                        <CheckCircle2 className="h-3 w-3" /> PAID • VERIFIED
                      </span>
                    </div>
                  </div>
                </div>

                {/* Earnings & Deductions Breakdown Table */}
                <div className="overflow-hidden rounded-lg border border-navy-200 text-xs">
                  <div className="hidden sm:grid sm:grid-cols-2 divide-x divide-navy-200 bg-navy-100/80 font-bold text-navy-900">
                    <div className="p-2.5">Earnings &amp; Allowances</div>
                    <div className="p-2.5">Statutory Deductions</div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-navy-200">
                    {/* Left: Earnings */}
                    <div className="p-3 space-y-2 bg-white">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Basic Salary</span>
                        <span className="font-mono font-medium text-navy-900">
                          {formatCurrency(activeReceipt.basicSalary || 0)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Allowances</span>
                        <span className="font-mono text-success-600 font-medium">
                          +{formatCurrency(activeReceipt.allowance ?? activeReceipt.allowances ?? 0)}
                        </span>
                      </div>
                      <div className="border-t border-navy-100 pt-2 flex justify-between font-semibold text-navy-900">
                        <span>Gross Earnings</span>
                        <span className="font-mono text-royal-700 font-bold">
                          {formatCurrency(
                            (activeReceipt.basicSalary || 0) +
                              (activeReceipt.allowance ?? activeReceipt.allowances ?? 0)
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Right: Deductions */}
                    <div className="p-3 space-y-2 bg-white">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Total Deductions</span>
                        <span className="font-mono text-error-600 font-medium">
                          -{formatCurrency(activeReceipt.deduction ?? activeReceipt.deductions ?? 0)}
                        </span>
                      </div>
                      <div className="border-t border-navy-100 pt-2 flex justify-between font-semibold text-navy-900">
                        <span>Total Deductions</span>
                        <span className="font-mono text-error-600 font-bold">
                          -{formatCurrency(activeReceipt.deduction ?? activeReceipt.deductions ?? 0)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Highlight Net Salary Bar */}
                  <div className="flex items-center justify-between border-t-2 border-navy-900 bg-navy-900 p-3 sm:p-4 text-white">
                    <div>
                      <span className="font-display text-xs sm:text-sm font-bold uppercase tracking-wider block text-navy-200">
                        Authoritative Net Salary Disbursed
                      </span>
                      <span className="text-[11px] text-gold-300 block font-medium">
                        {numberToWords(activeReceipt.netSalary || 0)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-display text-xl sm:text-2xl font-bold text-gold-300 font-mono">
                        {formatCurrency(activeReceipt.netSalary || 0)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Remarks & System Note */}
                <div className="rounded-md border border-navy-100 bg-slate-50/70 p-2.5 text-[11px] text-slate-600 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span>
                      Remarks:{" "}
                      <strong className="text-navy-900">
                        {activeReceipt.remarks || "Regular Monthly Salary Disbursement"}
                      </strong>
                    </span>
                    <span>
                      Generated: <strong>{new Date().toLocaleDateString("en-IN")}</strong>
                    </span>
                  </div>
                </div>

                {/* Footer Notes & Signatures */}
                <div className="pt-2 text-[11px] text-slate-500 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-navy-800">
                      {schoolDetails?.schoolName ? `${schoolDetails.schoolName} Accounts` : "Accounts"} &bull; Official Payroll Division
                    </p>
                    <p className="text-[10px] text-slate-400 italic">
                      * This is a computer-generated salary receipt and does not require a physical seal or signature.
                    </p>
                  </div>

                  <div className="text-center sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0">
                    <div className="inline-block border-b-2 border-navy-800 pb-1 px-5">
                      <p className="font-serif italic font-bold text-navy-900 text-xs">
                        Accounts Dept.
                      </p>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 uppercase font-medium">
                      Authorized Signatory
                    </p>
                  </div>
                </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="no-print mt-4 flex items-center justify-between border-t border-navy-100 pt-3">
                <Button variant="outline" onClick={() => setReceiptModalOpen(false)}>
                  Close
                </Button>

                <Button
                  variant="primary"
                  onClick={() => printSalaryReceiptDocument(activeReceipt, schoolDetails, schoolLogoUrl)}
                  className="gap-2 shadow-sm font-semibold"
                >
                  <Printer className="h-4 w-4" />
                  <span>Print Receipt</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">
              No receipt details available.
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

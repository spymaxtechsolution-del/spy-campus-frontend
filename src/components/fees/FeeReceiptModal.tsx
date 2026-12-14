import * as React from "react";
import { Printer, ShieldCheck, CheckCircle2, RotateCw, AlertCircle, Building2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { feesService, type FeeReceiptData } from "@/services/fees";
import { getAdminSchoolId } from "@/services/api/client";
import { resolveAdminSchoolId } from "@/services/teachers";
import { useAdminLogo } from "@/hooks/useAdminLogo";
import { getAdminProfile, type AdminProfileResponseData } from "@/services/api/admin";

interface FeeReceiptModalProps {
  receiptId?: string | null;
  receiptData?: FeeReceiptData | any | null;
  receipt?: any;
  schoolDetails?: AdminProfileResponseData | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Dedicated high-fidelity fee receipt printing function using an isolated hidden iframe.
 */
function printFeeReceiptDocument(
  data: FeeReceiptData | any,
  schoolDetails?: AdminProfileResponseData | null,
  logoUrl?: string | null
) {
  const existingFrame = document.getElementById("fee-receipt-print-frame");
  if (existingFrame) {
    existingFrame.remove();
  }

  const iframe = document.createElement("iframe");
  iframe.id = "fee-receipt-print-frame";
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

  const schoolName = schoolDetails?.schoolName || data?.schoolName || "";
  const affiliationBoard = schoolDetails?.affiliationboard || data?.affiliationboard || "Affiliated to CBSE";
  const cbseAffiliationNo = schoolDetails?.cbseaffiliationNo || data?.cbseaffiliationNo || "";
  const schoolCode = schoolDetails?.schoolCode || data?.schoolCode || "";
  const campusAddress = schoolDetails?.campusaddress || data?.campusaddress || data?.schoolAddress || "";
  const contactPhone =
    schoolDetails?.contactphone ||
    data?.contactphone ||
    data?.schoolPhone ||
    data?.phone ||
    "";
  const primaryEmail =
    schoolDetails?.primaryemail ||
    data?.primaryemail ||
    data?.schoolEmail ||
    data?.email ||
    "";
  const schoolId = data?.schoolId || schoolDetails?.schoolId || "";

  const affilParts: string[] = [];
  if (affiliationBoard) affilParts.push(affiliationBoard);
  if (cbseAffiliationNo) affilParts.push(`Affiliation No: <strong>${cbseAffiliationNo}</strong>`);
  if (schoolCode) affilParts.push(`School Code: <strong>${schoolCode}</strong>`);

  const contactParts: string[] = [];
  if (campusAddress) contactParts.push(campusAddress);
  if (contactPhone) contactParts.push(`Phone: ${contactPhone}`);
  if (primaryEmail) contactParts.push(`Email: ${primaryEmail}`);

  const statusText = (data.status || data.paymentStatus || "PAID").toUpperCase();
  const isPaid = statusText === "PAID";
  const remainingAmt = data.remainingBalance ?? data.pending ?? 0;

  const receiptHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Fee Receipt - ${data.studentName || data.studentId || "Student"} (${data.receiptId || data.receiptNo || data.id || ""})</title>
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
      opacity: 0.06;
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
      font-size: 22px;
      font-weight: 800;
      letter-spacing: 0.5px;
      color: #0f172a;
      text-transform: uppercase;
      text-align: center;
    }
    .affiliation {
      font-size: 12px;
      color: #334155;
      margin-top: 4px;
      font-weight: 500;
      text-align: center;
    }
    .address {
      font-size: 11px;
      color: #64748b;
      margin-top: 3px;
      text-align: center;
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
    .school-id-line {
      font-size: 11px;
      color: #475569;
      margin-top: 4px;
      text-align: center;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 10px 14px;
      font-size: 11px;
      margin-bottom: 14px;
    }
    .meta-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #64748b;
      font-weight: 700;
      display: block;
      margin-bottom: 2px;
    }
    .meta-value {
      font-weight: 700;
      color: #0f172a;
    }
    .mono {
      font-family: monospace;
      color: #1d4ed8;
    }
    .student-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 12px 14px;
      font-size: 12px;
      margin-bottom: 16px;
    }
    .student-col {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .table-container {
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      overflow: hidden;
      margin-bottom: 16px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
    }
    th {
      background: #f1f5f9;
      color: #0f172a;
      font-weight: 700;
      padding: 8px 12px;
      border-bottom: 1px solid #cbd5e1;
      text-align: left;
    }
    td {
      padding: 10px 12px;
      border-bottom: 1px solid #f1f5f9;
    }
    .badge-paid {
      display: inline-block;
      background: #ecfdf5;
      color: #047857;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 4px;
      border: 1px solid #a7f3d0;
      font-size: 10px;
    }
    .badge-default {
      display: inline-block;
      background: #f1f5f9;
      color: #334155;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 4px;
      border: 1px solid #cbd5e1;
      font-size: 10px;
    }
    .summary-card {
      background: #0f172a;
      color: #ffffff;
      border-radius: 6px;
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
    }
    .summary-label {
      font-size: 10px;
      text-transform: uppercase;
      font-weight: 600;
      color: #94a3b8;
      display: block;
    }
    .summary-val {
      font-family: monospace;
      font-size: 16px;
      font-weight: 700;
    }
    .footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-top: 1px dashed #cbd5e1;
      padding-top: 14px;
      font-size: 10px;
      color: #64748b;
    }
    .sig-area {
      text-align: right;
    }
    .sig-line {
      border-top: 1px solid #0f172a;
      padding-top: 4px;
      font-weight: 600;
      color: #0f172a;
      font-size: 11px;
      display: inline-block;
      min-width: 140px;
      text-align: center;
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
          <div class="school-name">${schoolName || "OFFICIAL FEE RECEIPT"}</div>
          ${affilParts.length > 0 ? `<div class="affiliation">${affilParts.join(" &bull; ")}</div>` : ""}
          ${contactParts.length > 0 ? `<div class="address">${contactParts.join(" &bull; ")}</div>` : ""}
          <div><span class="receipt-title">Fee Payment Receipt</span></div>
          ${schoolId ? `<div class="school-id-line">School ID: <strong style="font-family: monospace;">${schoolId}</strong></div>` : ""}
        </div>
      </div>

      <div class="meta-grid">
        <div>
          <span class="meta-label">Receipt ID</span>
          <span class="meta-value mono">${data.receiptId || data.receiptNo || data.id || "—"}</span>
        </div>
        <div>
          <span class="meta-label">Payment ID</span>
          <span class="meta-value mono">${data.paymentId || data.id || "—"}</span>
        </div>
        <div>
          <span class="meta-label">Transaction ID</span>
          <span class="meta-value mono">${data.transactionId || "—"}</span>
        </div>
        <div>
          <span class="meta-label">Payment Date</span>
          <span class="meta-value">${data.paymentDate ? formatDate(data.paymentDate) : "—"}</span>
        </div>
      </div>

      <div class="student-grid">
        <div class="student-col">
          <span class="meta-label">Student Name</span>
          <span style="font-weight: 700; color: #0f172a; font-size: 13px;">${data.studentName || "—"}</span>
        </div>
        <div class="student-col">
          <span class="meta-label">Father's Name</span>
          <span style="font-weight: 600; color: #0f172a;">${data.fatherName || "—"}</span>
        </div>
        <div class="student-col">
          <span class="meta-label">Student ID</span>
          <span class="mono" style="font-weight: 700;">${data.studentId || "—"}</span>
        </div>
        <div class="student-col">
          <span class="meta-label">Roll Number</span>
          <span style="font-weight: 600; color: #0f172a;">${data.rollNo || "—"}</span>
        </div>
        <div class="student-col">
          <span class="meta-label">Class</span>
          <span style="font-weight: 600; color: #0f172a;">Class ${data.className || "—"}</span>
        </div>
        <div class="student-col">
          <span class="meta-label">Payment Mode</span>
          <span><span class="badge-default">${data.paymentMode || "CASH"}</span></span>
        </div>
      </div>

      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th style="width: 40px;">#</th>
              <th>Fee Name</th>
              <th style="text-align: right;">Amount Paid</th>
              <th style="text-align: right;">Remaining Balance</th>
              <th style="text-align: center;">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="font-family: monospace; color: #64748b;">01</td>
              <td style="font-weight: 700; color: #0f172a;">${data.feeName || "Tuition Fee"}</td>
              <td style="text-align: right; font-weight: 700; font-family: monospace; color: #047857;">
                ${formatCurrency(data.amountPaid ?? 0)}
              </td>
              <td style="text-align: right; font-weight: 700; font-family: monospace; color: ${remainingAmt > 0 ? "#dc2626" : "#0f172a"};">
                ${formatCurrency(remainingAmt)}
              </td>
              <td style="text-align: center;">
                <span class="${isPaid ? "badge-paid" : "badge-default"}">
                  ${statusText}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="summary-card">
        <div>
          <span class="summary-label">Amount Paid</span>
          <span class="summary-val" style="color: #fbbf24;">${formatCurrency(data.amountPaid ?? 0)}</span>
        </div>
        <div style="text-align: right;">
          <span class="summary-label">Remaining Balance</span>
          <span class="summary-val" style="color: ${remainingAmt > 0 ? "#f87171" : "#34d399"};">
            ${formatCurrency(remainingAmt)}
          </span>
        </div>
      </div>

      <div class="footer">
        <div>
          <p style="font-style: italic;">This is a verified computer-generated fee receipt.</p>
          <p style="margin-top: 2px;">Printed: ${new Date().toLocaleString()}</p>
        </div>
        <div class="sig-area">
          <div class="sig-line">${schoolName ? `${schoolName} Accounts` : "Accounts Department"}</div>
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

export function FeeReceiptModal({
  receiptId,
  receiptData: initialData,
  receipt,
  schoolDetails: propSchoolDetails,
  open,
  onOpenChange,
}: FeeReceiptModalProps) {
  const incoming = initialData || receipt || null;
  const [data, setData] = React.useState<FeeReceiptData | any | null>(incoming);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);
  const [schoolDetails, setSchoolDetails] = React.useState<AdminProfileResponseData | null>(
    propSchoolDetails || null
  );

  React.useEffect(() => {
    if (propSchoolDetails) {
      setSchoolDetails(propSchoolDetails);
      return;
    }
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
  }, [propSchoolDetails]);

  const effectiveSchoolId =
    data?.schoolId ||
    schoolDetails?.schoolId ||
    "";

  const { logoUrl: schoolLogoUrl } = useAdminLogo(effectiveSchoolId);

  const schoolName = schoolDetails?.schoolName || data?.schoolName || "";
  const affiliationBoard = schoolDetails?.affiliationboard || data?.affiliationboard || "Affiliated to CBSE";
  const cbseAffiliationNo = schoolDetails?.cbseaffiliationNo || data?.cbseaffiliationNo || "";
  const schoolCode = schoolDetails?.schoolCode || data?.schoolCode || "";
  const campusAddress = schoolDetails?.campusaddress || data?.campusaddress || data?.schoolAddress || "";
  const contactPhone =
    schoolDetails?.contactphone ||
    data?.contactphone ||
    data?.schoolPhone ||
    data?.phone ||
    "";
  const primaryEmail =
    schoolDetails?.primaryemail ||
    data?.primaryemail ||
    data?.schoolEmail ||
    data?.email ||
    "";

  const effectiveReceiptId =
    receiptId ||
    (receipt && (receipt.receiptId || receipt.receiptNo || receipt.id)) ||
    null;

  React.useEffect(() => {
    if (initialData) {
      setData(initialData);
      setError(null);
      return;
    }

    if (open && effectiveReceiptId) {
      let cancelled = false;
      setIsLoading(true);
      setError(null);

      resolveAdminSchoolId()
        .then((sId) => {
          if (cancelled) return;
          const schoolId = sId || getAdminSchoolId() || "";
          return feesService.getFeeReceipt(effectiveReceiptId, schoolId);
        })
        .then((res) => {
          if (cancelled || !res) return;
          setData(res);
        })
        .catch((err: any) => {
          if (cancelled) return;
          console.error("Failed to load fee receipt:", err);
          if (incoming) {
            setData(incoming);
          } else {
            setError(
              err?.response?.data?.message ||
                err?.message ||
                "Failed to load fee receipt from backend"
            );
          }
        })
        .finally(() => {
          if (!cancelled) {
            setIsLoading(false);
          }
        });

      return () => {
        cancelled = true;
      };
    } else if (open && incoming) {
      setData(incoming);
      setError(null);
    } else if (!open) {
      setData(null);
      setError(null);
    }
  }, [open, effectiveReceiptId, initialData]);

  const handlePrint = () => {
    if (data) {
      printFeeReceiptDocument(data, schoolDetails, schoolLogoUrl);
    } else {
      window.print();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl overflow-y-auto max-h-[92vh] p-4 sm:p-6">
        <DialogHeader className="no-print border-b border-navy-100 pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-success-600">
              <CheckCircle2 className="h-5 w-5" />
              <DialogTitle className="text-lg font-bold text-navy-900">
                Official Fee Receipt
              </DialogTitle>
            </div>
            {(data?.status || data?.paymentStatus) && (
              <Badge
                variant={
                  (data.status || data.paymentStatus || "").toUpperCase() === "PAID"
                    ? "success"
                    : "default"
                }
                className="font-bold text-xs"
              >
                {(data.status || data.paymentStatus || "PAID").toUpperCase()}
              </Badge>
            )}
          </div>
          <DialogDescription className="text-xs text-slate-500">
            {schoolName
              ? `Official fee receipt issued by ${schoolName} accounts department.`
              : "Official system generated payment acknowledgement for student records."}
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="py-16 text-center space-y-2">
            <RotateCw className="mx-auto h-8 w-8 animate-spin text-royal-600" />
            <p className="text-xs text-slate-500">Fetching receipt details from server…</p>
          </div>
        ) : error ? (
          <div className="py-10 text-center space-y-3">
            <AlertCircle className="mx-auto h-8 w-8 text-error-500" />
            <p className="text-sm font-semibold text-error-700">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                if (effectiveReceiptId) {
                  setIsLoading(true);
                  setError(null);
                  try {
                    const sId = (await resolveAdminSchoolId()) || getAdminSchoolId() || "";
                    const res = await feesService.getFeeReceipt(effectiveReceiptId, sId);
                    setData(res);
                  } catch (e: any) {
                    setError(e?.response?.data?.message || e?.message || "Retry failed");
                  } finally {
                    setIsLoading(false);
                  }
                }
              }}
            >
              Retry
            </Button>
          </div>
        ) : data ? (
          /* Printable Receipt Area */
          <div
            className="printable-receipt relative overflow-hidden my-2 rounded-xl border border-navy-200 bg-white p-5 sm:p-7 text-navy-950 font-sans shadow-xs"
            style={{ position: "relative" }}
          >
            {/* Watermark */}
            {schoolLogoUrl && (
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06] select-none z-0"
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  opacity: 0.06,
                  pointerEvents: "none",
                  zIndex: 0,
                }}
              >
                <img
                  src={schoolLogoUrl}
                  alt="Watermark"
                  className="max-h-64 max-w-64 object-contain"
                  style={{ maxHeight: "250px", maxWidth: "250px", objectFit: "contain" }}
                />
              </div>
            )}

            <div className="relative z-10">
              {/* Header with School Details */}
              <div className="flex flex-col items-center gap-3 border-b-2 border-navy-800 pb-4 sm:relative sm:block sm:min-h-[3.8cm]">
                {schoolLogoUrl && (
                  <div className="sm:absolute sm:left-0 sm:top-0">
                    <img
                      src={schoolLogoUrl}
                      alt="School Logo"
                      className="h-20 w-20 sm:h-[3.5cm] sm:w-[3.5cm] object-contain rounded"
                    />
                  </div>
                )}
                <div className={`text-center ${schoolLogoUrl ? "sm:px-[3.8cm]" : ""}`}>
                  <div className="flex items-center justify-center gap-2 text-royal-800 mb-1">
                    {!schoolLogoUrl && (
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-gold-400">
                        <Building2 className="h-5 w-5" />
                      </div>
                    )}
                    <h2 className="font-display text-lg sm:text-2xl font-bold tracking-tight text-navy-900 uppercase">
                      {schoolName || "Fee Payment Receipt"}
                    </h2>
                  </div>
                  {(affiliationBoard || cbseAffiliationNo || schoolCode) && (
                    <p className="text-xs text-slate-600">
                      {affiliationBoard}
                      {cbseAffiliationNo && (
                        <>
                          {" "}&bull; Affiliation No:{" "}
                          <span className="font-mono font-bold text-navy-900">{cbseAffiliationNo}</span>
                        </>
                      )}
                      {schoolCode && (
                        <>
                          {" "}&bull; School Code:{" "}
                          <span className="font-mono font-semibold text-navy-900">{schoolCode}</span>
                        </>
                      )}
                    </p>
                  )}
                  {(campusAddress || contactPhone || primaryEmail) && (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {[
                        campusAddress,
                        contactPhone ? `Phone: ${contactPhone}` : "",
                        primaryEmail ? `Email: ${primaryEmail}` : "",
                      ]
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                  )}
                  <div className="pt-2">
                    <span className="inline-block rounded bg-navy-900 px-3 py-1 font-display text-xs font-bold uppercase tracking-wider text-white">
                      Fee Payment Receipt
                    </span>
                  </div>
                  {effectiveSchoolId && (
                    <p className="text-[11px] text-slate-500 mt-1">
                      School ID: <span className="font-mono font-bold text-navy-900">{effectiveSchoolId}</span>
                    </p>
                  )}
                </div>
              </div>

            {/* Receipt Identification Grid */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-navy-50/80 px-4 py-3 rounded-lg border border-navy-100 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Receipt ID
                </span>
                <span className="font-mono text-xs font-bold text-royal-700">
                  {data.receiptId || data.receiptNo || data.id}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Payment ID
                </span>
                <span className="font-mono text-xs font-bold text-navy-800">
                  {data.paymentId || data.id || "—"}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Transaction ID
                </span>
                <span className="font-mono text-xs font-medium text-navy-800 truncate block">
                  {data.transactionId || "—"}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  Payment Date
                </span>
                <span className="text-xs font-semibold text-navy-800">
                  {formatDate(data.paymentDate)}
                </span>
              </div>
            </div>

            {/* Student Info Grid */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg border border-navy-100 bg-slate-50/60 p-4 text-xs">
              <div>
                <span className="text-slate-500 block text-[11px]">Student Name:</span>
                <p className="text-sm font-bold text-navy-900">{data.studentName}</p>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Father's Name:</span>
                <p className="text-sm font-semibold text-navy-900">{data.fatherName || "—"}</p>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Student ID:</span>
                <p className="font-mono text-xs font-bold text-royal-700">{data.studentId}</p>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Roll Number:</span>
                <p className="font-semibold text-navy-900">{data.rollNo}</p>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Class:</span>
                <p className="font-semibold text-navy-900">Class {data.className}</p>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Payment Mode:</span>
                <Badge variant="default" className="text-[10px] font-semibold mt-0.5">
                  {data.paymentMode}
                </Badge>
              </div>
            </div>

            {/* Fee Itemization Table */}
            <div className="mt-5 overflow-x-auto rounded-lg border border-navy-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-navy-50/80 text-navy-900 font-bold border-b border-navy-200">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Fee Name</th>
                    <th className="py-2.5 px-3 text-right">Amount Paid</th>
                    <th className="py-2.5 px-3 text-right">Remaining Balance</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  <tr>
                    <td className="py-3 px-3 text-slate-500 font-mono">01</td>
                    <td className="py-3 px-3 font-bold text-navy-900">{data.feeName}</td>
                    <td className="py-3 px-3 text-right font-bold text-success-700 font-mono">
                      {formatCurrency(data.amountPaid ?? 0)}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-error-700 font-mono">
                      {formatCurrency(data.remainingBalance ?? data.pending ?? 0)}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <Badge
                        variant={
                          (data.status || data.paymentStatus || "").toUpperCase() === "PAID"
                            ? "success"
                            : "default"
                        }
                        className="text-[10px] font-bold"
                      >
                        {(data.status || data.paymentStatus || "PAID").toUpperCase()}
                      </Badge>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Total Summary Callout */}
            <div className="mt-4 rounded-lg bg-navy-900 p-3.5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <span className="text-[10px] uppercase text-slate-400 block font-semibold">
                  Amount Paid
                </span>
                <span className="font-mono text-base font-bold text-gold-400">
                  {formatCurrency(data.amountPaid ?? 0)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase text-slate-400 block font-semibold">
                  Remaining Balance
                </span>
                <span
                  className={`font-mono text-base font-bold ${
                    (data.remainingBalance ?? data.pending ?? 0) > 0 ? "text-error-400" : "text-emerald-400"
                  }`}
                >
                  {formatCurrency(data.remainingBalance ?? data.pending ?? 0)}
                </span>
              </div>
            </div>

            {/* Footer / Computer Generated Notice */}
            <div className="mt-8 pt-4 border-t border-dashed border-navy-200 flex items-end justify-between text-[11px] text-slate-500">
              <div>
                <p className="italic text-[10px] text-slate-400">
                  This is a verified computer-generated fee receipt.
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Printed: {new Date().toLocaleString()}
                </p>
              </div>
              <div className="text-right">
                <div className="inline-block border-t border-navy-800 pt-1 px-4 font-semibold text-navy-900 text-xs">
                  {schoolName ? `${schoolName} Accounts` : "Accounts Department"}
                </div>
              </div>
            </div>
            </div>
          </div>
        ) : null}

        <DialogFooter className="no-print border-t border-navy-100 pt-3 sm:justify-between">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {data && (
            <Button variant="primary" onClick={handlePrint} className="gap-1.5 font-semibold text-xs">
              <Printer className="h-4 w-4" />
              <span>Print Receipt</span>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

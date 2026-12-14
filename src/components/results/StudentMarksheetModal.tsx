import * as React from "react";
import {
  Award,
  Calendar,
  CheckCircle2,
  FileText,
  Printer,
  User,
  Building2,
  Percent,
  GraduationCap,
  RotateCw,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/utils";
import type { ApiStudentMarksheetData } from "@/services/marks";
import { getAdminProfile, type AdminProfileResponseData } from "@/services/api/admin";
import { useAdminLogo } from "@/hooks/useAdminLogo";
import { profileImageService, getAnySessionSchoolId } from "@/services/profileImage";
import { getAdminToken, getAdminSchoolId } from "@/services/api/client";

interface StudentMarksheetModalProps {
  data: ApiStudentMarksheetData | null;
  loading?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function gradeVariant(grade?: string) {
  if (!grade) return "default" as const;
  const g = grade.toUpperCase();
  if (g.startsWith("A")) return "success" as const;
  if (g.startsWith("B")) return "sky" as const;
  if (g.startsWith("C")) return "warning" as const;
  return "error" as const;
}

/**
 * Dedicated isolated hidden iframe printer for the official CBSE marksheet.
 * Guarantees zero blank pages and exact high-fidelity print output.
 */
function printMarksheetDocument(
  s: ApiStudentMarksheetData,
  schoolDetails?: AdminProfileResponseData | null,
  adminLogoUrl?: string | null,
  studentPhotoUrl?: string | null
) {
  const existingFrame = document.getElementById("marksheet-print-frame");
  if (existingFrame) {
    existingFrame.remove();
  }

  const iframe = document.createElement("iframe");
  iframe.id = "marksheet-print-frame";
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

  const subjectsRows = (s.subjects || [])
    .map(
      (sub, i) => `
    <tr>
      <td style="padding: 8px 10px; border: 1px solid #cbd5e1; text-align: center;">${(i + 1)
        .toString()
        .padStart(2, "0")}</td>
      <td style="padding: 8px 10px; border: 1px solid #cbd5e1; font-weight: 600;">${
        sub.subjectName
      }</td>
      <td style="padding: 8px 10px; border: 1px solid #cbd5e1; text-align: center;">${
        sub.maximumMarks
      }</td>
      <td style="padding: 8px 10px; border: 1px solid #cbd5e1; text-align: center; font-weight: 700;">${
        sub.obtainedMarks
      }</td>
      <td style="padding: 8px 10px; border: 1px solid #cbd5e1; text-align: center; font-weight: 700; color: #1e3a8a;">${
        sub.grade || "—"
      }</td>
      <td style="padding: 8px 10px; border: 1px solid #cbd5e1; text-align: center; font-weight: 600;">${
        sub.result || "—"
      }</td>
    </tr>
  `
    )
    .join("");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>CBSE Marksheet - ${s.studentName} (${s.className || ""}${s.section ? "-" + s.section : ""})</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      background: #ffffff;
      color: #0f172a;
      padding: 24px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .marksheet-card {
      max-width: 780px;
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
    .marksheet-content {
      position: relative;
      z-index: 1;
    }
    .header {
      position: relative;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 12px;
      margin-bottom: 14px;
      min-height: 4.8cm;
    }
    .school-logo {
      position: absolute;
      left: 0;
      top: 0;
      width: 3.5cm;
      height: 3.5cm;
      object-fit: contain;
      border-radius: 4px;
    }
    .student-photo {
      position: absolute;
      right: 0;
      top: 0;
      width: 3.5cm;
      height: 4.5cm;
      object-fit: cover;
      border: 1px solid #0f172a;
      border-radius: 4px;
      background: #f8fafc;
    }
    .school-name {
      font-size: 24px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: 0.5px;
      text-transform: uppercase;
    }
    .cbse-line {
      font-size: 12px;
      color: #334155;
      margin-top: 3px;
      font-weight: 500;
    }
    .address-line {
      font-size: 11px;
      color: #64748b;
      margin-top: 2px;
    }
    .doc-title {
      display: inline-block;
      background: #0f172a;
      color: #ffffff;
      font-size: 12px;
      font-weight: 700;
      padding: 5px 18px;
      border-radius: 4px;
      margin-top: 10px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .student-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 12px 16px;
      font-size: 12px;
      margin-bottom: 16px;
    }
    .grid-row {
      display: flex;
      margin-bottom: 4px;
    }
    .grid-row:last-child {
      margin-bottom: 0;
    }
    .label {
      width: 120px;
      color: #64748b;
      font-weight: 500;
    }
    .val {
      font-weight: 700;
      color: #0f172a;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 12px;
      margin-bottom: 14px;
    }
    th {
      background: #f1f5f9;
      padding: 8px 10px;
      border: 1px solid #cbd5e1;
      font-weight: 700;
      color: #0f172a;
      text-align: center;
    }
    .grand-total-box {
      background: #0f172a;
      color: #ffffff;
      padding: 12px 16px;
      border-radius: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
    }
    .signatures {
      border-top: 1px dashed #cbd5e1;
      padding-top: 24px;
      margin-top: 20px;
      display: flex;
      justify-content: space-between;
      text-align: center;
      font-size: 11px;
      color: #475569;
    }
    .sig-line {
      border-top: 1.5px solid #0f172a;
      display: inline-block;
      width: 140px;
      padding-top: 4px;
      font-weight: 700;
      color: #0f172a;
    }
  </style>
</head>
<body>
  <div class="marksheet-card">
    ${adminLogoUrl ? `
    <div class="watermark-container">
      <img src="${adminLogoUrl}" alt="Watermark" class="watermark-img" />
    </div>` : ""}
    <div class="marksheet-content">
      <div class="header">
        ${adminLogoUrl ? `<img src="${adminLogoUrl}" alt="School Logo" class="school-logo" />` : ""}
        ${studentPhotoUrl ? `<img src="${studentPhotoUrl}" alt="Student Photo" class="student-photo" />` : ""}
        <div style="text-align: center; ${
          adminLogoUrl && studentPhotoUrl
            ? "padding: 0 3.8cm;"
            : adminLogoUrl
            ? "padding-left: 3.8cm;"
            : studentPhotoUrl
            ? "padding-right: 3.8cm;"
            : ""
        }">
          <div class="school-name">${schoolDetails?.schoolName || ""}</div>
          <div class="cbse-line">${[
            schoolDetails?.affiliationboard || "Affiliated to CBSE",
            schoolDetails?.cbseaffiliationNo ? `Affiliation No: <strong>${schoolDetails.cbseaffiliationNo}</strong>` : "",
            schoolDetails?.schoolCode ? `School Code: <strong>${schoolDetails.schoolCode}</strong>` : "",
          ].filter(Boolean).join(" &bull; ")}</div>
          <div class="address-line">${[
            schoolDetails?.campusaddress || "",
            schoolDetails?.contactphone ? `Phone: ${schoolDetails.contactphone}` : "",
            schoolDetails?.primaryemail ? `Email: ${schoolDetails.primaryemail}` : "",
          ].filter(Boolean).join(" &bull; ")}</div>
          <div><span class="doc-title">${s.examName || "Annual Examination"} Marksheet</span></div>
        </div>
      </div>

      <div class="student-grid">
        <div>
          <div class="grid-row"><span class="label">Student Name:</span><span class="val">${s.studentName}</span></div>
          <div class="grid-row"><span class="label">Student ID:</span><span class="val" style="font-family: monospace;">${s.studentId}</span></div>
          <div class="grid-row"><span class="label">Roll Number:</span><span class="val">${s.rollNo || "—"}</span></div>
          <div class="grid-row"><span class="label">Class &amp; Section:</span><span class="val">Class ${s.className || ""}${s.section ? " - " + s.section : ""}</span></div>
        </div>
        <div>
          <div class="grid-row"><span class="label">Mother's Name:</span><span class="val">${s.motherName || "—"}</span></div>
          <div class="grid-row"><span class="label">Father's Name:</span><span class="val">${s.fatherName || "—"}</span></div>
          <div class="grid-row"><span class="label">Date of Birth:</span><span class="val">${s.dateOfBirth || "—"}</span></div>
          <div class="grid-row"><span class="label">Attendance:</span><span class="val">${s.attendancePercentage != null ? s.attendancePercentage + "%" : "—"}</span></div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th style="width: 40px;">S.No</th>
            <th style="text-align: left;">Subject</th>
            <th style="width: 90px;">Max Marks</th>
            <th style="width: 110px;">Obtained Marks</th>
            <th style="width: 80px;">Grade</th>
            <th style="width: 90px;">Result</th>
          </tr>
        </thead>
        <tbody>
          ${subjectsRows}
        </tbody>
      </table>

      <div class="grand-total-box">
        <div>
          <div style="font-size: 11px; text-transform: uppercase; color: #94a3b8; font-weight: 600;">Total Marks</div>
          <div style="font-size: 18px; font-weight: 800; font-family: monospace; color: #fde047;">
            ${s.totalObtainedMarks} / ${s.totalMaximumMarks}
          </div>
        </div>
        <div style="text-align: center;">
          <div style="font-size: 11px; text-transform: uppercase; color: #94a3b8; font-weight: 600;">Aggregate Percentage</div>
          <div style="font-size: 18px; font-weight: 800; color: #ffffff;">${s.overallPercentage}%</div>
        </div>
        <div style="text-align: center;">
          <div style="font-size: 11px; text-transform: uppercase; color: #94a3b8; font-weight: 600;">Overall Grade</div>
          <div style="font-size: 18px; font-weight: 800; color: #38bdf8;">${s.grade}</div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 11px; text-transform: uppercase; color: #94a3b8; font-weight: 600;">Final Result</div>
          <div style="font-size: 16px; font-weight: 800; color: #4ade80;">${(s.result || "PASS").toUpperCase()}</div>
        </div>
      </div>

      <div class="signatures">
        <div>
          <div class="sig-line">Class Teacher</div>
          <div style="font-size: 10px; color: #94a3b8; margin-top: 2px;">Verified by Incharge</div>
        </div>
        <div>
          <div class="sig-line">Exam Controller</div>
          <div style="font-size: 10px; color: #94a3b8; margin-top: 2px;">Checked Records</div>
        </div>
        <div>
          <div class="sig-line">Principal</div>
          <div style="font-size: 10px; color: #94a3b8; margin-top: 2px;">Official School Seal</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      window.print();
    }
  }, 250);
}

export function StudentMarksheetModal({
  data,
  loading = false,
  open,
  onOpenChange,
}: StudentMarksheetModalProps) {
  const [schoolDetails, setSchoolDetails] = React.useState<AdminProfileResponseData | null>(null);
  const { logoUrl: adminLogoUrl } = useAdminLogo(schoolDetails?.schoolId);
  const [studentPhotoUrl, setStudentPhotoUrl] = React.useState<string | null>(null);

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

  React.useEffect(() => {
    let cancelled = false;
    let url: string | null = null;

    const studentId = data?.studentId;
    const schoolId = schoolDetails?.schoolId || getAnySessionSchoolId() || getAdminSchoolId() || "";

    if (!studentId || !schoolId) {
      setStudentPhotoUrl(null);
      return;
    }

    (async () => {
      try {
        let blob: Blob | null = null;
        if (getAdminToken()) {
          blob = await profileImageService.getAdminStudentImageBlob(studentId, schoolId);
        } else {
          blob = await profileImageService.getStudentImageBlob(schoolId, studentId);
        }
        if (cancelled) return;
        if (blob) {
          url = URL.createObjectURL(blob);
          setStudentPhotoUrl(url);
        } else {
          setStudentPhotoUrl(null);
        }
      } catch {
        if (!cancelled) setStudentPhotoUrl(null);
      }
    })();

    return () => {
      cancelled = true;
      if (url) {
        URL.revokeObjectURL(url);
      }
      setStudentPhotoUrl(null);
    };
  }, [data?.studentId, schoolDetails?.schoolId]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto p-0 sm:p-2">
        {/* Modal Header */}
        <DialogHeader className="no-print border-b border-navy-100 px-5 pt-4 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-royal-700">
              <Award className="h-5 w-5" />
              <DialogTitle className="text-lg font-bold text-navy-900">
                Official Student Marksheet
              </DialogTitle>
            </div>

            {data && (
              <Badge
                variant={data.result?.toUpperCase() === "PASS" ? "success" : "error"}
                className="text-xs uppercase font-bold"
              >
                {data.result || "PASS"}
              </Badge>
            )}
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Institutional marksheet issued by {schoolDetails?.schoolName || "Institutional"} Examination Department.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-16 text-center">
            <RotateCw className="mx-auto h-8 w-8 animate-spin text-royal-600 mb-2" />
            <p className="text-xs text-slate-500">Generating student marksheet from server…</p>
          </div>
        ) : data ? (
          <div className="p-4 sm:p-6 space-y-4">
            {/* Marksheet Container */}
            <div className="relative overflow-hidden rounded-xl border border-navy-200 bg-white p-5 sm:p-6 shadow-sm space-y-4 text-xs">
              {/* Watermark */}
              {adminLogoUrl && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.06] select-none z-0">
                  <img
                    src={adminLogoUrl}
                    alt="Watermark"
                    className="max-h-72 max-w-72 object-contain"
                  />
                </div>
              )}

              <div className="relative z-10 space-y-4">
                {/* Header */}
                <div className="border-b-2 border-navy-900 pb-3 sm:relative sm:min-h-[4.8cm]">
                  {(adminLogoUrl || studentPhotoUrl) && (
                    <div className="mb-3 flex items-center justify-center gap-4 sm:mb-0">
                      {/* Top-Left: School Logo */}
                      {adminLogoUrl && (
                        <div className="sm:absolute sm:left-0 sm:top-0">
                          <img
                            src={adminLogoUrl}
                            alt="School Logo"
                            className="h-20 w-20 sm:h-[3.5cm] sm:w-[3.5cm] object-contain rounded"
                          />
                        </div>
                      )}

                      {/* Top-Right: Student Photo */}
                      {studentPhotoUrl && (
                        <div className="sm:absolute sm:right-0 sm:top-0">
                          <img
                            src={studentPhotoUrl}
                            alt={data.studentName}
                            className="h-24 w-20 sm:h-[4.5cm] sm:w-[3.5cm] object-cover rounded border border-navy-300 shadow-2xs"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <div
                    className={`text-center space-y-1 ${
                      adminLogoUrl && studentPhotoUrl
                        ? "sm:px-[3.8cm]"
                        : adminLogoUrl
                        ? "sm:pl-[3.8cm]"
                        : studentPhotoUrl
                        ? "sm:pr-[3.8cm]"
                        : ""
                    }`}
                  >
                    <div className="flex items-center justify-center gap-2 text-royal-800 mb-1">
                      {!adminLogoUrl && (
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
                          {" "}&bull; School Code: <span className="font-mono font-semibold text-navy-900">{schoolDetails.schoolCode}</span>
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
                    <div className="pt-1.5">
                      <span className="inline-block rounded bg-navy-900 px-3 py-1 font-display text-xs font-bold uppercase tracking-wider text-white">
                        {data.examName || "Annual Examination"} &bull; Class {data.className || ""}{data.section ? " - " + data.section : ""}
                      </span>
                    </div>
                  </div>
                </div>

              {/* Student Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-navy-100 bg-navy-50/60 p-3.5 text-xs">
                <div className="space-y-1.5">
                  <div className="flex justify-between sm:justify-start">
                    <span className="w-28 text-slate-500 font-medium">Student Name:</span>
                    <span className="font-bold text-navy-900">{data.studentName}</span>
                  </div>
                  <div className="flex justify-between sm:justify-start">
                    <span className="w-28 text-slate-500 font-medium">Student ID:</span>
                    <span className="font-mono font-bold text-royal-700">{data.studentId}</span>
                  </div>
                  <div className="flex justify-between sm:justify-start">
                    <span className="w-28 text-slate-500 font-medium">Roll Number:</span>
                    <span className="font-mono font-bold text-navy-900">{data.rollNo || "—"}</span>
                  </div>
                  <div className="flex justify-between sm:justify-start">
                    <span className="w-28 text-slate-500 font-medium">Class &amp; Section:</span>
                    <span className="font-medium text-navy-900">Class {data.className || ""}{data.section ? ` - ${data.section}` : ""}</span>
                  </div>
                </div>

                <div className="space-y-1.5 border-t sm:border-t-0 pt-2 sm:pt-0 border-navy-200">
                  <div className="flex justify-between sm:justify-start">
                    <span className="w-28 text-slate-500 font-medium">Father's Name:</span>
                    <span className="text-navy-900 font-medium">{data.fatherName || "—"}</span>
                  </div>
                  <div className="flex justify-between sm:justify-start">
                    <span className="w-28 text-slate-500 font-medium">Mother's Name:</span>
                    <span className="text-navy-900 font-medium">{data.motherName || "—"}</span>
                  </div>
                  <div className="flex justify-between sm:justify-start">
                    <span className="w-28 text-slate-500 font-medium">Date of Birth:</span>
                    <span className="text-navy-900 font-medium">{data.dateOfBirth || "—"}</span>
                  </div>
                  <div className="flex justify-between sm:justify-start">
                    <span className="w-28 text-slate-500 font-medium">Attendance:</span>
                    <span className="font-semibold text-navy-900">
                      {data.attendancePercentage != null ? `${data.attendancePercentage}%` : "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Subject Marks Table */}
              <div className="overflow-x-auto rounded-lg border border-navy-200">
                <table className="w-full min-w-[520px] text-xs">
                  <thead className="bg-navy-100/80 font-bold text-navy-900 border-b border-navy-200">
                    <tr>
                      <th className="p-2 text-center w-12">S.No</th>
                      <th className="p-2 text-left">Subject</th>
                      <th className="p-2 text-center">Max Marks</th>
                      <th className="p-2 text-center">Obtained Marks</th>
                      <th className="p-2 text-center">Grade</th>
                      <th className="p-2 text-center">Result</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-100">
                    {(data.subjects || []).map((sub, i) => (
                      <tr key={i} className="hover:bg-navy-50/50">
                        <td className="p-2 text-center font-mono text-slate-500">{(i + 1).toString().padStart(2, "0")}</td>
                        <td className="p-2 font-semibold text-navy-900">{sub.subjectName}</td>
                        <td className="p-2 text-center font-mono text-slate-600">{sub.maximumMarks}</td>
                        <td className="p-2 text-center font-mono font-bold text-royal-700">{sub.obtainedMarks}</td>
                        <td className="p-2 text-center">
                          <Badge variant={gradeVariant(sub.grade)} className="text-[10px] font-bold">
                            {sub.grade || "—"}
                          </Badge>
                        </td>
                        <td className="p-2 text-center">
                          <Badge
                            variant={sub.result?.toUpperCase() === "PASS" ? "success" : "error"}
                            className="text-[10px] font-bold"
                          >
                            {sub.result || "—"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Grand Total Summary Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between rounded-lg bg-navy-900 p-3.5 text-white gap-3">
                <div>
                  <span className="text-[10px] text-navy-300 uppercase block font-semibold">Total Obtained</span>
                  <span className="font-mono text-base font-bold text-gold-400">
                    {data.totalObtainedMarks} / {data.totalMaximumMarks}
                  </span>
                </div>
                <div className="text-center">
                  <span className="text-[10px] text-navy-300 uppercase block font-semibold">Aggregate Percentage</span>
                  <span className="font-mono text-base font-bold text-white">{data.overallPercentage}%</span>
                </div>
                <div className="text-center">
                  <span className="text-[10px] text-navy-300 uppercase block font-semibold">Overall Grade</span>
                  <span className="font-mono text-base font-bold text-sky-400">{data.grade}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-navy-300 uppercase block font-semibold">Final Status</span>
                  <span className="text-sm font-bold text-emerald-400 uppercase">{data.result}</span>
                </div>
              </div>

              {/* Signatures */}
              <div className="pt-4 flex items-end justify-between border-t border-dashed border-navy-200 text-[11px] text-slate-500">
                <div className="text-center">
                  <div className="w-28 border-t-2 border-navy-800 pt-1 font-bold text-navy-900">
                    Class Teacher
                  </div>
                </div>
                <div className="text-center">
                  <div className="w-28 border-t-2 border-navy-800 pt-1 font-bold text-navy-900">
                    Exam In-Charge
                  </div>
                </div>
                <div className="text-center">
                  <div className="w-28 border-t-2 border-navy-800 pt-1 font-bold text-navy-900">
                    Principal
                  </div>
                </div>
              </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="no-print flex items-center justify-between border-t border-navy-100 pt-3">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => printMarksheetDocument(data, schoolDetails, adminLogoUrl, studentPhotoUrl)}
                className="gap-2 shadow-sm font-semibold text-xs"
              >
                <Printer className="h-4 w-4" />
                <span>Print Marksheet</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-slate-500">
            No marksheet details available.
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

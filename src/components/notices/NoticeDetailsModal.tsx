import * as React from "react";
import {
  Calendar,
  Users2,
  Megaphone,
  Printer,
  Copy,
  CheckCircle2,
  Trash2,
  Building2,
  AlertTriangle,
  Sparkles,
  Award,
} from "lucide-react";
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
import { ConfirmDialog } from "@/components/shared/Shared";
import { formatDate } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import type { Notice } from "@/types";

const CATEGORY_VARIANT = {
  General: "default",
  Exam: "sky",
  Event: "gold",
  Holiday: "success",
  Urgent: "error",
} as const;

interface NoticeDetailsModalProps {
  notice: Notice | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete?: (id: string) => Promise<void> | void;
  isAdmin?: boolean;
}

export function NoticeDetailsModal({
  notice,
  open,
  onOpenChange,
  onDelete,
  isAdmin = false,
}: NoticeDetailsModalProps) {
  const { toast } = useToast();
  const [copied, setCopied] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  if (!notice) return null;

  function handleCopy() {
    if (!notice) return;
    const text = `${notice.title}\nDate: ${formatDate(notice.date)}\nCategory: ${notice.category}\nAudience: ${
      notice.targetAudience === "Specific Class" ? `Class ${notice.targetClass}` : notice.targetAudience
    }\n\n${notice.description}\n\n- School Administration`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    toast({
      title: "Notice Copied",
      description: "Notice details copied to clipboard.",
      variant: "success",
    });
    setTimeout(() => setCopied(false), 2000);
  }

  function handlePrint() {
    window.print();
  }

  async function handleConfirmDelete() {
    if (!notice || !onDelete) return;
    setDeleting(true);
    try {
      await onDelete(notice.id);
      setConfirmOpen(false);
      onOpenChange(false);
    } catch {
      // errors handled by caller
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto p-0 sm:p-2">
        {/* Style rule for clean print of this notice card */}
        <style>{`
          @media print {
            body * {
              visibility: hidden !important;
            }
            #printable-notice-card, #printable-notice-card * {
              visibility: visible !important;
            }
            #printable-notice-card {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              padding: 24px !important;
              border: 1px solid #cbd5e1 !important;
              background-color: #ffffff !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            .no-print, [role="dialog"] > button {
              display: none !important;
            }
          }
        `}</style>

        {/* Modal Header */}
        <DialogHeader className="no-print border-b border-navy-100 px-5 pt-4 pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-royal-700">
              <Megaphone className="h-5 w-5" />
              <DialogTitle className="text-lg font-bold text-navy-900">
                Notice Announcement
              </DialogTitle>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="default" className="font-mono text-[10px]">
                {notice.id}
              </Badge>
              <Badge variant="success" className="text-[10px]">
                {notice.status}
              </Badge>
            </div>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Official circular published for school personnel, students, and parents.
          </DialogDescription>
        </DialogHeader>

        {/* Notice Card Body */}
        <div className="p-4 sm:p-6 space-y-4">
          <div
            id="printable-notice-card"
            className="rounded-xl border border-navy-100 bg-white p-5 sm:p-6 shadow-sm space-y-4 text-navy-950 font-sans"
          >
            {/* School Letterhead Mini Header for Print */}
            <div className="border-b border-navy-100 pb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-royal-800">
                <Building2 className="h-5 w-5" />
                <div>
                  <h3 className="font-display text-sm font-bold text-navy-900 tracking-tight uppercase">
                    School Administration
                  </h3>
                  <p className="text-[10px] text-slate-500">
                    CBSE Affiliation: CBSE/AFF/198234 &bull; New Delhi
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs text-slate-400 font-medium">
                Circular: {notice.id}
              </span>
            </div>

            {/* Badges & Meta Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <Badge variant={CATEGORY_VARIANT[notice.category]} className="text-xs font-semibold">
                  {notice.category}
                </Badge>
                <span className="flex items-center gap-1 font-medium text-slate-600 bg-navy-50/80 px-2 py-0.5 rounded border border-navy-100">
                  <Users2 className="h-3.5 w-3.5 text-royal-600" />
                  {notice.targetAudience === "Specific Class"
                    ? `Class ${notice.targetClass}`
                    : notice.targetAudience}
                </span>
              </div>

              <div className="flex items-center gap-1 font-medium text-slate-600 bg-slate-50 px-2.5 py-0.5 rounded border border-slate-200">
                <Calendar className="h-3.5 w-3.5 text-slate-500" />
                <span>{formatDate(notice.date, { day: "numeric", month: "short", year: "numeric" })}</span>
              </div>
            </div>

            {/* Main Notice Title */}
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-navy-900 leading-snug">
                {notice.title}
              </h2>
            </div>

            {/* Category Highlights */}
            {notice.category === "Urgent" && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50/70 p-3 text-xs text-red-800">
                <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold block">High Priority Notice</strong>
                  <span>Please note the deadlines and mandatory instructions specified below.</span>
                </div>
              </div>
            )}

            {notice.category === "Holiday" && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold block">School Holiday Advisory</strong>
                  <span>Regular classes will be suspended. School resumes as scheduled.</span>
                </div>
              </div>
            )}

            {notice.category === "Event" && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800">
                <Sparkles className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold block">Campus Event &amp; Celebration</strong>
                  <span>Students are encouraged to actively participate in school activities.</span>
                </div>
              </div>
            )}

            {notice.category === "Exam" && (
              <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs text-sky-800">
                <Award className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold block">Examination Notice</strong>
                  <span>Review the datesheet carefully and adhere to reporting timings.</span>
                </div>
              </div>
            )}

            {/* Full Notice Description */}
            <div className="rounded-lg border border-navy-100 bg-navy-50/30 p-4">
              <p className="text-sm leading-relaxed text-navy-950 whitespace-pre-line">
                {notice.description}
              </p>
            </div>

            {/* Issuer & Authority Footer */}
            <div className="border-t border-dashed border-navy-200 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
              <div>
                <p className="font-semibold text-navy-800">Issued by: School Administration</p>
                <p className="text-[11px] text-slate-400">Principal's Secretariat &bull; Academic Year 2025-26</p>
              </div>

              <div className="text-left sm:text-right">
                <span className="inline-block rounded bg-emerald-50 border border-emerald-200 text-emerald-700 px-2.5 py-0.5 font-bold text-[11px]">
                  Official Circulation
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Action Buttons (Hidden on Print) */}
        <DialogFooter className="no-print border-t border-navy-100 px-5 py-3 gap-2 sm:justify-between">
          <div className="flex items-center gap-2">
            {isAdmin && onDelete && (
              <Button
                variant="outline"
                size="sm"
                className="text-error-600 border-error-200 hover:bg-error-50 gap-1.5"
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs text-slate-700"
              onClick={handleCopy}
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copied ? "Copied" : "Copy"}</span>
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handlePrint}
              className="gap-1.5 shadow-sm"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Notice</span>
            </Button>
          </div>
        </DialogFooter>

        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Delete Notice"
          description={`Are you sure you want to delete notice "${notice.title}"?`}
          confirmLabel={deleting ? "Deleting..." : "Delete Notice"}
          destructive
          onConfirm={handleConfirmDelete}
        />
      </DialogContent>
    </Dialog>
  );
}

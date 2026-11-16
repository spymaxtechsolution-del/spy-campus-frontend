import * as React from "react";
import {
  Calendar,
  Paperclip,
  Download,
  BookOpen,
  User,
  GraduationCap,
  Clock,
  CheckCircle2,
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
import { StatusBadge } from "@/components/shared/DataControls";
import { formatDate } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import type { HomeworkItem } from "@/types";

const PRIORITY_VARIANT = { High: "error", Medium: "warning", Low: "sky" } as const;

interface HomeworkDetailsModalProps {
  homework: HomeworkItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToggleStatus?: (id: string) => void;
  isTeacher?: boolean;
}

export function HomeworkDetailsModal({
  homework,
  open,
  onOpenChange,
  onToggleStatus,
  isTeacher: _isTeacher = false,
}: HomeworkDetailsModalProps) {
  const { toast } = useToast();

  if (!homework) return null;

  const handleDownload = () => {
    toast({
      title: "Downloading attachment",
      description: homework.attachmentName || "assignment-resource.pdf",
      variant: "success",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader className="border-b border-navy-100 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
            <div className="flex items-center gap-2">
              <Badge variant={PRIORITY_VARIANT[homework.priority]}>
                {homework.priority} Priority
              </Badge>
              <StatusBadge status={homework.status} />
            </div>
            <span className="rounded-md bg-navy-50 px-2 py-0.5 text-xs font-semibold text-navy-700">
              {homework.subject}
            </span>
          </div>

          <DialogTitle className="mt-2 text-xl font-bold text-navy-900">
            {homework.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Assigned on {formatDate(homework.assignedDate)} &bull; Due by {formatDate(homework.dueDate)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2 text-sm">
          {/* Metadata Card */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-navy-100 bg-navy-50/50 p-3.5 text-xs sm:grid-cols-4">
            <div>
              <span className="text-slate-500 block">Class & Section</span>
              <p className="mt-0.5 font-bold text-navy-900 flex items-center gap-1">
                <GraduationCap className="h-3.5 w-3.5 text-royal-600" />
                Class {homework.className}-{homework.section}
              </p>
            </div>
            <div>
              <span className="text-slate-500 block">Teacher</span>
              <p className="mt-0.5 font-bold text-navy-900 flex items-center gap-1 truncate">
                <User className="h-3.5 w-3.5 text-navy-500 shrink-0" />
                <span className="truncate">{homework.teacherName}</span>
              </p>
            </div>
            <div>
              <span className="text-slate-500 block">Assigned Date</span>
              <p className="mt-0.5 font-semibold text-navy-800 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-slate-500" />
                {formatDate(homework.assignedDate)}
              </p>
            </div>
            <div>
              <span className="text-slate-500 block">Submission Due</span>
              <p className="mt-0.5 font-bold text-error-600 flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-error-500" />
                {formatDate(homework.dueDate)}
              </p>
            </div>
          </div>

          {/* Description Section */}
          <div className="space-y-1.5">
            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              <BookOpen className="h-3.5 w-3.5 text-royal-600" />
              Work Instructions & Details
            </h4>
            <div className="rounded-xl border border-navy-100 bg-white p-4 shadow-sm">
              <p className="whitespace-pre-wrap leading-relaxed text-slate-700 text-sm">
                {homework.description}
              </p>
            </div>
          </div>

          {/* Attachment Preview (if any) */}
          {homework.attachmentName && (
            <div className="space-y-1.5">
              <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                <Paperclip className="h-3.5 w-3.5 text-navy-500" />
                Attached Resources
              </h4>
              <div className="flex items-center justify-between rounded-lg border border-navy-200 bg-navy-50/60 p-3">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-100 text-navy-700 shrink-0">
                    <Paperclip className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-navy-900">
                      {homework.attachmentName}
                    </p>
                    <p className="text-[11px] text-slate-400">PDF Document &bull; Resource File</p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownload}
                  className="gap-1.5 shrink-0 bg-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </Button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="border-t border-navy-100 pt-3 sm:justify-between">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>

          {onToggleStatus && (
            <Button
              variant={homework.status === "Pending" ? "primary" : "outline"}
              onClick={() => {
                onToggleStatus(homework.id);
                onOpenChange(false);
              }}
              className="gap-1.5"
            >
              <CheckCircle2 className="h-4 w-4" />
              Mark as {homework.status === "Pending" ? "Completed" : "Pending"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import {
  teacherMarksService,
  type ApiTeacherMarkEntry,
  type ApiTeacherStudentWithMarks,
  type UpdateTeacherStudentMarksResponseData,
} from "@/services/marks";
import { AlertCircle, RotateCw, Save } from "lucide-react";

export interface EditMarksTarget {
  student: ApiTeacherStudentWithMarks;
  mark: ApiTeacherMarkEntry;
}

export interface EditMarksDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: EditMarksTarget | null;
  onSaved: (updated: UpdateTeacherStudentMarksResponseData) => void;
}

export function EditMarksDialog({
  open,
  onOpenChange,
  target,
  onSaved,
}: EditMarksDialogProps) {
  const { toast } = useToast();

  const [maximumMarks, setMaximumMarks] = React.useState<string>("");
  const [obtainedMarks, setObtainedMarks] = React.useState<string>("");
  const [errors, setErrors] = React.useState<{
    maximumMarks?: string;
    obtainedMarks?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);

  // Pre-populate editable fields when modal opens or target changes
  React.useEffect(() => {
    if (target && open) {
      setMaximumMarks(
        target.mark.maximumMarks !== undefined && target.mark.maximumMarks !== null
          ? String(target.mark.maximumMarks)
          : ""
      );
      setObtainedMarks(
        target.mark.obtainedMarks !== undefined && target.mark.obtainedMarks !== null
          ? String(target.mark.obtainedMarks)
          : ""
      );
      setErrors({});
    }
  }, [target, open]);

  const validate = (): boolean => {
    const nextErrors: { maximumMarks?: string; obtainedMarks?: string } = {};

    const trimmedMax = maximumMarks.trim();
    const trimmedObtained = obtainedMarks.trim();

    const parsedMax = Number(trimmedMax);
    if (!trimmedMax || !Number.isFinite(parsedMax) || isNaN(parsedMax)) {
      nextErrors.maximumMarks = "Maximum Marks is required and must be a valid number.";
    } else if (parsedMax <= 0) {
      nextErrors.maximumMarks = "Maximum Marks must be greater than zero.";
    }

    const parsedObtained = Number(trimmedObtained);
    if (!trimmedObtained || !Number.isFinite(parsedObtained) || isNaN(parsedObtained)) {
      nextErrors.obtainedMarks = "Obtained Marks is required and must be a valid number.";
    } else if (parsedObtained < 0) {
      nextErrors.obtainedMarks = "Obtained Marks cannot be negative.";
    } else if (Number.isFinite(parsedMax) && parsedMax > 0 && parsedObtained > parsedMax) {
      nextErrors.obtainedMarks = `Obtained Marks (${parsedObtained}) cannot exceed Maximum Marks (${parsedMax}).`;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!target?.mark || target.mark.id === undefined || target.mark.id === null) {
      toast({
        title: "Invalid Marks Record",
        description: "Cannot update marks without a valid existing marks record ID.",
        variant: "error",
      });
      return;
    }

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      const payload = {
        obtainedMarks: Number(obtainedMarks.trim()),
        maximumMarks: Number(maximumMarks.trim()),
      };

      const res = await teacherMarksService.updateMarks(target.mark.id, payload);

      toast({
        title: "Marks Updated",
        description: res.message || "Student marks updated successfully.",
        variant: "success",
      });

      onSaved(res.data);
      onOpenChange(false);
    } catch (err: any) {
      const status = err?.response?.status;
      let errorMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to update student marks.";

      if (!err?.response) {
        errorMsg = "Network error: Unable to reach the server. Please check your connection.";
      } else if (status === 400) {
        errorMsg =
          err?.response?.data?.message ||
          "Validation error: Please check the entered marks values.";
      } else if (status === 401) {
        errorMsg = "Unauthorized: Your teacher session has expired. Please log in again.";
      } else if (status === 403) {
        errorMsg = "Access denied: You are not authorized to update this student's marks.";
      } else if (status === 404) {
        errorMsg = "Marks record not found or has been removed.";
      } else if (status >= 500) {
        errorMsg = "Internal server error occurred while updating student marks.";
      }

      toast({
        title: "Update Failed",
        description: errorMsg,
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!target) return null;

  const { student, mark } = target;
  const rollDisplay = student.rollNo || student.rollNumber || "—";

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <DialogTitle className="text-base font-bold text-navy-900">
              Edit Student Marks
            </DialogTitle>
            <Badge variant="default" className="font-mono text-[10px]">
              Record #{mark.id}
            </Badge>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Update Maximum Marks and Obtained Marks. Grade, percentage, and result are computed by the backend.
          </DialogDescription>
        </DialogHeader>

        {/* Read-only Student & Exam Summary */}
        <div className="rounded-lg border border-navy-100 bg-navy-50/40 p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between border-b border-navy-100/60 pb-1.5">
            <span className="text-slate-500 font-medium">Student Name</span>
            <span className="font-bold text-navy-900">{student.studentName}</span>
          </div>

          <div className="flex items-center justify-between border-b border-navy-100/60 pb-1.5">
            <span className="text-slate-500 font-medium">Student ID</span>
            <span className="font-mono font-semibold text-royal-700">{student.studentId}</span>
          </div>

          <div className="flex items-center justify-between border-b border-navy-100/60 pb-1.5">
            <span className="text-slate-500 font-medium">Roll Number</span>
            <span className="font-mono font-semibold text-navy-900">{rollDisplay}</span>
          </div>

          <div className="flex items-center justify-between border-b border-navy-100/60 pb-1.5">
            <span className="text-slate-500 font-medium">Class</span>
            <span className="font-semibold text-navy-900">Class {student.className}</span>
          </div>

          <div className="flex items-center justify-between border-b border-navy-100/60 pb-1.5">
            <span className="text-slate-500 font-medium">Subject</span>
            <span className="font-semibold text-navy-900">{mark.subject}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Examination</span>
            <span className="font-semibold text-navy-900 text-right">{mark.examName}</span>
          </div>
        </div>

        {/* Editable Fields Form */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Label htmlFor="edit-max-marks" className="text-xs font-semibold text-navy-900">
              Maximum Marks <span className="text-error-500">*</span>
            </Label>
            <Input
              id="edit-max-marks"
              type="number"
              min="0.01"
              step="any"
              placeholder="e.g. 100"
              value={maximumMarks}
              onChange={(e) => {
                setMaximumMarks(e.target.value);
                if (errors.maximumMarks || errors.obtainedMarks) {
                  setErrors({});
                }
              }}
              disabled={isSubmitting}
              className={`font-mono font-bold text-navy-900 ${
                errors.maximumMarks ? "border-error-500" : ""
              }`}
            />
            {errors.maximumMarks && (
              <p className="text-xs font-medium text-error-500 flex items-center gap-1">
                <AlertCircle className="h-3 w-3 shrink-0" /> {errors.maximumMarks}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="edit-obtained-marks" className="text-xs font-semibold text-navy-900">
              Obtained Marks <span className="text-error-500">*</span>
            </Label>
            <Input
              id="edit-obtained-marks"
              type="number"
              min="0"
              step="any"
              placeholder="e.g. 50"
              value={obtainedMarks}
              onChange={(e) => {
                setObtainedMarks(e.target.value);
                if (errors.obtainedMarks) {
                  setErrors((prev) => ({ ...prev, obtainedMarks: undefined }));
                }
              }}
              disabled={isSubmitting}
              className={`font-mono font-bold text-royal-700 ${
                errors.obtainedMarks ? "border-error-500" : ""
              }`}
            />
            {errors.obtainedMarks && (
              <p className="text-xs font-medium text-error-500 flex items-center gap-1">
                <AlertCircle className="h-3 w-3 shrink-0" /> {errors.obtainedMarks}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              className="gap-2 font-semibold"
            >
              {isSubmitting ? (
                <>
                  <RotateCw className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Save Changes</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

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
import { feesService, type FeeStructureData } from "@/services/fees";
import { formatCurrency, formatDate } from "@/lib/utils";
import { RotateCw, Save, AlertCircle } from "lucide-react";

export interface EditFeeStructureDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  structure: FeeStructureData | null;
  onSaved: (updated: FeeStructureData) => void;
}

export function EditFeeStructureDialog({
  open,
  onOpenChange,
  structure,
  onSaved,
}: EditFeeStructureDialogProps) {
  const { toast } = useToast();

  const [amount, setAmount] = React.useState<string>("");
  const [dueDate, setDueDate] = React.useState<string>("");
  const [errors, setErrors] = React.useState<{ amount?: string; dueDate?: string }>({});
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);

  // Pre-populate when structure changes or dialog opens
  React.useEffect(() => {
    if (structure && open) {
      setAmount(String(structure.amount ?? ""));
      // Format dueDate to YYYY-MM-DD if ISO or timestamp
      const rawDate = structure.dueDate || "";
      const formattedDate = rawDate.includes("T") ? rawDate.split("T")[0] : rawDate;
      setDueDate(formattedDate);
      setErrors({});
    }
  }, [structure, open]);

  const validate = (): boolean => {
    const errs: { amount?: string; dueDate?: string } = {};

    const numAmount = parseFloat(amount);
    if (!amount || isNaN(numAmount) || numAmount <= 0) {
      errs.amount = "Amount must be a valid positive number greater than 0.";
    }

    if (!dueDate || !dueDate.trim()) {
      errs.dueDate = "Due Date is required.";
    } else {
      const parsedDate = new Date(dueDate);
      if (isNaN(parsedDate.getTime())) {
        errs.dueDate = "Please provide a valid date.";
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!structure?.feeId) return;
    if (!validate()) return;

    setIsSubmitting(true);

    try {
      const payload = {
        amount: parseFloat(amount),
        dueDate: dueDate.trim(),
      };

      const res = await feesService.updateFeeStructure(structure.feeId, payload);

      toast({
        title: "Fee Structure Updated",
        description: res.message || "Fee structure updated successfully.",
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
        "Failed to update fee structure.";

      if (status === 400) {
        errorMsg = err?.response?.data?.message || "Validation Error: Please check the amount and due date.";
      } else if (status === 401) {
        errorMsg = "Your session has expired. Please log in again.";
      } else if (status === 403) {
        errorMsg = "Access denied: You do not have permission to update fee structures.";
      } else if (status === 404) {
        errorMsg = "Fee structure not found or has been removed.";
      } else if (status >= 500) {
        errorMsg = "Internal server error occurred while updating the fee structure.";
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

  if (!structure) return null;

  const isStatusActive = (structure.status || "").toUpperCase() === "ACTIVE";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <DialogTitle className="text-base font-bold text-navy-900">
              Edit Fee Structure
            </DialogTitle>
            <Badge
              variant={isStatusActive ? "success" : "default"}
              className="font-mono text-[10px] uppercase font-bold"
            >
              {structure.status || "ACTIVE"}
            </Badge>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Update fee amount and scheduled payment due date. Other institutional attributes are read-only.
          </DialogDescription>
        </DialogHeader>

        {/* Read-Only Information Summary */}
        <div className="rounded-lg border border-navy-100 bg-navy-50/40 p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between border-b border-navy-100/60 pb-1.5">
            <span className="text-slate-500 font-medium">Fee ID</span>
            <span className="font-mono font-bold text-royal-700">{structure.feeId}</span>
          </div>

          <div className="flex items-center justify-between border-b border-navy-100/60 pb-1.5">
            <span className="text-slate-500 font-medium">Class</span>
            <span className="font-semibold text-navy-900">
              Class {structure.className}
              {structure.targetClass && structure.targetClass !== structure.className && (
                <span className="text-slate-400 font-normal ml-1">({structure.targetClass})</span>
              )}
            </span>
          </div>

          <div className="flex items-center justify-between border-b border-navy-100/60 pb-1.5">
            <span className="text-slate-500 font-medium">Fee Name</span>
            <span className="font-semibold text-navy-900">{structure.feeName}</span>
          </div>

          <div className="flex items-center justify-between border-b border-navy-100/60 pb-1.5">
            <span className="text-slate-500 font-medium">Fee Type</span>
            <span className="inline-flex items-center rounded-md bg-navy-100/80 px-2 py-0.5 text-[11px] font-semibold text-navy-800">
              {structure.feeType}
            </span>
          </div>

          {structure.description && (
            <div className="pt-1 text-[11px] text-slate-600">
              <span className="text-slate-400 font-medium block">Description:</span>
              <p className="italic">{structure.description}</p>
            </div>
          )}
        </div>

        {/* Form with Editable Fields */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Editable Amount */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-fee-amount" className="text-xs font-semibold text-navy-900">
              Amount (₹) <span className="text-error-500">*</span>
            </Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-semibold text-sm">
                ₹
              </span>
              <Input
                id="edit-fee-amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="e.g. 2000.00"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
                }}
                disabled={isSubmitting}
                className={`pl-7 font-mono font-bold text-navy-900 ${
                  errors.amount ? "border-error-500" : ""
                }`}
              />
            </div>
            {errors.amount && (
              <p className="text-xs font-medium text-error-500 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" /> {errors.amount}
              </p>
            )}
          </div>

          {/* Editable Due Date */}
          <div className="space-y-1.5">
            <Label htmlFor="edit-fee-due-date" className="text-xs font-semibold text-navy-900">
              Due Date <span className="text-error-500">*</span>
            </Label>
            <Input
              id="edit-fee-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: undefined }));
              }}
              disabled={isSubmitting}
              className={errors.dueDate ? "border-error-500" : ""}
            />
            {errors.dueDate && (
              <p className="text-xs font-medium text-error-500 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" /> {errors.dueDate}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-3">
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

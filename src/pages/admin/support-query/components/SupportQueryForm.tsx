import * as React from "react";
import { AlertCircle, RotateCw, Send } from "lucide-react";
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
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import {
  supportQueryService,
  parseSupportApiError,
  type SupportQueryItem,
  type SupportQueryPriority,
} from "@/services/supportQueryService";
import { SUPPORT_CATEGORIES, SUPPORT_PRIORITIES } from "../utils";

export interface SupportQueryFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (created: SupportQueryItem) => void;
}

interface FormErrors {
  subject?: string;
  category?: string;
  priority?: string;
  description?: string;
}

export function SupportQueryForm({
  open,
  onOpenChange,
  onCreated,
}: SupportQueryFormProps) {
  const { toast } = useToast();

  const [subject, setSubject] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [priority, setPriority] = React.useState<SupportQueryPriority | "">("MEDIUM");
  const [description, setDescription] = React.useState("");
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const resetForm = React.useCallback(() => {
    setSubject("");
    setCategory("");
    setPriority("MEDIUM");
    setDescription("");
    setErrors({});
    setSubmitError(null);
  }, []);

  React.useEffect(() => {
    if (!open) {
      setErrors({});
      setSubmitError(null);
    }
  }, [open]);

  const validate = (): boolean => {
    const next: FormErrors = {};
    if (!subject.trim()) {
      next.subject = "Subject is required.";
    }
    if (!category) {
      next.category = "Category is required.";
    }
    if (!priority) {
      next.priority = "Priority is required.";
    }
    if (!description.trim()) {
      next.description = "Description is required.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!validate() || !priority) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await supportQueryService.createSupportQuery({
        subject: subject.trim(),
        category,
        priority,
        description: description.trim(),
      });

      const generatedId = res.data?.queryId;
      toast({
        title: "Support Query Created",
        description: generatedId
          ? `${res.message} (Query ID: ${generatedId})`
          : res.message,
        variant: "success",
      });

      resetForm();
      onCreated(res.data);
      onOpenChange(false);
    } catch (err) {
      const parsed = parseSupportApiError(err, "Failed to create support query.");
      setSubmitError(parsed.message);
      toast({
        title: "Creation Failed",
        description: parsed.message,
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !submitting && onOpenChange(next)}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-navy-900">
            Create New Support Query
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Submit an institutional issue or inquiry directly to Super Admin support.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Subject */}
          <div className="space-y-1.5">
            <Label htmlFor="sq-subject" className="text-xs font-semibold text-navy-900">
              Subject <span className="text-error-500">*</span>
            </Label>
            <Input
              id="sq-subject"
              type="text"
              placeholder="e.g. Fee receipt header alignment"
              value={subject}
              invalid={Boolean(errors.subject)}
              disabled={submitting}
              onChange={(e) => {
                setSubject(e.target.value);
                if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
              }}
            />
            {errors.subject && (
              <p className="text-xs font-medium text-error-600">{errors.subject}</p>
            )}
          </div>

          {/* Category + Priority Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="sq-category" className="text-xs font-semibold text-navy-900">
                Category <span className="text-error-500">*</span>
              </Label>
              <Select
                value={category}
                onValueChange={(val) => {
                  setCategory(val);
                  if (errors.category) setErrors((prev) => ({ ...prev, category: undefined }));
                }}
                disabled={submitting}
              >
                <SelectTrigger
                  id="sq-category"
                  className={cn(errors.category && "border-error-500")}
                >
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {SUPPORT_CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label} ({cat.value})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-xs font-medium text-error-600">{errors.category}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sq-priority" className="text-xs font-semibold text-navy-900">
                Priority <span className="text-error-500">*</span>
              </Label>
              <Select
                value={priority}
                onValueChange={(val) => {
                  setPriority(val as SupportQueryPriority);
                  if (errors.priority) setErrors((prev) => ({ ...prev, priority: undefined }));
                }}
                disabled={submitting}
              >
                <SelectTrigger
                  id="sq-priority"
                  className={cn(errors.priority && "border-error-500")}
                >
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  {SUPPORT_PRIORITIES.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label} ({p.value})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.priority && (
                <p className="text-xs font-medium text-error-600">{errors.priority}</p>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="sq-description" className="text-xs font-semibold text-navy-900">
              Description <span className="text-error-500">*</span>
            </Label>
            <textarea
              id="sq-description"
              rows={4}
              placeholder="Provide detailed steps, affected module, receipt/student IDs, or expected behavior..."
              value={description}
              disabled={submitting}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
              }}
              className={cn(
                "flex min-h-[104px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder:text-slate-400 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-400 focus-visible:border-navy-400 disabled:cursor-not-allowed disabled:opacity-50",
                errors.description
                  ? "border-error-500 focus-visible:ring-error-500"
                  : "border-navy-200"
              )}
            />
            {errors.description && (
              <p className="text-xs font-medium text-error-600">{errors.description}</p>
            )}
          </div>

          {submitError && (
            <div className="flex items-start gap-2 rounded-lg bg-error-50 px-3 py-2.5 text-xs font-medium text-error-600">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={submitting}
              className="gap-2 font-semibold"
            >
              {submitting ? (
                <>
                  <RotateCw className="h-4 w-4 animate-spin" />
                  <span>Submitting…</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  <span>Submit Query</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

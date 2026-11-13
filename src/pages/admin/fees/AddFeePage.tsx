import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  PlusCircle,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  FileSpreadsheet,
  Award,
} from "lucide-react";
import { PageHeader, EmptyState } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDate } from "@/lib/utils";
import { feesService, type FeeStructureData } from "@/services/fees";
import { getAdminSchoolId } from "@/services/api/client";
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

const FEE_TYPES: { label: string; value: string }[] = [
  { label: "Quarterly Fee (QUARTERLY)", value: "QUARTERLY" },
  { label: "Monthly Fee (MONTHLY)", value: "MONTHLY" },
  { label: "Annual Fee (ANNUAL)", value: "ANNUAL" },
  { label: "Exam Fee (EXAM)", value: "EXAM" },
  { label: "Transport Fee (TRANSPORT)", value: "TRANSPORT" },
  { label: "Hostel Fee (HOSTEL)", value: "HOSTEL" },
  { label: "Other / Misc Fee (OTHER)", value: "OTHER" },
];

interface FormState {
  className: string;
  customClass: string;
  feeName: string;
  feeType: string;
  amount: string;
  dueDate: string;
  description: string;
}

const initialFormState: FormState = {
  className: "6-B",
  customClass: "",
  feeName: "Tuition Fee",
  feeType: "QUARTERLY",
  amount: "1500",
  dueDate: "2026-11-15",
  description: "Quarter 3 tuition fee payment for the academic year 2026-2027.",
};

export default function AddFeePage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const schoolId = getAdminSchoolId() || "SCH000001";
  const { classOptions: apiClassOptions } = useClasses({ schoolId });
  const classOptions = apiClassOptions.length > 0 ? apiClassOptions : COMMON_CLASSES;

  // Form State & Errors
  const [form, setForm] = React.useState<FormState>(initialFormState);
  const [isCustomClass, setIsCustomClass] = React.useState<boolean>(false);
  const [errors, setErrors] = React.useState<Partial<Record<keyof FormState, string>>>({});
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);

  // Result state
  const [createdResult, setCreatedResult] = React.useState<FeeStructureData | null>(null);
  const [recentStructures, setRecentStructures] = React.useState<FeeStructureData[]>([]);

  const activeClassName = isCustomClass ? form.customClass.trim() : form.className.trim();

  // Validation
  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormState, string>> = {};

    if (!activeClassName) {
      newErrors.className = "Class Name is required";
    }
    if (!form.feeName.trim()) {
      newErrors.feeName = "Fee Name is required";
    }
    if (!form.feeType) {
      newErrors.feeType = "Fee Type is required";
    }
    const numAmount = parseFloat(form.amount);
    if (!form.amount || isNaN(numAmount) || numAmount <= 0) {
      newErrors.amount = "Amount must be a valid number greater than 0";
    }
    if (!form.dueDate.trim()) {
      newErrors.dueDate = "Due Date is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setCreatedResult(null);

    try {
      const payload = {
        schoolId,
        className: activeClassName,
        feeName: form.feeName.trim(),
        feeType: form.feeType,
        amount: parseFloat(form.amount),
        dueDate: form.dueDate,
        description: form.description.trim() || undefined,
      };

      const res = await feesService.createFeeStructure(payload);

      toast({
        title: "Fee Structure Created",
        description: `${res.message} (Fee ID: ${res.data.feeId})`,
        variant: "success",
      });

      setCreatedResult(res.data);
      setRecentStructures((prev) => [res.data, ...prev.filter((s) => s.feeId !== res.data.feeId)]);
    } catch (err: any) {
      console.error("Failed to create fee structure:", err);
      toast({
        title: "Failed to Create Fee Structure",
        description:
          err?.response?.data?.message ||
          err?.message ||
          "An error occurred while creating the fee structure.",
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setForm(initialFormState);
    setIsCustomClass(false);
    setErrors({});
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <PageHeader
          title="Create Fee Structure"
          description="Configure institutional fee heads, amounts, fee types, and payment due dates for classes."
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
            variant="primary"
            size="sm"
            onClick={() => navigate("/admin/fees/collection")}
            className="gap-2 text-xs"
          >
            <span>Go to Fee Collection</span>
          </Button>
        </div>
      </div>

      {/* Success Notification Banner */}
      {createdResult && (
        <Card className="border-2 border-emerald-300 bg-emerald-50/50 shadow-sm animate-in-fade">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-emerald-950">
                      Fee Structure Created Successfully
                    </h3>
                    <Badge variant="success" className="font-mono text-xs font-bold">
                      {createdResult.feeId}
                    </Badge>
                  </div>
                  <p className="text-xs text-emerald-800 mt-1">
                    Added <strong>{createdResult.feeName}</strong> ({formatCurrency(createdResult.amount)}) for{" "}
                    <strong>Class {createdResult.className}</strong> &bull; Due: {formatDate(createdResult.dueDate)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/admin/fees/collection")}
                  className="text-xs border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                >
                  Collect This Fee
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCreatedResult(null)}
                  className="text-xs text-emerald-700"
                >
                  Dismiss
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Form Card */}
      <Card className="border-navy-100 shadow-sm">
        <CardHeader className="border-b border-navy-100 pb-3 bg-navy-50/50">
          <div className="flex items-center gap-2 text-royal-600">
            <PlusCircle className="h-5 w-5" />
            <CardTitle className="text-base font-bold text-navy-900">
              Fee Configuration Form
            </CardTitle>
          </div>
          <CardDescription className="text-xs text-slate-500">
            Define class fee heads. Required fields are marked with an asterisk (
            <span className="text-error-500">*</span>).
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {/* Class Selection */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="class-select" className="text-xs font-semibold text-navy-900">
                    Class Name <span className="text-error-500">*</span>
                  </Label>
                  <button
                    type="button"
                    onClick={() => setIsCustomClass(!isCustomClass)}
                    className="text-[11px] font-semibold text-royal-600 hover:underline"
                  >
                    {isCustomClass ? "Select from Presets" : "+ Enter Custom"}
                  </button>
                </div>

                {!isCustomClass ? (
                  <Select
                    value={form.className}
                    onValueChange={(val) => {
                      setForm((prev) => ({ ...prev, className: val }));
                      if (errors.className) setErrors((prev) => ({ ...prev, className: undefined }));
                    }}
                  >
                    <SelectTrigger id="class-select" className={errors.className ? "border-error-500" : ""}>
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
                    value={form.customClass}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, customClass: e.target.value }));
                      if (errors.className) setErrors((prev) => ({ ...prev, className: undefined }));
                    }}
                    className={errors.className ? "border-error-500 font-semibold" : "font-semibold"}
                  />
                )}
                {errors.className && (
                  <p className="text-xs font-medium text-error-500">{errors.className}</p>
                )}
              </div>

              {/* Fee Name Field */}
              <div className="space-y-1.5">
                <Label htmlFor="fee-name" className="text-xs font-semibold text-navy-900">
                  Fee Name <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="fee-name"
                  placeholder="e.g. Tuition Fee, Exam Fee"
                  value={form.feeName}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, feeName: e.target.value }));
                    if (errors.feeName) setErrors((prev) => ({ ...prev, feeName: undefined }));
                  }}
                  className={errors.feeName ? "border-error-500" : ""}
                />
                {errors.feeName && (
                  <p className="text-xs font-medium text-error-500">{errors.feeName}</p>
                )}
              </div>

              {/* Fee Type Field */}
              <div className="space-y-1.5">
                <Label htmlFor="fee-type" className="text-xs font-semibold text-navy-900">
                  Fee Type <span className="text-error-500">*</span>
                </Label>
                <Select
                  value={form.feeType}
                  onValueChange={(val) => {
                    setForm((prev) => ({ ...prev, feeType: val }));
                    if (errors.feeType) setErrors((prev) => ({ ...prev, feeType: undefined }));
                  }}
                >
                  <SelectTrigger id="fee-type" className={errors.feeType ? "border-error-500" : ""}>
                    <SelectValue placeholder="Select Fee Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {FEE_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.feeType && (
                  <p className="text-xs font-medium text-error-500">{errors.feeType}</p>
                )}
              </div>

              {/* Amount Field */}
              <div className="space-y-1.5">
                <Label htmlFor="fee-amount" className="text-xs font-semibold text-navy-900">
                  Amount (₹) <span className="text-error-500">*</span>
                </Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 font-semibold">
                    ₹
                  </span>
                  <Input
                    id="fee-amount"
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="1500"
                    className={`pl-7 font-mono font-bold ${errors.amount ? "border-error-500" : ""}`}
                    value={form.amount}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, amount: e.target.value }));
                      if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
                    }}
                  />
                </div>
                {errors.amount && (
                  <p className="text-xs font-medium text-error-500">{errors.amount}</p>
                )}
              </div>

              {/* Due Date Field */}
              <div className="space-y-1.5">
                <Label htmlFor="fee-due-date" className="text-xs font-semibold text-navy-900">
                  Due Date <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="fee-due-date"
                  type="date"
                  className={errors.dueDate ? "border-error-500" : ""}
                  value={form.dueDate}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, dueDate: e.target.value }));
                    if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: undefined }));
                  }}
                />
                {errors.dueDate && (
                  <p className="text-xs font-medium text-error-500">{errors.dueDate}</p>
                )}
              </div>

              {/* School ID Context indicator */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-navy-900">School Context</Label>
                <Input
                  value={`School ID: ${schoolId}`}
                  disabled
                  className="bg-navy-50/60 font-mono text-xs text-slate-600"
                />
              </div>

              {/* Description Field (full width) */}
              <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                <Label htmlFor="fee-desc" className="text-xs font-semibold text-navy-900">
                  Description <span className="text-slate-400 font-normal">(optional)</span>
                </Label>
                <Input
                  id="fee-desc"
                  placeholder="e.g. Quarter 3 tuition fee payment for the academic year 2026-2027."
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 border-t border-navy-100 pt-5">
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                disabled={isSubmitting}
                className="gap-1.5"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting}
                className="min-w-[150px] gap-2 font-semibold shadow-sm"
              >
                {isSubmitting ? (
                  <RotateCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                <span>{isSubmitting ? "Creating..." : "Save Fee Structure"}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Recently Created Fee Structures in this Session */}
      {recentStructures.length > 0 && (
        <Card className="border-navy-100 shadow-sm overflow-hidden animate-in-fade">
          <CardHeader className="border-b border-navy-100 pb-3 bg-navy-50/40">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-royal-600" />
                <CardTitle className="text-sm font-bold text-navy-900">
                  Recently Created Fee Structures ({recentStructures.length})
                </CardTitle>
              </div>
              <Badge variant="default" className="text-[10px]">
                Live Backend Verified
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-navy-50/70">
                  <TableRow>
                    <TableHead className="text-[11px] font-bold text-navy-900">Fee ID</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900">Class</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900">Fee Name</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900">Fee Type</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-right">Amount</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900">Due Date</TableHead>
                    <TableHead className="text-[11px] font-bold text-navy-900 text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentStructures.map((s) => (
                    <TableRow key={s.feeId} className="hover:bg-navy-50/40">
                      <TableCell className="font-mono text-xs font-bold text-royal-700">
                        {s.feeId}
                      </TableCell>
                      <TableCell className="font-semibold text-xs text-navy-900">
                        Class {s.className}
                      </TableCell>
                      <TableCell className="text-xs font-medium text-navy-900">{s.feeName}</TableCell>
                      <TableCell className="text-xs">
                        <span className="inline-flex items-center rounded-md bg-navy-100/80 px-2 py-0.5 text-[11px] font-semibold text-navy-800">
                          {s.feeType}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-xs font-bold text-navy-900 text-right">
                        {formatCurrency(s.amount)}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">
                        {formatDate(s.dueDate)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="success" className="text-[10px] font-bold">
                          {s.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

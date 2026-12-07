import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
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
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { FormField, FormSection } from "@/components/shared/FormField";
import { useClasses } from "@/hooks/useClasses";
import { updateStudent, type UpdateStudentPayload } from "@/services/api/admin";
import type { StudentProfileData } from "@/services/api/student";
import { useToast } from "@/components/ui/toast";

const schema = z.object({
  classSection: z.string().min(1, "Class Section is required"),
  rollNumber: z
    .string()
    .min(1, "Roll Number is required")
    .max(10, "Roll Number is too long"),
  phone: z
    .string()
    .min(7, "Enter a valid phone number (at least 7 digits)")
    .max(20, "Phone number is too long")
    .regex(/^[+0-9\s()-]+$/, "Phone number can only contain digits, +, -, and spaces"),
});

type FormValues = z.infer<typeof schema>;

export interface EditStudentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student: StudentProfileData | null;
  onSaved: (updatedData: UpdateStudentPayload) => void;
}

export function EditStudentDialog({
  open,
  onOpenChange,
  student,
  onSaved,
}: EditStudentDialogProps) {
  const { toast } = useToast();
  const { classOptions, loading: classesLoading } = useClasses();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      classSection: student?.classSection || "",
      rollNumber: student?.rollNumber || "",
      phone: student?.phone || student?.fatherMobile || "",
    },
  });

  // Ensure initial student values are populated whenever modal opens or student data changes
  React.useEffect(() => {
    if (student && open) {
      reset({
        classSection: student.classSection || "",
        rollNumber: student.rollNumber || "",
        phone: student.phone || student.fatherMobile || "",
      });
    }
  }, [student, open, reset]);

  // Combined available class sections from current school + existing student value
  const availableSections = React.useMemo(() => {
    const set = new Set<string>();
    if (student?.classSection) {
      set.add(student.classSection.trim());
    }
    classOptions.forEach((co) => {
      if (co) set.add(co.trim());
    });
    return Array.from(set).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }, [classOptions, student?.classSection]);

  async function onSubmit(values: FormValues) {
    if (!student?.studentId) return;

    const payload: UpdateStudentPayload = {
      classSection: values.classSection.trim(),
      rollNumber: values.rollNumber.trim(),
      phone: values.phone.trim(),
    };

    try {
      const res = await updateStudent(student.studentId, payload);
      const successMessage =
        res.data?.message || "Student profile updated successfully";

      toast({
        title: "Profile Updated",
        description: successMessage,
        variant: "success",
      });

      onSaved(payload);
      onOpenChange(false);
    } catch (err: any) {
      const status = err?.response?.status;
      let errorMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to update student profile.";

      if (status === 400) {
        errorMsg = err?.response?.data?.message || "Validation error: Please check all required fields.";
      } else if (status === 401) {
        errorMsg = "Your session has expired. Please log in again.";
      } else if (status === 403) {
        errorMsg = "Access denied: You do not have permission to update this student.";
      } else if (status === 404) {
        errorMsg = "Student not found or has been removed.";
      } else if (status >= 500) {
        errorMsg = "Internal server error occurred while updating student profile.";
      }

      toast({
        title: "Update Failed",
        description: errorMsg,
        variant: "error",
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Student Profile</DialogTitle>
          <DialogDescription>
            Update class section, roll number, and contact phone for{" "}
            <span className="font-semibold text-navy-900">
              {student?.studentName || "the student"}
            </span>
            .
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 pt-2">
          <FormSection title="Academic & Contact Details">
            {/* Class Section (Strict Dropdown) */}
            <FormField
              label="Class Section"
              htmlFor="edit-class-section"
              required
              error={errors.classSection?.message}
            >
              <Controller
                control={control}
                name="classSection"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger id="edit-class-section" className="w-full">
                      <SelectValue placeholder={classesLoading ? "Loading classes…" : "Select Class Section"} />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSections.length === 0 ? (
                        <SelectItem value="_empty" disabled>
                          No classes configured
                        </SelectItem>
                      ) : (
                        availableSections.map((sec) => (
                          <SelectItem key={sec} value={sec}>
                            {sec}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            {/* Roll Number */}
            <FormField
              label="Roll Number"
              htmlFor="edit-roll-number"
              required
              error={errors.rollNumber?.message}
            >
              <Input
                id="edit-roll-number"
                {...register("rollNumber")}
                placeholder="e.g. 05"
                disabled={isSubmitting}
              />
            </FormField>

            {/* Phone Number */}
            <FormField
              label="Phone Number"
              htmlFor="edit-phone"
              required
              error={errors.phone?.message}
            >
              <Input
                id="edit-phone"
                {...register("phone")}
                placeholder="e.g. +91-9876543210"
                disabled={isSubmitting}
              />
            </FormField>
          </FormSection>

          <DialogFooter className="gap-2 sm:gap-0">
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
              className="gap-2"
            >
              {isSubmitting ? "Updating…" : "Update Profile"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

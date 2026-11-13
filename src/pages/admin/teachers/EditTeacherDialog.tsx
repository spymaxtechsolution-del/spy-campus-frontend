import * as React from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { FormField, FormSection } from "@/components/shared/FormField";
import { teacherSubjects } from "@/data/names";
import { classes } from "@/data/classes";
import { useClasses } from "@/hooks/useClasses";
import { teachersService } from "@/services/teachers";
import { useToast } from "@/components/ui/toast";
import type { Teacher } from "@/types";

const schema = z.object({
  subject: z.string().min(1, "Select a subject"),
  assignClass: z.string().min(1, "Select at least one class"),
  phone: z.string().min(7, "Enter a valid phone number").max(20, "Phone number is too long"),
});

type FormValues = z.infer<typeof schema>;

export function EditTeacherDialog({
  open,
  onOpenChange,
  teacher,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  teacher: Teacher | null;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const {
    register, handleSubmit, control, reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      subject: teacher?.subject || "",
      assignClass: teacher?.assignedClasses?.[0] || "",
      phone: teacher?.phone || "",
    },
  });

  const { classes: apiClasses } = useClasses();
  const availableClasses = React.useMemo(() => {
    return apiClasses.length > 0
      ? apiClasses.map((c) => ({
          id: c.classId,
          name: c.className,
          section: c.section,
        }))
      : classes;
  }, [apiClasses]);

  React.useEffect(() => {
    if (teacher && open) {
      reset({
        subject: teacher.subject || "",
        assignClass: teacher.assignedClasses?.[0] || "",
        phone: teacher.phone || "",
      });
    }
  }, [teacher, open, reset]);

  async function onSubmit(values: FormValues) {
    if (!teacher) return;
    try {
      const res = await teachersService.update(teacher.id, {
        subject: values.subject,
        assignClass: values.assignClass,
        phone: values.phone,
      });

      const successMsg = res.message || "Teacher profile updated successfully";
      toast({ title: "Teacher updated", description: successMsg, variant: "success" });
      onSaved();
      onOpenChange(false);
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.message || err?.message || "Failed to update teacher profile.";
      toast({ title: "Error", description: errorMsg, variant: "error" });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Teacher</DialogTitle>
          <DialogDescription>
            Update subject, assigned class, and contact details for {teacher?.name || "the teacher"}.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <FormSection title="Update Details">
            <FormField label="Subject" htmlFor="edit-subject" required error={errors.subject?.message}>
              <Controller control={control} name="subject" render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="edit-subject"><SelectValue placeholder="Select subject" /></SelectTrigger>
                  <SelectContent>
                    {teacherSubjects.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              )} />
            </FormField>

            <FormField label="Assigned Class" htmlFor="edit-class" required error={errors.assignClass?.message}>
              <Controller control={control} name="assignClass" render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="edit-class"><SelectValue placeholder="Select class" /></SelectTrigger>
                  <SelectContent>
                    {availableClasses.map((c) => (
                      <SelectItem key={c.id} value={`${c.name}-${c.section}`}>
                        {c.name}-{c.section}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )} />
            </FormField>

            <FormField label="Phone" htmlFor="edit-phone" required error={errors.phone?.message}>
              <Input id="edit-phone" {...register("phone")} placeholder="Phone number" />
            </FormField>
          </FormSection>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

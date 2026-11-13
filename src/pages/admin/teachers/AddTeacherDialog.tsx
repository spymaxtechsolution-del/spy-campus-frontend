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
import { Label } from "@/components/ui/label";
import { FormField, FormSection } from "@/components/shared/FormField";
import { teacherSubjects } from "@/data/names";
import { classes } from "@/data/classes";
import { useClasses } from "@/hooks/useClasses";
import { teachersService } from "@/services/teachers";
import { useToast } from "@/components/ui/toast";
import type { Teacher } from "@/types";

const schema = z.object({
  name: z.string().min(2, "Full name is required"),
  gender: z.enum(["Male", "Female", "Other"]),
  dob: z.string().min(1, "Date of birth is required"),
  phone: z.string().min(7, "Enter a valid phone number").max(20, "Phone number is too long"),
  email: z.string().email("Enter a valid email"),
  address: z.string().min(3, "Address is required"),
  employeeId: z.string().min(1, "Employee ID is required"),
  qualification: z.string().min(2, "Qualification is required"),
  subject: z.string().min(1, "Select a subject"),
  experienceYears: z.string().optional(),
  joiningDate: z.string().min(1, "Joining date is required"),
  assignedClasses: z.string().min(1, "Select at least one class"),
  username: z.string().min(3, "Username is required"),
  password: z.string().min(6, "Minimum 6 characters"),
  role: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function AddTeacherDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved: (t?: Teacher) => void;
}) {
  const { toast } = useToast();
  const [isCustomSubject, setIsCustomSubject] = React.useState<boolean>(false);
  const {
    register, handleSubmit, control, reset, setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { gender: "Male", role: "teacher" } });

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

  React.useEffect(() => { if (!open) reset(); }, [open, reset]);

  async function onSubmit(values: FormValues) {
    try {
      const payload = {
        name: values.name,
        dateOfBirth: values.dob,
        phone: values.phone,
        email: values.email,
        address: values.address,
        employeeId: values.employeeId,
        qualification: values.qualification,
        subject: values.subject,
        experience: Number(values.experienceYears) || 0,
        joiningDate: values.joiningDate,
        assignClass: values.assignedClasses,
        username: values.username,
        password: values.password,
        role: "TEACHER" as const,
      };

      const res = await teachersService.create(payload);
      const successMessage = res.message || `${values.name} has been onboarded.`;
      toast({ title: "Teacher added", description: successMessage, variant: "success" });
      onSaved();
      setIsCustomSubject(false);
      onOpenChange(false);
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message || err?.message || "Failed to onboard teacher. Please try again.";
      toast({ title: "Error", description: errorMessage, variant: "error" });
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) setIsCustomSubject(false);
        onOpenChange(v);
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add New Teacher</DialogTitle>
          <DialogDescription>Create a staff record and account access for a new teacher.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <FormSection title="Personal Information">
            <FormField label="Full Name" htmlFor="t-name" required error={errors.name?.message}>
              <Input id="t-name" {...register("name")} placeholder="e.g. Kavita Menon" />
            </FormField>
            <FormField label="Gender" htmlFor="t-gender" required>
              <Controller control={control} name="gender" render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="t-gender"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Male">Male</SelectItem>
                    <SelectItem value="Female">Female</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              )} />
            </FormField>
            <FormField label="Date of Birth" htmlFor="t-dob" required error={errors.dob?.message}>
              <Input id="t-dob" type="date" {...register("dob")} />
            </FormField>
            <FormField label="Phone" htmlFor="t-phone" required error={errors.phone?.message}>
              <Input id="t-phone" {...register("phone")} placeholder="10-digit number" />
            </FormField>
            <FormField label="Email" htmlFor="t-email" required error={errors.email?.message}>
              <Input id="t-email" type="email" {...register("email")} />
            </FormField>
            <FormField label="Address" htmlFor="t-address" required error={errors.address?.message}>
              <Input id="t-address" {...register("address")} />
            </FormField>
          </FormSection>

          <FormSection title="Professional Information">
            <FormField label="Employee ID" htmlFor="t-empid" required error={errors.employeeId?.message}>
              <Input id="t-empid" {...register("employeeId")} placeholder="EMP1032" />
            </FormField>
            <FormField label="Qualification" htmlFor="t-qual" required error={errors.qualification?.message}>
              <Input id="t-qual" {...register("qualification")} placeholder="e.g. B.Ed, M.Sc." />
            </FormField>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="t-subject" className="text-xs font-semibold text-navy-900">
                  Subject <span className="text-error-500">*</span>
                </Label>
                <button
                  type="button"
                  onClick={() => {
                    const next = !isCustomSubject;
                    setIsCustomSubject(next);
                    setValue("subject", "");
                  }}
                  className="text-[11px] font-semibold text-royal-600 hover:underline"
                >
                  {isCustomSubject ? "Presets" : "+ Custom"}
                </button>
              </div>

              <Controller
                control={control}
                name="subject"
                render={({ field }) =>
                  !isCustomSubject ? (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="t-subject">
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {teacherSubjects.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      id="t-subject"
                      placeholder="e.g. Moral Science"
                      value={field.value || ""}
                      onChange={field.onChange}
                      autoFocus
                    />
                  )
                }
              />
              {errors.subject && (
                <p className="text-xs font-medium text-error-500">{errors.subject.message}</p>
              )}
            </div>
            <FormField label="Experience (years)" htmlFor="t-exp" error={errors.experienceYears?.message}>
              <Input id="t-exp" type="number" {...register("experienceYears")} placeholder="e.g. 5" />
            </FormField>
            <FormField label="Joining Date" htmlFor="t-join" required error={errors.joiningDate?.message}>
              <Input id="t-join" type="date" {...register("joiningDate")} />
            </FormField>
            <FormField label="Assigned Class" htmlFor="t-class" required error={errors.assignedClasses?.message}>
              <Controller control={control} name="assignedClasses" render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="t-class"><SelectValue placeholder="Select class" /></SelectTrigger>
                  <SelectContent>
                    {availableClasses.map((c) => <SelectItem key={c.id} value={`${c.name}-${c.section}`}>{c.name}-{c.section}</SelectItem>)}
                  </SelectContent>
                </Select>
              )} />
            </FormField>
          </FormSection>

          <FormSection title="Account">
            <FormField label="Username" htmlFor="t-username" required error={errors.username?.message}>
              <Input id="t-username" {...register("username")} placeholder="e.g. kavita.menon" />
            </FormField>
            <FormField label="Password" htmlFor="t-password" required error={errors.password?.message}>
              <Input id="t-password" type="password" {...register("password")} placeholder="Minimum 6 characters" />
            </FormField>
            <FormField label="Role" htmlFor="t-role">
              <Input id="t-role" value="Teacher" disabled className="bg-navy-50 font-medium text-navy-800 cursor-not-allowed" />
            </FormField>
          </FormSection>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Add Teacher"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

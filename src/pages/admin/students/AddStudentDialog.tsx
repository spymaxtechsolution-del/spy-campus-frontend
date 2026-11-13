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
import { classes } from "@/data/classes";
import { useClasses } from "@/hooks/useClasses";
import { studentsService } from "@/services/students";
import { useToast } from "@/components/ui/toast";
import type { Student } from "@/types";
import type { CreateStudentPayload } from "@/services/api/admin";

const schema = z.object({
  name: z.string().min(2, "Student name is required"),
  dob: z.string().min(1, "Date of birth is required"),
  gender: z.enum(["Male", "Female", "Other"]),
  bloodGroup: z.string().min(1, "Select blood group"),
  admissionNo: z.string().min(1, "Admission number is required"),
  admissionDate: z.string().min(1, "Admission date is required"),
  classId: z.string().min(1, "Select a class"),
  rollNo: z.string().min(1, "Roll number is required"),
  previousSchool: z.string().optional(),
  previousBoard: z.string().optional(),
  fatherName: z.string().min(2, "Father's name is required"),
  motherName: z.string().min(2, "Mother's name is required"),
  guardianName: z.string().optional(),
  fatherPhone: z.string().min(7, "Enter a valid phone number").max(20, "Phone number is too long"),
  motherPhone: z.string().optional(),
  parentEmail: z.string().min(1, "Parent email is required").email("Enter a valid email"),
  occupation: z.string().optional(),
  address: z.string().min(3, "Address is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  pincode: z.string().min(4, "Enter a valid PIN/postal code").max(10, "PIN code is too long"),
  emergencyContactName: z.string().min(2, "Contact name is required"),
  emergencyContactRelation: z.string().min(2, "Relationship is required"),
  emergencyContactPhone: z.string().min(7, "Enter a valid phone number").max(20, "Phone number is too long"),
  userId: z.string().min(3, "User ID is required (min 3 characters)"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.string().optional(),
  transport: z.string().optional(),
  hostel: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export function AddStudentDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSaved: (s?: Student | any) => void;
}) {
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      gender: "Male",
      bloodGroup: "O+",
      role: "STUDENT",
      hostel: "NO",
      transport: "NO",
      previousSchool: "",
      previousBoard: "",
      guardianName: "",
      motherPhone: "",
      occupation: "",
    },
  });

  React.useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  const { classes: apiClasses } = useClasses();
  const eligibleClasses = React.useMemo(() => {
    return apiClasses.length > 0
      ? apiClasses.map((c) => ({
          id: c.classId,
          name: c.className,
          section: c.section,
        }))
      : classes.filter((c) => !["Nursery", "LKG", "UKG"].includes(c.name));
  }, [apiClasses]);

  async function onSubmit(values: FormValues) {
    const cls = eligibleClasses.find((c) => c.id === values.classId);
    const classSection = cls ? `${cls.name}-${cls.section}` : values.classId;

    const hostel = values.hostel?.toUpperCase() === "YES" ? "YES" : "NO";
    const transport = values.transport?.toUpperCase() === "YES" ? "YES" : "NO";

    const payload: CreateStudentPayload = {
      studentName: values.name.trim(),
      dateOfBirth: values.dob,
      gender: values.gender,
      bloodGroup: values.bloodGroup,
      admissionNumber: values.admissionNo.trim(),
      admissionDate: values.admissionDate,
      classSection,
      rollNumber: String(values.rollNo).trim(),
      previousSchool: values.previousSchool?.trim() || "",
      previousBoard: values.previousBoard?.trim() || "",
      fatherName: values.fatherName.trim(),
      motherName: values.motherName.trim(),
      guardianName: values.guardianName?.trim() || "",
      fatherMobile: values.fatherPhone.trim(),
      motherMobile: values.motherPhone?.trim() || "",
      parentEmail: values.parentEmail.trim(),
      occupation: values.occupation?.trim() || "",
      userId: values.userId.trim(),
      password: values.password,
      role: "STUDENT",
      address: values.address.trim(),
      city: values.city.trim(),
      state: values.state.trim(),
      pincode: values.pincode.trim(),
      contactName: values.emergencyContactName.trim(),
      relationship: values.emergencyContactRelation.trim(),
      contactPhone: values.emergencyContactPhone.trim(),
      hostel,
      transport,
    };

    try {
      const res = await studentsService.create(payload);
      if (res && res.success !== false) {
        const studentData = res.data;
        const studentId = studentData?.studentId;
        const successMsg = res.message || "Student registered successfully";
        const desc = studentId
          ? `${successMsg} — Student ID: ${studentId}`
          : successMsg;
        toast({ title: "Student registered successfully", description: desc, variant: "success" });
        reset();
        onSaved(studentData);
        onOpenChange(false);
      } else {
        const message = res?.message || "Failed to register student.";
        toast({ title: "Registration failed", description: message, variant: "error" });
      }
    } catch (err: any) {
      const status = err?.response?.status;
      let errorMsg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to register student. Please check your connection and try again.";

      if (status === 400) {
        errorMsg = err?.response?.data?.message || "Validation error: Please review the entered student details.";
      } else if (status === 401) {
        errorMsg = "Unauthorized: Session expired. Please log in again.";
      } else if (status === 403) {
        errorMsg = "Forbidden: You are not authorized to perform this action.";
      } else if (status === 409) {
        errorMsg = err?.response?.data?.message || "A student with this admission number, user ID, or roll number already exists.";
      } else if (status === 500) {
        errorMsg = err?.response?.data?.message || "Server error: Failed to register student. Please try again later.";
      }

      toast({ title: "Error", description: errorMsg, variant: "error" });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Add New Student</DialogTitle>
          <DialogDescription>Fill in the student's details to create an admission record.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <FormSection title="Personal Information">
            <FormField label="Student Name" htmlFor="name" required error={errors.name?.message}>
              <Input id="name" {...register("name")} placeholder="e.g. Aarav Sharma" />
            </FormField>
            <FormField label="Date of Birth" htmlFor="dob" required error={errors.dob?.message}>
              <Input id="dob" type="date" {...register("dob")} />
            </FormField>
            <FormField label="Gender" htmlFor="gender" required>
              <Controller
                control={control}
                name="gender"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="gender"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
            <FormField label="Blood Group" htmlFor="bloodGroup" required>
              <Controller
                control={control}
                name="bloodGroup"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="bloodGroup"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {bloodGroups.map((bg) => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
            <FormField label="Admission Number" htmlFor="admissionNo" required error={errors.admissionNo?.message}>
              <Input id="admissionNo" {...register("admissionNo")} placeholder="ADM2026041" />
            </FormField>
            <FormField label="Admission Date" htmlFor="admissionDate" required error={errors.admissionDate?.message}>
              <Input id="admissionDate" type="date" {...register("admissionDate")} />
            </FormField>
          </FormSection>

          <FormSection title="Academic Information">
            <FormField label="Class & Section" htmlFor="classId" required error={errors.classId?.message}>
              <Controller
                control={control}
                name="classId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="classId"><SelectValue placeholder="Select class" /></SelectTrigger>
                    <SelectContent>
                      {eligibleClasses.map((c) => (
                        <SelectItem key={c.id} value={c.id}>Class {c.name} - {c.section}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
            <FormField label="Roll Number" htmlFor="rollNo" required error={errors.rollNo?.message}>
              <Input id="rollNo" type="number" {...register("rollNo")} placeholder="e.g. 12" />
            </FormField>
            <FormField label="Previous School" htmlFor="previousSchool">
              <Input id="previousSchool" {...register("previousSchool")} placeholder="Optional" />
            </FormField>
            <FormField label="Previous Board" htmlFor="previousBoard">
              <Input id="previousBoard" {...register("previousBoard")} placeholder="e.g. CBSE" />
            </FormField>
          </FormSection>

          <FormSection title="Additional Services">
            <FormField label="Hostel" htmlFor="hostel" error={errors.hostel?.message}>
              <Controller
                control={control}
                name="hostel"
                render={({ field }) => (
                  <Select value={field.value || "NO"} onValueChange={field.onChange}>
                    <SelectTrigger id="hostel">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="YES">Yes</SelectItem>
                      <SelectItem value="NO">No</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
            <FormField label="Transport" htmlFor="transport" error={errors.transport?.message}>
              <Controller
                control={control}
                name="transport"
                render={({ field }) => (
                  <Select value={field.value || "NO"} onValueChange={field.onChange}>
                    <SelectTrigger id="transport">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="YES">Yes</SelectItem>
                      <SelectItem value="NO">No</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          </FormSection>

          <FormSection title="Parent Information">
            <FormField label="Father's Name" htmlFor="fatherName" required error={errors.fatherName?.message}>
              <Input id="fatherName" {...register("fatherName")} />
            </FormField>
            <FormField label="Mother's Name" htmlFor="motherName" required error={errors.motherName?.message}>
              <Input id="motherName" {...register("motherName")} />
            </FormField>
            <FormField label="Guardian Name" htmlFor="guardianName">
              <Input id="guardianName" {...register("guardianName")} placeholder="Optional" />
            </FormField>
            <FormField label="Occupation" htmlFor="occupation">
              <Input id="occupation" {...register("occupation")} placeholder="e.g. Software Engineer" />
            </FormField>
            <FormField label="Father's Mobile" htmlFor="fatherPhone" required error={errors.fatherPhone?.message}>
              <Input id="fatherPhone" {...register("fatherPhone")} placeholder="10-digit number" />
            </FormField>
            <FormField label="Mother's Mobile" htmlFor="motherPhone">
              <Input id="motherPhone" {...register("motherPhone")} placeholder="10-digit number" />
            </FormField>
            <FormField label="Parent Email" htmlFor="parentEmail" required error={errors.parentEmail?.message}>
              <Input id="parentEmail" type="email" {...register("parentEmail")} placeholder="e.g. parent@email.com" />
            </FormField>
          </FormSection>

          <FormSection title="Account / Login Details">
            <FormField label="User ID" htmlFor="userId" required error={errors.userId?.message}>
              <Input id="userId" {...register("userId")} placeholder="e.g. aarav.sharma or STU2026041" />
            </FormField>
            <FormField label="Password" htmlFor="password" required error={errors.password?.message}>
              <Input id="password" type="password" {...register("password")} placeholder="Minimum 6 characters" />
            </FormField>
            <FormField label="Role" htmlFor="role">
              <Input id="role" value="Student" disabled className="bg-navy-50 font-medium text-navy-800 cursor-not-allowed" />
            </FormField>
          </FormSection>

          <FormSection title="Address">
            <FormField label="Address" htmlFor="address" required error={errors.address?.message} className="sm:col-span-2">
              <Input id="address" {...register("address")} placeholder="House no., street, area" />
            </FormField>
            <FormField label="City" htmlFor="city" required error={errors.city?.message}>
              <Input id="city" {...register("city")} />
            </FormField>
            <FormField label="State" htmlFor="state" required error={errors.state?.message}>
              <Input id="state" {...register("state")} />
            </FormField>
            <FormField label="PIN Code" htmlFor="pincode" required error={errors.pincode?.message}>
              <Input id="pincode" {...register("pincode")} placeholder="6-digit PIN" />
            </FormField>
          </FormSection>

          <FormSection title="Emergency Contact">
            <FormField label="Contact Name" htmlFor="emergencyContactName" required error={errors.emergencyContactName?.message}>
              <Input id="emergencyContactName" {...register("emergencyContactName")} />
            </FormField>
            <FormField label="Relationship" htmlFor="emergencyContactRelation" required error={errors.emergencyContactRelation?.message}>
              <Input id="emergencyContactRelation" {...register("emergencyContactRelation")} placeholder="e.g. Uncle" />
            </FormField>
            <FormField label="Phone" htmlFor="emergencyContactPhone" required error={errors.emergencyContactPhone?.message}>
              <Input id="emergencyContactPhone" {...register("emergencyContactPhone")} placeholder="10-digit number" />
            </FormField>
          </FormSection>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Add Student"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

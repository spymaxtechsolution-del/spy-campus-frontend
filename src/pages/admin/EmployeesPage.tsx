import * as React from "react";
import {
  Plus,
  Briefcase,
  MoreHorizontal,
  Trash2,
  Users,
  ShieldCheck,
  Building,
  CheckCircle2,
  UserCheck,
  Pencil,
  Loader2,
} from "lucide-react";
import { PageHeader, EmptyState, ConfirmDialog } from "@/components/shared/Shared";
import { SearchBar, Pagination } from "@/components/shared/DataControls";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { usePagination } from "@/hooks/usePagination";
import { initials, formatDate, formatCurrency } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import type { Employee, Department } from "@/types";
import {
  employeesService,
  resolveAdminSchoolId,
  type CreateEmployeePayload,
  type UpdateEmployeePayload,
} from "@/services/employees";
import { getStoredEmployees } from "@/data/employees";

const DEPARTMENTS: Department[] = [
  "Teaching",
  "Administration",
  "Accounts",
  "Security",
  "Maintenance",
  "Other",
];

const DESIGNATION_SUGGESTIONS: Record<Department, string[]> = {
  Administration: ["Office Administrator", "Front Desk Executive", "IT Support Executive", "HR Coordinator"],
  Accounts: ["Accountant", "Accounts Clerk", "Senior Accountant", "Cashier"],
  Security: ["Security Guard", "Security Supervisor", "Chief Security Officer"],
  Maintenance: ["Facilities Manager", "Housekeeping Staff", "Electrician", "Plumber"],
  Teaching: ["Teaching Assistant", "Guest Lecturer", "Special Educator"],
  Other: ["Librarian", "Lab Assistant", "Bus Driver", "Transport Supervisor"],
};

export default function EmployeesPage() {
  const [employees, setEmployees] = React.useState<Employee[]>(() => getStoredEmployees());
  const [loading, setLoading] = React.useState(true);
  const [query, setQuery] = React.useState("");
  const [deptFilter, setDeptFilter] = React.useState("all");

  // Add Employee Modal State - Note: Employee ID field is removed as backend auto-generates it
  const [addOpen, setAddOpen] = React.useState(false);
  const [submittingAdd, setSubmittingAdd] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    department: "Administration" as Department,
    email: "",
    phone: "",
    joiningDate: new Date().toISOString().slice(0, 10),
    basicSalary: "",
    designation: "",
  });
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({});

  // Edit Employee Modal State
  const [editTarget, setEditTarget] = React.useState<Employee | null>(null);
  const [submittingEdit, setSubmittingEdit] = React.useState(false);
  const [editForm, setEditForm] = React.useState({
    phone: "",
    email: "",
    salary: "",
  });
  const [editErrors, setEditErrors] = React.useState<Record<string, string>>({});

  // Delete Employee State
  const [deleteTarget, setDeleteTarget] = React.useState<Employee | null>(null);
  const [submittingDelete, setSubmittingDelete] = React.useState(false);

  const { toast } = useToast();

  const loadEmployees = React.useCallback(async () => {
    try {
      setLoading(true);
      const data = await employeesService.list();
      setEmployees(data);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Failed to load employees.";
      toast({ title: "Error", description: msg, variant: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    loadEmployees();

    function refresh() {
      employeesService.list().then(setEmployees).catch(() => {});
    }

    window.addEventListener("employees-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("employees-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [loadEmployees]);

  const filtered = React.useMemo(() => {
    return (employees || []).filter((e) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        (e.name && e.name.toLowerCase().includes(q)) ||
        (e.designation && e.designation.toLowerCase().includes(q)) ||
        (e.employeeId && e.employeeId.toLowerCase().includes(q)) ||
        (e.phone && e.phone.includes(q)) ||
        (e.email && e.email.toLowerCase().includes(q));

      const matchesDept = deptFilter === "all" || e.department === deptFilter;
      return matchesQuery && matchesDept;
    });
  }, [employees, query, deptFilter]);

  const { page, setPage, pageCount, pageItems, totalItems, pageSize } = usePagination(filtered, 8);

  function validateAddForm(): boolean {
    const errors: Record<string, string> = {};

    if (!form.name.trim() || form.name.trim().length < 2) {
      errors.name = "Full name is required (min 2 characters).";
    }

    if (!form.designation.trim() || form.designation.trim().length < 2) {
      errors.designation = "Designation is required.";
    }

    if (!form.email.trim()) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }

    if (!form.phone.trim()) {
      errors.phone = "Contact number is required.";
    } else if (form.phone.trim().replace(/\D/g, "").length < 10) {
      errors.phone = "Please enter a valid 10-digit phone number.";
    }

    if (!form.joiningDate) {
      errors.joiningDate = "Joining date is required.";
    }

    const salaryNum = parseFloat(form.basicSalary);
    if (!form.basicSalary || isNaN(salaryNum) || salaryNum <= 0) {
      errors.basicSalary = "Please enter a valid positive salary.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleCreateEmployee(e: React.FormEvent) {
    e.preventDefault();
    if (!validateAddForm()) return;

    try {
      setSubmittingAdd(true);
      const schoolId = (await resolveAdminSchoolId()) || "SCH000001";
      const payload: CreateEmployeePayload = {
        schoolId,
        employeeName: form.name.trim(),
        department: form.department,
        designation: form.designation.trim(),
        contactNumber: form.phone.trim(),
        email: form.email.trim().toLowerCase(),
        joiningDate: form.joiningDate,
        salary: Number(form.basicSalary),
      };

      const res = await employeesService.create(payload);

      toast({
        title: "Employee Added",
        description: res.message || `${payload.employeeName} registered successfully.`,
        variant: "success",
      });

      setAddOpen(false);
      setForm({
        name: "",
        department: "Administration",
        email: "",
        phone: "",
        joiningDate: new Date().toISOString().slice(0, 10),
        basicSalary: "",
        designation: "",
      });
      setFormErrors({});
      await loadEmployees();
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.message || err?.message || "Failed to register employee.";
      toast({
        title: "Error",
        description: errorMsg,
        variant: "error",
      });
    } finally {
      setSubmittingAdd(false);
    }
  }

  function handleOpenEdit(emp: Employee) {
    setEditTarget(emp);
    setEditForm({
      phone: emp.phone || "",
      email: emp.email || "",
      salary: emp.salary ? emp.salary.toString() : "",
    });
    setEditErrors({});
  }

  function validateEditForm(): boolean {
    const errors: Record<string, string> = {};

    if (!editForm.phone.trim()) {
      errors.phone = "Contact number is required.";
    } else if (editForm.phone.trim().replace(/\D/g, "").length < 10) {
      errors.phone = "Please enter a valid 10-digit phone number.";
    }

    if (!editForm.email.trim()) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }

    const salaryNum = parseFloat(editForm.salary);
    if (!editForm.salary || isNaN(salaryNum) || salaryNum <= 0) {
      errors.salary = "Please enter a valid positive salary.";
    }

    setEditErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleUpdateEmployee(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget || !validateEditForm()) return;

    try {
      setSubmittingEdit(true);
      const schoolId = (await resolveAdminSchoolId()) || "SCH000001";
      const payload: UpdateEmployeePayload = {
        schoolId,
        contactNumber: editForm.phone.trim(),
        email: editForm.email.trim().toLowerCase(),
        salary: Number(editForm.salary),
      };

      const res = await employeesService.update(editTarget.employeeId || editTarget.id, payload);

      toast({
        title: "Employee Updated",
        description: res.message || "Employee updated successfully.",
        variant: "success",
      });

      setEditTarget(null);
      await loadEmployees();
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.message || err?.message || "Failed to update employee.";
      toast({
        title: "Error",
        description: errorMsg,
        variant: "error",
      });
    } finally {
      setSubmittingEdit(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      setSubmittingDelete(true);
      const schoolId = (await resolveAdminSchoolId()) || "SCH000001";
      const res = await employeesService.delete(deleteTarget.employeeId || deleteTarget.id, schoolId);
      toast({
        title: "Employee Removed",
        description: res.message || `${deleteTarget.name} has been removed successfully.`,
        variant: "success",
      });
      setDeleteTarget(null);
      await loadEmployees();
    } catch (err: any) {
      const errorMsg =
        err?.response?.data?.message || err?.message || "Failed to remove employee.";
      toast({
        title: "Error",
        description: errorMsg,
        variant: "error",
      });
    } finally {
      setSubmittingDelete(false);
    }
  }

  // Quick stats
  const totalStaff = (employees || []).length;
  const adminCount = (employees || []).filter((e) => e.department === "Administration").length;
  const accountsCount = (employees || []).filter((e) => e.department === "Accounts").length;
  const supportCount = (employees || []).filter((e) => ["Security", "Maintenance", "Other"].includes(e.department)).length;

  return (
    <div className="space-y-6">
      {/* Top Header with Add Employee Action Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Employee Management"
          description="Manage staff members across administration, accounts, security, and maintenance."
        />
        <Button
          variant="primary"
          onClick={() => {
            setFormErrors({});
            setAddOpen(true);
          }}
          className="gap-2 self-start sm:self-auto shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Add Employee</span>
        </Button>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="border-navy-100">
          <CardContent className="flex items-center gap-3.5 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-royal-50 text-royal-600">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Staff</p>
              <p className="font-display text-xl font-bold text-navy-900">{totalStaff}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-navy-100">
          <CardContent className="flex items-center gap-3.5 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Building className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Administration</p>
              <p className="font-display text-xl font-bold text-navy-900">{adminCount}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-navy-100">
          <CardContent className="flex items-center gap-3.5 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Accounts</p>
              <p className="font-display text-xl font-bold text-navy-900">{accountsCount}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-navy-100">
          <CardContent className="flex items-center gap-3.5 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-50 text-gold-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Support & Security</p>
              <p className="font-display text-xl font-bold text-navy-900">{supportCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="border-navy-100 shadow-card">
        <div className="flex flex-col gap-3 border-b border-navy-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search by name, ID, or designation…"
            className="sm:max-w-sm"
          />
          <Select value={deptFilter} onValueChange={setDeptFilter}>
            <SelectTrigger className="sm:w-48">
              <SelectValue placeholder="Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {DEPARTMENTS.map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading && employees.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-slate-500">
            <Loader2 className="h-8 w-8 animate-spin text-royal-600 mb-3" />
            <p className="text-sm font-medium">Loading employees…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Briefcase}
              title="No employees found"
              description={
                query || deptFilter !== "all"
                  ? "Try clearing search keywords or department filter."
                  : "Click 'Add Employee' above to register your first staff member."
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee ID</TableHead>
                    <TableHead>Employee Name</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Contact Number</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Joining Date</TableHead>
                    <TableHead>Salary</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageItems.map((e) => (
                    <TableRow key={e.employeeId || e.id} className="hover:bg-slate-50/80 transition-colors">
                      <TableCell className="font-mono text-xs font-semibold text-slate-700">
                        {e.employeeId || e.id}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-royal-100 text-royal-700 font-semibold text-xs">
                              {initials(e.name)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-semibold text-navy-900">{e.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="sky">{e.department}</Badge>
                      </TableCell>
                      <TableCell className="font-medium text-slate-800">
                        {e.designation}
                      </TableCell>
                      <TableCell className="text-sm font-medium text-navy-900">
                        {e.phone}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600 truncate max-w-[200px]">
                        {e.email}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {formatDate(e.joiningDate)}
                      </TableCell>
                      <TableCell className="font-semibold text-navy-900">
                        {formatCurrency(e.salary)}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => handleOpenEdit(e)}
                              className="gap-2 cursor-pointer"
                            >
                              <Pencil className="h-4 w-4 text-slate-600" />
                              <span>Edit</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              destructive
                              onClick={() => setDeleteTarget(e)}
                              className="gap-2 text-error-600 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                              <span>Delete</span>
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="p-4 border-t border-navy-100">
              <Pagination
                page={page}
                pageCount={pageCount}
                onPageChange={setPage}
                totalItems={totalItems}
                pageSize={pageSize}
              />
            </div>
          </>
        )}
      </Card>

      {/* Add Employee Dialog - Employee ID field removed as it is auto-generated by the backend */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-navy-900 flex items-center gap-2">
              <Users className="h-5 w-5 text-royal-600" />
              Add New Employee
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Enter staff details to enroll a new employee. The Employee ID will be generated automatically.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateEmployee} className="space-y-4 py-2">
            {/* Full Name & Department */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="emp-name">
                  Full Name <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="emp-name"
                  placeholder="e.g. Ramesh Sharma"
                  value={form.name}
                  onChange={(e) => {
                    setForm({ ...form, name: e.target.value });
                    if (formErrors.name) setFormErrors({ ...formErrors, name: "" });
                  }}
                  className={formErrors.name ? "border-error-500" : ""}
                />
                {formErrors.name && (
                  <p className="text-xs text-error-500 font-medium">{formErrors.name}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="emp-department">
                  Department <span className="text-error-500">*</span>
                </Label>
                <Select
                  value={form.department}
                  onValueChange={(val) => {
                    const newDept = val as Department;
                    const defaultDesig = DESIGNATION_SUGGESTIONS[newDept]?.[0] || "";
                    setForm({ ...form, department: newDept, designation: defaultDesig });
                  }}
                >
                  <SelectTrigger id="emp-department">
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map((dept) => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Designation & Joining Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="emp-designation">
                  Designation <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="emp-designation"
                  list="designation-suggestions"
                  placeholder="e.g. Office Administrator"
                  value={form.designation}
                  onChange={(e) => {
                    setForm({ ...form, designation: e.target.value });
                    if (formErrors.designation) setFormErrors({ ...formErrors, designation: "" });
                  }}
                  className={formErrors.designation ? "border-error-500" : ""}
                />
                <datalist id="designation-suggestions">
                  {(DESIGNATION_SUGGESTIONS[form.department] || []).map((desig) => (
                    <option key={desig} value={desig} />
                  ))}
                </datalist>
                {formErrors.designation && (
                  <p className="text-xs text-error-500 font-medium">{formErrors.designation}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="emp-joining-date">
                  Joining Date <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="emp-joining-date"
                  type="date"
                  value={form.joiningDate}
                  onChange={(e) => {
                    setForm({ ...form, joiningDate: e.target.value });
                    if (formErrors.joiningDate) setFormErrors({ ...formErrors, joiningDate: "" });
                  }}
                  className={formErrors.joiningDate ? "border-error-500" : ""}
                />
                {formErrors.joiningDate && (
                  <p className="text-xs text-error-500 font-medium">{formErrors.joiningDate}</p>
                )}
              </div>
            </div>

            {/* Email & Contact Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="emp-email">
                  Email Address <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="emp-email"
                  type="email"
                  placeholder="e.g. ramesh@abcschool.com"
                  value={form.email}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value });
                    if (formErrors.email) setFormErrors({ ...formErrors, email: "" });
                  }}
                  className={formErrors.email ? "border-error-500" : ""}
                />
                {formErrors.email && (
                  <p className="text-xs text-error-500 font-medium">{formErrors.email}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="emp-phone">
                  Contact Number <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="emp-phone"
                  type="tel"
                  maxLength={15}
                  placeholder="e.g. 9876543210"
                  value={form.phone}
                  onChange={(e) => {
                    setForm({ ...form, phone: e.target.value.replace(/[^\d+]/g, "") });
                    if (formErrors.phone) setFormErrors({ ...formErrors, phone: "" });
                  }}
                  className={formErrors.phone ? "border-error-500" : ""}
                />
                {formErrors.phone && (
                  <p className="text-xs text-error-500 font-medium">{formErrors.phone}</p>
                )}
              </div>
            </div>

            {/* Salary */}
            <div className="space-y-1.5">
              <Label htmlFor="emp-salary">
                Salary (₹) <span className="text-error-500">*</span>
              </Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">
                  ₹
                </span>
                <Input
                  id="emp-salary"
                  type="number"
                  min="1"
                  placeholder="e.g. 25000"
                  value={form.basicSalary}
                  onChange={(e) => {
                    setForm({ ...form, basicSalary: e.target.value });
                    if (formErrors.basicSalary) setFormErrors({ ...formErrors, basicSalary: "" });
                  }}
                  className={`pl-8 ${formErrors.basicSalary ? "border-error-500" : ""}`}
                />
              </div>
              {formErrors.basicSalary && (
                <p className="text-xs text-error-500 font-medium">{formErrors.basicSalary}</p>
              )}
            </div>

            <DialogFooter className="pt-3 border-t border-navy-100 gap-2 sm:justify-between">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
                disabled={submittingAdd}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" className="gap-2" disabled={submittingAdd}>
                {submittingAdd ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Enrolling…</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Enroll Employee</span>
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Employee Dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-navy-900 flex items-center gap-2">
              <Pencil className="h-5 w-5 text-royal-600" />
              Edit Employee Details
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Update contact information and salary for {editTarget?.name}.
            </DialogDescription>
          </DialogHeader>

          {editTarget && (
            <form onSubmit={handleUpdateEmployee} className="space-y-4 py-2">
              {/* Employee Summary Card */}
              <div className="rounded-lg border border-navy-100 bg-slate-50/70 p-3 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-navy-900">{editTarget.name}</p>
                  <p className="text-slate-500">{editTarget.designation} · {editTarget.department}</p>
                </div>
                <Badge variant="outline" className="font-mono text-[11px]">
                  {editTarget.employeeId || editTarget.id}
                </Badge>
              </div>

              {/* Contact Number */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-emp-phone">
                  Contact Number <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="edit-emp-phone"
                  type="tel"
                  maxLength={15}
                  placeholder="e.g. 9876543210"
                  value={editForm.phone}
                  onChange={(e) => {
                    setEditForm({ ...editForm, phone: e.target.value.replace(/[^\d+]/g, "") });
                    if (editErrors.phone) setEditErrors({ ...editErrors, phone: "" });
                  }}
                  className={editErrors.phone ? "border-error-500" : ""}
                />
                {editErrors.phone && (
                  <p className="text-xs text-error-500 font-medium">{editErrors.phone}</p>
                )}
              </div>

              {/* Email Address */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-emp-email">
                  Email Address <span className="text-error-500">*</span>
                </Label>
                <Input
                  id="edit-emp-email"
                  type="email"
                  placeholder="e.g. employee@abcschool.com"
                  value={editForm.email}
                  onChange={(e) => {
                    setEditForm({ ...editForm, email: e.target.value });
                    if (editErrors.email) setEditErrors({ ...editErrors, email: "" });
                  }}
                  className={editErrors.email ? "border-error-500" : ""}
                />
                {editErrors.email && (
                  <p className="text-xs text-error-500 font-medium">{editErrors.email}</p>
                )}
              </div>

              {/* Salary */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-emp-salary">
                  Salary (₹) <span className="text-error-500">*</span>
                </Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">
                    ₹
                  </span>
                  <Input
                    id="edit-emp-salary"
                    type="number"
                    min="1"
                    placeholder="e.g. 28000"
                    value={editForm.salary}
                    onChange={(e) => {
                      setEditForm({ ...editForm, salary: e.target.value });
                      if (editErrors.salary) setEditErrors({ ...editErrors, salary: "" });
                    }}
                    className={`pl-8 ${editErrors.salary ? "border-error-500" : ""}`}
                  />
                </div>
                {editErrors.salary && (
                  <p className="text-xs text-error-500 font-medium">{editErrors.salary}</p>
                )}
              </div>

              <DialogFooter className="pt-3 border-t border-navy-100 gap-2 sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditTarget(null)}
                  disabled={submittingEdit}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" className="gap-2" disabled={submittingEdit}>
                  {submittingEdit ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Updating…</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Save Changes</span>
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && !submittingDelete && setDeleteTarget(null)}
        title="Remove employee?"
        description={`This will remove ${deleteTarget?.name ?? "this employee"} from employee records.`}
        confirmLabel={submittingDelete ? "Removing…" : "Remove"}
        destructive
        onConfirm={handleDelete}
      />
    </div>
  );
}

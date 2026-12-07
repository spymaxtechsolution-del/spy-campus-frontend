import * as React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck, GraduationCap, Users, BookOpenCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import type { Role } from "@/types";
import spyCampusLogo from "@/assets/spy-campus-logo.jpg";
import { ForgotPasswordFlow } from "./ForgotPasswordFlow";

const ROLES: { value: Role; label: string; icon: React.ElementType }[] = [
  { value: "admin", label: "Admin", icon: ShieldCheck },
  { value: "teacher", label: "Teacher", icon: GraduationCap },
  { value: "student", label: "Student", icon: Users },
];

export default function LoginPage() {
  const [role, setRole] = React.useState<Role>("admin");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [remember, setRemember] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [showForgotPassword, setShowForgotPassword] = React.useState(false);

  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  React.useEffect(() => {
    document.title = showForgotPassword ? "Forgot Password | Spy Campus" : "Login | Spy Campus";
  }, [showForgotPassword]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const res = await login(role, email, password);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? "Login failed.");
      return;
    }
    toast({ title: "Welcome back!", description: `Signed in as ${role}.`, variant: "success" });
    const redirectTo = (location.state as { from?: string } | null)?.from ?? `/${role}`;
    navigate(redirectTo, { replace: true });
  }

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-navy-900 p-10 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-royal-600/30 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-gold-400/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-12 items-center justify-center rounded-xl bg-white p-1.5 shadow-md">
            <img
              src={spyCampusLogo}
              alt="Spy Campus"
              className="h-9 w-auto object-contain rounded"
            />
          </div>
          <div>
            <p className="font-display text-lg font-bold text-white">Spy Campus</p>
            <p className="text-xs text-navy-300">Smart Campus Management ERP</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md">
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-gold-200">
            <Sparkles className="h-3.5 w-3.5" /> School Management, simplified
          </span>
          <h1 className="font-display text-4xl font-bold leading-tight">
            Every student.
            <br /> Every class. <br />
            <span className="text-gold-300">One connected campus.</span>
          </h1>
          <p className="mt-4 text-navy-200">
            Manage admissions, attendance, fees, examinations and communication from a single, trusted dashboard —
            built for administrators, teachers, and students alike.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              { icon: Users, label: "1,240+ Students" },
              { icon: GraduationCap, label: "68 Teachers" },
              { icon: BookOpenCheck, label: "26 Classes" },
            ].map((f) => (
              <div key={f.label} className="rounded-xl border border-white/10 bg-white/5 p-3">
                <f.icon className="mb-2 h-4 w-4 text-gold-300" />
                <p className="text-xs font-medium text-navy-100">{f.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-navy-400">© 2026 Spy Campus. All rights reserved.</p>
      </div>

      {/* Right panel */}
      <div className="flex items-center justify-center bg-surface px-5 py-10 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center justify-center sm:justify-start">
            <div className="flex h-14 items-center justify-center rounded-xl bg-white px-3 py-2 border border-navy-100 shadow-sm">
              <img
                src={spyCampusLogo}
                alt="Spy Campus Logo"
                className="h-10 w-auto object-contain"
              />
            </div>
          </div>

          {showForgotPassword ? (
            <ForgotPasswordFlow
              initialRole={role}
              initialEmail={email}
              onBackToLogin={(nextRole, prefillEmail) => {
                if (nextRole) setRole(nextRole);
                if (prefillEmail) setEmail(prefillEmail);
                setPassword("");
                setError(null);
                setShowForgotPassword(false);
              }}
            />
          ) : (
            <>
              <h2 className="font-display text-2xl font-bold text-navy-900">Welcome Back</h2>
              <p className="mt-1 text-sm text-slate-500">Sign in to access your school dashboard.</p>

              <div className="mt-6 grid grid-cols-3 gap-2 rounded-xl bg-navy-50 p-1.5">
                {ROLES.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => {
                      setRole(r.value);
                      setError(null);
                    }}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold transition-all",
                      role === r.value
                        ? "bg-white text-navy-800 shadow-[var(--shadow-card)] ring-1 ring-navy-100"
                        : "text-slate-500 hover:text-navy-700"
                    )}
                  >
                    <r.icon className={cn("h-4.5 w-4.5", role === r.value && "text-royal-600")} />
                    {r.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email / Username</Label>
                  <Input
                    id="email"
                    type="text"
                    placeholder="Enter your email or username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="username"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password">Password</Label>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setShowForgotPassword(true);
                      }}
                      className="text-xs font-medium text-royal-600 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-600"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg bg-error-50 px-3 py-2 text-xs font-medium text-error-600">{error}</p>
                )}

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 text-sm text-slate-600">
                    <Checkbox checked={remember} onCheckedChange={(v) => setRemember(Boolean(v))} />
                    Remember me
                  </label>
                </div>

                <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
                  {submitting ? "Signing in…" : `Login as ${ROLES.find((r) => r.value === role)?.label}`}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

import * as React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck, GraduationCap, Users, BookOpenCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { usePageMeta } from "@/hooks/usePageMeta";
import { useCookieConsent } from "@/context/CookieConsentContext";
import type { Role } from "@/types";
import spyCampusLogoSm from "@/assets/spy-campus-logo-sm.png";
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
  const [honeypot, setHoneypot] = React.useState("");
  const [failedAttempts, setFailedAttempts] = React.useState(0);
  const [throttleUntil, setThrottleUntil] = React.useState<number | null>(null);

  const { login } = useAuth();
  const { toast } = useToast();
  const { openCookieSettings } = useCookieConsent();
  const navigate = useNavigate();
  const location = useLocation();

  usePageMeta({
    title: showForgotPassword
      ? "Forgot Password | Spy Campus"
      : "Spy Campus | Smart School Management System",
    description:
      "Manage school administration, students, teachers, attendance, fees, examinations and communication with Spy Campus School ERP.",
    canonicalPath: "/",
    robots: showForgotPassword ? "noindex, nofollow" : "index, follow",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    // Frontend honeypot check for automated bot submissions
    if (honeypot.trim().length > 0) {
      return;
    }

    if (throttleUntil && Date.now() < throttleUntil) {
      const remaining = Math.ceil((throttleUntil - Date.now()) / 1000);
      setError(`Too many failed sign-in attempts. Please wait ${remaining}s and try again.`);
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Please enter your registered email or username.");
      return;
    }
    if (cleanEmail.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    setError(null);
    const res = await login(role, cleanEmail, password);
    setSubmitting(false);
    if (!res.ok) {
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      if (nextAttempts >= 5) {
        setThrottleUntil(Date.now() + 10000);
        setFailedAttempts(0);
      }
      setError(res.error ?? "Login failed.");
      return;
    }
    setFailedAttempts(0);
    setThrottleUntil(null);
    toast({ title: "Welcome back!", description: `Signed in as ${role}.`, variant: "success" });
    const redirectTo = (location.state as { from?: string } | null)?.from ?? `/${role}`;
    navigate(redirectTo, { replace: true });
  }

  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      {/* Left panel */}
      <aside aria-label="Spy Campus overview" className="relative hidden flex-col justify-between gap-6 overflow-hidden bg-navy-900 p-7 text-white lg:flex xl:p-10">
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
          <div className="flex h-11 items-center justify-center rounded-xl bg-white p-1.5 shadow-md xl:h-12">
            <img
              src={spyCampusLogoSm}
              alt="Spy Campus"
              width={66}
              height={36}
              loading="lazy"
              decoding="async"
              className="h-8 w-auto object-contain rounded xl:h-9"
            />
          </div>
          <div>
            <p className="font-display text-base font-bold text-white xl:text-lg">Spy Campus</p>
            <p className="text-xs text-navy-200">Smart Campus Management ERP</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md">
          <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-gold-200 xl:mb-4">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> School Management, simplified
          </span>
          <p className="font-display text-3xl font-bold leading-tight xl:text-4xl">
            Every student.
            <br /> Every class. <br />
            <span className="text-gold-300">One connected campus.</span>
          </p>
          <p className="mt-3 text-sm text-navy-100 xl:mt-4 xl:text-base">
            Manage admissions, attendance, fees, examinations and communication from a single, trusted dashboard —
            built for administrators, teachers, and students alike.
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2.5 xl:mt-8 xl:gap-3">
            {[
              { icon: Users, label: "1,240+ Students" },
              { icon: GraduationCap, label: "68 Teachers" },
              { icon: BookOpenCheck, label: "26 Classes" },
            ].map((f) => (
              <div key={f.label} className="rounded-xl border border-white/10 bg-white/5 p-2.5 xl:p-3">
                <f.icon className="mb-1.5 h-4 w-4 text-gold-300 xl:mb-2" aria-hidden="true" />
                <p className="text-xs font-medium text-navy-100">{f.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-navy-200">© 2026 Spy Campus. All rights reserved.</p>
      </aside>

      {/* Right panel */}
      <main className="flex flex-col items-center justify-center bg-surface px-4 py-5 sm:px-8 sm:py-8 lg:px-8 lg:py-6 xl:px-10 xl:py-8">
        <div className="w-full max-w-md rounded-2xl border border-navy-100 bg-white p-5 shadow-[var(--shadow-card)] sm:p-8 lg:max-w-sm lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          <div className="mb-4 flex items-center gap-3 sm:mb-5">
            <div className="flex h-12 shrink-0 items-center justify-center rounded-xl border border-navy-100 bg-white px-2.5 py-1.5 shadow-sm sm:h-13 sm:px-3 sm:py-2">
              <img
                src={spyCampusLogoSm}
                alt="Spy Campus Logo"
                width={73}
                height={40}
                decoding="async"
                className="h-9 w-auto object-contain sm:h-10"
              />
            </div>
            <div className="min-w-0 lg:hidden">
              <p className="font-display text-base font-bold text-navy-900 sm:text-lg">Spy Campus</p>
              <p className="text-xs text-slate-600 truncate">Smart Campus Management ERP</p>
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
              <h1 className="font-display text-xl font-bold text-navy-900 sm:text-2xl">Welcome Back</h1>
              <p className="mt-1 text-sm text-slate-600">Sign in to access your school dashboard.</p>

              <div role="group" aria-label="Select portal role" className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-navy-50 p-1.5 sm:mt-5 sm:gap-2">
                {ROLES.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    aria-pressed={role === r.value}
                    onClick={() => {
                      setRole(r.value);
                      setError(null);
                    }}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-lg py-2 text-xs font-semibold transition-all sm:gap-1.5 sm:py-2.5",
                      role === r.value
                        ? "bg-white text-navy-800 shadow-[var(--shadow-card)] ring-1 ring-navy-100"
                        : "text-slate-600 hover:text-navy-800"
                    )}
                  >
                    <r.icon className={cn("h-4.5 w-4.5", role === r.value && "text-royal-600")} aria-hidden="true" />
                    {r.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5 sm:mt-5 sm:space-y-4">
                {/* Frontend-only honeypot field for spam/bot protection */}
                <div className="sr-only" aria-hidden="true">
                  <label htmlFor="company-website">Website</label>
                  <input
                    id="company-website"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email">Email / Username</Label>
                  <Input
                    id="email"
                    type="text"
                    placeholder="Enter your email or username"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    autoComplete="username"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "login-error" : undefined}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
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
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      autoComplete="current-password"
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? "login-error" : undefined}
                      className="pr-10"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-600 hover:bg-navy-50 hover:text-navy-800"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </div>
                </div>

                {error && (
                  <p id="login-error" role="alert" className="rounded-lg bg-error-50 px-3 py-2 text-xs font-medium text-error-600">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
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

          <footer className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-navy-100 pt-3.5 text-xs text-slate-600">
            <Link to="/privacy-policy" className="py-1 font-medium text-royal-600 hover:underline">
              Privacy Policy
            </Link>
            <span aria-hidden="true">&bull;</span>
            <button
              type="button"
              onClick={openCookieSettings}
              className="py-1 font-medium text-royal-600 hover:underline"
            >
              Cookie Settings
            </button>
          </footer>
        </div>
      </main>
    </div>
  );
}

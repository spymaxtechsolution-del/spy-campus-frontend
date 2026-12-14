import * as React from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Mail,
  RotateCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import type { Role } from "@/types";
import {
  forgotPasswordService,
  parseForgotPasswordError,
  type ForgotPasswordRole,
} from "@/services/forgotPasswordService";

type FlowStep = "request" | "verify" | "reset";

const ROLE_OPTIONS: {
  uiRole: Role;
  apiRole: ForgotPasswordRole;
  label: string;
  icon: React.ElementType;
}[] = [
  { uiRole: "admin", apiRole: "ADMIN", label: "Admin", icon: ShieldCheck },
  { uiRole: "teacher", apiRole: "TEACHER", label: "Teacher", icon: GraduationCap },
  { uiRole: "student", apiRole: "STUDENT", label: "Student", icon: Users },
];

function toApiRole(role: Role): ForgotPasswordRole {
  if (role === "teacher") return "TEACHER";
  if (role === "student") return "STUDENT";
  return "ADMIN";
}

function toUiRole(role: ForgotPasswordRole): Role {
  if (role === "TEACHER") return "teacher";
  if (role === "STUDENT") return "student";
  return "admin";
}

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export interface ForgotPasswordFlowProps {
  initialRole: Role;
  initialEmail?: string;
  onBackToLogin: (role?: Role, prefillEmail?: string) => void;
}

export function ForgotPasswordFlow({
  initialRole,
  initialEmail = "",
  onBackToLogin,
}: ForgotPasswordFlowProps) {
  const { toast } = useToast();

  // Step navigation
  const [step, setStep] = React.useState<FlowStep>("request");

  // Shared account identifiers preserved across Steps 1 -> 2 -> 3 (in-memory only)
  const [role, setRole] = React.useState<ForgotPasswordRole>(() => toApiRole(initialRole));
  const [email, setEmail] = React.useState<string>(() =>
    initialEmail.includes("@") ? initialEmail.trim() : ""
  );
  const [schoolId, setSchoolId] = React.useState<string>("");

  // Step 2 & 3 sensitive state (strictly in-memory; never persisted or logged)
  const [otp, setOtp] = React.useState<string>("");
  const [resetToken, setResetToken] = React.useState<string>("");
  const [tokenExpiresAt, setTokenExpiresAt] = React.useState<number | null>(null);
  const [tokenRemainingSeconds, setTokenRemainingSeconds] = React.useState<number>(0);

  // Step 3 password fields
  const [newPassword, setNewPassword] = React.useState<string>("");
  const [confirmPassword, setConfirmPassword] = React.useState<string>("");
  const [showNewPassword, setShowNewPassword] = React.useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState<boolean>(false);

  // UI feedback & cooldown state
  const [submitting, setSubmitting] = React.useState<boolean>(false);
  const [resending, setResending] = React.useState<boolean>(false);
  const [cooldownSeconds, setCooldownSeconds] = React.useState<number>(0);
  const [honeypot, setHoneypot] = React.useState<string>("");
  const [error, setError] = React.useState<string | null>(null);
  const [infoMessage, setInfoMessage] = React.useState<string | null>(null);

  // OTP resend cooldown timer
  React.useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  // Reset token expiry countdown timer (respecting backend expiresIn)
  React.useEffect(() => {
    if (step !== "reset" || !tokenExpiresAt) return;

    const updateRemaining = () => {
      const remaining = Math.max(0, Math.ceil((tokenExpiresAt - Date.now()) / 1000));
      setTokenRemainingSeconds(remaining);
      if (remaining === 0) {
        setError("Reset token has expired. Please verify OTP again.");
      }
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [step, tokenExpiresAt]);

  const clearFlowState = React.useCallback(() => {
    setOtp("");
    setResetToken("");
    setTokenExpiresAt(null);
    setTokenRemainingSeconds(0);
    setNewPassword("");
    setConfirmPassword("");
    setShowNewPassword(false);
    setShowConfirmPassword(false);
    setError(null);
    setInfoMessage(null);
  }, []);

  const handleExitToLogin = React.useCallback(
    (targetRole?: Role, prefillEmail?: string) => {
      clearFlowState();
      setEmail("");
      setSchoolId("");
      onBackToLogin(targetRole, prefillEmail);
    },
    [clearFlowState, onBackToLogin]
  );

  // Step 1: Request OTP
  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || cooldownSeconds > 0) return;
    if (honeypot.trim().length > 0) return;

    const cleanEmail = email.trim();
    const cleanSchoolId = schoolId.trim();

    if (!cleanEmail) {
      setError("Please enter your registered email address.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!cleanSchoolId) {
      setError("Please enter your School ID.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setInfoMessage(null);

    try {
      const res = await forgotPasswordService.forgotPassword({
        role,
        email: cleanEmail,
        schoolId: cleanSchoolId,
      });

      const msg =
        res.message ||
        "If an account exists with the provided details, a password reset OTP has been sent.";
      setOtp("");
      setResetToken("");
      setTokenExpiresAt(null);
      setInfoMessage(msg);
      setCooldownSeconds(30);
      setStep("verify");

      toast({
        title: "OTP Requested",
        description: msg,
        variant: "success",
      });
    } catch (err) {
      const parsed = parseForgotPasswordError(err, "Unable to send password reset OTP.");
      setError(parsed.message);
      if (parsed.status === 429 && parsed.retryAfterSeconds) {
        setCooldownSeconds(parsed.retryAfterSeconds);
      }
      toast({
        title: parsed.status === 429 ? "Please Wait" : "Request Failed",
        description: parsed.message,
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  // Step 2: Resend OTP
  async function handleResendOtp() {
    if (resending || submitting || cooldownSeconds > 0) return;

    setResending(true);
    setError(null);

    try {
      const res = await forgotPasswordService.forgotPassword({
        role,
        email: email.trim(),
        schoolId: schoolId.trim(),
      });

      const msg =
        res.message ||
        "If an account exists with the provided details, a password reset OTP has been sent.";
      setInfoMessage(msg);
      setOtp("");
      setCooldownSeconds(30);

      toast({
        title: "OTP Sent",
        description: msg,
        variant: "success",
      });
    } catch (err) {
      const parsed = parseForgotPasswordError(err, "Unable to resend OTP right now.");
      setError(parsed.message);
      if (parsed.status === 429 && parsed.retryAfterSeconds) {
        setCooldownSeconds(parsed.retryAfterSeconds);
      }
      toast({
        title: parsed.status === 429 ? "Please Wait" : "Resend Failed",
        description: parsed.message,
        variant: "error",
      });
    } finally {
      setResending(false);
    }
  }

  // Step 2: Verify OTP
  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || resending) return;

    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setError("Please enter the 6-digit numeric OTP sent to your email.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await forgotPasswordService.verifyResetOtp({
        role,
        email: email.trim(),
        schoolId: schoolId.trim(),
        otp: cleanOtp,
      });

      const token = res.data?.resetToken;
      const expiresIn =
        typeof res.data?.expiresIn === "number" && res.data.expiresIn > 0
          ? res.data.expiresIn
          : 300;

      if (!token) {
        setError("OTP verification succeeded, but no reset token was returned. Please try again.");
        return;
      }

      const msg = res.message || "OTP verified successfully.";

      setResetToken(token);
      setTokenExpiresAt(Date.now() + expiresIn * 1000);
      setTokenRemainingSeconds(expiresIn);
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
      setInfoMessage(msg);
      setStep("reset");

      toast({
        title: "OTP Verified",
        description: msg,
        variant: "success",
      });
    } catch (err) {
      const parsed = parseForgotPasswordError(err, "Invalid or expired OTP.");
      setError(parsed.message);
      toast({
        title: "Verification Failed",
        description: parsed.message,
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  // Step 3: Reset Password
  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    if (!resetToken || tokenRemainingSeconds <= 0) {
      setError("Reset token has expired. Please verify OTP again.");
      return;
    }

    if (!newPassword) {
      setError("Please enter a new password.");
      return;
    }

    if (!confirmPassword) {
      setError("Please confirm your new password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const submittedEmail = email.trim();
      const submittedUiRole = toUiRole(role);

      const res = await forgotPasswordService.resetPassword({
        role,
        email: submittedEmail,
        schoolId: schoolId.trim(),
        resetToken,
        newPassword,
        confirmPassword,
      });

      const msg = res.message || "Password reset successfully.";

      toast({
        title: "Password Reset",
        description: msg,
        variant: "success",
      });

      handleExitToLogin(submittedUiRole, submittedEmail);
    } catch (err) {
      const parsed = parseForgotPasswordError(err, "Failed to reset password.");
      setError(parsed.message);
      toast({
        title: "Reset Failed",
        description: parsed.message,
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const activeRoleLabel = ROLE_OPTIONS.find((r) => r.apiRole === role)?.label || "Admin";
  const stepIndex = step === "request" ? 1 : step === "verify" ? 2 : 3;
  const isTokenExpired = step === "reset" && tokenRemainingSeconds <= 0;

  return (
    <div>
      {/* Back to Login header action */}
      <button
        type="button"
        onClick={() => handleExitToLogin()}
        disabled={submitting || resending}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-royal-600 hover:text-royal-700 hover:underline disabled:opacity-50"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Login
      </button>

      <h1 className="font-display text-2xl font-bold text-navy-900">
        {step === "request"
          ? "Forgot Password"
          : step === "verify"
          ? "Verify OTP"
          : "Reset Password"}
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        {step === "request"
          ? "Enter your account role, email, and School ID to receive a 6-digit OTP."
          : step === "verify"
          ? "Enter the 6-digit verification code sent to your registered email."
          : "Create a strong new password for your Spy Campus account."}
      </p>

      {/* Step Progress Indicator */}
      <div className="mt-5 grid grid-cols-3 gap-1.5 sm:gap-2">
        {[
          { num: 1, label: "Request OTP" },
          { num: 2, label: "Verify OTP" },
          { num: 3, label: "New Password" },
        ].map((item) => {
          const isCompleted = stepIndex > item.num;
          const isCurrent = stepIndex === item.num;
          return (
            <div
              key={item.num}
              className={cn(
                "flex items-center justify-center sm:justify-start gap-1 rounded-lg border px-2 py-1.5 text-[10px] sm:gap-1.5 sm:px-2.5 sm:text-[11px] font-semibold transition-colors",
                isCurrent
                  ? "border-royal-300 bg-royal-50 text-royal-700"
                  : isCompleted
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-navy-100 bg-white text-slate-400"
              )}
            >
              <span
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                  isCurrent
                    ? "bg-royal-600 text-white"
                    : isCompleted
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-500"
                )}
              >
                {isCompleted ? "✓" : item.num}
              </span>
              <span className="truncate">{item.label}</span>
            </div>
          );
        })}
      </div>

      {/* STEP 1: REQUEST OTP */}
      {step === "request" && (
        <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
          <div className="sr-only" aria-hidden="true">
            <label htmlFor="fp-website">Website</label>
            <input
              id="fp-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Select Role
            </Label>
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-navy-50 p-1.5">
              {ROLE_OPTIONS.map((r) => (
                <button
                  key={r.apiRole}
                  type="button"
                  onClick={() => {
                    setRole(r.apiRole);
                    setError(null);
                  }}
                  disabled={submitting}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-lg py-2.5 text-xs font-semibold transition-all",
                    role === r.apiRole
                      ? "bg-white text-navy-800 shadow-[var(--shadow-card)] ring-1 ring-navy-100"
                      : "text-slate-500 hover:text-navy-700"
                  )}
                >
                  <r.icon className={cn("h-4.5 w-4.5", role === r.apiRole && "text-royal-600")} />
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fp-email">Email Address</Label>
            <Input
              id="fp-email"
              type="email"
              placeholder="name@school.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              autoComplete="email"
              disabled={submitting}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fp-school-id">School ID</Label>
            <Input
              id="fp-school-id"
              type="text"
              placeholder="e.g. SCH000001"
              value={schoolId}
              onChange={(e) => {
                setSchoolId(e.target.value);
                if (error) setError(null);
              }}
              disabled={submitting}
              required
            />
          </div>

          {error && (
            <p className="rounded-lg bg-error-50 px-3 py-2 text-xs font-medium text-error-600">
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full gap-2"
            disabled={submitting || cooldownSeconds > 0}
          >
            {submitting ? (
              <>
                <RotateCw className="h-4 w-4 animate-spin" />
                Sending OTP…
              </>
            ) : cooldownSeconds > 0 ? (
              `Please wait (${cooldownSeconds}s)`
            ) : (
              <>
                <Mail className="h-4 w-4" />
                Send Reset OTP ({activeRoleLabel})
              </>
            )}
          </Button>
        </form>
      )}

      {/* STEP 2: VERIFY OTP */}
      {step === "verify" && (
        <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
          {/* Account Context Summary */}
          <div className="rounded-xl border border-navy-100 bg-navy-50/60 p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-navy-900 truncate">{email}</span>
              <button
                type="button"
                onClick={() => {
                  setStep("request");
                  setOtp("");
                  setError(null);
                }}
                disabled={submitting || resending}
                className="shrink-0 font-semibold text-royal-600 hover:underline disabled:opacity-50"
              >
                Edit
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Role: <span className="font-semibold text-navy-800">{activeRoleLabel}</span> &bull;{" "}
              School ID: <span className="font-mono font-semibold text-navy-800">{schoolId}</span>
            </p>
          </div>

          {infoMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{infoMessage}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="fp-otp">6-Digit OTP</Label>
            <Input
              id="fp-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={otp}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 6);
                setOtp(digitsOnly);
                if (error) setError(null);
              }}
              disabled={submitting || resending}
              className="text-center font-mono text-lg font-bold tracking-[0.45em]"
              required
            />
            <p className="text-[11px] text-slate-400">
              Enter the 6-digit numeric code sent to your email.
            </p>
          </div>

          {error && (
            <p className="rounded-lg bg-error-50 px-3 py-2 text-xs font-medium text-error-600">
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full gap-2"
            disabled={submitting || resending || otp.length !== 6}
          >
            {submitting ? (
              <>
                <RotateCw className="h-4 w-4 animate-spin" />
                Verifying OTP…
              </>
            ) : (
              "Verify OTP"
            )}
          </Button>

          <div className="flex items-center justify-between pt-1 text-xs">
            <span className="text-slate-500">Didn&apos;t receive the code?</span>
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={resending || submitting || cooldownSeconds > 0}
              className="font-semibold text-royal-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
            >
              {resending
                ? "Resending…"
                : cooldownSeconds > 0
                ? `Resend OTP in ${cooldownSeconds}s`
                : "Resend OTP"}
            </button>
          </div>
        </form>
      )}

      {/* STEP 3: RESET PASSWORD */}
      {step === "reset" && (
        <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
          {/* Verified Status & Expiry Countdown */}
          <div className="flex items-center justify-between rounded-xl border border-navy-100 bg-navy-50/60 px-3 py-2.5 text-xs">
            <div className="min-w-0">
              <p className="truncate font-semibold text-navy-900">{email}</p>
              <p className="text-[11px] text-slate-500">
                {activeRoleLabel} &bull; {schoolId}
              </p>
            </div>
            <div
              className={cn(
                "flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-mono text-[11px] font-semibold",
                isTokenExpired
                  ? "bg-error-50 text-error-600"
                  : "bg-emerald-50 text-emerald-700"
              )}
            >
              <Clock className="h-3 w-3" />
              <span>{isTokenExpired ? "Expired" : formatCountdown(tokenRemainingSeconds)}</span>
            </div>
          </div>

          {infoMessage && !error && (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2.5 text-xs text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>{infoMessage}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="fp-new-password">New Password</Label>
            <div className="relative">
              <Input
                id="fp-new-password"
                type={showNewPassword ? "text" : "password"}
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (error) setError(null);
                }}
                autoComplete="new-password"
                disabled={submitting || isTokenExpired}
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((s) => !s)}
                className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-600 hover:bg-navy-50 hover:text-navy-800"
                aria-label={showNewPassword ? "Hide new password" : "Show new password"}
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="fp-confirm-password">Confirm Password</Label>
            <div className="relative">
              <Input
                id="fp-confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError(null);
                }}
                autoComplete="new-password"
                disabled={submitting || isTokenExpired}
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((s) => !s)}
                className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-600 hover:bg-navy-50 hover:text-navy-800"
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-error-50 px-3 py-2 text-xs font-medium text-error-600 space-y-1.5">
              <p>{error}</p>
              {(isTokenExpired ||
                error.toLowerCase().includes("token") ||
                error.toLowerCase().includes("expired") ||
                error.toLowerCase().includes("already been used")) && (
                <button
                  type="button"
                  onClick={() => {
                    clearFlowState();
                    setStep("request");
                  }}
                  className="font-semibold text-royal-600 hover:underline"
                >
                  Request a new OTP
                </button>
              )}
            </div>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full gap-2"
            disabled={submitting || isTokenExpired}
          >
            {submitting ? (
              <>
                <RotateCw className="h-4 w-4 animate-spin" />
                Resetting Password…
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" />
                Reset Password
              </>
            )}
          </Button>
        </form>
      )}
    </div>
  );
}

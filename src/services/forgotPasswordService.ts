import { apiClient, type ApiEnvelope } from "@/services/api/client";

export type ForgotPasswordRole = "ADMIN" | "TEACHER" | "STUDENT";

export interface ForgotPasswordPayload {
  role: ForgotPasswordRole;
  email: string;
  schoolId: string;
}

export interface VerifyResetOtpPayload {
  role: ForgotPasswordRole;
  email: string;
  schoolId: string;
  otp: string;
}

export interface VerifyResetOtpResponseData {
  resetToken: string;
  expiresIn: number;
}

export interface ResetPasswordPayload {
  role: ForgotPasswordRole;
  email: string;
  schoolId: string;
  resetToken: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ForgotPasswordApiError {
  status?: number;
  message: string;
  retryAfterSeconds?: number;
}

/**
 * Extracts a safe user-facing error message and optional cooldown duration
 * without exposing sensitive fields.
 */
export function parseForgotPasswordError(err: unknown, fallbackMessage: string): ForgotPasswordApiError {
  const axiosErr = err as {
    response?: {
      status?: number;
      headers?: Record<string, string | undefined>;
      data?: {
        message?: string;
        error?: string;
        data?: { retryAfter?: number; retryAfterSeconds?: number } | null;
      };
    };
    message?: string;
  };

  const status = axiosErr?.response?.status;
  const backendMessage =
    axiosErr?.response?.data?.message ||
    axiosErr?.response?.data?.error ||
    (!axiosErr?.response
      ? "Network error. Please check your connection and try again."
      : axiosErr?.message) ||
    fallbackMessage;

  let retryAfterSeconds: number | undefined;
  if (status === 429) {
    const headerVal = axiosErr?.response?.headers?.["retry-after"];
    const bodyVal =
      axiosErr?.response?.data?.data?.retryAfterSeconds ??
      axiosErr?.response?.data?.data?.retryAfter;
    const parsedHeader = headerVal ? Number(headerVal) : NaN;
    if (typeof bodyVal === "number" && Number.isFinite(bodyVal) && bodyVal > 0) {
      retryAfterSeconds = Math.ceil(bodyVal);
    } else if (Number.isFinite(parsedHeader) && parsedHeader > 0) {
      retryAfterSeconds = Math.ceil(parsedHeader);
    } else {
      retryAfterSeconds = 30;
    }
  }

  return {
    status,
    message: backendMessage,
    retryAfterSeconds,
  };
}

/**
 * Step 1: Request a password reset OTP for Admin, Teacher, or Student.
 * Public endpoint: POST /api/auth/forgot-password (Authorization header omitted).
 */
export async function forgotPassword(
  payload: ForgotPasswordPayload
): Promise<ApiEnvelope<null>> {
  const res = await apiClient.post<ApiEnvelope<null>>("/auth/forgot-password", {
    role: payload.role,
    email: payload.email.trim(),
    schoolId: payload.schoolId.trim(),
  });

  if (res.data && res.data.success === false) {
    throw new Error(res.data.message || "Unable to send password reset OTP.");
  }

  return res.data;
}

/**
 * Step 2: Verify the 6-digit password reset OTP and receive a short-lived resetToken.
 * Public endpoint: POST /api/auth/verify-reset-otp (Authorization header omitted).
 */
export async function verifyResetOtp(
  payload: VerifyResetOtpPayload
): Promise<ApiEnvelope<VerifyResetOtpResponseData>> {
  const res = await apiClient.post<ApiEnvelope<VerifyResetOtpResponseData>>(
    "/auth/verify-reset-otp",
    {
      role: payload.role,
      email: payload.email.trim(),
      schoolId: payload.schoolId.trim(),
      otp: payload.otp.trim(),
    }
  );

  if (res.data && res.data.success === false) {
    throw new Error(res.data.message || "OTP verification failed.");
  }

  return res.data;
}

/**
 * Step 3: Reset password using the short-lived resetToken from Step 2.
 * Public endpoint: POST /api/auth/reset-password (Authorization header omitted).
 */
export async function resetPassword(
  payload: ResetPasswordPayload
): Promise<ApiEnvelope<null>> {
  const res = await apiClient.post<ApiEnvelope<null>>("/auth/reset-password", {
    role: payload.role,
    email: payload.email.trim(),
    schoolId: payload.schoolId.trim(),
    resetToken: payload.resetToken,
    newPassword: payload.newPassword,
    confirmPassword: payload.confirmPassword,
  });

  if (res.data && res.data.success === false) {
    throw new Error(res.data.message || "Failed to reset password.");
  }

  return res.data;
}

export const forgotPasswordService = {
  forgotPassword,
  verifyResetOtp,
  resetPassword,
};

import axios from "axios";

/**
 * Central Axios instance. Point VITE_API_BASE_URL at a real REST backend
 * to switch every service module below from mock data to live data —
 * no UI or component changes required.
 */
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
const resolvedBaseUrl = rawBaseUrl
  ? rawBaseUrl.trim().replace(/;+$/, "").replace(/\/+$/, "")
  : "/api";

export const apiClient = axios.create({
  baseURL: resolvedBaseUrl,
  headers: {
    "Content-Type": "application/json",
    // Required when the backend is exposed through an ngrok free-tier tunnel —
    // without this header ngrok serves an HTML interstitial warning page
    // instead of forwarding the request, which breaks JSON parsing.
    "ngrok-skip-browser-warning": "true",
  },
});

/** Backend response envelope: { success, message, data, timestamp }. */
export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

const ADMIN_TOKEN_KEY = "erp_admin_token";
const TEACHER_TOKEN_KEY = "erp_teacher_token";
const STUDENT_TOKEN_KEY = "erp_student_token";
const LEGACY_TOKEN_KEY = "erp_token";

const ADMIN_SCHOOL_ID_KEY = "erp_admin_school_id";
const TEACHER_SCHOOL_ID_KEY = "erp_teacher_school_id";
const STUDENT_SCHOOL_ID_KEY = "erp_student_school_id";
const TEACHER_ID_KEY = "erp_teacher_id";
const STUDENT_ID_KEY = "erp_student_id";
const STUDENT_NAME_KEY = "erp_student_name";
const LEGACY_SCHOOL_ID_KEY = "erp_school_id";

/** Admin Token & School ID helpers */
export function getAdminToken(): string | null {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY);
}

export function setAdminToken(token: string): void {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
  localStorage.setItem(LEGACY_TOKEN_KEY, token);
}

export function removeAdminToken(): void {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
}

export function getAdminSchoolId(): string | null {
  return localStorage.getItem(ADMIN_SCHOOL_ID_KEY) || localStorage.getItem(LEGACY_SCHOOL_ID_KEY);
}

export function setAdminSchoolId(schoolId: string): void {
  localStorage.setItem(ADMIN_SCHOOL_ID_KEY, schoolId);
  localStorage.setItem(LEGACY_SCHOOL_ID_KEY, schoolId);
}

export function removeAdminSchoolId(): void {
  localStorage.removeItem(ADMIN_SCHOOL_ID_KEY);
  localStorage.removeItem(LEGACY_SCHOOL_ID_KEY);
}

export function removeAdminSession(): void {
  removeAdminToken();
  removeAdminSchoolId();
}

/** Teacher Token, School ID & Teacher ID helpers */
export function getTeacherToken(): string | null {
  const direct =
    localStorage.getItem(TEACHER_TOKEN_KEY) ||
    localStorage.getItem("teacher_token") ||
    localStorage.getItem(LEGACY_TOKEN_KEY) ||
    localStorage.getItem("token");
  if (direct) return direct;
  try {
    const u = localStorage.getItem("erp_user");
    if (u) {
      const parsed = JSON.parse(u);
      return parsed.token || parsed.authToken || null;
    }
  } catch {}
  return null;
}

export function setTeacherToken(token: string): void {
  localStorage.setItem(TEACHER_TOKEN_KEY, token);
}

export function removeTeacherToken(): void {
  localStorage.removeItem(TEACHER_TOKEN_KEY);
}

export function getTeacherSchoolId(): string | null {
  const direct =
    localStorage.getItem(TEACHER_SCHOOL_ID_KEY) ||
    localStorage.getItem(LEGACY_SCHOOL_ID_KEY) ||
    localStorage.getItem("teacher_school_id") ||
    localStorage.getItem("schoolId");
  if (direct) return direct;
  try {
    const u = localStorage.getItem("erp_user");
    if (u) {
      const parsed = JSON.parse(u);
      return parsed.schoolId || null;
    }
  } catch {}
  return null;
}

export function setTeacherSchoolId(schoolId: string): void {
  localStorage.setItem(TEACHER_SCHOOL_ID_KEY, schoolId);
}

export function removeTeacherSchoolId(): void {
  localStorage.removeItem(TEACHER_SCHOOL_ID_KEY);
}

export function getTeacherId(): string | null {
  const direct =
    localStorage.getItem(TEACHER_ID_KEY) ||
    localStorage.getItem("teacher_id") ||
    localStorage.getItem("erp_user_id");
  if (direct) return direct;
  try {
    const u = localStorage.getItem("erp_user");
    if (u) {
      const parsed = JSON.parse(u);
      return parsed.teacherId || parsed.id || null;
    }
  } catch {}
  return null;
}

export function setTeacherId(teacherId: string): void {
  localStorage.setItem(TEACHER_ID_KEY, teacherId);
}

export function removeTeacherId(): void {
  localStorage.removeItem(TEACHER_ID_KEY);
}

export function removeTeacherSession(): void {
  removeTeacherToken();
  removeTeacherSchoolId();
  removeTeacherId();
}

/** Student Token, School ID, Student ID & Student Name helpers */
export function getStudentToken(): string | null {
  return localStorage.getItem(STUDENT_TOKEN_KEY);
}

export function setStudentToken(token: string): void {
  localStorage.setItem(STUDENT_TOKEN_KEY, token);
}

export function removeStudentToken(): void {
  localStorage.removeItem(STUDENT_TOKEN_KEY);
}

export function getStudentSchoolId(): string | null {
  return localStorage.getItem(STUDENT_SCHOOL_ID_KEY);
}

export function setStudentSchoolId(schoolId: string): void {
  localStorage.setItem(STUDENT_SCHOOL_ID_KEY, schoolId);
}

export function removeStudentSchoolId(): void {
  localStorage.removeItem(STUDENT_SCHOOL_ID_KEY);
}

export function getStudentId(): string | null {
  return localStorage.getItem(STUDENT_ID_KEY);
}

export function setStudentId(studentId: string): void {
  localStorage.setItem(STUDENT_ID_KEY, studentId);
}

export function removeStudentId(): void {
  localStorage.removeItem(STUDENT_ID_KEY);
}

export function getStudentName(): string | null {
  return localStorage.getItem(STUDENT_NAME_KEY);
}

export function setStudentName(studentName: string): void {
  localStorage.setItem(STUDENT_NAME_KEY, studentName);
}

export function removeStudentName(): void {
  localStorage.removeItem(STUDENT_NAME_KEY);
}

export function removeStudentSession(): void {
  removeStudentToken();
  removeStudentSchoolId();
  removeStudentId();
  removeStudentName();
}

/** Shared backward-compatible helpers */
export function getToken(): string | null {
  return getAdminToken() || getTeacherToken() || getStudentToken();
}

export function setToken(token: string): void {
  setAdminToken(token);
}

export function removeToken(): void {
  removeAdminToken();
}

export function getSchoolId(): string | null {
  return getAdminSchoolId() || getTeacherSchoolId() || getStudentSchoolId();
}

export function setSchoolId(schoolId: string): void {
  setAdminSchoolId(schoolId);
}

export function removeSchoolId(): void {
  removeAdminSchoolId();
}

/**
 * Strict role-aware Axios interceptor.
 * - /admin/* and /auth/* strictly send Authorization: Bearer <ADMIN_TOKEN>
 * - /teacher/* strictly sends Authorization: Bearer <TEACHER_TOKEN>
/**
 * Public authentication endpoints that MUST NOT receive an Authorization Bearer header.
 * Sending an expired/previous JWT to login endpoints causes backend
 * JwtAuthenticationFilter to fail with 403 Forbidden / ExpiredJwtException.
 */
export function isPublicAuthEndpoint(url?: string): boolean {
  if (!url) return false;
  const path = url
    .replace(/^https?:\/\/[^/]+/i, "")
    .split("?")[0]
    .split("#")[0]
    .replace(/\/+$/, "")
    .toLowerCase();

  return (
    path === "/auth/login" ||
    path === "/api/auth/login" ||
    path === "auth/login" ||
    path === "api/auth/login" ||
    path === "/teacher/auth/login" ||
    path === "/api/teacher/auth/login" ||
    path === "teacher/auth/login" ||
    path === "api/teacher/auth/login" ||
    path === "/student/auth/login" ||
    path === "/api/student/auth/login" ||
    path === "student/auth/login" ||
    path === "api/student/auth/login" ||
    path === "/auth/forgot-password" ||
    path === "/api/auth/forgot-password" ||
    path === "auth/forgot-password" ||
    path === "api/auth/forgot-password" ||
    path === "/auth/verify-reset-otp" ||
    path === "/api/auth/verify-reset-otp" ||
    path === "auth/verify-reset-otp" ||
    path === "api/auth/verify-reset-otp" ||
    path === "/auth/reset-password" ||
    path === "/api/auth/reset-password" ||
    path === "auth/reset-password" ||
    path === "api/auth/reset-password" ||
    path.endsWith("/auth/login") ||
    path.endsWith("/auth/register") ||
    path.endsWith("/auth/forgot-password") ||
    path.endsWith("/auth/verify-reset-otp") ||
    path.endsWith("/auth/reset-password")
  );
}

function formatBearer(token: string): string {
  const trimmed = token.trim();
  return trimmed.startsWith("Bearer ") ? trimmed : `Bearer ${trimmed}`;
}

apiClient.interceptors.request.use((config) => {
  const url = config.url ?? "";

  // 1. NEVER send Authorization header on login or public auth requests
  if (isPublicAuthEndpoint(url)) {
    if (config.headers) {
      delete config.headers.Authorization;
      delete config.headers["authorization"];
    }
    return config;
  }

  if (config.headers.Authorization) {
    return config;
  }

  if (url.startsWith("/admin") || url.startsWith("/api/admin") || (url.startsWith("/auth/") && !url.includes("/login"))) {
    const adminToken = getAdminToken() || getTeacherToken() || getStudentToken();
    if (adminToken) {
      config.headers.Authorization = formatBearer(adminToken);
    }
  } else if (url.startsWith("/teacher") || url.startsWith("/api/teacher")) {
    const teacherToken = getTeacherToken() || getAdminToken() || getStudentToken();
    if (teacherToken) {
      config.headers.Authorization = formatBearer(teacherToken);
    }
  } else if (url.startsWith("/student") || url.startsWith("/api/student")) {
    const studentToken = getStudentToken() || getTeacherToken() || getAdminToken();
    if (studentToken) {
      config.headers.Authorization = formatBearer(studentToken);
    }
  } else {
    try {
      const storedUser = localStorage.getItem("erp_user");
      if (storedUser) {
        const u = JSON.parse(storedUser);
        if (u.role === "student") {
          const sToken = getStudentToken() || getTeacherToken() || getAdminToken();
          if (sToken) config.headers.Authorization = formatBearer(sToken);
        } else if (u.role === "teacher") {
          const tToken = getTeacherToken() || getAdminToken() || getStudentToken();
          if (tToken) config.headers.Authorization = formatBearer(tToken);
        } else {
          const aToken = getAdminToken() || getTeacherToken() || getStudentToken();
          if (aToken) config.headers.Authorization = formatBearer(aToken);
        }
      }
    } catch {
      const fallbackToken = getAdminToken() || getTeacherToken() || getStudentToken();
      if (fallbackToken) {
        config.headers.Authorization = formatBearer(fallbackToken);
      }
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url ?? "";
      if (!isPublicAuthEndpoint(url)) {
        if (url.startsWith("/student") || url.startsWith("/api/student")) {
          removeStudentSession();
        } else if (url.startsWith("/teacher") || url.startsWith("/api/teacher")) {
          removeTeacherSession();
        } else if (url.startsWith("/admin") || url.startsWith("/api/admin") || url.startsWith("/auth")) {
          removeAdminSession();
        }
      }
    }
    return Promise.reject(error);
  }
);

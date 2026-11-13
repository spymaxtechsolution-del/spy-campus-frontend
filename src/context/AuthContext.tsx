import * as React from "react";
import type { AuthUser, Role } from "@/types";
import * as authApi from "@/services/api/auth";
import { getAdminProfile } from "@/services/api/admin";
import {
  teacherLogin,
  getTeacherProfile,
  teacherLogout,
} from "@/services/api/teacher";
import {
  studentLogin,
  getStudentProfile,
  studentLogout,
} from "@/services/api/student";
import {
  setToken,
  setSchoolId,
  removeToken,
  setAdminToken,
  setAdminSchoolId,
  removeAdminSession,
  setTeacherToken,
  setTeacherSchoolId,
  setTeacherId,
  removeTeacherSession,
  setStudentToken,
  setStudentSchoolId,
  setStudentId,
  setStudentName,
  removeStudentSession,
} from "@/services/api/client";

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (role: Role, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);
const STORAGE_KEY = "erp_user";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<AuthUser | null>(null);
  const [loading, setLoading] = React.useState(true);

  const refreshProfile = React.useCallback(async () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return;
    try {
      const current: AuthUser = JSON.parse(stored);
      if (current.role === "admin") {
        const profileRes = await getAdminProfile();
        if (profileRes.data?.success && profileRes.data?.data) {
          const p = profileRes.data.data;
          const updated: AuthUser = {
            ...current,
            id: p.schoolId || current.id,
            schoolId: p.schoolId || current.schoolId,
            name: p.adminfullname || current.name,
            email: p.primaryemail || current.email,
          };
          setUser(updated);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        }
      } else if (current.role === "teacher") {
        const schoolId = current.schoolId || localStorage.getItem("erp_teacher_school_id") || "";
        if (schoolId) {
          const profileRes = await getTeacherProfile(schoolId);
          if (profileRes.data?.success && profileRes.data?.data) {
            const p = profileRes.data.data;
            const updated: AuthUser = {
              ...current,
              id: p.teacherId || current.id,
              teacherId: p.teacherId || current.teacherId,
              schoolId: p.schoolId || current.schoolId,
              name: p.name || current.name,
              email: p.email || current.email,
            };
            setUser(updated);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
          }
        }
      } else if (current.role === "student") {
        const profileRes = await getStudentProfile();
        if (profileRes.data?.success && profileRes.data?.data) {
          const p = profileRes.data.data;
          const updated: AuthUser = {
            ...current,
            id: p.studentId || current.id,
            studentId: p.studentId || current.studentId,
            name: p.studentName || current.name,
            email: p.email || current.email,
          };
          setUser(updated);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        }
      }
    } catch {
      // Non-fatal background refresh
    }
  }, []);

  React.useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setUser(JSON.parse(stored));
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoading(false);
    refreshProfile();
  }, [refreshProfile]);

  const login = React.useCallback(async (role: Role, email: string, password: string) => {
    if (role === "admin") {
      try {
        const res = await authApi.login(email, password);
        const envelope = res.data;
        if (!envelope.success) {
          return { ok: false, error: envelope.message || "Invalid email or password." };
        }

        const { token, schoolId } = envelope.data;
        setAdminToken(token);
        setAdminSchoolId(schoolId);
        setToken(token);
        setSchoolId(schoolId);

        // Populate the admin identity shown in the header/sidebar from the real profile.
        let authUser: AuthUser = { id: schoolId, schoolId, name: email, email, role: "admin" };
        try {
          const profileRes = await getAdminProfile();
          if (profileRes.data.success) {
            const p = profileRes.data.data;
            authUser = { id: p.schoolId, schoolId: p.schoolId, name: p.adminfullname, email: p.primaryemail, role: "admin" };
          }
        } catch {
          // Non-fatal: login already succeeded, keep the fallback identity above.
        }

        setUser(authUser);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(authUser));
        return { ok: true };
      } catch (err: any) {
        const message = err?.response?.data?.message || "Unable to reach the server. Please try again.";
        return { ok: false, error: message };
      }
    }

    if (role === "teacher") {
      try {
        const res = await teacherLogin(email, password);
        const envelope = res.data;
        if (!envelope.success) {
          return { ok: false, error: envelope.message || "Invalid email or password." };
        }

        const { token, schoolId, teacherId } = envelope.data;
        setTeacherToken(token);
        setTeacherSchoolId(schoolId);
        setTeacherId(teacherId);

        let authUser: AuthUser = {
          id: teacherId,
          teacherId,
          schoolId,
          name: email,
          email,
          role: "teacher",
        };

        try {
          const profileRes = await getTeacherProfile(schoolId);
          if (profileRes.data.success && profileRes.data.data) {
            const p = profileRes.data.data;
            authUser = {
              id: p.teacherId,
              teacherId: p.teacherId,
              schoolId: p.schoolId,
              name: p.name,
              email: p.email,
              role: "teacher",
            };
          }
        } catch {
          // Non-fatal: keep fallback identity
        }

        setUser(authUser);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(authUser));
        return { ok: true };
      } catch (err: any) {
        const message = err?.response?.data?.message || "Unable to reach the server. Please try again.";
        return { ok: false, error: message };
      }
    }

    if (role === "student") {
      try {
        const res = await studentLogin(email, password, "STUDENT");
        const envelope = res.data;
        if (!envelope.success) {
          return { ok: false, error: envelope.message || "Invalid credentials." };
        }

        const { token, schoolId, studentId, studentName } = envelope.data;
        setStudentToken(token);
        setStudentSchoolId(schoolId);
        setStudentId(studentId);
        setStudentName(studentName);

        let authUser: AuthUser = {
          id: studentId,
          studentId,
          schoolId,
          name: studentName || email,
          email,
          role: "student",
        };

        try {
          const profileRes = await getStudentProfile();
          if (profileRes.data.success && profileRes.data.data) {
            const p = profileRes.data.data;
            authUser = {
              id: p.studentId,
              studentId: p.studentId,
              schoolId,
              name: p.studentName || studentName || email,
              email: p.email || email,
              role: "student",
            };
          }
        } catch {
          // Non-fatal: keep fallback identity
        }

        setUser(authUser);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(authUser));
        return { ok: true };
      } catch (err: any) {
        const message = err?.response?.data?.message || "Unable to reach the server. Please try again.";
        return { ok: false, error: message };
      }
    }

    return { ok: false, error: "Invalid role selected." };
  }, []);

  const logout = React.useCallback(async () => {
    const currentRole = user?.role;

    if (currentRole === "student") {
      try {
        await studentLogout();
      } catch {
        // Best-effort: still clear the local student session if server call fails or token expired
      }
      setUser(null);
      localStorage.removeItem(STORAGE_KEY);
      removeStudentSession();
      return;
    }

    if (currentRole === "teacher") {
      try {
        await teacherLogout();
      } catch {
        // Best-effort: still clear the local teacher session if server call fails or token expired
      }
      setUser(null);
      localStorage.removeItem(STORAGE_KEY);
      removeTeacherSession();
      return;
    }

    if (currentRole === "admin") {
      try {
        await authApi.logout();
      } catch {
        // Best-effort: still clear the local session even if the server call fails
      }
      setUser(null);
      localStorage.removeItem(STORAGE_KEY);
      removeAdminSession();
      return;
    }

    // fallback
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
    removeToken();
  }, [user]);

  return <AuthContext.Provider value={{ user, loading, login, logout, refreshProfile }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

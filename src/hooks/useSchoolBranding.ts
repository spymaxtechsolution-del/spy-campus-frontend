import * as React from "react";
import type { Role } from "@/types";
import { getStudentProfile, getStudentSchoolLogoBlob } from "@/services/api/student";
import { getTeacherProfile, getTeacherSchoolLogoBlob } from "@/services/api/teacher";
import {
  getStudentToken,
  getTeacherToken,
  getStudentSchoolId,
  getTeacherSchoolId,
  getSchoolId,
} from "@/services/api/client";
import { useAuth } from "@/context/AuthContext";
import { useAdminLogo } from "@/hooks/useAdminLogo";

export interface SchoolBranding {
  schoolName: string;
  schoolId: string | null;
  logoUrl: string | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

// In-memory cache to deduplicate API calls across components (e.g. Sidebar + Profile Page)
interface CachedBranding {
  schoolName: string;
  schoolId: string | null;
  blobUrl: string | null;
  blob: Blob | null;
  timestamp: number;
}

const brandingCache: Record<string, CachedBranding> = {};
const inFlightRequests: Record<string, Promise<CachedBranding> | null> = {};

export function invalidateSchoolBranding(role?: Role) {
  if (role) {
    if (brandingCache[role]?.blobUrl) {
      URL.revokeObjectURL(brandingCache[role].blobUrl!);
    }
    delete brandingCache[role];
    delete inFlightRequests[role];
  } else {
    Object.keys(brandingCache).forEach((r) => {
      if (brandingCache[r]?.blobUrl) {
        URL.revokeObjectURL(brandingCache[r].blobUrl!);
      }
    });
    Object.keys(brandingCache).forEach((k) => delete brandingCache[k]);
    Object.keys(inFlightRequests).forEach((k) => delete inFlightRequests[k]);
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("school-branding-updated"));
  }
}

export function useSchoolBranding(roleOverride?: Role): SchoolBranding {
  const { user } = useAuth();
  const role: Role = roleOverride || user?.role || "admin";
  const { logoUrl: adminLogoUrl } = useAdminLogo(undefined, role === "admin");

  const storageKey = `erp_${role}_school_name`;
  const initialName = React.useMemo(() => {
    if (role === "admin") return "Spy Campus";
    try {
      return localStorage.getItem(storageKey) || "School Portal";
    } catch {
      return "School Portal";
    }
  }, [role, storageKey]);

  const [schoolName, setSchoolName] = React.useState<string>(initialName);
  const [schoolId, setSchoolId] = React.useState<string | null>(() => {
    if (role === "student") return user?.schoolId || getStudentSchoolId();
    if (role === "teacher") return user?.schoolId || getTeacherSchoolId() || getSchoolId();
    return user?.schoolId || null;
  });
  const [logoUrl, setLogoUrl] = React.useState<string | null>(() => {
    if (role === "admin") return adminLogoUrl;
    return brandingCache[role]?.blobUrl || null;
  });
  const [isLoading, setIsLoading] = React.useState<boolean>(!brandingCache[role]);
  const [error, setError] = React.useState<string | null>(null);

  const fetchBranding = React.useCallback(async (): Promise<CachedBranding> => {
    if (role === "admin") {
      return {
        schoolName: "Spy Campus",
        schoolId: user?.schoolId || null,
        blobUrl: adminLogoUrl,
        blob: null,
        timestamp: Date.now(),
      };
    }

    if (role === "student") {
      const token = getStudentToken();
      if (!token) {
        return {
          schoolName: "School Portal",
          schoolId: null,
          blobUrl: null,
          blob: null,
          timestamp: Date.now(),
        };
      }

      // 1. Fetch Student Profile
      const profileRes = await getStudentProfile();
      const pData = profileRes.data?.data;
      const sName = pData?.schoolName?.trim() || initialName || "School Portal";
      const sId = pData?.schoolId || user?.schoolId || getStudentSchoolId() || "";

      // 2. Fetch Student School Logo
      let blobUrl: string | null = null;
      let logoBlob: Blob | null = null;

      if (sId) {
        try {
          const logoRes = await getStudentSchoolLogoBlob(sId);
          if (logoRes.data && logoRes.data.size > 0 && !logoRes.data.type?.includes("json")) {
            logoBlob = logoRes.data;
            blobUrl = URL.createObjectURL(logoBlob);
          }
        } catch (err) {
          // Gracefully fallback if image is missing on server
          console.debug("Student school logo fetch failed:", err);
        }
      }

      try {
        localStorage.setItem(storageKey, sName);
      } catch {}

      return {
        schoolName: sName,
        schoolId: sId || null,
        blobUrl,
        blob: logoBlob,
        timestamp: Date.now(),
      };
    }

    if (role === "teacher") {
      const token = getTeacherToken();
      if (!token) {
        return {
          schoolName: "School Portal",
          schoolId: null,
          blobUrl: null,
          blob: null,
          timestamp: Date.now(),
        };
      }

      const sId = user?.schoolId || getTeacherSchoolId() || getSchoolId() || "";
      let sName = initialName || "School Portal";
      let blobUrl: string | null = null;
      let logoBlob: Blob | null = null;

      if (sId) {
        try {
          const profileRes = await getTeacherProfile(sId);
          if (profileRes.data?.data?.schoolName) {
            sName = profileRes.data.data.schoolName.trim();
          }
        } catch (err) {
          console.debug("Teacher profile fetch failed:", err);
        }

        try {
          const logoRes = await getTeacherSchoolLogoBlob(sId);
          if (logoRes.data && logoRes.data.size > 0 && !logoRes.data.type?.includes("json")) {
            logoBlob = logoRes.data;
            blobUrl = URL.createObjectURL(logoBlob);
          }
        } catch (err) {
          console.debug("Teacher school logo fetch failed:", err);
        }
      }

      try {
        localStorage.setItem(storageKey, sName);
      } catch {}

      return {
        schoolName: sName,
        schoolId: sId || null,
        blobUrl,
        blob: logoBlob,
        timestamp: Date.now(),
      };
    }

    return {
      schoolName: "Spy Campus",
      schoolId: null,
      blobUrl: null,
      blob: null,
      timestamp: Date.now(),
    };
  }, [role, user?.schoolId, adminLogoUrl, initialName, storageKey]);

  const loadData = React.useCallback(async (force = false) => {
    if (role === "admin") {
      setLogoUrl(adminLogoUrl);
      setIsLoading(false);
      return;
    }

    // Cache hit check (within 5 minutes unless forced)
    const cached = brandingCache[role];
    if (!force && cached && Date.now() - cached.timestamp < 5 * 60 * 1000) {
      setSchoolName(cached.schoolName);
      setSchoolId(cached.schoolId);
      setLogoUrl(cached.blobUrl);
      setIsLoading(false);
      return;
    }

    // Deduplicate in-flight requests for the same role
    if (!inFlightRequests[role] || force) {
      inFlightRequests[role] = fetchBranding().finally(() => {
        inFlightRequests[role] = null;
      });
    }

    try {
      setIsLoading(true);
      setError(null);
      const result = await inFlightRequests[role]!;

      // If previous blobUrl in cache is different, clean it up
      if (brandingCache[role]?.blobUrl && brandingCache[role].blobUrl !== result.blobUrl) {
        URL.revokeObjectURL(brandingCache[role].blobUrl!);
      }

      brandingCache[role] = result;
      setSchoolName(result.schoolName);
      setSchoolId(result.schoolId);
      setLogoUrl(result.blobUrl);
    } catch (err: any) {
      console.error(`Failed to load school branding for ${role}:`, err);
      setError(err?.message || "Failed to load school branding.");
    } finally {
      setIsLoading(false);
    }
  }, [role, adminLogoUrl, fetchBranding]);

  React.useEffect(() => {
    loadData();

    const handleUpdate = () => {
      loadData(true);
    };

    window.addEventListener("school-branding-updated", handleUpdate);
    return () => {
      window.removeEventListener("school-branding-updated", handleUpdate);
    };
  }, [loadData]);

  // Keep adminLogoUrl synced for admin
  React.useEffect(() => {
    if (role === "admin") {
      setLogoUrl(adminLogoUrl);
    }
  }, [role, adminLogoUrl]);

  return {
    schoolName,
    schoolId,
    logoUrl: role === "admin" ? adminLogoUrl : logoUrl,
    isLoading,
    error,
    refetch: () => loadData(true),
  };
}

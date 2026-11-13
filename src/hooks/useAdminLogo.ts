import * as React from "react";
import { profileImageService, getAnySessionSchoolId } from "@/services/profileImage";
import { resolveAdminSchoolId } from "@/services/teachers";
import { getAdminSchoolId } from "@/services/api/client";

/**
 * Reusable hook to fetch the Admin Profile Image (School Logo) as a Blob URL.
 * Automatically cleans up the object URL on unmount.
 * Reactively re-fetches when "admin-logo-updated" event is dispatched.
 */
export function useAdminLogo(schoolIdProp?: string, enabled: boolean = true) {
  const [logoUrl, setLogoUrl] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [refreshKey, setRefreshKey] = React.useState<number>(0);

  React.useEffect(() => {
    const handleUpdate = () => {
      setRefreshKey((k) => k + 1);
    };
    window.addEventListener("admin-logo-updated", handleUpdate);
    return () => {
      window.removeEventListener("admin-logo-updated", handleUpdate);
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;

    if (!enabled) {
      setLogoUrl(null);
      setIsLoading(false);
      return;
    }

    (async () => {
      try {
        setIsLoading(true);
        const sId = schoolIdProp || getAnySessionSchoolId() || (await resolveAdminSchoolId());
        if (!sId) {
          if (!cancelled) setLogoUrl(null);
          return;
        }
        const blob = await profileImageService.getAdminImageBlob(sId);
        if (cancelled) return;
        if (blob) {
          const url = URL.createObjectURL(blob);
          setLogoUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
        } else {
          setLogoUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return null;
          });
        }
      } catch {
        if (!cancelled) setLogoUrl(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      setLogoUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, [schoolIdProp, enabled, refreshKey]);

  return { logoUrl, isLoading };
}

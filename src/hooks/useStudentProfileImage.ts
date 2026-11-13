import * as React from "react";
import { profileImageService } from "@/services/profileImage";
import { getStudentSchoolId, getStudentId, getSchoolId } from "@/services/api/client";
import { resolveStudentSchoolId, resolveStudentId } from "@/services/attendance";

/**
 * Reusable hook to fetch the Student Profile Image as a Blob Object URL.
 * Automatically cleans up the object URL on unmount.
 * Reactively re-fetches when "student-photo-updated" event is dispatched.
 */
export function useStudentProfileImage(
  studentIdProp?: string,
  schoolIdProp?: string,
  enabled: boolean = true
) {
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [refreshKey, setRefreshKey] = React.useState<number>(0);

  React.useEffect(() => {
    const handleUpdate = () => {
      setRefreshKey((k) => k + 1);
    };
    window.addEventListener("student-photo-updated", handleUpdate);
    return () => {
      window.removeEventListener("student-photo-updated", handleUpdate);
    };
  }, []);

  React.useEffect(() => {
    let cancelled = false;

    if (!enabled) {
      setImageUrl(null);
      setIsLoading(false);
      return;
    }

    (async () => {
      try {
        setIsLoading(true);
        const sId =
          schoolIdProp ||
          getStudentSchoolId() ||
          getSchoolId() ||
          resolveStudentSchoolId();
        const stId =
          studentIdProp ||
          getStudentId() ||
          resolveStudentId();

        if (!sId || !stId) {
          if (!cancelled) setImageUrl(null);
          return;
        }

        const blob = await profileImageService.getStudentImageBlob(sId, stId);
        if (cancelled) return;

        if (blob) {
          const url = URL.createObjectURL(blob);
          setImageUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return url;
          });
        } else {
          setImageUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return null;
          });
        }
      } catch {
        if (!cancelled) setImageUrl(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      setImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, [studentIdProp, schoolIdProp, enabled, refreshKey]);

  return { imageUrl, isLoading };
}

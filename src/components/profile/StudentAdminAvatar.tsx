import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { RotateCw } from "lucide-react";
import { profileImageService } from "@/services/profileImage";
import { initials } from "@/lib/utils";

interface StudentAdminAvatarProps {
  studentId: string;
  studentName?: string;
  schoolId?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function StudentAdminAvatar({
  studentId,
  studentName = "Student",
  schoolId,
  className = "h-20 w-20 text-xl",
  style,
}: StudentAdminAvatarProps) {
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);

  React.useEffect(() => {
    let cancelled = false;

    if (!studentId) {
      setIsLoading(false);
      setImageUrl(null);
      return;
    }

    setIsLoading(true);
    profileImageService
      .getAdminStudentImageBlob(studentId, schoolId)
      .then((blob) => {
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
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn(`Could not load student image for ${studentId}:`, err);
        setImageUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
      setImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, [studentId, schoolId]);

  return (
    <Avatar style={style} className={`border-2 border-white shadow-sm overflow-hidden bg-navy-100 ${className}`}>
      {isLoading ? (
        <div className="flex h-full w-full items-center justify-center text-royal-600">
          <RotateCw className="h-5 w-5 animate-spin" />
        </div>
      ) : imageUrl ? (
        <AvatarImage
          src={imageUrl}
          alt={studentName}
          className="h-full w-full object-cover"
        />
      ) : (
        <AvatarFallback className="bg-royal-600 text-white font-bold">
          {initials(studentName)}
        </AvatarFallback>
      )}
    </Avatar>
  );
}

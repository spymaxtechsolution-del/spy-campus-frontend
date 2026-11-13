import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { RotateCw, User } from "lucide-react";
import { initials } from "@/lib/utils";
import { useStudentProfileImage } from "@/hooks/useStudentProfileImage";

interface StudentAvatarProps {
  studentId?: string;
  studentName?: string;
  schoolId?: string;
  className?: string;
  fallbackClassName?: string;
  style?: React.CSSProperties;
}

export function StudentAvatar({
  studentId,
  studentName = "Student",
  schoolId,
  className = "h-11 w-11 rounded-xl",
  fallbackClassName = "bg-royal-600 text-white font-bold",
  style,
}: StudentAvatarProps) {
  const { imageUrl, isLoading } = useStudentProfileImage(studentId, schoolId);

  return (
    <Avatar
      style={style}
      className={`border border-navy-100 shadow-xs overflow-hidden bg-navy-100 ${className}`}
    >
      {isLoading ? (
        <div className="flex h-full w-full items-center justify-center text-royal-600">
          <RotateCw className="h-4 w-4 animate-spin" />
        </div>
      ) : imageUrl ? (
        <AvatarImage
          src={imageUrl}
          alt={studentName}
          className="h-full w-full object-cover"
        />
      ) : (
        <AvatarFallback className={fallbackClassName}>
          {initials(studentName) || <User className="h-4 w-4" />}
        </AvatarFallback>
      )}
    </Avatar>
  );
}

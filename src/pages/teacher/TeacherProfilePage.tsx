import * as React from "react";
import {
  Mail,
  Phone,
  MapPin,
  GraduationCap,
  Calendar,
  BadgeCheck,
  User,
  Building2,
  BookOpen,
  School,
  Briefcase,
  Award,
} from "lucide-react";
import { PageHeader } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { initials, formatDate } from "@/lib/utils";
import {
  getTeacherProfile,
  getTeacherSchoolLogoBlob,
  type TeacherProfileResponseData,
} from "@/services/api/teacher";
import { getTeacherSchoolId, getSchoolId } from "@/services/api/client";
import { useToast } from "@/components/ui/toast";
import spyCampusLogo from "@/assets/spy-campus-logo.jpg";

export default function TeacherProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = React.useState<TeacherProfileResponseData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [schoolLogoUrl, setSchoolLogoUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    document.title = "Teacher Profile | Spy Campus";
  }, []);

  // Fetch Teacher Profile from Real API
  React.useEffect(() => {
    let isMounted = true;
    const schoolId = user?.schoolId || getTeacherSchoolId() || getSchoolId();

    if (!schoolId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    getTeacherProfile(schoolId)
      .then((res) => {
        if (!isMounted) return;
        if (res.data?.success && res.data?.data) {
          setProfile(res.data.data);
        } else {
          toast({
            title: "Notice",
            description: res.data?.message || "Could not retrieve teacher profile.",
            variant: "warning",
          });
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        const msg = err?.response?.data?.message || err?.message || "Failed to load teacher profile.";
        console.error("Teacher profile API error:", err);
        toast({ title: "Error", description: msg, variant: "error" });
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [user, toast]);

  // Fetch Teacher School Logo from GET /api/teacher/profile/image?schoolId={schoolId}
  React.useEffect(() => {
    let isMounted = true;
    let createdUrl: string | null = null;
    const sId = profile?.schoolId || user?.schoolId || getTeacherSchoolId() || getSchoolId();

    if (sId) {
      getTeacherSchoolLogoBlob(sId)
        .then((res) => {
          if (!isMounted) return;
          if (res.data && res.data.size > 0 && !res.data.type?.includes("json")) {
            createdUrl = URL.createObjectURL(res.data);
            setSchoolLogoUrl((prev) => {
              if (prev) URL.revokeObjectURL(prev);
              return createdUrl;
            });
          }
        })
        .catch((err) => {
          console.debug("Teacher school logo fetch error (using fallback):", err);
        });
    }

    return () => {
      isMounted = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [profile?.schoolId, user?.schoolId]);

  if (loading) {
    return (
      <div className="space-y-5">
        <PageHeader title="My Profile" description="Your personal and professional information." />
        <Card className="p-6">
          <div className="flex items-center gap-5">
            <Skeleton className="h-14 w-14 rounded-xl" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-6 w-56" />
              <Skeleton className="h-4 w-36" />
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-5">
            <Skeleton className="h-20 w-20 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-64" />
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card className="p-6"><Skeleton className="h-40 w-full" /></Card>
          <Card className="p-6"><Skeleton className="h-40 w-full" /></Card>
        </div>
      </div>
    );
  }

  // Helper to display "Not Available" for empty fields
  const renderValue = (val: any): string => {
    if (val === null || val === undefined) return "Not Available";
    const s = String(val).trim();
    if (s === "" || s === "—" || s === "-" || s.toLowerCase() === "null") return "Not Available";
    return s;
  };

  const schoolName = renderValue(profile?.schoolName || "Spy Campus Institution");
  const schoolIdDisplay = renderValue(profile?.schoolId || user?.schoolId || getTeacherSchoolId() || getSchoolId());
  const name = profile?.name || user?.name || "Teacher";
  const teacherId = renderValue(profile?.teacherId || user?.teacherId);
  const subject = renderValue(profile?.subject);
  const assignedClass = renderValue(
    Array.isArray(profile?.assignClass)
      ? profile?.assignClass.join(", ")
      : profile?.assignClass
  );
  const qualification = renderValue(profile?.qualification);
  const experienceYears = profile?.experience !== undefined && profile?.experience !== null
    ? `${profile.experience} years`
    : "Not Available";
  const joiningDate = profile?.joiningDate ? formatDate(profile.joiningDate) : "Not Available";

  const dob = profile?.dateOfBirth || profile?.dob
    ? formatDate(profile.dateOfBirth || profile.dob || "")
    : "Not Available";
  const email = renderValue(profile?.email || user?.email);
  const phone = renderValue(profile?.phone);
  const address = renderValue(profile?.address);
  const status = profile?.status || "Active Faculty";

  const assignedClassesList = profile?.assignClass
    ? Array.isArray(profile.assignClass)
      ? profile.assignClass
      : [profile.assignClass]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Official teacher credentials, institution details, and professional information."
      />

      {/* TEACHER OVERVIEW CARD */}
      <Card className="shadow-card">
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <Avatar className="h-20 w-20 text-xl ring-2 ring-navy-100 bg-navy-900 text-white">
            <AvatarFallback>{initials(name)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-xl font-bold text-navy-900">{name}</h2>
              <Badge variant="success" dot>{status}</Badge>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              {subject} Teacher &bull; ID: {teacherId} &bull; Class {assignedClass}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-navy-500" /> {email}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-navy-500" /> {phone}
              </span>
              <span className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-navy-500" /> {address}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SECTIONS GRID */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* SECTION B: PROFESSIONAL INFORMATION */}
        <Card className="shadow-card">
          <CardHeader className="border-b border-navy-50 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-navy-900">
              <GraduationCap className="h-4 w-4 text-royal-600" /> Professional Information
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-2">
            <InfoItem icon={User} label="Teacher Name" value={name} />
            <InfoItem icon={BadgeCheck} label="Teacher ID" value={teacherId} />
            <InfoItem icon={BookOpen} label="Subject" value={subject} />
            <InfoItem icon={School} label="Assigned Class" value={assignedClass} />
            <InfoItem icon={Award} label="Qualification" value={qualification} />
            <InfoItem icon={Briefcase} label="Experience" value={experienceYears} />
            <div className="sm:col-span-2">
              <InfoItem icon={Calendar} label="Joining Date" value={joiningDate} />
            </div>
          </CardContent>
        </Card>

        {/* SECTION C: PERSONAL & INSTITUTIONAL INFORMATION */}
        <Card className="shadow-card">
          <CardHeader className="border-b border-navy-50 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-navy-900">
              <User className="h-4 w-4 text-royal-600" /> Personal & Institutional Information
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-2">
            <InfoItem icon={School} label="School Name" value={schoolName} />
            <InfoItem icon={Building2} label="School ID" value={schoolIdDisplay} />
            <InfoItem icon={Calendar} label="Date of Birth" value={dob} />
            <InfoItem icon={Mail} label="Email Address" value={email} />
            <div className="sm:col-span-2">
              <InfoItem icon={Phone} label="Phone Number" value={phone} />
            </div>
            <div className="sm:col-span-2">
              <InfoItem icon={MapPin} label="Residential Address" value={address} />
            </div>
          </CardContent>
        </Card>

        {/* ASSIGNED CLASSES */}
        <Card className="shadow-card lg:col-span-2">
          <CardHeader className="border-b border-navy-50 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-navy-900">
              <School className="h-4 w-4 text-royal-600" /> Assigned Academic Classes
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              {assignedClassesList.length > 0 ? (
                assignedClassesList.map((c) => (
                  <Badge key={c} variant="sky" className="px-3 py-1 text-xs font-semibold">
                    Class {c}
                  </Badge>
                ))
              ) : (
                <span className="text-xs italic text-slate-400">Not Available</span>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon?: React.ElementType;
  label: string;
  value: string;
}) {
  const isAvailable = value !== "Not Available";
  return (
    <div>
      <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {Icon && <Icon className="h-3 w-3 text-slate-400" />} {label}
      </p>
      <p className={`mt-0.5 font-medium ${isAvailable ? "text-navy-900" : "italic text-slate-400"}`}>
        {value}
      </p>
    </div>
  );
}

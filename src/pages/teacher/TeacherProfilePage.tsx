import * as React from "react";
import { Mail, Phone, MapPin, GraduationCap, Calendar, BadgeCheck, User, Building2 } from "lucide-react";
import { PageHeader } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { initials, formatDate } from "@/lib/utils";
import { getTeacherProfile, type TeacherProfileResponseData } from "@/services/api/teacher";
import { getTeacherSchoolId, getSchoolId } from "@/services/api/client";
import { useToast } from "@/components/ui/toast";

export default function TeacherProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = React.useState<TeacherProfileResponseData | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const schoolId = user?.schoolId || getTeacherSchoolId() || getSchoolId();
    if (!schoolId) {
      setLoading(false);
      return;
    }

    getTeacherProfile(schoolId)
      .then((res) => {
        if (res.data.success && res.data.data) {
          setProfile(res.data.data);
        } else {
          toast({
            title: "Error",
            description: res.data.message || "Failed to load teacher profile.",
            variant: "error",
          });
        }
      })
      .catch((err) => {
        const msg = err?.response?.data?.message || err?.message || "Failed to load teacher profile.";
        toast({ title: "Error", description: msg, variant: "error" });
      })
      .finally(() => {
        setLoading(false);
      });
  }, [user, toast]);

  if (loading) {
    return (
      <div>
        <PageHeader title="My Profile" description="Your personal and professional information." />
        <Card className="mb-5 p-6">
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
          <Card className="p-6">
            <Skeleton className="h-32 w-full" />
          </Card>
          <Card className="p-6">
            <Skeleton className="h-32 w-full" />
          </Card>
        </div>
      </div>
    );
  }

  const name = profile?.name || user?.name || "Teacher";
  const subject = profile?.subject || "Subject";
  const teacherId = profile?.teacherId || user?.teacherId || "—";
  const email = profile?.email || user?.email || "—";
  const phone = profile?.phone || "—";
  const address = profile?.address || "—";
  const qualification = profile?.qualification || "—";
  const experienceYears = profile?.experience !== undefined ? `${profile.experience} years` : "—";
  const joiningDate = profile?.joiningDate ? formatDate(profile.joiningDate) : "—";
  const dob = profile?.dateOfBirth || profile?.dob ? formatDate(profile.dateOfBirth || profile.dob || "") : "—";
  const gender = profile?.gender || "—";
  const schoolIdDisplay = profile?.schoolId || user?.schoolId || "—";
  const assignedClasses = profile?.assignClass
    ? Array.isArray(profile.assignClass)
      ? profile.assignClass
      : [profile.assignClass]
    : [];
  const status = profile?.status || "Active";

  return (
    <div>
      <PageHeader title="My Profile" description="Your personal and professional information." />

      <Card className="mb-5">
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <Avatar className="h-20 w-20 text-xl"><AvatarFallback>{initials(name)}</AvatarFallback></Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl font-bold text-navy-900">{name}</h2>
              <Badge variant="success" dot>{status}</Badge>
            </div>
            <p className="text-sm text-slate-500">{subject} Teacher · {teacherId}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
              <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-navy-400" /> {email}</span>
              <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-navy-400" /> {phone}</span>
              <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-navy-400" /> {address}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Professional Information</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 text-sm">
            <Info icon={GraduationCap} label="Qualification" value={qualification} />
            <Info icon={BadgeCheck} label="Experience" value={experienceYears} />
            <Info icon={Calendar} label="Joining Date" value={joiningDate} />
            <Info icon={Calendar} label="Date of Birth" value={dob} />
            <Info icon={User} label="Gender" value={gender} />
            <Info icon={Building2} label="School ID" value={schoolIdDisplay} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Assigned Classes</CardTitle></CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {assignedClasses.length > 0 ? (
              assignedClasses.map((c) => <Badge key={c} variant="sky">{c}</Badge>)
            ) : (
              <span className="text-xs text-slate-400">No classes assigned</span>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Info({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div>
      <p className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
        <Icon className="h-3 w-3" /> {label}
      </p>
      <p className="mt-0.5 font-medium text-navy-800">{value}</p>
    </div>
  );
}

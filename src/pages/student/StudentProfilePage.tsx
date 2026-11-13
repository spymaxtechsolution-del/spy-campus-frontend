import * as React from "react";
import { Mail, MapPin, Droplet, Cake, Users, Shield } from "lucide-react";
import { PageHeader } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { getStudentProfile, type StudentProfileData } from "@/services/api/student";
import {
  attendanceService,
  resolveStudentSchoolId,
  resolveStudentId,
  type StudentAttendanceData,
} from "@/services/attendance";
import { initials, formatDate } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import { ProfileImageManager } from "@/components/profile/ProfileImageManager";

export default function StudentProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = React.useState<StudentProfileData | null>(null);
  const [attendance, setAttendance] = React.useState<StudentAttendanceData | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let isMounted = true;
    getStudentProfile()
      .then((res) => {
        if (isMounted) {
          if (res.data.success && res.data.data) {
            setProfile(res.data.data);
          } else {
            toast({
              title: "Error",
              description: res.data.message || "Failed to load student profile.",
              variant: "error",
            });
          }
        }
      })
      .catch((err) => {
        if (isMounted) {
          const msg = err?.response?.data?.message || err?.message || "Failed to load student profile.";
          toast({ title: "Error", description: msg, variant: "error" });
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    const schoolId = user?.schoolId || resolveStudentSchoolId();
    const studentId = user?.studentId || resolveStudentId();
    if (schoolId && studentId) {
      attendanceService
        .getStudent(schoolId, studentId)
        .then((data) => {
          if (isMounted) setAttendance(data);
        })
        .catch(() => {});
    }

    return () => {
      isMounted = false;
    };
  }, [toast, user]);

  if (loading) {
    return (
      <div>
        <PageHeader title="My Profile" description="Your personal, academic and family details." />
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
            <Skeleton className="h-36 w-full" />
          </Card>
          <Card className="p-6">
            <Skeleton className="h-36 w-full" />
          </Card>
        </div>
      </div>
    );
  }

  const name = profile?.studentName || user?.name || "Student";
  const admissionNo = profile?.admissionNumber || profile?.studentId || user?.studentId || "—";
  const classSection = profile?.classSection || "—";
  const rollNo = profile?.rollNumber || "—";
  const email = profile?.email || user?.email || "—";
  const address = profile?.address || "—";
  const bloodGroup = profile?.bloodGroup || "—";
  const dob = profile?.dateOfBirth ? formatDate(profile.dateOfBirth) : "—";
  const fatherName = profile?.fatherName || "—";
  const motherName = profile?.motherName || "—";
  const fatherPhone = profile?.fatherMobile || profile?.phone || "—";
  const motherPhone = profile?.motherMobile || "—";
  const occupation = profile?.occupation || "—";
  const gender = profile?.gender || "—";
  const contactName = profile?.contactName || "—";
  const relationship = profile?.relationship || "—";
  const contactPhone = profile?.contactPhone || "—";
  const admissionDate = profile?.admissionDate ? formatDate(profile.admissionDate) : "—";
  const previousSchool = profile?.previousSchool || "—";
  const previousBoard = profile?.previousBoard || "—";

  return (
    <div>
      <PageHeader title="My Profile" description="Your personal, academic and family details." />

      <Card className="mb-5">
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <ProfileImageManager
            role="student"
            schoolId={user?.schoolId || resolveStudentSchoolId()}
            studentId={user?.studentId || resolveStudentId()}
            fallbackText={initials(name)}
            avatarClassName="h-20 w-20 text-xl"
          />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl font-bold text-navy-900">{name}</h2>
              <Badge variant="success" dot>Active</Badge>
              {attendance?.todayAttendance && (
                <Badge
                  variant={
                    attendance.todayAttendance === "PRESENT"
                      ? "success"
                      : attendance.todayAttendance === "ABSENT"
                      ? "error"
                      : "warning"
                  }
                >
                  Today: {attendance.todayAttendance}
                </Badge>
              )}
            </div>
            <p className="text-sm text-slate-500">{admissionNo} · Class {classSection} · Roll No. {rollNo}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-600">
              <span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5 text-navy-400" /> {email}</span>
              <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-navy-400" /> {address}</span>
              <span className="flex items-center gap-1.5"><Droplet className="h-3.5 w-3.5 text-navy-400" /> {bloodGroup}</span>
              <span className="flex items-center gap-1.5"><Cake className="h-3.5 w-3.5 text-navy-400" /> {dob}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Users className="h-4 w-4 text-royal-600" /> Parent Information</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 text-sm">
            <Info label="Father's Name" value={fatherName} />
            <Info label="Mother's Name" value={motherName} />
            <Info label="Father's Mobile" value={fatherPhone} />
            <Info label="Mother's Mobile" value={motherPhone} />
            <Info label="Occupation" value={occupation} />
            <Info label="Gender" value={gender} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Shield className="h-4 w-4 text-royal-600" /> Emergency Contact</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 text-sm">
            <Info label="Contact Name" value={contactName} />
            <Info label="Relationship" value={relationship} />
            <Info label="Phone" value={contactPhone} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Academic Information</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <Info label="Academic Year" value="2026-2027" />
            <Info label="Admission Date" value={admissionDate} />
            <Info label="Previous School" value={previousSchool} />
            <Info label="Previous Board" value={previousBoard} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-0.5 font-medium text-navy-800">{value}</p>
    </div>
  );
}

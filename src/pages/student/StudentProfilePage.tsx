import * as React from "react";
import {
  Mail,
  MapPin,
  Droplet,
  Cake,
  Users,
  Shield,
  School,
  BookOpen,
  Phone,
  User,
  Calendar,
  GraduationCap,
  Building,
} from "lucide-react";
import { PageHeader } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import {
  getStudentProfile,
  getStudentSchoolLogoBlob,
  type StudentProfileData,
} from "@/services/api/student";
import {
  attendanceService,
  resolveStudentSchoolId,
  resolveStudentId,
  type StudentAttendanceData,
} from "@/services/attendance";
import { initials, formatDate } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";
import { ProfileImageManager } from "@/components/profile/ProfileImageManager";
import spyCampusLogo from "@/assets/spy-campus-logo.jpg";

export default function StudentProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = React.useState<StudentProfileData | null>(null);
  const [attendance, setAttendance] = React.useState<StudentAttendanceData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [schoolLogoUrl, setSchoolLogoUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    document.title = "Student Profile | Spy Campus";
  }, []);

  // Fetch Student Profile from Real API
  React.useEffect(() => {
    let isMounted = true;
    setLoading(true);

    getStudentProfile()
      .then((res) => {
        if (!isMounted) return;
        if (res.data?.success && res.data?.data) {
          setProfile(res.data.data);
        } else {
          toast({
            title: "Notice",
            description: res.data?.message || "Could not retrieve student profile.",
            variant: "warning",
          });
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        const msg = err?.response?.data?.message || err?.message || "Failed to load student profile.";
        console.error("Student profile API error:", err);
        toast({ title: "Error", description: msg, variant: "error" });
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

  // Fetch Student School Logo from GET /api/student/profile/logo?schoolId={schoolId}
  React.useEffect(() => {
    let isMounted = true;
    let createdUrl: string | null = null;
    const sId = profile?.schoolId || user?.schoolId || resolveStudentSchoolId();

    if (sId) {
      getStudentSchoolLogoBlob(sId)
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
          console.debug("Student school logo fetch error (using fallback):", err);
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
        <PageHeader title="My Profile" description="Your personal, academic and family details." />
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
          <Card className="p-6"><Skeleton className="h-44 w-full" /></Card>
          <Card className="p-6"><Skeleton className="h-44 w-full" /></Card>
          <Card className="p-6 lg:col-span-2"><Skeleton className="h-44 w-full" /></Card>
        </div>
      </div>
    );
  }

  // Helper to display "Not Available" for empty values
  const renderValue = (val: any): string => {
    if (val === null || val === undefined) return "Not Available";
    const s = String(val).trim();
    if (s === "" || s === "—" || s === "-" || s.toLowerCase() === "null") return "Not Available";
    return s;
  };

  const schoolName = renderValue(profile?.schoolName || "Spy Campus Institution");
  const schoolId = renderValue(profile?.schoolId || user?.schoolId);
  const name = profile?.studentName || user?.name || "Student";
  const studentId = renderValue(profile?.studentId || user?.studentId);
  const admissionNo = renderValue(profile?.admissionNumber || profile?.studentId || user?.studentId);
  const classSection = renderValue(profile?.classSection);
  const rollNo = renderValue(profile?.rollNumber);
  const admissionDate = profile?.admissionDate ? formatDate(profile.admissionDate) : "Not Available";

  const email = renderValue(profile?.email || user?.email);
  const phone = renderValue(profile?.phone);
  const address = renderValue(profile?.address);
  const bloodGroup = renderValue(profile?.bloodGroup);
  const dob = profile?.dateOfBirth ? formatDate(profile.dateOfBirth) : "Not Available";

  const fatherName = renderValue(profile?.fatherName);
  const fatherMobile = renderValue(profile?.fatherMobile);
  const motherName = renderValue(profile?.motherName);
  const motherMobile = renderValue(profile?.motherMobile);
  const occupation = renderValue(profile?.occupation);

  const contactName = renderValue(profile?.contactName);
  const relationship = renderValue(profile?.relationship);
  const contactPhone = renderValue(profile?.contactPhone);

  const previousSchool = renderValue(profile?.previousSchool);
  const previousBoard = renderValue(profile?.previousBoard);

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Official academic profile, school details, and personal records."
      />

      {/* STUDENT PROFILE HEADER CARD */}
      <Card className="shadow-card">
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <ProfileImageManager
            role="student"
            schoolId={user?.schoolId || resolveStudentSchoolId()}
            studentId={user?.studentId || resolveStudentId()}
            fallbackText={initials(name)}
            avatarClassName="h-20 w-20 text-xl ring-2 ring-navy-100"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-xl font-bold text-navy-900">{name}</h2>
              <Badge variant="success" dot>Active Student</Badge>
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
            <p className="text-sm text-slate-500 mt-0.5">
              ID: {studentId} &bull; Class {classSection} &bull; Roll No: {rollNo}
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
        {/* SECTION B: STUDENT INFORMATION */}
        <Card className="shadow-card">
          <CardHeader className="border-b border-navy-50 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-navy-900">
              <GraduationCap className="h-4 w-4 text-royal-600" /> Student Information
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-2">
            <InfoItem label="Student Name" value={name} />
            <InfoItem label="Student ID" value={studentId} />
            <InfoItem label="Class & Section" value={classSection} />
            <InfoItem label="Roll Number" value={rollNo} />
            <InfoItem label="Admission Number" value={admissionNo} />
            <InfoItem label="Admission Date" value={admissionDate} />
          </CardContent>
        </Card>

        {/* SECTION C: PERSONAL INFORMATION */}
        <Card className="shadow-card">
          <CardHeader className="border-b border-navy-50 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-navy-900">
              <User className="h-4 w-4 text-royal-600" /> Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-2">
            <InfoItem label="Date of Birth" value={dob} />
            <InfoItem label="Blood Group" value={bloodGroup} />
            <InfoItem label="Email Address" value={email} />
            <InfoItem label="Phone Number" value={phone} />
            <div className="sm:col-span-2">
              <InfoItem label="Residential Address" value={address} />
            </div>
          </CardContent>
        </Card>

        {/* SECTION D: PARENT INFORMATION */}
        <Card className="shadow-card">
          <CardHeader className="border-b border-navy-50 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-navy-900">
              <Users className="h-4 w-4 text-royal-600" /> Parent Information
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-2">
            <InfoItem label="Father's Name" value={fatherName} />
            <InfoItem label="Father's Mobile" value={fatherMobile} />
            <InfoItem label="Mother's Name" value={motherName} />
            <InfoItem label="Mother's Mobile" value={motherMobile} />
            <div className="sm:col-span-2">
              <InfoItem label="Parent Occupation" value={occupation} />
            </div>
          </CardContent>
        </Card>

        {/* SECTION E: EMERGENCY CONTACT */}
        <Card className="shadow-card">
          <CardHeader className="border-b border-navy-50 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-navy-900">
              <Shield className="h-4 w-4 text-royal-600" /> Emergency Contact
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 p-5 text-sm sm:grid-cols-2">
            <InfoItem label="Contact Name" value={contactName} />
            <InfoItem label="Relationship" value={relationship} />
            <div className="sm:col-span-2">
              <InfoItem label="Contact Phone" value={contactPhone} />
            </div>
          </CardContent>
        </Card>

        {/* SECTION F: ACADEMIC & INSTITUTION INFORMATION */}
        <Card className="shadow-card lg:col-span-2">
          <CardHeader className="border-b border-navy-50 pb-3">
            <CardTitle className="flex items-center gap-2 text-base font-bold text-navy-900">
              <School className="h-4 w-4 text-royal-600" /> Academic & Institution Information
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-5 text-sm">
            <InfoItem label="School Name" value={schoolName} />
            <InfoItem label="School ID" value={schoolId} />
            <InfoItem label="Previous School" value={previousSchool} />
            <InfoItem label="Previous Board" value={previousBoard} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  const isAvailable = value !== "Not Available";
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-0.5 font-medium ${isAvailable ? "text-navy-900" : "italic text-slate-400"}`}>
        {value}
      </p>
    </div>
  );
}

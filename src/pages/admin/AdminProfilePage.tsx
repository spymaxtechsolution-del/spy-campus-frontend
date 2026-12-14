import * as React from "react";
import {
  ShieldCheck,
  Building2,
  Mail,
  Phone,
  Award,
  Calendar,
  BookOpen,
  School,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/shared/Shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { initials } from "@/lib/utils";
import { getAdminProfile, type AdminProfileResponseData } from "@/services/api/admin";
import { ProfileImageManager } from "@/components/profile/ProfileImageManager";

export default function AdminProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [profile, setProfile] = React.useState<AdminProfileResponseData | null>(null);
  const [loading, setLoading] = React.useState(true);

  // Load the real admin/school profile from the backend.
  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getAdminProfile();
        if (cancelled) return;
        if (res.data?.success && res.data?.data) {
          setProfile(res.data.data);
        } else {
          toast({
            title: "Error",
            description: res.data?.message || "Failed to load admin profile.",
            variant: "error",
          });
        }
      } catch (err: any) {
        if (!cancelled) {
          const msg = err?.response?.data?.message || err?.message || "Failed to load admin profile.";
          toast({ title: "Error", description: msg, variant: "error" });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [toast]);

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Admin Profile"
          description="Manage institutional identity, official school contact details, and CBSE affiliation credentials."
        />
        <Card className="p-6">
          <div className="flex items-center gap-5">
            <Skeleton className="h-24 w-24 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-64" />
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <Skeleton className="h-40 w-full" />
          </Card>
          <Card className="p-6">
            <Skeleton className="h-40 w-full" />
          </Card>
        </div>
      </div>
    );
  }

  const adminName = profile?.adminfullname || user?.name || "Administrator";
  const schoolName = profile?.schoolName || "School Administration";
  const email = profile?.primaryemail || user?.email || "—";
  const phone = profile?.contactphone || "—";
  const address = profile?.campusaddress || "—";
  const cbseAffiliationNumber = profile?.cbseaffiliationNo || "—";
  const schoolCode = profile?.schoolCode || "—";
  const affiliationBoard = profile?.affiliationboard || "Central Board of Secondary Education (CBSE)";
  const academicYear = profile?.academicYear || "2025 - 2026";
  const schoolId = profile?.schoolId || user?.schoolId || "—";

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <PageHeader
          title="Admin Profile"
          description="Institutional identity, official school contact details, and CBSE affiliation credentials."
        />
      </div>

      {/* Main Profile Hero Card */}
      <Card className="overflow-hidden border-navy-100 shadow-card">
        {/* Banner */}
        <div className="relative h-32 bg-gradient-to-r from-navy-900 via-royal-900 to-navy-800 p-6 text-white sm:h-36">
          <div
            className="pointer-events-none absolute inset-0 opacity-10"
            style={{
              backgroundImage: "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "20px 20px",
            }}
          />
          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-gold-300 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" /> CBSE Recognized Institution
            </span>
            {cbseAffiliationNumber !== "—" && (
              <span className="hidden font-mono text-xs text-navy-300 sm:inline-block">
                Affiliation: {cbseAffiliationNumber}
              </span>
            )}
          </div>
        </div>

        {/* Profile Info Header Content */}
        <CardContent className="relative px-6 pb-6 pt-0 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
            {/* Avatar & Profile Image Controls */}
            <div className="-mt-14 sm:-mt-16">
              <ProfileImageManager
                role="admin"
                schoolId={schoolId !== "—" ? schoolId : undefined}
                fallbackText={initials(adminName)}
                avatarClassName="h-24 w-24 sm:h-28 sm:w-28 text-2xl font-bold bg-royal-600 text-white"
              />
            </div>

            {/* Basic Info */}
            <div className="flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-2xl font-bold text-navy-900">
                  {adminName}
                </h2>
                <Badge variant="sky" className="gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-royal-600" />
                  Super Administrator
                </Badge>
                <Badge variant="success" dot>
                  Active
                </Badge>
              </div>
              <p className="text-sm font-semibold text-royal-600">
                {schoolName}
              </p>
              <p className="text-xs text-slate-500">
                Principal &amp; Head Administrator &bull; School ID: {schoolId}
              </p>
            </div>
          </div>

          {/* Contact Details Pill Bar */}
          <div className="mt-6 grid grid-cols-1 gap-3 border-t border-navy-100 pt-5 sm:grid-cols-3 text-xs">
            <div className="flex items-center gap-2.5 rounded-lg bg-navy-50/70 p-3 text-slate-700">
              <Mail className="h-4 w-4 text-royal-600 shrink-0" />
              <div className="min-w-0">
                <span className="text-[11px] text-slate-400 block">Official Email</span>
                <span className="font-medium truncate block">{email}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-lg bg-navy-50/70 p-3 text-slate-700">
              <Phone className="h-4 w-4 text-royal-600 shrink-0" />
              <div className="min-w-0">
                <span className="text-[11px] text-slate-400 block">Phone Number</span>
                <span className="font-medium truncate block">{phone}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-lg bg-navy-50/70 p-3 text-slate-700">
              <Award className="h-4 w-4 text-gold-600 shrink-0" />
              <div className="min-w-0">
                <span className="text-[11px] text-slate-400 block">CBSE Affiliation No</span>
                <span className="font-bold text-navy-900 font-mono truncate block">
                  {cbseAffiliationNumber}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Structured Details Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Card 1: Administrator Information */}
        <Card className="border-navy-100 shadow-sm">
          <CardHeader className="border-b border-navy-100 pb-3">
            <div className="flex items-center gap-2 text-royal-600">
              <ShieldCheck className="h-5 w-5" />
              <CardTitle className="text-base font-bold text-navy-900">
                Administrator Information
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between border-b border-navy-50 pb-2.5">
                <span className="text-xs text-slate-500 font-medium">Admin Full Name:</span>
                <span className="font-bold text-navy-900">{adminName}</span>
              </div>
              <div className="flex items-center justify-between border-b border-navy-50 pb-2.5">
                <span className="text-xs text-slate-500 font-medium">Designation / Role:</span>
                <span className="font-semibold text-navy-800">
                  Principal &amp; Head Administrator
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-navy-50 pb-2.5">
                <span className="text-xs text-slate-500 font-medium">Primary Email:</span>
                <span className="font-medium text-navy-900 font-mono text-xs">{email}</span>
              </div>
              <div className="flex items-center justify-between border-b border-navy-50 pb-2.5">
                <span className="text-xs text-slate-500 font-medium">Contact Phone:</span>
                <span className="font-semibold text-navy-900">{phone}</span>
              </div>
              <div className="flex items-center justify-between border-b border-navy-50 pb-2.5">
                <span className="text-xs text-slate-500 font-medium">Administrator School ID:</span>
                <Badge variant="gold" className="font-mono">
                  {schoolId}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">System Role &amp; Access:</span>
                <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  Full Root Privileges
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: School & CBSE Affiliation Information */}
        <Card className="border-navy-100 shadow-sm">
          <CardHeader className="border-b border-navy-100 pb-3">
            <div className="flex items-center gap-2 text-royal-600">
              <Building2 className="h-5 w-5" />
              <CardTitle className="text-base font-bold text-navy-900">
                School &amp; CBSE Affiliation
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between border-b border-navy-50 pb-2.5">
                <span className="text-xs text-slate-500 font-medium">School Name:</span>
                <span className="font-bold text-navy-900">{schoolName}</span>
              </div>
              <div className="flex items-center justify-between border-b border-navy-50 pb-2.5">
                <span className="text-xs text-slate-500 font-medium">CBSE Affiliation Number:</span>
                <span className="font-mono font-bold text-royal-700 bg-royal-50 px-2 py-0.5 rounded border border-royal-200 text-xs">
                  {cbseAffiliationNumber}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-navy-50 pb-2.5">
                <span className="text-xs text-slate-500 font-medium">Affiliation Board:</span>
                <span className="font-medium text-navy-800">
                  {affiliationBoard}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-navy-50 pb-2.5">
                <span className="text-xs text-slate-500 font-medium">School Code:</span>
                <span className="font-mono font-semibold text-navy-800">
                  {schoolCode}
                </span>
              </div>
              <div className="flex items-start justify-between gap-3 border-b border-navy-50 pb-2.5">
                <span className="text-xs text-slate-500 font-medium shrink-0">Campus Address:</span>
                <span className="font-medium text-navy-900 text-right max-w-[240px] min-w-0 break-words text-xs">
                  {address}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">Academic Year:</span>
                <Badge variant="sky">{academicYear}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Institutional Highlights Card */}
      <Card className="border-navy-100 bg-gradient-to-br from-white via-navy-50/20 to-white">
        <CardContent className="p-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-center">
            <div className="p-3">
              <School className="mx-auto h-6 w-6 text-royal-600 mb-1.5" />
              <p className="font-display text-xl font-bold text-navy-900">Nursery - 12th</p>
              <p className="text-xs text-slate-500">Comprehensive Grades</p>
            </div>
            <div className="p-3">
              <Award className="mx-auto h-6 w-6 text-gold-500 mb-1.5" />
              <p className="font-display text-xl font-bold text-navy-900">CBSE Affiliated</p>
              <p className="text-xs text-slate-500">Recognized Institution</p>
            </div>
            <div className="p-3">
              <Calendar className="mx-auto h-6 w-6 text-emerald-600 mb-1.5" />
              <p className="font-display text-xl font-bold text-navy-900">{academicYear}</p>
              <p className="text-xs text-slate-500">Current Academic Year</p>
            </div>
            <div className="p-3">
              <BookOpen className="mx-auto h-6 w-6 text-navy-700 mb-1.5" />
              <p className="font-display text-xl font-bold text-navy-900">CBSE Curriculum</p>
              <p className="text-xs text-slate-500">English Medium</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

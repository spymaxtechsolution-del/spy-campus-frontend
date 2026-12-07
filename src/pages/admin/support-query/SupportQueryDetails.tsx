import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  MessageSquare,
  RotateCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import {
  getAdminProfile,
  type AdminProfileResponseData,
} from "@/services/api/admin";
import {
  supportQueryService,
  parseSupportApiError,
  type SupportQueryItem,
} from "@/services/supportQueryService";
import { SupportPriorityBadge, SupportStatusBadge } from "./components/SupportBadges";
import { SupportConversation } from "./components/SupportConversation";
import { SupportReplyForm } from "./components/SupportReplyForm";
import { formatSupportDateTime } from "./utils";

export interface SupportQueryDetailsProps {
  queryId: string;
  onBack: () => void;
  onQueryRefreshed?: (query: SupportQueryItem) => void;
}

export function SupportQueryDetails({
  queryId,
  onBack,
  onQueryRefreshed,
}: SupportQueryDetailsProps) {
  const { toast } = useToast();

  const [query, setQuery] = React.useState<SupportQueryItem | null>(null);
  const [schoolProfile, setSchoolProfile] = React.useState<AdminProfileResponseData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadDetails = React.useCallback(
    async (isBackgroundRefresh = false) => {
      try {
        if (isBackgroundRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);

        const [detailsRes, profileRes] = await Promise.allSettled([
          supportQueryService.getSupportQueryDetails(queryId),
          getAdminProfile(),
        ]);

        if (detailsRes.status === "rejected") {
          throw detailsRes.reason;
        }

        const fetchedQuery = detailsRes.value;
        setQuery(fetchedQuery);
        if (onQueryRefreshed) {
          onQueryRefreshed(fetchedQuery);
        }

        if (
          profileRes.status === "fulfilled" &&
          profileRes.value.data?.success &&
          profileRes.value.data?.data
        ) {
          setSchoolProfile(profileRes.value.data.data);
        }
      } catch (err) {
        const parsed = parseSupportApiError(err, "Failed to load query details.");
        setError(parsed.message);
        toast({
          title: "Error Loading Query",
          description: parsed.message,
          variant: "error",
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [queryId, onQueryRefreshed, toast]
  );

  React.useEffect(() => {
    loadDetails(false);
  }, [loadDetails]);

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back to Queries
          </Button>
        </div>
        <Card className="p-6">
          <Skeleton className="mb-3 h-6 w-1/3" />
          <Skeleton className="mb-2 h-4 w-2/3" />
          <Skeleton className="h-24 w-full" />
        </Card>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card className="p-6">
            <Skeleton className="h-44 w-full" />
          </Card>
          <Card className="p-6">
            <Skeleton className="h-44 w-full" />
          </Card>
        </div>
      </div>
    );
  }

  if (error || !query) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5">
          <ArrowLeft className="h-4 w-4" />
          Back to Queries
        </Button>

        <Card className="p-8 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-error-50 text-error-600">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h3 className="font-display text-base font-bold text-navy-900">
            Could not load support query details
          </h3>
          <p className="mt-1 text-xs text-error-600">
            {error || "Support query not found."}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button variant="outline" size="sm" onClick={() => loadDetails(false)}>
              Retry
            </Button>
            <Button variant="primary" size="sm" onClick={onBack}>
              Return to List
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const normalizedStatus = (query.status || "PENDING").toUpperCase();
  const isResolved = normalizedStatus === "RESOLVED";

  // Resolve School Information from query DTO, nested school object, or authenticated admin profile
  const schoolName =
    query.schoolName ||
    query.school?.schoolName ||
    schoolProfile?.schoolName ||
    "—";
  const schoolId =
    query.schoolId ||
    query.school?.schoolId ||
    schoolProfile?.schoolId ||
    "—";
  const board =
    query.board ||
    query.affiliationBoard ||
    query.affiliationboard ||
    query.school?.board ||
    query.school?.affiliationBoard ||
    query.school?.affiliationboard ||
    schoolProfile?.affiliationboard ||
    "—";
  const affiliationNumber =
    query.affiliationNumber ||
    query.cbseAffiliationNo ||
    query.cbseaffiliationNo ||
    query.school?.affiliationNumber ||
    query.school?.cbseAffiliationNo ||
    query.school?.cbseaffiliationNo ||
    schoolProfile?.cbseaffiliationNo ||
    "—";
  const schoolCode =
    query.schoolCode ||
    query.school?.schoolCode ||
    schoolProfile?.schoolCode ||
    "—";
  const address =
    query.address ||
    query.campusAddress ||
    query.campusaddress ||
    query.school?.address ||
    query.school?.campusAddress ||
    query.school?.campusaddress ||
    schoolProfile?.campusaddress ||
    "—";
  const academicYear =
    query.academicYear ||
    query.school?.academicYear ||
    schoolProfile?.academicYear ||
    "—";

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5">
          <ArrowLeft className="h-4 w-4" />
          Back to Support Queries
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => loadDetails(true)}
          disabled={refreshing}
          className="gap-1.5 bg-white text-xs"
        >
          <RotateCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-royal-600" : ""}`} />
          <span>Refresh Details</span>
        </Button>
      </div>

      {/* Main Grid: Query Info & School Info */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Section A & C & D (Left 2 cols) */}
        <div className="space-y-6 lg:col-span-2">
          {/* A. Query Information + C. Support Status */}
          <Card className="border-navy-100 shadow-card">
            <CardHeader className="border-b border-navy-100 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-royal-700 bg-royal-50 px-2.5 py-0.5 rounded-md ring-1 ring-royal-200">
                      {query.queryId}
                    </span>
                    <SupportPriorityBadge priority={query.priority} />
                    <span className="inline-flex items-center rounded-md bg-navy-100/80 px-2 py-0.5 text-[11px] font-semibold text-navy-800">
                      {query.category}
                    </span>
                  </div>
                  <CardTitle className="pt-1 text-lg font-bold text-navy-900">
                    {query.subject}
                  </CardTitle>
                </div>

                {/* C. Read-only Support Status */}
                <div className="flex flex-col items-start sm:items-end gap-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Support Status
                  </span>
                  <SupportStatusBadge status={normalizedStatus} />
                </div>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-5">
              <div>
                <h4 className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <FileText className="h-3.5 w-3.5" />
                  Description
                </h4>
                <div className="rounded-xl border border-navy-100 bg-navy-50/30 p-4 text-sm leading-relaxed text-navy-900 whitespace-pre-wrap">
                  {query.description}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-navy-100 pt-4 text-xs sm:grid-cols-2">
                <div>
                  <span className="text-slate-400 font-medium block">Created Date</span>
                  <span className="mt-0.5 font-semibold text-navy-800 block">
                    {formatSupportDateTime(query.createdAt)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Updated Date</span>
                  <span className="mt-0.5 font-semibold text-navy-800 block">
                    {formatSupportDateTime(query.updatedAt || query.createdAt)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* D. Super Admin Resolution */}
          <Card
            className={
              query.resolution
                ? "border-emerald-200 bg-emerald-50/40 shadow-sm"
                : "border-navy-100 shadow-sm"
            }
          >
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm font-bold text-navy-900">
                {query.resolution ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Clock className="h-4 w-4 text-amber-500" />
                )}
                Super Admin Resolution
              </CardTitle>
            </CardHeader>
            <CardContent>
              {query.resolution ? (
                <p className="rounded-lg border border-emerald-200 bg-white p-3.5 text-sm leading-relaxed text-navy-900 whitespace-pre-wrap">
                  {query.resolution}
                </p>
              ) : (
                <p className="text-xs italic text-slate-600">
                  Your query is waiting for a response from Super Admin.
                </p>
              )}
            </CardContent>
          </Card>

          {/* E. Conversation History & Reply */}
          <Card className="border-navy-100 shadow-card">
            <CardHeader className="border-b border-navy-100 pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base font-bold text-navy-900">
                    <MessageSquare className="h-4 w-4 text-royal-600" />
                    Conversation History
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Official thread between School Admin and Super Admin support.
                  </CardDescription>
                </div>
                <span className="rounded-full bg-navy-100 px-2.5 py-0.5 text-xs font-semibold text-navy-800">
                  {(query.replies || []).length}{" "}
                  {(query.replies || []).length === 1 ? "Reply" : "Replies"}
                </span>
              </div>
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
              <SupportConversation replies={query.replies || []} />

              {isResolved ? (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-medium text-emerald-800">
                  <Lock className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    This query has been marked as <strong>RESOLVED</strong> by Super Admin. Replies are closed.
                  </span>
                </div>
              ) : (
                <SupportReplyForm
                  queryId={query.queryId}
                  onReplySent={() => loadDetails(true)}
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Section B. School Information (Right column) */}
        <div className="space-y-6">
          <Card className="border-navy-100 shadow-card">
            <CardHeader className="border-b border-navy-100 bg-navy-50/40 pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <Building2 className="h-4 w-4 text-royal-600" />
                School Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5 pt-4 text-xs">
              <DetailRow label="School Name" value={schoolName} />
              <DetailRow label="School ID" value={schoolId} mono />
              <DetailRow label="Board" value={board} />
              <DetailRow label="Affiliation Number" value={affiliationNumber} mono />
              <DetailRow label="School Code" value={schoolCode} mono />
              <DetailRow label="Address" value={address} />
              <DetailRow label="Academic Year" value={academicYear} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function DetailRow({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="border-b border-navy-50 pb-2.5 last:border-b-0 last:pb-0">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p
        className={`mt-0.5 font-medium text-navy-900 ${mono ? "font-mono" : ""}`}
      >
        {value}
      </p>
    </div>
  );
}

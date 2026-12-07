import * as React from "react";
import { LifeBuoy, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/Shared";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  supportQueryService,
  parseSupportApiError,
  type SupportQueryItem,
  type SupportQueryPageData,
} from "@/services/supportQueryService";
import {
  SupportQueryFilters,
  type SupportStatusFilter,
} from "./components/SupportQueryFilters";
import { SupportQueryTable } from "./components/SupportQueryTable";
import { SupportQueryForm } from "./components/SupportQueryForm";
import { SupportQueryDetails } from "./SupportQueryDetails";

const EMPTY_PAGE_DATA: SupportQueryPageData = {
  content: [],
  pageable: { pageNumber: 0, pageSize: 10 },
  totalElements: 0,
  totalPages: 0,
  first: true,
  last: true,
};

export default function SupportQueryPage() {
  const { toast } = useToast();

  // Listing filter & pagination state (0-indexed backend pagination)
  const [statusFilter, setStatusFilter] = React.useState<SupportStatusFilter>("ALL");
  const [page, setPage] = React.useState<number>(0);
  const [pageSize, setPageSize] = React.useState<number>(10);

  // Data state
  const [pageData, setPageData] = React.useState<SupportQueryPageData>(EMPTY_PAGE_DATA);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  // Create modal & Details view state
  const [createOpen, setCreateOpen] = React.useState<boolean>(false);
  const [selectedQueryId, setSelectedQueryId] = React.useState<string | null>(null);

  React.useEffect(() => {
    document.title = "Support & Query | Spy Campus";
  }, []);

  const fetchQueries = React.useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await supportQueryService.getMySupportQueries({
        status: statusFilter,
        page,
        size: pageSize,
      });
      setPageData(data);
    } catch (err) {
      const parsed = parseSupportApiError(err, "Failed to fetch support queries.");
      setError(parsed.message);
      setPageData(EMPTY_PAGE_DATA);
      toast({
        title: "Error Loading Queries",
        description: parsed.message,
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page, pageSize, toast]);

  React.useEffect(() => {
    fetchQueries();
  }, [fetchQueries]);

  const handleStatusChange = (nextStatus: SupportStatusFilter) => {
    setStatusFilter(nextStatus);
    setPage(0);
  };

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize);
    setPage(0);
  };

  const handleQueryCreated = () => {
    // If already on page 0 and compatible filter, re-fetch directly; otherwise reset filter/page to 0 so user sees it
    if (page !== 0) {
      setPage(0);
    } else if (statusFilter !== "ALL" && statusFilter !== "PENDING") {
      setStatusFilter("ALL");
    } else {
      fetchQueries();
    }
  };

  const handleQueryRefreshed = React.useCallback((updated: SupportQueryItem) => {
    setPageData((prev) => ({
      ...prev,
      content: prev.content.map((item) =>
        item.queryId === updated.queryId ? { ...item, ...updated } : item
      ),
    }));
  }, []);

  // Details view
  if (selectedQueryId) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Support Query Details"
          description="Review query status, school credentials, Super Admin resolution, and conversation history."
        />
        <SupportQueryDetails
          queryId={selectedQueryId}
          onBack={() => {
            setSelectedQueryId(null);
            fetchQueries();
          }}
          onQueryRefreshed={handleQueryRefreshed}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support & Query"
        description="Raise technical or operational support queries to Super Admin and track live resolutions."
        action={
          <Button
            type="button"
            variant="primary"
            onClick={() => setCreateOpen(true)}
            className="gap-2 font-semibold shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Create New Query</span>
          </Button>
        }
      />

      {/* Quick Info Summary Card */}
      <Card className="border-navy-100 shadow-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-navy-100 bg-white px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-white">
              <LifeBuoy className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-navy-900">
                My Support Queries
              </h3>
              <p className="text-xs text-slate-500">
                Total matching queries:{" "}
                <span className="font-semibold text-navy-800">{pageData.totalElements}</span>
              </p>
            </div>
          </div>
        </div>

        <SupportQueryFilters
          status={statusFilter}
          onStatusChange={handleStatusChange}
          pageSize={pageSize}
          onPageSizeChange={handlePageSizeChange}
          loading={loading}
          onRefresh={fetchQueries}
        />

        <CardContent className="p-0">
          <SupportQueryTable
            pageData={pageData}
            loading={loading}
            error={error}
            onRetry={fetchQueries}
            onPageChange={setPage}
            onViewDetails={(id) => setSelectedQueryId(id)}
            onCreateNew={() => setCreateOpen(true)}
          />
        </CardContent>
      </Card>

      {/* Create New Support Query Modal */}
      <SupportQueryForm
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={handleQueryCreated}
      />
    </div>
  );
}

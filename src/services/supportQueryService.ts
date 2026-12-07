import {
  apiClient,
  getAdminToken,
  type ApiEnvelope,
} from "@/services/api/client";

export type SupportQueryStatus = "PENDING" | "IN_PROGRESS" | "RESOLVED";
export type SupportQueryPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface SupportQueryReply {
  id?: string | number;
  replyId?: string;
  senderName?: string;
  senderRole?: "ADMIN" | "SUPER_ADMIN" | string;
  message: string;
  createdAt?: string;
  timestamp?: string;
}

export interface SupportQuerySchoolInfo {
  schoolId?: string;
  schoolName?: string;
  board?: string;
  affiliationBoard?: string;
  affiliationboard?: string;
  affiliationNumber?: string;
  cbseAffiliationNo?: string;
  cbseaffiliationNo?: string;
  schoolCode?: string;
  address?: string;
  campusAddress?: string;
  campusaddress?: string;
  academicYear?: string;
}

export interface SupportQueryItem {
  queryId: string;
  schoolId?: string;
  schoolName?: string;
  board?: string;
  affiliationBoard?: string;
  affiliationboard?: string;
  affiliationNumber?: string;
  cbseAffiliationNo?: string;
  cbseaffiliationNo?: string;
  schoolCode?: string;
  address?: string;
  campusAddress?: string;
  campusaddress?: string;
  academicYear?: string;
  school?: SupportQuerySchoolInfo | null;
  subject: string;
  category: string;
  priority: SupportQueryPriority | string;
  description: string;
  status: SupportQueryStatus | string;
  resolution: string | null;
  replies: SupportQueryReply[];
  createdAt: string;
  updatedAt?: string;
}

export interface SupportQueryPageData {
  content: SupportQueryItem[];
  pageable: {
    pageNumber: number;
    pageSize: number;
  };
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface CreateSupportQueryPayload {
  subject: string;
  category: string;
  priority: SupportQueryPriority;
  description: string;
}

export interface GetSupportQueriesParams {
  status?: SupportQueryStatus | "ALL" | string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface ParsedSupportError {
  status?: number;
  message: string;
}

function getStrictAdminAuthHeaders(): Record<string, string> {
  const token = getAdminToken();
  if (!token) {
    throw new Error("Admin authentication required. Please sign in as Admin.");
  }
  const cleaned = token.trim().replace(/^Bearer\s+/i, "");
  return {
    Authorization: `Bearer ${cleaned}`,
  };
}

export function parseSupportApiError(err: unknown, fallback: string): ParsedSupportError {
  const axiosErr = err as {
    response?: {
      status?: number;
      data?: {
        message?: string;
        error?: string;
      };
    };
    message?: string;
  };

  const status = axiosErr?.response?.status;
  if (status === 401) {
    return {
      status,
      message:
        axiosErr?.response?.data?.message ||
        "Your Admin session has expired or is unauthorized. Please log in again.",
    };
  }
  if (status === 403) {
    return {
      status,
      message:
        axiosErr?.response?.data?.message ||
        "Access denied. You do not have Admin permission for this action.",
    };
  }
  if (status === 404) {
    return {
      status,
      message:
        axiosErr?.response?.data?.message || "Support query could not be found.",
    };
  }
  if (status && status >= 500) {
    return {
      status,
      message:
        axiosErr?.response?.data?.message ||
        "Internal server error occurred. Please try again later.",
    };
  }

  return {
    status,
    message:
      axiosErr?.response?.data?.message ||
      axiosErr?.response?.data?.error ||
      (!axiosErr?.response
        ? "Network error. Please verify your connection and try again."
        : axiosErr?.message) ||
      fallback,
  };
}

/**
 * POST /api/admin/support/queries
 * Requires Admin Bearer Token. Never sends schoolId or adminId manually.
 */
export async function createSupportQuery(
  requestData: CreateSupportQueryPayload
): Promise<{ data: SupportQueryItem; message: string }> {
  const res = await apiClient.post<ApiEnvelope<SupportQueryItem>>(
    "/admin/support/queries",
    {
      subject: requestData.subject.trim(),
      category: requestData.category,
      priority: requestData.priority,
      description: requestData.description.trim(),
    },
    {
      headers: getStrictAdminAuthHeaders(),
    }
  );

  if (res.data && res.data.success === false) {
    throw new Error(res.data.message || "Failed to create support query.");
  }

  return {
    data: res.data.data,
    message: res.data.message || "Support query created successfully",
  };
}

/**
 * GET /api/admin/support/queries?status={status}&page={page}&size={size}
 * Requires Admin Bearer Token. Omits status when ALL is selected.
 */
export async function getMySupportQueries(
  params: GetSupportQueriesParams = {}
): Promise<SupportQueryPageData> {
  const queryParams: Record<string, string | number> = {
    page: params.page ?? 0,
    size: params.size ?? 10,
  };

  if (params.status && params.status !== "ALL") {
    queryParams.status = params.status;
  }
  if (params.sort) {
    queryParams.sort = params.sort;
  }

  const res = await apiClient.get<ApiEnvelope<SupportQueryPageData>>(
    "/admin/support/queries",
    {
      params: queryParams,
      headers: getStrictAdminAuthHeaders(),
    }
  );

  if (res.data && res.data.success === false) {
    throw new Error(res.data.message || "Failed to fetch support queries.");
  }

  const pageData = res.data.data;
  return {
    content: Array.isArray(pageData?.content) ? pageData.content : [],
    pageable: {
      pageNumber: pageData?.pageable?.pageNumber ?? (params.page ?? 0),
      pageSize: pageData?.pageable?.pageSize ?? (params.size ?? 10),
    },
    totalElements: pageData?.totalElements ?? 0,
    totalPages: pageData?.totalPages ?? 0,
    first: pageData?.first ?? true,
    last: pageData?.last ?? true,
  };
}

/**
 * GET /api/admin/support/queries/{queryId}
 * Requires Admin Bearer Token.
 */
export async function getSupportQueryDetails(
  queryId: string
): Promise<SupportQueryItem> {
  const res = await apiClient.get<ApiEnvelope<SupportQueryItem>>(
    `/admin/support/queries/${encodeURIComponent(queryId)}`,
    {
      headers: getStrictAdminAuthHeaders(),
    }
  );

  if (res.data && res.data.success === false) {
    throw new Error(res.data.message || "Failed to load query details.");
  }

  return res.data.data;
}

/**
 * POST /api/admin/support/queries/{queryId}/replies
 * Requires Admin Bearer Token.
 */
export async function replyToSupportQuery(
  queryId: string,
  message: string
): Promise<{ data: unknown; message: string }> {
  const res = await apiClient.post<ApiEnvelope<unknown>>(
    `/admin/support/queries/${encodeURIComponent(queryId)}/replies`,
    {
      message: message.trim(),
    },
    {
      headers: getStrictAdminAuthHeaders(),
    }
  );

  if (res.data && res.data.success === false) {
    throw new Error(res.data.message || "Failed to send reply.");
  }

  return {
    data: res.data.data,
    message: res.data.message || "Reply sent successfully.",
  };
}

export const supportQueryService = {
  createSupportQuery,
  getMySupportQueries,
  getSupportQueryDetails,
  replyToSupportQuery,
};

import { apiClient, type ApiEnvelope } from "./client";

// ============================================================================
// PROFILE IMAGE RESPONSE TYPES
// ============================================================================

export interface ImageUploadResponseData {
  schoolId: string;
  studentId?: string;
  imageUrl: string;
  imageContentType: string;
  imageSizeBytes: number;
}

export interface ImageDeleteResponseData {
  schoolId: string;
  studentId?: string;
  imageDeleted: boolean;
}

// ============================================================================
// STUDENT PROFILE IMAGE APIS (Uses Student Bearer Token)
// ============================================================================

/**
 * Upload student profile image.
 * POST /api/student/profile/image?schoolId={schoolId}&studentId={studentId}
 */
export function uploadStudentProfileImageApi(
  schoolId: string,
  studentId: string,
  file: File
) {
  const formData = new FormData();
  formData.append("image", file);

  return apiClient.post<ApiEnvelope<ImageUploadResponseData>>(
    "/student/profile/image",
    formData,
    {
      params: { schoolId, studentId },
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
}

/**
 * Retrieve student profile image as binary Blob.
 * GET /api/student/profile/image?schoolId={schoolId}&studentId={studentId}
 */
export function getStudentProfileImageBlobApi(
  schoolId: string,
  studentId: string
) {
  return apiClient.get<Blob>("/student/profile/image", {
    params: { schoolId, studentId },
    responseType: "blob",
  });
}

/**
 * Update student profile image.
 * PUT /api/student/profile/image?schoolId={schoolId}&studentId={studentId}
 */
export function updateStudentProfileImageApi(
  schoolId: string,
  studentId: string,
  file: File
) {
  const formData = new FormData();
  formData.append("image", file);

  return apiClient.put<ApiEnvelope<ImageUploadResponseData>>(
    "/student/profile/image",
    formData,
    {
      params: { schoolId, studentId },
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
}

/**
 * Delete student profile image.
 * DELETE /api/student/profile/image?schoolId={schoolId}&studentId={studentId}
 */
export function deleteStudentProfileImageApi(
  schoolId: string,
  studentId: string
) {
  return apiClient.delete<ApiEnvelope<ImageDeleteResponseData>>(
    "/student/profile/image",
    {
      params: { schoolId, studentId },
    }
  );
}

// ============================================================================
// ADMIN PROFILE IMAGE APIS (Uses Admin Bearer Token)
// ============================================================================

/**
 * Upload admin profile image (school logo).
 * POST /api/admin/profile/image?schoolId={schoolId}
 */
export function uploadAdminProfileImageApi(schoolId: string, file: File) {
  const formData = new FormData();
  formData.append("image", file);

  return apiClient.post<ApiEnvelope<ImageUploadResponseData>>(
    "/admin/profile/image",
    formData,
    {
      params: { schoolId },
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
}

/**
 * Retrieve admin profile image (school logo) as binary Blob.
 * GET /api/admin/profile/image?schoolId={schoolId}
 */
export function getAdminProfileImageBlobApi(schoolId: string) {
  return apiClient.get<Blob>("/admin/profile/image", {
    params: { schoolId },
    responseType: "blob",
  });
}

/**
 * Update admin profile image (school logo).
 * PUT /api/admin/profile/image?schoolId={schoolId}
 */
export function updateAdminProfileImageApi(schoolId: string, file: File) {
  const formData = new FormData();
  formData.append("image", file);

  return apiClient.put<ApiEnvelope<ImageUploadResponseData>>(
    "/admin/profile/image",
    formData,
    {
      params: { schoolId },
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
}

/**
 * Delete admin profile image (school logo).
 * DELETE /api/admin/profile/image?schoolId={schoolId}
 */
export function deleteAdminProfileImageApi(schoolId: string) {
  return apiClient.delete<ApiEnvelope<ImageDeleteResponseData>>(
    "/admin/profile/image",
    {
      params: { schoolId },
    }
  );
}

// ============================================================================
// ADMIN PANEL: GET STUDENT PROFILE IMAGE API (Uses Admin Bearer Token)
// ============================================================================

/**
 * Retrieve a student's profile image using Admin Bearer Token.
 * GET /api/admin/students/{studentId}/profile-image?schoolId={schoolId}
 */
export function getAdminStudentProfileImageBlobApi(
  studentId: string,
  schoolId: string
) {
  return apiClient.get<Blob>(
    `/admin/students/${encodeURIComponent(studentId)}/profile-image`,
    {
      params: { schoolId },
      responseType: "blob",
    }
  );
}

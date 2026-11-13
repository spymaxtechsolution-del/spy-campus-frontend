import {
  uploadStudentProfileImageApi,
  getStudentProfileImageBlobApi,
  updateStudentProfileImageApi,
  deleteStudentProfileImageApi,
  uploadAdminProfileImageApi,
  getAdminProfileImageBlobApi,
  updateAdminProfileImageApi,
  deleteAdminProfileImageApi,
  getAdminStudentProfileImageBlobApi,
  type ImageUploadResponseData,
  type ImageDeleteResponseData,
} from "./api/profileImage";
import {
  getAdminSchoolId,
  getStudentSchoolId,
  getStudentId,
  getTeacherSchoolId,
  getSchoolId,
} from "./api/client";
import { resolveAdminSchoolId } from "./teachers";
import { resolveStudentSchoolId, resolveStudentId, resolveTeacherSchoolId } from "./attendance";

export type { ImageUploadResponseData, ImageDeleteResponseData };

/**
 * Resolves schoolId from any active session (admin, teacher, student).
 */
export function getAnySessionSchoolId(): string | null {
  const direct =
    getSchoolId() ||
    getAdminSchoolId() ||
    getTeacherSchoolId() ||
    getStudentSchoolId();
  if (direct) return direct;
  try {
    const raw = localStorage.getItem("erp_user");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.schoolId) return parsed.schoolId;
    }
  } catch {}
  return null;
}

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png"];
export const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png"];

/**
 * Validates a profile image file before uploading.
 * Checks MIME type, extension, and file size (max 5 MB).
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!file) {
    return { valid: false, error: "Please select an image file to upload." };
  }

  const name = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext));
  const hasValidType = ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase()) || hasValidExt;

  if (!hasValidType) {
    return {
      valid: false,
      error: "Unsupported file format. Please upload a JPEG or PNG image (.jpg, .jpeg, .png).",
    };
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File size (${sizeInMB} MB) exceeds the maximum allowed limit of 5 MB.`,
    };
  }

  return { valid: true };
}

export const profileImageService = {
  // ==========================================================================
  // STUDENT PROFILE IMAGE
  // ==========================================================================

  async uploadStudentImage(
    file: File,
    schoolId?: string,
    studentId?: string
  ): Promise<{ data: ImageUploadResponseData; message: string }> {
    const sId = schoolId || getStudentSchoolId() || resolveStudentSchoolId();
    const stId = studentId || getStudentId() || resolveStudentId();
    if (!sId || !stId) {
      throw new Error("Student schoolId or studentId not found in session.");
    }
    const res = await uploadStudentProfileImageApi(sId, stId, file);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to upload student profile image.");
    }
    return {
      data: res.data.data,
      message: res.data.message || "Student profile image uploaded successfully.",
    };
  },

  async getStudentImageBlob(
    schoolId?: string,
    studentId?: string
  ): Promise<Blob | null> {
    const sId = schoolId || getStudentSchoolId() || resolveStudentSchoolId();
    const stId = studentId || getStudentId() || resolveStudentId();
    if (!sId || !stId) return null;

    try {
      const res = await getStudentProfileImageBlobApi(sId, stId);
      if (res.data && res.data.size > 0) {
        return res.data;
      }
      return null;
    } catch (err: any) {
      // 404 or empty image means no profile image uploaded yet - this is expected
      if (err?.response?.status === 404) {
        return null;
      }
      console.warn("Could not retrieve student profile image:", err?.message || err);
      return null;
    }
  },

  async updateStudentImage(
    file: File,
    schoolId?: string,
    studentId?: string
  ): Promise<{ data: ImageUploadResponseData; message: string }> {
    const sId = schoolId || getStudentSchoolId() || resolveStudentSchoolId();
    const stId = studentId || getStudentId() || resolveStudentId();
    if (!sId || !stId) {
      throw new Error("Student schoolId or studentId not found in session.");
    }
    const res = await updateStudentProfileImageApi(sId, stId, file);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to update student profile image.");
    }
    return {
      data: res.data.data,
      message: res.data.message || "Student profile image updated successfully.",
    };
  },

  async deleteStudentImage(
    schoolId?: string,
    studentId?: string
  ): Promise<{ data: ImageDeleteResponseData; message: string }> {
    const sId = schoolId || getStudentSchoolId() || resolveStudentSchoolId();
    const stId = studentId || getStudentId() || resolveStudentId();
    if (!sId || !stId) {
      throw new Error("Student schoolId or studentId not found in session.");
    }
    const res = await deleteStudentProfileImageApi(sId, stId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to delete student profile image.");
    }
    return {
      data: res.data.data,
      message: res.data.message || "Student profile image deleted successfully.",
    };
  },

  // ==========================================================================
  // ADMIN PROFILE IMAGE (SCHOOL LOGO)
  // ==========================================================================

  async uploadAdminImage(
    file: File,
    schoolId?: string
  ): Promise<{ data: ImageUploadResponseData; message: string }> {
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    if (!sId) {
      throw new Error("Admin schoolId not found in session.");
    }
    const res = await uploadAdminProfileImageApi(sId, file);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to upload admin profile image.");
    }
    return {
      data: res.data.data,
      message: res.data.message || "Admin profile image uploaded successfully.",
    };
  },

  async getAdminImageBlob(schoolId?: string): Promise<Blob | null> {
    const sId =
      schoolId ||
      getAnySessionSchoolId() ||
      (await resolveAdminSchoolId()) ||
      resolveTeacherSchoolId() ||
      resolveStudentSchoolId();
    if (!sId) return null;

    try {
      const res = await getAdminProfileImageBlobApi(sId);
      if (res.data && res.data.size > 0) {
        return res.data;
      }
      return null;
    } catch (err: any) {
      if (err?.response?.status === 404) {
        return null;
      }
      console.warn("Could not retrieve admin profile image:", err?.message || err);
      return null;
    }
  },

  async updateAdminImage(
    file: File,
    schoolId?: string
  ): Promise<{ data: ImageUploadResponseData; message: string }> {
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    if (!sId) {
      throw new Error("Admin schoolId not found in session.");
    }
    const res = await updateAdminProfileImageApi(sId, file);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to update admin profile image.");
    }
    return {
      data: res.data.data,
      message: res.data.message || "Admin profile image updated successfully.",
    };
  },

  async deleteAdminImage(
    schoolId?: string
  ): Promise<{ data: ImageDeleteResponseData; message: string }> {
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    if (!sId) {
      throw new Error("Admin schoolId not found in session.");
    }
    const res = await deleteAdminProfileImageApi(sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to delete admin profile image.");
    }
    return {
      data: res.data.data,
      message: res.data.message || "Admin profile image deleted successfully.",
    };
  },

  // ==========================================================================
  // ADMIN PANEL: GET STUDENT PROFILE IMAGE
  // ==========================================================================

  async getAdminStudentImageBlob(
    studentId: string,
    schoolId?: string
  ): Promise<Blob | null> {
    if (!studentId) return null;
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    if (!sId) return null;

    try {
      const res = await getAdminStudentProfileImageBlobApi(studentId, sId);
      if (res.data && res.data.size > 0) {
        return res.data;
      }
      return null;
    } catch (err: any) {
      if (err?.response?.status === 404) {
        return null;
      }
      console.warn(`Could not retrieve student image for ${studentId}:`, err?.message || err);
      return null;
    }
  },
};

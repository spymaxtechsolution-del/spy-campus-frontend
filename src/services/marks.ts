import {
  getTeacherClassStudents,
  saveStudentMarks,
  getTeacherAllMarks,
  updateTeacherStudentMarks,
  getAdminClassResults,
  getAdminStudentSubjectMarks,
  getAdminStudentMarksheet,
  publishAdminResults,
  unpublishAdminResults,
  getStudentResults,
  type ApiTeacherClassStudent,
  type SaveStudentMarksPayload,
  type SaveStudentMarksResponseData,
  type ApiTeacherMarkEntry,
  type ApiTeacherStudentWithMarks,
  type GetTeacherAllMarksParams,
  type UpdateTeacherStudentMarksPayload,
  type UpdateTeacherStudentMarksResponseData,
  type ApiClassResultsData,
  type ApiClassResultsStudent,
  type ApiStudentSubjectMarksData,
  type ApiStudentMarksheetData,
  type PublishResultsPayload,
  type PublishResultsResponseData,
  type ApiStudentResultsData,
  type ApiSubjectMark,
} from "./api/marks";

export type {
  ApiTeacherClassStudent,
  SaveStudentMarksPayload,
  SaveStudentMarksResponseData,
  ApiTeacherMarkEntry,
  ApiTeacherStudentWithMarks,
  GetTeacherAllMarksParams,
  UpdateTeacherStudentMarksPayload,
  UpdateTeacherStudentMarksResponseData,
  ApiClassResultsData,
  ApiClassResultsStudent,
  ApiStudentSubjectMarksData,
  ApiStudentMarksheetData,
  PublishResultsPayload,
  PublishResultsResponseData,
  ApiStudentResultsData,
  ApiSubjectMark,
};

export const teacherMarksService = {
  async getClassStudents(className: string, schoolId?: string): Promise<ApiTeacherClassStudent[]> {
    const res = await getTeacherClassStudents(className, schoolId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch class students");
    }
    const data = res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data;
    return Array.isArray(data) ? data : [];
  },

  async saveMarks(
    payload: SaveStudentMarksPayload
  ): Promise<{ data: SaveStudentMarksResponseData; message: string }> {
    const res = await saveStudentMarks(payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to save student marks");
    }
    const data = (res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data) as SaveStudentMarksResponseData;
    const message = res.data?.message || "Student marks saved successfully";
    return { data, message };
  },

  async getAllMarks(
    params: GetTeacherAllMarksParams
  ): Promise<ApiTeacherStudentWithMarks[]> {
    const res = await getTeacherAllMarks(params);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch students with marks");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : res.data;
    return Array.isArray(data) ? data : [];
  },

  async updateMarks(
    id: number | string,
    payload: UpdateTeacherStudentMarksPayload
  ): Promise<{ data: UpdateTeacherStudentMarksResponseData; message: string }> {
    const res = await updateTeacherStudentMarks(id, payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to update student marks");
    }
    const data = (
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : res.data
    ) as UpdateTeacherStudentMarksResponseData;
    const message = res.data?.message || "Student marks updated successfully";
    return { data, message };
  },
};

export const adminMarksService = {
  async getClassResults(
    className: string,
    examName: string,
    schoolId?: string
  ): Promise<ApiClassResultsData> {
    const res = await getAdminClassResults(className, examName, schoolId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch class results");
    }
    const data = (res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data) as ApiClassResultsData;
    return data;
  },

  async getStudentSubjectMarks(
    studentId: string,
    schoolId?: string
  ): Promise<ApiStudentSubjectMarksData> {
    const res = await getAdminStudentSubjectMarks(studentId, schoolId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch student subject marks");
    }
    const data = (res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data) as ApiStudentSubjectMarksData;
    return data;
  },

  async getStudentMarksheet(
    studentId: string,
    schoolId?: string
  ): Promise<ApiStudentMarksheetData> {
    const res = await getAdminStudentMarksheet(studentId, schoolId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to generate student marksheet");
    }
    const data = (res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data) as ApiStudentMarksheetData;
    return data;
  },

  async publishResults(
    payload: PublishResultsPayload
  ): Promise<{ data: PublishResultsResponseData; message: string }> {
    const res = await publishAdminResults(payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to publish results");
    }
    const data = (res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data) as PublishResultsResponseData;
    const message = res.data?.message || "Results published successfully";
    return { data, message };
  },

  async unpublishResults(
    payload: PublishResultsPayload
  ): Promise<{ data: PublishResultsResponseData; message: string }> {
    const res = await unpublishAdminResults(payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to unpublish results");
    }
    const data = (res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data) as PublishResultsResponseData;
    const message = res.data?.message || "Results unpublished successfully";
    return { data, message };
  },
};

export interface StudentResultsResponse {
  data: ApiStudentResultsData | null;
  published: boolean;
  message: string;
}

export const studentResultsService = {
  async getResults(schoolId?: string): Promise<StudentResultsResponse> {
    try {
      const res = await getStudentResults(schoolId);

      // Handle backend returning { success: false, message: "...", data: null }
      if (res.data && res.data.success === false) {
        return {
          data: null,
          published: false,
          message: res.data.message || "No published results available for your class at this time",
        };
      }

      const data = res.data && (res.data as any).data !== undefined ? (res.data as any).data : res.data;
      if (!data) {
        return {
          data: null,
          published: false,
          message: res.data?.message || "No published results available for your class at this time",
        };
      }

      return {
        data: data as ApiStudentResultsData,
        published: true,
        message: res.data?.message || "Student results fetched successfully",
      };
    } catch (err: any) {
      const backendMsg =
        err?.response?.data?.message ||
        err?.message ||
        "No published results available for your class at this time";
      return {
        data: null,
        published: false,
        message: backendMsg,
      };
    }
  },
};

import {
  createAdminFeeStructure,
  getAdminFeeStructures,
  updateAdminFeeStructure,
  getAdminFeeCollection,
  payAdminFee,
  getAdminFeeReceipt,
  getStudentFeeDetails,
  getAllFees,
  type CreateFeeStructurePayload,
  type UpdateFeeStructurePayload,
  type FeeStructureData,
  type GetFeeCollectionParams,
  type StudentFeeDetailsData,
  type FeeItem,
  type PayFeePayload,
  type PayFeeResponseData,
  type FeeReceiptData,
  type AdminAllFeeRecord,
} from "./api/fees";
import { getAdminSchoolId, getStudentSchoolId } from "./api/client";
import { resolveAdminSchoolId } from "./teachers";

export type {
  CreateFeeStructurePayload,
  UpdateFeeStructurePayload,
  FeeStructureData,
  GetFeeCollectionParams,
  StudentFeeDetailsData,
  FeeItem,
  PayFeePayload,
  PayFeeResponseData,
  FeeReceiptData,
  AdminAllFeeRecord,
};

export const feesService = {
  /**
   * API 1: Create a fee structure for a class
   * POST /api/admin/fees/structure
   */
  async createFeeStructure(
    payload: CreateFeeStructurePayload
  ): Promise<{ data: FeeStructureData; message: string }> {
    const res = await createAdminFeeStructure(payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to create fee structure");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as FeeStructureData);
    const message = res.data?.message || "Fee structure created successfully";
    return { data, message };
  },

  /**
   * API: Get all fee structures
   * GET /api/admin/fees/structure
   */
  async getFeeStructures(): Promise<FeeStructureData[]> {
    const res = await getAdminFeeStructures();
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch fee structures");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as FeeStructureData[]);
    return Array.isArray(data) ? data : [];
  },

  /**
   * API: Update fee structure by feeId
   * PUT /api/admin/fees/structure/{feeId}
   */
  async updateFeeStructure(
    feeId: string,
    payload: UpdateFeeStructurePayload
  ): Promise<{ data: FeeStructureData; message: string }> {
    const res = await updateAdminFeeStructure(feeId, payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to update fee structure");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as FeeStructureData);
    const message = res.data?.message || "Fee structure updated successfully";
    return { data, message };
  },

  /**
   * API 2: Search student fee details for collection
   * GET /api/admin/fees/collection?schoolId={schoolId}&rollNo={rollNo}&className={className}
   */
  async getFeeCollection(
    rollNo: string | number,
    className: string,
    schoolId?: string
  ): Promise<StudentFeeDetailsData> {
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    const res = await getAdminFeeCollection({
      schoolId: sId,
      rollNo,
      className,
    });
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch student fee details");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as StudentFeeDetailsData);
    return data;
  },

  /**
   * API 3: Record a fee payment
   * POST /api/admin/fees/pay
   */
  async payFee(
    payload: PayFeePayload
  ): Promise<{ data: PayFeeResponseData; message: string }> {
    const res = await payAdminFee(payload);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to record fee payment");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as PayFeeResponseData);
    const message = res.data?.message || "Fee payment successful";
    return { data, message };
  },

  /**
   * API 4: Get fee receipt by receipt ID
   * GET /api/admin/fees/receipt/{receiptId}?schoolId={schoolId}
   */
  async getFeeReceipt(
    receiptId: string,
    schoolId?: string
  ): Promise<FeeReceiptData> {
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    const res = await getAdminFeeReceipt(receiptId, sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch fee receipt");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as FeeReceiptData);
    return data;
  },

  /**
   * API 5: Get student fees for logged-in student
   * GET /api/student/fees?schoolId={schoolId}
   */
  async getStudentFees(schoolId?: string): Promise<StudentFeeDetailsData> {
    const sId = schoolId || getStudentSchoolId() || "";
    const res = await getStudentFeeDetails(sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch student fee details");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as StudentFeeDetailsData);
    return data;
  },

  /**
   * API 6: Get all student fee records across school
   * GET /api/admin/fees/all?schoolId={schoolId}
   */
  async getAllFees(schoolId?: string): Promise<AdminAllFeeRecord[]> {
    const sId = schoolId || getAdminSchoolId() || (await resolveAdminSchoolId());
    const res = await getAllFees(sId);
    if (res.data && (res.data as any).success === false) {
      throw new Error(res.data.message || "Failed to fetch all fee records");
    }
    const data =
      res.data && (res.data as any).data !== undefined
        ? (res.data as any).data
        : (res.data as unknown as AdminAllFeeRecord[]);
    return Array.isArray(data) ? data : [];
  },
};

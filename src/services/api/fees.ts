import {
  apiClient,
  type ApiEnvelope,
  getAdminSchoolId,
  getStudentSchoolId,
  getSchoolId,
} from "./client";

// ============================================================================
// 1. CREATE FEE STRUCTURE TYPES & API (API 1)
// ============================================================================

export interface CreateFeeStructurePayload {
  schoolId: string;
  className: string;
  feeName: string;
  feeType: string;
  amount: number;
  dueDate: string;
  description?: string;
}

export interface FeeStructureData {
  feeId: string;
  schoolId: string;
  className: string;
  targetClass?: string;
  feeName: string;
  feeType: string;
  amount: number;
  dueDate: string;
  description?: string;
  status: string;
}

export interface UpdateFeeStructurePayload {
  amount: number;
  dueDate: string;
}

/**
 * POST /api/admin/fees/structure
 * Requires Admin Bearer Token
 */
export function createAdminFeeStructure(payload: CreateFeeStructurePayload) {
  return apiClient.post<ApiEnvelope<FeeStructureData>>("/admin/fees/structure", payload);
}

/**
 * GET /api/admin/fees/structure
 * Requires Admin Bearer Token
 */
export function getAdminFeeStructures() {
  return apiClient.get<ApiEnvelope<FeeStructureData[]>>("/admin/fees/structure");
}

/**
 * PUT /api/admin/fees/structure/{feeId}
 * Requires Admin Bearer Token
 */
export function updateAdminFeeStructure(
  feeId: string,
  payload: UpdateFeeStructurePayload
) {
  return apiClient.put<ApiEnvelope<FeeStructureData>>(
    `/admin/fees/structure/${encodeURIComponent(feeId)}`,
    payload
  );
}

// ============================================================================
// 2. FEE COLLECTION TYPES & API (API 2)
// ============================================================================

export interface FeeItem {
  feeId: string;
  feeName: string;
  feeType: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  dueDate: string;
  status: string;
}

export interface StudentFeeDetailsData {
  schoolId: string;
  studentId: string;
  studentName: string;
  fatherName: string;
  rollNo: string;
  className: string;
  totalFees: number;
  totalPaid: number;
  totalPending: number;
  totalDue: number;
  status: string;
  fees: FeeItem[];
}

export interface GetFeeCollectionParams {
  schoolId: string;
  rollNo: string | number;
  className: string;
}

/**
 * GET /api/admin/fees/collection?schoolId={schoolId}&rollNo={rollNo}&className={className}
 * Requires Admin Bearer Token
 */
export function getAdminFeeCollection(params: GetFeeCollectionParams) {
  return apiClient.get<ApiEnvelope<StudentFeeDetailsData>>("/admin/fees/collection", {
    params: {
      schoolId: params.schoolId,
      rollNo: String(params.rollNo),
      className: params.className,
    },
  });
}

// ============================================================================
// 3. PAY FEE TYPES & API (API 3)
// ============================================================================

export interface PayFeePayload {
  schoolId: string;
  studentId: string;
  rollNo: string;
  className: string;
  feeId: string;
  feeName: string;
  amountPaid: number;
  paymentDate: string;
  paymentMode: string;
  remarks?: string;
}

export interface PayFeeResponseData {
  paymentId: string;
  receiptId: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  className: string;
  feeId: string;
  feeName: string;
  totalFeeAmount: number;
  amountPaid: number;
  remainingBalance: number;
  paymentDate: string;
  paymentMode: string;
  transactionId?: string;
  status: string;
  paymentStatus: string;
  remarks?: string;
}

/**
 * POST /api/admin/fees/pay
 * Requires Admin Bearer Token
 */
export function payAdminFee(payload: PayFeePayload) {
  return apiClient.post<ApiEnvelope<PayFeeResponseData>>("/admin/fees/pay", payload);
}

// ============================================================================
// 4. GET FEE RECEIPT TYPES & API (API 4)
// ============================================================================

export interface FeeReceiptData {
  receiptId: string;
  paymentId: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  fatherName: string;
  rollNo: string;
  className: string;
  feeName: string;
  amountPaid: number;
  remainingBalance: number;
  paymentDate: string;
  paymentMode: string;
  transactionId?: string;
  status: string;
  paymentStatus: string;
}

/**
 * GET /api/admin/fees/receipt/{receiptId}?schoolId={schoolId}
 * Requires Admin Bearer Token
 */
export function getAdminFeeReceipt(receiptId: string, schoolId?: string) {
  const sId = schoolId || getAdminSchoolId() || getSchoolId() || "";
  return apiClient.get<ApiEnvelope<FeeReceiptData>>(
    `/admin/fees/receipt/${encodeURIComponent(receiptId)}`,
    {
      params: sId ? { schoolId: sId } : {},
    }
  );
}

// ============================================================================
// 5. STUDENT FEES TYPES & API (API 5)
// ============================================================================

/**
 * GET /api/student/fees?schoolId={schoolId}
 * Requires Student Bearer Token
 */
export function getStudentFeeDetails(schoolId?: string) {
  const sId = schoolId || getStudentSchoolId() || getSchoolId() || "";
  return apiClient.get<ApiEnvelope<StudentFeeDetailsData>>("/student/fees", {
    params: sId ? { schoolId: sId } : {},
  });
}

// ============================================================================
// 6. GET ALL FEES API (ADMIN STUDENT FEE RECORDS)
// ============================================================================

export interface AdminAllFeeRecord {
  feeId: string;
  studentName: string;
  rollNo: string;
  feeType: string;
  className: string;
  dueDate: string;
  amount: number;
  paid: number;
  pending: number;
  studentId: string;
  feeName: string;
  status: string;
}

/**
 * GET /api/admin/fees/all?schoolId={schoolId}
 * Requires Admin Bearer Token
 */
export function getAllFees(schoolId?: string) {
  const sId = schoolId || getAdminSchoolId() || getSchoolId() || "";
  return apiClient.get<ApiEnvelope<AdminAllFeeRecord[]>>("/admin/fees/all", {
    params: sId ? { schoolId: sId } : {},
  });
}


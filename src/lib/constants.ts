export const ROLES = {
  EMPLOYEE: "EMPLOYEE",
  VERIFIER: "VERIFIER",
  CLIENT_AUTHORISER: "CLIENT_AUTHORISER",
  HR_TADA_COORDINATOR: "HR_TADA_COORDINATOR",
  FINANCE: "FINANCE",
  ADMIN: "ADMIN",
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: UserRole[] = [
  ROLES.EMPLOYEE,
  ROLES.VERIFIER,
  ROLES.CLIENT_AUTHORISER,
  ROLES.HR_TADA_COORDINATOR,
  ROLES.FINANCE,
  ROLES.ADMIN,
];

export const ROLE_LABELS: Record<UserRole, string> = {
  EMPLOYEE: "Employee",
  VERIFIER: "Verifier (Level 1)",
  HR_TADA_COORDINATOR: "HR TADA Coordinator (Level 2)",
  CLIENT_AUTHORISER: "Client Authoriser (Level 3)",
  FINANCE: "Finance Team",
  ADMIN: "App Administrator",
};

export const ROLE_HOME_PATH: Record<UserRole, string> = {
  EMPLOYEE: "/employee",
  VERIFIER: "/verifier",
  CLIENT_AUTHORISER: "/client-authoriser",
  HR_TADA_COORDINATOR: "/hr",
  FINANCE: "/finance",
  ADMIN: "/admin",
};

export const CLAIM_STATUSES = {
  DRAFT: "DRAFT",
  SUBMITTED: "SUBMITTED",
  VERIFIER_APPROVED: "VERIFIER_APPROVED",
  VERIFIER_REJECTED: "VERIFIER_REJECTED",
  VERIFIER_RETURNED: "VERIFIER_RETURNED",
  CLIENT_APPROVED: "CLIENT_APPROVED",
  CLIENT_REJECTED: "CLIENT_REJECTED",
  CLIENT_RETURNED: "CLIENT_RETURNED",
  HR_APPROVED: "HR_APPROVED",
  HR_REJECTED: "HR_REJECTED",
  HR_RETURNED: "HR_RETURNED",
  BATCH_INCLUDED: "BATCH_INCLUDED",
  INVOICED: "INVOICED",
  PAID: "PAID",
} as const;

export type ClaimStatus = (typeof CLAIM_STATUSES)[keyof typeof CLAIM_STATUSES];

export const CLAIM_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted (Pending Verifier L1)",
  VERIFIER_APPROVED: "L1 Verified (Pending HR L2)",
  VERIFIER_REJECTED: "Rejected by Verifier",
  VERIFIER_RETURNED: "Returned by Verifier",
  HR_APPROVED: "L2 HR Approved (Pending Client L3)",
  HR_REJECTED: "Rejected by HR",
  HR_RETURNED: "Returned by HR",
  CLIENT_APPROVED: "L3 Client Approved (Ready for Batch)",
  CLIENT_REJECTED: "Rejected by Client",
  CLIENT_RETURNED: "Returned by Client",
  BATCH_INCLUDED: "Batch Frozen",
  INVOICED: "Invoiced",
  PAID: "Paid & Closed",
};

export const FLAG_TYPES = {
  DUPLICATE_FILE: "DUPLICATE_FILE",
  AMOUNT_MISMATCH: "AMOUNT_MISMATCH",
  DATE_EXCEPTION: "DATE_EXCEPTION",
  VEHICLE_MISMATCH: "VEHICLE_MISMATCH",
  POLICY_LIMIT: "POLICY_LIMIT",
  LOW_OCR_CONFIDENCE: "LOW_OCR_CONFIDENCE",
  DISTANCE_MISMATCH: "DISTANCE_MISMATCH",
  MISSING_DOCUMENT: "MISSING_DOCUMENT",
  ODOMETER_INVALID: "ODOMETER_INVALID",
} as const;

export type FlagType = (typeof FLAG_TYPES)[keyof typeof FLAG_TYPES];

export const FLAG_LABELS: Record<string, string> = {
  DUPLICATE_FILE: "Duplicate Bill / Claim",
  AMOUNT_MISMATCH: "Fuel / Bill Amount Mismatch",
  DATE_EXCEPTION: "Date Outside Claim Cycle",
  VEHICLE_MISMATCH: "Vehicle Number Mismatch",
  POLICY_LIMIT: "Policy Limit Exceeded",
  LOW_OCR_CONFIDENCE: "Low OCR Confidence",
  DISTANCE_MISMATCH: "Distance Mismatch",
  MISSING_DOCUMENT: "Missing Supporting Document",
  ODOMETER_INVALID: "Invalid Odometer Reading",
};

export const REASON_CODES = [
  { code: "MISSING_BILL", label: "Missing bill / supporting proof" },
  { code: "UNREADABLE_BILL", label: "Unreadable or blurry bill" },
  { code: "AMOUNT_MISMATCH", label: "Claimed amount mismatch" },
  { code: "DATE_OUTSIDE_CYCLE", label: "Travel or bill date outside cycle" },
  { code: "DISTANCE_NOT_SUPPORTED", label: "Distance not supported by evidence" },
  { code: "DUPLICATE_CLAIM", label: "Duplicate bill or repeat claim" },
  { code: "POLICY_LIMIT_EXCEEDED", label: "Exceeds approved TADA policy limit" },
  { code: "OTHER", label: "Other reason" },
] as const;

export const TRAVEL_MODES = ["Bike", "Car", "Public Transport", "Other"] as const;

export const CLAIM_CATEGORIES = [
  "Travel & Fuel",
  "Local Conveyance",
  "Outstation Travel",
  "Daily Allowance",
  "Combined",
] as const;

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;
export const MAX_FAILED_LOGINS = 5;
export const LOCKOUT_MINUTES = 15;

export interface AuthUserDTO {
  id: string;
  name: string;
  mobile: string;
  role: string;
  mustResetPassword: boolean;
  employeeProfile?: {
    id: string;
    employeeId: string;
    name: string;
    clientDivision: string;
    grade: string;
    verifier?: { id: string; name: string; mobile: string } | null;
    hrCoordinator?: { id: string; name: string; mobile: string } | null;
    clientAuthoriser?: { id: string; name: string; mobile: string } | null;
    vehicles: { id: string; vehicleNumber: string; type: string; active: boolean }[];
  } | null;
}

export interface ClaimListItem {
  id: string;
  claimRef: string;
  travelDate: string;
  fromLocation: string;
  toLocation: string;
  purpose: string;
  claimCategory: string;
  travelMode: string;
  openingKm: number | null;
  closingKm: number | null;
  claimedDistance: number;
  verifiedDistance: number | null;
  travelAmount: number;
  dailyAllowance: number;
  totalAmount: number;
  status: string;
  savedByClientAuth: boolean;
  savedByHr: boolean;
  isAdjustment: boolean;
  submittedAt: string;
  employee: {
    id: string;
    employeeId: string;
    name: string;
    clientDivision: string;
    mobile: string;
    verifier?: { id: string; name: string } | null;
    vehicles?: { id: string; vehicleNumber: string; type: string }[];
  };
  cycle: {
    id: string;
    name: string;
    startDate: string;
    endDate: string;
    status: string;
  };
  batch?: {
    id: string;
    batchRef: string;
    status: string;
  } | null;
  attachments: {
    id: string;
    originalFilename: string;
    mimeType: string;
    fileSize: number;
    sha256Hash: string;
    category: string;
    createdAt: string;
    ocrRecord?: {
      id: string;
      extractedBillDate: string | null;
      extractedBillNumber: string | null;
      extractedVendor: string | null;
      extractedFuelType: string | null;
      extractedQuantity: number | null;
      extractedRate: number | null;
      extractedTotal: number | null;
      extractedVehicleNumber: string | null;
      confidenceJson: string | null;
      confirmedValuesJson: string | null;
      status: string;
    } | null;
  }[];
  flags: {
    id: string;
    flagType: string;
    severity: string;
    details: string;
    resolvedAt: string | null;
    resolutionNote: string | null;
    resolvedBy?: { name: string } | null;
  }[];
  approvalActions: {
    id: string;
    level: string;
    action: string;
    reasonCode: string | null;
    originalNote: string | null;
    remarks: string;
    helperUsed: boolean;
    createdAt: string;
    user: { id: string; name: string; role: string };
    evidenceAttachment?: { id: string; originalFilename: string } | null;
  }[];
}

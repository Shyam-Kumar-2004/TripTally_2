import { describe, it, expect } from "vitest";
import { detectMimeByMagicBytes, validateAndSaveUpload } from "@/lib/file-utils";
import { parseBillText } from "@/lib/ocr";
import {
  createSessionToken,
  verifySessionToken,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { evaluateClaimFlags } from "@/lib/flags";
import { generateBatchExcelBuffer, generateClaimsExcelBuffer } from "@/lib/excel";
import { generateConsolidatedPdfBuffer, generateScopedPdfBuffer } from "@/lib/pdf";
import { computeScheduledCycleStatus } from "@/lib/cycles";

describe("TripTally Security & File Validation", () => {
  it("validates magic bytes and rejects spoofed or unsupported files", () => {
    const pdfBuf = Buffer.from("%PDF-1.4\nhello");
    const jpgBuf = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]);
    const pngBuf = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const fakeExeAsPdf = Buffer.from("MZ\x90\x00This program cannot be run in DOS mode");

    expect(detectMimeByMagicBytes(pdfBuf)).toBe("application/pdf");
    expect(detectMimeByMagicBytes(jpgBuf)).toBe("image/jpeg");
    expect(detectMimeByMagicBytes(pngBuf)).toBe("image/png");
    expect(detectMimeByMagicBytes(fakeExeAsPdf)).toBeNull();

    const rejected = validateAndSaveUpload(fakeExeAsPdf, "evil.pdf");
    expect(rejected.ok).toBe(false);
  });

  it("rejects oversized files (>10 MB)", () => {
    const huge = Buffer.alloc(10 * 1024 * 1024 + 5, 0x25);
    huge[0] = 0x25;
    huge[1] = 0x50;
    huge[2] = 0x44;
    huge[3] = 0x46;
    const res = validateAndSaveUpload(huge, "huge.pdf");
    expect(res.ok).toBe(false);
  });

  it("signs and verifies HMAC-SHA256 session tokens and rejects tampering", () => {
    const token = createSessionToken({
      userId: "user-123",
      role: "EMPLOYEE",
      mobile: "9000000006",
      name: "Arun Kumar",
      mustResetPassword: false,
    });
    const decoded = verifySessionToken(token);
    expect(decoded?.userId).toBe("user-123");
    expect(decoded?.role).toBe("EMPLOYEE");

    // Tamper signature
    const tampered = `${token.slice(0, -4)}XXXX`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it("hashes and verifies passwords with bcryptjs", async () => {
    const hash = await hashPassword("TripTally@123");
    expect(hash).not.toBe("TripTally@123");
    expect(await verifyPassword("TripTally@123", hash)).toBe(true);
    expect(await verifyPassword("WrongPass", hash)).toBe(false);
  });
});

describe("TripTally Local OCR Bill Parser", () => {
  it("extracts date, invoice no, vendor, fuel qty, rate, total & vehicle number", () => {
    const sample = `
      IndianOil Fuel Station
      Receipt #INV-7741
      Date: 2026-12-06
      Fuel: Petrol
      Qty: 5.0 L
      Rate: Rs 105.00
      Total Amount: Rs 525.00
      Vehicle: KA-01-AB-1234
    `;
    const parsed = parseBillText(sample, 92);
    expect(parsed.extractedBillDate).toBe("2026-12-06");
    expect(parsed.extractedBillNumber).toBe("INV-7741");
    expect(parsed.extractedVendor).toContain("IndianOil");
    expect(parsed.extractedFuelType).toBe("Petrol");
    expect(parsed.extractedQuantity).toBe(5);
    expect(parsed.extractedRate).toBe(105);
    expect(parsed.extractedTotal).toBe(525);
    expect(parsed.extractedVehicleNumber).toBe("KA-01-AB-1234");
    expect(parsed.confidence.overall).toBeGreaterThan(70);
  });
});

describe("TripTally Database, Smart Flags, PDF & Excel Generation", () => {
  it("confirms seed data is loaded (8 users, 3 employees, 2 vehicles, >=1 cycle, 3 rules)", async () => {
    const [users, employees, vehicles, cycles, rules] = await Promise.all([
      prisma.user.count(),
      prisma.employee.count(),
      prisma.vehicle.count(),
      prisma.claimCycle.count(),
      prisma.allowanceRule.count(),
    ]);
    expect(users).toBeGreaterThanOrEqual(8);
    expect(employees).toBeGreaterThanOrEqual(3);
    expect(vehicles).toBeGreaterThanOrEqual(2);
    expect(cycles).toBeGreaterThanOrEqual(1);
    expect(rules).toBeGreaterThanOrEqual(3);
  });

  it("triggers automatic flags (ODOMETER_INVALID, POLICY_LIMIT, DATE_EXCEPTION, MISSING_DOCUMENT)", async () => {
    const emp = await prisma.employee.findUnique({ where: { employeeId: "EMP001" } });
    const cycle = await prisma.claimCycle.findFirst({ where: { status: "OPEN" } });
    expect(emp).toBeTruthy();
    expect(cycle).toBeTruthy();

    const testClaim = await prisma.tadaClaim.create({
      data: {
        claimRef: `TT-TEST-${Date.now()}`,
        employeeId: emp!.id,
        cycleId: cycle!.id,
        travelDate: new Date("2026-11-01T00:00:00Z"), // outside Dec cycle
        fromLocation: "Test A",
        toLocation: "Test B",
        purpose: "Automated Smart Flag Verification",
        claimCategory: "Travel & Fuel",
        travelMode: "Bike",
        openingKm: 500,
        closingKm: 450, // invalid odometer!
        claimedDistance: 50,
        travelAmount: 6000, // exceeds Bike max limit 5000!
        dailyAllowance: 300,
        totalAmount: 6300,
        status: "SUBMITTED",
      },
    });

    try {
      const flags = await evaluateClaimFlags(testClaim.id);
      const types = flags.map((f) => f.flagType);
      expect(types).toContain("MISSING_DOCUMENT");
      expect(types).toContain("ODOMETER_INVALID");
      expect(types).toContain("DATE_EXCEPTION");
      expect(types).toContain("POLICY_LIMIT");
    } finally {
      await prisma.tadaClaim.delete({ where: { id: testClaim.id } });
    }
  });

  it("generates valid consolidated Excel workbook (with formulas) and PDF pack", async () => {
    const cycle = await prisma.claimCycle.findFirst({ where: { status: "OPEN" } });
    const clientApproved = await prisma.tadaClaim.findFirst({
      where: { status: "CLIENT_APPROVED" },
    });
    expect(cycle).toBeTruthy();
    expect(clientApproved).toBeTruthy();

    const tempBatch = await prisma.claimBatch.create({
      data: {
        batchRef: `BATCH-TEST-${Date.now()}`,
        cycleId: cycle!.id,
        clientDivision: "Infosys",
        totalAmount: clientApproved!.totalAmount,
        employeeCount: 1,
        claimCount: 1,
        status: "DRAFT",
      },
    });

    await prisma.tadaClaim.update({
      where: { id: clientApproved!.id },
      data: { batchId: tempBatch.id },
    });

    try {
      const excel = await generateBatchExcelBuffer(tempBatch.id);
      expect(excel.buffer.subarray(0, 2).toString()).toBe("PK"); // valid xlsx zip
      expect(excel.computedTotal).toBe(clientApproved!.totalAmount);

      const pdf = await generateConsolidatedPdfBuffer(tempBatch.id);
      expect(pdf.buffer.subarray(0, 4).toString()).toBe("%PDF"); // valid PDF
      expect(pdf.buffer.length).toBeGreaterThan(1000);

      // Verify SEPARATE Claim Details PDF vs Attachments PDF + Individual Employee Export
      const detailsPdf = await generateScopedPdfBuffer({
        employeeId: clientApproved!.employeeId,
        docType: "details",
      });
      const attachmentsPdf = await generateScopedPdfBuffer({
        employeeId: clientApproved!.employeeId,
        docType: "attachments",
      });
      const individualExcel = await generateClaimsExcelBuffer({
        employeeId: clientApproved!.employeeId,
      });

      expect(detailsPdf.filename).toContain("Claim-Details.pdf");
      expect(detailsPdf.buffer.subarray(0, 4).toString()).toBe("%PDF");
      expect(attachmentsPdf.filename).toContain("Attachments-Pack.pdf");
      expect(attachmentsPdf.buffer.subarray(0, 4).toString()).toBe("%PDF");
      expect(individualExcel.buffer.subarray(0, 2).toString()).toBe("PK");
      expect(individualExcel.claimCount).toBeGreaterThanOrEqual(1);
    } finally {
      await prisma.tadaClaim.update({
        where: { id: clientApproved!.id },
        data: { batchId: null },
      });
      await prisma.claimBatch.delete({ where: { id: tempBatch.id } });
    }
  });

  it("supports in-app claim messages between submitter and verifier", async () => {
    const claim = await prisma.tadaClaim.findFirst();
    const verifier = await prisma.user.findUnique({ where: { mobile: "9000000003" } });
    expect(claim).toBeTruthy();
    expect(verifier).toBeTruthy();

    const msg = await prisma.claimMessage.create({
      data: {
        claimId: claim!.id,
        senderId: verifier!.id,
        message: "Test verification clarification message",
      },
    });
    try {
      const fetched = await prisma.claimMessage.findUnique({ where: { id: msg.id } });
      expect(fetched?.message).toBe("Test verification clarification message");
    } finally {
      await prisma.claimMessage.delete({ where: { id: msg.id } });
    }
  });

  it("auto-computes cycle SCHEDULED, OPEN, and CLOSED statuses by date", () => {
    const now = new Date("2026-12-05T12:00:00Z");
    expect(
      computeScheduledCycleStatus(
        new Date("2026-12-10T00:00:00Z"),
        new Date("2026-12-25T00:00:00Z"),
        now
      )
    ).toBe("SCHEDULED");
    expect(
      computeScheduledCycleStatus(
        new Date("2026-12-01T00:00:00Z"),
        new Date("2026-12-10T00:00:00Z"),
        now
      )
    ).toBe("OPEN");
    expect(
      computeScheduledCycleStatus(
        new Date("2026-11-01T00:00:00Z"),
        new Date("2026-11-10T00:00:00Z"),
        now
      )
    ).toBe("CLOSED");
  });
});

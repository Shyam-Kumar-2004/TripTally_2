import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding TripTally database...");

  const passwordHash = await bcrypt.hash("TripTally@123", 12);

  // 1. Seed 8 Users (all 6 roles)
  const usersData = [
    { name: "Vikram Admin", mobile: "9000000001", role: "ADMIN" },
    { name: "Ananya HR Coordinator", mobile: "9000000002", role: "HR_TADA_COORDINATOR" },
    { name: "Rajesh Verifier", mobile: "9000000003", role: "VERIFIER" },
    { name: "Priya Client Authoriser", mobile: "9000000004", role: "CLIENT_AUTHORISER" },
    { name: "Suresh Finance", mobile: "9000000005", role: "FINANCE" },
    { name: "Arun Kumar", mobile: "9000000006", role: "EMPLOYEE" },
    { name: "Meena Sharma", mobile: "9000000007", role: "EMPLOYEE" },
    { name: "Karthik Rajan", mobile: "9000000008", role: "EMPLOYEE" },
  ];

  const users: Record<string, { id: string; mobile: string; name: string; role: string }> = {};

  for (const u of usersData) {
    const user = await prisma.user.upsert({
      where: { mobile: u.mobile },
      update: { name: u.name, role: u.role },
      create: {
        name: u.name,
        mobile: u.mobile,
        passwordHash,
        role: u.role,
        mustResetPassword: true,
        active: true,
      },
    });
    users[u.mobile] = user;
  }

  // 2. Seed 3 Employees (mapped to Verifier L1 -> HR L2 -> Client Authoriser L3)
  const verifierUser = users["9000000003"];
  const hrUser = users["9000000002"];
  const clientAuthUser = users["9000000004"];
  const employeesData = [
    {
      employeeId: "EMP001",
      name: "Arun Kumar",
      mobile: "9000000006",
      email: "arun.kumar@triptally.local",
      clientDivision: "Infosys",
      grade: "L2",
      verifierId: verifierUser.id,
      hrCoordinatorId: hrUser.id,
      clientAuthoriserId: clientAuthUser.id,
      userId: users["9000000006"].id,
    },
    {
      employeeId: "EMP002",
      name: "Meena Sharma",
      mobile: "9000000007",
      email: "meena.sharma@triptally.local",
      clientDivision: "Infosys",
      grade: "L3",
      verifierId: verifierUser.id,
      hrCoordinatorId: hrUser.id,
      clientAuthoriserId: clientAuthUser.id,
      userId: users["9000000007"].id,
    },
    {
      employeeId: "EMP003",
      name: "Karthik Rajan",
      mobile: "9000000008",
      email: "karthik.rajan@triptally.local",
      clientDivision: "TCS",
      grade: "L2",
      verifierId: verifierUser.id,
      hrCoordinatorId: hrUser.id,
      clientAuthoriserId: clientAuthUser.id,
      userId: users["9000000008"].id,
    },
  ];

  const employees: Record<string, { id: string; employeeId: string }> = {};
  for (const emp of employeesData) {
    const rec = await prisma.employee.upsert({
      where: { employeeId: emp.employeeId },
      update: {
        name: emp.name,
        clientDivision: emp.clientDivision,
        verifierId: emp.verifierId,
        userId: emp.userId,
      },
      create: emp,
    });
    employees[emp.employeeId] = rec;
  }

  // 3. Seed 2 Vehicles
  const vehiclesData = [
    { vehicleNumber: "KA-01-AB-1234", type: "Bike", employeeId: employees["EMP001"].id },
    { vehicleNumber: "TN-09-CD-5678", type: "Car", employeeId: employees["EMP002"].id },
  ];

  for (const v of vehiclesData) {
    await prisma.vehicle.upsert({
      where: { vehicleNumber: v.vehicleNumber },
      update: { type: v.type, employeeId: v.employeeId },
      create: v,
    });
  }

  // 4. Seed Claim Cycles
  const cycle1 = await prisma.claimCycle.upsert({
    where: { name: "Dec 2026 - Cycle 1" },
    update: {},
    create: {
      name: "Dec 2026 - Cycle 1",
      startDate: new Date("2026-12-01T00:00:00Z"),
      endDate: new Date("2026-12-10T23:59:59Z"),
      cutOffDate: new Date("2026-12-10T23:59:59Z"),
      lateSubmissionRule: "FLAG",
      status: "OPEN",
    },
  });

  await prisma.claimCycle.upsert({
    where: { name: "Dec 2026 - Cycle 2" },
    update: {},
    create: {
      name: "Dec 2026 - Cycle 2",
      startDate: new Date("2026-12-11T00:00:00Z"),
      endDate: new Date("2026-12-25T23:59:59Z"),
      cutOffDate: new Date("2026-12-25T23:59:59Z"),
      lateSubmissionRule: "FLAG",
      status: "OPEN",
    },
  });

  // 5. Seed 3 Allowance Rules
  const existingRules = await prisma.allowanceRule.count();
  if (existingRules === 0) {
    await prisma.allowanceRule.createMany({
      data: [
        {
          category: "Travel & Fuel",
          travelMode: "Bike",
          gradeOrCity: "All",
          reimbursementMethod: "PER_KM",
          ratePerKm: 3,
          dailyAllowanceRate: 300,
          maxLimit: 5000,
          distanceTolerancePct: 20,
          effectiveFrom: new Date("2026-01-01T00:00:00Z"),
          active: true,
        },
        {
          category: "Travel & Fuel",
          travelMode: "Car",
          gradeOrCity: "All",
          reimbursementMethod: "PER_KM",
          ratePerKm: 8,
          dailyAllowanceRate: 500,
          maxLimit: 15000,
          distanceTolerancePct: 20,
          effectiveFrom: new Date("2026-01-01T00:00:00Z"),
          active: true,
        },
        {
          category: "Local Conveyance",
          travelMode: "Public Transport",
          gradeOrCity: "All",
          reimbursementMethod: "ACTUAL_BILL",
          ratePerKm: 0,
          dailyAllowanceRate: 300,
          maxLimit: 3000,
          distanceTolerancePct: 25,
          effectiveFrom: new Date("2026-01-01T00:00:00Z"),
          active: true,
        },
      ],
    });
  }

  // 6. Seed Default System Settings
  const defaultSettings = [
    { key: "cycle_cutoff_day_1", value: "10" },
    { key: "cycle_cutoff_day_2", value: "25" },
    { key: "late_submission_policy", value: "FLAG" },
    { key: "vehicle_matching_enabled", value: "true" },
    { key: "rejection_helper_enabled", value: "false" },
    { key: "max_upload_mb", value: "10" },
  ];

  for (const s of defaultSettings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  // 7. Seed realistic sample claims across workflow stages so dashboards look vibrant immediately
  const existingClaims = await prisma.tadaClaim.count();
  if (existingClaims === 0) {
    const uploadDir = path.resolve(process.cwd(), "uploads");
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    // Create a minimal valid PDF receipt for demo attachments
    const makeSamplePdf = (title: string, text: string) => {
      const content = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 400 300] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length ${60 + title.length + text.length} >> stream
BT /F1 14 Tf 30 250 Td (${title}) Tj 0 -24 Td /F1 10 Tf (${text}) Tj ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000240 00000 n 
0000000400 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
470
%%EOF`;
      return Buffer.from(content, "utf-8");
    };

    const writeSampleFile = (filename: string, title: string, text: string) => {
      const buf = makeSamplePdf(title, text);
      const fullPath = path.join(uploadDir, filename);
      fs.writeFileSync(fullPath, buf);
      const hash = crypto.createHash("sha256").update(buf).digest("hex");
      return { size: buf.length, hash };
    };

    // Claim 1: SUBMITTED (waiting Verifier)
    const f1 = writeSampleFile(
      "seed-bill-001.pdf",
      "IndianOil Fuel Station - Receipt #INV-8821",
      "Date: 2026-12-03 | Qty: 5.0 L | Rate: Rs 105.00 | Total: Rs 525.00 | Vehicle: KA-01-AB-1234"
    );
    const claim1 = await prisma.tadaClaim.create({
      data: {
        claimRef: "TT-2026-00001",
        employeeId: employees["EMP001"].id,
        cycleId: cycle1.id,
        travelDate: new Date("2026-12-03T09:00:00Z"),
        fromLocation: "Electronic City, Bengaluru",
        toLocation: "Whitefield Client Campus",
        purpose: "Client UAT Deployment & Hardware Inspection",
        claimCategory: "Travel & Fuel",
        travelMode: "Bike",
        openingKm: 12410,
        closingKm: 12495,
        claimedDistance: 85,
        verifiedDistance: 85,
        travelAmount: 525,
        dailyAllowance: 300,
        totalAmount: 825,
        status: "SUBMITTED",
      },
    });
    const att1 = await prisma.attachment.create({
      data: {
        claimId: claim1.id,
        originalFilename: "indianoil-fuel-dec03.pdf",
        storedFilename: "seed-bill-001.pdf",
        mimeType: "application/pdf",
        fileSize: f1.size,
        sha256Hash: f1.hash,
        category: "BILL",
        uploadedById: users["9000000006"].id,
      },
    });
    await prisma.ocrRecord.create({
      data: {
        attachmentId: att1.id,
        rawText: "IndianOil Fuel Station Receipt #INV-8821 Date: 2026-12-03 Qty: 5.0 L Rate: 105.00 Total: 525.00 Vehicle: KA-01-AB-1234",
        extractedBillDate: "2026-12-03",
        extractedBillNumber: "INV-8821",
        extractedVendor: "IndianOil Fuel Station",
        extractedFuelType: "Petrol",
        extractedQuantity: 5.0,
        extractedRate: 105,
        extractedTotal: 525,
        extractedVehicleNumber: "KA-01-AB-1234",
        confidenceJson: JSON.stringify({ overall: 94, date: 96, total: 98, vendor: 92 }),
        confirmedValuesJson: JSON.stringify({
          billDate: "2026-12-03",
          billNumber: "INV-8821",
          vendor: "IndianOil Fuel Station",
          fuelType: "Petrol",
          quantity: 5.0,
          rate: 105,
          total: 525,
          vehicleNumber: "KA-01-AB-1234",
        }),
        confirmedById: users["9000000006"].id,
        confirmedAt: new Date(),
        status: "CONFIRMED",
      },
    });

    // Claim 2: VERIFIER_APPROVED (waiting Client Authoriser)
    const f2 = writeSampleFile(
      "seed-bill-002.pdf",
      "HPCL Highway Station - Bill #HP-4410",
      "Date: 2026-12-04 | Qty: 12.0 L | Rate: Rs 102.50 | Total: Rs 1230.00 | Vehicle: TN-09-CD-5678"
    );
    const claim2 = await prisma.tadaClaim.create({
      data: {
        claimRef: "TT-2026-00002",
        employeeId: employees["EMP002"].id,
        cycleId: cycle1.id,
        travelDate: new Date("2026-12-04T08:30:00Z"),
        fromLocation: "Chennai OMR Office",
        toLocation: "Sriperumbudur Plant",
        purpose: "Quarterly Audit & Client Sign-off Meeting",
        claimCategory: "Travel & Fuel",
        travelMode: "Car",
        openingKm: 45120,
        closingKm: 45274,
        claimedDistance: 154,
        verifiedDistance: 154,
        travelAmount: 1232,
        dailyAllowance: 500,
        totalAmount: 1732,
        status: "VERIFIER_APPROVED",
      },
    });
    const att2 = await prisma.attachment.create({
      data: {
        claimId: claim2.id,
        originalFilename: "hpcl-fuel-dec04.pdf",
        storedFilename: "seed-bill-002.pdf",
        mimeType: "application/pdf",
        fileSize: f2.size,
        sha256Hash: f2.hash,
        category: "BILL",
        uploadedById: users["9000000007"].id,
      },
    });
    await prisma.ocrRecord.create({
      data: {
        attachmentId: att2.id,
        rawText: "HPCL Highway Station Bill #HP-4410 Date: 2026-12-04 Qty: 12.0 L Rate: 102.50 Total: 1230.00 Vehicle: TN-09-CD-5678",
        extractedBillDate: "2026-12-04",
        extractedBillNumber: "HP-4410",
        extractedVendor: "HPCL Highway Station",
        extractedFuelType: "Petrol",
        extractedQuantity: 12,
        extractedRate: 102.5,
        extractedTotal: 1230,
        extractedVehicleNumber: "TN-09-CD-5678",
        confidenceJson: JSON.stringify({ overall: 91, date: 95, total: 94, vendor: 90 }),
        confirmedValuesJson: JSON.stringify({
          billDate: "2026-12-04",
          billNumber: "HP-4410",
          vendor: "HPCL Highway Station",
          fuelType: "Petrol",
          quantity: 12,
          rate: 102.5,
          total: 1230,
          vehicleNumber: "TN-09-CD-5678",
        }),
        confirmedById: users["9000000007"].id,
        confirmedAt: new Date(),
        status: "CONFIRMED",
      },
    });
    await prisma.approvalAction.create({
      data: {
        claimId: claim2.id,
        level: "VERIFIER",
        action: "APPROVED",
        userId: users["9000000003"].id,
        remarks: "Odometer reading and HPCL fuel receipt verified accurately.",
      },
    });

    // Claim 3: CLIENT_APPROVED (ready for HR post-authorisation batch consolidation!)
    const f3 = writeSampleFile(
      "seed-bill-003.pdf",
      "Bharat Petroleum - Bill #BP-9012",
      "Date: 2026-12-02 | Qty: 8.0 L | Rate: Rs 104.00 | Total: Rs 832.00 | Vehicle: KA-01-AB-1234"
    );
    const claim3 = await prisma.tadaClaim.create({
      data: {
        claimRef: "TT-2026-00003",
        employeeId: employees["EMP001"].id,
        cycleId: cycle1.id,
        travelDate: new Date("2026-12-02T10:00:00Z"),
        fromLocation: "Bengaluru HQ",
        toLocation: "Mysuru Infosys Campus",
        purpose: "On-site Training Delivery & System Handover",
        claimCategory: "Outstation Travel",
        travelMode: "Bike",
        openingKm: 12120,
        closingKm: 12398,
        claimedDistance: 278,
        verifiedDistance: 278,
        travelAmount: 834,
        dailyAllowance: 300,
        totalAmount: 1134,
        status: "CLIENT_APPROVED",
      },
    });
    const att3 = await prisma.attachment.create({
      data: {
        claimId: claim3.id,
        originalFilename: "bpcl-mysuru-dec02.pdf",
        storedFilename: "seed-bill-003.pdf",
        mimeType: "application/pdf",
        fileSize: f3.size,
        sha256Hash: f3.hash,
        category: "BILL",
        uploadedById: users["9000000006"].id,
      },
    });
    await prisma.ocrRecord.create({
      data: {
        attachmentId: att3.id,
        rawText: "Bharat Petroleum Bill #BP-9012 Date: 2026-12-02 Qty: 8.0 L Rate: 104.00 Total: 832.00 Vehicle: KA-01-AB-1234",
        extractedBillDate: "2026-12-02",
        extractedBillNumber: "BP-9012",
        extractedVendor: "Bharat Petroleum",
        extractedFuelType: "Petrol",
        extractedQuantity: 8,
        extractedRate: 104,
        extractedTotal: 832,
        extractedVehicleNumber: "KA-01-AB-1234",
        confidenceJson: JSON.stringify({ overall: 96, date: 97, total: 98, vendor: 95 }),
        confirmedValuesJson: JSON.stringify({
          billDate: "2026-12-02",
          billNumber: "BP-9012",
          vendor: "Bharat Petroleum",
          fuelType: "Petrol",
          quantity: 8,
          rate: 104,
          total: 832,
          vehicleNumber: "KA-01-AB-1234",
        }),
        confirmedById: users["9000000006"].id,
        confirmedAt: new Date(),
        status: "CONFIRMED",
      },
    });
    await prisma.approvalAction.createMany({
      data: [
        {
          claimId: claim3.id,
          level: "VERIFIER",
          action: "APPROVED",
          userId: users["9000000003"].id,
          remarks: "Distance matches Bengaluru–Mysuru round trip.",
        },
        {
          claimId: claim3.id,
          level: "CLIENT_AUTHORISER",
          action: "APPROVED",
          userId: users["9000000004"].id,
          remarks: "Approved for Infosys Dec Cycle 1 settlement.",
        },
      ],
    });

    // Claim 4: VERIFIER_RETURNED (so employee can test resubmission!)
    const f4 = writeSampleFile(
      "seed-bill-004.pdf",
      "Metro Transit Ticket #MT-302",
      "Date: 2026-12-05 | Fare: Rs 450.00 | TCS Siruseri"
    );
    const claim4 = await prisma.tadaClaim.create({
      data: {
        claimRef: "TT-2026-00004",
        employeeId: employees["EMP003"].id,
        cycleId: cycle1.id,
        travelDate: new Date("2026-12-05T11:00:00Z"),
        fromLocation: "Guindy Station",
        toLocation: "TCS Siruseri Campus",
        purpose: "Server Rack Maintenance Visit",
        claimCategory: "Local Conveyance",
        travelMode: "Public Transport",
        claimedDistance: 32,
        travelAmount: 650,
        dailyAllowance: 300,
        totalAmount: 950,
        status: "VERIFIER_RETURNED",
      },
    });
    const att4 = await prisma.attachment.create({
      data: {
        claimId: claim4.id,
        originalFilename: "metro-receipt-dec05.pdf",
        storedFilename: "seed-bill-004.pdf",
        mimeType: "application/pdf",
        fileSize: f4.size,
        sha256Hash: f4.hash,
        category: "BILL",
        uploadedById: users["9000000008"].id,
      },
    });
    await prisma.ocrRecord.create({
      data: {
        attachmentId: att4.id,
        rawText: "Metro Transit Ticket #MT-302 Date: 2026-12-05 Fare: 450.00",
        extractedBillDate: "2026-12-05",
        extractedBillNumber: "MT-302",
        extractedVendor: "Metro Transit",
        extractedTotal: 450,
        confidenceJson: JSON.stringify({ overall: 82, date: 88, total: 85 }),
        status: "COMPLETED",
      },
    });
    await prisma.claimFlag.create({
      data: {
        claimId: claim4.id,
        flagType: "AMOUNT_MISMATCH",
        severity: "HIGH",
        details: "Claimed travel amount (₹650.00) differs from OCR bill total (₹450.00).",
      },
    });
    await prisma.approvalAction.create({
      data: {
        claimId: claim4.id,
        level: "VERIFIER",
        action: "RETURNED",
        userId: users["9000000003"].id,
        reasonCode: "AMOUNT_MISMATCH",
        originalNote: "Bill shows 450 but claimed 650, please attach return cab receipt or correct amount.",
        remarks: "Please verify the claimed travel amount (₹650) against the attached receipt (₹450) and upload any missing return ticket.",
        helperUsed: false,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: users["9000000001"].id,
        action: "SYSTEM_SEED",
        entityType: "System",
        entityId: "seed-v1",
        newValueJson: JSON.stringify({ users: 8, employees: 3, vehicles: 2, claims: 4 }),
      },
    });
  }

  console.log("TripTally seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

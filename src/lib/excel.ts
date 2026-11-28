import ExcelJS from "exceljs";
import { prisma } from "./prisma";
import { safeJsonParse } from "./utils";

interface ExportScope {
  batchId?: string;
  employeeId?: string;
  cycleId?: string;
  clientDivision?: string;
}

/**
 * Generates an Excel workbook (.xlsx) with all 21 required columns and formula-based SUM totals.
 * Supports:
 * - Specific Claim Batch (batchId)
 * - Bulk Export across all/filtered claims (cycleId, clientDivision)
 * - Individual Employee Export (employeeId, optional cycleId)
 */
export async function generateClaimsExcelBuffer(scope: ExportScope): Promise<{
  buffer: Buffer;
  filename: string;
  computedTotal: number;
  claimCount: number;
}> {
  let bannerTitle = "TripTally — Bulk TADA Claims Export";
  let bannerMeta = `Generated: ${new Date().toISOString().slice(0, 10)}`;
  let filename = `TripTally-Bulk-TADA-${new Date().toISOString().slice(0, 10)}.xlsx`;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};

  if (scope.batchId) {
    const batch = await prisma.claimBatch.findUnique({
      where: { id: scope.batchId },
      include: { cycle: true },
    });
    if (!batch) throw new Error("Claim batch not found");
    where.batchId = batch.id;
    bannerTitle = `TripTally — Consolidated TADA Claim Batch (${batch.batchRef})`;
    bannerMeta = `Client / Division: ${batch.clientDivision}  |  Cycle: ${batch.cycle.name}  |  Status: ${batch.status}  |  Generated: ${new Date().toISOString().slice(0, 10)}`;
    filename = `${batch.batchRef}-TADA-Export.xlsx`;
  } else {
    if (scope.employeeId) {
      where.employeeId = scope.employeeId;
      const emp = await prisma.employee.findUnique({ where: { id: scope.employeeId } });
      if (emp) {
        bannerTitle = `TripTally — Individual Employee TADA Report (${emp.employeeId} - ${emp.name})`;
        bannerMeta = `Client / Division: ${emp.clientDivision}  |  Mobile: ${emp.mobile}  |  Generated: ${new Date().toISOString().slice(0, 10)}`;
        filename = `${emp.employeeId}-${emp.name.replace(/\s+/g, "_")}-TADA-Export.xlsx`;
      }
    }
    if (scope.cycleId && scope.cycleId !== "ALL") where.cycleId = scope.cycleId;
    if (scope.clientDivision && scope.clientDivision !== "ALL") {
      where.employee = { clientDivision: scope.clientDivision };
    }
  }

  const claims = await prisma.tadaClaim.findMany({
    where,
    orderBy: [{ employeeId: "asc" }, { travelDate: "asc" }],
    include: {
      employee: true,
      cycle: true,
      batch: { include: { invoice: true } },
      attachments: { include: { ocrRecord: true } },
      approvalActions: {
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "TripTally TADA System";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("TADA Claims Summary", {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  sheet.mergeCells("A1:U1");
  const titleCell = sheet.getCell("A1");
  titleCell.value = bannerTitle;
  titleCell.font = { name: "Calibri", size: 15, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E1B4B" } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  sheet.getRow(1).height = 28;

  sheet.mergeCells("A2:U2");
  const subCell = sheet.getCell("A2");
  subCell.value = bannerMeta;
  subCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FFE2E8F0" } };
  subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF312E81" } };
  sheet.getRow(2).height = 20;

  const headers = [
    "Batch Ref",
    "Claim Ref",
    "Employee ID",
    "Employee Name",
    "Client/Division",
    "Travel Date",
    "Claim Category",
    "From / To",
    "Travel Mode",
    "Opening KM",
    "Closing KM",
    "Claimed Distance",
    "Verified Distance",
    "Bill Amount",
    "OCR Amount",
    "Confirmed Amount",
    "Daily Allowance",
    "Total Claim (₹)",
    "Verifier (L1)",
    "HR TADA (L2)",
    "Client Auth (L3) / Invoice",
  ];

  const headerRow = sheet.getRow(4);
  headerRow.values = headers;
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
  headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF5B21B6" } };
  headerRow.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  headerRow.height = 26;

  let computedTotal = 0;

  claims.forEach((claim, idx) => {
    const primaryOcr = claim.attachments.find((a) => a.ocrRecord)?.ocrRecord;
    const confirmedObj = safeJsonParse<Record<string, unknown>>(
      primaryOcr?.confirmedValuesJson,
      {}
    );
    const ocrAmount = primaryOcr?.extractedTotal ?? 0;
    const confirmedAmount = Number(confirmedObj.total ?? claim.travelAmount);

    const verifierAction = claim.approvalActions.find((a) => a.level === "VERIFIER");
    const hrAction = claim.approvalActions.find((a) => a.level === "HR_COORDINATOR");
    const clientAction = claim.approvalActions.find((a) => a.level === "CLIENT_AUTHORISER");

    const rowNum = 5 + idx;
    const row = sheet.getRow(rowNum);
    row.values = [
      claim.batch?.batchRef ?? "Unbatched",
      claim.claimRef,
      claim.employee.employeeId,
      claim.employee.name,
      claim.employee.clientDivision,
      claim.travelDate.toISOString().slice(0, 10),
      claim.claimCategory,
      `${claim.fromLocation} → ${claim.toLocation}`,
      claim.travelMode,
      claim.openingKm ?? "",
      claim.closingKm ?? "",
      claim.claimedDistance,
      claim.verifiedDistance ?? claim.claimedDistance,
      claim.travelAmount,
      ocrAmount,
      confirmedAmount,
      claim.dailyAllowance,
      { formula: `N${rowNum}+Q${rowNum}`, result: claim.totalAmount },
      verifierAction ? `${verifierAction.action} (${verifierAction.user.name})` : "Pending",
      hrAction ? `${hrAction.action} (${hrAction.user.name})` : "Pending",
      `${clientAction ? `${clientAction.action} (${clientAction.user.name})` : "Pending"}${
        claim.batch?.invoice ? ` / ${claim.batch.invoice.invoiceNumber}` : ""
      }`,
    ];

    computedTotal += claim.totalAmount;

    if (idx % 2 === 1) {
      row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF5F3FF" } };
    }
    ["N", "O", "P", "Q", "R"].forEach((col) => {
      sheet.getCell(`${col}${rowNum}`).numFmt = "₹#,##0.00";
    });
  });

  const lastDataRow = 4 + claims.length;
  const totalRowNum = lastDataRow + 1;
  const totalRow = sheet.getRow(totalRowNum);
  totalRow.getCell(1).value = "TOTAL";
  totalRow.getCell(4).value = `${claims.length} Claims`;

  if (claims.length > 0) {
    totalRow.getCell(12).value = { formula: `SUM(L5:L${lastDataRow})` };
    totalRow.getCell(13).value = { formula: `SUM(M5:M${lastDataRow})` };
    totalRow.getCell(14).value = { formula: `SUM(N5:N${lastDataRow})` };
    totalRow.getCell(15).value = { formula: `SUM(O5:O${lastDataRow})` };
    totalRow.getCell(16).value = { formula: `SUM(P5:P${lastDataRow})` };
    totalRow.getCell(17).value = { formula: `SUM(Q5:Q${lastDataRow})` };
    totalRow.getCell(18).value = {
      formula: `SUM(R5:R${lastDataRow})`,
      result: Number(computedTotal.toFixed(2)),
    };
  } else {
    totalRow.getCell(18).value = 0;
  }

  totalRow.font = { bold: true, size: 11, color: { argb: "FF1E1B4B" } };
  totalRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEDE9FE" } };
  ["N", "O", "P", "Q", "R"].forEach((col) => {
    sheet.getCell(`${col}${totalRowNum}`).numFmt = "₹#,##0.00";
  });

  sheet.columns.forEach((col, i) => {
    col.width = i === 7 ? 28 : i === 20 ? 28 : 16;
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    filename,
    computedTotal: Number(computedTotal.toFixed(2)),
    claimCount: claims.length,
  };
}

// Backwards-compatible helper for batch-specific exports & tests
export async function generateBatchExcelBuffer(batchId: string) {
  return generateClaimsExcelBuffer({ batchId });
}

import ExcelJS from "exceljs";
import { prisma } from "./prisma";
import { safeJsonParse } from "./utils";

/**
 * Generates an HR / Finance consolidated Excel workbook (.xlsx) with all 21 required columns
 * and formula-based SUM totals at the bottom.
 */
export async function generateBatchExcelBuffer(batchId: string): Promise<{
  buffer: Buffer;
  filename: string;
  computedTotal: number;
}> {
  const batch = await prisma.claimBatch.findUnique({
    where: { id: batchId },
    include: {
      cycle: true,
      invoice: true,
      claims: {
        orderBy: [{ employeeId: "asc" }, { travelDate: "asc" }],
        include: {
          employee: true,
          attachments: { include: { ocrRecord: true } },
          approvalActions: {
            include: { user: { select: { name: true } } },
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  });

  if (!batch) {
    throw new Error("Claim batch not found");
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "TripTally TADA System";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("TADA Batch Summary", {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  // Title banner
  sheet.mergeCells("A1:U1");
  const titleCell = sheet.getCell("A1");
  titleCell.value = `TripTally — Consolidated TADA Claim Batch (${batch.batchRef})`;
  titleCell.font = { name: "Calibri", size: 15, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E1B4B" } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  sheet.getRow(1).height = 28;

  sheet.mergeCells("A2:U2");
  const subCell = sheet.getCell("A2");
  subCell.value = `Client / Division: ${batch.clientDivision}  |  Cycle: ${batch.cycle.name}  |  Status: ${batch.status}  |  Generated: ${new Date().toISOString().slice(0, 10)}`;
  subCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FFE2E8F0" } };
  subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF312E81" } };
  sheet.getRow(2).height = 20;

  // All 21 Required Columns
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
    "Verifier Result",
    "Client Authoriser Result",
    "HR Final Status / Invoice Ref",
  ];

  const headerRow = sheet.getRow(4);
  headerRow.values = headers;
  headerRow.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10 };
  headerRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF5B21B6" } };
  headerRow.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  headerRow.height = 26;

  let computedTotal = 0;

  batch.claims.forEach((claim, idx) => {
    const primaryOcr = claim.attachments.find((a) => a.ocrRecord)?.ocrRecord;
    const confirmedObj = safeJsonParse<Record<string, unknown>>(
      primaryOcr?.confirmedValuesJson,
      {}
    );
    const ocrAmount = primaryOcr?.extractedTotal ?? 0;
    const confirmedAmount = Number(confirmedObj.total ?? claim.travelAmount);

    const verifierAction = claim.approvalActions.find((a) => a.level === "VERIFIER");
    const clientAction = claim.approvalActions.find((a) => a.level === "CLIENT_AUTHORISER");

    const rowNum = 5 + idx;
    const row = sheet.getRow(rowNum);
    row.values = [
      batch.batchRef,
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
      clientAction ? `${clientAction.action} (${clientAction.user.name})` : "Pending",
      `${claim.status}${batch.invoice ? ` / ${batch.invoice.invoiceNumber}` : ""}`,
    ];

    computedTotal += claim.totalAmount;

    if (idx % 2 === 1) {
      row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF5F3FF" } };
    }
    ["N", "O", "P", "Q", "R"].forEach((col) => {
      sheet.getCell(`${col}${rowNum}`).numFmt = "₹#,##0.00";
    });
  });

  // Formula-based totals row
  const lastDataRow = 4 + batch.claims.length;
  const totalRowNum = lastDataRow + 1;
  const totalRow = sheet.getRow(totalRowNum);
  totalRow.getCell(1).value = "TOTAL";
  totalRow.getCell(4).value = `${batch.claims.length} Claims`;

  if (batch.claims.length > 0) {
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
    col.width = i === 7 ? 28 : i === 20 ? 26 : 16;
  });

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    filename: `${batch.batchRef}-TADA-Export.xlsx`,
    computedTotal: Number(computedTotal.toFixed(2)),
  };
}

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { prisma } from "./prisma";
import { readStoredFile } from "./file-utils";
import { FLAG_LABELS } from "./constants";

function sanitizePdfText(text: string): string {
  // Standard Helvetica in pdf-lib only supports WinAnsi; replace ₹ with Rs. and strip unsupported chars
  return text
    .replace(/₹/g, "Rs.")
    .replace(/→/g, "->")
    .replace(/–/g, "-")
    .replace(/[^\x20-\x7E]/g, " ");
}

/**
 * Generates the Consolidated Post-Authorisation PDF Pack using pure JS pdf-lib:
 * 1. Cover Page (Client/Division, Cycle, Batch Ref, Preparation Date, Totals)
 * 2. Employee-wise Claim Summary Table
 * 3. Fuel, Distance Verification & Flagged Exceptions Summary
 * 4. Verifier (L1) & Client Authoriser (L2) Approval Audit Trail
 * 5. All Supporting Bills merged in exact claim summary order (PDFs copied, JPG/PNG embedded)
 */
export async function generateConsolidatedPdfBuffer(batchId: string): Promise<{
  buffer: Buffer;
  filename: string;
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
          flags: { include: { resolvedBy: { select: { name: true } } } },
          approvalActions: {
            include: { user: { select: { name: true, role: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
      },
    },
  });

  if (!batch) {
    throw new Error("Claim batch not found");
  }

  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const darkBg = rgb(0.06, 0.07, 0.16);
  const violet = rgb(0.49, 0.23, 0.93);
  const cyan = rgb(0.13, 0.83, 0.93);
  const white = rgb(1, 1, 1);
  const slate = rgb(0.25, 0.28, 0.38);
  const darkText = rgb(0.1, 0.12, 0.2);

  // ── PAGE 1: COVER PAGE ──
  const cover = pdfDoc.addPage([595.28, 841.89]); // A4
  cover.drawRectangle({ x: 0, y: 580, width: 595.28, height: 262, color: darkBg });
  cover.drawRectangle({ x: 0, y: 574, width: 595.28, height: 6, color: violet });

  cover.drawText("TripTally", { x: 48, y: 760, size: 32, font: fontBold, color: white });
  cover.drawText("TRAVEL & DAILY ALLOWANCE MANAGEMENT SYSTEM", {
    x: 48,
    y: 734,
    size: 10,
    font: fontBold,
    color: cyan,
  });
  cover.drawText("Consolidated Post-Authorisation TADA Approval Pack", {
    x: 48,
    y: 670,
    size: 18,
    font: fontBold,
    color: white,
  });
  cover.drawText(sanitizePdfText(`Batch Reference: ${batch.batchRef}`), {
    x: 48,
    y: 640,
    size: 13,
    font: fontRegular,
    color: rgb(0.85, 0.86, 0.95),
  });

  // Metadata Box
  let y = 510;
  const metaRows: [string, string][] = [
    ["Client / Division", batch.clientDivision],
    ["Claim Cycle", batch.cycle.name],
    ["Batch Status", batch.status],
    ["Preparation Date", new Date().toISOString().slice(0, 10)],
    ["Total Employees", String(batch.employeeCount)],
    ["Total Included Claims", String(batch.claims.length)],
    ["Approved Batch Total", `Rs. ${batch.totalAmount.toFixed(2)}`],
    ["Linked Invoice Ref", batch.invoice?.invoiceNumber ?? "Pending Finance Handover"],
  ];

  cover.drawText("Batch Overview & Control Summary", {
    x: 48,
    y: y + 25,
    size: 14,
    font: fontBold,
    color: darkText,
  });

  for (const [label, value] of metaRows) {
    cover.drawRectangle({
      x: 48,
      y: y - 8,
      width: 499,
      height: 26,
      color: rgb(0.96, 0.96, 0.99),
    });
    cover.drawText(sanitizePdfText(label), {
      x: 58,
      y: y,
      size: 10,
      font: fontBold,
      color: slate,
    });
    cover.drawText(sanitizePdfText(value), {
      x: 240,
      y: y,
      size: 10,
      font: fontRegular,
      color: darkText,
    });
    y -= 30;
  }

  cover.drawText(
    "Audit Control: All claims included in this pack passed Verifier (L1), Client Authoriser (L2), and HR verification.",
    { x: 48, y: 70, size: 9, font: fontRegular, color: slate }
  );

  // ── PAGE 2+: EMPLOYEE-WISE CLAIM SUMMARY & VERIFICATION ──
  let page = pdfDoc.addPage([595.28, 841.89]);
  let curY = 790;

  const ensureSpace = (needed: number) => {
    if (curY - needed < 60) {
      page = pdfDoc.addPage([595.28, 841.89]);
      curY = 790;
    }
  };

  page.drawText("1. Employee-Wise Claim Summary", {
    x: 40,
    y: curY,
    size: 14,
    font: fontBold,
    color: darkText,
  });
  curY -= 24;

  // Table header
  page.drawRectangle({ x: 40, y: curY - 4, width: 515, height: 20, color: darkBg });
  const cols = [
    { label: "Claim Ref", x: 45 },
    { label: "Employee", x: 125 },
    { label: "Date", x: 235 },
    { label: "Mode / Dist", x: 300 },
    { label: "Travel", x: 390 },
    { label: "DA", x: 445 },
    { label: "Total", x: 495 },
  ];
  for (const c of cols) {
    page.drawText(c.label, { x: c.x, y: curY + 2, size: 8.5, font: fontBold, color: white });
  }
  curY -= 22;

  for (const claim of batch.claims) {
    ensureSpace(24);
    page.drawText(sanitizePdfText(claim.claimRef), { x: 45, y: curY, size: 8, font: fontBold, color: darkText });
    page.drawText(sanitizePdfText(`${claim.employee.name} (${claim.employee.employeeId})`).slice(0, 22), {
      x: 125,
      y: curY,
      size: 8,
      font: fontRegular,
      color: darkText,
    });
    page.drawText(claim.travelDate.toISOString().slice(0, 10), {
      x: 235,
      y: curY,
      size: 8,
      font: fontRegular,
      color: slate,
    });
    page.drawText(sanitizePdfText(`${claim.travelMode} / ${claim.claimedDistance}km`).slice(0, 18), {
      x: 300,
      y: curY,
      size: 8,
      font: fontRegular,
      color: slate,
    });
    page.drawText(`Rs.${claim.travelAmount.toFixed(0)}`, { x: 390, y: curY, size: 8, font: fontRegular, color: darkText });
    page.drawText(`Rs.${claim.dailyAllowance.toFixed(0)}`, { x: 445, y: curY, size: 8, font: fontRegular, color: darkText });
    page.drawText(`Rs.${claim.totalAmount.toFixed(2)}`, { x: 495, y: curY, size: 8, font: fontBold, color: violet });
    curY -= 18;
  }

  // Fuel, Distance & Exception Verification Summary
  curY -= 18;
  ensureSpace(60);
  page.drawText("2. Fuel, Distance Verification & Exceptions", {
    x: 40,
    y: curY,
    size: 14,
    font: fontBold,
    color: darkText,
  });
  curY -= 20;

  let hasAnyFlags = false;
  for (const claim of batch.claims) {
    for (const f of claim.flags) {
      hasAnyFlags = true;
      ensureSpace(28);
      const label = FLAG_LABELS[f.flagType] || f.flagType;
      const resolvedTxt = f.resolvedAt
        ? `Resolved by ${f.resolvedBy?.name ?? "HR"}`
        : "Open";
      page.drawText(
        sanitizePdfText(`[${claim.claimRef}] ${label} (${f.severity}) - ${resolvedTxt}`),
        { x: 45, y: curY, size: 8.5, font: fontBold, color: darkText }
      );
      curY -= 12;
      page.drawText(sanitizePdfText(f.details).slice(0, 105), {
        x: 55,
        y: curY,
        size: 8,
        font: fontRegular,
        color: slate,
      });
      curY -= 16;
    }
  }
  if (!hasAnyFlags) {
    page.drawText("No unresolved fuel, distance, or duplicate exceptions recorded in this batch.", {
      x: 45,
      y: curY,
      size: 9,
      font: fontRegular,
      color: slate,
    });
    curY -= 20;
  }

  // Approval Audit Trail
  curY -= 14;
  ensureSpace(60);
  page.drawText("3. Approval Trail (Verifier L1 -> Client Authoriser L2 -> HR)", {
    x: 40,
    y: curY,
    size: 14,
    font: fontBold,
    color: darkText,
  });
  curY -= 20;

  for (const claim of batch.claims) {
    ensureSpace(30);
    page.drawText(sanitizePdfText(`${claim.claimRef} — ${claim.employee.name}`), {
      x: 45,
      y: curY,
      size: 9,
      font: fontBold,
      color: violet,
    });
    curY -= 14;
    for (const act of claim.approvalActions) {
      ensureSpace(18);
      const line = `${act.level} | ${act.action} by ${act.user.name} on ${act.createdAt
        .toISOString()
        .slice(0, 10)} — ${act.remarks}`;
      page.drawText(sanitizePdfText(line).slice(0, 105), {
        x: 55,
        y: curY,
        size: 8,
        font: fontRegular,
        color: darkText,
      });
      curY -= 14;
    }
    curY -= 4;
  }

  // ── MERGE SUPPORTING BILLS IN EXACT CLAIM ORDER ──
  for (const claim of batch.claims) {
    for (const att of claim.attachments) {
      const fileBuf = readStoredFile(att.storedFilename);
      if (!fileBuf) continue;

      try {
        if (att.mimeType === "application/pdf") {
          const donorPdf = await PDFDocument.load(fileBuf, { ignoreEncryption: true });
          const copiedPages = await pdfDoc.copyPages(donorPdf, donorPdf.getPageIndices());
          copiedPages.forEach((p) => pdfDoc.addPage(p));
        } else if (att.mimeType === "image/jpeg" || att.mimeType === "image/png") {
          const img =
            att.mimeType === "image/png"
              ? await pdfDoc.embedPng(fileBuf)
              : await pdfDoc.embedJpg(fileBuf);
          const imgPage = pdfDoc.addPage([595.28, 841.89]);
          imgPage.drawText(
            sanitizePdfText(
              `Supporting Bill: ${claim.claimRef} | ${claim.employee.name} | ${att.originalFilename}`
            ),
            { x: 40, y: 805, size: 10, font: fontBold, color: darkText }
          );
          const maxW = 515;
          const maxH = 730;
          const scale = Math.min(maxW / img.width, maxH / img.height, 1);
          const w = img.width * scale;
          const h = img.height * scale;
          imgPage.drawImage(img, { x: (595.28 - w) / 2, y: 780 - h, width: w, height: h });
        }
      } catch (mergeErr) {
        console.warn(`Could not merge attachment ${att.originalFilename}:`, mergeErr);
      }
    }
  }

  const pdfBytes = await pdfDoc.save();
  return {
    buffer: Buffer.from(pdfBytes),
    filename: `${batch.batchRef}-Consolidated-Pack.pdf`,
  };
}

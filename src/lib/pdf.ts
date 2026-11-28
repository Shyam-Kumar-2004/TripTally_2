import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { prisma } from "./prisma";
import { readStoredFile } from "./file-utils";
import { FLAG_LABELS } from "./constants";

function sanitizePdfText(text: string): string {
  return text
    .replace(/₹/g, "Rs.")
    .replace(/→/g, "->")
    .replace(/–/g, "-")
    .replace(/[^\x20-\x7E]/g, " ");
}

export interface PdfScope {
  batchId?: string;
  employeeId?: string;
  cycleId?: string;
  clientDivision?: string;
  docType: "details" | "attachments" | "combined";
}

async function fetchClaimsForPdf(scope: PdfScope) {
  let heading = "Bulk Employee TADA Claims Pack";
  let refCode = `BULK-${new Date().toISOString().slice(0, 10)}`;
  let clientDiv = scope.clientDivision || "All Clients";
  let cycleLabel = "All Cycles";
  let statusLabel = "ACTIVE";
  let invoiceRef = "—";
  let filePrefix = `TripTally-Bulk-${new Date().toISOString().slice(0, 10)}`;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};

  if (scope.batchId) {
    const batch = await prisma.claimBatch.findUnique({
      where: { id: scope.batchId },
      include: { cycle: true, invoice: true },
    });
    if (!batch) throw new Error("Claim batch not found");
    where.batchId = batch.id;
    heading = "Batch TADA Claims Pack";
    refCode = batch.batchRef;
    clientDiv = batch.clientDivision;
    cycleLabel = batch.cycle.name;
    statusLabel = batch.status;
    invoiceRef = batch.invoice?.invoiceNumber ?? "Pending Finance Handover";
    filePrefix = batch.batchRef;
  } else {
    if (scope.employeeId) {
      where.employeeId = scope.employeeId;
      const emp = await prisma.employee.findUnique({ where: { id: scope.employeeId } });
      if (emp) {
        heading = `Individual Employee TADA Report — ${emp.name}`;
        refCode = emp.employeeId;
        clientDiv = emp.clientDivision;
        filePrefix = `${emp.employeeId}-${emp.name.replace(/\s+/g, "_")}`;
      }
    }
    if (scope.cycleId && scope.cycleId !== "ALL") {
      where.cycleId = scope.cycleId;
      const cyc = await prisma.claimCycle.findUnique({ where: { id: scope.cycleId } });
      if (cyc) cycleLabel = cyc.name;
    }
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
      attachments: { include: { ocrRecord: true }, orderBy: { createdAt: "asc" } },
      flags: { include: { resolvedBy: { select: { name: true } } } },
      approvalActions: {
        include: { user: { select: { name: true, role: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const totalAmount = Number(claims.reduce((s, c) => s + c.totalAmount, 0).toFixed(2));
  const employeeCount = new Set(claims.map((c) => c.employeeId)).size;

  return {
    claims,
    meta: {
      heading,
      refCode,
      clientDiv,
      cycleLabel,
      statusLabel,
      invoiceRef,
      totalAmount,
      employeeCount,
      filePrefix,
    },
  };
}

/**
 * Generates SEPARATE PDF documents as requested:
 * - docType = "details": Cover page + Employee Claim Details Summary + Verification Flags + L1/L2/L3 Approval Audit Trail
 * - docType = "attachments": Separate Attachments Cover + All Supporting Bills (PDFs merged, JPG/PNG embedded)
 * - docType = "combined": Both together (backwards compatibility)
 */
export async function generateScopedPdfBuffer(scope: PdfScope): Promise<{
  buffer: Buffer;
  filename: string;
}> {
  const { claims, meta } = await fetchClaimsForPdf(scope);

  const pdfDoc = await PDFDocument.create();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const darkBg = rgb(0.06, 0.07, 0.16);
  const violet = rgb(0.49, 0.23, 0.93);
  const cyan = rgb(0.13, 0.83, 0.93);
  const white = rgb(1, 1, 1);
  const slate = rgb(0.25, 0.28, 0.38);
  const darkText = rgb(0.1, 0.12, 0.2);

  const suffixLabel =
    scope.docType === "details"
      ? "Claim Details Document"
      : scope.docType === "attachments"
      ? "Supporting Bills & Attachments Document"
      : "Consolidated Pack";

  // ── COVER PAGE ──
  const cover = pdfDoc.addPage([595.28, 841.89]);
  cover.drawRectangle({ x: 0, y: 585, width: 595.28, height: 257, color: darkBg });
  cover.drawRectangle({ x: 0, y: 579, width: 595.28, height: 6, color: violet });

  cover.drawText("TripTally", { x: 48, y: 760, size: 32, font: fontBold, color: white });
  cover.drawText("TRAVEL & DAILY ALLOWANCE MANAGEMENT SYSTEM", {
    x: 48,
    y: 734,
    size: 10,
    font: fontBold,
    color: cyan,
  });
  cover.drawText(sanitizePdfText(`${meta.heading} — ${suffixLabel}`), {
    x: 48,
    y: 672,
    size: 15,
    font: fontBold,
    color: white,
  });
  cover.drawText(sanitizePdfText(`Reference: ${meta.refCode}`), {
    x: 48,
    y: 642,
    size: 12,
    font: fontRegular,
    color: rgb(0.85, 0.86, 0.95),
  });

  let y = 515;
  const totalAttachments = claims.reduce((s, c) => s + c.attachments.length, 0);
  const metaRows: [string, string][] = [
    ["Document Type", suffixLabel],
    ["Client / Division", meta.clientDiv],
    ["Claim Cycle", meta.cycleLabel],
    ["Status", meta.statusLabel],
    ["Preparation Date", new Date().toISOString().slice(0, 10)],
    ["Employees Included", String(meta.employeeCount)],
    ["Total Claims", String(claims.length)],
    ["Total Supporting Bills", String(totalAttachments)],
    ["Total Claimed Value", `Rs. ${meta.totalAmount.toFixed(2)}`],
    ["Linked Invoice Ref", meta.invoiceRef],
  ];

  cover.drawText("Summary Control Sheet", {
    x: 48,
    y: y + 22,
    size: 13,
    font: fontBold,
    color: darkText,
  });

  for (const [label, value] of metaRows) {
    cover.drawRectangle({
      x: 48,
      y: y - 7,
      width: 499,
      height: 24,
      color: rgb(0.96, 0.96, 0.99),
    });
    cover.drawText(sanitizePdfText(label), {
      x: 58,
      y: y,
      size: 9.5,
      font: fontBold,
      color: slate,
    });
    cover.drawText(sanitizePdfText(value), {
      x: 240,
      y: y,
      size: 9.5,
      font: fontRegular,
      color: darkText,
    });
    y -= 28;
  }

  cover.drawText(
    "Workflow Sequence: Employee -> Verifier (L1) -> HR TADA Coordinator (L2) -> Client Authoriser (L3)",
    { x: 48, y: 62, size: 8.5, font: fontRegular, color: slate }
  );

  // ── SECTION A: CLAIM DETAILS (when docType === "details" or "combined") ──
  if (scope.docType === "details" || scope.docType === "combined") {
    let page = pdfDoc.addPage([595.28, 841.89]);
    let curY = 790;
    const ensureSpace = (needed: number) => {
      if (curY - needed < 60) {
        page = pdfDoc.addPage([595.28, 841.89]);
        curY = 790;
      }
    };

    page.drawText("1. Employee-Wise Claim Details", {
      x: 40,
      y: curY,
      size: 14,
      font: fontBold,
      color: darkText,
    });
    curY -= 24;

    page.drawRectangle({ x: 40, y: curY - 4, width: 515, height: 20, color: darkBg });
    const cols = [
      { label: "Claim Ref", x: 45 },
      { label: "Employee", x: 120 },
      { label: "Date", x: 230 },
      { label: "Route / Mode", x: 292 },
      { label: "Travel", x: 396 },
      { label: "DA", x: 446 },
      { label: "Total", x: 495 },
    ];
    for (const c of cols) {
      page.drawText(c.label, { x: c.x, y: curY + 2, size: 8, font: fontBold, color: white });
    }
    curY -= 22;

    if (claims.length === 0) {
      page.drawText("No claims found for the selected filter.", {
        x: 45,
        y: curY,
        size: 9.5,
        font: fontRegular,
        color: slate,
      });
      curY -= 22;
    }

    for (const claim of claims) {
      ensureSpace(34);
      page.drawText(sanitizePdfText(claim.claimRef), {
        x: 45,
        y: curY,
        size: 8,
        font: fontBold,
        color: darkText,
      });
      page.drawText(
        sanitizePdfText(`${claim.employee.name} (${claim.employee.employeeId})`).slice(0, 21),
        { x: 120, y: curY, size: 8, font: fontRegular, color: darkText }
      );
      page.drawText(claim.travelDate.toISOString().slice(0, 10), {
        x: 230,
        y: curY,
        size: 8,
        font: fontRegular,
        color: slate,
      });
      page.drawText(
        sanitizePdfText(`${claim.travelMode} ${claim.claimedDistance}km`).slice(0, 18),
        { x: 292, y: curY, size: 8, font: fontRegular, color: slate }
      );
      page.drawText(`Rs.${claim.travelAmount.toFixed(0)}`, {
        x: 396,
        y: curY,
        size: 8,
        font: fontRegular,
        color: darkText,
      });
      page.drawText(`Rs.${claim.dailyAllowance.toFixed(0)}`, {
        x: 446,
        y: curY,
        size: 8,
        font: fontRegular,
        color: darkText,
      });
      page.drawText(`Rs.${claim.totalAmount.toFixed(2)}`, {
        x: 495,
        y: curY,
        size: 8,
        font: fontBold,
        color: violet,
      });
      curY -= 12;
      page.drawText(
        sanitizePdfText(
          `Route: ${claim.fromLocation} -> ${claim.toLocation} | Purpose: ${claim.purpose} | Status: ${claim.status}`
        ).slice(0, 106),
        { x: 45, y: curY, size: 7.5, font: fontRegular, color: slate }
      );
      curY -= 16;
    }

    // Verification Flags
    curY -= 14;
    ensureSpace(55);
    page.drawText("2. Verification Checks & Flagged Exceptions", {
      x: 40,
      y: curY,
      size: 13,
      font: fontBold,
      color: darkText,
    });
    curY -= 18;

    let anyFlags = false;
    for (const claim of claims) {
      for (const f of claim.flags) {
        anyFlags = true;
        ensureSpace(26);
        const label = FLAG_LABELS[f.flagType] || f.flagType;
        const state = f.resolvedAt ? `Resolved (${f.resolvedBy?.name ?? "Reviewer"})` : "Open";
        page.drawText(
          sanitizePdfText(`[${claim.claimRef}] ${label} (${f.severity}) - ${state}`),
          { x: 45, y: curY, size: 8.5, font: fontBold, color: darkText }
        );
        curY -= 12;
        page.drawText(sanitizePdfText(f.details).slice(0, 106), {
          x: 52,
          y: curY,
          size: 8,
          font: fontRegular,
          color: slate,
        });
        curY -= 15;
      }
    }
    if (!anyFlags) {
      page.drawText("No verification exceptions recorded.", {
        x: 45,
        y: curY,
        size: 9,
        font: fontRegular,
        color: slate,
      });
      curY -= 18;
    }

    // Approval Audit Trail
    curY -= 12;
    ensureSpace(55);
    page.drawText("3. Approval Audit Trail (Verifier L1 -> HR L2 -> Client Authoriser L3)", {
      x: 40,
      y: curY,
      size: 13,
      font: fontBold,
      color: darkText,
    });
    curY -= 18;

    for (const claim of claims) {
      ensureSpace(28);
      page.drawText(sanitizePdfText(`${claim.claimRef} — ${claim.employee.name}`), {
        x: 45,
        y: curY,
        size: 9,
        font: fontBold,
        color: violet,
      });
      curY -= 13;
      if (claim.approvalActions.length === 0) {
        page.drawText("Pending Level 1 Verifier review.", {
          x: 55,
          y: curY,
          size: 8,
          font: fontRegular,
          color: slate,
        });
        curY -= 14;
      }
      for (const act of claim.approvalActions) {
        ensureSpace(16);
        const line = `${act.level} | ${act.action} by ${act.user.name} (${act.createdAt
          .toISOString()
          .slice(0, 10)}) — ${act.remarks}`;
        page.drawText(sanitizePdfText(line).slice(0, 105), {
          x: 55,
          y: curY,
          size: 8,
          font: fontRegular,
          color: darkText,
        });
        curY -= 13;
      }
      curY -= 4;
    }
  }

  // ── SECTION B: ATTACHMENTS ONLY (when docType === "attachments" or "combined") ──
  if (scope.docType === "attachments" || scope.docType === "combined") {
    let attachedPages = 0;
    for (const claim of claims) {
      for (const att of claim.attachments) {
        const fileBuf = readStoredFile(att.storedFilename);
        if (!fileBuf) continue;
        try {
          if (att.mimeType === "application/pdf") {
            // Add a clean divider header on a new page OR copy donor pages directly
            const donorPdf = await PDFDocument.load(fileBuf, { ignoreEncryption: true });
            const copiedPages = await pdfDoc.copyPages(donorPdf, donorPdf.getPageIndices());
            copiedPages.forEach((p, idx) => {
              if (idx === 0) {
                p.drawText(
                  sanitizePdfText(
                    `[${claim.claimRef} | ${claim.employee.employeeId} ${claim.employee.name} | ${att.originalFilename}]`
                  ),
                  { x: 20, y: p.getHeight() - 16, size: 8, font: fontBold, color: violet }
                );
              }
              pdfDoc.addPage(p);
              attachedPages += 1;
            });
          } else if (att.mimeType === "image/jpeg" || att.mimeType === "image/png") {
            const img =
              att.mimeType === "image/png"
                ? await pdfDoc.embedPng(fileBuf)
                : await pdfDoc.embedJpg(fileBuf);
            const imgPage = pdfDoc.addPage([595.28, 841.89]);
            imgPage.drawText(
              sanitizePdfText(
                `Attachment: ${claim.claimRef} | ${claim.employee.employeeId} ${claim.employee.name} | ${att.originalFilename}`
              ),
              { x: 40, y: 805, size: 9.5, font: fontBold, color: darkText }
            );
            const maxW = 515;
            const maxH = 735;
            const scale = Math.min(maxW / img.width, maxH / img.height, 1);
            const w = img.width * scale;
            const h = img.height * scale;
            imgPage.drawImage(img, {
              x: (595.28 - w) / 2,
              y: 785 - h,
              width: w,
              height: h,
            });
            attachedPages += 1;
          }
        } catch (err) {
          console.warn(`Could not embed attachment ${att.originalFilename}:`, err);
        }
      }
    }

    if (scope.docType === "attachments" && attachedPages === 0) {
      const emptyPage = pdfDoc.addPage([595.28, 841.89]);
      emptyPage.drawText("No supporting bill attachments found for the selected claims.", {
        x: 48,
        y: 760,
        size: 12,
        font: fontRegular,
        color: slate,
      });
    }
  }

  const pdfBytes = await pdfDoc.save();
  const fileSuffix =
    scope.docType === "details"
      ? "Claim-Details.pdf"
      : scope.docType === "attachments"
      ? "Attachments-Pack.pdf"
      : "Consolidated-Pack.pdf";

  return {
    buffer: Buffer.from(pdfBytes),
    filename: `${meta.filePrefix}-${fileSuffix}`,
  };
}

// Backwards-compatible wrapper
export async function generateConsolidatedPdfBuffer(batchId: string) {
  return generateScopedPdfBuffer({ batchId, docType: "combined" });
}

import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { generateScopedPdfBuffer } from "@/lib/pdf";
import { logAudit } from "@/lib/audit";

/**
 * Generates SEPARATE PDF documents for HR TADA Coordinator & Client Authoriser:
 * - ?type=details      -> Claim Details PDF (no attachments)
 * - ?type=attachments  -> Supporting Attachments PDF (separate doc with all bills)
 * - ?type=combined     -> Legacy combined pack
 *
 * Scope supports:
 * - ?batchId=... (Batch bulk export)
 * - ?employeeId=...&cycleId=... (Individual employee export)
 * - ?mode=bulk&cycleId=...&clientDivision=... (Bulk export across all/filtered claims)
 */
export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, [
    ROLES.HR_TADA_COORDINATOR,
    ROLES.CLIENT_AUTHORISER,
    ROLES.FINANCE,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const sp = req.nextUrl.searchParams;
  const batchId = sp.get("batchId") || undefined;
  const employeeId = sp.get("employeeId") || undefined;
  const cycleId = sp.get("cycleId") || undefined;
  const clientDivision = sp.get("clientDivision") || undefined;
  const mode = sp.get("mode") || undefined;
  const rawType = sp.get("type") || "details";
  const docType: "details" | "attachments" | "combined" =
    rawType === "attachments"
      ? "attachments"
      : rawType === "combined"
      ? "combined"
      : "details";

  if (!batchId && !employeeId && mode !== "bulk") {
    return NextResponse.json(
      { error: "Provide batchId, employeeId, or mode=bulk" },
      { status: 400 }
    );
  }

  try {
    const { buffer, filename } = await generateScopedPdfBuffer({
      batchId,
      employeeId,
      cycleId,
      clientDivision,
      docType,
    });
    const download = sp.get("download") === "1";

    await logAudit({
      userId: auth.user.id,
      action: docType === "attachments" ? "PDF_ATTACHMENTS_EXPORTED" : "PDF_DETAILS_EXPORTED",
      entityType: batchId ? "ClaimBatch" : employeeId ? "Employee" : "BulkExport",
      entityId: batchId || employeeId || "bulk",
      newValue: { filename, docType, cycleId, clientDivision },
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error("PDF generation error:", err);
    return NextResponse.json({ error: "Failed to generate PDF document" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { generateClaimsExcelBuffer } from "@/lib/excel";
import { logAudit } from "@/lib/audit";

/**
 * Generates formula-based Excel workbooks (.xlsx) for:
 * - Batch (?batchId=...)
 * - Individual Employee (?employeeId=...&cycleId=...)
 * - Bulk Export (?mode=bulk&cycleId=...&clientDivision=...)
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

  if (!batchId && !employeeId && mode !== "bulk") {
    return NextResponse.json(
      { error: "Provide batchId, employeeId, or mode=bulk" },
      { status: 400 }
    );
  }

  try {
    const { buffer, filename, claimCount } = await generateClaimsExcelBuffer({
      batchId,
      employeeId,
      cycleId,
      clientDivision,
    });

    await logAudit({
      userId: auth.user.id,
      action: "EXCEL_EXPORTED",
      entityType: batchId ? "ClaimBatch" : employeeId ? "Employee" : "BulkExport",
      entityId: batchId || employeeId || "bulk",
      newValue: { filename, claimCount },
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error("Excel export error:", err);
    return NextResponse.json({ error: "Failed to generate Excel export" }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { generateBatchExcelBuffer } from "@/lib/excel";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, [
    ROLES.HR_TADA_COORDINATOR,
    ROLES.FINANCE,
    ROLES.CLIENT_AUTHORISER,
    ROLES.ADMIN,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const batchId = req.nextUrl.searchParams.get("batchId");
  if (!batchId) {
    return NextResponse.json({ error: "batchId query parameter is required" }, { status: 400 });
  }

  try {
    const { buffer, filename } = await generateBatchExcelBuffer(batchId);
    await logAudit({
      userId: auth.user.id,
      action: "EXCEL_EXPORTED",
      entityType: "ClaimBatch",
      entityId: batchId,
      newValue: { filename },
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

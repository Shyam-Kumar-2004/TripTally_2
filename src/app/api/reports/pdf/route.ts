import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { generateConsolidatedPdfBuffer } from "@/lib/pdf";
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
    const { buffer, filename } = await generateConsolidatedPdfBuffer(batchId);
    const download = req.nextUrl.searchParams.get("download") === "1";

    await logAudit({
      userId: auth.user.id,
      action: "PDF_PACK_GENERATED",
      entityType: "ClaimBatch",
      entityId: batchId,
      newValue: { filename },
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
    return NextResponse.json({ error: "Failed to generate consolidated PDF pack" }, { status: 500 });
  }
}

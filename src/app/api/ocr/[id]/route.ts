import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { evaluateClaimFlags } from "@/lib/flags";
import { logAudit } from "@/lib/audit";
import { ROLES } from "@/lib/constants";

/**
 * Confirm or correct OCR extracted values.
 * Retains original extracted fields intact while storing human-confirmed values separately.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, [
    ROLES.EMPLOYEE,
    ROLES.VERIFIER,
    ROLES.CLIENT_AUTHORISER,
    ROLES.HR_TADA_COORDINATOR,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const ocr = await prisma.ocrRecord.findUnique({
    where: { id },
    include: { attachment: { include: { claim: { include: { employee: true } } } } },
  });

  if (!ocr) {
    return NextResponse.json({ error: "OCR record not found" }, { status: 404 });
  }

  if (
    auth.user.role === ROLES.EMPLOYEE &&
    auth.user.employeeProfile?.id !== ocr.attachment.claim.employeeId
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const confirmedValues = body.confirmedValues;
  if (!confirmedValues || typeof confirmedValues !== "object") {
    return NextResponse.json({ error: "confirmedValues object required" }, { status: 400 });
  }

  const updated = await prisma.ocrRecord.update({
    where: { id: ocr.id },
    data: {
      confirmedValuesJson: JSON.stringify(confirmedValues),
      confirmedById: auth.user.id,
      confirmedAt: new Date(),
      status: "CONFIRMED",
    },
  });

  // Re-evaluate claim flags against confirmed OCR values
  await evaluateClaimFlags(ocr.attachment.claimId);

  await logAudit({
    userId: auth.user.id,
    action: "OCR_CONFIRMED",
    entityType: "OcrRecord",
    entityId: ocr.id,
    previousValue: ocr.confirmedValuesJson ? JSON.parse(ocr.confirmedValuesJson) : null,
    newValue: confirmedValues,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ocrRecord: updated });
}

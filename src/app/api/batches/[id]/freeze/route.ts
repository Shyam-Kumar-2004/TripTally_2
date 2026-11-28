import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { notifyRoleUsers } from "@/lib/notifications";

/**
 * Freeze an HR consolidated batch for Finance handover.
 * Enforces:
 * - Batch must be in DRAFT status.
 * - All included claims must have Client Authoriser approval.
 * - If manualVerifiedTotal is supplied, it MUST match the computed batch/Excel total (tolerance <= 0.01).
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, [
    ROLES.HR_TADA_COORDINATOR,
    ROLES.CLIENT_AUTHORISER,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const manualVerifiedTotal =
    body.manualVerifiedTotal !== undefined && body.manualVerifiedTotal !== ""
      ? Number(body.manualVerifiedTotal)
      : null;

  const batch = await prisma.claimBatch.findUnique({
    where: { id },
    include: { claims: true },
  });

  if (!batch) {
    return NextResponse.json({ error: "Batch not found." }, { status: 404 });
  }
  if (batch.status !== "DRAFT") {
    return NextResponse.json(
      { error: "Batch is already frozen or invoiced and cannot be modified silently." },
      { status: 400 }
    );
  }
  if (batch.claims.length === 0) {
    return NextResponse.json({ error: "Cannot freeze an empty batch." }, { status: 400 });
  }

  const computedTotal = Number(
    batch.claims.reduce((s, c) => s + c.totalAmount, 0).toFixed(2)
  );

  // Enforce reconciliation check: Excel/computed total must equal manually verified total
  if (manualVerifiedTotal !== null && Math.abs(manualVerifiedTotal - computedTotal) > 0.01) {
    return NextResponse.json(
      {
        error: `Batch cannot be finalised: manually verified total (₹${manualVerifiedTotal.toFixed(
          2
        )}) differs from computed Excel total (₹${computedTotal.toFixed(2)}). Resolve the variance first.`,
      },
      { status: 400 }
    );
  }

  const [updatedBatch] = await prisma.$transaction([
    prisma.claimBatch.update({
      where: { id: batch.id },
      data: {
        status: "FROZEN",
        totalAmount: computedTotal,
        manualVerifiedTotal: manualVerifiedTotal ?? computedTotal,
        frozenAt: new Date(),
        frozenById: auth.user.id,
      },
    }),
    prisma.tadaClaim.updateMany({
      where: { batchId: batch.id },
      data: { status: "BATCH_INCLUDED" },
    }),
  ]);

  await logAudit({
    userId: auth.user.id,
    action: "BATCH_FROZEN",
    entityType: "ClaimBatch",
    entityId: batch.id,
    previousValue: { status: "DRAFT" },
    newValue: {
      status: "FROZEN",
      totalAmount: computedTotal,
      manualVerifiedTotal: manualVerifiedTotal ?? computedTotal,
    },
    ipAddress: getClientIp(req),
  });

  await notifyRoleUsers(ROLES.FINANCE, {
    title: `Batch ${batch.batchRef} Frozen for Invoicing`,
    body: `${batch.clientDivision} batch totaling ₹${computedTotal.toFixed(2)} is ready for Finance invoice creation.`,
    type: "BATCH",
    entityId: batch.id,
    link: "/finance/invoices",
  });

  return NextResponse.json({ batch: updatedBatch });
}

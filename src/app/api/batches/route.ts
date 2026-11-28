import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { generateBatchRef } from "@/lib/claim-ref";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, [
    ROLES.HR_TADA_COORDINATOR,
    ROLES.CLIENT_AUTHORISER,
    ROLES.FINANCE,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const where =
    auth.user.role === ROLES.FINANCE
      ? { status: { in: ["FROZEN", "INVOICED", "PAID"] } }
      : {};

  const batches = await prisma.claimBatch.findMany({
    where,
    include: {
      cycle: true,
      frozenBy: { select: { name: true } },
      invoice: { include: { payments: true } },
      claims: {
        include: {
          employee: { select: { id: true, employeeId: true, name: true, clientDivision: true } },
          flags: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ batches });
}

/**
 * Both HR TADA Coordinator and Client Authoriser can consolidate fully approved claims
 * (CLIENT_APPROVED, i.e., passed Verifier L1 -> HR L2 -> Client Authoriser L3) into a batch.
 */
export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [
    ROLES.HR_TADA_COORDINATOR,
    ROLES.CLIENT_AUTHORISER,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const cycleId = String(body.cycleId ?? "").trim();
    const clientDivision = String(body.clientDivision ?? "").trim();
    const claimIds: string[] = Array.isArray(body.claimIds) ? body.claimIds : [];

    if (!cycleId || !clientDivision || claimIds.length === 0) {
      return NextResponse.json(
        { error: "Select a cycle, client/division, and at least one Client-Authorised claim." },
        { status: 400 }
      );
    }

    const claims = await prisma.tadaClaim.findMany({
      where: { id: { in: claimIds } },
      include: { employee: true },
    });

    if (claims.length !== claimIds.length) {
      return NextResponse.json({ error: "One or more claims not found." }, { status: 404 });
    }

    // HARD RULE: Only claims that completed L1 Verifier -> L2 HR -> L3 Client Authoriser can be batched
    const unapproved = claims.find(
      (c) => c.status !== "CLIENT_APPROVED" || c.batchId !== null
    );
    if (unapproved) {
      return NextResponse.json(
        {
          error: `Claim ${unapproved.claimRef} cannot be consolidated (status: ${unapproved.status}). Full L1 Verifier -> L2 HR -> L3 Client Authoriser approval is mandatory.`,
        },
        { status: 400 }
      );
    }

    const totalAmount = Number(
      claims.reduce((sum, c) => sum + c.totalAmount, 0).toFixed(2)
    );
    const employeeCount = new Set(claims.map((c) => c.employeeId)).size;
    const batchRef = await generateBatchRef();

    const batch = await prisma.$transaction(async (tx) => {
      const created = await tx.claimBatch.create({
        data: {
          batchRef,
          cycleId,
          clientDivision,
          totalAmount,
          employeeCount,
          claimCount: claims.length,
          status: "DRAFT",
        },
      });

      await tx.tadaClaim.updateMany({
        where: { id: { in: claimIds } },
        data: { batchId: created.id },
      });

      return created;
    });

    await logAudit({
      userId: auth.user.id,
      action: "BATCH_CREATED",
      entityType: "ClaimBatch",
      entityId: batch.id,
      newValue: { batchRef, clientDivision, claimCount: claims.length, totalAmount },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ batch }, { status: 201 });
  } catch (err) {
    console.error("Create batch error:", err);
    return NextResponse.json({ error: "Failed to create claim batch." }, { status: 500 });
  }
}

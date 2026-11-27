import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const cycles = await prisma.claimCycle.findMany({
    orderBy: { startDate: "desc" },
    include: { _count: { select: { claims: true, batches: true } } },
  });

  return NextResponse.json({ cycles });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.ADMIN, ROLES.HR_TADA_COORDINATOR]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const startDate = new Date(body.startDate);
    const endDate = new Date(body.endDate);
    const cutOffDate = new Date(body.cutOffDate || body.endDate);
    const lateSubmissionRule = body.lateSubmissionRule === "BLOCK" ? "BLOCK" : "FLAG";

    if (!name || Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return NextResponse.json(
        { error: "Cycle name, start date, and end date are required." },
        { status: 400 }
      );
    }

    const cycle = await prisma.claimCycle.create({
      data: { name, startDate, endDate, cutOffDate, lateSubmissionRule, status: "OPEN" },
    });

    await logAudit({
      userId: auth.user.id,
      action: "CYCLE_CREATED",
      entityType: "ClaimCycle",
      entityId: cycle.id,
      newValue: { name, lateSubmissionRule },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ cycle }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create claim cycle (name may already exist)." },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.ADMIN, ROLES.HR_TADA_COORDINATOR]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const id = String(body.id ?? "");
  if (!id) return NextResponse.json({ error: "Cycle id required" }, { status: 400 });

  const existing = await prisma.claimCycle.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Cycle not found" }, { status: 404 });

  const updated = await prisma.claimCycle.update({
    where: { id },
    data: {
      status: body.status ? String(body.status) : existing.status,
      lateSubmissionRule: body.lateSubmissionRule
        ? String(body.lateSubmissionRule)
        : existing.lateSubmissionRule,
      cutOffDate: body.cutOffDate ? new Date(body.cutOffDate) : existing.cutOffDate,
    },
  });

  await logAudit({
    userId: auth.user.id,
    action: "CYCLE_UPDATED",
    entityType: "ClaimCycle",
    entityId: id,
    previousValue: { status: existing.status, lateSubmissionRule: existing.lateSubmissionRule },
    newValue: { status: updated.status, lateSubmissionRule: updated.lateSubmissionRule },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ cycle: updated });
}

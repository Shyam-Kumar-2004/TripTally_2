import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { computeScheduledCycleStatus, syncCycleStatuses } from "@/lib/cycles";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  // Automatically start/end cycles whose configured dates have been reached
  await syncCycleStatuses();

  const cycles = await prisma.claimCycle.findMany({
    orderBy: { startDate: "desc" },
    include: { _count: { select: { claims: true, batches: true } } },
  });

  return NextResponse.json({ cycles });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.ADMIN]);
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
    const autoSchedule = body.autoSchedule !== false;

    if (!name || Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return NextResponse.json(
        { error: "Cycle name, start date, and end date are required." },
        { status: 400 }
      );
    }

    if (endDate < startDate) {
      return NextResponse.json(
        { error: "End date must be on or after the start date." },
        { status: 400 }
      );
    }

    const initialStatus = autoSchedule
      ? computeScheduledCycleStatus(startDate, endDate)
      : "OPEN";

    const cycle = await prisma.claimCycle.create({
      data: {
        name,
        startDate,
        endDate,
        cutOffDate,
        lateSubmissionRule,
        autoSchedule,
        status: initialStatus,
      },
    });

    await logAudit({
      userId: auth.user.id,
      action: "CYCLE_CREATED",
      entityType: "ClaimCycle",
      entityId: cycle.id,
      newValue: { name, startDate, endDate, lateSubmissionRule, autoSchedule, status: initialStatus },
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
  const auth = await requireApiAuth(req, [ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const id = String(body.id ?? "");
  if (!id) return NextResponse.json({ error: "Cycle id required" }, { status: 400 });

  const existing = await prisma.claimCycle.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Cycle not found" }, { status: 404 });

  const nextStart = body.startDate ? new Date(body.startDate) : existing.startDate;
  const nextEnd = body.endDate ? new Date(body.endDate) : existing.endDate;
  const nextAuto =
    body.autoSchedule !== undefined ? Boolean(body.autoSchedule) : existing.autoSchedule;
  const nextStatus = body.status
    ? String(body.status)
    : nextAuto
    ? computeScheduledCycleStatus(nextStart, nextEnd)
    : existing.status;

  const updated = await prisma.claimCycle.update({
    where: { id },
    data: {
      startDate: nextStart,
      endDate: nextEnd,
      cutOffDate: body.cutOffDate ? new Date(body.cutOffDate) : existing.cutOffDate,
      autoSchedule: nextAuto,
      status: nextStatus,
      lateSubmissionRule: body.lateSubmissionRule
        ? String(body.lateSubmissionRule)
        : existing.lateSubmissionRule,
    },
  });

  await logAudit({
    userId: auth.user.id,
    action: "CYCLE_UPDATED",
    entityType: "ClaimCycle",
    entityId: id,
    previousValue: { status: existing.status, autoSchedule: existing.autoSchedule },
    newValue: { status: updated.status, autoSchedule: updated.autoSchedule },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ cycle: updated });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) return NextResponse.json({ error: "Cycle id is required." }, { status: 400 });

  const existing = await prisma.claimCycle.findUnique({
    where: { id },
    include: { _count: { select: { claims: true, batches: true } } },
  });
  if (!existing) return NextResponse.json({ error: "Cycle not found." }, { status: 404 });

  if (existing._count.claims > 0 || existing._count.batches > 0) {
    return NextResponse.json(
      {
        error: `Cannot delete "${existing.name}" because it has ${existing._count.claims} linked claim(s) and ${existing._count.batches} batch(es). Close it instead to preserve audit integrity.`,
      },
      { status: 400 }
    );
  }

  await prisma.claimCycle.delete({ where: { id } });

  await logAudit({
    userId: auth.user.id,
    action: "CYCLE_DELETED",
    entityType: "ClaimCycle",
    entityId: id,
    previousValue: { name: existing.name, startDate: existing.startDate, endDate: existing.endDate },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}

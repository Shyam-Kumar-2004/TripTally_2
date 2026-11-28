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

  const rules = await prisma.allowanceRule.findMany({
    orderBy: [{ active: "desc" }, { travelMode: "asc" }],
  });
  return NextResponse.json({ rules });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const rule = await prisma.allowanceRule.create({
      data: {
        category: String(body.category || "Travel & Fuel"),
        travelMode: String(body.travelMode || "Bike"),
        gradeOrCity: String(body.gradeOrCity || "All"),
        reimbursementMethod:
          body.reimbursementMethod === "ACTUAL_BILL" ? "ACTUAL_BILL" : "PER_KM",
        ratePerKm: Number(body.ratePerKm || 0),
        dailyAllowanceRate: Number(body.dailyAllowanceRate || 0),
        maxLimit: Number(body.maxLimit || 5000),
        distanceTolerancePct: Number(body.distanceTolerancePct || 20),
        effectiveFrom: body.effectiveFrom ? new Date(body.effectiveFrom) : new Date(),
        active: true,
      },
    });

    await logAudit({
      userId: auth.user.id,
      action: "ALLOWANCE_RULE_CREATED",
      entityType: "AllowanceRule",
      entityId: rule.id,
      newValue: rule,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ rule }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create allowance rule" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const id = String(body.id ?? "");
  if (!id) return NextResponse.json({ error: "Rule id required" }, { status: 400 });

  const existing = await prisma.allowanceRule.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Rule not found" }, { status: 404 });

  const updated = await prisma.allowanceRule.update({
    where: { id },
    data: {
      ratePerKm: body.ratePerKm !== undefined ? Number(body.ratePerKm) : existing.ratePerKm,
      dailyAllowanceRate:
        body.dailyAllowanceRate !== undefined
          ? Number(body.dailyAllowanceRate)
          : existing.dailyAllowanceRate,
      maxLimit: body.maxLimit !== undefined ? Number(body.maxLimit) : existing.maxLimit,
      distanceTolerancePct:
        body.distanceTolerancePct !== undefined
          ? Number(body.distanceTolerancePct)
          : existing.distanceTolerancePct,
      reimbursementMethod: body.reimbursementMethod ?? existing.reimbursementMethod,
      active: body.active !== undefined ? Boolean(body.active) : existing.active,
    },
  });

  await logAudit({
    userId: auth.user.id,
    action: "ALLOWANCE_RULE_UPDATED",
    entityType: "AllowanceRule",
    entityId: id,
    previousValue: existing,
    newValue: updated,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ rule: updated });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const id = req.nextUrl.searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Policy rule id is required" }, { status: 400 });
  }

  const existing = await prisma.allowanceRule.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Policy rule not found" }, { status: 404 });
  }

  await prisma.allowanceRule.delete({ where: { id } });

  await logAudit({
    userId: auth.user.id,
    action: "ALLOWANCE_RULE_DELETED",
    entityType: "AllowanceRule",
    entityId: id,
    previousValue: existing,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, hashPassword, requireApiAuth } from "@/lib/auth";
import { ALL_ROLES, ROLES, UserRole } from "@/lib/constants";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      mobile: true,
      role: true,
      active: true,
      mustResetPassword: true,
      failedLoginAttempts: true,
      lockedUntil: true,
      createdAt: true,
      employeeProfile: { select: { employeeId: true, clientDivision: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const mobile = String(body.mobile ?? "").trim();
    const role = String(body.role ?? "").trim() as UserRole;
    const password = String(body.password ?? "TripTally@123");

    if (!name || !/^\d{10}$/.test(mobile) || !ALL_ROLES.includes(role)) {
      return NextResponse.json(
        { error: "Name, 10-digit mobile number, and valid role are required." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        name,
        mobile,
        passwordHash,
        role,
        mustResetPassword: true,
        active: true,
      },
      select: { id: true, name: true, mobile: true, role: true, active: true },
    });

    await logAudit({
      userId: auth.user.id,
      action: "USER_CREATED",
      entityType: "User",
      entityId: user.id,
      newValue: { name, mobile, role },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create user (mobile number may already exist)." },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const id = String(body.id ?? "");
    if (!id) return NextResponse.json({ error: "User id required" }, { status: 400 });

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: Record<string, any> = {};
    if (body.name !== undefined) data.name = String(body.name).trim();
    if (body.role !== undefined && ALL_ROLES.includes(body.role)) data.role = body.role;
    if (body.active !== undefined) data.active = Boolean(body.active);
    if (body.unlock) {
      data.failedLoginAttempts = 0;
      data.lockedUntil = null;
    }
    if (body.resetPasswordToDefault) {
      data.passwordHash = await hashPassword("TripTally@123");
      data.mustResetPassword = true;
      data.failedLoginAttempts = 0;
      data.lockedUntil = null;
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, mobile: true, role: true, active: true, lockedUntil: true },
    });

    await logAudit({
      userId: auth.user.id,
      action: "USER_UPDATED",
      entityType: "User",
      entityId: id,
      previousValue: { role: existing.role, active: existing.active },
      newValue: {
        role: updated.role,
        active: updated.active,
        unlocked: Boolean(body.unlock),
        passwordReset: Boolean(body.resetPasswordToDefault),
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update user" }, { status: 400 });
  }
}

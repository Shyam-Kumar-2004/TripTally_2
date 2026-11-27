import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, hashPassword, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, [
    ROLES.HR_TADA_COORDINATOR,
    ROLES.ADMIN,
    ROLES.VERIFIER,
    ROLES.CLIENT_AUTHORISER,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const where =
    auth.user.role === ROLES.VERIFIER ? { verifierId: auth.user.id } : {};

  const employees = await prisma.employee.findMany({
    where,
    include: {
      verifier: { select: { id: true, name: true, mobile: true } },
      vehicles: true,
      user: { select: { id: true, active: true, mustResetPassword: true } },
      _count: { select: { claims: true } },
    },
    orderBy: { employeeId: "asc" },
  });

  const verifiers = await prisma.user.findMany({
    where: { role: ROLES.VERIFIER, active: true },
    select: { id: true, name: true, mobile: true },
  });

  return NextResponse.json({ employees, verifiers });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.HR_TADA_COORDINATOR, ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const employeeId = String(body.employeeId ?? "").trim().toUpperCase();
    const name = String(body.name ?? "").trim();
    const mobile = String(body.mobile ?? "").trim();
    const email = String(body.email ?? "").trim() || null;
    const clientDivision = String(body.clientDivision ?? "").trim();
    const grade = String(body.grade ?? "Standard").trim();
    const verifierId = String(body.verifierId ?? "").trim() || null;

    if (!employeeId || !name || !/^\d{10}$/.test(mobile) || !clientDivision) {
      return NextResponse.json(
        { error: "Employee ID, name, 10-digit mobile, and client/division are required." },
        { status: 400 }
      );
    }

    // Create or link login user for employee
    let user = await prisma.user.findUnique({ where: { mobile } });
    if (!user) {
      const passwordHash = await hashPassword("TripTally@123");
      user = await prisma.user.create({
        data: {
          name,
          mobile,
          passwordHash,
          role: ROLES.EMPLOYEE,
          mustResetPassword: true,
          active: true,
        },
      });
    }

    const employee = await prisma.employee.create({
      data: {
        employeeId,
        name,
        mobile,
        email,
        clientDivision,
        grade,
        verifierId,
        userId: user.id,
      },
      include: { verifier: { select: { id: true, name: true } }, vehicles: true },
    });

    await logAudit({
      userId: auth.user.id,
      action: "EMPLOYEE_CREATED",
      entityType: "Employee",
      entityId: employee.id,
      newValue: { employeeId, name, clientDivision, verifierId },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ employee }, { status: 201 });
  } catch (err) {
    console.error("Create employee error:", err);
    return NextResponse.json(
      { error: "Failed to create employee (Employee ID or mobile may already exist)." },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.HR_TADA_COORDINATOR, ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const id = String(body.id ?? "").trim();
    if (!id) return NextResponse.json({ error: "Employee id required" }, { status: 400 });

    const existing = await prisma.employee.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Employee not found" }, { status: 404 });

    const updated = await prisma.employee.update({
      where: { id },
      data: {
        name: body.name !== undefined ? String(body.name).trim() : existing.name,
        email: body.email !== undefined ? String(body.email).trim() || null : existing.email,
        clientDivision:
          body.clientDivision !== undefined
            ? String(body.clientDivision).trim()
            : existing.clientDivision,
        grade: body.grade !== undefined ? String(body.grade).trim() : existing.grade,
        verifierId:
          body.verifierId !== undefined ? String(body.verifierId).trim() || null : existing.verifierId,
        active: body.active !== undefined ? Boolean(body.active) : existing.active,
      },
    });

    await logAudit({
      userId: auth.user.id,
      action: "EMPLOYEE_UPDATED",
      entityType: "Employee",
      entityId: id,
      previousValue: existing,
      newValue: updated,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ employee: updated });
  } catch (err) {
    console.error("Update employee error:", err);
    return NextResponse.json({ error: "Failed to update employee" }, { status: 400 });
  }
}

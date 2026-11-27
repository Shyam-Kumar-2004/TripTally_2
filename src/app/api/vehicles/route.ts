import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.HR_TADA_COORDINATOR, ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const vehicles = await prisma.vehicle.findMany({
    include: { employee: { select: { id: true, employeeId: true, name: true, clientDivision: true } } },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ vehicles });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.HR_TADA_COORDINATOR, ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const vehicleNumber = String(body.vehicleNumber ?? "").trim().toUpperCase();
    const type = String(body.type ?? "Bike").trim();
    const employeeId = String(body.employeeId ?? "").trim();

    if (!vehicleNumber || !employeeId) {
      return NextResponse.json(
        { error: "Vehicle number and employee are required." },
        { status: 400 }
      );
    }

    const vehicle = await prisma.vehicle.create({
      data: { vehicleNumber, type, employeeId },
      include: { employee: { select: { id: true, employeeId: true, name: true } } },
    });

    await logAudit({
      userId: auth.user.id,
      action: "VEHICLE_CREATED",
      entityType: "Vehicle",
      entityId: vehicle.id,
      newValue: { vehicleNumber, type, employeeId },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ vehicle }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to register vehicle (number may already exist)." },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.HR_TADA_COORDINATOR, ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const id = String(body.id ?? "");
  if (!id) return NextResponse.json({ error: "Vehicle id required" }, { status: 400 });

  const updated = await prisma.vehicle.update({
    where: { id },
    data: {
      active: body.active !== undefined ? Boolean(body.active) : undefined,
      type: body.type !== undefined ? String(body.type) : undefined,
      employeeId: body.employeeId !== undefined ? String(body.employeeId) : undefined,
    },
  });

  return NextResponse.json({ vehicle: updated });
}

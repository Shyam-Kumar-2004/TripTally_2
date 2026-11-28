import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";

async function canAccessMessages(
  user: { id: string; role: string; employeeProfile?: { id: string } | null },
  claim: { employeeId: string; employee: { verifierId: string | null } }
) {
  if (user.role === ROLES.EMPLOYEE) return user.employeeProfile?.id === claim.employeeId;
  if (user.role === ROLES.VERIFIER) return claim.employee.verifierId === user.id;
  return (
    user.role === ROLES.HR_TADA_COORDINATOR ||
    user.role === ROLES.CLIENT_AUTHORISER ||
    user.role === ROLES.ADMIN
  );
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const claim = await prisma.tadaClaim.findUnique({
    where: { id },
    include: { employee: true },
  });
  if (!claim) return NextResponse.json({ error: "Claim not found" }, { status: 404 });

  if (!(await canAccessMessages(auth.user, claim))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const messages = await prisma.claimMessage.findMany({
    where: { claimId: claim.id },
    include: { sender: { select: { id: true, name: true, role: true } } },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ messages });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, [
    ROLES.EMPLOYEE,
    ROLES.VERIFIER,
    ROLES.HR_TADA_COORDINATOR,
    ROLES.CLIENT_AUTHORISER,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const claim = await prisma.tadaClaim.findUnique({
    where: { id },
    include: { employee: true },
  });
  if (!claim) return NextResponse.json({ error: "Claim not found" }, { status: 404 });

  if (!(await canAccessMessages(auth.user, claim))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const message = String(body.message ?? "").trim();
  if (!message) {
    return NextResponse.json({ error: "Message text cannot be empty." }, { status: 400 });
  }

  const created = await prisma.claimMessage.create({
    data: {
      claimId: claim.id,
      senderId: auth.user.id,
      message: message.slice(0, 1500),
    },
    include: { sender: { select: { id: true, name: true, role: true } } },
  });

  await logAudit({
    userId: auth.user.id,
    action: "CLAIM_MESSAGE_SENT",
    entityType: "TadaClaim",
    entityId: claim.id,
    newValue: { messagePreview: message.slice(0, 120) },
    ipAddress: getClientIp(req),
  });

  // Notify the other party immediately!
  if (auth.user.role === ROLES.EMPLOYEE) {
    if (claim.employee.verifierId) {
      await createNotification({
        userId: claim.employee.verifierId,
        title: `New Message on ${claim.claimRef}`,
        body: `${auth.user.name}: "${message.slice(0, 90)}"`,
        type: "MESSAGE",
        entityId: claim.id,
        link: "/verifier",
      });
    }
    if (claim.employee.hrCoordinatorId) {
      await createNotification({
        userId: claim.employee.hrCoordinatorId,
        title: `Employee Message on ${claim.claimRef}`,
        body: `${auth.user.name}: "${message.slice(0, 90)}"`,
        type: "MESSAGE",
        entityId: claim.id,
        link: "/hr/claims",
      });
    }
  } else if (claim.employee.userId && claim.employee.userId !== auth.user.id) {
    await createNotification({
      userId: claim.employee.userId,
      title: `New Message on ${claim.claimRef}`,
      body: `${auth.user.name}: "${message.slice(0, 90)}"`,
      type: "MESSAGE",
      entityId: claim.id,
      link: "/employee/history",
    });
  }

  return NextResponse.json({ message: created }, { status: 201 });
}

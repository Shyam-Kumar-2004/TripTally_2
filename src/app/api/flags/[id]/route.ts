import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logAudit } from "@/lib/audit";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, [
    ROLES.VERIFIER,
    ROLES.CLIENT_AUTHORISER,
    ROLES.HR_TADA_COORDINATOR,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const body = await req.json();
  const resolutionNote = String(body.resolutionNote ?? "Reviewed and cleared").trim();

  const flag = await prisma.claimFlag.findUnique({ where: { id } });
  if (!flag) {
    return NextResponse.json({ error: "Flag not found" }, { status: 404 });
  }

  const updated = await prisma.claimFlag.update({
    where: { id },
    data: {
      resolvedById: auth.user.id,
      resolvedAt: new Date(),
      resolutionNote,
    },
    include: { resolvedBy: { select: { name: true } } },
  });

  await logAudit({
    userId: auth.user.id,
    action: "FLAG_RESOLVED",
    entityType: "ClaimFlag",
    entityId: flag.id,
    newValue: { flagType: flag.flagType, resolutionNote },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ flag: updated });
}

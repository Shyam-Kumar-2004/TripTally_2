import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.HR_TADA_COORDINATOR, ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const search = req.nextUrl.searchParams.get("search")?.trim();
  const entityType = req.nextUrl.searchParams.get("entityType") || undefined;
  const exportFormat = req.nextUrl.searchParams.get("export");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};
  if (entityType && entityType !== "ALL") where.entityType = entityType;
  if (search) {
    where.OR = [
      { action: { contains: search } },
      { entityType: { contains: search } },
      { entityId: { contains: search } },
      { user: { name: { contains: search } } },
    ];
  }

  const logs = await prisma.auditLog.findMany({
    where,
    include: { user: { select: { name: true, role: true, mobile: true } } },
    orderBy: { createdAt: "desc" },
    take: 300,
  });

  if (exportFormat === "json") {
    const allClaims = await prisma.tadaClaim.findMany({
      include: {
        employee: true,
        cycle: true,
        attachments: { include: { ocrRecord: true } },
        approvalActions: { include: { user: { select: { name: true, role: true } } } },
        flags: true,
        batch: { include: { invoice: { include: { payments: true } } } },
      },
      orderBy: { createdAt: "desc" },
    });

    const payload = JSON.stringify(
      { exportedAt: new Date().toISOString(), auditLogs: logs, claimsArchive: allClaims },
      null,
      2
    );
    return new NextResponse(payload, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="TripTally-Audit-Export-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
      },
    });
  }

  return NextResponse.json({ logs });
}

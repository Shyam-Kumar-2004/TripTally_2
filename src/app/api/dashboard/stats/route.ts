import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { user } = auth;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const claimWhere: Record<string, any> = {};
  if (user.role === ROLES.EMPLOYEE && user.employeeProfile) {
    claimWhere.employeeId = user.employeeProfile.id;
  } else if (user.role === ROLES.VERIFIER) {
    claimWhere.employee = { verifierId: user.id };
  }

  const [claims, openCycle, recentLogs, batches, invoices] = await Promise.all([
    prisma.tadaClaim.findMany({
      where: claimWhere,
      include: { flags: { where: { resolvedAt: null } }, employee: { select: { name: true, clientDivision: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.claimCycle.findFirst({ where: { status: "OPEN" }, orderBy: { startDate: "desc" } }),
    prisma.auditLog.findMany({
      where:
        user.role === ROLES.EMPLOYEE ? { userId: user.id } : {},
      include: { user: { select: { name: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    user.role === ROLES.HR_TADA_COORDINATOR ||
    user.role === ROLES.CLIENT_AUTHORISER ||
    user.role === ROLES.FINANCE
      ? prisma.claimBatch.findMany({ orderBy: { createdAt: "desc" }, take: 20 })
      : Promise.resolve([]),
    user.role === ROLES.HR_TADA_COORDINATOR ||
    user.role === ROLES.CLIENT_AUTHORISER ||
    user.role === ROLES.FINANCE
      ? prisma.invoice.findMany({ include: { payments: true } })
      : Promise.resolve([]),
  ]);

  const totalAmount = claims.reduce((s, c) => s + c.totalAmount, 0);
  const approvedStatuses = ["VERIFIER_APPROVED", "CLIENT_APPROVED", "HR_APPROVED", "BATCH_INCLUDED", "INVOICED", "PAID"];
  const returnedRejectedStatuses = [
    "VERIFIER_REJECTED",
    "VERIFIER_RETURNED",
    "CLIENT_REJECTED",
    "CLIENT_RETURNED",
    "HR_REJECTED",
    "HR_RETURNED",
  ];

  const approvedAmount = claims
    .filter((c) => approvedStatuses.includes(c.status))
    .reduce((s, c) => s + c.totalAmount, 0);
  const pendingAmount = claims
    .filter((c) => c.status === "SUBMITTED" || c.status === "VERIFIER_APPROVED" || c.status === "CLIENT_APPROVED")
    .reduce((s, c) => s + c.totalAmount, 0);
  const returnedCount = claims.filter((c) => returnedRejectedStatuses.includes(c.status)).length;
  const openFlagsCount = claims.reduce((s, c) => s + c.flags.length, 0);

  // Trend series grouped by travel date
  const byDate = new Map<string, { date: string; amount: number; count: number }>();
  for (const c of [...claims].reverse()) {
    const key = c.travelDate.toISOString().slice(5, 10);
    const cur = byDate.get(key) || { date: key, amount: 0, count: 0 };
    cur.amount = Number((cur.amount + c.totalAmount).toFixed(2));
    cur.count += 1;
    byDate.set(key, cur);
  }

  return NextResponse.json({
    stats: {
      totalClaims: claims.length,
      totalAmount: Number(totalAmount.toFixed(2)),
      approvedAmount: Number(approvedAmount.toFixed(2)),
      pendingAmount: Number(pendingAmount.toFixed(2)),
      submittedCount: claims.filter((c) => c.status === "SUBMITTED").length,
      verifierApprovedCount: claims.filter((c) => c.status === "VERIFIER_APPROVED").length,
      hrApprovedCount: claims.filter((c) => c.status === "HR_APPROVED").length,
      clientApprovedCount: claims.filter((c) => c.status === "CLIENT_APPROVED").length,
      returnedCount,
      openFlagsCount,
      batchCount: batches.length,
      frozenBatchesCount: batches.filter((b) => b.status === "FROZEN").length,
      invoicedTotal: invoices.reduce((s, i) => s + i.invoiceAmount, 0),
      paidTotal: invoices.reduce(
        (s, i) => s + i.payments.reduce((ps, p) => ps + p.amountReceived, 0),
        0
      ),
    },
    openCycle,
    trend: Array.from(byDate.values()),
    recentLogs,
  });
}

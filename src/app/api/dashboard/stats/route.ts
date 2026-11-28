import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { ROLES, CLAIM_STATUS_LABELS } from "@/lib/constants";
import { syncCycleStatuses } from "@/lib/cycles";

/**
 * Strictly returns PERSONAL stats & activity analytics for THAT PARTICULAR logged-in user!
 * - EMPLOYEE: only their own submitted claims & statuses
 * - VERIFIER: only their assigned employees' claims & THIS verifier's L1 decisions
 * - HR_TADA_COORDINATOR: THIS HR user's L2 actions, batches frozen by them & assigned/pending L2 items
 * - CLIENT_AUTHORISER: THIS Client Authoriser's L3 actions, batches frozen by them & assigned/pending L3 items
 * - FINANCE: THIS Finance user's invoice & payment activity
 * - ADMIN: THIS Admin's system governance activity
 */
export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await syncCycleStatuses();
  const { user } = auth;

  const openCycle = await prisma.claimCycle.findFirst({
    where: { status: "OPEN" },
    orderBy: { startDate: "desc" },
  });

  // Personal audit activity strictly for this user
  const myLogs = await prisma.auditLog.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 40,
  });

  // Personal approval actions recorded by THIS user
  const myApprovals = await prisma.approvalAction.findMany({
    where: { userId: user.id },
    include: {
      claim: {
        select: {
          id: true,
          claimRef: true,
          travelDate: true,
          totalAmount: true,
          travelMode: true,
          status: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const myMessagesCount = await prisma.claimMessage.count({
    where: { senderId: user.id },
  });

  // Scope claims strictly to this user's personal work
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let claimWhere: Record<string, any> = {};
  if (user.role === ROLES.EMPLOYEE) {
    claimWhere = { employeeId: user.employeeProfile?.id ?? "__none__" };
  } else if (user.role === ROLES.VERIFIER) {
    claimWhere = { employee: { verifierId: user.id } };
  } else if (user.role === ROLES.HR_TADA_COORDINATOR) {
    claimWhere = {
      OR: [
        { approvalActions: { some: { userId: user.id } } },
        { status: "VERIFIER_APPROVED" },
        { employee: { hrCoordinatorId: user.id } },
      ],
    };
  } else if (user.role === ROLES.CLIENT_AUTHORISER) {
    claimWhere = {
      OR: [
        { approvalActions: { some: { userId: user.id } } },
        { status: "HR_APPROVED" },
        { employee: { clientAuthoriserId: user.id } },
      ],
    };
  } else if (user.role === ROLES.FINANCE) {
    claimWhere = { status: { in: ["BATCH_INCLUDED", "INVOICED", "PAID"] } };
  } else {
    // ADMIN: personal overview does not aggregate employee claim amounts
    claimWhere = { id: "__none__" };
  }

  const [scopedClaims, myBatches, myPayments, financeInvoices] = await Promise.all([
    prisma.tadaClaim.findMany({
      where: claimWhere,
      include: { flags: { where: { resolvedAt: null } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.claimBatch.findMany({
      where: { frozenById: user.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.payment.findMany({
      where: { recordedById: user.id },
      orderBy: { paymentDate: "desc" },
    }),
    user.role === ROLES.FINANCE
      ? prisma.invoice.findMany({ include: { payments: true }, orderBy: { createdAt: "desc" } })
      : Promise.resolve([]),
  ]);

  const approvedStatuses = [
    "VERIFIER_APPROVED",
    "HR_APPROVED",
    "CLIENT_APPROVED",
    "BATCH_INCLUDED",
    "INVOICED",
    "PAID",
  ];
  const returnedRejectedStatuses = [
    "VERIFIER_REJECTED",
    "VERIFIER_RETURNED",
    "HR_REJECTED",
    "HR_RETURNED",
    "CLIENT_REJECTED",
    "CLIENT_RETURNED",
  ];

  const totalAmount = scopedClaims.reduce((s, c) => s + c.totalAmount, 0);
  const approvedAmount = scopedClaims
    .filter((c) => approvedStatuses.includes(c.status))
    .reduce((s, c) => s + c.totalAmount, 0);
  const pendingAmount = scopedClaims
    .filter((c) => ["SUBMITTED", "VERIFIER_APPROVED", "HR_APPROVED"].includes(c.status))
    .reduce((s, c) => s + c.totalAmount, 0);
  const returnedCount = scopedClaims.filter((c) => returnedRejectedStatuses.includes(c.status)).length;
  const openFlagsCount = scopedClaims.reduce((s, c) => s + c.flags.length, 0);

  // Personal Decision Breakdown for Verifier / HR / Client Authoriser
  const myApprovedCount = myApprovals.filter((a) => a.action === "APPROVED").length;
  const myReturnedCount = myApprovals.filter((a) => a.action === "RETURNED").length;
  const myRejectedCount = myApprovals.filter((a) => a.action === "REJECTED").length;
  const myHandledAmount = myApprovals.reduce((s, a) => s + (a.claim?.totalAmount || 0), 0);

  // Trend series
  const byDate = new Map<string, { date: string; amount: number; count: number }>();
  if (user.role === ROLES.EMPLOYEE || user.role === ROLES.VERIFIER) {
    for (const c of [...scopedClaims].reverse()) {
      const key = c.travelDate.toISOString().slice(5, 10);
      const cur = byDate.get(key) || { date: key, amount: 0, count: 0 };
      cur.amount = Number((cur.amount + c.totalAmount).toFixed(2));
      cur.count += 1;
      byDate.set(key, cur);
    }
  } else if (user.role === ROLES.FINANCE) {
    for (const inv of [...financeInvoices].reverse()) {
      const key = inv.invoiceDate.toISOString().slice(5, 10);
      const cur = byDate.get(key) || { date: key, amount: 0, count: 0 };
      cur.amount = Number((cur.amount + inv.invoiceAmount).toFixed(2));
      cur.count += 1;
      byDate.set(key, cur);
    }
  } else {
    // HR & Client Authoriser: show their own personal approval/review trend + scoped items
    const source = myApprovals.length > 0 ? myApprovals : [];
    for (const a of source) {
      const key = a.createdAt.toISOString().slice(5, 10);
      const cur = byDate.get(key) || { date: key, amount: 0, count: 0 };
      cur.amount = Number((cur.amount + (a.claim?.totalAmount || 0)).toFixed(2));
      cur.count += 1;
      byDate.set(key, cur);
    }
    if (byDate.size === 0) {
      for (const c of [...scopedClaims].reverse()) {
        const key = c.travelDate.toISOString().slice(5, 10);
        const cur = byDate.get(key) || { date: key, amount: 0, count: 0 };
        cur.amount = Number((cur.amount + c.totalAmount).toFixed(2));
        cur.count += 1;
        byDate.set(key, cur);
      }
    }
  }

  // Status distribution for donut chart
  const statusMap = new Map<string, number>();
  for (const c of scopedClaims) {
    const lbl = CLAIM_STATUS_LABELS[c.status] || c.status;
    statusMap.set(lbl, (statusMap.get(lbl) || 0) + 1);
  }
  const statusBreakdown = Array.from(statusMap.entries()).map(([name, value]) => ({
    name,
    value,
  }));

  // Travel Mode or Personal Action Breakdown for bar chart
  let categoryBreakdown: { name: string; count: number; amount: number }[] = [];
  if (user.role === ROLES.EMPLOYEE) {
    const modeMap = new Map<string, { count: number; amount: number }>();
    for (const c of scopedClaims) {
      const cur = modeMap.get(c.travelMode) || { count: 0, amount: 0 };
      cur.count += 1;
      cur.amount = Number((cur.amount + c.totalAmount).toFixed(2));
      modeMap.set(c.travelMode, cur);
    }
    categoryBreakdown = Array.from(modeMap.entries()).map(([name, v]) => ({
      name,
      count: v.count,
      amount: v.amount,
    }));
  } else if (user.role === ROLES.FINANCE) {
    const invStatusMap = new Map<string, { count: number; amount: number }>();
    for (const inv of financeInvoices) {
      const cur = invStatusMap.get(inv.status) || { count: 0, amount: 0 };
      cur.count += 1;
      cur.amount = Number((cur.amount + inv.invoiceAmount).toFixed(2));
      invStatusMap.set(inv.status, cur);
    }
    categoryBreakdown = Array.from(invStatusMap.entries()).map(([name, v]) => ({
      name,
      count: v.count,
      amount: v.amount,
    }));
  } else {
    categoryBreakdown = [
      { name: "Approved by Me", count: myApprovedCount, amount: myHandledAmount },
      { name: "Returned by Me", count: myReturnedCount, amount: 0 },
      { name: "Rejected by Me", count: myRejectedCount, amount: 0 },
      { name: "Batches Frozen", count: myBatches.length, amount: myBatches.reduce((s, b) => s + b.totalAmount, 0) },
    ];
  }

  return NextResponse.json({
    userSummary: {
      name: user.name,
      role: user.role,
      mobile: user.mobile,
    },
    stats: {
      totalClaims: scopedClaims.length,
      totalAmount: Number(totalAmount.toFixed(2)),
      approvedAmount: Number(approvedAmount.toFixed(2)),
      pendingAmount: Number(pendingAmount.toFixed(2)),
      submittedCount: scopedClaims.filter((c) => c.status === "SUBMITTED").length,
      verifierApprovedCount: scopedClaims.filter((c) => c.status === "VERIFIER_APPROVED").length,
      hrApprovedCount: scopedClaims.filter((c) => c.status === "HR_APPROVED").length,
      clientApprovedCount: scopedClaims.filter((c) => c.status === "CLIENT_APPROVED").length,
      returnedCount,
      openFlagsCount,
      batchCount: myBatches.length,
      myApprovalsTotal: myApprovals.length,
      myApprovedCount,
      myReturnedCount,
      myRejectedCount,
      myHandledAmount: Number(myHandledAmount.toFixed(2)),
      myMessagesCount,
      myActivityCount: myLogs.length,
      myPaymentsRecordedCount: myPayments.length,
      myPaymentsRecordedAmount: Number(
        myPayments.reduce((s, p) => s + p.amountReceived, 0).toFixed(2)
      ),
      invoicedTotal: financeInvoices.reduce((s, i) => s + i.invoiceAmount, 0),
      paidTotal: financeInvoices.reduce(
        (s, i) => s + i.payments.reduce((ps, p) => ps + p.amountReceived, 0),
        0
      ),
    },
    openCycle,
    trend: Array.from(byDate.values()),
    statusBreakdown,
    categoryBreakdown,
    recentLogs: myLogs.slice(0, 10),
  });
}

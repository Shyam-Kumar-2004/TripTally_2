import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logAudit } from "@/lib/audit";
import { notifyRoleUsers } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.FINANCE, ROLES.HR_TADA_COORDINATOR]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const invoiceId = String(body.invoiceId ?? "").trim();
    const paymentDate = new Date(body.paymentDate || new Date());
    const amountReceived = Number(body.amountReceived ?? 0);
    const transactionRef = String(body.transactionRef ?? "").trim();
    const disputed = Boolean(body.disputed);
    const remarks = String(body.remarks ?? "").trim() || null;

    if (!invoiceId || amountReceived < 0 || !transactionRef) {
      return NextResponse.json(
        { error: "Invoice, valid amount, and transaction reference are required." },
        { status: 400 }
      );
    }

    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { payments: true },
    });
    if (!invoice) {
      return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    }

    const previouslyPaid = invoice.payments.reduce((s, p) => s + p.amountReceived, 0);
    const totalPaid = Number((previouslyPaid + amountReceived).toFixed(2));
    const balance = Number(Math.max(0, invoice.invoiceAmount - totalPaid).toFixed(2));

    const nextStatus = disputed
      ? "DISPUTED"
      : balance <= 0.01 && totalPaid > 0
      ? "PAID"
      : totalPaid > 0
      ? "PARTIAL"
      : "PENDING";

    const payment = await prisma.$transaction(async (tx) => {
      const p = await tx.payment.create({
        data: {
          invoiceId: invoice.id,
          paymentDate,
          amountReceived,
          transactionRef,
          balance,
          status: nextStatus,
          remarks,
          recordedById: auth.user.id,
        },
      });

      await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: nextStatus },
      });

      if (nextStatus === "PAID") {
        await tx.claimBatch.update({
          where: { id: invoice.batchId },
          data: { status: "PAID" },
        });
        await tx.tadaClaim.updateMany({
          where: { batchId: invoice.batchId },
          data: { status: "PAID" },
        });
      }

      return p;
    });

    await logAudit({
      userId: auth.user.id,
      action: "PAYMENT_RECORDED",
      entityType: "Payment",
      entityId: payment.id,
      newValue: {
        invoiceNumber: invoice.invoiceNumber,
        amountReceived,
        balance,
        transactionRef,
        status: nextStatus,
      },
      ipAddress: getClientIp(req),
    });

    await Promise.all([
      notifyRoleUsers(ROLES.HR_TADA_COORDINATOR, {
        title: `Payment Recorded for ${invoice.invoiceNumber} (${nextStatus})`,
        body: `Received ₹${amountReceived.toFixed(2)} (Ref: ${transactionRef}). Balance: ₹${balance.toFixed(2)}.`,
        type: "INVOICE",
        entityId: invoice.id,
        link: "/hr/invoices",
      }),
      notifyRoleUsers(ROLES.CLIENT_AUTHORISER, {
        title: `Payment Recorded for ${invoice.invoiceNumber} (${nextStatus})`,
        body: `Received ₹${amountReceived.toFixed(2)} (Ref: ${transactionRef}). Balance: ₹${balance.toFixed(2)}.`,
        type: "INVOICE",
        entityId: invoice.id,
        link: "/client-authoriser/invoices",
      }),
    ]);

    return NextResponse.json({ payment, invoiceStatus: nextStatus }, { status: 201 });
  } catch (err) {
    console.error("Record payment error:", err);
    return NextResponse.json({ error: "Failed to record payment." }, { status: 500 });
  }
}

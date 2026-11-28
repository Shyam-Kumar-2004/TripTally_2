import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { readStoredFile } from "@/lib/file-utils";
import { logAudit } from "@/lib/audit";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, [
    ROLES.FINANCE,
    ROLES.HR_TADA_COORDINATOR,
    ROLES.CLIENT_AUTHORISER,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const invoice = await prisma.invoice.findUnique({ where: { id } });
  if (!invoice || !invoice.invoicePdfPath) {
    return NextResponse.json({ error: "Invoice file not found" }, { status: 404 });
  }

  const buf = readStoredFile(invoice.invoicePdfPath);
  if (!buf) {
    return NextResponse.json({ error: "Stored invoice file missing" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(buf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${invoice.invoicePdfName || "invoice.pdf"}"`,
    },
  });
}

/**
 * HR records sharing of invoice with client (date, method, recipient).
 * Control: Never marks invoice as PAID merely because it was shared.
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, [
    ROLES.HR_TADA_COORDINATOR,
    ROLES.CLIENT_AUTHORISER,
    ROLES.FINANCE,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const body = await req.json();

  const invoice = await prisma.invoice.findUnique({ where: { id } });
  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const nextStatus =
    body.status === "DISPUTED"
      ? "DISPUTED"
      : invoice.status === "PENDING"
      ? "SHARED"
      : invoice.status;

  const updated = await prisma.invoice.update({
    where: { id },
    data: {
      sharedWithClientAt: body.sharedWithClientAt
        ? new Date(body.sharedWithClientAt)
        : new Date(),
      sharingMethod: body.sharingMethod ?? invoice.sharingMethod,
      sharingRecipient: body.sharingRecipient ?? invoice.sharingRecipient,
      sharingNotes: body.sharingNotes ?? invoice.sharingNotes,
      status: nextStatus,
    },
  });

  await logAudit({
    userId: auth.user.id,
    action: "INVOICE_SHARED_WITH_CLIENT",
    entityType: "Invoice",
    entityId: invoice.id,
    newValue: {
      sharingMethod: updated.sharingMethod,
      sharingRecipient: updated.sharingRecipient,
      status: updated.status,
    },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ invoice: updated });
}

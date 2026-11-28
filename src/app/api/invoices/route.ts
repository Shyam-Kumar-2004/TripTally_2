import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { validateAndSaveUpload } from "@/lib/file-utils";
import { logAudit } from "@/lib/audit";
import { notifyRoleUsers } from "@/lib/notifications";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, [
    ROLES.FINANCE,
    ROLES.HR_TADA_COORDINATOR,
    ROLES.CLIENT_AUTHORISER,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const invoices = await prisma.invoice.findMany({
    include: {
      batch: {
        include: { cycle: true },
      },
      payments: {
        orderBy: { paymentDate: "desc" },
        include: { recordedBy: { select: { name: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ invoices });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.FINANCE]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const fd = await req.formData();
    const batchId = String(fd.get("batchId") ?? "").trim();
    const invoiceNumber = String(fd.get("invoiceNumber") ?? "").trim();
    const invoiceDateStr = String(fd.get("invoiceDate") ?? "").trim();
    const invoiceAmount = Number(fd.get("invoiceAmount") ?? 0);
    const varianceReason = String(fd.get("varianceReason") ?? "").trim() || null;
    const pdfFile = fd.get("invoicePdf");

    if (!batchId || !invoiceNumber || !invoiceDateStr || invoiceAmount <= 0) {
      return NextResponse.json(
        { error: "Batch, invoice number, invoice date, and positive amount are required." },
        { status: 400 }
      );
    }

    const batch = await prisma.claimBatch.findUnique({
      where: { id: batchId },
      include: { invoice: true },
    });

    if (!batch) {
      return NextResponse.json({ error: "Approved batch not found." }, { status: 404 });
    }
    if (batch.status !== "FROZEN") {
      return NextResponse.json(
        { error: "Invoice can only be raised for a FROZEN HR-consolidated batch." },
        { status: 400 }
      );
    }
    if (batch.invoice) {
      return NextResponse.json(
        { error: "An invoice has already been raised for this batch." },
        { status: 400 }
      );
    }

    let invoicePdfPath: string | null = null;
    let invoicePdfName: string | null = null;

    if (pdfFile instanceof File && pdfFile.size > 0) {
      const buf = Buffer.from(await pdfFile.arrayBuffer());
      const saved = validateAndSaveUpload(buf, pdfFile.name);
      if (!saved.ok) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      invoicePdfPath = saved.file.storedFilename;
      invoicePdfName = saved.file.originalFilename;
    }

    // Payment control: Newly raised invoice starts in PENDING status (never Paid).
    const [invoice] = await prisma.$transaction([
      prisma.invoice.create({
        data: {
          batchId: batch.id,
          invoiceNumber,
          invoiceDate: new Date(invoiceDateStr),
          invoiceAmount,
          varianceReason,
          invoicePdfPath,
          invoicePdfName,
          status: "PENDING",
        },
      }),
      prisma.claimBatch.update({
        where: { id: batch.id },
        data: { status: "INVOICED" },
      }),
      prisma.tadaClaim.updateMany({
        where: { batchId: batch.id },
        data: { status: "INVOICED" },
      }),
    ]);

    await logAudit({
      userId: auth.user.id,
      action: "INVOICE_RAISED",
      entityType: "Invoice",
      entityId: invoice.id,
      newValue: {
        batchRef: batch.batchRef,
        invoiceNumber,
        invoiceAmount,
        status: "PENDING",
      },
      ipAddress: getClientIp(req),
    });

    await Promise.all([
      notifyRoleUsers(ROLES.HR_TADA_COORDINATOR, {
        title: `Invoice ${invoiceNumber} Raised by Finance`,
        body: `Invoice for batch ${batch.batchRef} (₹${invoiceAmount.toFixed(2)}) is ready to share with ${batch.clientDivision}.`,
        type: "INVOICE",
        entityId: invoice.id,
        link: "/hr/invoices",
      }),
      notifyRoleUsers(ROLES.CLIENT_AUTHORISER, {
        title: `Invoice ${invoiceNumber} Raised by Finance`,
        body: `Invoice for batch ${batch.batchRef} (₹${invoiceAmount.toFixed(2)}) has been uploaded.`,
        type: "INVOICE",
        entityId: invoice.id,
        link: "/client-authoriser/invoices",
      }),
    ]);

    return NextResponse.json({ invoice }, { status: 201 });
  } catch (err) {
    console.error("Raise invoice error:", err);
    return NextResponse.json(
      { error: "Failed to raise invoice (check for duplicate invoice number)." },
      { status: 500 }
    );
  }
}

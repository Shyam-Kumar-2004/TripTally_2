import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { validateAndSaveUpload } from "@/lib/file-utils";
import { runLocalOcr } from "@/lib/ocr";
import { evaluateClaimFlags } from "@/lib/flags";
import { logAudit } from "@/lib/audit";

const LOCKED_STATUSES = [
  "CLIENT_APPROVED",
  "HR_APPROVED",
  "BATCH_INCLUDED",
  "INVOICED",
  "PAID",
];

async function canAccessClaim(
  user: { id: string; role: string; employeeProfile?: { id: string } | null },
  claim: { employeeId: string; status: string; employee: { verifierId: string | null } }
) {
  if (user.role === ROLES.EMPLOYEE) {
    return user.employeeProfile?.id === claim.employeeId;
  }
  if (user.role === ROLES.VERIFIER) {
    return claim.employee.verifierId === user.id;
  }
  if (
    user.role === ROLES.CLIENT_AUTHORISER ||
    user.role === ROLES.HR_TADA_COORDINATOR ||
    user.role === ROLES.ADMIN
  ) {
    return true;
  }
  if (user.role === ROLES.FINANCE) {
    return ["BATCH_INCLUDED", "INVOICED", "PAID"].includes(claim.status);
  }
  return false;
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
    include: {
      employee: {
        include: {
          verifier: { select: { id: true, name: true, mobile: true } },
          vehicles: true,
        },
      },
      cycle: true,
      batch: { include: { invoice: true } },
      attachments: { include: { ocrRecord: true }, orderBy: { createdAt: "asc" } },
      flags: { include: { resolvedBy: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      approvalActions: {
        include: {
          user: { select: { id: true, name: true, role: true } },
          evidenceAttachment: { select: { id: true, originalFilename: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!claim) {
    return NextResponse.json({ error: "Claim not found" }, { status: 404 });
  }

  const allowed = await canAccessClaim(auth.user, claim);
  if (!allowed) {
    await logAudit({
      userId: auth.user.id,
      action: "UNAUTHORIZED_CLAIM_ACCESS",
      entityType: "TadaClaim",
      entityId: claim.id,
      ipAddress: getClientIp(req),
    });
    return NextResponse.json(
      { error: "Forbidden: you do not have permission to view this claim." },
      { status: 403 }
    );
  }

  return NextResponse.json({ claim });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, [ROLES.EMPLOYEE, ROLES.HR_TADA_COORDINATOR]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const claim = await prisma.tadaClaim.findUnique({
    where: { id },
    include: { employee: true, batch: true },
  });

  if (!claim) {
    return NextResponse.json({ error: "Claim not found" }, { status: 404 });
  }

  // Block direct edits on finalised / approved / paid claims
  if (LOCKED_STATUSES.includes(claim.status) || claim.batch?.status === "FROZEN") {
    return NextResponse.json(
      {
        error:
          "Direct editing is blocked after final approval or batch freeze. Use a controlled adjustment process.",
      },
      { status: 403 }
    );
  }

  if (auth.user.role === ROLES.EMPLOYEE) {
    if (auth.user.employeeProfile?.id !== claim.employeeId) {
      return NextResponse.json(
        { error: "Forbidden: you can only modify your own claims." },
        { status: 403 }
      );
    }
    if (
      !["VERIFIER_RETURNED", "CLIENT_RETURNED", "HR_RETURNED", "DRAFT"].includes(
        claim.status
      )
    ) {
      return NextResponse.json(
        { error: "Only returned or draft claims can be edited and resubmitted." },
        { status: 400 }
      );
    }
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    let body: Record<string, unknown> = {};
    const newFiles: { buffer: Buffer; name: string }[] = [];

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      const getStr = (k: string) => (fd.get(k) !== null ? String(fd.get(k)).trim() : undefined);
      const getNum = (k: string) => {
        const v = fd.get(k);
        if (v === null || v === "") return undefined;
        const n = Number(v);
        return Number.isNaN(n) ? undefined : n;
      };
      body = {
        travelDate: getStr("travelDate"),
        fromLocation: getStr("fromLocation"),
        toLocation: getStr("toLocation"),
        purpose: getStr("purpose"),
        claimCategory: getStr("claimCategory"),
        travelMode: getStr("travelMode"),
        openingKm: getNum("openingKm"),
        closingKm: getNum("closingKm"),
        claimedDistance: getNum("claimedDistance"),
        verifiedDistance: getNum("verifiedDistance"),
        travelAmount: getNum("travelAmount"),
        dailyAllowance: getNum("dailyAllowance"),
        resubmit: getStr("resubmit") === "true",
      };
      for (const f of fd.getAll("files")) {
        if (f instanceof File && f.size > 0) {
          newFiles.push({ buffer: Buffer.from(await f.arrayBuffer()), name: f.name });
        }
      }
    } else {
      body = await req.json();
    }

    const prevSnapshot = {
      travelAmount: claim.travelAmount,
      dailyAllowance: claim.dailyAllowance,
      totalAmount: claim.totalAmount,
      claimedDistance: claim.claimedDistance,
      status: claim.status,
    };

    const nextTravelAmt =
      body.travelAmount !== undefined ? Number(body.travelAmount) : claim.travelAmount;
    const nextDa =
      body.dailyAllowance !== undefined ? Number(body.dailyAllowance) : claim.dailyAllowance;
    const nextTotal = Number((nextTravelAmt + nextDa).toFixed(2));
    const nextStatus =
      auth.user.role === ROLES.EMPLOYEE && body.resubmit !== false
        ? "SUBMITTED"
        : claim.status;

    for (const f of newFiles) {
      const saved = validateAndSaveUpload(f.buffer, f.name);
      if (!saved.ok) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      const att = await prisma.attachment.create({
        data: {
          claimId: claim.id,
          originalFilename: saved.file.originalFilename,
          storedFilename: saved.file.storedFilename,
          mimeType: saved.file.mimeType,
          fileSize: saved.file.fileSize,
          sha256Hash: saved.file.sha256Hash,
          category: "BILL",
          uploadedById: auth.user.id,
        },
      });
      const ocrResult = await runLocalOcr(saved.file.fullPath, saved.file.mimeType);
      await prisma.ocrRecord.create({
        data: {
          attachmentId: att.id,
          rawText: ocrResult.rawText,
          extractedBillDate: ocrResult.extractedBillDate,
          extractedBillNumber: ocrResult.extractedBillNumber,
          extractedVendor: ocrResult.extractedVendor,
          extractedFuelType: ocrResult.extractedFuelType,
          extractedQuantity: ocrResult.extractedQuantity,
          extractedRate: ocrResult.extractedRate,
          extractedTotal: ocrResult.extractedTotal,
          extractedVehicleNumber: ocrResult.extractedVehicleNumber,
          confidenceJson: JSON.stringify(ocrResult.confidence),
          status: ocrResult.status,
        },
      });
    }

    const updated = await prisma.tadaClaim.update({
      where: { id: claim.id },
      data: {
        travelDate: body.travelDate ? new Date(String(body.travelDate)) : claim.travelDate,
        fromLocation: body.fromLocation ? String(body.fromLocation) : claim.fromLocation,
        toLocation: body.toLocation ? String(body.toLocation) : claim.toLocation,
        purpose: body.purpose ? String(body.purpose) : claim.purpose,
        claimCategory: body.claimCategory ? String(body.claimCategory) : claim.claimCategory,
        travelMode: body.travelMode ? String(body.travelMode) : claim.travelMode,
        openingKm: body.openingKm !== undefined ? Number(body.openingKm) : claim.openingKm,
        closingKm: body.closingKm !== undefined ? Number(body.closingKm) : claim.closingKm,
        claimedDistance:
          body.claimedDistance !== undefined
            ? Number(body.claimedDistance)
            : claim.claimedDistance,
        verifiedDistance:
          body.verifiedDistance !== undefined
            ? Number(body.verifiedDistance)
            : claim.verifiedDistance,
        travelAmount: nextTravelAmt,
        dailyAllowance: nextDa,
        totalAmount: nextTotal,
        status: nextStatus,
      },
    });

    await evaluateClaimFlags(claim.id);

    await logAudit({
      userId: auth.user.id,
      action:
        auth.user.role === ROLES.EMPLOYEE ? "CLAIM_RESUBMITTED" : "CLAIM_UPDATED_BY_HR",
      entityType: "TadaClaim",
      entityId: claim.id,
      previousValue: prevSnapshot,
      newValue: {
        travelAmount: updated.travelAmount,
        dailyAllowance: updated.dailyAllowance,
        totalAmount: updated.totalAmount,
        claimedDistance: updated.claimedDistance,
        status: updated.status,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ claim: updated });
  } catch (err) {
    console.error("Update claim error:", err);
    return NextResponse.json({ error: "Failed to update claim." }, { status: 500 });
  }
}

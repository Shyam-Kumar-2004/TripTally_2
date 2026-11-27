import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { generateClaimRef } from "@/lib/claim-ref";
import { validateAndSaveUpload } from "@/lib/file-utils";
import { runLocalOcr } from "@/lib/ocr";
import { evaluateClaimFlags } from "@/lib/flags";
import { logAudit } from "@/lib/audit";

const claimInclude = {
  employee: {
    select: {
      id: true,
      employeeId: true,
      name: true,
      clientDivision: true,
      mobile: true,
      userId: true,
      verifierId: true,
      verifier: { select: { id: true, name: true } },
      vehicles: { select: { id: true, vehicleNumber: true, type: true } },
    },
  },
  cycle: {
    select: { id: true, name: true, startDate: true, endDate: true, status: true },
  },
  batch: {
    select: { id: true, batchRef: true, status: true },
  },
  attachments: {
    include: { ocrRecord: true },
    orderBy: { createdAt: "asc" as const },
  },
  flags: {
    include: { resolvedBy: { select: { name: true } } },
    orderBy: { createdAt: "desc" as const },
  },
  approvalActions: {
    include: {
      user: { select: { id: true, name: true, role: true } },
      evidenceAttachment: { select: { id: true, originalFilename: true } },
    },
    orderBy: { createdAt: "asc" as const },
  },
};

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { user } = auth;
  const sp = req.nextUrl.searchParams;
  const status = sp.get("status") || undefined;
  const cycleId = sp.get("cycleId") || undefined;
  const clientDivision = sp.get("clientDivision") || undefined;
  const search = sp.get("search")?.trim() || undefined;
  const flagType = sp.get("flagType") || undefined;
  const queue = sp.get("queue") || undefined;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};

  // Strict Role & Record-Level Isolation
  if (user.role === ROLES.EMPLOYEE) {
    if (!user.employeeProfile) {
      return NextResponse.json({ claims: [] });
    }
    where.employeeId = user.employeeProfile.id;
  } else if (user.role === ROLES.VERIFIER) {
    where.employee = { verifierId: user.id };
  } else if (user.role === ROLES.CLIENT_AUTHORISER) {
    // Client Authoriser retains saved visibility of EVERY user's claims (all statuses).
    // If ?queue=pending is passed, filter to VERIFIER_APPROVED queue.
    if (queue === "pending") {
      where.status = "VERIFIER_APPROVED";
    }
  } else if (user.role === ROLES.HR_TADA_COORDINATOR) {
    // HR TADA Coordinator retains saved visibility of EVERY user's claims (all statuses).
    if (queue === "post-auth") {
      where.status = { in: ["CLIENT_APPROVED", "HR_APPROVED"] };
    }
  } else if (user.role === ROLES.FINANCE) {
    where.status = { in: ["BATCH_INCLUDED", "INVOICED", "PAID"] };
  }

  if (status && status !== "ALL") {
    where.status = status;
  }
  if (cycleId && cycleId !== "ALL") {
    where.cycleId = cycleId;
  }
  if (clientDivision && clientDivision !== "ALL") {
    where.employee = { ...(where.employee || {}), clientDivision };
  }
  if (flagType && flagType !== "ALL") {
    where.flags = { some: { flagType } };
  }
  if (search) {
    where.OR = [
      { claimRef: { contains: search } },
      { purpose: { contains: search } },
      { fromLocation: { contains: search } },
      { toLocation: { contains: search } },
      { employee: { name: { contains: search } } },
      { employee: { employeeId: { contains: search } } },
    ];
  }

  const claims = await prisma.tadaClaim.findMany({
    where,
    include: claimInclude,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ claims });
}

const createClaimSchema = z.object({
  cycleId: z.string().min(1, "Claim cycle is required"),
  travelDate: z.string().min(1, "Travel date is required"),
  fromLocation: z.string().min(2, "Origin location is required"),
  toLocation: z.string().min(2, "Destination location is required"),
  purpose: z.string().min(3, "Travel purpose is required"),
  claimCategory: z.string().default("Travel & Fuel"),
  travelMode: z.string().min(1, "Travel mode is required"),
  openingKm: z.number().nullable().optional(),
  closingKm: z.number().nullable().optional(),
  claimedDistance: z.number().min(0).default(0),
  travelAmount: z.number().min(0, "Travel amount must be non-negative"),
  dailyAllowance: z.number().min(0, "Daily allowance must be non-negative").default(0),
  ocrConfirmed: z.record(z.unknown()).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.EMPLOYEE]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const employee = auth.user.employeeProfile;
  if (!employee) {
    return NextResponse.json(
      { error: "Employee profile not linked to your login. Contact HR/Admin." },
      { status: 400 }
    );
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    let payloadRaw: Record<string, unknown> = {};
    const uploadedFiles: { buffer: Buffer; name: string }[] = [];

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const getStr = (k: string) => String(formData.get(k) ?? "").trim();
      const getOptNum = (k: string) => {
        const v = formData.get(k);
        if (v === null || v === "") return null;
        const n = Number(v);
        return Number.isNaN(n) ? null : n;
      };

      const ocrConfirmedStr = getStr("ocrConfirmed");
      payloadRaw = {
        cycleId: getStr("cycleId"),
        travelDate: getStr("travelDate"),
        fromLocation: getStr("fromLocation"),
        toLocation: getStr("toLocation"),
        purpose: getStr("purpose"),
        claimCategory: getStr("claimCategory") || "Travel & Fuel",
        travelMode: getStr("travelMode"),
        openingKm: getOptNum("openingKm"),
        closingKm: getOptNum("closingKm"),
        claimedDistance: getOptNum("claimedDistance") ?? 0,
        travelAmount: getOptNum("travelAmount") ?? 0,
        dailyAllowance: getOptNum("dailyAllowance") ?? 0,
        ocrConfirmed: ocrConfirmedStr ? JSON.parse(ocrConfirmedStr) : undefined,
      };

      const files = formData.getAll("files");
      for (const f of files) {
        if (f instanceof File && f.size > 0) {
          const ab = await f.arrayBuffer();
          uploadedFiles.push({ buffer: Buffer.from(ab), name: f.name });
        }
      }
    } else {
      payloadRaw = await req.json();
    }

    const parsed = createClaimSchema.safeParse(payloadRaw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid claim data" },
        { status: 400 }
      );
    }

    // Require at least one valid bill/supporting document before submission
    if (uploadedFiles.length === 0) {
      return NextResponse.json(
        {
          error:
            "At least one valid supporting bill or document (PDF, JPG, or PNG) must be attached before submission.",
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const cycle = await prisma.claimCycle.findUnique({ where: { id: data.cycleId } });
    if (!cycle) {
      return NextResponse.json({ error: "Selected claim cycle not found." }, { status: 400 });
    }
    if (cycle.status !== "OPEN") {
      return NextResponse.json(
        { error: "This claim cycle is closed and no longer accepts new submissions." },
        { status: 400 }
      );
    }

    const travelDate = new Date(data.travelDate);
    if (Number.isNaN(travelDate.getTime())) {
      return NextResponse.json({ error: "Invalid travel date." }, { status: 400 });
    }

    // Late submission policy enforcement
    if (
      cycle.lateSubmissionRule === "BLOCK" &&
      (travelDate < cycle.startDate || travelDate > cycle.endDate)
    ) {
      return NextResponse.json(
        {
          error: `Travel date is outside cycle "${cycle.name}" and late submissions are blocked by policy.`,
        },
        { status: 400 }
      );
    }

    // Validate & save all uploaded files BEFORE creating claim
    const savedFiles = [];
    for (const f of uploadedFiles) {
      const res = validateAndSaveUpload(f.buffer, f.name);
      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: 400 });
      }
      savedFiles.push(res.file);
    }

    // Compute odometer distance if both opening & closing provided and valid
    let claimedDistance = data.claimedDistance;
    if (
      data.openingKm !== null &&
      data.openingKm !== undefined &&
      data.closingKm !== null &&
      data.closingKm !== undefined &&
      data.closingKm >= data.openingKm &&
      claimedDistance === 0
    ) {
      claimedDistance = Number((data.closingKm - data.openingKm).toFixed(2));
    }

    const totalAmount = Number((data.travelAmount + data.dailyAllowance).toFixed(2));
    const claimRef = await generateClaimRef();

    const claim = await prisma.tadaClaim.create({
      data: {
        claimRef,
        employeeId: employee.id,
        cycleId: cycle.id,
        travelDate,
        fromLocation: data.fromLocation,
        toLocation: data.toLocation,
        purpose: data.purpose,
        claimCategory: data.claimCategory,
        travelMode: data.travelMode,
        openingKm: data.openingKm ?? null,
        closingKm: data.closingKm ?? null,
        claimedDistance,
        travelAmount: data.travelAmount,
        dailyAllowance: data.dailyAllowance,
        totalAmount,
        status: "SUBMITTED",
        savedByClientAuth: true,
        savedByHr: true,
      },
    });

    // Save attachment records + run 100% local OCR (non-blocking if OCR fails)
    for (let i = 0; i < savedFiles.length; i++) {
      const sf = savedFiles[i];
      const att = await prisma.attachment.create({
        data: {
          claimId: claim.id,
          originalFilename: sf.originalFilename,
          storedFilename: sf.storedFilename,
          mimeType: sf.mimeType,
          fileSize: sf.fileSize,
          sha256Hash: sf.sha256Hash,
          category: "BILL",
          uploadedById: auth.user.id,
        },
      });

      const ocrResult = await runLocalOcr(sf.fullPath, sf.mimeType);
      const hasConfirmed = i === 0 && data.ocrConfirmed && Object.keys(data.ocrConfirmed).length > 0;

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
          confirmedValuesJson: hasConfirmed ? JSON.stringify(data.ocrConfirmed) : null,
          confirmedById: hasConfirmed ? auth.user.id : null,
          confirmedAt: hasConfirmed ? new Date() : null,
          status: hasConfirmed ? "CONFIRMED" : ocrResult.status,
        },
      });
    }

    // Evaluate all 9 automatic claim flags
    await evaluateClaimFlags(claim.id);

    await logAudit({
      userId: auth.user.id,
      action: "CLAIM_SUBMITTED",
      entityType: "TadaClaim",
      entityId: claim.id,
      newValue: {
        claimRef: claim.claimRef,
        totalAmount: claim.totalAmount,
        attachments: savedFiles.length,
      },
      ipAddress: getClientIp(req),
    });

    const fullClaim = await prisma.tadaClaim.findUnique({
      where: { id: claim.id },
      include: claimInclude,
    });

    return NextResponse.json({ claim: fullClaim }, { status: 201 });
  } catch (err) {
    console.error("Create claim error:", err);
    return NextResponse.json({ error: "Failed to submit claim." }, { status: 500 });
  }
}

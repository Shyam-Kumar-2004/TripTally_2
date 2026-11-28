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
import { createNotification } from "@/lib/notifications";
import { syncCycleStatuses } from "@/lib/cycles";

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
      hrCoordinatorId: true,
      clientAuthoriserId: true,
      verifier: { select: { id: true, name: true } },
      hrCoordinator: { select: { id: true, name: true } },
      clientAuthoriser: { select: { id: true, name: true } },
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
  _count: {
    select: { messages: true },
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
  const employeeId = sp.get("employeeId") || undefined;
  const search = sp.get("search")?.trim() || undefined;
  const flagType = sp.get("flagType") || undefined;
  const queue = sp.get("queue") || undefined;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: Record<string, any> = {};

  // Strict Role & Record-Level Isolation
  // New workflow: Employee -> Verifier (L1) -> HR TADA Coordinator (L2) -> Client Authoriser (L3)
  if (user.role === ROLES.EMPLOYEE) {
    if (!user.employeeProfile) return NextResponse.json({ claims: [] });
    where.employeeId = user.employeeProfile.id;
  } else if (user.role === ROLES.VERIFIER) {
    where.employee = { verifierId: user.id };
  } else if (user.role === ROLES.HR_TADA_COORDINATOR) {
    if (queue === "pending") {
      where.status = "VERIFIER_APPROVED";
    } else if (queue === "batch-ready" || queue === "post-auth") {
      where.status = "CLIENT_APPROVED";
    }
  } else if (user.role === ROLES.CLIENT_AUTHORISER) {
    if (queue === "pending") {
      where.status = "HR_APPROVED";
    } else if (queue === "batch-ready" || queue === "post-auth") {
      where.status = "CLIENT_APPROVED";
    }
  } else if (user.role === ROLES.FINANCE) {
    where.status = { in: ["BATCH_INCLUDED", "INVOICED", "PAID"] };
  }

  if (status && status !== "ALL") where.status = status;
  if (cycleId && cycleId !== "ALL") where.cycleId = cycleId;
  if (employeeId && employeeId !== "ALL" && user.role !== ROLES.EMPLOYEE) {
    where.employeeId = employeeId;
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

const entrySchema = z.object({
  cycleId: z.string().min(1, "Claim cycle is required"),
  travelDate: z.string().min(1, "Claim / Bill date is required"),
  fromLocation: z.string().optional().default(""),
  toLocation: z.string().optional().default(""),
  purpose: z.string().min(3, "Travel purpose is required"),
  claimCategory: z.string().default("Travel & Fuel"),
  travelMode: z.string().min(1, "Travel mode is required"),
  openingKm: z.number().nullable().optional(),
  closingKm: z.number().nullable().optional(),
  claimedDistance: z.number().min(0).default(0),
  travelAmount: z.number().min(0, "Travel amount must be non-negative"),
  dailyAllowance: z.number().min(0, "Daily allowance must be non-negative").default(0),
  ocrConfirmedByFile: z.array(z.record(z.unknown())).optional(),
  ocrConfirmed: z.record(z.unknown()).optional(),
});

function dateKey(d: Date | string): string {
  const dt = typeof d === "string" ? new Date(d) : d;
  return dt.toISOString().slice(0, 10);
}

/**
 * Checks whether an employee already has an existing non-rejected claim on the same calendar date
 * (matching travelDate OR any OCR billDate) to prevent duplicate claims for the same bill date.
 */
async function findDuplicateDateClaim(employeeId: string, isoDate: string) {
  const start = new Date(`${isoDate}T00:00:00.000Z`);
  const end = new Date(`${isoDate}T23:59:59.999Z`);

  const byTravelDate = await prisma.tadaClaim.findFirst({
    where: {
      employeeId,
      travelDate: { gte: start, lte: end },
      status: { notIn: ["VERIFIER_REJECTED", "HR_REJECTED", "CLIENT_REJECTED"] },
    },
    select: { claimRef: true, travelDate: true },
  });
  if (byTravelDate) return byTravelDate.claimRef;

  const byOcrBillDate = await prisma.ocrRecord.findFirst({
    where: {
      extractedBillDate: isoDate,
      attachment: {
        claim: {
          employeeId,
          status: { notIn: ["VERIFIER_REJECTED", "HR_REJECTED", "CLIENT_REJECTED"] },
        },
      },
    },
    include: { attachment: { include: { claim: { select: { claimRef: true } } } } },
  });
  return byOcrBillDate?.attachment.claim.claimRef ?? null;
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.EMPLOYEE]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const employee = auth.user.employeeProfile;
  if (!employee) {
    return NextResponse.json(
      { error: "Employee profile not linked to your login. Contact App Admin." },
      { status: 400 }
    );
  }

  try {
    await syncCycleStatuses();
    const contentType = req.headers.get("content-type") || "";
    const entriesToProcess: {
      data: z.infer<typeof entrySchema>;
      files: { buffer: Buffer; name: string }[];
    }[] = [];

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const entriesJson = formData.get("entries");

      if (entriesJson && typeof entriesJson === "string") {
        // Multi-entry submission in one go!
        const parsedArr = JSON.parse(entriesJson) as unknown[];
        if (!Array.isArray(parsedArr) || parsedArr.length === 0) {
          return NextResponse.json({ error: "Add at least one claim entry." }, { status: 400 });
        }

        for (let i = 0; i < parsedArr.length; i++) {
          const parsed = entrySchema.safeParse(parsedArr[i]);
          if (!parsed.success) {
            return NextResponse.json(
              { error: `Entry #${i + 1}: ${parsed.error.errors[0]?.message || "Invalid data"}` },
              { status: 400 }
            );
          }
          const rawFiles = formData.getAll(`files_${i}`);
          const entryFiles: { buffer: Buffer; name: string }[] = [];
          for (const f of rawFiles) {
            if (f instanceof File && f.size > 0) {
              entryFiles.push({ buffer: Buffer.from(await f.arrayBuffer()), name: f.name });
            }
          }
          if (entryFiles.length === 0) {
            return NextResponse.json(
              { error: `Entry #${i + 1}: At least one valid supporting bill (PDF, JPG, PNG) is required.` },
              { status: 400 }
            );
          }
          entriesToProcess.push({ data: parsed.data, files: entryFiles });
        }
      } else {
        // Single-entry backwards-compatible formData
        const getStr = (k: string) => String(formData.get(k) ?? "").trim();
        const getOptNum = (k: string) => {
          const v = formData.get(k);
          if (v === null || v === "") return null;
          const n = Number(v);
          return Number.isNaN(n) ? null : n;
        };
        const ocrConfirmedStr = getStr("ocrConfirmed");
        const parsed = entrySchema.safeParse({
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
        });
        if (!parsed.success) {
          return NextResponse.json(
            { error: parsed.error.errors[0]?.message || "Invalid claim data" },
            { status: 400 }
          );
        }
        const entryFiles: { buffer: Buffer; name: string }[] = [];
        for (const f of formData.getAll("files")) {
          if (f instanceof File && f.size > 0) {
            entryFiles.push({ buffer: Buffer.from(await f.arrayBuffer()), name: f.name });
          }
        }
        if (entryFiles.length === 0) {
          return NextResponse.json(
            { error: "At least one valid supporting bill or document (PDF, JPG, or PNG) must be attached." },
            { status: 400 }
          );
        }
        entriesToProcess.push({ data: parsed.data, files: entryFiles });
      }
    } else {
      return NextResponse.json(
        { error: "Multipart form-data with supporting bill attachment is required." },
        { status: 400 }
      );
    }

    // PRE-VALIDATION PASS: Check cycle status, late rules, and NON-REPEATING BILL DATES across DB & batch!
    const batchDatesSeen = new Set<string>();
    const validatedPackages = [];

    for (let idx = 0; idx < entriesToProcess.length; idx++) {
      const { data, files } = entriesToProcess[idx];
      const prefix = entriesToProcess.length > 1 ? `Entry #${idx + 1}: ` : "";

      const cycle = await prisma.claimCycle.findUnique({ where: { id: data.cycleId } });
      if (!cycle) {
        return NextResponse.json({ error: `${prefix}Selected claim cycle not found.` }, { status: 400 });
      }
      if (cycle.status !== "OPEN") {
        return NextResponse.json(
          { error: `${prefix}Claim cycle "${cycle.name}" is closed.` },
          { status: 400 }
        );
      }

      const travelDate = new Date(data.travelDate);
      if (Number.isNaN(travelDate.getTime())) {
        return NextResponse.json({ error: `${prefix}Invalid claim/bill date.` }, { status: 400 });
      }

      const isoDate = dateKey(travelDate);

      // Prevent duplicate claim date within the same multi-entry submission
      if (batchDatesSeen.has(isoDate)) {
        return NextResponse.json(
          {
            error: `${prefix}Duplicate bill/claim date (${isoDate}) inside this submission. Each claim entry must have a unique bill date.`,
          },
          { status: 409 }
        );
      }
      batchDatesSeen.add(isoDate);

      // Prevent repeating a claim bill date already submitted by this employee
      const existingRef = await findDuplicateDateClaim(employee.id, isoDate);
      if (existingRef) {
        return NextResponse.json(
          {
            error: `${prefix}A claim for bill/travel date ${isoDate} already exists (${existingRef}). Same claim bill date cannot be repeated.`,
          },
          { status: 409 }
        );
      }

      if (
        cycle.lateSubmissionRule === "BLOCK" &&
        (travelDate < cycle.startDate || travelDate > cycle.endDate)
      ) {
        return NextResponse.json(
          { error: `${prefix}Date falls outside cycle "${cycle.name}" and late submissions are blocked.` },
          { status: 400 }
        );
      }

      // Validate all files magic-bytes & sizes upfront
      const savedFiles = [];
      for (const f of files) {
        const res = validateAndSaveUpload(f.buffer, f.name);
        if (!res.ok) {
          return NextResponse.json({ error: `${prefix}${res.error}` }, { status: 400 });
        }
        savedFiles.push(res.file);
      }

      validatedPackages.push({ data, cycle, travelDate, savedFiles });
    }

    // CREATE ALL CLAIMS + RUN LOCAL OCR ON EVERY SINGLE IMAGE/PDF
    const createdClaims = [];
    for (const pkg of validatedPackages) {
      const { data, cycle, travelDate, savedFiles } = pkg;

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

      // Run 100% local OCR on EVERY uploaded file
      for (let fi = 0; fi < savedFiles.length; fi++) {
        const sf = savedFiles[fi];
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
        const perFileConfirmed =
          data.ocrConfirmedByFile?.[fi] ?? (fi === 0 ? data.ocrConfirmed : undefined);
        const hasConfirmed =
          perFileConfirmed && Object.keys(perFileConfirmed).length > 0;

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
            confirmedValuesJson: hasConfirmed ? JSON.stringify(perFileConfirmed) : null,
            confirmedById: hasConfirmed ? auth.user.id : null,
            confirmedAt: hasConfirmed ? new Date() : null,
            status: hasConfirmed ? "CONFIRMED" : ocrResult.status,
          },
        });
      }

      await evaluateClaimFlags(claim.id);

      await logAudit({
        userId: auth.user.id,
        action: "CLAIM_SUBMITTED",
        entityType: "TadaClaim",
        entityId: claim.id,
        newValue: {
          claimRef: claim.claimRef,
          travelDate: dateKey(travelDate),
          totalAmount: claim.totalAmount,
          attachments: savedFiles.length,
        },
        ipAddress: getClientIp(req),
      });

      const fullClaim = await prisma.tadaClaim.findUnique({
        where: { id: claim.id },
        include: claimInclude,
      });
      if (fullClaim) createdClaims.push(fullClaim);

      // Notify assigned Verifier (L1) & Employee confirmation
      if (employee.verifierId) {
        await createNotification({
          userId: employee.verifierId,
          title: `New Claim Submitted (${claim.claimRef})`,
          body: `${employee.name} submitted a TADA claim of ₹${claim.totalAmount.toFixed(2)} for Level 1 review.`,
          type: "CLAIM_STATUS",
          entityId: claim.id,
          link: "/verifier",
        });
      }
      await createNotification({
        userId: auth.user.id,
        title: `Claim ${claim.claimRef} Submitted`,
        body: `Your TADA claim (₹${claim.totalAmount.toFixed(2)}) has been routed to your Level 1 Verifier.`,
        type: "CLAIM_STATUS",
        entityId: claim.id,
        link: "/employee/history",
      });
    }

    return NextResponse.json(
      { claim: createdClaims[0], claims: createdClaims },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create claim error:", err);
    return NextResponse.json({ error: "Failed to submit claim(s)." }, { status: 500 });
  }
}

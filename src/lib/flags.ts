import { prisma } from "./prisma";
import { FLAG_TYPES } from "./constants";
import { safeJsonParse } from "./utils";

interface NewFlag {
  flagType: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  details: string;
}

/**
 * Evaluates and generates all 9 automatic TADA verification flags for a claim:
 * 1. DUPLICATE_FILE
 * 2. AMOUNT_MISMATCH
 * 3. DATE_EXCEPTION
 * 4. VEHICLE_MISMATCH
 * 5. POLICY_LIMIT
 * 6. LOW_OCR_CONFIDENCE
 * 7. DISTANCE_MISMATCH
 * 8. MISSING_DOCUMENT
 * 9. ODOMETER_INVALID
 */
export async function evaluateClaimFlags(claimId: string) {
  const claim = await prisma.tadaClaim.findUnique({
    where: { id: claimId },
    include: {
      employee: { include: { vehicles: true } },
      cycle: true,
      attachments: { include: { ocrRecord: true } },
    },
  });

  if (!claim) return [];

  const flagsToCreate: NewFlag[] = [];

  // 1. MISSING_DOCUMENT
  if (claim.attachments.length === 0) {
    flagsToCreate.push({
      flagType: FLAG_TYPES.MISSING_DOCUMENT,
      severity: "HIGH",
      details: "No supporting bill or travel document attached to this claim.",
    });
  }

  // 2. ODOMETER_INVALID
  if (
    claim.openingKm !== null &&
    claim.closingKm !== null &&
    claim.closingKm < claim.openingKm
  ) {
    flagsToCreate.push({
      flagType: FLAG_TYPES.ODOMETER_INVALID,
      severity: "HIGH",
      details: `Closing odometer (${claim.closingKm} KM) is lower than opening odometer (${claim.openingKm} KM).`,
    });
  }

  // 3. DISTANCE_MISMATCH (claimed distance vs odometer delta OR verifiedDistance)
  const rule = await prisma.allowanceRule.findFirst({
    where: { travelMode: claim.travelMode, active: true },
    orderBy: { effectiveFrom: "desc" },
  });
  const tolerancePct = rule?.distanceTolerancePct ?? 20;

  if (
    claim.openingKm !== null &&
    claim.closingKm !== null &&
    claim.closingKm >= claim.openingKm
  ) {
    const odoDistance = Number((claim.closingKm - claim.openingKm).toFixed(2));
    if (odoDistance > 0 && claim.claimedDistance > 0) {
      const diffPct = (Math.abs(claim.claimedDistance - odoDistance) / odoDistance) * 100;
      if (diffPct > tolerancePct) {
        flagsToCreate.push({
          flagType: FLAG_TYPES.DISTANCE_MISMATCH,
          severity: "MEDIUM",
          details: `Claimed distance (${claim.claimedDistance} km) differs from odometer reading (${odoDistance} km) by ${diffPct.toFixed(1)}% (tolerance: ${tolerancePct}%).`,
        });
      }
    }
  } else if (
    claim.verifiedDistance !== null &&
    claim.verifiedDistance > 0 &&
    claim.claimedDistance > 0
  ) {
    const diffPct =
      (Math.abs(claim.claimedDistance - claim.verifiedDistance) / claim.verifiedDistance) *
      100;
    if (diffPct > tolerancePct) {
      flagsToCreate.push({
        flagType: FLAG_TYPES.DISTANCE_MISMATCH,
        severity: "MEDIUM",
        details: `Claimed distance (${claim.claimedDistance} km) differs from reference distance (${claim.verifiedDistance} km) by ${diffPct.toFixed(1)}%.`,
      });
    }
  }

  // 4. DATE_EXCEPTION (travelDate outside cycle)
  if (claim.cycle) {
    const tDate = claim.travelDate.getTime();
    const start = claim.cycle.startDate.getTime();
    const end = claim.cycle.endDate.getTime();
    if (tDate < start || tDate > end) {
      flagsToCreate.push({
        flagType: FLAG_TYPES.DATE_EXCEPTION,
        severity: "MEDIUM",
        details: `Travel date (${claim.travelDate.toISOString().slice(0, 10)}) falls outside cycle "${claim.cycle.name}" (${claim.cycle.startDate.toISOString().slice(0, 10)} to ${claim.cycle.endDate.toISOString().slice(0, 10)}).`,
      });
    }
  }

  // 5. POLICY_LIMIT
  if (rule && claim.totalAmount > rule.maxLimit) {
    flagsToCreate.push({
      flagType: FLAG_TYPES.POLICY_LIMIT,
      severity: "HIGH",
      details: `Total claimed amount (₹${claim.totalAmount.toFixed(2)}) exceeds ${claim.travelMode} policy limit of ₹${rule.maxLimit.toFixed(2)}.`,
    });
  }

  // 6. DUPLICATE_FILE (exact SHA-256 hash match OR same employee + travelDate + totalAmount)
  for (const att of claim.attachments) {
    const dupAtt = await prisma.attachment.findFirst({
      where: {
        sha256Hash: att.sha256Hash,
        claimId: { not: claim.id },
      },
      include: { claim: { select: { claimRef: true } } },
    });
    if (dupAtt) {
      flagsToCreate.push({
        flagType: FLAG_TYPES.DUPLICATE_FILE,
        severity: "HIGH",
        details: `Exact duplicate file "${att.originalFilename}" (SHA-256 match) already uploaded on claim ${dupAtt.claim.claimRef}.`,
      });
      break;
    }
  }

  // Business-rule duplicate check: same employee + same travel date + same total amount
  const dayStart = new Date(claim.travelDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(claim.travelDate);
  dayEnd.setHours(23, 59, 59, 999);
  const dupClaim = await prisma.tadaClaim.findFirst({
    where: {
      id: { not: claim.id },
      employeeId: claim.employeeId,
      travelDate: { gte: dayStart, lte: dayEnd },
      totalAmount: claim.totalAmount,
    },
    select: { claimRef: true },
  });
  if (dupClaim && !flagsToCreate.some((f) => f.flagType === FLAG_TYPES.DUPLICATE_FILE)) {
    flagsToCreate.push({
      flagType: FLAG_TYPES.DUPLICATE_FILE,
      severity: "MEDIUM",
      details: `Possible duplicate claim: same employee, travel date, and amount (₹${claim.totalAmount.toFixed(2)}) as ${dupClaim.claimRef}.`,
    });
  }

  // 7, 8, 9. OCR-driven checks: AMOUNT_MISMATCH, VEHICLE_MISMATCH, LOW_OCR_CONFIDENCE, Bill Date exception
  const registeredVehicles = claim.employee.vehicles
    .filter((v) => v.active)
    .map((v) => v.vehicleNumber.replace(/[-\s]/g, "").toUpperCase());

  const vehicleSetting = await prisma.systemSetting.findUnique({
    where: { key: "vehicle_matching_enabled" },
  });
  const vehicleMatchingEnabled = vehicleSetting?.value !== "false";

  for (const att of claim.attachments) {
    const ocr = att.ocrRecord;
    if (!ocr) continue;

    const conf = safeJsonParse<{ overall?: number }>(ocr.confidenceJson, {});
    const confirmed = safeJsonParse<Record<string, unknown>>(ocr.confirmedValuesJson, {});

    const qty = Number(confirmed.quantity ?? ocr.extractedQuantity ?? 0);
    const rate = Number(confirmed.rate ?? ocr.extractedRate ?? 0);
    const ocrTotal = Number(confirmed.total ?? ocr.extractedTotal ?? 0);
    const veh = String(confirmed.vehicleNumber ?? ocr.extractedVehicleNumber ?? "")
      .replace(/[-\s]/g, "")
      .toUpperCase();
    const billDate = String(confirmed.billDate ?? ocr.extractedBillDate ?? "");

    // Fuel qty * rate vs bill total
    if (qty > 0 && rate > 0 && ocrTotal > 0) {
      const expected = Number((qty * rate).toFixed(2));
      if (Math.abs(expected - ocrTotal) > 2) {
        flagsToCreate.push({
          flagType: FLAG_TYPES.AMOUNT_MISMATCH,
          severity: "HIGH",
          details: `Fuel calculation mismatch on ${att.originalFilename}: ${qty} L × ₹${rate} = ₹${expected.toFixed(2)}, but bill total is ₹${ocrTotal.toFixed(2)}.`,
        });
      }
    }

    // OCR bill total vs claimed travelAmount (when bill total exists and differs significantly)
    if (
      ocrTotal > 0 &&
      claim.travelAmount > 0 &&
      Math.abs(ocrTotal - claim.travelAmount) > 5 &&
      !flagsToCreate.some((f) => f.flagType === FLAG_TYPES.AMOUNT_MISMATCH)
    ) {
      flagsToCreate.push({
        flagType: FLAG_TYPES.AMOUNT_MISMATCH,
        severity: "MEDIUM",
        details: `Claimed travel amount (₹${claim.travelAmount.toFixed(2)}) differs from bill total (₹${ocrTotal.toFixed(2)}) on ${att.originalFilename}.`,
      });
    }

    // Vehicle mismatch
    if (
      vehicleMatchingEnabled &&
      veh.length >= 6 &&
      registeredVehicles.length > 0 &&
      !registeredVehicles.includes(veh)
    ) {
      flagsToCreate.push({
        flagType: FLAG_TYPES.VEHICLE_MISMATCH,
        severity: "MEDIUM",
        details: `Bill vehicle number (${veh}) does not match employee's registered vehicle(s): ${claim.employee.vehicles.map((v) => v.vehicleNumber).join(", ")}.`,
      });
    }

    // Bill date outside cycle
    if (billDate && claim.cycle) {
      const parsedBillDate = new Date(billDate);
      if (
        !Number.isNaN(parsedBillDate.getTime()) &&
        (parsedBillDate < claim.cycle.startDate || parsedBillDate > claim.cycle.endDate) &&
        !flagsToCreate.some((f) => f.flagType === FLAG_TYPES.DATE_EXCEPTION)
      ) {
        flagsToCreate.push({
          flagType: FLAG_TYPES.DATE_EXCEPTION,
          severity: "MEDIUM",
          details: `Extracted bill date (${billDate}) is outside claim cycle "${claim.cycle.name}".`,
        });
      }
    }

    // Low OCR confidence
    if (ocr.status === "FAILED" || (conf.overall !== undefined && conf.overall < 65)) {
      flagsToCreate.push({
        flagType: FLAG_TYPES.LOW_OCR_CONFIDENCE,
        severity: "LOW",
        details: `Low OCR confidence (${conf.overall ?? 0}%) on "${att.originalFilename}" — manual verification required.`,
      });
    }
  }

  // Clear unresolved auto-flags before re-inserting current ones (preserve resolved flags for audit)
  await prisma.claimFlag.deleteMany({
    where: { claimId: claim.id, resolvedAt: null },
  });

  if (flagsToCreate.length > 0) {
    await prisma.claimFlag.createMany({
      data: flagsToCreate.map((f) => ({
        claimId: claim.id,
        flagType: f.flagType,
        severity: f.severity,
        details: f.details,
      })),
    });
  }

  return prisma.claimFlag.findMany({ where: { claimId: claim.id } });
}

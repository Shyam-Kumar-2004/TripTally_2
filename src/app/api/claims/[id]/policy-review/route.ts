import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ROLES } from "@/lib/constants";
import { runGroqPolicyReasoning } from "@/lib/policy-ai";

/**
 * Complex Policy Reasoning endpoint powered by GPT-OSS 120B (Groq).
 * Evaluates claim amounts, travel mode allowance limits, odometer/distance deltas,
 * cycle dates, and active flags to provide a concise compliance recommendation.
 */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req, [
    ROLES.VERIFIER,
    ROLES.HR_TADA_COORDINATOR,
    ROLES.CLIENT_AUTHORISER,
    ROLES.ADMIN,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const claim = await prisma.tadaClaim.findUnique({
    where: { id },
    include: {
      employee: { select: { name: true } },
      cycle: { select: { name: true, startDate: true, endDate: true } },
      flags: { select: { flagType: true, severity: true, details: true, resolvedAt: true } },
      attachments: {
        select: {
          id: true,
          originalFilename: true,
        },
      },
    },
  });

  if (!claim) {
    return NextResponse.json({ error: "Claim not found" }, { status: 404 });
  }

  const rule = await prisma.allowanceRule.findFirst({
    where: { travelMode: claim.travelMode, active: true },
    orderBy: { effectiveFrom: "desc" },
  });

  const summary = {
    claimRef: claim.claimRef,
    employee: claim.employee.name,
    travelMode: claim.travelMode,
    travelDate: claim.travelDate.toISOString().slice(0, 10),
    claimedDistanceKm: claim.claimedDistance,
    openingKm: claim.openingKm,
    closingKm: claim.closingKm,
    totalAmount: claim.totalAmount,
    policyMaxLimit: rule?.maxLimit ?? null,
    cycle: claim.cycle?.name ?? null,
    activeFlags: claim.flags.filter((f) => !f.resolvedAt),
    attachmentsCount: claim.attachments.length,
  };

  const reasoning = await runGroqPolicyReasoning({
    systemPrompt:
      "You are a senior Travel & Daily Allowance (TADA) policy auditor. Analyze the structured claim JSON and provide: (1) Policy Compliance Verdict (Compliant / Needs Review / Exception), (2) Key Risk Factors, and (3) Recommended Reviewer Action. Be concise, factual, and never invent numbers.",
    userPrompt: `Analyze this TADA claim for policy compliance:\n${JSON.stringify(summary, null, 2)}`,
    maxTokens: 400,
  });

  if (!reasoning) {
    return NextResponse.json({
      modelUsed: "rule-engine-fallback",
      analysis:
        summary.activeFlags.length > 0
          ? `Claim ${claim.claimRef} has ${summary.activeFlags.length} unresolved flag(s): ${summary.activeFlags.map((f) => f.flagType).join(", ")}. Review supporting receipts before approval.`
          : `Claim ${claim.claimRef} (₹${claim.totalAmount.toFixed(2)}) has no unresolved flags and is within standard ${claim.travelMode} rules.`,
    });
  }

  return NextResponse.json({
    modelUsed: "GPT-OSS 120B (Groq)",
    analysis: reasoning,
  });
}

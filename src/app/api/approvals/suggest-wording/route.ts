import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { REASON_CODES, ROLES } from "@/lib/constants";
import { draftPolicyRejectionNote } from "@/lib/policy-ai";

/**
 * Policy-aware Rejection-Note Helper powered by GPT-OSS 120B (Groq) with local fallback.
 * Improves tone & policy clarity without adding any invented facts, dates, or amounts.
 */
export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [
    ROLES.VERIFIER,
    ROLES.CLIENT_AUTHORISER,
    ROLES.HR_TADA_COORDINATOR,
  ]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const setting = await prisma.systemSetting.findUnique({
    where: { key: "rejection_helper_enabled" },
  });
  if (setting?.value !== "true") {
    return NextResponse.json(
      { error: "Rejection-note helper is currently disabled in Admin settings." },
      { status: 400 }
    );
  }

  const body = await req.json();
  const note = String(body.note ?? "").trim();
  const reasonCode = String(body.reasonCode ?? "OTHER").trim();
  const action = String(body.action ?? "RETURNED").toUpperCase();

  if (!note) {
    return NextResponse.json({ error: "Write a short note first." }, { status: 400 });
  }

  const reasonLabel =
    REASON_CODES.find((r) => r.code === reasonCode)?.label || "review clarification";

  const { suggestion, modelUsed } = await draftPolicyRejectionNote({
    note,
    reasonLabel,
    action,
  });

  return NextResponse.json({ suggestion, modelUsed });
}

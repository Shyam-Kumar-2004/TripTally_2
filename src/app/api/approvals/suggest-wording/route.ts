import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { REASON_CODES, ROLES } from "@/lib/constants";

/**
 * Optional local Rejection-Note Helper (Module 10 in Execution Plan v1.1).
 * Improves tone & clarity only without adding any facts, dates, or amounts.
 * Never calls external AI services.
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
  const cleaned = note.replace(/\s+/g, " ").replace(/\.+$/, "");
  const formattedNote = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);

  const suggestion =
    action === "REJECTED"
      ? `Thank you for your submission. This claim could not be approved under "${reasonLabel}". Note: ${formattedNote}. Please reach out if you have supporting clarification.`
      : `Thank you for your submission. This claim is being returned regarding "${reasonLabel}". Note: ${formattedNote}. Kindly update the details and resubmit for review.`;

  return NextResponse.json({ suggestion });
}

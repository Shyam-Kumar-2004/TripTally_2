import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getClientIp, getSessionFromRequest } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST(req: NextRequest) {
  const session = getSessionFromRequest(req);
  if (session) {
    await logAudit({
      userId: session.userId,
      action: "LOGOUT",
      entityType: "User",
      entityId: session.userId,
      ipAddress: getClientIp(req),
    });
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}

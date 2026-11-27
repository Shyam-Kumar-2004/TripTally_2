import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logAudit } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rows = await prisma.systemSetting.findMany();
  const settings: Record<string, string> = {};
  for (const r of rows) settings[r.key] = r.value;
  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(req, [ROLES.ADMIN]);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await req.json();
  const updates = body.settings as Record<string, string>;
  if (!updates || typeof updates !== "object") {
    return NextResponse.json({ error: "settings object required" }, { status: 400 });
  }

  for (const [key, value] of Object.entries(updates)) {
    await prisma.systemSetting.upsert({
      where: { key },
      update: { value: String(value) },
      create: { key, value: String(value) },
    });
  }

  await logAudit({
    userId: auth.user.id,
    action: "SYSTEM_SETTINGS_UPDATED",
    entityType: "SystemSetting",
    entityId: "global",
    newValue: updates,
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({ ok: true });
}

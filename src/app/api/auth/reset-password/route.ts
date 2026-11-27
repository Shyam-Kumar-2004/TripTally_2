import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getClientIp,
  hashPassword,
  requireApiAuth,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { ROLE_HOME_PATH, UserRole } from "@/lib/constants";

const resetSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .regex(/[A-Z]/, "Include at least one uppercase letter")
    .regex(/[0-9]/, "Include at least one number"),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json();
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid password" },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = parsed.data;
    const valid = await verifyPassword(currentPassword, auth.user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { error: "New password must be different from your current password." },
        { status: 400 }
      );
    }

    const newHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: auth.user.id },
      data: {
        passwordHash: newHash,
        mustResetPassword: false,
      },
    });

    await setSessionCookie({
      userId: auth.user.id,
      role: auth.user.role as UserRole,
      mobile: auth.user.mobile,
      name: auth.user.name,
      mustResetPassword: false,
    });

    await logAudit({
      userId: auth.user.id,
      action: "PASSWORD_RESET",
      entityType: "User",
      entityId: auth.user.id,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({
      ok: true,
      redirectTo: ROLE_HOME_PATH[auth.user.role as UserRole] || "/login",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

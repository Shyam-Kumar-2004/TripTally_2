import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  checkRateLimit,
  getClientIp,
  recordFailedLogin,
  resetLoginAttempts,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { LOCKOUT_MINUTES, MAX_FAILED_LOGINS, ROLE_HOME_PATH, UserRole } from "@/lib/constants";

const loginSchema = z.object({
  mobile: z.string().regex(/^\d{10}$/, "Enter a valid 10-digit mobile number"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`login:${ip}`, 30, 60_000)) {
    return NextResponse.json(
      { error: "Too many login attempts from this IP. Please try again in a minute." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || "Invalid login credentials format" },
        { status: 400 }
      );
    }

    const { mobile, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { mobile } });

    if (!user) {
      await logAudit({
        action: "LOGIN_FAILED",
        entityType: "User",
        entityId: mobile,
        newValue: { reason: "unknown_mobile" },
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: "Invalid mobile number or password." },
        { status: 401 }
      );
    }

    if (!user.active) {
      return NextResponse.json(
        { error: "This account has been deactivated. Contact your Administrator." },
        { status: 403 }
      );
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minsLeft = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      return NextResponse.json(
        {
          error: `Account locked due to ${MAX_FAILED_LOGINS} failed attempts. Try again in ${minsLeft} minute(s).`,
        },
        { status: 423 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      const { nextAttempts, locked } = await recordFailedLogin(
        user.id,
        user.failedLoginAttempts
      );
      await logAudit({
        userId: user.id,
        action: locked ? "LOGIN_LOCKED" : "LOGIN_FAILED",
        entityType: "User",
        entityId: user.id,
        newValue: { attempts: nextAttempts, locked },
        ipAddress: ip,
      });
      if (locked) {
        return NextResponse.json(
          {
            error: `Account locked for ${LOCKOUT_MINUTES} minutes after ${MAX_FAILED_LOGINS} consecutive failed login attempts.`,
          },
          { status: 423 }
        );
      }
      const remaining = MAX_FAILED_LOGINS - nextAttempts;
      return NextResponse.json(
        {
          error: `Invalid mobile number or password. ${remaining} attempt(s) remaining before lockout.`,
        },
        { status: 401 }
      );
    }

    await resetLoginAttempts(user.id);

    await setSessionCookie({
      userId: user.id,
      role: user.role as UserRole,
      mobile: user.mobile,
      name: user.name,
      mustResetPassword: user.mustResetPassword,
    });

    await logAudit({
      userId: user.id,
      action: "LOGIN_SUCCESS",
      entityType: "User",
      entityId: user.id,
      ipAddress: ip,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        mobile: user.mobile,
        role: user.role,
        mustResetPassword: user.mustResetPassword,
      },
      redirectTo: user.mustResetPassword
        ? "/reset-password"
        : ROLE_HOME_PATH[user.role as UserRole] || "/login",
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

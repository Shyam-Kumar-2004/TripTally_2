import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const fullUser = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: {
      id: true,
      name: true,
      mobile: true,
      role: true,
      mustResetPassword: true,
      employeeProfile: {
        include: {
          verifier: { select: { id: true, name: true, mobile: true } },
          vehicles: { where: { active: true } },
        },
      },
    },
  });

  return NextResponse.json({ user: fullUser });
}

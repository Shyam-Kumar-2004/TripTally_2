import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { readStoredFile } from "@/lib/file-utils";
import { ROLES } from "@/lib/constants";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(req);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;
  const attachment = await prisma.attachment.findUnique({
    where: { id },
    include: {
      claim: { include: { employee: true } },
    },
  });

  if (!attachment) {
    return NextResponse.json({ error: "Attachment not found" }, { status: 404 });
  }

  // Enforce strict record-level permission on file downloads/previews
  const { user } = auth;
  let allowed = false;
  if (user.role === ROLES.EMPLOYEE) {
    allowed = user.employeeProfile?.id === attachment.claim.employeeId;
  } else if (user.role === ROLES.VERIFIER) {
    allowed = attachment.claim.employee.verifierId === user.id;
  } else if (
    user.role === ROLES.CLIENT_AUTHORISER ||
    user.role === ROLES.HR_TADA_COORDINATOR ||
    user.role === ROLES.ADMIN
  ) {
    allowed = true;
  } else if (user.role === ROLES.FINANCE) {
    allowed = ["BATCH_INCLUDED", "INVOICED", "PAID"].includes(attachment.claim.status);
  }

  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const buffer = readStoredFile(attachment.storedFilename);
  if (!buffer) {
    return NextResponse.json({ error: "File missing from storage" }, { status: 404 });
  }

  const download = req.nextUrl.searchParams.get("download") === "1";
  const disposition = download ? "attachment" : "inline";

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Disposition": `${disposition}; filename="${attachment.originalFilename}"`,
      "Content-Length": String(buffer.length),
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=300",
    },
  });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { validateAndSaveUpload } from "@/lib/file-utils";
import { logAudit } from "@/lib/audit";

/**
 * Enforces the strict 3-stage TADA approval sequence:
 *   SUBMITTED -> VERIFIER (L1) -> VERIFIER_APPROVED
 *   VERIFIER_APPROVED -> CLIENT_AUTHORISER (L2) -> CLIENT_APPROVED
 *   CLIENT_APPROVED -> HR_TADA_COORDINATOR (Post-Auth) -> HR_APPROVED
 *
 * Hard Controls:
 * - Blocks self-approval on backend and logs attempt.
 * - Blocks skipping any approval level.
 * - Blocks ADMIN, FINANCE, EMPLOYEE from taking approval actions.
 * - Preserves reasonCode, originalNote, final remarks, helperUsed, and evidence attachment.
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

  const { user } = auth;

  try {
    const contentType = req.headers.get("content-type") || "";
    let claimId = "";
    let action = "";
    let reasonCode: string | null = null;
    let originalNote: string | null = null;
    let remarks = "";
    let helperUsed = false;
    let evidenceFile: { buffer: Buffer; name: string } | null = null;

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      claimId = String(fd.get("claimId") ?? "").trim();
      action = String(fd.get("action") ?? "").trim().toUpperCase();
      reasonCode = String(fd.get("reasonCode") ?? "").trim() || null;
      originalNote = String(fd.get("originalNote") ?? "").trim() || null;
      remarks = String(fd.get("remarks") ?? "").trim();
      helperUsed = String(fd.get("helperUsed") ?? "false") === "true";
      const file = fd.get("evidence");
      if (file instanceof File && file.size > 0) {
        evidenceFile = { buffer: Buffer.from(await file.arrayBuffer()), name: file.name };
      }
    } else {
      const body = await req.json();
      claimId = String(body.claimId ?? "").trim();
      action = String(body.action ?? "").trim().toUpperCase();
      reasonCode = body.reasonCode ? String(body.reasonCode).trim() : null;
      originalNote = body.originalNote ? String(body.originalNote).trim() : null;
      remarks = String(body.remarks ?? "").trim();
      helperUsed = Boolean(body.helperUsed);
    }

    if (!claimId || !["APPROVED", "REJECTED", "RETURNED"].includes(action)) {
      return NextResponse.json(
        { error: "Valid claimId and action (APPROVED, REJECTED, RETURNED) are required." },
        { status: 400 }
      );
    }

    if ((action === "REJECTED" || action === "RETURNED") && !remarks) {
      return NextResponse.json(
        { error: "Mandatory remarks are required when rejecting or returning a claim." },
        { status: 400 }
      );
    }

    const claim = await prisma.tadaClaim.findUnique({
      where: { id: claimId },
      include: { employee: true },
    });

    if (!claim) {
      return NextResponse.json({ error: "Claim not found." }, { status: 404 });
    }

    // HARD RULE 1: Block self-approval
    if (claim.employee.userId === user.id) {
      await logAudit({
        userId: user.id,
        action: "SELF_APPROVAL_BLOCKED",
        entityType: "TadaClaim",
        entityId: claim.id,
        newValue: { attemptedAction: action },
        ipAddress: getClientIp(req),
      });
      return NextResponse.json(
        { error: "Self-approval is strictly prohibited. This attempt has been logged." },
        { status: 403 }
      );
    }

    // HARD RULE 2: Strict sequence enforcement + verifier assignment check
    let level: "VERIFIER" | "CLIENT_AUTHORISER" | "HR_COORDINATOR";
    let nextStatus = claim.status;

    if (user.role === ROLES.VERIFIER) {
      if (claim.employee.verifierId !== user.id) {
        return NextResponse.json(
          { error: "Forbidden: this employee is not assigned to you for verification." },
          { status: 403 }
        );
      }
      if (claim.status !== "SUBMITTED") {
        return NextResponse.json(
          { error: `Verifier can only act on SUBMITTED claims (current status: ${claim.status}).` },
          { status: 400 }
        );
      }
      level = "VERIFIER";
      nextStatus =
        action === "APPROVED"
          ? "VERIFIER_APPROVED"
          : action === "REJECTED"
          ? "VERIFIER_REJECTED"
          : "VERIFIER_RETURNED";
    } else if (user.role === ROLES.CLIENT_AUTHORISER) {
      if (claim.status !== "VERIFIER_APPROVED") {
        return NextResponse.json(
          {
            error:
              "Level 1 Verifier approval is missing. Client Authoriser cannot skip approval stages.",
          },
          { status: 400 }
        );
      }
      level = "CLIENT_AUTHORISER";
      nextStatus =
        action === "APPROVED"
          ? "CLIENT_APPROVED"
          : action === "REJECTED"
          ? "CLIENT_REJECTED"
          : "CLIENT_RETURNED";
    } else {
      // HR_TADA_COORDINATOR (Post-Authorisation ONLY)
      if (claim.status !== "CLIENT_APPROVED") {
        return NextResponse.json(
          {
            error:
              "Client Authoriser (Level 2) approval is required before HR post-authorisation processing.",
          },
          { status: 400 }
        );
      }
      level = "HR_COORDINATOR";
      nextStatus =
        action === "APPROVED"
          ? "HR_APPROVED"
          : action === "REJECTED"
          ? "HR_REJECTED"
          : "HR_RETURNED";
    }

    let evidenceAttachmentId: string | null = null;
    if (evidenceFile) {
      const saved = validateAndSaveUpload(evidenceFile.buffer, evidenceFile.name);
      if (!saved.ok) {
        return NextResponse.json({ error: saved.error }, { status: 400 });
      }
      const att = await prisma.attachment.create({
        data: {
          claimId: claim.id,
          originalFilename: saved.file.originalFilename,
          storedFilename: saved.file.storedFilename,
          mimeType: saved.file.mimeType,
          fileSize: saved.file.fileSize,
          sha256Hash: saved.file.sha256Hash,
          category: "APPROVAL_EVIDENCE",
          uploadedById: user.id,
        },
      });
      evidenceAttachmentId = att.id;
    }

    const finalRemarks = remarks || "Approved";
    const storedOriginal = originalNote || finalRemarks;

    const [approval, updatedClaim] = await prisma.$transaction([
      prisma.approvalAction.create({
        data: {
          claimId: claim.id,
          level,
          action,
          userId: user.id,
          reasonCode,
          originalNote: storedOriginal,
          remarks: finalRemarks,
          helperUsed,
          evidenceAttachmentId,
        },
        include: { user: { select: { id: true, name: true, role: true } } },
      }),
      prisma.tadaClaim.update({
        where: { id: claim.id },
        data: {
          status: nextStatus,
          savedByClientAuth: true,
          savedByHr: true,
        },
      }),
    ]);

    await logAudit({
      userId: user.id,
      action: `${level}_${action}`,
      entityType: "TadaClaim",
      entityId: claim.id,
      previousValue: { status: claim.status },
      newValue: {
        status: nextStatus,
        reasonCode,
        originalNote: storedOriginal,
        remarks: finalRemarks,
        helperUsed,
      },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ approval, claim: updatedClaim });
  } catch (err) {
    console.error("Approval error:", err);
    return NextResponse.json({ error: "Failed to record approval decision." }, { status: 500 });
  }
}

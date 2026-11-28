import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getClientIp, requireApiAuth } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { validateAndSaveUpload } from "@/lib/file-utils";
import { logAudit } from "@/lib/audit";
import { createNotification, notifyRoleUsers } from "@/lib/notifications";

/**
 * Enforces the UPDATED 3-stage TADA approval sequence:
 *   SUBMITTED -> VERIFIER (Level 1) -> VERIFIER_APPROVED
 *   VERIFIER_APPROVED -> HR_TADA_COORDINATOR (Level 2) -> HR_APPROVED
 *   HR_APPROVED -> CLIENT_AUTHORISER (Level 3) -> CLIENT_APPROVED
 *
 * Hard Controls:
 * - Blocks self-approval on backend and logs attempt.
 * - Blocks skipping any approval level.
 * - Blocks App ADMIN, FINANCE, and EMPLOYEE from approving claims.
 * - Preserves reasonCode, originalNote, final remarks, helperUsed, and evidence attachment.
 */
export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, [
    ROLES.VERIFIER,
    ROLES.HR_TADA_COORDINATOR,
    ROLES.CLIENT_AUTHORISER,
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

    // HARD RULE 2: Strict workflow order: Verifier (L1) -> HR TADA (L2) -> Client Authoriser (L3)
    let level: "VERIFIER" | "HR_COORDINATOR" | "CLIENT_AUTHORISER";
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
          { error: `Verifier (Level 1) can only act on SUBMITTED claims (current: ${claim.status}).` },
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
    } else if (user.role === ROLES.HR_TADA_COORDINATOR) {
      if (claim.status !== "VERIFIER_APPROVED") {
        return NextResponse.json(
          {
            error:
              "Level 1 Verifier approval is missing. HR TADA Coordinator (Level 2) cannot skip Verifier review.",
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
    } else {
      // CLIENT_AUTHORISER (Level 3 — acts AFTER HR TADA Coordinator)
      if (claim.status !== "HR_APPROVED") {
        return NextResponse.json(
          {
            error:
              "Level 2 HR TADA Coordinator approval is required before Client Authoriser (Level 3) sign-off.",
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

    // If rejected or returned, automatically post the remark to the in-app claim message thread!
    if (action === "REJECTED" || action === "RETURNED") {
      await prisma.claimMessage.create({
        data: {
          claimId: claim.id,
          senderId: user.id,
          message: `[${level} ${action}${reasonCode ? ` · ${reasonCode}` : ""}] ${finalRemarks}`,
        },
      });
    }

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

    // Real-time Notifications for Employee + Next Stage Owner
    if (claim.employee.userId) {
      await createNotification({
        userId: claim.employee.userId,
        title: `Claim ${claim.claimRef} ${action} (${level})`,
        body: `${user.name} marked your claim ${action}: "${finalRemarks.slice(0, 100)}"`,
        type: action === "APPROVED" ? "APPROVAL" : "CLAIM_STATUS",
        entityId: claim.id,
        link: "/employee/history",
      });
    }
    if (action === "APPROVED" && level === "VERIFIER") {
      if (claim.employee.hrCoordinatorId) {
        await createNotification({
          userId: claim.employee.hrCoordinatorId,
          title: `L1 Verified: ${claim.claimRef} Ready for HR Review`,
          body: `${claim.employee.name}'s claim (₹${claim.totalAmount.toFixed(2)}) passed Verifier L1.`,
          type: "APPROVAL",
          entityId: claim.id,
          link: "/hr",
        });
      } else {
        await notifyRoleUsers(ROLES.HR_TADA_COORDINATOR, {
          title: `L1 Verified: ${claim.claimRef} Ready for HR Review`,
          body: `${claim.employee.name}'s claim (₹${claim.totalAmount.toFixed(2)}) passed Verifier L1.`,
          type: "APPROVAL",
          entityId: claim.id,
          link: "/hr",
        });
      }
    } else if (action === "APPROVED" && level === "HR_COORDINATOR") {
      if (claim.employee.clientAuthoriserId) {
        await createNotification({
          userId: claim.employee.clientAuthoriserId,
          title: `L2 HR Approved: ${claim.claimRef} Ready for Client Auth`,
          body: `${claim.employee.name}'s claim (₹${claim.totalAmount.toFixed(2)}) awaits Level 3 authorisation.`,
          type: "APPROVAL",
          entityId: claim.id,
          link: "/client-authoriser",
        });
      } else {
        await notifyRoleUsers(ROLES.CLIENT_AUTHORISER, {
          title: `L2 HR Approved: ${claim.claimRef} Ready for Client Auth`,
          body: `${claim.employee.name}'s claim (₹${claim.totalAmount.toFixed(2)}) awaits Level 3 authorisation.`,
          type: "APPROVAL",
          entityId: claim.id,
          link: "/client-authoriser",
        });
      }
    }

    return NextResponse.json({ approval, claim: updatedClaim });
  } catch (err) {
    console.error("Approval error:", err);
    return NextResponse.json({ error: "Failed to record approval decision." }, { status: 500 });
  }
}

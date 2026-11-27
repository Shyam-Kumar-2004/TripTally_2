import { prisma } from "./prisma";

interface AuditParams {
  userId?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  previousValue?: unknown;
  newValue?: unknown;
  ipAddress?: string | null;
}

export async function logAudit(params: AuditParams) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        previousValueJson:
          params.previousValue !== undefined ? JSON.stringify(params.previousValue) : null,
        newValueJson:
          params.newValue !== undefined ? JSON.stringify(params.newValue) : null,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}

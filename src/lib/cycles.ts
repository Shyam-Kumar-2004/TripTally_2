import { prisma } from "./prisma";

/**
 * Automatically starts and ends every auto-scheduled claim cycle based on its
 * configured startDate and endDate:
 *  - now < startDate             => SCHEDULED
 *  - startDate <= now <= endDate => OPEN
 *  - now > endDate               => CLOSED
 */
export function computeScheduledCycleStatus(
  startDate: Date,
  endDate: Date,
  now = new Date()
): "SCHEDULED" | "OPEN" | "CLOSED" {
  const startMs = new Date(startDate).setHours(0, 0, 0, 0);
  const endMs = new Date(endDate).setHours(23, 59, 59, 999);
  const nowMs = now.getTime();

  if (nowMs < startMs) return "SCHEDULED";
  if (nowMs > endMs) return "CLOSED";
  return "OPEN";
}

export async function syncCycleStatuses() {
  const cycles = await prisma.claimCycle.findMany({
    where: { autoSchedule: true },
  });

  const now = new Date();
  const updates = [];
  for (const c of cycles) {
    const expected = computeScheduledCycleStatus(c.startDate, c.endDate, now);
    if (c.status !== expected) {
      updates.push(
        prisma.claimCycle.update({
          where: { id: c.id },
          data: { status: expected },
        })
      );
    }
  }
  if (updates.length > 0) {
    await Promise.all(updates);
  }
}

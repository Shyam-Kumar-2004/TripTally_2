import { prisma } from "./prisma";

export async function generateClaimRef(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `TT-${year}-`;
  const lastClaim = await prisma.tadaClaim.findFirst({
    where: { claimRef: { startsWith: prefix } },
    orderBy: { claimRef: "desc" },
    select: { claimRef: true },
  });

  let nextNum = 1;
  if (lastClaim?.claimRef) {
    const numPart = parseInt(lastClaim.claimRef.replace(prefix, ""), 10);
    if (!Number.isNaN(numPart)) nextNum = numPart + 1;
  }
  return `${prefix}${String(nextNum).padStart(5, "0")}`;
}

export async function generateBatchRef(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `BATCH-${year}-`;
  const lastBatch = await prisma.claimBatch.findFirst({
    where: { batchRef: { startsWith: prefix } },
    orderBy: { batchRef: "desc" },
    select: { batchRef: true },
  });

  let nextNum = 1;
  if (lastBatch?.batchRef) {
    const numPart = parseInt(lastBatch.batchRef.replace(prefix, ""), 10);
    if (!Number.isNaN(numPart)) nextNum = numPart + 1;
  }
  return `${prefix}${String(nextNum).padStart(4, "0")}`;
}

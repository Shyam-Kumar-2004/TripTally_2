import fs from "fs";
import path from "path";
import os from "os";
import { NextRequest, NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth";
import { computeSha256, detectMimeByMagicBytes } from "@/lib/file-utils";
import { runLocalOcr } from "@/lib/ocr";
import { ALLOWED_MIME_TYPES, MAX_UPLOAD_BYTES } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { v4 as uuidv4 } from "uuid";

/**
 * Live local OCR preview for the employee claim submission form.
 * Runs pdf-parse or Tesseract.js locally, checks duplicate SHA-256 hash,
 * and returns extracted values for "Read from bill – please verify".
 */
export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.error || !auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "File exceeds maximum allowed size of 10 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const mime = detectMimeByMagicBytes(buffer);
    if (!mime || !(ALLOWED_MIME_TYPES as readonly string[]).includes(mime)) {
      return NextResponse.json(
        { error: "Unsupported file format. Only valid PDF, JPG, and PNG files are allowed." },
        { status: 400 }
      );
    }

    const sha256Hash = computeSha256(buffer);
    const existingDuplicate = await prisma.attachment.findFirst({
      where: { sha256Hash },
      include: { claim: { select: { claimRef: true } } },
    });

    const ext = mime === "application/pdf" ? ".pdf" : mime === "image/png" ? ".png" : ".jpg";
    const tmpPath = path.join(os.tmpdir(), `tt-ocr-${uuidv4()}${ext}`);
    fs.writeFileSync(tmpPath, buffer);

    try {
      const modeRaw = String(formData.get("mode") ?? "auto").toLowerCase();
      const ocrMode =
        modeRaw === "handwritten" || modeRaw === "printed" ? modeRaw : "auto";
      const ocr = await runLocalOcr(tmpPath, mime, ocrMode);
      return NextResponse.json({
        ocr,
        mimeType: mime,
        sha256Hash,
        duplicateWarning: existingDuplicate
          ? `This exact file was already uploaded on claim ${existingDuplicate.claim.claimRef}.`
          : null,
      });
    } finally {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    }
  } catch (err) {
    console.error("OCR preview error:", err);
    return NextResponse.json(
      { error: "OCR preview could not complete — you may enter details manually." },
      { status: 200 }
    );
  }
}

import crypto from "crypto";
import fs from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { ALLOWED_MIME_TYPES, MAX_UPLOAD_BYTES } from "./constants";

export function getUploadDir(): string {
  const dir = path.resolve(process.cwd(), process.env.UPLOAD_DIR || "uploads");
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

/**
 * Validates actual file content using magic bytes — never trusts file extension alone.
 */
export function detectMimeByMagicBytes(buffer: Buffer): string | null {
  if (buffer.length < 4) return null;

  // PDF: %PDF (25 50 44 46)
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46
  ) {
    return "application/pdf";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  return null;
}

export function computeSha256(buffer: Buffer): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

export interface SavedFileResult {
  storedFilename: string;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  sha256Hash: string;
  fullPath: string;
}

export function validateAndSaveUpload(
  buffer: Buffer,
  originalFilename: string
): { ok: true; file: SavedFileResult } | { ok: false; error: string } {
  if (buffer.length === 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: "File exceeds maximum allowed size of 10 MB." };
  }

  const detectedMime = detectMimeByMagicBytes(buffer);
  if (
    !detectedMime ||
    !(ALLOWED_MIME_TYPES as readonly string[]).includes(detectedMime)
  ) {
    return {
      ok: false,
      error: "Unsupported file format. Only valid PDF, JPG, and PNG files are allowed.",
    };
  }

  const ext =
    detectedMime === "application/pdf"
      ? ".pdf"
      : detectedMime === "image/png"
      ? ".png"
      : ".jpg";

  const storedFilename = `${uuidv4()}${ext}`;
  const uploadDir = getUploadDir();
  const fullPath = path.join(uploadDir, storedFilename);
  fs.writeFileSync(fullPath, buffer);

  const sha256Hash = computeSha256(buffer);
  const safeOriginal = path.basename(originalFilename).replace(/[^\w.\-() ]/g, "_");

  return {
    ok: true,
    file: {
      storedFilename,
      originalFilename: safeOriginal || `bill${ext}`,
      mimeType: detectedMime,
      fileSize: buffer.length,
      sha256Hash,
      fullPath,
    },
  };
}

export function readStoredFile(storedFilename: string): Buffer | null {
  const safeName = path.basename(storedFilename);
  const fullPath = path.join(getUploadDir(), safeName);
  if (!fs.existsSync(fullPath)) return null;
  return fs.readFileSync(fullPath);
}

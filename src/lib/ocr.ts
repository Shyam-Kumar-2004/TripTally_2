import fs from "fs";
import path from "path";

export type FieldReviewStatus = "VERIFIED" | "NEEDS_REVIEW" | "NOT_FOUND" | "INVALID";

export interface OcrExtractedFields {
  rawText: string;
  extractedBillDate: string | null;
  extractedBillNumber: string | null;
  extractedVendor: string | null;
  extractedFuelType: string | null;
  extractedQuantity: number | null;
  extractedRate: number | null;
  extractedTotal: number | null;
  extractedVehicleNumber: string | null;
  modelUsed?: string;
  amountStatus?: FieldReviewStatus;
  amountOriginalText?: string | null;
  dateStatus?: FieldReviewStatus;
  dateOriginalText?: string | null;
  reviewRequired?: boolean;
  warnings?: string[];
  confidence: {
    overall: number;
    date: number;
    total: number;
    vendor: number;
    fuel: number;
  };
  status: "COMPLETED" | "FAILED";
}

const GEMINI_VISION_MODELS = ["gemini-3.5-flash", "gemini-3.8-flash", "gemini-flash-latest"];
const HF_VISION_MODEL = "Qwen/Qwen3-VL-8B-Instruct";
const HF_PADDLE_OCR_MODEL = "PaddlePaddle/PP-OCRv5_server_rec";
const HF_TROCR_HANDWRITTEN_MODEL = "microsoft/trocr-base-handwritten";
const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "openai/gpt-oss-120b";

const PRIMARY_TOTAL_LABEL =
  /\b(grand\s*total|net\s*payable|amount\s*payable|total\s*payable|final\s*amount|total\s*amount|invoice\s*total|bill\s*total|paid\s*amount|net\s*amount|amount\s*\(\s*rs\.?\s*\)|sale)\b/i;
const GENERIC_TOTAL_LABEL = /\b(total|payable|balance\s*due)\b/i;
const EXCLUDE_AMOUNT_LABEL =
  /\b(sub\s*-?\s*total|subtotal|cgst|sgst|igst|utgst|gst|vat|cst|tin|tax|cess|discount|savings|round\s*off|qty|quantity|volume|vol|rate|unit\s*price|atot|vtot|fcc\s*id|trns\.?\s*id|atnd\.?\s*id|gstin|pan|phone|ph\.?|mob|mobile|tel|invoice\s*no|bill\s*no|receipt\s*no|txn|ref\s*no)\b/i;

const EXPLICIT_BILL_DATE_LABEL =
  /\b(bill\s*date|invoice\s*date|transaction\s*date|txn\s*date|receipt\s*date|date\s*of\s*purchase|date\s*of\s*travel)\b/i;
const PRIMARY_DATE_LABEL =
  /\b(bill\s*date|invoice\s*date|transaction\s*date|txn\s*date|receipt\s*date|date\s*of\s*purchase|date\s*of\s*travel|date)\b/i;
const EXCLUDE_DATE_LABEL =
  /\b(due\s*date|payment\s*due|delivery\s*date|ship\s*date|printed\s*on|print\s*date|valid\s*upto|expiry|exp\s*date|dob|birth)\b/i;

const TAILORED_EXTRACTION_PROMPT = `You are a specialised Indian Travel & Fuel Bill Amount and Date extraction engine.
Extract ONLY:
1. "amount": The final payable bill amount in INR as a number (strip commas and leading zeros like 03000.00 -> 3000).
2. "date": The transaction/bill date in strict ISO format "YYYY-MM-DD".

STRICT RULES FOR AMOUNT:
- Look for labels: "Total Amount", "Grand Total", "Net Payable", "Amount Payable", "Sale", "Amount(Rs)", "Total", or the "Rs." / "Ps." columns on cash memos (e.g. "4300 00" -> 4300, "4256/-" -> 4256, "9500" -> 9500).
- NEVER select: Fuel Rate (e.g. 110.98, 98.43, 097.18), Quantity/Volume (e.g. 40.55 lt, 45.72 Ltr, 30.87), "Atot" or "Vtot" cumulative meter readings, Bill/Receipt No, Trns ID, Atnd ID, FCC ID, TIN, VAT, CST, GSTIN, Phone/Mobile numbers, or Vehicle numbers.
- If Qty * Rate is visible (e.g. 40.55 * 110.98 ≈ 4500), use it as a sanity check to confirm the payable total.

STRICT RULES FOR DATE:
- Indian receipts normally use DD/MM/YY or DD/MM/YYYY (e.g. 21/05/23 -> 2023-05-21, 3/8/23 -> 2023-08-03, 6/7/2021 -> 2021-07-06, 28/7/25 -> 2025-07-28).
- If the second number > 12 (e.g. 10/13/2022), treat it as MM/DD/YYYY -> 2022-10-13.
- Support "13 Nov 2021" -> "2021-11-13".
- NEVER pick Due Date, Delivery Date, or Print Date.

Return ONLY valid JSON:
{"amount": number|null, "amount_original_text": string|null, "amount_confidence": number, "date": "YYYY-MM-DD"|null, "date_original_text": string|null, "date_confidence": number}`;

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  sept: 9,
  oct: 10,
  nov: 11,
  dec: 12,
};

function toValidIsoDate(year: number, month: number, day: number): string | null {
  if (year < 2000 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function buildResultFromStructured(
  amount: number | null,
  amountOriginalText: string | null,
  amountConfPct: number,
  billDate: string | null,
  dateOriginalText: string | null,
  dateConfPct: number,
  rawText: string,
  modelUsed: string
): OcrExtractedFields {
  const cleanAmount =
    typeof amount === "number" && Number.isFinite(amount) && amount > 0
      ? Number(amount.toFixed(2))
      : null;
  const cleanDate = billDate && /^\d{4}-\d{2}-\d{2}$/.test(billDate) ? billDate : null;

  const aConf = cleanAmount !== null ? Math.min(99, Math.max(0, Math.round(amountConfPct))) : 0;
  const dConf = cleanDate !== null ? Math.min(99, Math.max(0, Math.round(dateConfPct))) : 0;

  const amountStatus: FieldReviewStatus =
    cleanAmount === null ? "NOT_FOUND" : aConf >= 90 ? "VERIFIED" : "NEEDS_REVIEW";
  const dateStatus: FieldReviewStatus =
    cleanDate === null ? "NOT_FOUND" : dConf >= 90 ? "VERIFIED" : "NEEDS_REVIEW";

  const warnings: string[] = [];
  if (amountStatus !== "VERIFIED") {
    warnings.push("Bill amount could not be confirmed automatically. Please verify or enter manually.");
  }
  if (dateStatus !== "VERIFIED") {
    warnings.push("Bill date could not be confirmed automatically. Please verify or enter manually.");
  }

  return {
    rawText: rawText.slice(0, 4000),
    extractedBillDate: cleanDate,
    extractedBillNumber: null,
    extractedVendor: null,
    extractedFuelType: null,
    extractedQuantity: null,
    extractedRate: null,
    extractedTotal: cleanAmount,
    extractedVehicleNumber: null,
    modelUsed,
    amountStatus,
    amountOriginalText,
    dateStatus,
    dateOriginalText,
    reviewRequired: amountStatus !== "VERIFIED" || dateStatus !== "VERIFIED",
    warnings,
    confidence: {
      overall: Math.round((aConf + dConf) / 2),
      date: dConf,
      total: aConf,
      vendor: 0,
      fuel: 0,
    },
    status: cleanAmount !== null || cleanDate !== null ? "COMPLETED" : "FAILED",
  };
}

/**
 * Calls Google Gemini Vision directly on the bill image/PDF when GEMINI_API_KEY is configured.
 * Automatically falls back across Gemini Flash models if one experiences temporary high demand.
 */
async function callGeminiVision(
  fileBuffer: Buffer,
  mimeType: string
): Promise<OcrExtractedFields | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const b64 = fileBuffer.toString("base64");

  for (const model of GEMINI_VISION_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: TAILORED_EXTRACTION_PROMPT },
                  { inline_data: { mime_type: mimeType, data: b64 } },
                ],
              },
            ],
            generationConfig: {
              temperature: 0,
              responseMimeType: "application/json",
            },
          }),
          signal: AbortSignal.timeout(18000),
        }
      );

      if (!res.ok) continue;
      const data = await res.json();
      const content = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof content !== "string") continue;

      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) continue;
      const parsed = JSON.parse(jsonMatch[0]);

      const aConf =
        typeof parsed.amount_confidence === "number"
          ? parsed.amount_confidence <= 1
            ? parsed.amount_confidence * 100
            : parsed.amount_confidence
          : 95;
      const dConf =
        typeof parsed.date_confidence === "number"
          ? parsed.date_confidence <= 1
            ? parsed.date_confidence * 100
            : parsed.date_confidence
          : 95;

      return buildResultFromStructured(
        typeof parsed.amount === "number" ? parsed.amount : null,
        parsed.amount_original_text ?? null,
        aConf,
        parsed.date ?? null,
        parsed.date_original_text ?? null,
        dConf,
        content,
        `Gemini Vision (${model})`
      );
    } catch {
      continue;
    }
  }

  return null;
}

/**
 * Calls Hugging Face Vision-Language Model directly on the bill image
 * when HUGGINGFACE_API_KEY has Inference Providers permission & credits.
 */
async function callHuggingFaceVision(
  imageBuffer: Buffer,
  mimeType: string
): Promise<OcrExtractedFields | null> {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) return null;

  try {
    const b64 = imageBuffer.toString("base64");
    const res = await fetch("https://router.huggingface.co/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: HF_VISION_MODEL,
        temperature: 0,
        max_tokens: 260,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: TAILORED_EXTRACTION_PROMPT },
              { type: "image_url", image_url: { url: `data:${mimeType};base64,${b64}` } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string") return null;

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]);

    return buildResultFromStructured(
      typeof parsed.amount === "number" ? parsed.amount : null,
      parsed.amount_original_text ?? null,
      (parsed.amount_confidence ?? 0.92) * 100,
      parsed.date ?? null,
      parsed.date_original_text ?? null,
      (parsed.date_confidence ?? 0.92) * 100,
      content,
      "Qwen2.5-VL-7B (HF Vision)"
    );
  } catch {
    return null;
  }
}

/**
 * Uses Groq GPT-OSS 120B with our tailored Indian receipt prompt to refine noisy OCR text
 * into verified Bill Amount and Bill Date.
 */
async function refineOcrWithGroq(
  rawText: string,
  ocrConfidence: number,
  ocrSource: string
): Promise<OcrExtractedFields | null> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || rawText.trim().length < 8) return null;

  try {
    const res = await fetch(GROQ_CHAT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: TAILORED_EXTRACTION_PROMPT },
          {
            role: "user",
            content: `OCR TEXT (source: ${ocrSource}, confidence: ${ocrConfidence}%):\n${rawText}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== "string") return null;

    const parsed = JSON.parse(content);
    const aConf =
      typeof parsed.amount_confidence === "number"
        ? parsed.amount_confidence <= 1
          ? parsed.amount_confidence * 100
          : parsed.amount_confidence
        : ocrConfidence;
    const dConf =
      typeof parsed.date_confidence === "number"
        ? parsed.date_confidence <= 1
          ? parsed.date_confidence * 100
          : parsed.date_confidence
        : ocrConfidence;

    return buildResultFromStructured(
      typeof parsed.amount === "number" ? parsed.amount : null,
      parsed.amount_original_text ?? null,
      aConf,
      parsed.date ?? null,
      parsed.date_original_text ?? null,
      dConf,
      rawText,
      `${ocrSource} + GPT-OSS 120B`
    );
  } catch {
    return null;
  }
}

/**
 * Calls the dedicated Python FastAPI triptally-ocr service if running.
 */
async function callFastApiOcrService(
  filePath: string,
  mimeType: string
): Promise<OcrExtractedFields | null> {
  const endpoint = process.env.OCR_SERVICE_URL || "http://127.0.0.1:8000/api/ocr/extract";
  try {
    const buffer = fs.readFileSync(filePath);
    const fd = new FormData();
    const blob = new Blob([buffer], { type: mimeType });
    fd.append("file", blob, path.basename(filePath));

    const res = await fetch(endpoint, {
      method: "POST",
      body: fd,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data?.success || !data?.extraction) return null;

    const amt = data.extraction.amount || {};
    const dt = data.extraction.date || {};
    return buildResultFromStructured(
      typeof amt.value === "number" ? amt.value : null,
      amt.original_text ?? null,
      (amt.confidence ?? 0) * 100,
      dt.value ?? null,
      dt.original_text ?? null,
      (dt.confidence ?? 0) * 100,
      [amt.original_text, dt.original_text].filter(Boolean).join("\n"),
      data.processing?.processing_mode === "hybrid"
        ? "PaddleOCR PP-OCRv5 + TrOCR Base Handwritten"
        : data.processing?.printed_model || "PaddleOCR PP-OCRv5"
    );
  } catch {
    return null;
  }
}

async function callHuggingFaceOcr(
  imageBuffer: Buffer,
  mimeType: string,
  modelId: string
): Promise<string | null> {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(`https://router.huggingface.co/hf-inference/models/${modelId}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": mimeType || "image/jpeg",
      },
      body: new Uint8Array(imageBuffer),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data)) {
      const texts = data.map((item) => item?.generated_text || item?.text || "").filter(Boolean);
      return texts.length > 0 ? texts.join("\n").trim() : null;
    }
    if (typeof data?.generated_text === "string") return data.generated_text.trim();
    if (typeof data?.text === "string") return data.text.trim();
    return null;
  } catch {
    return null;
  }
}

/**
 * Deterministic Amount & Date extraction engine:
 * - Supports "Sale :", "Amount(Rs) :", "Total Amount", "Grand Total", "Net Payable", "4256/-"
 * - Rejects Atot, Vtot, Rate, Volume/Qty, Subtotal, GST/VAT/CST/TIN, Phone, Invoice/Bill No, Vehicle No
 * - Supports DD/MM/YYYY, DD/MM/YY, MM/DD/YYYY (when middle > 12), YYYY-MM-DD, DD MMM YYYY
 */
export function parseBillText(
  rawText: string,
  baseConfidence = 85,
  modelUsed?: string
): OcrExtractedFields {
  const clean = rawText.replace(/\r/g, "\n").trim();
  const lines = clean
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  // --- A. DATE EXTRACTION ---
  let extractedBillDate: string | null = null;
  let dateOriginalText: string | null = null;
  let bestDateScore = 0;

  for (const line of lines) {
    if (EXCLUDE_DATE_LABEL.test(line) && !EXPLICIT_BILL_DATE_LABEL.test(line)) continue;

    const candidates: { iso: string; raw: string }[] = [];
    for (const m of line.matchAll(/\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/g)) {
      const iso = toValidIsoDate(Number(m[1]), Number(m[2]), Number(m[3]));
      if (iso) candidates.push({ iso, raw: m[0] });
    }
    for (const m of line.matchAll(/\b(\d{1,2})[-/.](\d{1,2})[-/.](20\d{2})\b/g)) {
      const p1 = Number(m[1]);
      const p2 = Number(m[2]);
      const y = Number(m[3]);
      // Support DD/MM/YYYY and fallback MM/DD/YYYY if p2 > 12
      const iso =
        p2 > 12 ? toValidIsoDate(y, p1, p2) : toValidIsoDate(y, p2, p1);
      if (iso) candidates.push({ iso, raw: m[0] });
    }
    for (const m of line.matchAll(/\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](\d{2})\b/g)) {
      const iso = toValidIsoDate(2000 + Number(m[3]), Number(m[2]), Number(m[1]));
      if (iso) candidates.push({ iso, raw: m[0] });
    }
    for (const m of line.matchAll(
      /\b(0?[1-9]|[12]\d|3[01])\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*[\s,]+(20\d{2})\b/gi
    )) {
      const mon =
        MONTH_MAP[m[2].toLowerCase().slice(0, 4)] || MONTH_MAP[m[2].toLowerCase().slice(0, 3)];
      const iso = mon ? toValidIsoDate(Number(m[3]), mon, Number(m[1])) : null;
      if (iso) candidates.push({ iso, raw: m[0] });
    }
    for (const m of line.matchAll(
      /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+(0?[1-9]|[12]\d|3[01])[\s,]+(20\d{2})\b/gi
    )) {
      const mon =
        MONTH_MAP[m[1].toLowerCase().slice(0, 4)] || MONTH_MAP[m[1].toLowerCase().slice(0, 3)];
      const iso = mon ? toValidIsoDate(Number(m[3]), mon, Number(m[2])) : null;
      if (iso) candidates.push({ iso, raw: m[0] });
    }

    for (const c of candidates) {
      const labelBoost = PRIMARY_DATE_LABEL.test(line) ? 44 : 24;
      const score = Math.min(98, Math.round(baseConfidence * 0.55 + labelBoost));
      if (score > bestDateScore) {
        bestDateScore = score;
        extractedBillDate = c.iso;
        dateOriginalText = c.raw;
      }
    }
  }

  // --- B. AMOUNT EXTRACTION ---
  let extractedTotal: number | null = null;
  let amountOriginalText: string | null = null;
  let bestAmountScore = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/\b\d{10,15}\b/.test(line) && !PRIMARY_TOTAL_LABEL.test(line)) continue;
    if (EXCLUDE_AMOUNT_LABEL.test(line) && !PRIMARY_TOTAL_LABEL.test(line)) continue;

    const sanitized = line.replace(/\d+(?:\.\d+)?\s*[x×*]\s*\d+(?:\.\d+)?/gi, " ");
    const hasCurrency = /(₹|rs\.?|inr|\/-)/i.test(line);
    const primMatch = PRIMARY_TOTAL_LABEL.exec(sanitized);
    const genMatch = GENERIC_TOTAL_LABEL.exec(sanitized);
    const labelMatch = primMatch || genMatch;

    for (const m of sanitized.matchAll(
      /(?:(?:rs\.?|inr|₹)\s*)?(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)(?:\s*\/-)?/gi
    )) {
      const rawNum = m[1].replace(/,/g, "");
      const val = Number.parseFloat(rawNum);
      if (!Number.isFinite(val) || val <= 0 || val > 10_000_000) continue;
      if (
        val >= 1990 &&
        val <= 2099 &&
        !m[1].includes(".") &&
        !hasCurrency &&
        !primMatch
      ) {
        continue;
      }

      let score = baseConfidence * 0.45;
      if (primMatch) score += 42;
      else if (genMatch) score += 24;
      if (hasCurrency) score += 8;
      if (labelMatch && typeof m.index === "number" && m.index >= labelMatch.index) {
        score += 4;
      }
      if (i >= lines.length * 0.45) score += 3;

      const roundedScore = Math.min(98, Math.round(score));
      if (roundedScore > bestAmountScore) {
        bestAmountScore = roundedScore;
        extractedTotal = Number(val.toFixed(2));
        amountOriginalText = line;
      }
    }
  }

  const res = buildResultFromStructured(
    extractedTotal,
    amountOriginalText,
    bestAmountScore,
    extractedBillDate,
    dateOriginalText,
    bestDateScore,
    clean,
    modelUsed || "deterministic"
  );

  // Retain optional secondary parse fields for existing tests/API compatibility
  const billNoMatch = clean.match(
    /(?:bill|receipt|inv(?:oice)?|txn|ref)[\s#:.-]*(?:no\.?|num(?:ber)?)?[\s#:.-]*([A-Z0-9][A-Z0-9\-/]{2,18})/i
  );
  const vendorKeyword = clean.match(
    /(Indian\s*Oil[^\n|]*|HPCL[^\n|]*|Bharat\s*Petroleum[^\n|]*|BPCL[^\n|]*|Shell[^\n|]*|Reliance[^\n|]*|Nayara[^\n|]*|Ola[^\n|]*|Uber[^\n|]*|Metro[^\n|]*|IRCTC[^\n]*)/i
  );
  const fuelMatch = clean.match(/\b(petrol|diesel|cng|xp95|power\s*petrol|speed)\b/i);
  const qtyMatch =
    clean.match(/(?:qty|quantity|vol(?:ume)?|litres?|ltrs?)[\s:.-]*(\d+(?:\.\d{1,3})?)\s*(?:l|ltr|litres?)?/i) ||
    clean.match(/(\d+(?:\.\d{1,3})?)\s*(?:litres?|ltrs?|L)\b/i);
  const rateMatch = clean.match(
    /(?:rate|price\s*\/\s*l|unit\s*price|per\s*litre)[\s:.-]*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d{1,2})?)/i
  );
  const vehMatch = clean.match(/\b([A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{1,3}[-\s]?\d{4})\b/);

  res.extractedBillNumber = billNoMatch ? billNoMatch[1].trim() : null;
  res.extractedVendor = vendorKeyword ? vendorKeyword[1].trim().slice(0, 60) : null;
  res.extractedFuelType = fuelMatch
    ? fuelMatch[1].charAt(0).toUpperCase() + fuelMatch[1].slice(1).toLowerCase()
    : null;
  res.extractedQuantity = qtyMatch ? parseFloat(qtyMatch[1]) : null;
  res.extractedRate = rateMatch ? parseFloat(rateMatch[1]) : null;
  res.extractedVehicleNumber = vehMatch ? vehMatch[1].toUpperCase().replace(/\s+/g, "-") : null;
  res.confidence.vendor = vendorKeyword ? Math.min(92, baseConfidence) : 0;
  res.confidence.fuel = qtyMatch && rateMatch ? Math.min(94, baseConfidence + 2) : 0;

  return res;
}

/**
 * Multi-stage Specialised Amount & Date OCR Pipeline:
 * 1. Dedicated FastAPI triptally-ocr microservice (PaddleOCR PP-OCRv5 + TrOCR) if running.
 * 2. Hugging Face Vision (Qwen2.5-VL-7B-Instruct) if HF Inference Providers permission is enabled.
 * 3. PaddleOCR PP-OCRv5 / Tesseract.js + Groq GPT-OSS 120B tailored reasoning + TrOCR Base Handwritten cascade.
 */
export async function runLocalOcr(
  filePath: string,
  mimeType: string,
  mode: "auto" | "printed" | "handwritten" = "auto"
): Promise<OcrExtractedFields> {
  try {
    const fastApiResult = await callFastApiOcrService(filePath, mimeType);
    if (fastApiResult) return fastApiResult;

    if (mimeType === "application/pdf") {
      const buffer = fs.readFileSync(filePath);
      const geminiPdf = await callGeminiVision(buffer, mimeType);
      if (geminiPdf && (geminiPdf.extractedTotal !== null || geminiPdf.extractedBillDate !== null)) {
        return geminiPdf;
      }
      try {
        const pdfParseModule = await import("pdf-parse/lib/pdf-parse.js");
        const pdfParse = pdfParseModule.default || pdfParseModule;
        const data = await pdfParse(buffer);
        if (data?.text && data.text.trim().length > 5) {
          const groqRefined = await refineOcrWithGroq(data.text, 92, "pdf-parse");
          return groqRefined || parseBillText(data.text, 92, "pdf-parse");
        }
      } catch {
        const raw = buffer.toString("latin1");
        const textChunks = [...raw.matchAll(/\(([^()]{3,200})\)/g)].map((m) => m[1]);
        if (textChunks.length > 0) {
          return parseBillText(textChunks.join("\n"), 84, "pdf-parse");
        }
      }
      return parseBillText("", 0, "pdf-parse");
    }

    if (mimeType === "image/jpeg" || mimeType === "image/png" || mimeType === "image/webp") {
      const buffer = fs.readFileSync(filePath);

      // 1. Primary Multimodal Vision (Gemini Flash) — handles printed, thermal, and handwritten receipts
      const geminiResult = await callGeminiVision(buffer, mimeType);
      if (geminiResult && (geminiResult.extractedTotal !== null || geminiResult.extractedBillDate !== null)) {
        return geminiResult;
      }

      // 2. Secondary Multimodal Vision (Hugging Face)
      const visionResult = await callHuggingFaceVision(buffer, mimeType);
      if (visionResult && (visionResult.extractedTotal !== null || visionResult.extractedBillDate !== null)) {
        return visionResult;
      }

      if (mode === "handwritten") {
        const trocrText = await callHuggingFaceOcr(buffer, mimeType, HF_TROCR_HANDWRITTEN_MODEL);
        if (trocrText && trocrText.length > 2) {
          const groqRefined = await refineOcrWithGroq(trocrText, 86, "TrOCR Base Handwritten");
          return groqRefined || parseBillText(trocrText, 86, "TrOCR Base Handwritten");
        }
      }

      const paddleText = await callHuggingFaceOcr(buffer, mimeType, HF_PADDLE_OCR_MODEL);
      if (paddleText && paddleText.length >= 12) {
        const groqRefined = await refineOcrWithGroq(paddleText, 92, "PaddleOCR PP-OCRv5");
        return groqRefined || parseBillText(paddleText, 92, "PaddleOCR PP-OCRv5");
      }

      // Local Tesseract.js + Groq GPT-OSS 120B tailored refinement
      const Tesseract = await import("tesseract.js");
      const result = await Tesseract.recognize(filePath, "eng", { logger: () => {} });
      const tessText = result?.data?.text || "";
      const tessConf = Math.max(40, Math.min(95, Math.round(result?.data?.confidence || 70)));

      if (tessText.trim().length >= 12) {
        const groqRefined = await refineOcrWithGroq(tessText, tessConf, "Tesseract.js");
        if (groqRefined && (groqRefined.extractedTotal !== null || groqRefined.extractedBillDate !== null)) {
          return groqRefined;
        }
      }

      const tessParsed = parseBillText(tessText, tessConf, "Tesseract.js");
      if (mode === "auto" && (tessParsed.confidence.overall < 58 || tessText.trim().length < 15)) {
        const trocrText = await callHuggingFaceOcr(buffer, mimeType, HF_TROCR_HANDWRITTEN_MODEL);
        if (trocrText && trocrText.trim().length > tessText.trim().length) {
          return parseBillText(trocrText, 84, "TrOCR Base Handwritten");
        }
      }

      return tessParsed;
    }

    return parseBillText("", 0);
  } catch (err) {
    console.warn("OCR warning (non-blocking):", err);
    return buildResultFromStructured(null, null, 0, null, null, 0, "", "none");
  }
}

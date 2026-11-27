import fs from "fs";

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
  confidence: {
    overall: number;
    date: number;
    total: number;
    vendor: number;
    fuel: number;
  };
  status: "COMPLETED" | "FAILED";
}

/**
 * Parses raw text extracted from a bill (PDF or image OCR) using structured regex patterns.
 */
export function parseBillText(rawText: string, baseConfidence = 85): OcrExtractedFields {
  const clean = rawText.replace(/\r/g, "\n").trim();

  // 1. Bill Date (YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, DD Mon YYYY)
  let extractedBillDate: string | null = null;
  const isoMatch = clean.match(/\b(20\d{2})[-/](0?[1-9]|1[0-2])[-/](0?[1-9]|[12]\d|3[01])\b/);
  const dmyMatch = clean.match(/\b(0?[1-9]|[12]\d|3[01])[-/.](0?[1-9]|1[0-2])[-/.](20\d{2})\b/);
  if (isoMatch) {
    extractedBillDate = `${isoMatch[1]}-${isoMatch[2].padStart(2, "0")}-${isoMatch[3].padStart(2, "0")}`;
  } else if (dmyMatch) {
    extractedBillDate = `${dmyMatch[3]}-${dmyMatch[2].padStart(2, "0")}-${dmyMatch[1].padStart(2, "0")}`;
  }

  // 2. Bill / Receipt / Invoice Number
  const billNoMatch = clean.match(
    /(?:bill|receipt|inv(?:oice)?|txn|ref)[\s#:.-]*(?:no\.?|num(?:ber)?)?[\s#:.-]*([A-Z0-9][A-Z0-9\-/]{2,18})/i
  );
  const extractedBillNumber = billNoMatch ? billNoMatch[1].trim() : null;

  // 3. Vendor (known fuel/transit keywords or first meaningful line)
  let extractedVendor: string | null = null;
  const vendorKeyword = clean.match(
    /(Indian\s*Oil[^\n|]*|HPCL[^\n|]*|Bharat\s*Petroleum[^\n|]*|BPCL[^\n|]*|Shell[^\n|]*|Reliance[^\n|]*|Nayara[^\n|]*|Ola[^\n|]*|Uber[^\n|]*|Metro[^\n|]*|IRCTC[^\n|]*)/i
  );
  if (vendorKeyword) {
    extractedVendor = vendorKeyword[1].trim().slice(0, 60);
  } else {
    const firstLine = clean
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l.length > 3 && !/^\d/.test(l));
    extractedVendor = firstLine ? firstLine.slice(0, 60) : null;
  }

  // 4. Fuel Type
  const fuelMatch = clean.match(/\b(petrol|diesel|cng|xp95|power\s*petrol|speed)\b/i);
  const extractedFuelType = fuelMatch
    ? fuelMatch[1].charAt(0).toUpperCase() + fuelMatch[1].slice(1).toLowerCase()
    : null;

  // 5. Fuel Quantity (Litres)
  const qtyMatch = clean.match(
    /(?:qty|quantity|vol(?:ume)?|litres?|ltrs?)[\s:.-]*(\d+(?:\.\d{1,3})?)\s*(?:l|ltr|litres?)?/i
  ) || clean.match(/(\d+(?:\.\d{1,3})?)\s*(?:litres?|ltrs?|L)\b/i);
  const extractedQuantity = qtyMatch ? parseFloat(qtyMatch[1]) : null;

  // 6. Unit Rate (₹/L)
  const rateMatch = clean.match(
    /(?:rate|price\s*\/\s*l|unit\s*price|per\s*litre)[\s:.-]*(?:rs\.?|inr|₹)?\s*(\d+(?:\.\d{1,2})?)/i
  );
  const extractedRate = rateMatch ? parseFloat(rateMatch[1]) : null;

  // 7. Total Amount
  const totalMatch = clean.match(
    /(?:grand\s*total|net\s*amount|total\s*amount|total|payable|fare|amount)[\s:.-]*(?:rs\.?|inr|₹)?\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/i
  );
  let extractedTotal: number | null = null;
  if (totalMatch) {
    extractedTotal = parseFloat(totalMatch[1].replace(/,/g, ""));
  } else {
    // Fallback: pick largest currency figure if present
    const rupeeNums = [...clean.matchAll(/(?:rs\.?|inr|₹)\s*(\d+(?:\.\d{1,2})?)/gi)].map((m) =>
      parseFloat(m[1])
    );
    if (rupeeNums.length > 0) extractedTotal = Math.max(...rupeeNums);
  }

  // 8. Indian Vehicle Registration Number (e.g., KA-01-AB-1234 or TN09CD5678)
  const vehMatch = clean.match(/\b([A-Z]{2}[-\s]?\d{1,2}[-\s]?[A-Z]{1,3}[-\s]?\d{4})\b/);
  const extractedVehicleNumber = vehMatch
    ? vehMatch[1].toUpperCase().replace(/\s+/g, "-")
    : null;

  const foundCount = [
    extractedBillDate,
    extractedBillNumber,
    extractedVendor,
    extractedTotal,
  ].filter((v) => v !== null).length;

  const overall = clean.length === 0
    ? 0
    : Math.min(98, Math.round(baseConfidence * (0.45 + foundCount * 0.14)));

  return {
    rawText: clean.slice(0, 4000),
    extractedBillDate,
    extractedBillNumber,
    extractedVendor,
    extractedFuelType,
    extractedQuantity,
    extractedRate,
    extractedTotal,
    extractedVehicleNumber,
    confidence: {
      overall,
      date: extractedBillDate ? Math.min(96, baseConfidence + 5) : 25,
      total: extractedTotal !== null ? Math.min(97, baseConfidence + 6) : 25,
      vendor: extractedVendor ? Math.min(92, baseConfidence) : 30,
      fuel: extractedQuantity && extractedRate ? Math.min(94, baseConfidence + 2) : 40,
    },
    status: clean.length > 0 ? "COMPLETED" : "FAILED",
  };
}

/**
 * 100% local bill reading:
 * - Text PDFs → pdf-parse
 * - Images (JPG/PNG) → Tesseract.js
 * Never throws or blocks submission on OCR failure.
 */
export async function runLocalOcr(
  filePath: string,
  mimeType: string
): Promise<OcrExtractedFields> {
  try {
    if (mimeType === "application/pdf") {
      const buffer = fs.readFileSync(filePath);
      try {
        // Dynamic import avoids pdf-parse test-file side effect in Next bundling
        const pdfParseModule = await import("pdf-parse/lib/pdf-parse.js");
        const pdfParse = pdfParseModule.default || pdfParseModule;
        const data = await pdfParse(buffer);
        if (data?.text && data.text.trim().length > 5) {
          return parseBillText(data.text, 92);
        }
      } catch {
        // Fallback: extract printable ASCII strings from lightweight/uncompressed PDFs
        const raw = buffer.toString("latin1");
        const textChunks = [...raw.matchAll(/\(([^()]{3,200})\)/g)].map((m) => m[1]);
        if (textChunks.length > 0) {
          return parseBillText(textChunks.join("\n"), 84);
        }
      }
      return parseBillText("", 0);
    }

    if (mimeType === "image/jpeg" || mimeType === "image/png") {
      const Tesseract = await import("tesseract.js");
      const result = await Tesseract.recognize(filePath, "eng", {
        logger: () => {},
      });
      const text = result?.data?.text || "";
      const conf = Math.round(result?.data?.confidence || 70);
      return parseBillText(text, Math.max(40, Math.min(95, conf)));
    }

    return parseBillText("", 0);
  } catch (err) {
    console.warn("Local OCR warning (non-blocking):", err);
    return {
      rawText: "",
      extractedBillDate: null,
      extractedBillNumber: null,
      extractedVendor: null,
      extractedFuelType: null,
      extractedQuantity: null,
      extractedRate: null,
      extractedTotal: null,
      extractedVehicleNumber: null,
      confidence: { overall: 0, date: 0, total: 0, vendor: 0, fuel: 0 },
      status: "FAILED",
    };
  }
}

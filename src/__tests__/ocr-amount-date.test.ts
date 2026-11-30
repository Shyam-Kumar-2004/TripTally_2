import { describe, it, expect } from "vitest";
import { parseBillText } from "@/lib/ocr";

describe("TripTally Specialised Bill Amount & Date Extraction", () => {
  it("selects Grand Total over Subtotal, CGST, SGST, and phone numbers", () => {
    const receipt = `
      HOTEL ROYAL PALACE
      Invoice Date: 28/11/2026
      Subtotal: Rs. 1,000.00
      CGST 9%: Rs. 90.00
      SGST 9%: Rs. 90.00
      Grand Total: ₹1,180.00
      Phone: 9876543210
    `;
    const res = parseBillText(receipt, 95, "PaddleOCR PP-OCRv5");
    expect(res.extractedTotal).toBe(1180);
    expect(res.amountStatus).toBe("VERIFIED");
    expect(res.extractedBillDate).toBe("2026-11-28");
    expect(res.dateStatus).toBe("VERIFIED");
  });

  it("ignores invoice number and qty x rate when selecting payable total", () => {
    const receipt = `
      HPCL FUEL STATION
      Bill No: 2026998811
      Date: 28 Nov 2026
      2.5 L x 102.00
      Total Payable INR 255.00
    `;
    const res = parseBillText(receipt, 94, "PaddleOCR PP-OCRv5");
    expect(res.extractedTotal).toBe(255);
    expect(res.extractedBillDate).toBe("2026-11-28");
  });

  it("prefers Invoice Date over Due Date and Printed On date", () => {
    const receipt = `
      Due Date: 15/12/2026
      Invoice Date: 28-11-2026
      Printed On: 29/11/2026
      Net Payable: Rs. 850/-
    `;
    const res = parseBillText(receipt, 95, "PaddleOCR PP-OCRv5");
    expect(res.extractedBillDate).toBe("2026-11-28");
    expect(res.dateOriginalText).toBe("28-11-2026");
    expect(res.extractedTotal).toBe(850);
  });

  it("extracts full 4-digit uncomma'd fuel bill amount 4500 (not 450) and date 2021-11-13", () => {
    const fuelReceipt = `
      IndianOil
      Fuel Receipt
      Fuel Rate   Quantity   Total Amount
      Rs. 110.98  40.55 lt.  Rs. 4500
      Total Amount           Rs. 4500
      Payment Method         Date
      Cash                   13 Nov 2021
    `;
    const res = parseBillText(fuelReceipt, 87, "PaddleOCR PP-OCRv5");
    expect(res.extractedTotal).toBe(4500);
    expect(res.extractedBillDate).toBe("2021-11-13");
  });

  it("extracts Sale and MM/DD/YYYY date from IndianOil thermal receipt while ignoring Bill No & Phone", () => {
    const thermal1 = `
      CITY FUELS NH8 GGN.
      TIN. 06463800124
      PH. 9212529333
      Bill No : 10059594 - ORGNL
      Trns. ID : 30079760
      Date : 10/13/2022
      Rate : Rs 98.43
      Sale : Rs 4500.00
      Volume : 45.72 Ltr
    `;
    const res = parseBillText(thermal1, 90, "PaddleOCR PP-OCRv5");
    expect(res.extractedTotal).toBe(4500);
    expect(res.extractedBillDate).toBe("2022-10-13");
  });

  it("extracts Amount(Rs) with leading zero and ignores Atot/Vtot meter readings", () => {
    const thermal2 = `
      Rate(Rs/L) : 097.18
      Volume(L) : 00030.87
      Amount(Rs) : 03000.00
      Atot: 00078782709.36
      Vtot: 0000805356.960
      Date : 21/05/23
    `;
    const res = parseBillText(thermal2, 90, "PaddleOCR PP-OCRv5");
    expect(res.extractedTotal).toBe(3000);
    expect(res.extractedBillDate).toBe("2023-05-21");
  });

  it("returns NOT_FOUND and reviewRequired when amount and date are missing", () => {
    const res = parseBillText("Blurry unreadable text", 40, "Tesseract.js");
    expect(res.extractedTotal).toBeNull();
    expect(res.extractedBillDate).toBeNull();
    expect(res.amountStatus).toBe("NOT_FOUND");
    expect(res.dateStatus).toBe("NOT_FOUND");
    expect(res.reviewRequired).toBe(true);
  });
});

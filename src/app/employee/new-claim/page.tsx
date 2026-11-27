"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select, Textarea } from "@/components/ui/primitives";
import { CLAIM_CATEGORIES, TRAVEL_MODES } from "@/lib/constants";
import { formatCurrency } from "@/lib/utils";
import {
  Camera,
  UploadCloud,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Trash2,
  Send,
} from "lucide-react";
import { toast } from "sonner";

interface CycleOption {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
}

interface AllowanceRuleOption {
  id: string;
  travelMode: string;
  reimbursementMethod: string;
  ratePerKm: number;
  dailyAllowanceRate: number;
  maxLimit: number;
}

interface OcrPreviewData {
  extractedBillDate: string | null;
  extractedBillNumber: string | null;
  extractedVendor: string | null;
  extractedFuelType: string | null;
  extractedQuantity: number | null;
  extractedRate: number | null;
  extractedTotal: number | null;
  extractedVehicleNumber: string | null;
  confidence: { overall: number };
  status: string;
}

export default function NewClaimPage() {
  const router = useRouter();
  const [cycles, setCycles] = useState<CycleOption[]>([]);
  const [rules, setRules] = useState<AllowanceRuleOption[]>([]);
  const [empName, setEmpName] = useState("");
  const [empIdCode, setEmpIdCode] = useState("");

  // Claim Form Fields
  const [cycleId, setCycleId] = useState("");
  const [travelDate, setTravelDate] = useState("2026-12-06");
  const [fromLocation, setFromLocation] = useState("");
  const [toLocation, setToLocation] = useState("");
  const [purpose, setPurpose] = useState("");
  const [claimCategory, setClaimCategory] = useState<string>(CLAIM_CATEGORIES[0]);
  const [travelMode, setTravelMode] = useState<string>("Bike");
  const [openingKm, setOpeningKm] = useState("");
  const [closingKm, setClosingKm] = useState("");
  const [claimedDistance, setClaimedDistance] = useState("");
  const [travelAmount, setTravelAmount] = useState("");
  const [dailyAllowance, setDailyAllowance] = useState("300");

  // Upload + OCR State
  const [files, setFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [ocrRunning, setOcrRunning] = useState(false);
  const [ocrData, setOcrData] = useState<OcrPreviewData | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // Human-Confirmed OCR Fields ("Read from bill – please verify")
  const [confBillDate, setConfBillDate] = useState("");
  const [confBillNumber, setConfBillNumber] = useState("");
  const [confVendor, setConfVendor] = useState("");
  const [confFuelType, setConfFuelType] = useState("");
  const [confQty, setConfQty] = useState("");
  const [confRate, setConfRate] = useState("");
  const [confTotal, setConfTotal] = useState("");
  const [confVehicle, setConfVehicle] = useState("");
  const [ocrConfirmedFlag, setOcrConfirmedFlag] = useState(false);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/cycles").then((r) => r.json()),
      fetch("/api/admin/rules").then((r) => r.json()),
    ])
      .then(([me, cyc, rl]) => {
        if (me?.user?.employeeProfile) {
          setEmpName(me.user.employeeProfile.name);
          setEmpIdCode(me.user.employeeProfile.employeeId);
        }
        const openCycles = (cyc?.cycles || []).filter((c: CycleOption) => c.status === "OPEN");
        setCycles(openCycles);
        if (openCycles[0]) setCycleId(openCycles[0].id);
        setRules(rl?.rules || []);
      })
      .catch(() => {});
  }, []);

  // Auto-calculate distance when opening & closing KM are entered
  useEffect(() => {
    if (openingKm !== "" && closingKm !== "") {
      const o = parseFloat(openingKm);
      const c = parseFloat(closingKm);
      if (!Number.isNaN(o) && !Number.isNaN(c) && c >= o) {
        const dist = Number((c - o).toFixed(2));
        setClaimedDistance(String(dist));
      }
    }
  }, [openingKm, closingKm]);

  // Apply default daily allowance from matching policy rule
  useEffect(() => {
    const rule = rules.find((r) => r.travelMode === travelMode);
    if (rule) {
      setDailyAllowance(String(rule.dailyAllowanceRate));
    }
  }, [travelMode, rules]);

  async function handleFileSelect(selected: FileList | null) {
    if (!selected || selected.length === 0) return;
    const incoming = Array.from(selected);

    for (const f of incoming) {
      if (f.size > 10 * 1024 * 1024) {
        toast.error(`${f.name} exceeds the 10 MB limit.`);
        return;
      }
      if (!["application/pdf", "image/jpeg", "image/png"].includes(f.type)) {
        toast.error(`${f.name}: Only PDF, JPG, and PNG files are allowed.`);
        return;
      }
    }

    const updated = [...files, ...incoming];
    setFiles(updated);

    // Run local OCR preview on the first newly attached bill
    const primary = incoming[0];
    setOcrRunning(true);
    setUploadProgress(25);
    setDuplicateWarning(null);
    try {
      const fd = new FormData();
      fd.append("file", primary);
      setUploadProgress(60);
      const res = await fetch("/api/ocr/preview", { method: "POST", body: fd });
      const data = await res.json();
      setUploadProgress(100);

      if (!res.ok) {
        toast.error(data.error || "File validation failed");
        setFiles((prev) => prev.filter((x) => x !== primary));
        return;
      }

      if (data.duplicateWarning) {
        setDuplicateWarning(data.duplicateWarning);
        toast.warning(data.duplicateWarning);
      }

      if (data.ocr) {
        const o: OcrPreviewData = data.ocr;
        setOcrData(o);
        setConfBillDate(o.extractedBillDate || "");
        setConfBillNumber(o.extractedBillNumber || "");
        setConfVendor(o.extractedVendor || "");
        setConfFuelType(o.extractedFuelType || "");
        setConfQty(o.extractedQuantity !== null ? String(o.extractedQuantity) : "");
        setConfRate(o.extractedRate !== null ? String(o.extractedRate) : "");
        setConfTotal(o.extractedTotal !== null ? String(o.extractedTotal) : "");
        setConfVehicle(o.extractedVehicleNumber || "");
        setOcrConfirmedFlag(false);

        if (o.extractedTotal !== null && !travelAmount) {
          setTravelAmount(String(o.extractedTotal));
        }
        if (o.extractedBillDate) {
          setTravelDate(o.extractedBillDate);
        }
        toast.success("Bill read locally — please verify extracted values.");
      }
    } catch {
      toast.warning("OCR could not read the bill automatically — you can still enter values manually.");
    } finally {
      setOcrRunning(false);
      setTimeout(() => setUploadProgress(0), 1200);
    }
  }

  function applyConfirmedOcrToForm() {
    if (confTotal) setTravelAmount(confTotal);
    if (confBillDate) setTravelDate(confBillDate);
    setOcrConfirmedFlag(true);
    toast.success("Confirmed bill values applied to claim form.");
  }

  const activeRule = rules.find((r) => r.travelMode === travelMode);
  const odoInvalid =
    openingKm !== "" && closingKm !== "" && parseFloat(closingKm) < parseFloat(openingKm);
  const totalPreview = (parseFloat(travelAmount) || 0) + (parseFloat(dailyAllowance) || 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (files.length === 0) {
      toast.error("Please attach at least one bill photograph or PDF before submitting.");
      return;
    }
    if (!cycleId) {
      toast.error("No open claim cycle selected.");
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("cycleId", cycleId);
      fd.append("travelDate", travelDate);
      fd.append("fromLocation", fromLocation);
      fd.append("toLocation", toLocation);
      fd.append("purpose", purpose);
      fd.append("claimCategory", claimCategory);
      fd.append("travelMode", travelMode);
      if (openingKm !== "") fd.append("openingKm", openingKm);
      if (closingKm !== "") fd.append("closingKm", closingKm);
      fd.append("claimedDistance", claimedDistance || "0");
      fd.append("travelAmount", travelAmount || "0");
      fd.append("dailyAllowance", dailyAllowance || "0");

      if (ocrData) {
        fd.append(
          "ocrConfirmed",
          JSON.stringify({
            billDate: confBillDate || null,
            billNumber: confBillNumber || null,
            vendor: confVendor || null,
            fuelType: confFuelType || null,
            quantity: confQty ? Number(confQty) : null,
            rate: confRate ? Number(confRate) : null,
            total: confTotal ? Number(confTotal) : null,
            vehicleNumber: confVehicle || null,
          })
        );
      }

      files.forEach((f) => fd.append("files", f));

      const res = await fetch("/api/claims", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to submit claim");
      } else {
        toast.success(`Claim ${data.claim.claimRef} submitted & saved!`);
        router.push("/employee/history");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      role="EMPLOYEE"
      title="Submit New TADA Claim"
      subtitle="Upload bill photos or PDFs for instant local OCR prefill, verify details, and submit."
    >
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Bill Upload + OCR Verification */}
        <div className="lg:col-span-5 space-y-5">
          <Card className="border-violet-400/25 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">1. Upload Supporting Bill(s) *</h2>
              <span className="text-[11px] text-slate-400">PDF, JPG, PNG · Max 10 MB</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Mobile Camera Capture */}
              <label className="rounded-2xl border border-dashed border-cyan-400/40 bg-cyan-500/[0.06] hover:bg-cyan-500/10 p-4 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition">
                <Camera className="h-6 w-6 text-cyan-300" />
                <span className="text-xs font-medium text-cyan-200">Camera Capture</span>
                <span className="text-[10px] text-slate-400">Take photo on phone</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files)}
                />
              </label>

              {/* File Picker */}
              <label className="rounded-2xl border border-dashed border-violet-400/40 bg-violet-500/[0.06] hover:bg-violet-500/10 p-4 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition">
                <UploadCloud className="h-6 w-6 text-violet-300" />
                <span className="text-xs font-medium text-violet-200">Browse Files</span>
                <span className="text-[10px] text-slate-400">PDF, JPG, or PNG</span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  multiple
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files)}
                />
              </label>
            </div>

            {uploadProgress > 0 && (
              <div className="space-y-1">
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-[11px] text-cyan-300">
                  {ocrRunning ? "Running 100% local OCR bill reader..." : "Upload ready"}
                </p>
              </div>
            )}

            {duplicateWarning && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{duplicateWarning}</span>
              </div>
            )}

            {files.length > 0 && (
              <div className="space-y-2">
                {files.map((f, idx) => (
                  <div
                    key={`${f.name}-${idx}`}
                    className="rounded-xl bg-white/[0.03] border border-white/10 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-4 w-4 text-violet-400 shrink-0" />
                      <span className="truncate text-slate-200">{f.name}</span>
                      <span className="text-slate-500 shrink-0">
                        ({(f.size / 1024).toFixed(0)} KB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-rose-400 hover:text-rose-300 p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* OCR Prefill & Confirmation Panel ("Read from bill – please verify") */}
          {ocrData && (
            <Card className="border-cyan-400/35 bg-gradient-to-b from-violet-600/15 to-[#0b0d1f] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-cyan-300" />
                  <h3 className="text-sm font-semibold text-white">
                    Read from bill – please verify
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded">
                  Conf: {ocrData.confidence.overall}%
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Correct any misread field below. Both original OCR output and your confirmed values
                are saved for audit.
              </p>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">Bill Date</label>
                  <Input
                    value={confBillDate}
                    onChange={(e) => setConfBillDate(e.target.value)}
                    placeholder="YYYY-MM-DD"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Bill Number</label>
                  <Input
                    value={confBillNumber}
                    onChange={(e) => setConfBillNumber(e.target.value)}
                    placeholder="INV-1234"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-slate-400 block mb-1">Vendor / Bunk</label>
                  <Input
                    value={confVendor}
                    onChange={(e) => setConfVendor(e.target.value)}
                    placeholder="IndianOil / HPCL / Transit"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Fuel Qty (Litres)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={confQty}
                    onChange={(e) => setConfQty(e.target.value)}
                    placeholder="5.0"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Rate (₹/L)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={confRate}
                    onChange={(e) => setConfRate(e.target.value)}
                    placeholder="105.00"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Bill Total (₹)</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={confTotal}
                    onChange={(e) => setConfTotal(e.target.value)}
                    placeholder="525.00"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Vehicle Number</label>
                  <Input
                    value={confVehicle}
                    onChange={(e) => setConfVehicle(e.target.value.toUpperCase())}
                    placeholder="KA-01-AB-1234"
                  />
                </div>
              </div>

              <Button
                type="button"
                variant={ocrConfirmedFlag ? "success" : "secondary"}
                size="sm"
                className="w-full"
                onClick={applyConfirmedOcrToForm}
              >
                <CheckCircle2 className="h-4 w-4" />
                {ocrConfirmedFlag
                  ? "OCR Values Confirmed & Applied"
                  : "Confirm & Apply Values to Claim"}
              </Button>
            </Card>
          )}
        </div>

        {/* Right: Travel & Allowance Details Form */}
        <div className="lg:col-span-7">
          <Card className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
              <div>
                <h2 className="text-base font-semibold text-white">2. Travel &amp; Allowance Details</h2>
                <p className="text-xs text-slate-400">
                  Identity locked to Employee Master: {empName || "—"} ({empIdCode || "—"})
                </p>
              </div>
              {activeRule && (
                <span className="text-[11px] text-violet-200 bg-violet-500/15 border border-violet-400/30 px-2.5 py-1 rounded-full">
                  Policy ({travelMode}):{" "}
                  {activeRule.reimbursementMethod === "PER_KM"
                    ? `₹${activeRule.ratePerKm}/km`
                    : "Actual Bill"}{" "}
                  · DA ₹{activeRule.dailyAllowanceRate} · Max ₹{activeRule.maxLimit}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Claim Cycle *
                </label>
                <Select value={cycleId} onChange={(e) => setCycleId(e.target.value)} required>
                  {cycles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Travel Date *
                </label>
                <Input
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  From Location *
                </label>
                <Input
                  placeholder="e.g., Bengaluru Office"
                  value={fromLocation}
                  onChange={(e) => setFromLocation(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  To Location *
                </label>
                <Input
                  placeholder="e.g., Infosys Mysuru Campus"
                  value={toLocation}
                  onChange={(e) => setToLocation(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Claim Category *
                </label>
                <Select
                  value={claimCategory}
                  onChange={(e) => setClaimCategory(e.target.value)}
                >
                  {CLAIM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Travel Mode *
                </label>
                <Select value={travelMode} onChange={(e) => setTravelMode(e.target.value)}>
                  {TRAVEL_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Business Travel Purpose *
              </label>
              <Textarea
                placeholder="Describe client visit, deployment, audit, or field activity..."
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                required
              />
            </div>

            {/* Odometer & Distance Section */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Opening KM (Odometer)
                </label>
                <Input
                  type="number"
                  step="0.1"
                  placeholder="e.g., 12400"
                  value={openingKm}
                  onChange={(e) => setOpeningKm(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Closing KM (Odometer)
                </label>
                <Input
                  type="number"
                  step="0.1"
                  placeholder="e.g., 12485"
                  value={closingKm}
                  onChange={(e) => setClosingKm(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Claimed Distance (KM)
                </label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="Auto-calculated"
                  value={claimedDistance}
                  onChange={(e) => setClaimedDistance(e.target.value)}
                />
              </div>
            </div>

            {odoInvalid && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
                Warning: Closing odometer is lower than opening odometer — this will trigger an
                ODOMETER_INVALID verification flag!
              </div>
            )}

            {/* Amounts Section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Travel / Fuel Amount (₹) *
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={travelAmount}
                  onChange={(e) => setTravelAmount(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Daily Allowance (₹)
                </label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="300.00"
                  value={dailyAllowance}
                  onChange={(e) => setDailyAllowance(e.target.value)}
                />
              </div>
            </div>

            {/* Summary & Submit Bar */}
            <div className="rounded-2xl bg-violet-500/10 border border-violet-400/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-400">Total Claim Payable</p>
                <p className="text-2xl font-bold text-white">{formatCurrency(totalPreview)}</p>
                <p className="text-[11px] text-emerald-300 mt-0.5">
                  Automatically archived for Client Authoriser &amp; HR Coordinator
                </p>
              </div>
              <Button type="submit" size="lg" loading={submitting}>
                <Send className="h-4 w-4" /> Submit TADA Claim
              </Button>
            </div>
          </Card>
        </div>
      </form>
    </AppShell>
  );
}

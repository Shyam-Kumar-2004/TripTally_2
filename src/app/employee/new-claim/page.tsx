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
  PlusCircle,
  Loader2,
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

interface FileOcrItem {
  file: File;
  scanning: boolean;
  confidence: number;
  duplicateWarning: string | null;
  billDate: string;
  billNumber: string;
  vendor: string;
  fuelType: string;
  quantity: string;
  rate: string;
  total: string;
  vehicleNumber: string;
  confirmed: boolean;
}

interface ClaimDraftEntry {
  key: string;
  cycleId: string;
  travelDate: string;
  fromLocation: string;
  toLocation: string;
  purpose: string;
  claimCategory: string;
  travelMode: string;
  openingKm: string;
  closingKm: string;
  claimedDistance: string;
  travelAmount: string;
  dailyAllowance: string;
  attachments: FileOcrItem[];
}

function makeEmptyEntry(defaultCycleId: string, defaultDa = "300"): ClaimDraftEntry {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    cycleId: defaultCycleId,
    travelDate: "",
    fromLocation: "",
    toLocation: "",
    purpose: "",
    claimCategory: CLAIM_CATEGORIES[0],
    travelMode: "Bike",
    openingKm: "",
    closingKm: "",
    claimedDistance: "",
    travelAmount: "",
    dailyAllowance: defaultDa,
    attachments: [],
  };
}

export default function NewClaimPage() {
  const router = useRouter();
  const [cycles, setCycles] = useState<CycleOption[]>([]);
  const [rules, setRules] = useState<AllowanceRuleOption[]>([]);
  const [existingClaimDates, setExistingClaimDates] = useState<string[]>([]);
  const [empName, setEmpName] = useState("");
  const [empIdCode, setEmpIdCode] = useState("");
  const [entries, setEntries] = useState<ClaimDraftEntry[]>([makeEmptyEntry("")]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/cycles").then((r) => r.json()),
      fetch("/api/admin/rules").then((r) => r.json()),
      fetch("/api/claims").then((r) => r.json()),
    ])
      .then(([me, cyc, rl, cl]) => {
        if (me?.user?.employeeProfile) {
          setEmpName(me.user.employeeProfile.name);
          setEmpIdCode(me.user.employeeProfile.employeeId);
        }
        const openCycles = (cyc?.cycles || []).filter((c: CycleOption) => c.status === "OPEN");
        setCycles(openCycles);
        setRules(rl?.rules || []);
        const usedDates = (cl?.claims || [])
          .filter((c: { status: string }) => !c.status.endsWith("_REJECTED"))
          .map((c: { travelDate: string }) => String(c.travelDate).slice(0, 10));
        setExistingClaimDates(usedDates);

        if (openCycles[0]) {
          setEntries((prev) =>
            prev.map((e) => (e.cycleId ? e : { ...e, cycleId: openCycles[0].id }))
          );
        }
      })
      .catch(() => {});
  }, []);

  function updateEntry(entryKey: string, patch: Partial<ClaimDraftEntry>) {
    setEntries((prev) =>
      prev.map((e) => {
        if (e.key !== entryKey) return e;
        const next = { ...e, ...patch };
        // Auto-calc distance from odometer
        if (
          (patch.openingKm !== undefined || patch.closingKm !== undefined) &&
          next.openingKm !== "" &&
          next.closingKm !== ""
        ) {
          const o = parseFloat(next.openingKm);
          const c = parseFloat(next.closingKm);
          if (!Number.isNaN(o) && !Number.isNaN(c) && c >= o) {
            next.claimedDistance = String(Number((c - o).toFixed(2)));
          }
        }
        // Apply policy DA rate when mode switches
        if (patch.travelMode !== undefined) {
          const matchedRule = rules.find((r) => r.travelMode === patch.travelMode);
          if (matchedRule) next.dailyAllowance = String(matchedRule.dailyAllowanceRate);
        }
        return next;
      })
    );
  }

  function updateAttachment(
    entryKey: string,
    fileIdx: number,
    patch: Partial<FileOcrItem>
  ) {
    setEntries((prev) =>
      prev.map((e) => {
        if (e.key !== entryKey) return e;
        const nextAtts = e.attachments.map((a, i) =>
          i === fileIdx ? { ...a, ...patch } : a
        );
        return { ...e, attachments: nextAtts };
      })
    );
  }

  /**
   * Runs 100% local OCR on EVERY single uploaded image or PDF!
   */
  async function handleFilesAdded(entryKey: string, fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);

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

    const startIndex =
      entries.find((e) => e.key === entryKey)?.attachments.length ?? 0;

    const placeholders: FileOcrItem[] = incoming.map((f) => ({
      file: f,
      scanning: true,
      confidence: 0,
      duplicateWarning: null,
      billDate: "",
      billNumber: "",
      vendor: "",
      fuelType: "",
      quantity: "",
      rate: "",
      total: "",
      vehicleNumber: "",
      confirmed: false,
    }));

    setEntries((prev) =>
      prev.map((e) =>
        e.key === entryKey
          ? { ...e, attachments: [...e.attachments, ...placeholders] }
          : e
      )
    );

    // Scan EVERY uploaded file via local OCR sequentially/in-parallel
    let extractedSum = 0;
    let firstExtractedDate = "";

    await Promise.all(
      incoming.map(async (f, offset) => {
        const targetIdx = startIndex + offset;
        try {
          const fd = new FormData();
          fd.append("file", f);
          const res = await fetch("/api/ocr/preview", { method: "POST", body: fd });
          const data = await res.json();

          if (!res.ok) {
            toast.error(`${f.name}: ${data.error || "File rejected"}`);
            updateAttachment(entryKey, targetIdx, { scanning: false });
            return;
          }

          if (data.duplicateWarning) {
            toast.warning(`${f.name}: ${data.duplicateWarning}`);
          }

          const o = data.ocr;
          if (o) {
            if (o.extractedTotal !== null && !Number.isNaN(Number(o.extractedTotal))) {
              extractedSum += Number(o.extractedTotal);
            }
            if (!firstExtractedDate && o.extractedBillDate) {
              firstExtractedDate = o.extractedBillDate;
            }
            updateAttachment(entryKey, targetIdx, {
              scanning: false,
              confidence: o.confidence?.overall ?? 0,
              duplicateWarning: data.duplicateWarning || null,
              billDate: o.extractedBillDate || "",
              billNumber: o.extractedBillNumber || "",
              vendor: o.extractedVendor || "",
              fuelType: o.extractedFuelType || "",
              quantity: o.extractedQuantity !== null ? String(o.extractedQuantity) : "",
              rate: o.extractedRate !== null ? String(o.extractedRate) : "",
              total: o.extractedTotal !== null ? String(o.extractedTotal) : "",
              vehicleNumber: o.extractedVehicleNumber || "",
            });
          } else {
            updateAttachment(entryKey, targetIdx, { scanning: false });
          }
        } catch {
          updateAttachment(entryKey, targetIdx, { scanning: false });
        }
      })
    );

    // Auto-fill entry travelAmount & date if empty
    setEntries((prev) =>
      prev.map((e) => {
        if (e.key !== entryKey) return e;
        const patch: Partial<ClaimDraftEntry> = {};
        if (!e.travelAmount && extractedSum > 0) {
          patch.travelAmount = String(Number(extractedSum.toFixed(2)));
        }
        if (!e.travelDate && firstExtractedDate) {
          patch.travelDate = firstExtractedDate;
        }
        return { ...e, ...patch };
      })
    );

    toast.success(`OCR scanned ${incoming.length} bill file(s) locally — please verify values.`);
  }

  function applyAllOcrToEntry(entryKey: string) {
    setEntries((prev) =>
      prev.map((e) => {
        if (e.key !== entryKey) return e;
        const sumTotal = e.attachments.reduce(
          (s, a) => s + (parseFloat(a.total) || 0),
          0
        );
        const firstDate = e.attachments.find((a) => a.billDate)?.billDate;
        return {
          ...e,
          travelAmount: sumTotal > 0 ? String(Number(sumTotal.toFixed(2))) : e.travelAmount,
          travelDate: firstDate || e.travelDate,
          attachments: e.attachments.map((a) => ({ ...a, confirmed: true })),
        };
      })
    );
    toast.success("All confirmed OCR bill totals applied to this claim entry.");
  }

  function addAnotherEntry() {
    const defaultCycle = cycles[0]?.id || "";
    setEntries((prev) => [...prev, makeEmptyEntry(defaultCycle)]);
  }

  function removeEntry(entryKey: string) {
    if (entries.length === 1) return;
    setEntries((prev) => prev.filter((e) => e.key !== entryKey));
  }

  async function handleSubmitAll(e: React.FormEvent) {
    e.preventDefault();

    // Client-side pre-checks for duplicate dates & missing bills
    const batchDates = new Set<string>();
    for (let i = 0; i < entries.length; i++) {
      const en = entries[i];
      if (!en.travelDate) {
        toast.error(`Entry #${i + 1}: Bill / Travel Date is required.`);
        return;
      }
      if (existingClaimDates.includes(en.travelDate)) {
        toast.error(
          `Entry #${i + 1}: You already submitted a claim for ${en.travelDate}. Same claim bill date cannot be repeated.`
        );
        return;
      }
      if (batchDates.has(en.travelDate)) {
        toast.error(
          `Entry #${i + 1}: Duplicate date ${en.travelDate} inside this submission. Use unique bill dates.`
        );
        return;
      }
      batchDates.add(en.travelDate);

      if (en.attachments.length === 0) {
        toast.error(`Entry #${i + 1}: Attach at least one bill photo or PDF.`);
        return;
      }
      if (en.attachments.some((a) => a.scanning)) {
        toast.warning(`Entry #${i + 1}: Please wait a moment for OCR scanning to finish.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      const serialized = entries.map((en) => ({
        cycleId: en.cycleId,
        travelDate: en.travelDate,
        fromLocation: en.fromLocation,
        toLocation: en.toLocation,
        purpose: en.purpose,
        claimCategory: en.claimCategory,
        travelMode: en.travelMode,
        openingKm: en.openingKm !== "" ? Number(en.openingKm) : null,
        closingKm: en.closingKm !== "" ? Number(en.closingKm) : null,
        claimedDistance: Number(en.claimedDistance || 0),
        travelAmount: Number(en.travelAmount || 0),
        dailyAllowance: Number(en.dailyAllowance || 0),
        ocrConfirmedByFile: en.attachments.map((a) => ({
          billDate: a.billDate || null,
          billNumber: a.billNumber || null,
          vendor: a.vendor || null,
          fuelType: a.fuelType || null,
          quantity: a.quantity ? Number(a.quantity) : null,
          rate: a.rate ? Number(a.rate) : null,
          total: a.total ? Number(a.total) : null,
          vehicleNumber: a.vehicleNumber || null,
        })),
      }));

      fd.append("entries", JSON.stringify(serialized));
      entries.forEach((en, idx) => {
        en.attachments.forEach((a) => {
          fd.append(`files_${idx}`, a.file);
        });
      });

      const res = await fetch("/api/claims", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to submit claims");
      } else {
        const count = data.claims?.length || 1;
        toast.success(`Successfully submitted ${count} TADA claim(s)!`);
        router.push("/employee/history");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const grandTotal = entries.reduce(
    (s, en) => s + (parseFloat(en.travelAmount) || 0) + (parseFloat(en.dailyAllowance) || 0),
    0
  );

  return (
    <AppShell
      role="EMPLOYEE"
      title="Submit New TADA Claim(s)"
      subtitle="Add one or multiple claim entries in one go. Local OCR automatically reads every uploaded bill image & PDF."
    >
      <form onSubmit={handleSubmitAll} className="space-y-6">
        {/* Top Action Strip */}
        <Card className="flex flex-wrap items-center justify-between gap-3 border-violet-400/25">
          <div>
            <p className="text-sm font-semibold text-white">
              Employee: {empName || "—"} ({empIdCode || "—"})
            </p>
            <p className="text-xs text-slate-400">
              Each entry requires a unique bill/travel date (same date cannot be repeated).
            </p>
          </div>
          <Button type="button" variant="secondary" onClick={addAnotherEntry}>
            <PlusCircle className="h-4 w-4 text-cyan-400" /> Add Another Claim Entry
          </Button>
        </Card>

        {/* Render Each Claim Entry */}
        {entries.map((en, entryIdx) => {
          const activeRule = rules.find((r) => r.travelMode === en.travelMode);
          const odoInvalid =
            en.openingKm !== "" &&
            en.closingKm !== "" &&
            parseFloat(en.closingKm) < parseFloat(en.openingKm);
          const dateRepeatedInDb = en.travelDate && existingClaimDates.includes(en.travelDate);
          const dateRepeatedInForm =
            en.travelDate &&
            entries.some((other) => other.key !== en.key && other.travelDate === en.travelDate);
          const entryTotal =
            (parseFloat(en.travelAmount) || 0) + (parseFloat(en.dailyAllowance) || 0);

          return (
            <Card key={en.key} className="space-y-5 border-violet-400/25">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="h-7 w-7 rounded-lg bg-violet-600/30 border border-violet-400/40 flex items-center justify-center text-xs font-bold text-white">
                    #{entryIdx + 1}
                  </span>
                  <h2 className="text-base font-semibold text-white">
                    Claim Entry #{entryIdx + 1}
                  </h2>
                  {activeRule && (
                    <span className="text-[11px] text-violet-200 bg-violet-500/15 border border-violet-400/30 px-2.5 py-0.5 rounded-full">
                      {en.travelMode}:{" "}
                      {activeRule.reimbursementMethod === "PER_KM"
                        ? `₹${activeRule.ratePerKm}/km`
                        : "Actual"}{" "}
                      · DA ₹{activeRule.dailyAllowanceRate} · Max ₹{activeRule.maxLimit}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-cyan-300">
                    {formatCurrency(entryTotal)}
                  </span>
                  {entries.length > 1 && (
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      onClick={() => removeEntry(en.key)}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                {/* Left: Multi-Image Upload + Per-Image OCR Cards */}
                <div className="xl:col-span-5 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="rounded-2xl border border-dashed border-cyan-400/40 bg-cyan-500/[0.06] hover:bg-cyan-500/10 p-3.5 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition">
                      <Camera className="h-5 w-5 text-cyan-300" />
                      <span className="text-xs font-medium text-cyan-200">Camera Capture</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          handleFilesAdded(en.key, e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <label className="rounded-2xl border border-dashed border-violet-400/40 bg-violet-500/[0.06] hover:bg-violet-500/10 p-3.5 flex flex-col items-center justify-center text-center gap-1.5 cursor-pointer transition">
                      <UploadCloud className="h-5 w-5 text-violet-300" />
                      <span className="text-xs font-medium text-violet-200">
                        Upload Multiple Bills
                      </span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          handleFilesAdded(en.key, e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>

                  {/* Per-File Local OCR Verification Cards */}
                  {en.attachments.length > 0 && (
                    <div className="space-y-2.5">
                      {en.attachments.map((att, fIdx) => (
                        <div
                          key={`${att.file.name}-${fIdx}`}
                          className="rounded-2xl border border-violet-400/25 bg-white/[0.02] p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <FileText className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                              <span className="font-medium text-white truncate">
                                {att.file.name}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {att.scanning ? (
                                <span className="text-cyan-300 inline-flex items-center gap-1 text-[11px]">
                                  <Loader2 className="h-3 w-3 animate-spin" /> OCR...
                                </span>
                              ) : (
                                <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 px-1.5 py-0.5 rounded">
                                  OCR {att.confidence}%
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  updateEntry(en.key, {
                                    attachments: en.attachments.filter((_, i) => i !== fIdx),
                                  })
                                }
                                className="text-rose-400 hover:text-rose-300 p-0.5"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {att.duplicateWarning && (
                            <p className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-2 py-1">
                              ⚠ {att.duplicateWarning}
                            </p>
                          )}

                          {!att.scanning && (
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <Input
                                placeholder="Bill Date (YYYY-MM-DD)"
                                value={att.billDate}
                                onChange={(e) =>
                                  updateAttachment(en.key, fIdx, { billDate: e.target.value })
                                }
                                className="py-1.5 text-xs"
                              />
                              <Input
                                placeholder="Vendor"
                                value={att.vendor}
                                onChange={(e) =>
                                  updateAttachment(en.key, fIdx, { vendor: e.target.value })
                                }
                                className="py-1.5 text-xs"
                              />
                              <Input
                                type="number"
                                step="0.01"
                                placeholder="Bill Total (₹)"
                                value={att.total}
                                onChange={(e) =>
                                  updateAttachment(en.key, fIdx, { total: e.target.value })
                                }
                                className="py-1.5 text-xs"
                              />
                              <Input
                                placeholder="Vehicle #"
                                value={att.vehicleNumber}
                                onChange={(e) =>
                                  updateAttachment(en.key, fIdx, {
                                    vehicleNumber: e.target.value.toUpperCase(),
                                  })
                                }
                                className="py-1.5 text-xs"
                              />
                            </div>
                          )}
                        </div>
                      ))}

                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="w-full"
                        onClick={() => applyAllOcrToEntry(en.key)}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-cyan-300" /> Confirm &amp; Sum All{" "}
                        {en.attachments.length} Bill OCR Totals
                      </Button>
                    </div>
                  )}
                </div>

                {/* Right: Travel & Allowance Fields */}
                <div className="xl:col-span-7 space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Claim Cycle *</label>
                      <Select
                        value={en.cycleId}
                        onChange={(e) => updateEntry(en.key, { cycleId: e.target.value })}
                        required
                      >
                        {cycles.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Claim / Bill Date * (Must be unique)
                      </label>
                      <Input
                        type="date"
                        value={en.travelDate}
                        onChange={(e) => updateEntry(en.key, { travelDate: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  {(dateRepeatedInDb || dateRepeatedInForm) && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
                      <span>
                        {dateRepeatedInDb
                          ? `You already submitted a claim on ${en.travelDate}. Repeating the same bill date is blocked.`
                          : `Date ${en.travelDate} is duplicated in another entry above.`}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">From Location *</label>
                      <Input
                        placeholder="e.g., Bengaluru Office"
                        value={en.fromLocation}
                        onChange={(e) => updateEntry(en.key, { fromLocation: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">To Location *</label>
                      <Input
                        placeholder="e.g., Client Site"
                        value={en.toLocation}
                        onChange={(e) => updateEntry(en.key, { toLocation: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Category *</label>
                      <Select
                        value={en.claimCategory}
                        onChange={(e) => updateEntry(en.key, { claimCategory: e.target.value })}
                      >
                        {CLAIM_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Travel Mode *</label>
                      <Select
                        value={en.travelMode}
                        onChange={(e) => updateEntry(en.key, { travelMode: e.target.value })}
                      >
                        {TRAVEL_MODES.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-400 mb-1">
                      Business Travel Purpose *
                    </label>
                    <Textarea
                      placeholder="Purpose of travel..."
                      value={en.purpose}
                      onChange={(e) => updateEntry(en.key, { purpose: e.target.value })}
                      required
                      className="min-h-[60px]"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Opening KM</label>
                      <Input
                        type="number"
                        step="0.1"
                        placeholder="Start"
                        value={en.openingKm}
                        onChange={(e) => updateEntry(en.key, { openingKm: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Closing KM</label>
                      <Input
                        type="number"
                        step="0.1"
                        placeholder="End"
                        value={en.closingKm}
                        onChange={(e) => updateEntry(en.key, { closingKm: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Distance (KM)</label>
                      <Input
                        type="number"
                        step="0.1"
                        min="0"
                        placeholder="Auto"
                        value={en.claimedDistance}
                        onChange={(e) => updateEntry(en.key, { claimedDistance: e.target.value })}
                      />
                    </div>
                  </div>

                  {odoInvalid && (
                    <p className="text-xs text-rose-300">
                      ⚠ Closing odometer is lower than opening odometer (ODOMETER_INVALID).
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Travel / Fuel Amount (₹) *
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={en.travelAmount}
                        onChange={(e) => updateEntry(en.key, { travelAmount: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">
                        Daily Allowance (₹)
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={en.dailyAllowance}
                        onChange={(e) => updateEntry(en.key, { dailyAllowance: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          );
        })}

        {/* Grand Total & Submit Bar */}
        <Card className="border-violet-400/35 bg-violet-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">
              Submitting {entries.length} Claim Entry(ies)
            </p>
            <p className="text-2xl font-bold text-white">{formatCurrency(grandTotal)}</p>
            <p className="text-[11px] text-emerald-300 flex items-center gap-1 mt-0.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Routes through Verifier (L1) → HR TADA (L2) → Client Authoriser (L3)
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button type="button" variant="secondary" onClick={addAnotherEntry}>
              <PlusCircle className="h-4 w-4" /> + Add Entry
            </Button>
            <Button type="submit" size="lg" loading={submitting}>
              <Send className="h-4 w-4" /> Submit All {entries.length} Claim(s)
            </Button>
          </div>
        </Card>
      </form>
    </AppShell>
  );
}

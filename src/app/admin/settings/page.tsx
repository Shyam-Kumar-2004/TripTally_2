"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { Settings, Save } from "lucide-react";
import { toast } from "sonner";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Record<string, string>>({
    cycle_cutoff_day_1: "10",
    cycle_cutoff_day_2: "25",
    late_submission_policy: "FLAG",
    vehicle_matching_enabled: "true",
    rejection_helper_enabled: "false",
    max_upload_mb: "10",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.settings) setSettings((prev) => ({ ...prev, ...d.settings }));
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      if (res.ok) toast.success("System settings saved and logged to Audit Trail.");
      else toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      role="ADMIN"
      title="System Settings"
      subtitle="Configure global TADA cut-off defaults, vehicle matching, and optional rejection-note wording helper."
    >
      <Card className="max-w-2xl">
        <h3 className="text-base font-semibold text-white flex items-center gap-2 mb-5">
          <Settings className="h-4 w-4 text-cyan-300" /> Global Configuration
        </h3>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Monthly Cut-off Day 1</label>
              <Input
                type="number"
                min={1}
                max={28}
                value={settings.cycle_cutoff_day_1}
                onChange={(e) => setSettings({ ...settings, cycle_cutoff_day_1: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Monthly Cut-off Day 2</label>
              <Input
                type="number"
                min={1}
                max={31}
                value={settings.cycle_cutoff_day_2}
                onChange={(e) => setSettings({ ...settings, cycle_cutoff_day_2: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">Vehicle Number Matching Flag</label>
            <Select
              value={settings.vehicle_matching_enabled}
              onChange={(e) =>
                setSettings({ ...settings, vehicle_matching_enabled: e.target.value })
              }
            >
              <option value="true">Enabled (Flag mismatched vehicle numbers on fuel bills)</option>
              <option value="false">Disabled</option>
            </Select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">
              Optional Rejection-Note Wording Helper (Off by default)
            </label>
            <Select
              value={settings.rejection_helper_enabled}
              onChange={(e) =>
                setSettings({ ...settings, rejection_helper_enabled: e.target.value })
              }
            >
              <option value="false">Disabled (Approver submits own note directly)</option>
              <option value="true">Enabled (Local polite-wording helper; original note always saved)</option>
            </Select>
          </div>

          <Button type="submit" loading={saving}>
            <Save className="h-4 w-4" /> Save Configuration
          </Button>
        </form>
      </Card>
    </AppShell>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, PasswordInput, Select } from "@/components/ui/primitives";
import { ALL_ROLES, ROLE_LABELS, UserRole } from "@/lib/constants";
import { UserPlus, Unlock, KeyRound, Power } from "lucide-react";
import { toast } from "sonner";

interface UserRow {
  id: string;
  name: string;
  mobile: string;
  role: UserRole;
  active: boolean;
  mustResetPassword: boolean;
  failedLoginAttempts: number;
  lockedUntil: string | null;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [role, setRole] = useState<UserRole>("EMPLOYEE");
  const [password, setPassword] = useState("TripTally@123");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await fetch("/api/admin/users");
    if (res.ok) setUsers((await res.json()).users || []);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, mobile, role, password }),
      });
      const d = await res.json();
      if (!res.ok) toast.error(d.error || "Failed");
      else {
        toast.success(`User ${name} created (initial password: TripTally@123)`);
        setName("");
        setMobile("");
        load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function patchUser(payload: Record<string, unknown>, msg: string) {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      toast.success(msg);
      load();
    } else {
      toast.error("Update failed");
    }
  }

  return (
    <AppShell
      role="ADMIN"
      title="User Management & Access Control"
      subtitle="Create accounts, assign any of the 6 roles, unlock locked accounts, and perform administrator-assisted password resets."
    >
      <div className="space-y-6">
        <Card>
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <UserPlus className="h-4 w-4 text-violet-400" /> Create New User
          </h3>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <Input placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input
              placeholder="10-Digit Mobile"
              maxLength={10}
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
              required
            />
            <Select value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </Select>
            <PasswordInput
              placeholder="Initial Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" loading={saving}>
              Create User
            </Button>
          </form>
        </Card>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Mobile</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">State</th>
                  <th className="py-2.5 text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map((u) => {
                  const locked = u.lockedUntil && new Date(u.lockedUntil) > new Date();
                  return (
                    <tr key={u.id} className="hover:bg-white/[0.03]">
                      <td className="py-3 pr-4 font-medium text-white">{u.name}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-cyan-300">{u.mobile}</td>
                      <td className="py-3 pr-4 text-xs text-violet-200">
                        {ROLE_LABELS[u.role] || u.role}
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {locked ? (
                          <span className="text-rose-400">Locked ({u.failedLoginAttempts} fails)</span>
                        ) : u.active ? (
                          <span className="text-emerald-400">Active</span>
                        ) : (
                          <span className="text-slate-500">Inactive</span>
                        )}
                      </td>
                      <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                        {locked && (
                          <Button
                            size="sm"
                            variant="warning"
                            onClick={() => patchUser({ id: u.id, unlock: true }, `Unlocked ${u.name}`)}
                          >
                            <Unlock className="h-3.5 w-3.5" /> Unlock
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            patchUser(
                              { id: u.id, resetPasswordToDefault: true },
                              `Reset ${u.name}'s password to TripTally@123`
                            )
                          }
                        >
                          <KeyRound className="h-3.5 w-3.5" /> Reset PW
                        </Button>
                        <Button
                          size="sm"
                          variant={u.active ? "danger" : "success"}
                          onClick={() =>
                            patchUser(
                              { id: u.id, active: !u.active },
                              `${u.name} marked ${!u.active ? "active" : "inactive"}`
                            )
                          }
                        >
                          <Power className="h-3.5 w-3.5" /> {u.active ? "Disable" : "Enable"}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

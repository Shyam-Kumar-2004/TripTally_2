"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { UserPlus, Car } from "lucide-react";
import { toast } from "sonner";

interface EmpRow {
  id: string;
  employeeId: string;
  name: string;
  mobile: string;
  clientDivision: string;
  verifier?: { id: string; name: string } | null;
  vehicles: { id: string; vehicleNumber: string; type: string }[];
}

export default function AdminMastersPage() {
  const [employees, setEmployees] = useState<EmpRow[]>([]);
  const [verifiers, setVerifiers] = useState<{ id: string; name: string }[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [clientDivision, setClientDivision] = useState("Infosys");
  const [verifierId, setVerifierId] = useState("");
  const [vehNumber, setVehNumber] = useState("");
  const [vehType, setVehType] = useState("Bike");
  const [vehEmpId, setVehEmpId] = useState("");

  async function load() {
    const res = await fetch("/api/employees");
    if (res.ok) {
      const d = await res.json();
      setEmployees(d.employees || []);
      setVerifiers(d.verifiers || []);
      if (d.verifiers?.[0] && !verifierId) setVerifierId(d.verifiers[0].id);
      if (d.employees?.[0] && !vehEmpId) setVehEmpId(d.employees[0].id);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addEmployee(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId, name, mobile, clientDivision, verifierId }),
    });
    const d = await res.json();
    if (!res.ok) toast.error(d.error || "Failed");
    else {
      toast.success(`Employee ${employeeId} added!`);
      setEmployeeId("");
      setName("");
      setMobile("");
      load();
    }
  }

  async function addVehicle(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/vehicles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vehicleNumber: vehNumber, type: vehType, employeeId: vehEmpId }),
    });
    const d = await res.json();
    if (!res.ok) toast.error(d.error || "Failed");
    else {
      toast.success(`Vehicle ${vehNumber} registered!`);
      setVehNumber("");
      load();
    }
  }

  return (
    <AppShell
      role="ADMIN"
      title="Employee & Vehicle Masters"
      subtitle="Maintain master employee records, verifier assignments, and vehicle registrations."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
              <UserPlus className="h-4 w-4 text-violet-400" /> Add Employee Master
            </h3>
            <form onSubmit={addEmployee} className="grid grid-cols-2 gap-3">
              <Input placeholder="EMP004" value={employeeId} onChange={(e) => setEmployeeId(e.target.value.toUpperCase())} required />
              <Input placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input placeholder="10-Digit Mobile" maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))} required />
              <Input placeholder="Client / Division" value={clientDivision} onChange={(e) => setClientDivision(e.target.value)} required />
              <Select value={verifierId} onChange={(e) => setVerifierId(e.target.value)}>
                <option value="">Select Verifier</option>
                {verifiers.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </Select>
              <Button type="submit">Add Employee</Button>
            </form>
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
              <Car className="h-4 w-4 text-cyan-400" /> Add Vehicle Master
            </h3>
            <form onSubmit={addVehicle} className="grid grid-cols-2 gap-3">
              <Input placeholder="KA-01-XY-1234" value={vehNumber} onChange={(e) => setVehNumber(e.target.value.toUpperCase())} required />
              <Select value={vehType} onChange={(e) => setVehType(e.target.value)}>
                <option value="Bike">Bike</option>
                <option value="Car">Car</option>
                <option value="Other">Other</option>
              </Select>
              <Select value={vehEmpId} onChange={(e) => setVehEmpId(e.target.value)}>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.employeeId} — {e.name}</option>)}
              </Select>
              <Button type="submit" variant="secondary">Register Vehicle</Button>
            </form>
          </Card>
        </div>

        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2 pr-4">ID</th>
                  <th className="py-2 pr-4">Employee</th>
                  <th className="py-2 pr-4">Client</th>
                  <th className="py-2 pr-4">Verifier</th>
                  <th className="py-2">Vehicles</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {employees.map((e) => (
                  <tr key={e.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-cyan-300">{e.employeeId}</td>
                    <td className="py-3 pr-4 text-xs text-white">{e.name} ({e.mobile})</td>
                    <td className="py-3 pr-4 text-xs text-slate-300">{e.clientDivision}</td>
                    <td className="py-3 pr-4 text-xs text-violet-300">{e.verifier?.name || "—"}</td>
                    <td className="py-3 text-xs text-slate-300">
                      {e.vehicles.map((v) => `${v.vehicleNumber} (${v.type})`).join(", ") || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

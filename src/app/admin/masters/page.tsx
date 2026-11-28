"use client";

import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { UserPlus, Car } from "lucide-react";
import { toast } from "sonner";

interface SimpleUser {
  id: string;
  name: string;
}

interface EmpRow {
  id: string;
  employeeId: string;
  name: string;
  mobile: string;
  clientDivision: string;
  verifier?: SimpleUser | null;
  hrCoordinator?: SimpleUser | null;
  clientAuthoriser?: SimpleUser | null;
  vehicles: { id: string; vehicleNumber: string; type: string }[];
}

export default function AdminMastersPage() {
  const [employees, setEmployees] = useState<EmpRow[]>([]);
  const [verifiers, setVerifiers] = useState<SimpleUser[]>([]);
  const [hrList, setHrList] = useState<SimpleUser[]>([]);
  const [clientList, setClientList] = useState<SimpleUser[]>([]);

  const [employeeId, setEmployeeId] = useState("");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [clientDivision, setClientDivision] = useState("Infosys");
  const [verifierId, setVerifierId] = useState("");
  const [hrCoordinatorId, setHrCoordinatorId] = useState("");
  const [clientAuthoriserId, setClientAuthoriserId] = useState("");

  const [vehNumber, setVehNumber] = useState("");
  const [vehType, setVehType] = useState("Bike");
  const [vehEmpId, setVehEmpId] = useState("");

  async function load() {
    const res = await fetch("/api/employees");
    if (res.ok) {
      const d = await res.json();
      setEmployees(d.employees || []);
      setVerifiers(d.verifiers || []);
      setHrList(d.hrCoordinators || []);
      setClientList(d.clientAuthorisers || []);
      if (d.verifiers?.[0] && !verifierId) setVerifierId(d.verifiers[0].id);
      if (d.hrCoordinators?.[0] && !hrCoordinatorId) setHrCoordinatorId(d.hrCoordinators[0].id);
      if (d.clientAuthorisers?.[0] && !clientAuthoriserId)
        setClientAuthoriserId(d.clientAuthorisers[0].id);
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
      body: JSON.stringify({
        employeeId,
        name,
        mobile,
        clientDivision,
        verifierId,
        hrCoordinatorId,
        clientAuthoriserId,
      }),
    });
    const d = await res.json();
    if (!res.ok) toast.error(d.error || "Failed");
    else {
      toast.success(`Employee ${employeeId} created with workflow chain (default pw: TripTally@123)`);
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
      title="Employees & Vehicles Master"
      subtitle="Provision employees with full L1 → L2 → L3 workflow assignments and register employee vehicles."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
              <UserPlus className="h-4 w-4 text-violet-400" /> Create Employee &amp; Assign Workflow
            </h3>
            <form onSubmit={addEmployee} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                placeholder="EMP004"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value.toUpperCase())}
                required
              />
              <Input
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <Input
                placeholder="10-Digit Mobile"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
                required
              />
              <Input
                placeholder="Client / Division"
                value={clientDivision}
                onChange={(e) => setClientDivision(e.target.value)}
                required
              />
              <Select value={verifierId} onChange={(e) => setVerifierId(e.target.value)}>
                <option value="">L1: Select Verifier</option>
                {verifiers.map((v) => (
                  <option key={v.id} value={v.id}>
                    L1 Verifier: {v.name}
                  </option>
                ))}
              </Select>
              <Select value={hrCoordinatorId} onChange={(e) => setHrCoordinatorId(e.target.value)}>
                <option value="">L2: Select HR TADA Coordinator</option>
                {hrList.map((h) => (
                  <option key={h.id} value={h.id}>
                    L2 HR: {h.name}
                  </option>
                ))}
              </Select>
              <Select
                value={clientAuthoriserId}
                onChange={(e) => setClientAuthoriserId(e.target.value)}
              >
                <option value="">L3: Select Client Authoriser</option>
                {clientList.map((c) => (
                  <option key={c.id} value={c.id}>
                    L3 Client: {c.name}
                  </option>
                ))}
              </Select>
              <Button type="submit">Create Employee</Button>
            </form>
          </Card>

          <Card className="lg:col-span-5">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
              <Car className="h-4 w-4 text-cyan-400" /> Register Vehicle
            </h3>
            <form onSubmit={addVehicle} className="space-y-3">
              <Input
                placeholder="KA-01-XY-1234"
                value={vehNumber}
                onChange={(e) => setVehNumber(e.target.value.toUpperCase())}
                required
              />
              <Select value={vehType} onChange={(e) => setVehType(e.target.value)}>
                <option value="Bike">Bike</option>
                <option value="Car">Car</option>
                <option value="Other">Other</option>
              </Select>
              <Select value={vehEmpId} onChange={(e) => setVehEmpId(e.target.value)}>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.employeeId} — {e.name}
                  </option>
                ))}
              </Select>
              <Button type="submit" variant="secondary" className="w-full">
                Register Vehicle
              </Button>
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
                  <th className="py-2 pr-4">Workflow Chain (L1 → L2 → L3)</th>
                  <th className="py-2">Vehicles</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {employees.map((e) => (
                  <tr key={e.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-cyan-300">{e.employeeId}</td>
                    <td className="py-3 pr-4 text-xs text-white">
                      {e.name} ({e.mobile})
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-300">{e.clientDivision}</td>
                    <td className="py-3 pr-4 text-xs text-violet-300">
                      {e.verifier?.name || "—"} → {e.hrCoordinator?.name || "HR Queue"} →{" "}
                      {e.clientAuthoriser?.name || "Client Queue"}
                    </td>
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

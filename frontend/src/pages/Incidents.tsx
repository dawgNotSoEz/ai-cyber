import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import { Button } from "../components/Button";
import { api } from "../services/api";
import { titleCase } from "../lib/utils";
import { useIncidents } from "../hooks/useIncidents";

const categories = ["PHISHING", "MALWARE", "RANSOMWARE", "DATA_BREACH", "WEB_ATTACK", "NETWORK_INTRUSION", "SOCIAL_ENGINEERING", "CREDENTIAL_THEFT", "INSIDER_THREAT", "DDOS", "SQL_INJECTION", "OTHER"];
const severities = ["", "LOW", "MEDIUM", "HIGH", "CRITICAL"];
const statuses = ["", "REPORTED", "UNDER_REVIEW", "INVESTIGATING", "CONTAINED", "RESOLVED", "CLOSED"];

export function Incidents() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [form, setForm] = useState({ title: "", description: "", category: "PHISHING" });
  const { data } = useIncidents({ search, severity, status, category });
  const create = useMutation({
    mutationFn: async () => api.post("/incidents", form),
    onSuccess: () => {
      setForm({ title: "", description: "", category: "PHISHING" });
      qc.invalidateQueries({ queryKey: ["incidents"] });
    }
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    create.mutate();
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <section className="space-y-4">
        <div className="glass grid gap-3 rounded-lg p-3 md:grid-cols-[1fr_160px_170px_190px]">
          <div className="flex items-center gap-3">
          <Search className="text-slate-400" size={18} />
          <input className="w-full bg-transparent text-sm outline-none" placeholder="Search incidents, IDs, indicators..." value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <select className="input py-2" value={severity} onChange={(event) => setSeverity(event.target.value)}>
            {severities.map((item) => <option key={item} value={item}>{item || "All severities"}</option>)}
          </select>
          <select className="input py-2" value={status} onChange={(event) => setStatus(event.target.value)}>
            {statuses.map((item) => <option key={item} value={item}>{item ? titleCase(item) : "All statuses"}</option>)}
          </select>
          <select className="input py-2" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((item) => <option key={item} value={item}>{titleCase(item)}</option>)}
          </select>
        </div>
        <div className="glass overflow-hidden rounded-lg">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-slate-400">
              <tr>
                <th className="p-4">Incident</th>
                <th className="p-4">Category</th>
                <th className="p-4">Severity</th>
                <th className="p-4">Status</th>
                <th className="p-4">Risk</th>
                <th className="p-4">Analyst</th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((incident) => (
                <tr key={incident.id} className="border-b border-line/70 hover:bg-white/[0.03]">
                  <td className="p-4">
                    <Link className="font-semibold text-cyanx" to={`/app/incidents/${incident.id}`}>{incident.incidentId}</Link>
                    <p className="mt-1 text-slate-300">{incident.title}</p>
                  </td>
                  <td className="p-4">{titleCase(incident.category)}</td>
                  <td className="p-4">{incident.severity}</td>
                  <td className="p-4">{titleCase(incident.status)}</td>
                  <td className="p-4">{incident.riskScore}</td>
                  <td className="p-4">{incident.assignedAnalyst?.fullName ?? "Unassigned"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <form onSubmit={submit} className="glass h-fit rounded-lg p-5">
        <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold"><Plus size={18} /> Report incident</h2>
        <label className="mb-4 block text-sm">
          Title
          <input className="input mt-2" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
        </label>
        <label className="mb-4 block text-sm">
          Category
          <select className="input mt-2" value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}>
            {categories.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <label className="mb-5 block text-sm">
          Description
          <textarea className="input mt-2 min-h-36" value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} />
        </label>
        <Button className="w-full" type="submit" disabled={create.isPending}>Submit and analyze</Button>
      </form>
    </div>
  );
}

import { useParams } from "react-router-dom";
import { FormEvent, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Brain, FileArchive, ShieldAlert, Upload } from "lucide-react";
import { Button } from "../components/Button";
import { api } from "../services/api";
import type { Incident } from "../types";
import { titleCase } from "../lib/utils";

export function IncidentDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [status, setStatus] = useState("UNDER_REVIEW");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const { data } = useQuery({ queryKey: ["incident", id], queryFn: async () => (await api.get(`/incidents/${id}`)).data.data as Incident, retry: false });
  const updateStatus = useMutation({
    mutationFn: async () => api.put(`/incidents/${id}/status`, { status, notes }),
    onSuccess: () => {
      setNotes("");
      qc.invalidateQueries({ queryKey: ["incident", id] });
    }
  });
  const uploadEvidence = useMutation({
    mutationFn: async () => {
      const body = new FormData();
      body.append("incidentId", id ?? "");
      if (file) body.append("file", file);
      body.append("description", description);
      return api.post("/evidence/upload", body, { headers: { "Content-Type": "multipart/form-data" } });
    },
    onSuccess: () => {
      setFile(null);
      setDescription("");
      qc.invalidateQueries({ queryKey: ["incident", id] });
    }
  });
  const ai = data?.aiReports?.[0];
  if (!data) return <div className="glass rounded-lg p-6">Loading incident...</div>;

  return (
    <div className="space-y-6">
      <section className="glass rounded-lg p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-cyanx">{data.incidentId}</p>
            <h2 className="mt-1 text-3xl font-bold">{data.title}</h2>
            <p className="mt-3 max-w-3xl text-slate-300">{data.description}</p>
          </div>
          <div className="rounded-lg border border-line px-4 py-3 text-right">
            <p className="text-sm text-slate-400">Risk score</p>
            <p className="text-3xl font-bold text-cyanx">{data.riskScore}</p>
          </div>
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-4">
          {[
            ["Category", titleCase(data.category)],
            ["Severity", data.severity],
            ["Status", titleCase(data.status)],
            ["Analyst", data.assignedAnalyst?.fullName ?? "Unassigned"]
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg border border-line bg-white/[0.03] p-4">
              <p className="text-xs text-slate-400">{label}</p>
              <p className="mt-1 font-semibold">{value}</p>
            </div>
          ))}
        </div>
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="glass rounded-lg p-6">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold"><Brain size={18} /> AI intelligence</h3>
          <p className="text-sm leading-6 text-slate-300">{ai?.reasoning ?? "No AI report generated yet."}</p>
          <div className="mt-4 text-sm">
            <p className="text-slate-400">Confidence</p>
            <p className="text-2xl font-bold text-cyanx">{ai?.confidence ?? 0}%</p>
          </div>
          <ul className="mt-5 space-y-2 text-sm text-slate-300">
            {(ai?.recommendedActions ?? []).map((action) => <li key={action} className="rounded-lg border border-line p-3">{action}</li>)}
          </ul>
        </section>
        <section className="glass rounded-lg p-6">
          <h3 className="mb-4 flex items-center gap-2 text-lg font-semibold"><FileArchive size={18} /> Evidence and custody</h3>
          <form
            className="rounded-lg border border-dashed border-cyan-300/30 p-4"
            onSubmit={(event: FormEvent) => {
              event.preventDefault();
              uploadEvidence.mutate();
            }}
          >
            <input className="input" type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
            <input className="input mt-3" placeholder="Evidence description" value={description} onChange={(event) => setDescription(event.target.value)} />
            <Button className="mt-3 w-full" disabled={!file || uploadEvidence.isPending}>
              <Upload size={16} /> Upload evidence
            </Button>
          </form>
          <div className="mt-4 space-y-3">
            {(data.evidence ?? []).map((item) => (
              <div key={item.id} className="rounded-lg border border-line p-3 text-sm">
                <p className="font-semibold">{item.originalName}</p>
                <p className="mt-1 break-all text-xs text-slate-400">SHA256: {item.fileHash}</p>
              </div>
            ))}
          </div>
          <h3 className="mb-3 mt-6 flex items-center gap-2 text-lg font-semibold"><ShieldAlert size={18} /> Investigation notes</h3>
          <div className="grid gap-3">
            <select className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
              {["UNDER_REVIEW", "INVESTIGATING", "CONTAINED", "RESOLVED", "CLOSED"].map((item) => <option key={item}>{item}</option>)}
            </select>
            <textarea className="input min-h-32" placeholder="Forensic notes, containment actions, remediation timeline" value={notes} onChange={(event) => setNotes(event.target.value)} />
            <Button type="button" onClick={() => updateStatus.mutate()} disabled={updateStatus.isPending}>Update workflow</Button>
          </div>
          {data.investigationNotes && <p className="mt-4 whitespace-pre-wrap rounded-lg border border-line p-3 text-sm text-slate-300">{data.investigationNotes}</p>}
        </section>
      </div>
    </div>
  );
}

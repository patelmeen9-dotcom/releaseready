"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { Activity, ArrowRight, Boxes, ChevronRight, CircleAlert, Network, Pencil, Plus, Search, ShieldCheck, Trash2 } from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { StatusBadge, RiskBadge } from "@/components/status-badge";
import { StatCard } from "@/components/stat-card";
import { EmptyState, FormError } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { FormField, parseList, listToText } from "@/components/form-fields";
import { useData } from "@/lib/data/store";
import { relativeTime } from "@/lib/format";
import type { ImpactAssessment } from "@/lib/data/types";

export default function ImpactAnalysisPage() {
  const { data, createImpact, updateImpact, deleteImpact } = useData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("All risk levels");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ImpactAssessment | null>(null);
  const [deleting, setDeleting] = useState<ImpactAssessment | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const assessments = useMemo(() => data?.impactAssessments ?? [], [data]);
  const visible = useMemo(() => {
    if (!data) return [];
    return assessments.filter((a) => {
      const cr = data.changeRequests.find((c) => c.id === a.changeRequestId);
      const project = data.projects.find((p) => p.id === a.projectId);
      return `${a.id} ${a.changeRequestId} ${cr?.title ?? ""} ${project?.name ?? ""} ${a.owner}`.toLowerCase().includes(search.toLowerCase());
    }).filter((a) => riskFilter === "All risk levels" || a.risk === riskFilter)
      .filter((a) => statusFilter === "All statuses" || a.status === statusFilter);
  }, [data, assessments, search, riskFilter, statusFilter]);

  if (!data) return null;
  const selected = visible.find((a) => a.id === selectedId) ?? visible[0] ?? null;
  const crTitle = (id: string) => data.changeRequests.find((c) => c.id === id)?.title ?? id;
  const projectName = (id: string) => data.projects.find((p) => p.id === id)?.name ?? "—";

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const crId = String(fd.get("changeRequestId") ?? "");
    if (!crId) { setFormError("Select a change request for this assessment."); return; }
    const input = {
      changeRequestId: crId,
      owner: String(fd.get("owner") ?? "").trim() || data!.settings.displayName,
      risk: String(fd.get("risk")) as ImpactAssessment["risk"],
      status: String(fd.get("status")) as ImpactAssessment["status"],
      modules: parseList(String(fd.get("modules") ?? "")),
      components: parseList(String(fd.get("components") ?? "")),
      dependencies: parseList(String(fd.get("dependencies") ?? "")),
      summary: String(fd.get("summary") ?? "").trim(),
    };
    if (editing) updateImpact(editing.id, input); else createImpact(input);
    setEditing(null); setDialogOpen(false); setFormError(null);
  }

  const formOpen = dialogOpen || editing !== null;

  return (
    <div className="space-y-6">
      <PageHeading title="Impact Analysis" description="Understand affected systems, dependencies, and risk before changes move forward." actions={<Button onClick={() => { setEditing(null); setFormError(null); setDialogOpen(true); }}><Plus size={15} /> New assessment</Button>} />
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Assessments in queue" value={assessments.length} icon={Activity} />
        <StatCard label="High-risk changes" value={assessments.filter((a) => a.risk === "High").length} icon={CircleAlert} tone="rose" />
        <StatCard label="Modules affected" value={new Set(assessments.flatMap((a) => a.modules)).size} icon={Boxes} tone="sky" />
        <StatCard label="Assessments complete" value={assessments.filter((a) => a.status === "Complete").length} icon={ShieldCheck} tone="emerald" />
      </section>
      <section className="grid gap-5 xl:grid-cols-[minmax(300px,0.82fr)_minmax(0,1.55fr)]">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4">
            <div className="mb-3"><h2 className="text-sm font-semibold text-slate-900">Assessment queue</h2><p className="mt-0.5 text-xs text-slate-500">Select a request to inspect its footprint</p></div>
            <div className="flex flex-wrap gap-2">
              <label className="relative min-w-[140px] flex-1"><Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><Input aria-label="Search assessments" className="pl-8" placeholder="Search assessments" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
              <Select aria-label="Filter by risk" className="min-w-[130px]" value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)}><option>All risk levels</option><option>High</option><option>Medium</option><option>Low</option></Select>
              <Select aria-label="Filter by status" className="min-w-[130px]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}><option>All statuses</option><option>In progress</option><option>Needs review</option><option>Complete</option></Select>
            </div>
          </div>
          {visible.length === 0 ? <EmptyState title="No assessments match" description={assessments.length === 0 ? "Create an assessment linked to a change request." : "Try adjusting your search or filters."} /> : (
            <div className="divide-y divide-slate-100">{visible.map((a) => (
              <div key={a.id} className={`flex w-full items-start gap-1 px-2 py-2 transition-colors ${selected?.id === a.id ? "bg-indigo-50/70" : "hover:bg-slate-50"}`}>
                <button onClick={() => setSelectedId(a.id)} className="min-w-0 flex-1 px-2 py-2 text-left">
                  <div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="text-xs font-semibold text-indigo-700">{a.id} · {a.changeRequestId} <span className="font-normal text-slate-400">· {projectName(a.projectId)}</span></div><div className="mt-1 truncate text-xs font-semibold text-slate-800">{crTitle(a.changeRequestId)}</div></div><ChevronRight size={15} className={`mt-1 shrink-0 ${selected?.id === a.id ? "text-indigo-700" : "text-slate-300"}`} /></div>
                  <div className="mt-3 flex items-center justify-between"><span className="flex gap-1.5"><StatusBadge status={a.status} /><RiskBadge risk={a.risk} /></span><span className="text-xs text-slate-500">{relativeTime(a.updatedAt)}</span></div>
                </button>
                <div className="flex flex-col gap-1 pt-2">
                  <button aria-label={`Edit ${a.id}`} className="rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" onClick={() => { setEditing(a); setFormError(null); }}><Pencil size={14} /></button>
                  <button aria-label={`Delete ${a.id}`} className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500" onClick={() => setDeleting(a)}><Trash2 size={14} /></button>
                </div>
              </div>))}
            </div>
          )}
        </div>

        {selected ? (
          <div className="space-y-5">
            <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><div className="text-xs font-semibold uppercase tracking-wide text-indigo-700">{selected.id} · {selected.changeRequestId} · {projectName(selected.projectId)}</div><h2 className="mt-1.5 text-lg font-bold tracking-tight text-slate-900">{crTitle(selected.changeRequestId)}</h2><p className="mt-1 text-xs text-slate-500">Assessment owner: {selected.owner} · Updated {relativeTime(selected.updatedAt)}</p></div>
                <div className="flex flex-wrap gap-2"><StatusBadge status={selected.status} /><RiskBadge risk={selected.risk} /></div>
              </div>
              <div className="mt-5 rounded-md border border-slate-100 bg-slate-50/70 p-4"><div className="flex items-center gap-2 text-xs font-semibold text-slate-800"><Activity size={14} className="text-indigo-700" />Impact summary</div><p className="mt-2 text-xs leading-5 text-slate-600">{selected.summary || "No summary provided."}</p></div>
              <div className="mt-4 flex flex-wrap gap-2"><Button variant="secondary" size="sm" onClick={() => { setEditing(selected); setFormError(null); }}><Pencil size={13} /> Edit assessment</Button><Button variant="secondary" size="sm" className="border-rose-200 text-rose-700 hover:bg-rose-50" onClick={() => setDeleting(selected)}><Trash2 size={13} /> Delete</Button></div>
            </section>
            <div className="grid gap-5 md:grid-cols-2">
              <TagList title="Affected modules" items={selected.modules} icon={Boxes} />
              <TagList title="Affected components" items={selected.components} icon={Network} mono />
              <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:col-span-2"><div className="mb-4 flex items-center gap-2"><Network size={15} className="text-slate-400" /><h3 className="text-xs font-semibold text-slate-900">Dependencies &amp; coordination</h3></div>
                {selected.dependencies.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{selected.dependencies.map((dep, i) => <div key={dep} className="flex items-start gap-2.5 rounded-md border border-slate-100 p-3"><span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i === 0 && selected.risk === "High" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{i + 1}</span><div><div className="text-xs font-medium text-slate-700">{dep}</div><div className="mt-1 text-xs text-slate-400">{i === 0 && selected.risk === "High" ? "Confirm readiness" : "Dependency identified"}</div></div></div>)}</div> : <p className="text-xs text-slate-500">No dependencies recorded.</p>}
              </section>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-4 py-3"><span className="text-xs text-slate-500">Structured manual assessment. AI-based analysis is planned for a later phase.</span><Link href={`/change-requests/${selected.changeRequestId}`} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900">Open change request <ArrowRight size={13} /></Link></div>
          </div>
        ) : <div className="flex items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">Choose an assessment from the queue, or create a new one.</div>}
      </section>

      <Dialog open={formOpen} onClose={() => { setDialogOpen(false); setEditing(null); }} title={editing ? `Edit ${editing.id}` : "Create impact assessment"} description="Link the assessment to a change request. One item per line for lists." wide>
        <form className="space-y-4" onSubmit={handleSubmit} key={editing?.id ?? "new"}>
          <FormError message={formError} />
          <FormField label="Change request"><Select name="changeRequestId" className="w-full" defaultValue={editing?.changeRequestId ?? data.changeRequests[0]?.id ?? ""}>{data.changeRequests.map((c) => <option key={c.id} value={c.id}>{c.id} — {c.title}</option>)}</Select></FormField>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField label="Owner"><Input name="owner" defaultValue={editing?.owner} /></FormField>
            <FormField label="Risk level"><Select name="risk" className="w-full" defaultValue={editing?.risk ?? "Medium"}><option>Low</option><option>Medium</option><option>High</option></Select></FormField>
            <FormField label="Status"><Select name="status" className="w-full" defaultValue={editing?.status ?? "In progress"}><option>In progress</option><option>Needs review</option><option>Complete</option></Select></FormField>
          </div>
          <FormField label="Impact summary"><Textarea name="summary" defaultValue={editing?.summary} placeholder="Summarize the impact and rollout considerations" /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Affected modules (one per line)"><Textarea name="modules" defaultValue={editing ? listToText(editing.modules) : ""} placeholder={"Settlement\nLedger"} /></FormField>
            <FormField label="Affected components (one per line)"><Textarea name="components" defaultValue={editing ? listToText(editing.components) : ""} placeholder={"settlement-worker\nledger-api"} /></FormField>
          </div>
          <FormField label="Dependencies (one per line)"><Textarea name="dependencies" defaultValue={editing ? listToText(editing.dependencies) : ""} placeholder={"FX rate service"} /></FormField>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => { setDialogOpen(false); setEditing(null); }}>Cancel</Button><Button type="submit">{editing ? "Save changes" : "Create assessment"}</Button></div>
        </form>
      </Dialog>
      <ConfirmDialog open={deleting !== null} onClose={() => setDeleting(null)} onConfirm={() => deleting && deleteImpact(deleting.id)} title="Delete impact assessment?" message={`Deleting ${deleting?.id} will remove this assessment only. The linked change request will not be deleted.`} />
    </div>
  );
}

function TagList({ title, items, icon: Icon, mono = false }: { title: string; items: string[]; icon: typeof Boxes; mono?: boolean }) {
  return <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center gap-2"><Icon size={15} className="text-slate-400" /><h3 className="text-xs font-semibold text-slate-900">{title}</h3></div>{items.length ? <div className="space-y-2">{items.map((item) => <div key={item} className={`rounded-md border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs text-slate-700 ${mono ? "font-mono" : "font-medium"}`}>{item}</div>)}</div> : <p className="text-xs text-slate-500">None recorded.</p>}</section>;
}

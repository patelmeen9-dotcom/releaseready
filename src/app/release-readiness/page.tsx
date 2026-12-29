"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { ArrowRight, CalendarDays, CircleAlert, CircleCheck, Clock3, Gauge, GitPullRequest, Pencil, Plus, Trash2 } from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { StatusBadge } from "@/components/status-badge";
import { StatCard } from "@/components/stat-card";
import { EmptyState, FormError } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { FormField } from "@/components/form-fields";
import { useData } from "@/lib/data/store";
import { calculateReadiness } from "@/lib/data/calculations";
import { formatDate, todayIsoDate } from "@/lib/format";
import type { Release } from "@/lib/data/types";

export default function ReleaseReadinessPage() {
  const { data, createRelease, updateRelease, deleteRelease } = useData();
  const [projectFilter, setProjectFilter] = useState("All projects");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Release | null>(null);
  const [deleting, setDeleting] = useState<Release | null>(null);
  const [formProjectId, setFormProjectId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const releases = useMemo(() => data?.releases ?? [], [data]);
  const visible = useMemo(() => releases.filter((r) => projectFilter === "All projects" || r.projectId === projectFilter), [releases, projectFilter]);

  if (!data) return null;
  const selected = visible.find((r) => r.id === selectedId) ?? visible[0] ?? null;
  const projectName = (id: string) => data.projects.find((p) => p.id === id)?.name ?? "—";
  const selectedReadiness = selected ? calculateReadiness(data, selected) : null;
  const formProject = formProjectId || editing?.projectId || data.projects[0]?.id || "";
  const formCrs = data.changeRequests.filter((c) => c.projectId === formProject);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const version = String(fd.get("version") ?? "").trim();
    if (!version) { setFormError("Release version is required."); return; }
    const pid = String(fd.get("projectId") ?? "");
    const checkedIds = fd.getAll("changeRequestIds").map(String);
    const input = { projectId: pid, version, plannedDate: String(fd.get("plannedDate") ?? todayIsoDate()), changeRequestIds: checkedIds, notes: String(fd.get("notes") ?? "").trim(), owner: String(fd.get("owner") ?? "").trim() || data!.settings.displayName };
    if (editing) updateRelease(editing.id, input); else createRelease(input);
    setEditing(null); setDialogOpen(false); setFormError(null);
  }

  const formOpen = dialogOpen || editing !== null;
  const totalBlockers = releases.reduce((sum, r) => sum + calculateReadiness(data, r).blockers, 0);

  return (
    <div className="space-y-6">
      <PageHeading title="Release Readiness" description="A clear view of upcoming releases, outstanding work, and delivery confidence." actions={<>
        <Select aria-label="Filter releases by project" className="min-w-[170px]" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}><option value="All projects">All projects</option>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
        <Button onClick={() => { setEditing(null); setFormProjectId(""); setFormError(null); setDialogOpen(true); }}><Plus size={15} /> New release</Button>
      </>} />
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Upcoming releases" value={releases.length} icon={CalendarDays} />
        <StatCard label="On track / ready" value={releases.filter((r) => calculateReadiness(data, r).status !== "At risk").length} icon={CircleCheck} tone="emerald" />
        <StatCard label="At risk" value={releases.filter((r) => calculateReadiness(data, r).status === "At risk").length} icon={CircleAlert} tone="rose" />
        <StatCard label="Open blockers" value={totalBlockers} icon={Gauge} tone="amber" />
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-semibold text-slate-900">Release portfolio</h2><p className="mt-0.5 text-xs text-slate-500">Readiness = 40% approved CRs + 40% passed UAT + 20% blocker health. See the selected release for its breakdown.</p></div>
          {releases.length === 0 ? <EmptyState title="No releases yet" description="Create a release and associate change requests to track readiness." action={<Button onClick={() => setDialogOpen(true)}><Plus size={15} /> New release</Button>} /> : visible.length === 0 ? <EmptyState title="No releases for this project" description="Try another project filter." /> : (
            <div className="table-scroll"><table className="w-full text-left"><thead><tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-semibold uppercase tracking-wide text-slate-400"><th className="px-5 py-3">Release</th><th className="px-4 py-3">Planned date</th><th className="px-4 py-3">Readiness</th><th className="px-4 py-3">UAT</th><th className="px-4 py-3">Open CRs</th><th className="px-4 py-3">Blockers</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody className="divide-y divide-slate-100">{visible.map((r) => {
                const readiness = calculateReadiness(data, r);
                const isSel = selected?.id === r.id;
                return (
                  <tr key={r.id} onClick={() => setSelectedId(r.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelectedId(r.id); } }} tabIndex={0} aria-selected={isSel} aria-label={`Select release ${projectName(r.projectId)} ${r.version}`} className={`cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${isSel ? "bg-indigo-50/50" : "hover:bg-slate-50/70"}`}>
                    <td className="px-5 py-4"><div className="text-xs font-semibold text-slate-800">{projectName(r.projectId)}</div><div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">Release {r.version} <StatusBadge status={readiness.status} /></div></td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600">{formatDate(r.plannedDate)}</td>
                    <td className="px-4 py-4"><div className="flex min-w-[98px] items-center gap-2"><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${readiness.status === "At risk" ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${readiness.score}%` }} /></div><span className="text-xs font-semibold tabular-nums text-slate-700">{readiness.score}%</span></div></td>
                    <td className="px-4 py-4 text-xs text-slate-600">{readiness.uatPercent}%</td>
                    <td className="px-4 py-4 text-xs text-slate-600">{readiness.openCrCount}</td>
                    <td className="px-4 py-4"><span className={`text-xs font-semibold ${readiness.blockers ? "text-rose-700" : "text-emerald-700"}`}>{readiness.blockers}</span></td>
                    <td className="px-4 py-4"><div className="flex gap-1">
                      <button aria-label={`Edit release ${r.version}`} className="rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" onClick={(e) => { e.stopPropagation(); setEditing(r); setFormProjectId(r.projectId); setFormError(null); }}><Pencil size={15} /></button>
                      <button aria-label={`Delete release ${r.version}`} className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500" onClick={(e) => { e.stopPropagation(); setDeleting(r); }}><Trash2 size={15} /></button>
                    </div></td>
                  </tr>
                );
              })}</tbody></table></div>
          )}
        </section>

        {selected && selectedReadiness ? (
          <section className="h-fit rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5"><div className="flex items-start justify-between gap-2"><div><div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Selected release</div><h2 className="mt-1 text-base font-bold text-slate-900">{projectName(selected.projectId)} {selected.version}</h2></div><StatusBadge status={selectedReadiness.status} /></div><div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><CalendarDays size={13} /> Planned {formatDate(selected.plannedDate)}</div></div>
            <div className="space-y-5 p-5">
              <div><div className="mb-2 flex items-center justify-between text-xs"><span className="font-medium text-slate-600">Overall readiness</span><span className="font-bold text-slate-900">{selectedReadiness.score}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${selectedReadiness.status === "At risk" ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${selectedReadiness.score}%` }} /></div>
                <ul className="mt-3 space-y-1 text-xs text-slate-500">
                  <li>Approved CRs: {selectedReadiness.crApprovedPercent}% (40% weight)</li>
                  <li>UAT passed: {selectedReadiness.uatPassed}/{selectedReadiness.uatTotal} cases · {selectedReadiness.uatPercent}% (40% weight)</li>
                  <li>Blockers: {selectedReadiness.blockers} — {selectedReadiness.failedUat} failed UAT, {selectedReadiness.blockedUat} blocked UAT, {selectedReadiness.changesRequestedCrs} CR(s) with changes requested (20% blocker-health weight)</li>
                </ul>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-md border border-slate-100 bg-slate-50/70 p-3"><div className="flex items-center gap-1.5 text-xs text-slate-500"><Gauge size={12} /> UAT complete</div><div className="mt-1.5 text-lg font-bold text-slate-900">{selectedReadiness.uatPercent}%</div></div>
                <div className="rounded-md border border-slate-100 bg-slate-50/70 p-3"><div className="flex items-center gap-1.5 text-xs text-slate-500"><GitPullRequest size={12} /> Open CRs</div><div className="mt-1.5 text-lg font-bold text-slate-900">{selectedReadiness.openCrCount}</div></div>
              </div>
              <div><div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-800"><CircleAlert size={14} className="text-amber-600" />Outstanding blockers ({selectedReadiness.blockers})</div><p className="rounded-md border border-amber-100 bg-amber-50/70 p-3 text-xs leading-5 text-amber-900">{selected.notes || "No release notes."}</p></div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={() => { setEditing(selected); setFormProjectId(selected.projectId); setFormError(null); }}><Pencil size={13} /> Edit</Button>
                <Button variant="secondary" size="sm" className="border-rose-200 text-rose-700 hover:bg-rose-50" onClick={() => setDeleting(selected)}><Trash2 size={13} /> Delete</Button>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-4"><div className="text-xs text-slate-500">Release owner <span className="ml-1 font-semibold text-slate-700">{selected.owner}</span></div><Link href={`/change-requests?project=${selected.projectId}`} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900">Review CRs <ArrowRight size={12} /></Link></div>
            </div>
          </section>
        ) : <div className="flex h-fit items-center justify-center rounded-lg border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">No release selected.</div>}
      </div>
      <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500"><Clock3 size={14} className="shrink-0 text-slate-400" />Readiness is calculated live from associated change requests, UAT results, and blockers. A release with no associated CRs scores 0%.</div>

      <Dialog open={formOpen} onClose={() => { setDialogOpen(false); setEditing(null); }} title={editing ? `Edit release ${editing.version}` : "Create release"} description="Associate change requests from the same project to drive readiness." wide>
        <form className="space-y-4" onSubmit={handleSubmit} key={editing?.id ?? "new"}>
          <FormError message={formError} />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Project"><Select name="projectId" className="w-full" value={formProject} onChange={(e) => setFormProjectId(e.target.value)}>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></FormField>
            <FormField label="Version"><Input required name="version" defaultValue={editing?.version} placeholder="e.g. 2.9.0" /></FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Planned date"><Input type="date" name="plannedDate" defaultValue={editing?.plannedDate ?? todayIsoDate()} /></FormField>
            <FormField label="Owner"><Input name="owner" defaultValue={editing?.owner} /></FormField>
          </div>
          <FormField label="Release notes"><Textarea name="notes" defaultValue={editing?.notes} placeholder="Notes, risks, and sign-offs" /></FormField>
          <fieldset>
            <legend className="mb-2 text-xs font-medium text-slate-700">Associated change requests ({projectName(formProject)})</legend>
            {formCrs.length === 0 ? <p className="text-xs text-slate-500">No change requests exist for this project yet.</p> : (
              <div className="max-h-[180px] space-y-1 overflow-y-auto rounded-md border border-slate-200 p-2">
                {formCrs.map((c) => (
                  <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-slate-50">
                    <input type="checkbox" name="changeRequestIds" value={c.id} defaultChecked={editing?.changeRequestIds.includes(c.id)} className="size-4 accent-indigo-700" />
                    <span className="font-semibold text-indigo-700">{c.id}</span><span className="truncate text-slate-700">{c.title}</span><span className="ml-auto shrink-0 text-slate-400">{c.status}</span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => { setDialogOpen(false); setEditing(null); }}>Cancel</Button><Button type="submit">{editing ? "Save changes" : "Create release"}</Button></div>
        </form>
      </Dialog>
      <ConfirmDialog open={deleting !== null} onClose={() => setDeleting(null)} onConfirm={() => deleting && deleteRelease(deleting.id)} title="Delete release?" message={`Deleting release ${deleting?.version} will remove the release only. Associated change requests will not be deleted.`} />
    </div>
  );
}

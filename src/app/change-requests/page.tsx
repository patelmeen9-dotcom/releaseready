"use client";

import Link from "next/link";
import { Suspense, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDownUp, ArrowRight, Download, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeading } from "@/components/page-heading";
import { StatusBadge, PriorityBadge } from "@/components/status-badge";
import { Avatar } from "@/components/avatar";
import { StatCard } from "@/components/stat-card";
import { EmptyState, FormError } from "@/components/states";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { FormField } from "@/components/form-fields";
import { useData } from "@/lib/data/store";
import { formatDate } from "@/lib/format";
import type { ChangeRequest } from "@/lib/data/types";
import { GitPullRequest, CircleAlert, CircleCheck } from "lucide-react";

const STATUSES: ChangeRequest["status"][] = ["Draft", "In review", "Impact assessment", "UAT in progress", "Approved", "Rejected", "Changes requested"];

function ChangeRequestsContent() {
  const { data, createChangeRequest, updateChangeRequest, deleteChangeRequest } = useData();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [status, setStatus] = useState("All statuses");
  const [priority, setPriority] = useState("All priorities");
  const [projectId, setProjectId] = useState(() => searchParams.get("project") ?? "");
  const [dialogOpen, setDialogOpen] = useState(() => searchParams.get("create") === "1");
  const [formProjectId, setFormProjectId] = useState(() => searchParams.get("project") ?? "");
  const [editing, setEditing] = useState<ChangeRequest | null>(null);
  const [deleting, setDeleting] = useState<ChangeRequest | null>(null);
  const [ascending, setAscending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const requests = useMemo(() => data?.changeRequests ?? [], [data]);
  const projects = useMemo(() => data?.projects ?? [], [data]);
  const visible = useMemo(() => requests
    .filter((r) => `${r.id} ${r.title} ${r.requester}`.toLowerCase().includes(search.toLowerCase()))
    .filter((r) => !projectId || r.projectId === projectId)
    .filter((r) => status === "All statuses" || r.status === status)
    .filter((r) => priority === "All priorities" || r.priority === priority)
    .sort((a, b) => ascending ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt)), [requests, search, projectId, status, priority, ascending]);

  if (!data) return null;
  const projectName = (id: string) => projects.find((p) => p.id === id)?.name ?? "—";

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") ?? "").trim();
    if (!title) { setFormError("Request title is required."); return; }
    const pid = String(fd.get("project") ?? "");
    if (!pid) { setFormError("Select a project for this request."); return; }
    const input = {
      projectId: pid, title,
      description: String(fd.get("description") ?? "").trim(),
      justification: String(fd.get("justification") ?? "").trim() || "Business justification to be completed.",
      proposedChange: String(fd.get("proposedChange") ?? "").trim() || "Proposed changes to be scoped by the project team.",
      priority: String(fd.get("priority")) as ChangeRequest["priority"],
      status: (editing ? editing.status : "Draft") as ChangeRequest["status"],
      requester: String(fd.get("requester") ?? "").trim() || data!.settings.displayName,
    };
    if (editing) { updateChangeRequest(editing.id, input); setNotice(`${editing.id} updated.`); }
    else { createChangeRequest(input); setNotice("Change request created as Draft."); }
    setEditing(null); setDialogOpen(false); setFormError(null);
  }

  function exportRequests() {
    const header = ["CR ID", "Title", "Project", "Priority", "Status", "Requester", "Created"];
    const rows = visible.map((r) => [r.id, r.title, projectName(r.projectId), r.priority, r.status, r.requester, formatDate(r.createdAt)]);
    const csv = [header, ...rows].map((row) => row.map((v) => `"${v.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "release-ready-change-requests.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  const formOpen = dialogOpen || editing !== null;

  return (
    <div className="space-y-6">
      <PageHeading title="Change Requests" description="Track proposed changes from intake through approval, UAT, and release." actions={<><Button variant="secondary" onClick={exportRequests}><Download size={15} /> Export</Button><Button onClick={() => { setEditing(null); setFormProjectId(projectId); setFormError(null); setDialogOpen(true); }}><Plus size={15} /> Create request</Button></>} />
      {notice && <div role="status" className="flex items-center justify-between rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"><span>{notice}</span><button className="font-semibold" onClick={() => setNotice(null)}>Dismiss</button></div>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Open requests" value={requests.filter((r) => r.status !== "Approved" && r.status !== "Rejected").length} detail="Across all projects" icon={GitPullRequest} />
        <StatCard label="Awaiting review" value={requests.filter((r) => r.status === "In review").length} detail="Needs a decision" icon={CircleAlert} tone="amber" />
        <StatCard label="High priority" value={requests.filter((r) => r.priority === "High" || r.priority === "Critical").length} detail="Requires attention" icon={CircleAlert} tone="rose" />
        <StatCard label="Approved" value={requests.filter((r) => r.status === "Approved").length} detail="Ready for release" icon={CircleCheck} tone="emerald" />
      </div>
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <div><h2 className="text-sm font-semibold text-slate-900">All requests <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">{visible.length}</span></h2><p className="mt-0.5 text-xs text-slate-500">Review, prioritize, and track incoming changes</p></div>
          <div className="flex flex-wrap gap-2">
            <label className="relative min-w-[180px] flex-1 xl:flex-none"><Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><Input aria-label="Search change requests" className="pl-8 xl:w-[205px]" placeholder="Search requests" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
            <Select aria-label="Filter by project" className="min-w-[150px]" value={projectId} onChange={(e) => setProjectId(e.target.value)}><option value="">All projects</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select>
            <Select aria-label="Filter by status" className="min-w-[140px]" value={status} onChange={(e) => setStatus(e.target.value)}><option>All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Select>
            <Select aria-label="Filter by priority" className="min-w-[130px]" value={priority} onChange={(e) => setPriority(e.target.value)}><option>All priorities</option><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></Select>
            <Button variant="secondary" size="icon" aria-label="Sort by created date" title="Sort by created date" onClick={() => setAscending(!ascending)}><ArrowDownUp size={15} /></Button>
          </div>
        </div>
        {requests.length === 0 ? <EmptyState title="No change requests yet" description="Create your first change request to start the review queue." action={<Button onClick={() => setDialogOpen(true)}><Plus size={15} /> Create request</Button>} /> : visible.length === 0 ? <EmptyState title="No requests match these filters" description="Try adjusting your search or filters." /> : (
          <div className="table-scroll"><table className="w-full text-left"><thead><tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-semibold uppercase tracking-wide text-slate-400"><th className="px-5 py-3">Change request</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Requester</th><th className="px-4 py-3">Created</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-slate-100">{visible.map((r) => (
              <tr key={r.id} className="group hover:bg-slate-50/70">
                <td className="px-5 py-3.5"><Link href={`/change-requests/${r.id}`} className="block min-w-[220px]"><span className="text-xs font-semibold text-indigo-700">{r.id}</span><span className="mt-0.5 block truncate text-xs font-medium text-slate-800 group-hover:text-indigo-800">{r.title}</span></Link></td>
                <td className="px-4 py-3.5 text-xs text-slate-600">{projectName(r.projectId)}</td>
                <td className="px-4 py-3.5"><PriorityBadge priority={r.priority} /></td>
                <td className="px-4 py-3.5"><StatusBadge status={r.status} /></td>
                <td className="px-4 py-3.5"><div className="flex items-center gap-2 whitespace-nowrap"><Avatar name={r.requester} size="sm" /><span className="text-xs text-slate-600">{r.requester}</span></div></td>
                <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">{formatDate(r.createdAt)}</td>
                <td className="px-4 py-3.5"><div className="flex items-center gap-1">
                  <button aria-label={`Edit ${r.id}`} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" onClick={() => { setEditing(r); setFormProjectId(r.projectId); setFormError(null); }}><Pencil size={15} /></button>
                  <button aria-label={`Delete ${r.id}`} className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500" onClick={() => setDeleting(r)}><Trash2 size={15} /></button>
                  <Link href={`/change-requests/${r.id}`} aria-label={`Open ${r.id}`} className="rounded-md p-1.5 text-slate-400 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"><ArrowRight size={15} /></Link>
                </div></td>
              </tr>))}
            </tbody></table></div>
        )}
      </section>

      <Dialog open={formOpen} onClose={() => { setDialogOpen(false); setEditing(null); }} title={editing ? `Edit ${editing.id}` : "Create change request"} description="Add a proposed change to the review queue.">
        <form className="space-y-4" onSubmit={handleSubmit} key={editing?.id ?? "new"}>
          <FormError message={formError} />
          <FormField label="Request title"><Input required name="title" defaultValue={editing?.title} placeholder="Describe the proposed change" /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Project"><Select name="project" className="w-full" value={formProjectId || projects[0]?.id || ""} onChange={(e) => setFormProjectId(e.target.value)}>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></FormField>
            <FormField label="Priority"><Select name="priority" className="w-full" defaultValue={editing?.priority ?? "Medium"}><option>Medium</option><option>Low</option><option>High</option><option>Critical</option></Select></FormField>
          </div>
          <FormField label="Description"><Textarea name="description" defaultValue={editing?.description} placeholder="Short summary of the change" /></FormField>
          <FormField label="Business justification"><Textarea name="justification" defaultValue={editing?.justification} placeholder="Why is this change needed?" /></FormField>
          <FormField label="Proposed change"><Textarea name="proposedChange" defaultValue={editing?.proposedChange} placeholder="What will be changed?" /></FormField>
          <FormField label="Requester"><Input name="requester" defaultValue={editing?.requester} placeholder="Morgan Chen" /></FormField>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => { setDialogOpen(false); setEditing(null); }}>Cancel</Button><Button type="submit">{editing ? "Save changes" : "Create draft"}</Button></div>
        </form>
      </Dialog>
      <ConfirmDialog open={deleting !== null} onClose={() => setDeleting(null)} onConfirm={() => deleting && deleteChangeRequest(deleting.id)} title="Delete change request?" message={`Deleting ${deleting?.id} will also delete its impact assessments and UAT cases, and unlink it from releases. This cannot be undone.`} />
    </div>
  );
}

export default function ChangeRequestsPage() {
  return <Suspense fallback={null}><ChangeRequestsContent /></Suspense>;
}

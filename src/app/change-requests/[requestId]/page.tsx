"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useParams, useRouter, notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, Check, CircleAlert, ClipboardCheck, FileText, GitPullRequest, Pencil, ShieldCheck, Trash2, X } from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { StatusBadge, PriorityBadge } from "@/components/status-badge";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { FormField } from "@/components/form-fields";
import { useData } from "@/lib/data/store";
import { changeRequestUatSummary } from "@/lib/data/calculations";
import { formatDate, relativeTime } from "@/lib/format";
import type { ChangeRequest } from "@/lib/data/types";

const STEPS: { label: string; statuses: ChangeRequest["status"][] }[] = [
  { label: "Submitted", statuses: ["Draft"] },
  { label: "Impact assessment", statuses: ["Impact assessment"] },
  { label: "Review", statuses: ["In review", "Changes requested", "Rejected"] },
  { label: "UAT", statuses: ["UAT in progress"] },
  { label: "Approved", statuses: ["Approved"] },
];

export default function ChangeRequestDetailPage() {
  const { requestId } = useParams<{ requestId: string }>();
  const router = useRouter();
  const { data, updateChangeRequest, setChangeRequestStatus, deleteChangeRequest } = useData();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (!data) return null;
  const request = data.changeRequests.find((c) => c.id === requestId);
  if (!request) notFound();
  const project = data.projects.find((p) => p.id === request.projectId);
  const uatSummary = changeRequestUatSummary(data, request.id);
  const impacts = data.impactAssessments.filter((a) => a.changeRequestId === request.id);
  const activeStep = request.status === "Approved" ? 4 : request.status === "UAT in progress" ? 3 : request.status === "In review" || request.status === "Changes requested" || request.status === "Rejected" ? 2 : request.status === "Impact assessment" ? 1 : 0;
  const terminal = request.status === "Approved" || request.status === "Rejected";

  function handleEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    updateChangeRequest(request!.id, {
      title: String(fd.get("title") ?? "").trim(), description: String(fd.get("description") ?? "").trim(),
      justification: String(fd.get("justification") ?? "").trim(), proposedChange: String(fd.get("proposedChange") ?? "").trim(),
      priority: String(fd.get("priority")) as ChangeRequest["priority"], requester: String(fd.get("requester") ?? "").trim(),
      projectId: String(fd.get("project") ?? request!.projectId),
    });
    setEditing(false);
  }

  return (
    <div className="space-y-6">
      <Link href="/change-requests" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-700"><ArrowLeft size={14} /> All change requests</Link>
      <PageHeading title={request.title} description={`${request.id} · ${project?.name ?? "Unknown project"}`} actions={<>
        <Button variant="secondary" asChild><Link href="/impact-analysis"><ShieldCheck size={15} /> Impact analysis</Link></Button>
        <Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={15} /> Edit</Button>
        <Button variant="secondary" className="border-rose-200 text-rose-700 hover:bg-rose-50" onClick={() => setDeleting(true)}><Trash2 size={15} /> Delete</Button>
      </>} />

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap items-center gap-2"><StatusBadge status={request.status} /><PriorityBadge priority={request.priority} /></div><div className="flex items-center gap-1.5 text-xs text-slate-500"><CalendarDays size={13} />Created {formatDate(request.createdAt)}</div></div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div><div className="text-xs font-medium text-slate-400">Requested by</div><div className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700"><Avatar name={request.requester} size="sm" />{request.requester}</div></div>
          <div><div className="text-xs font-medium text-slate-400">Project</div><div className="mt-1.5 text-xs font-semibold text-slate-700">{project ? <Link href={`/projects/${project.id}`} className="hover:text-indigo-800">{project.name}</Link> : "—"}</div></div>
          <div><div className="text-xs font-medium text-slate-400">Last updated</div><div className="mt-1.5 text-xs font-semibold text-slate-700">{relativeTime(request.updatedAt)}</div></div>
          <div><div className="text-xs font-medium text-slate-400">UAT status</div><div className="mt-1.5 text-xs font-semibold text-slate-700">{uatSummary.label}</div></div>
        </div>
        <div className="mt-6 border-t border-slate-100 pt-5"><div className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Request lifecycle</div>
          <div className="grid grid-cols-5">{STEPS.map((step, index) => <div key={step.label} className="relative flex flex-col items-center text-center"><div className={`z-10 flex size-7 items-center justify-center rounded-full border-2 ${index <= activeStep ? "border-indigo-700 bg-indigo-700 text-white" : "border-slate-200 bg-white text-slate-400"}`}>{index < activeStep ? <Check size={13} /> : <span className="text-xs font-bold">{index + 1}</span>}</div><span className={`mt-2 text-xs font-medium ${index <= activeStep ? "text-slate-700" : "text-slate-400"}`}>{step.label}</span>{index < STEPS.length - 1 && <span className={`absolute left-1/2 top-3.5 h-px w-full ${index < activeStep ? "bg-indigo-600" : "bg-slate-200"}`} />}</div>)}</div>
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-5">
          <span className="mr-1 text-xs font-semibold text-slate-600">Review actions:</span>
          <Select aria-label="Move to stage" className="min-w-[170px]" value={request.status} onChange={(e) => setChangeRequestStatus(request.id, e.target.value as ChangeRequest["status"])}>
            <option>Draft</option><option>Impact assessment</option><option>In review</option><option>UAT in progress</option><option>Changes requested</option>
          </Select>
          <Button variant="danger" disabled={request.status === "Rejected"} onClick={() => setChangeRequestStatus(request.id, "Rejected")}><X size={15} /> Reject</Button>
          <Button disabled={request.status === "Approved"} onClick={() => setChangeRequestStatus(request.id, "Approved")}><Check size={15} /> {request.status === "Approved" ? "Approved" : "Approve request"}</Button>
          {terminal && <span className="text-xs text-slate-500">This request is {request.status.toLowerCase()}. Use the stage selector to reopen it.</span>}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.8fr)]">
        <div className="space-y-4">
          <DetailSection icon={FileText} title="Description" content={request.description || "No description provided."} />
          <DetailSection icon={FileText} title="Business justification" content={request.justification} />
          <DetailSection icon={GitPullRequest} title="Proposed changes" content={request.proposedChange} />
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-3 flex items-center gap-2"><ShieldCheck size={15} className="text-slate-400" /><h2 className="text-sm font-semibold text-slate-900">Impact assessments ({impacts.length})</h2></div>
            {impacts.length ? <div className="space-y-2">{impacts.map((a) => <Link key={a.id} href="/impact-analysis" className="block rounded-md border border-slate-100 bg-slate-50/60 px-3 py-2 text-xs text-slate-700 hover:border-indigo-200"><span className="font-semibold text-indigo-700">{a.id}</span> · {a.risk} risk · {a.status}<span className="mt-1 block text-slate-500">{a.summary}</span></Link>)}</div> : <p className="text-xs leading-5 text-slate-500">No impact assessment linked yet. Create one from Impact Analysis.</p>}
          </section>
        </div>
        <div className="space-y-4">
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-md bg-sky-50 text-sky-700"><ClipboardCheck size={16} /></span><h2 className="text-sm font-semibold text-slate-900">UAT status</h2></div><p className="mt-4 text-xs leading-5 text-slate-600">{uatSummary.label}</p><Link href="/uat" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900">Open UAT management <ArrowRight size={13} /></Link></section>
          <section className="rounded-lg border border-amber-200 bg-amber-50/70 p-5"><div className="flex items-center gap-2 text-amber-800"><CircleAlert size={16} /><h2 className="text-xs font-semibold">Review considerations</h2></div><p className="mt-2 text-xs leading-5 text-amber-900/80">Confirm downstream owners have reviewed the impact summary and that UAT evidence is recorded before approving.</p></section>
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-xs font-semibold text-slate-900">Recent activity</h2><div className="mt-4 border-l border-slate-200 pl-4"><div className="relative text-xs leading-5 text-slate-600"><span className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-indigo-500 ring-4 ring-white" /><span className="font-semibold text-slate-800">{request.requester}</span> updated the request <span className="block text-xs text-slate-400">{relativeTime(request.updatedAt)} · Status: {request.status}</span></div></div></section>
        </div>
      </div>

      <Dialog open={editing} onClose={() => setEditing(false)} title={`Edit ${request.id}`} description={request.title} wide>
        <form className="space-y-4" onSubmit={handleEdit}>
          <FormField label="Title"><Input required name="title" defaultValue={request.title} /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Project"><Select name="project" className="w-full" defaultValue={request.projectId}>{data.projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></FormField>
            <FormField label="Priority"><Select name="priority" className="w-full" defaultValue={request.priority}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></Select></FormField>
          </div>
          <FormField label="Description"><Textarea name="description" defaultValue={request.description} /></FormField>
          <FormField label="Business justification"><Textarea name="justification" defaultValue={request.justification} /></FormField>
          <FormField label="Proposed change"><Textarea name="proposedChange" defaultValue={request.proposedChange} /></FormField>
          <FormField label="Requester"><Input name="requester" defaultValue={request.requester} /></FormField>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button><Button type="submit">Save changes</Button></div>
        </form>
      </Dialog>
      <ConfirmDialog open={deleting} onClose={() => setDeleting(false)} onConfirm={() => { deleteChangeRequest(request.id); router.push("/change-requests"); }} title="Delete change request?" message={`Deleting ${request.id} will also delete its impact assessments and UAT cases, and unlink it from releases. This cannot be undone.`} />
    </div>
  );
}

function DetailSection({ icon: Icon, title, content }: { icon: typeof FileText; title: string; content: string }) {
  return <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-3 flex items-center gap-2"><Icon size={15} className="text-slate-400" /><h2 className="text-sm font-semibold text-slate-900">{title}</h2></div><p className="text-xs leading-6 text-slate-600">{content}</p></section>;
}

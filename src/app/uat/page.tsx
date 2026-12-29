"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { ArrowRight, CircleAlert, CircleCheck, ClipboardCheck, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { StatusBadge } from "@/components/status-badge";
import { StatCard } from "@/components/stat-card";
import { Avatar } from "@/components/avatar";
import { EmptyState, FormError } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { FormField, parseList, listToText } from "@/components/form-fields";
import { useData } from "@/lib/data/store";
import { formatDateShort, todayIsoDate } from "@/lib/format";
import type { UatCase } from "@/lib/data/types";

export default function UatPage() {
  const { data, createUat, updateUat, deleteUat } = useData();
  const [status, setStatus] = useState("All test statuses");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<UatCase | null>(null);
  const [deleting, setDeleting] = useState<UatCase | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const cases = useMemo(() => data?.uatCases ?? [], [data]);
  const visible = useMemo(() => {
    if (!data) return [];
    return cases.filter((u) => {
      const cr = data.changeRequests.find((c) => c.id === u.changeRequestId);
      const project = cr ? data.projects.find((p) => p.id === cr.projectId) : undefined;
      return `${u.id} ${u.changeRequestId} ${u.title} ${project?.name ?? ""} ${u.tester}`.toLowerCase().includes(search.toLowerCase());
    }).filter((u) => status === "All test statuses" || u.status === status);
  }, [data, cases, search, status]);

  if (!data) return null;
  const projectFor = (u: UatCase) => { const cr = data.changeRequests.find((c) => c.id === u.changeRequestId); return cr ? data.projects.find((p) => p.id === cr.projectId)?.name ?? "" : ""; };

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get("title") ?? "").trim();
    if (!title) { setFormError("Test case title is required."); return; }
    const input = {
      changeRequestId: String(fd.get("changeRequestId") ?? ""),
      title,
      description: String(fd.get("description") ?? "").trim(),
      tester: String(fd.get("tester") ?? "").trim() || data!.settings.displayName,
      dueDate: String(fd.get("dueDate") ?? todayIsoDate()),
      checklistLabels: parseList(String(fd.get("checklist") ?? "")),
    };
    if (editing) updateUat(editing.id, input); else createUat(input);
    setEditing(null); setDialogOpen(false); setFormError(null);
  }

  const formOpen = dialogOpen || editing !== null;

  return (
    <div className="space-y-6">
      <PageHeading title="UAT Management" description="Plan and track acceptance testing with clear ownership and evidence." actions={<Button onClick={() => { setEditing(null); setFormError(null); setDialogOpen(true); }}><Plus size={15} /> Create test case</Button>} />
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Total test cases" value={cases.length} icon={ClipboardCheck} />
        <StatCard label="Passed" value={cases.filter((u) => u.status === "Passed").length} icon={CircleCheck} tone="emerald" />
        <StatCard label="Failed" value={cases.filter((u) => u.status === "Failed").length} detail="Executed, did not pass" icon={CircleAlert} tone="rose" />
        <StatCard label="Blocked" value={cases.filter((u) => u.status === "Blocked").length} detail="Cannot execute yet" icon={CircleAlert} tone="amber" />
        <StatCard label="Not run" value={cases.filter((u) => u.status === "Not run").length} icon={X} tone="slate" />
      </section>
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div><h2 className="text-sm font-semibold text-slate-900">Test cases <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">{visible.length}</span></h2><p className="mt-0.5 text-xs text-slate-500">Acceptance scenarios across active change requests</p></div>
          <div className="flex flex-wrap gap-2">
            <label className="relative"><Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><Input aria-label="Search UAT cases" className="pl-8 sm:w-[210px]" placeholder="Search test cases" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
            <Select aria-label="Filter test cases by status" className="min-w-[150px]" value={status} onChange={(e) => setStatus(e.target.value)}><option>All test statuses</option><option>Passed</option><option>Failed</option><option>Blocked</option><option>In progress</option><option>Not run</option></Select>
          </div>
        </div>
        {cases.length === 0 ? <EmptyState title="No test cases yet" description="Create a UAT case linked to a change request." action={<Button onClick={() => setDialogOpen(true)}><Plus size={15} /> Create test case</Button>} /> : visible.length === 0 ? <EmptyState title="No test cases match these filters" description="Try a different search or status." /> : (
          <div className="table-scroll"><table className="w-full text-left"><thead><tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-semibold uppercase tracking-wide text-slate-400"><th className="px-5 py-3">Test case</th><th className="px-4 py-3">Change request</th><th className="px-4 py-3">Assigned tester</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Progress</th><th className="px-4 py-3">Due date</th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-slate-100">{visible.map((u) => {
              const done = u.checklist.filter((i) => i.checked).length;
              return <tr key={u.id} className="group hover:bg-slate-50/70">
                <td className="px-5 py-3.5"><Link href={`/uat/${u.id}`} className="block min-w-[240px]"><span className="text-xs font-semibold text-indigo-700">{u.id} <span className="font-normal text-slate-400">· {projectFor(u)}</span></span><span className="mt-0.5 block truncate text-xs font-medium text-slate-800 group-hover:text-indigo-800">{u.title}</span></Link></td>
                <td className="px-4 py-3.5"><Link href={`/change-requests/${u.changeRequestId}`} className="text-xs font-semibold text-indigo-700 hover:text-indigo-900">{u.changeRequestId}</Link></td>
                <td className="px-4 py-3.5"><div className="flex items-center gap-2 whitespace-nowrap"><Avatar name={u.tester} size="sm" /><span className="text-xs text-slate-600">{u.tester}</span></div></td>
                <td className="px-4 py-3.5"><StatusBadge status={u.status} /></td>
                <td className="px-4 py-3.5 text-xs tabular-nums text-slate-600">{done}/{u.checklist.length}</td>
                <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">{formatDateShort(u.dueDate)}</td>
                <td className="px-4 py-3.5"><div className="flex items-center gap-1">
                  <button aria-label={`Edit ${u.id}`} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" onClick={() => { setEditing(u); setFormError(null); }}><Pencil size={15} /></button>
                  <button aria-label={`Delete ${u.id}`} className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500" onClick={() => setDeleting(u)}><Trash2 size={15} /></button>
                  <Link href={`/uat/${u.id}`} aria-label={`Open ${u.id}`} className="rounded-md p-1.5 text-slate-400 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"><ArrowRight size={15} /></Link>
                </div></td>
              </tr>;
            })}</tbody></table></div>
        )}
      </section>

      <Dialog open={formOpen} onClose={() => { setDialogOpen(false); setEditing(null); }} title={editing ? `Edit ${editing.id}` : "Create test case"} description="Link the case to a change request. One checklist step per line." wide>
        <form className="space-y-4" onSubmit={handleSubmit} key={editing?.id ?? "new"}>
          <FormError message={formError} />
          <FormField label="Test title"><Input required name="title" defaultValue={editing?.title} placeholder="Describe what is being verified" /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Change request"><Select name="changeRequestId" className="w-full" defaultValue={editing?.changeRequestId ?? data.changeRequests[0]?.id ?? ""}>{data.changeRequests.map((c) => <option key={c.id} value={c.id}>{c.id} — {c.title}</option>)}</Select></FormField>
            <FormField label="Assigned tester"><Input name="tester" defaultValue={editing?.tester} /></FormField>
          </div>
          <FormField label="Description"><Textarea name="description" defaultValue={editing?.description} /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Due date"><Input type="date" name="dueDate" defaultValue={editing?.dueDate ?? todayIsoDate()} /></FormField>
            <div className="flex items-end pb-1 text-xs text-slate-500">{editing ? `Current status: ${editing.status}. Status is managed from the test detail page.` : "New cases start as Not run."}</div>
          </div>
          <FormField label="Checklist steps (one per line)"><Textarea name="checklist" defaultValue={editing ? listToText(editing.checklist.map((i) => i.label)) : ""} placeholder={"Sign in as a verified customer\nRequest the action\nVerify the result"} /></FormField>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => { setDialogOpen(false); setEditing(null); }}>Cancel</Button><Button type="submit">{editing ? "Save changes" : "Create test case"}</Button></div>
        </form>
      </Dialog>
      <ConfirmDialog open={deleting !== null} onClose={() => setDeleting(null)} onConfirm={() => deleting && deleteUat(deleting.id)} title="Delete test case?" message={`Deleting ${deleting?.id} will remove this test case and its checklist. This cannot be undone.`} />
    </div>
  );
}

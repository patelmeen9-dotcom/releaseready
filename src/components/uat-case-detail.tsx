"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, CircleCheck, ClipboardCheck, Pencil, RotateCcw, Trash2, X } from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { StatusBadge } from "@/components/status-badge";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { FormField, parseList, listToText } from "@/components/form-fields";
import { useData } from "@/lib/data/store";
import { formatDate } from "@/lib/format";
import { notFound } from "next/navigation";

export function UatCaseDetail({ testId }: { testId: string }) {
  const router = useRouter();
  const { data, setChecklistItem, setUatStatus, resetUat, updateUat, deleteUat } = useData();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (!data) return null;
  const testCase = data.uatCases.find((u) => u.id === testId);
  if (!testCase) notFound();
  const cr = data.changeRequests.find((c) => c.id === testCase.changeRequestId);
  const project = cr ? data.projects.find((p) => p.id === cr.projectId) : undefined;
  const completed = testCase.checklist.filter((i) => i.checked).length;
  const total = testCase.checklist.length;
  const allChecked = total > 0 && completed === total;

  return (
    <div className="space-y-6">
      <Link href="/uat" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-700"><ArrowLeft size={14} /> UAT management</Link>
      <PageHeading title={testCase.title} description={`${testCase.id} · ${project?.name ?? ""} · Linked to ${testCase.changeRequestId}`} actions={<>
        <StatusBadge status={testCase.status} />
        <Button variant="secondary" size="sm" onClick={() => setEditing(true)}><Pencil size={14} /> Edit</Button>
        <Button variant="secondary" size="sm" className="border-rose-200 text-rose-700 hover:bg-rose-50" onClick={() => setDeleting(true)}><Trash2 size={14} /> Delete</Button>
      </>} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(270px,0.75fr)]">
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><div className="flex items-center gap-2"><ClipboardCheck size={16} className="text-indigo-700" /><h2 className="text-sm font-semibold text-slate-900">Acceptance checklist</h2></div><p className="mt-1 text-xs text-slate-500">Complete each step and record the outcome. Progress is saved automatically.</p></div><span className="text-xs font-semibold tabular-nums text-slate-600">{completed}/{total}</span></div>
          {total === 0 ? <p className="p-5 text-xs text-slate-500">No checklist steps yet. Edit this test case to add steps.</p> : (
            <div className="divide-y divide-slate-100">{testCase.checklist.map((item) => (
              <label key={item.id} className="flex cursor-pointer items-start gap-3 px-5 py-4 hover:bg-slate-50">
                <input type="checkbox" checked={item.checked} onChange={(e) => setChecklistItem(testCase.id, item.id, e.target.checked)} className="mt-0.5 size-4 rounded border-slate-300 accent-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" />
                <span className={`flex-1 text-xs leading-5 ${item.checked ? "text-slate-500 line-through" : "text-slate-700"}`}>{item.label}</span>
                {item.checked && <Check size={14} className="mt-0.5 shrink-0 text-emerald-600" />}
              </label>))}
            </div>
          )}
          <div className="border-t border-slate-100 bg-slate-50/60 p-4"><div className="mb-2 flex items-center justify-between text-xs text-slate-500"><span>Checklist progress</span><span>{total ? Math.round((completed / total) * 100) : 0}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${total ? (completed / total) * 100 : 0}%` }} /></div></div>
        </section>
        <div className="space-y-5">
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-semibold text-slate-900">Test details</h2><p className="mt-3 text-xs leading-5 text-slate-600">{testCase.description || "No description."}</p>
            <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
              <div className="flex justify-between gap-3 text-xs"><span className="text-slate-500">Assigned tester</span><span className="flex items-center gap-2 font-medium text-slate-700"><Avatar name={testCase.tester} size="sm" />{testCase.tester}</span></div>
              <div className="flex justify-between gap-3 text-xs"><span className="text-slate-500">Due date</span><span className="font-medium text-slate-700">{formatDate(testCase.dueDate)}</span></div>
              <div className="flex justify-between gap-3 text-xs"><span className="text-slate-500">Change request</span><Link href={`/change-requests/${testCase.changeRequestId}`} className="font-semibold text-indigo-700 hover:text-indigo-900">{testCase.changeRequestId}</Link></div>
              <div className="flex justify-between gap-3 text-xs"><span className="text-slate-500">Status</span><StatusBadge status={testCase.status} /></div>
            </div>
          </section>
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-semibold text-slate-900">Record outcome</h2><p className="mt-1 text-xs text-slate-500">{allChecked ? "All steps are checked, so this case can be marked Passed." : "Marking Passed will check every remaining step. Unchecking a step afterwards reopens the case."}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="secondary" className="border-emerald-200 text-emerald-700 hover:bg-emerald-50" onClick={() => setUatStatus(testCase.id, "Passed")}><CircleCheck size={14} /> Pass</Button>
              <Button variant="secondary" className="border-rose-200 text-rose-700 hover:bg-rose-50" onClick={() => setUatStatus(testCase.id, "Failed")}><X size={14} /> Fail</Button>
              <Button variant="secondary" className="border-amber-200 text-amber-800 hover:bg-amber-50" onClick={() => setUatStatus(testCase.id, "Blocked")}><RotateCcw size={14} /> Block</Button>
              <Button variant="ghost" onClick={() => resetUat(testCase.id)}>Reset</Button>
            </div>
          </section>
          <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-500">Checklist and outcome are saved to browser storage and retained after refresh.</div>
        </div>
      </div>

      <Dialog open={editing} onClose={() => setEditing(false)} title={`Edit ${testCase.id}`} description={testCase.title} wide>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); updateUat(testCase.id, { title: String(fd.get("title") ?? "").trim(), description: String(fd.get("description") ?? "").trim(), tester: String(fd.get("tester") ?? "").trim(), dueDate: String(fd.get("dueDate") ?? testCase.dueDate), changeRequestId: String(fd.get("changeRequestId") ?? testCase.changeRequestId), checklistLabels: parseList(String(fd.get("checklist") ?? "")) }); setEditing(false); }}>
          <FormField label="Test title"><Input required name="title" defaultValue={testCase.title} /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Change request"><Select name="changeRequestId" className="w-full" defaultValue={testCase.changeRequestId}>{data.changeRequests.map((c) => <option key={c.id} value={c.id}>{c.id} — {c.title}</option>)}</Select></FormField>
            <FormField label="Assigned tester"><Input name="tester" defaultValue={testCase.tester} /></FormField>
          </div>
          <FormField label="Description"><Textarea name="description" defaultValue={testCase.description} /></FormField>
          <FormField label="Due date"><Input type="date" name="dueDate" defaultValue={testCase.dueDate} /></FormField>
          <FormField label="Checklist steps (one per line)"><Textarea name="checklist" defaultValue={listToText(testCase.checklist.map((i) => i.label))} /></FormField>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button><Button type="submit">Save changes</Button></div>
        </form>
      </Dialog>
      <ConfirmDialog open={deleting} onClose={() => setDeleting(false)} onConfirm={() => { deleteUat(testCase.id); router.push("/uat"); }} title="Delete test case?" message={`Deleting ${testCase.id} will remove this test case and its checklist. This cannot be undone.`} />
    </div>
  );
}

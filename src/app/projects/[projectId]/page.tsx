"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, GitPullRequest, Pencil, Trash2, Users } from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { StatusBadge } from "@/components/status-badge";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { FormField } from "@/components/form-fields";
import { EmptyState } from "@/components/states";
import { ProjectDocuments } from "@/components/project-documents";
import { useData } from "@/lib/data/store";
import { calculateReadiness } from "@/lib/data/calculations";
import { formatDate } from "@/lib/format";
import type { Project } from "@/lib/data/types";
import { notFound } from "next/navigation";

export default function ProjectDetailsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const router = useRouter();
  const { data, updateProject, deleteProject } = useData();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (!data) return null;
  const project = data.projects.find((p) => p.id === projectId);
  if (!project) notFound();
  const projectRequests = data.changeRequests.filter((c) => c.projectId === project.id);
  const projectReleases = data.releases.filter((r) => r.projectId === project.id);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    updateProject(project!.id, { name: String(fd.get("name") ?? "").trim(), description: String(fd.get("description") ?? "").trim(), owner: String(fd.get("owner") ?? "").trim(), team: String(fd.get("team") ?? "").trim(), status: String(fd.get("status")) as Project["status"] });
    setEditing(false);
  }

  return (
    <div className="space-y-6">
      <Link href="/projects" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-700"><ArrowLeft size={14} /> All projects</Link>
      <PageHeading title={project.name} description={project.description} actions={<>
        <Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={15} /> Edit</Button>
        <Button variant="secondary" className="border-rose-200 text-rose-700 hover:bg-rose-50" onClick={() => setDeleting(true)}><Trash2 size={15} /> Delete</Button>
        <Button variant="secondary" asChild><Link href={`/change-requests?project=${project.id}`}><GitPullRequest size={15} /> View requests</Link></Button>
        <Button asChild><Link href={`/change-requests?create=1&project=${project.id}`}>New change request <ArrowRight size={14} /></Link></Button>
      </>} />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4"><div className="text-xs font-medium text-slate-500">Project status</div><div className="mt-2"><StatusBadge status={project.status} /></div></div>
        <div className="rounded-lg border border-slate-200 bg-white p-4"><div className="text-xs font-medium text-slate-500">Project owner</div><div className="mt-2 flex items-center gap-2"><Avatar name={project.owner} size="sm" /><span className="text-xs font-semibold text-slate-800">{project.owner}</span></div></div>
        <div className="rounded-lg border border-slate-200 bg-white p-4"><div className="text-xs font-medium text-slate-500">Last updated</div><div className="mt-2 flex items-center gap-2 text-xs font-semibold text-slate-800"><CalendarDays size={14} className="text-slate-400" />{formatDate(project.updatedAt)}</div></div>
      </div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.7fr)]">
        <div className="space-y-5">
          <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-900">Change requests</h2><p className="mt-0.5 text-xs text-slate-500">Requests linked to this project</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">{projectRequests.length} total</span></div>
            {projectRequests.length ? <div className="divide-y divide-slate-100">{projectRequests.map((r) => <Link key={r.id} href={`/change-requests/${r.id}`} className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50"><span className="min-w-0"><span className="block text-xs font-semibold text-indigo-700">{r.id}</span><span className="mt-1 block truncate text-xs font-medium text-slate-800">{r.title}</span></span><span className="flex shrink-0 items-center gap-3"><StatusBadge status={r.status} /><ArrowRight size={14} className="text-slate-400" /></span></Link>)}</div> : <EmptyState title="No change requests yet" description="Create a change request for this project to get started." />}
          </section>
          <ProjectDocuments projectId={project.id} />
          <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-semibold text-slate-900">Releases</h2><p className="mt-0.5 text-xs text-slate-500">Planned releases for this project</p></div>
            {projectReleases.length ? <div className="divide-y divide-slate-100">{projectReleases.map((r) => { const readiness = calculateReadiness(data, r); return <Link key={r.id} href="/release-readiness" className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50"><span><span className="block text-xs font-semibold text-slate-800">Version {r.version}</span><span className="mt-1 block text-xs text-slate-500">Planned {formatDate(r.plannedDate)} · {readiness.score}% ready</span></span><StatusBadge status={readiness.status} /></Link>; })}</div> : <EmptyState title="No releases yet" description="Releases for this project will appear here." />}
          </section>
        </div>
        <section className="h-fit rounded-lg border border-slate-200 bg-white p-5"><h2 className="text-sm font-semibold text-slate-900">Project details</h2><div className="mt-4 space-y-4 text-xs"><div><div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Team</div><div className="flex items-center gap-2 text-slate-700"><Users size={14} className="text-slate-400" />{project.team}</div></div><div><div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Project ID</div><div className="font-mono text-slate-700">{project.id.toUpperCase()}</div></div><div><div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Created</div><div className="text-slate-700">{formatDate(project.createdAt)}</div></div><div><div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Description</div><p className="leading-5 text-slate-600">{project.description}</p></div></div></section>
      </div>

      <Dialog open={editing} onClose={() => setEditing(false)} title="Edit project" description={project.name}>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <FormField label="Project name"><Input required name="name" defaultValue={project.name} /></FormField>
          <FormField label="Description"><Textarea name="description" defaultValue={project.description} /></FormField>
          <div className="grid gap-4 sm:grid-cols-2"><FormField label="Owner"><Input name="owner" defaultValue={project.owner} /></FormField><FormField label="Team"><Input name="team" defaultValue={project.team} /></FormField></div>
          <FormField label="Status"><Select name="status" defaultValue={project.status} className="w-full"><option>Planning</option><option>Active</option><option>On hold</option></Select></FormField>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button><Button type="submit">Save changes</Button></div>
        </form>
      </Dialog>
      <ConfirmDialog open={deleting} onClose={() => setDeleting(false)} onConfirm={() => { deleteProject(project.id); router.push("/projects"); }} title="Delete project?" message={`Deleting “${project.name}” will also delete its change requests, impact assessments, UAT cases and releases. This cannot be undone.`} />
    </div>
  );
}

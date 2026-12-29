"use client";

import Link from "next/link";
import { Suspense, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowDownUp, ArrowRight, FolderKanban, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeading } from "@/components/page-heading";
import { StatusBadge } from "@/components/status-badge";
import { StatCard } from "@/components/stat-card";
import { Avatar } from "@/components/avatar";
import { EmptyState, FormError } from "@/components/states";
import { Dialog, ConfirmDialog } from "@/components/ui/dialog";
import { FormField } from "@/components/form-fields";
import { useData } from "@/lib/data/store";
import { projectRequestCount } from "@/lib/data/calculations";
import { formatDate } from "@/lib/format";
import type { Project } from "@/lib/data/types";

function ProjectsContent() {
  const { data, createProject, updateProject, deleteProject } = useData();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [dialogOpen, setDialogOpen] = useState(() => searchParams.get("create") === "1");
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [sortDesc, setSortDesc] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const projects = useMemo(() => data?.projects ?? [], [data]);
  const visible = useMemo(() => projects
    .filter((p) => `${p.name} ${p.description} ${p.owner} ${p.team}`.toLowerCase().includes(search.toLowerCase()))
    .filter((p) => status === "All statuses" || p.status === status)
    .sort((a, b) => sortDesc ? b.updatedAt.localeCompare(a.updatedAt) : a.updatedAt.localeCompare(b.updatedAt)), [projects, search, status, sortDesc]);

  if (!data) return null;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") ?? "").trim();
    if (!name) { setFormError("Project name is required."); return; }
    const input = { name, description: String(fd.get("description") ?? "").trim() || "New project workspace.", owner: String(fd.get("owner") ?? "").trim() || data!.settings.displayName, team: String(fd.get("team") ?? "").trim() || "New team", status: String(fd.get("status") ?? "Planning") as Project["status"] };
    if (editing) updateProject(editing.id, input); else createProject(input);
    setEditing(null); setDialogOpen(false); setFormError(null);
  }

  const formOpen = dialogOpen || editing !== null;

  return (
    <div className="space-y-6">
      <PageHeading title="Projects" description="Coordinate change across every product team and delivery stream." actions={<Button onClick={() => { setEditing(null); setFormError(null); setDialogOpen(true); }}><Plus size={15} /> Create project</Button>} />
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Active projects" value={projects.filter((p) => p.status === "Active").length} icon={FolderKanban} />
        <StatCard label="In planning" value={projects.filter((p) => p.status === "Planning").length} icon={ArrowDownUp} tone="sky" />
        <StatCard label="Change requests" value={data.changeRequests.length} icon={ArrowRight} tone="amber" />
        <StatCard label="Teams involved" value={new Set(projects.map((p) => p.team)).size} icon={Users} tone="emerald" />
      </section>
      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div><h2 className="text-sm font-semibold text-slate-900">All projects <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">{visible.length}</span></h2><p className="mt-0.5 text-xs text-slate-500">Portfolio view across product and platform teams</p></div>
          <div className="flex flex-wrap gap-2">
            <label className="relative"><Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><Input aria-label="Search projects" className="pl-8 sm:w-[210px]" placeholder="Search projects" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
            <Select aria-label="Filter projects by status" className="min-w-[140px]" value={status} onChange={(e) => setStatus(e.target.value)}><option>All statuses</option><option>Active</option><option>Planning</option><option>On hold</option></Select>
          </div>
        </div>
        {projects.length === 0 ? <EmptyState title="No projects yet" description="Create your first project to start coordinating change." action={<Button onClick={() => setDialogOpen(true)}><Plus size={15} /> Create project</Button>} /> : visible.length === 0 ? <EmptyState title="No projects match these filters" description="Try a different search term or status filter." /> : (
          <div className="table-scroll"><table className="w-full text-left">
            <thead><tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-semibold uppercase tracking-wide text-slate-400"><th className="px-5 py-3">Project</th><th className="px-4 py-3">Owner</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Change requests</th><th className="px-4 py-3"><button className="inline-flex items-center gap-1 hover:text-slate-700" onClick={() => setSortDesc(!sortDesc)} aria-label="Sort by last updated">Last updated <ArrowDownUp size={12} /></button></th><th className="px-4 py-3"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-slate-100">{visible.map((project) => (
              <tr key={project.id} className="group hover:bg-slate-50/70">
                <td className="px-5 py-4"><Link href={`/projects/${project.id}`} className="flex min-w-[240px] items-center gap-3"><span className={`flex size-9 shrink-0 items-center justify-center rounded-md text-xs font-bold ${project.color}`}>{project.name.split(/\s+/).slice(0, 2).map((p) => p[0]).join("")}</span><span className="min-w-0"><span className="block truncate text-xs font-semibold text-slate-800 group-hover:text-indigo-800">{project.name}</span><span className="mt-1 block max-w-[330px] truncate text-xs text-slate-500">{project.description}</span></span></Link></td>
                <td className="px-4 py-4"><div className="flex items-center gap-2"><Avatar name={project.owner} size="sm" /><span><span className="block text-xs font-medium text-slate-700">{project.owner}</span><span className="block text-xs text-slate-400">{project.team}</span></span></div></td>
                <td className="px-4 py-4"><StatusBadge status={project.status} /></td>
                <td className="px-4 py-4"><Link href={`/change-requests?project=${project.id}`} className="text-xs font-semibold text-slate-700 hover:text-indigo-700">{projectRequestCount(data, project.id)}<span className="ml-1 text-xs font-normal text-slate-400">requests</span></Link></td>
                <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">{formatDate(project.updatedAt)}</td>
                <td className="px-4 py-4"><div className="flex items-center gap-1">
                  <button aria-label={`Edit ${project.name}`} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500" onClick={() => { setEditing(project); setFormError(null); }}><Pencil size={15} /></button>
                  <button aria-label={`Delete ${project.name}`} className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500" onClick={() => setDeleting(project)}><Trash2 size={15} /></button>
                  <Link href={`/projects/${project.id}`} aria-label={`Open ${project.name}`} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"><ArrowRight size={15} /></Link>
                </div></td>
              </tr>))}
            </tbody></table></div>
        )}
      </section>

      <Dialog open={formOpen} onClose={() => { setDialogOpen(false); setEditing(null); }} title={editing ? "Edit project" : "Create project"} description="Set up a workspace for change and release coordination.">
        <form className="space-y-4" onSubmit={handleSubmit} key={editing?.id ?? "new"}>
          <FormError message={formError} />
          <FormField label="Project name"><Input required name="name" defaultValue={editing?.name} placeholder="e.g. Data Platform" /></FormField>
          <FormField label="Description"><Textarea name="description" defaultValue={editing?.description} placeholder="What is this project responsible for?" /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Owner"><Input name="owner" defaultValue={editing?.owner} placeholder="Morgan Chen" /></FormField>
            <FormField label="Team"><Input name="team" defaultValue={editing?.team} placeholder="Product team" /></FormField>
          </div>
          <FormField label="Status"><Select name="status" defaultValue={editing?.status ?? "Planning"} className="w-full"><option>Planning</option><option>Active</option><option>On hold</option></Select></FormField>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="secondary" onClick={() => { setDialogOpen(false); setEditing(null); }}>Cancel</Button><Button type="submit">{editing ? "Save changes" : "Create project"}</Button></div>
        </form>
      </Dialog>
      <ConfirmDialog open={deleting !== null} onClose={() => setDeleting(null)} onConfirm={() => deleting && deleteProject(deleting.id)} title="Delete project?" message={`Deleting “${deleting?.name}” will also delete its change requests, impact assessments, UAT cases and releases. This cannot be undone.`} />
    </div>
  );
}

export default function ProjectsPage() {
  return <Suspense fallback={null}><ProjectsContent /></Suspense>;
}

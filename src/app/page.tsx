"use client";

import Link from "next/link";
import { ArrowRight, CalendarDays, CircleAlert, CircleCheck, Clock3, GitPullRequest, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/stat-card";
import { Avatar } from "@/components/avatar";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/states";
import { useData } from "@/lib/data/store";
import { calculateReadiness, dashboardStats, statusDistribution } from "@/lib/data/calculations";
import { formatDate, relativeTime } from "@/lib/format";

const DONUT_COLORS = ["#4f46e5", "#0ea5e9", "#f59e0b", "#10b981", "#94a3b8", "#8b5cf6", "#e11d48"];
const BAR_COLORS = ["bg-indigo-600", "bg-sky-500", "bg-amber-500", "bg-emerald-500", "bg-slate-300", "bg-violet-500", "bg-rose-500"];

export default function DashboardPage() {
  const { data } = useData();
  if (!data) return null;
  const stats = dashboardStats(data);
  const distribution = statusDistribution(data);
  const total = Math.max(1, stats.totalChangeRequests);
  const upcoming = [...data.releases].sort((a, b) => a.plannedDate.localeCompare(b.plannedDate)).slice(0, 3);
  const recent = [...data.changeRequests].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4);
  const recentActivity = [...data.changeRequests].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3);
  const todayLabel = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  let acc = 0;
  const segments = distribution.map((d, i) => {
    const start = (acc / total) * 100; acc += d.count;
    const end = (acc / total) * 100;
    return `${DONUT_COLORS[i % DONUT_COLORS.length]} ${start}% ${end}%`;
  });
  const donutBg = distribution.length ? `conic-gradient(${segments.join(", ")})` : "conic-gradient(#cbd5e1 0 100%)";

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-500"><span className="size-2 rounded-full bg-emerald-500" /> {todayLabel}</div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Good morning, {data.settings.displayName.split(" ")[0]}</h1>
          <p className="mt-1 text-sm text-slate-500">Here&apos;s what&apos;s happening across your releases today.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" asChild><Link href="/projects?create=1"><Plus size={15} /> New project</Link></Button>
          <Button asChild><Link href="/change-requests?create=1"><Plus size={15} /> New change request</Link></Button>
        </div>
      </section>

      <section aria-label="Workspace summary" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total projects" value={stats.totalProjects} detail={`${data.projects.filter((p) => p.status === "Active").length} active`} icon={ShieldCheck} tone="indigo" />
        <StatCard label="Open change requests" value={stats.openChangeRequests} detail={`${stats.inReview} need review`} icon={GitPullRequest} tone="sky" />
        <StatCard label="Pending UATs" value={stats.pendingUat} detail={`${stats.failedUat} failed · ${stats.blockedUat} blocked`} icon={CircleCheck} tone="amber" />
        <StatCard label="Releases at risk" value={stats.releasesAtRisk} detail={`of ${data.releases.length} releases`} icon={CircleAlert} tone="rose" />
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.9fr)]">
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div><h2 className="text-sm font-semibold text-slate-900">Change request overview</h2><p className="mt-0.5 text-xs text-slate-500">Current status across all active projects</p></div>
            <Link href="/change-requests" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900">View all <ArrowRight size={13} /></Link>
          </div>
          {distribution.length === 0 ? <EmptyState title="No change requests yet" description="Create your first change request to see the distribution here." /> : (
            <div className="grid gap-5 p-5 sm:grid-cols-[176px_minmax(0,1fr)] sm:items-center">
              <div className="flex flex-col items-center justify-center">
                <div className="relative flex size-[150px] items-center justify-center rounded-full" style={{ background: donutBg }} role="img" aria-label={`Status distribution for ${stats.totalChangeRequests} change requests`}>
                  <div className="flex size-[112px] flex-col items-center justify-center rounded-full bg-white"><span className="text-3xl font-bold leading-none text-slate-900">{stats.totalChangeRequests}</span><span className="mt-1 text-xs text-slate-500">Total requests</span></div>
                </div>
              </div>
              <div className="space-y-3.5">
                {distribution.map((item, i) => (
                  <div key={item.label} className="grid grid-cols-[130px_minmax(0,1fr)_26px] items-center gap-3">
                    <span className="truncate text-xs text-slate-600">{item.label}</span>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${BAR_COLORS[i % BAR_COLORS.length]}`} style={{ width: `${(item.count / total) * 100}%` }} /></div>
                    <span className="text-right text-xs font-semibold tabular-nums text-slate-700">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-900">Upcoming releases</h2><p className="mt-0.5 text-xs text-slate-500">Next planned releases</p></div><Link href="/release-readiness" aria-label="View release readiness" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><ArrowRight size={16} /></Link></div>
          {upcoming.length === 0 ? <EmptyState title="No releases planned" description="Create a release from Release Readiness." /> : (
            <div className="divide-y divide-slate-100">
              {upcoming.map((release) => {
                const readiness = calculateReadiness(data, release);
                const project = data.projects.find((p) => p.id === release.projectId);
                return (
                  <div key={release.id} className="px-5 py-4">
                    <div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="truncate text-xs font-semibold text-slate-800">{project?.name ?? "Project"} {release.version}</div><div className="mt-0.5 truncate text-xs text-slate-500">{project?.name}</div></div><StatusBadge status={readiness.status} /></div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span className="inline-flex items-center gap-1"><CalendarDays size={12} />{formatDate(release.plannedDate)}</span><span>{readiness.score}% ready</span></div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${readiness.status === "At risk" ? "bg-rose-500" : "bg-emerald-500"}`} style={{ width: `${readiness.score}%` }} /></div>
                  </div>
                );
              })}
            </div>
          )}
          <Link href="/release-readiness" className="flex items-center justify-center gap-1 border-t border-slate-100 py-3 text-xs font-semibold text-indigo-700 hover:bg-slate-50">Release calendar <ArrowRight size={13} /></Link>
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.9fr)]">
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-900">Recent change requests</h2><p className="mt-0.5 text-xs text-slate-500">Latest updates from your teams</p></div><Link href="/change-requests" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900">All requests <ArrowRight size={13} /></Link></div>
          {recent.length === 0 ? <EmptyState title="No change requests" description="Change requests you create will appear here." /> : (
            <div className="table-scroll"><table className="w-full text-left"><thead><tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-400"><th className="px-5 py-3">Request</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Status</th><th className="px-5 py-3">Updated</th></tr></thead>
              <tbody className="divide-y divide-slate-50">{recent.map((request) => {
                const project = data.projects.find((p) => p.id === request.projectId);
                return <tr key={request.id} className="hover:bg-slate-50/70"><td className="px-5 py-3"><Link href={`/change-requests/${request.id}`} className="block"><div className="text-xs font-semibold text-indigo-700">{request.id}</div><div className="mt-0.5 max-w-[230px] truncate text-xs font-medium text-slate-800">{request.title}</div></Link></td><td className="px-4 py-3 text-xs text-slate-600">{project?.name ?? "—"}</td><td className="px-4 py-3"><StatusBadge status={request.priority} /></td><td className="px-4 py-3"><StatusBadge status={request.status} /></td><td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">{relativeTime(request.updatedAt)}</td></tr>;
              })}</tbody></table></div>
          )}
        </div>

        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="text-sm font-semibold text-slate-900">Recent activity</h2><p className="mt-0.5 text-xs text-slate-500">Latest change request updates</p></div><span aria-hidden="true" className="rounded-md p-1.5 text-slate-400"><Clock3 size={15} /></span></div>
          {recentActivity.length === 0 ? <EmptyState title="No activity yet" description="Updates to change requests will appear here." /> : (
            <div className="divide-y divide-slate-100">{recentActivity.map((cr) => <div key={cr.id} className="flex gap-3 px-5 py-4"><Avatar name={cr.requester} /><div className="min-w-0 flex-1"><div className="text-xs leading-5 text-slate-600"><span className="font-semibold text-slate-800">{cr.requester}</span> updated <Link href={`/change-requests/${cr.id}`} className="font-semibold text-slate-800 hover:text-indigo-800">{cr.id} · {cr.title}</Link></div><div className="mt-1 text-xs text-slate-400">{relativeTime(cr.updatedAt)} · {cr.status}</div></div></div>)}</div>
          )}
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3"><div className="flex items-center gap-1.5 text-xs text-slate-500"><span className="size-1.5 rounded-full bg-emerald-500" /> Data stored locally in your browser</div><Link href="/impact-analysis" className="text-xs font-semibold text-indigo-700 hover:text-indigo-900">View impact queue</Link></div>
        </div>
      </section>
    </div>
  );
}

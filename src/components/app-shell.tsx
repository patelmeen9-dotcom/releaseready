"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Activity, Bell, ChevronDown, ChevronsLeft, ChevronsRight, ClipboardCheck, Command,
  FolderKanban, Gauge, GitPullRequest, LayoutDashboard, Menu, Search, Settings2, X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useData } from "@/lib/data/store";
import { deriveNotifications, releaseHealth } from "@/lib/data/calculations";
import { Avatar } from "@/components/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LoadingState } from "@/components/states";

const primaryNavigation: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Projects", href: "/projects", icon: FolderKanban },
  { label: "Change Requests", href: "/change-requests", icon: GitPullRequest },
  { label: "Impact Analysis", href: "/impact-analysis", icon: Activity },
  { label: "UAT Management", href: "/uat", icon: ClipboardCheck },
  { label: "Release Readiness", href: "/release-readiness", icon: Gauge },
];

const titleByPath: Record<string, string> = {
  "/": "Overview", "/projects": "Projects", "/change-requests": "Change Requests",
  "/impact-analysis": "Impact Analysis", "/uat": "UAT Management",
  "/release-readiness": "Release Readiness", "/settings": "Settings",
};

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, data, storageError, saveError, markNotificationsRead } = useData();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const notifRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const title = titleByPath[pathname] ?? (pathname.startsWith("/projects/") ? "Project details" : pathname.startsWith("/change-requests/") ? "Change request" : pathname.startsWith("/uat/") ? "UAT case" : "Workspace");
  const notifications = useMemo(() => (data ? deriveNotifications(data) : []), [data]);
  const readIds = useMemo(() => new Set(data?.settings.readNotificationIds ?? []), [data]);
  const unread = notifications.filter((n) => !readIds.has(n.id));
  const health = useMemo(() => (data ? releaseHealth(data) : { percentOnTrack: 0, label: "—" }), [data]);
  const openCrCount = data ? data.changeRequests.filter((c) => c.status !== "Approved" && c.status !== "Rejected").length : 0;
  const displayName = data?.settings.displayName ?? "Morgan Chen";
  const role = data?.settings.role ?? "Release manager";

  const searchResults = useMemo(() => {
    if (!data || !searchValue.trim()) return { projects: [], crs: [] };
    const q = searchValue.toLowerCase();
    return {
      projects: data.projects.filter((p) => `${p.name} ${p.description} ${p.owner}`.toLowerCase().includes(q)).slice(0, 4),
      crs: data.changeRequests.filter((c) => `${c.id} ${c.title} ${c.requester}`.toLowerCase().includes(q)).slice(0, 5),
    };
  }, [data, searchValue]);
  const hasResults = searchResults.projects.length + searchResults.crs.length > 0;

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotificationsOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setNotificationsOpen(false); setSearchOpen(false); }
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDocClick); document.removeEventListener("keydown", onKey); };
  }, []);

  useEffect(() => { setMobileOpen(false); setNotificationsOpen(false); }, [pathname]);

  function openNotifications() {
    const next = !notificationsOpen;
    setNotificationsOpen(next);
    if (next && unread.length) markNotificationsRead(unread.map((n) => n.id));
  }

  function goTo(href: string) {
    router.push(href);
    setSearchOpen(false);
    setSearchValue("");
  }

  return (
    <div className={cn("flex min-h-screen bg-[var(--canvas)]", data?.settings.compactTables && "density-compact")}>
      {mobileOpen && <button aria-label="Close navigation" className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" onClick={() => setMobileOpen(false)} />}
      <aside className={cn("sidebar-scroll fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col overflow-y-auto border-r border-slate-200 bg-white transition-[width,transform] duration-200 lg:static lg:translate-x-0", collapsed && "lg:w-[76px]", mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0")}>
        <div className={cn("flex h-[68px] shrink-0 items-center gap-3 border-b border-slate-100 px-5", collapsed && "lg:justify-center lg:px-0")}>
          <div className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-indigo-800 text-white shadow-sm"><Command size={17} strokeWidth={2.2} /></div>
          <div className={cn("min-w-0", collapsed && "lg:hidden")}>
            <div className="truncate text-base font-bold tracking-tight text-slate-900">ReleaseReady</div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Workspace</div>
          </div>
          <button aria-label="Close navigation" className="ml-auto rounded-md p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(false)}><X size={17} /></button>
        </div>
        <div className={cn("px-3 pt-5", collapsed && "lg:px-2")}>
          <div className={cn("mb-2 px-2 text-xs font-bold uppercase tracking-wider text-slate-400", collapsed && "lg:hidden")}>Workspace</div>
          <nav aria-label="Main navigation" className="space-y-1">
            {primaryNavigation.map(({ label, href, icon: Icon }) => {
              const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link key={href} href={href} onClick={() => setMobileOpen(false)} title={collapsed ? label : undefined} aria-current={active ? "page" : undefined} className={cn("group flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors", active ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900", collapsed && "lg:justify-center lg:px-0")}>
                  <Icon size={17} strokeWidth={active ? 2.2 : 1.8} className={cn("shrink-0", active ? "text-indigo-700" : "text-slate-400 group-hover:text-slate-600")} />
                  <span className={cn("truncate", collapsed && "lg:hidden")}>{label}</span>
                  {label === "Change Requests" && ready && <span className={cn("ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500", collapsed && "lg:hidden")}>{openCrCount}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className={cn("mt-auto border-t border-slate-100 p-3", collapsed && "lg:px-2")}>
          <div className={cn("mb-3 rounded-md border border-slate-200 bg-slate-50 p-3", collapsed && "lg:hidden")}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Release health</span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><span className="size-1.5 rounded-full bg-emerald-500" /> {ready ? health.label : "…"}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${ready ? health.percentOnTrack : 0}%` }} /></div>
            <div className="mt-2 text-xs text-slate-500">{ready ? `${health.percentOnTrack}% of releases on track` : "Loading…"}</div>
          </div>
          <Link href="/settings" title={collapsed ? "Settings" : undefined} onClick={() => setMobileOpen(false)} className={cn("flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium text-slate-600 hover:bg-slate-50", collapsed && "lg:justify-center lg:px-0")}>
            <Settings2 size={17} className="shrink-0 text-slate-400" /><span className={cn(collapsed && "lg:hidden")}>Settings</span>
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button aria-label="Profile menu" className={cn("mt-2 flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500", collapsed && "lg:justify-center lg:px-0")} title="Profile menu">
                <Avatar name={displayName} />
                <span className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
                  <span className="block truncate text-xs font-semibold text-slate-800">{displayName}</span>
                  <span className="block truncate text-xs text-slate-500">{role}</span>
                </span>
                <ChevronDown size={15} className={cn("shrink-0 text-slate-400", collapsed && "lg:hidden")} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onSelect={() => goTo("/settings")}><Settings2 size={14} /> Profile &amp; settings</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => goTo("/release-readiness")}><Gauge size={14} /> Release readiness</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex h-[68px] items-center justify-between px-4 sm:px-7">
            <div className="flex min-w-0 items-center gap-3">
              <button aria-label="Open navigation" className="-ml-1 rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMobileOpen(true)}><Menu size={19} /></button>
              <button aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="hidden rounded-md p-2 text-slate-500 hover:bg-slate-100 lg:inline-flex" onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronsRight size={17} /> : <ChevronsLeft size={17} />}</button>
              <div className="hidden items-center gap-2 text-xs text-slate-400 md:flex"><span>Workspace</span><span>/</span><span className="truncate font-semibold text-slate-700">{title}</span></div>
              <div className="truncate text-sm font-semibold text-slate-800 md:hidden">{title}</div>
            </div>
            <div className="flex items-center gap-1.5">
              <button aria-label="Search" aria-expanded={searchOpen} className="rounded-md p-2 text-slate-500 hover:bg-slate-100" onClick={() => setSearchOpen(!searchOpen)}><Search size={17} /></button>
              <div className="relative" ref={notifRef}>
                <button aria-label="Notifications" aria-expanded={notificationsOpen} className="relative rounded-md p-2 text-slate-500 hover:bg-slate-100" onClick={openNotifications}><Bell size={17} />{unread.length > 0 && <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-rose-500 text-[0.55rem] font-bold text-white ring-2 ring-white">{unread.length}</span>}</button>
                {notificationsOpen && (
                  <div className="absolute right-0 top-11 z-50 w-[min(290px,calc(100vw-2rem))] rounded-lg border border-slate-200 bg-white p-3 shadow-xl">
                    <div className="mb-2 flex items-center justify-between"><span className="text-sm font-semibold text-slate-900">Notifications</span><span className="text-xs font-semibold text-indigo-700">{notifications.length} total</span></div>
                    {notifications.length === 0 ? <p className="p-2 text-xs text-slate-500">No notifications. Releases are on track.</p> : (
                      <div className="space-y-1">{notifications.map((n) => (
                        <Link key={n.id} href={n.href} onClick={() => setNotificationsOpen(false)} className="flex gap-2.5 rounded-md p-2 hover:bg-slate-50">
                          <span className={cn("mt-1 size-2 shrink-0 rounded-full", n.tone === "rose" ? "bg-rose-500" : n.tone === "amber" ? "bg-amber-500" : "bg-indigo-500")} />
                          <div className="min-w-0"><div className="truncate text-xs font-medium text-slate-800">{n.title}</div><div className="mt-0.5 text-xs text-slate-500">{n.detail}</div></div>
                        </Link>
                      ))}</div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
          {searchOpen && (
            <div ref={searchRef} className="border-t border-slate-100 px-4 py-3 sm:px-7">
              <div className="relative mx-auto max-w-xl">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input autoFocus aria-label="Search projects and change requests" className="h-10 w-full rounded-md border border-slate-200 bg-white pl-9 pr-9 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 placeholder:text-slate-400" placeholder="Search projects and change requests…" value={searchValue} onChange={(e) => setSearchValue(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && searchValue.trim()) goTo(`/change-requests?search=${encodeURIComponent(searchValue.trim())}`); }} />
                <button aria-label="Close search" className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700" onClick={() => setSearchOpen(false)}><X size={14} /></button>
                {searchValue.trim() && (
                  <div className="absolute inset-x-0 top-12 z-50 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                    {!hasResults && <p className="px-4 py-3 text-xs text-slate-500">No projects or change requests match “{searchValue}”.</p>}
                    {searchResults.projects.length > 0 && <div className="border-b border-slate-100 py-2"><div className="px-4 pb-1 text-xs font-bold uppercase tracking-wider text-slate-400">Projects</div>{searchResults.projects.map((p) => <button key={p.id} className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-50" onClick={() => goTo(`/projects/${p.id}`)}><FolderKanban size={14} className="shrink-0 text-slate-400" /><span className="truncate font-medium text-slate-800">{p.name}</span><span className="ml-auto text-xs text-slate-400">{p.owner}</span></button>)}</div>}
                    {searchResults.crs.length > 0 && <div className="py-2"><div className="px-4 pb-1 text-xs font-bold uppercase tracking-wider text-slate-400">Change requests</div>{searchResults.crs.map((c) => <button key={c.id} className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-slate-50" onClick={() => goTo(`/change-requests/${c.id}`)}><GitPullRequest size={14} className="shrink-0 text-slate-400" /><span className="shrink-0 text-xs font-semibold text-indigo-700">{c.id}</span><span className="truncate font-medium text-slate-800">{c.title}</span></button>)}</div>}
                  </div>
                )}
              </div>
            </div>
          )}
        </header>
        {(storageError || saveError) && <div role="alert" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900 sm:px-7">{storageError ?? "Could not save to browser storage. Changes may not persist after refresh."}</div>}
        <main className="content-scroll min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-7 sm:py-7 lg:px-9">
          <div className="mx-auto w-full max-w-[1440px] animate-in">{ready ? children : <LoadingState />}</div>
        </main>
      </div>
    </div>
  );
}

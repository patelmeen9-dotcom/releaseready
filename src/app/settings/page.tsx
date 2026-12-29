"use client";

import { useState } from "react";
import { Bell, Check, CircleUserRound, LockKeyhole, RotateCcw, SlidersHorizontal } from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar } from "@/components/avatar";
import { Dialog } from "@/components/ui/dialog";
import { FormField } from "@/components/form-fields";
import { useData } from "@/lib/data/store";

const SECTIONS = [
  { id: "profile", label: "Profile", icon: CircleUserRound },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "preferences", label: "Preferences", icon: SlidersHorizontal },
  { id: "security", label: "Security", icon: LockKeyhole },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

export default function SettingsPage() {
  const { data, updateSettings, resetDemoData } = useData();
  const [section, setSection] = useState<SectionId>("notifications");
  const [saved, setSaved] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  if (!data) return null;
  const prefs = data.settings;

  function patch(p: Partial<typeof prefs>) {
    updateSettings(p);
    setDirty(true);
    setSaved(false);
  }

  function save() {
    // Settings are already persisted on change; Save confirms the current state.
    setSaved(true);
    setDirty(false);
  }

  return (
    <div className="space-y-6">
      <PageHeading title="Settings" description="Manage workspace preferences for your ReleaseReady experience." actions={<Button disabled={!dirty && !saved} onClick={save}>{saved && !dirty ? <><Check size={14} /> Saved</> : "Save changes"}</Button>} />
      {saved && !dirty && <div role="status" className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"><Check size={15} /> Preferences saved to browser storage.</div>}
      <div className="grid gap-5 lg:grid-cols-[210px_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto lg:block lg:space-y-1">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button key={id} aria-current={section === id ? "page" : undefined} onClick={() => setSection(id)} className={`flex h-9 shrink-0 items-center gap-2.5 rounded-md px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${section === id ? "bg-indigo-50 text-indigo-800" : "text-slate-600 hover:bg-slate-100"}`}><Icon size={15} />{label}</button>
          ))}
        </nav>
        <div className="space-y-5">
          {section === "profile" && (
            <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-semibold text-slate-900">Profile</h2><p className="mt-0.5 text-xs text-slate-500">Shown in the sidebar and used as the default owner/requester.</p></div>
              <div className="space-y-4 p-5">
                <div className="flex items-center gap-3"><Avatar name={prefs.displayName} /><div><div className="text-sm font-semibold text-slate-800">{prefs.displayName}</div><div className="text-xs text-slate-500">{prefs.role}</div></div></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Display name"><Input value={prefs.displayName} onChange={(e) => patch({ displayName: e.target.value })} /></FormField>
                  <FormField label="Role"><Input value={prefs.role} onChange={(e) => patch({ role: e.target.value })} /></FormField>
                </div>
              </div>
            </section>
          )}
          {section === "notifications" && (
            <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-semibold text-slate-900">Notifications</h2><p className="mt-0.5 text-xs text-slate-500">Choose which updates you receive in this prototype.</p></div>
              <div className="divide-y divide-slate-100">
                <PreferenceRow label="Change request updates" description="Get notified when a request you follow changes status." enabled={prefs.emailUpdates} onToggle={() => patch({ emailUpdates: !prefs.emailUpdates })} />
                <PreferenceRow label="Release risk alerts" description="Receive an alert when a release moves into an at-risk state." enabled={prefs.releaseAlerts} onToggle={() => patch({ releaseAlerts: !prefs.releaseAlerts })} />
                <PreferenceRow label="Weekly workspace summary" description="A weekly digest of request, UAT, and release activity." enabled={prefs.weeklyDigest} onToggle={() => patch({ weeklyDigest: !prefs.weeklyDigest })} />
              </div>
            </section>
          )}
          {section === "preferences" && (
            <>
              <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-semibold text-slate-900">Display preferences</h2><p className="mt-0.5 text-xs text-slate-500">Tune how information is presented.</p></div>
                <PreferenceRow label="Compact data tables" description="Reduce row height in data tables to show more records at once. Applies immediately and is saved." enabled={prefs.compactTables} onToggle={() => patch({ compactTables: !prefs.compactTables })} />
              </section>
              <section className="rounded-lg border border-rose-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-semibold text-rose-800">Demo data</h2><p className="mt-0.5 text-xs text-slate-500">Restore the original demonstration dataset. All local changes will be lost.</p></div>
                <div className="p-5"><Button variant="danger" onClick={() => setResetOpen(true)}><RotateCcw size={14} /> Reset demo data…</Button></div>
              </section>
            </>
          )}
          {section === "security" && (
            <section className="rounded-lg border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 px-5 py-4"><h2 className="text-sm font-semibold text-slate-900">Security</h2><p className="mt-0.5 text-xs text-slate-500">Account security for this prototype.</p></div>
              <div className="space-y-3 p-5 text-xs leading-6 text-slate-600">
                <p>This prototype has no authentication. All data is stored only in your browser&apos;s local storage and is never sent to a server.</p>
                <p>Authentication, roles, and audit history are planned with the database phase. Do not store sensitive or production data in this prototype.</p>
              </div>
            </section>
          )}
          <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">Preferences are stored in your browser (localStorage key <span className="font-mono">release-ready:store</span>, schema v1) and retained after refresh.</div>
        </div>
      </div>

      <Dialog open={resetOpen} onClose={() => setResetOpen(false)} title="Reset demo data?">
        <p className="text-sm leading-6 text-slate-600">This will discard every project, change request, assessment, test case, release, and preference you have created or edited, and restore the original demo dataset. This cannot be undone.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setResetOpen(false)}>Cancel</Button>
          <Button variant="danger" onClick={() => { resetDemoData(); setResetOpen(false); setDirty(false); setSaved(false); }}>Reset demo data</Button>
        </div>
      </Dialog>
    </div>
  );
}

function PreferenceRow({ label, description, enabled, onToggle }: { label: string; description: string; enabled: boolean; onToggle: () => void }) {
  return <div className="flex items-center justify-between gap-4 px-5 py-4"><div><div className="text-xs font-medium text-slate-800">{label}</div><div className="mt-1 text-xs text-slate-500">{description}</div></div><button role="switch" aria-checked={enabled} aria-label={label} onClick={onToggle} className={`relative h-[22px] w-10 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${enabled ? "bg-indigo-700" : "bg-slate-300"}`}><span className={`absolute top-[3px] size-4 rounded-full bg-white shadow-sm transition-transform ${enabled ? "left-[21px]" : "left-[3px]"}`} /></button></div>;
}

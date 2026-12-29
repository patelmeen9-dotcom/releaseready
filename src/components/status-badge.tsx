import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "emerald" | "indigo" | "sky" | "amber" | "rose" | "slate" | "violet";

const toneClasses: Record<BadgeTone, string> = {
  emerald: "bg-emerald-50 text-emerald-700",
  indigo: "bg-indigo-50 text-indigo-700",
  sky: "bg-sky-50 text-sky-700",
  amber: "bg-amber-50 text-amber-800",
  rose: "bg-rose-50 text-rose-700",
  slate: "bg-slate-100 text-slate-600",
  violet: "bg-violet-50 text-violet-700",
};

const statusTones: Record<string, BadgeTone> = {
  active: "emerald", approved: "emerald", passed: "emerald", complete: "emerald", "on track": "emerald", ready: "emerald",
  "in review": "indigo", "in progress": "indigo",
  "uat in progress": "sky", planning: "sky",
  "impact assessment": "amber", "needs review": "amber", "changes requested": "amber", medium: "amber",
  high: "rose", critical: "rose", "at risk": "rose", failed: "rose", blocked: "rose", rejected: "rose",
  low: "slate", draft: "slate", "on hold": "slate", "not run": "slate",
};

export function toneForStatus(status: string): BadgeTone {
  return statusTones[status.toLowerCase()] ?? "slate";
}

export function StatusBadge({ status, tone, children, className }: { status?: string; tone?: BadgeTone; children?: ReactNode; className?: string }) {
  const label = children ?? status ?? "";
  const resolved = tone ?? (status ? toneForStatus(status) : typeof label === "string" ? toneForStatus(label) : "slate");
  return <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", toneClasses[resolved], className)}>{label}</span>;
}

export function PriorityBadge({ priority }: { priority: string }) {
  return <StatusBadge status={priority}>{priority}</StatusBadge>;
}

export function RiskBadge({ risk }: { risk: string }) {
  return <StatusBadge status={risk}>{risk} risk</StatusBadge>;
}

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const tones: Record<string, string> = {
  indigo: "bg-indigo-50 text-indigo-700", sky: "bg-sky-50 text-sky-700", amber: "bg-amber-50 text-amber-800",
  emerald: "bg-emerald-50 text-emerald-700", rose: "bg-rose-50 text-rose-700", slate: "bg-slate-100 text-slate-600", violet: "bg-violet-50 text-violet-700",
};

export function StatCard({ label, value, detail, icon: Icon, tone = "indigo" }: { label: string; value: string | number; detail?: string; icon: LucideIcon; tone?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-md", tones[tone] ?? tones.indigo)}><Icon size={17} /></span>
      <div className="min-w-0"><div className="text-xl font-bold leading-none text-slate-900">{value}</div><div className="mt-1 truncate text-xs text-slate-500">{label}</div>{detail && <div className="mt-0.5 truncate text-xs text-slate-400">{detail}</div>}</div>
    </div>
  );
}

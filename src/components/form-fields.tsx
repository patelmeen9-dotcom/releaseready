import type { ReactNode } from "react";

export function FormField({ label, children, error }: { label: string; children: ReactNode; error?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      {children}
      {error && <span role="alert" className="block text-xs font-medium text-rose-700">{error}</span>}
    </label>
  );
}

export function parseList(value: string): string[] {
  return value.split(/[\n,]/).map((s) => s.trim()).filter(Boolean);
}

export function listToText(items: string[]): string {
  return items.join("\n");
}

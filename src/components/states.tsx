import { AlertTriangle, Inbox } from "lucide-react";

export function LoadingState({ label = "Loading workspace…" }: { label?: string }) {
  return (
    <div role="status" className="space-y-6">
      <div className="loading-pulse h-8 w-56 rounded-md bg-slate-200" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[1, 2, 3, 4].map((i) => <div key={i} className="loading-pulse h-20 rounded-lg bg-slate-200/80" />)}</div>
      <div className="loading-pulse h-64 rounded-lg bg-slate-200/60" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 p-12 text-center">
      <Inbox size={22} className="text-slate-300" />
      <div className="text-sm font-semibold text-slate-700">{title}</div>
      <p className="max-w-sm text-xs leading-5 text-slate-500">{description}</p>
      {action}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return <div role="alert" className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800"><AlertTriangle size={15} className="shrink-0" />{message}</div>;
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return <p role="alert" className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">{message}</p>;
}

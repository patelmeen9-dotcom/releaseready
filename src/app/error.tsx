"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-20 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-rose-50 text-rose-500"><AlertTriangle size={22} /></span>
      <h1 className="text-xl font-bold text-slate-900">Something went wrong</h1>
      <p className="max-w-sm text-sm leading-6 text-slate-500">{error.message || "An unexpected error occurred while loading this page."}</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}

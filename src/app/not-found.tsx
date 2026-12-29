import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-3 py-20 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><FileQuestion size={22} /></span>
      <h1 className="text-xl font-bold text-slate-900">Record not found</h1>
      <p className="max-w-sm text-sm leading-6 text-slate-500">This project, change request, or test case does not exist in the current workspace. It may have been deleted.</p>
      <div className="mt-2 flex gap-2">
        <Link href="/" className="inline-flex h-9 items-center rounded-md bg-primary px-3.5 text-sm font-semibold text-white hover:bg-indigo-800">Go to overview</Link>
        <Link href="/projects" className="inline-flex h-9 items-center rounded-md border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">View projects</Link>
      </div>
    </div>
  );
}

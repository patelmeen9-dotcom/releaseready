import { initialsOf } from "@/lib/format";
import { cn } from "@/lib/utils";

export function Avatar({ name, className, size = "md" }: { name: string; className?: string; size?: "sm" | "md" }) {
  return <span aria-hidden="true" className={cn("flex shrink-0 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-600", size === "sm" ? "size-6 text-[0.5rem]" : "size-8 text-xs", className)}>{initialsOf(name)}</span>;
}

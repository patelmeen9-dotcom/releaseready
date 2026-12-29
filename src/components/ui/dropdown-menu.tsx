"use client";

import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const DropdownMenu = DropdownMenuPrimitive.Root;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

export function DropdownMenuContent({ children, className, align = "end" }: { children: ReactNode; className?: string; align?: "start" | "end" | "center" }) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content align={align} sideOffset={6} className={cn("z-50 min-w-[180px] rounded-lg border border-slate-200 bg-white p-1.5 shadow-xl outline-none", className)}>
        {children}
      </DropdownMenuPrimitive.Content>
    </DropdownMenuPrimitive.Portal>
  );
}

export function DropdownMenuItem({ children, onSelect, className }: { children: ReactNode; onSelect?: () => void; className?: string }) {
  return (
    <DropdownMenuPrimitive.Item
      onSelect={onSelect}
      className={cn("flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium text-slate-700 outline-none hover:bg-slate-50 focus:bg-indigo-50 focus:text-indigo-800", className)}
    >
      {children}
    </DropdownMenuPrimitive.Item>
  );
}

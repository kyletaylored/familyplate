"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";

// Dependency-free popover — the project has no @radix-ui/react-tooltip or
// react-popover installed, and this is simple enough not to warrant adding
// one. Click/focus toggled (not hover-only) so it works on touch devices.
export function InfoTooltip({ children, className }: { children: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <span className={cn("relative inline-flex", className)}>
      <button
        type="button"
        aria-describedby={id}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        className="flex h-4 w-4 items-center justify-center rounded-full border border-muted-foreground/40 text-[10px] font-semibold leading-none text-muted-foreground hover:border-primary hover:text-primary"
      >
        i
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="absolute left-1/2 top-full z-10 mt-2 w-56 -translate-x-1/2 rounded-md border bg-popover p-2 text-xs font-normal text-popover-foreground shadow-md"
        >
          {children}
        </span>
      )}
    </span>
  );
}

"use client";

import { ChevronRight, X } from "lucide-react";
import type { ReactNode } from "react";
import { IconButton } from "@/components/ui";
import { closeDialog } from "@/lib/ui";

export function DialogFrame({ title, children, footer, onSubmit }: {
  title: ReactNode; children: ReactNode; footer?: ReactNode; onSubmit?: () => void;
}) {
  return (
    <form
      noValidate
      onSubmit={(e) => { e.preventDefault(); onSubmit?.(); }}
      className="flex max-h-[min(88dvh,760px)] flex-col"
    >
      <header className="flex items-center justify-between gap-3 py-3 pr-3 pl-5">
        <h2 id="dialog-title" className="min-w-0 truncate text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
        <IconButton label="Close" onClick={closeDialog}><X /></IconButton>
      </header>
      <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 pt-1 pb-5">{children}</div>
      {footer && <footer className="flex items-center gap-2 border-t border-line px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</footer>}
    </form>
  );
}

export function Disclosure({ title, summary, open, children }: { title: string; summary?: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group border-t border-line pt-4">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded font-medium [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-4 text-ink-3 transition-transform duration-200 group-open:rotate-90" />
        {title}
        {summary && <span className="ml-auto text-[13px] font-normal text-ink-3">{summary}</span>}
      </summary>
      <div className="mt-4 space-y-4">{children}</div>
    </details>
  );
}

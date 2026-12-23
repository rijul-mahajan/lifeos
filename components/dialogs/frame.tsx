"use client";

import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { play } from "@/lib/sound";

export function DialogFrame({ title, children, footer, onSubmit }: {
  title: ReactNode; children: ReactNode; footer?: ReactNode; onSubmit?: () => void;
}) {
  return (
    <form noValidate onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        onSubmit?.();
        // Once React has drawn the result: still open with a message means something is missing.
        setTimeout(() => { if (form.querySelector("[role=alert]")) play("warn"); });
      }} className="flex max-h-[min(88dvh,760px)] min-w-0 flex-col">
      <DialogHeader className="px-5 pt-4 pb-3 pr-12 text-left">
        <DialogTitle className="truncate text-[15px] leading-normal tracking-[-0.01em]">{title}</DialogTitle>
      </DialogHeader>
      <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 pt-1 pb-5">{children}</div>
      {footer && <DialogFooter className="flex-row items-center justify-start border-t px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:justify-start">{footer}</DialogFooter>}
    </form>
  );
}

export function Disclosure({ title, summary, open, children }: { title: string; summary?: string; open?: boolean; children: ReactNode }) {
  return (
    <Collapsible defaultOpen={open} className="border-t pt-2.5">
      <CollapsibleTrigger asChild>
        <Button type="button" variant="ghost" className="group -mx-2 w-[calc(100%+1rem)] justify-start px-2 has-[>svg]:px-2">
          <ChevronRight className="text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-90" />
          {title}
          {summary && <span className="ml-auto text-[13px] font-normal text-muted-foreground">{summary}</span>}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="-mx-1 overflow-hidden px-1 data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
        <div className="space-y-4 pt-3 pb-1">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

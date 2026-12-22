"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const name = (zone: string) => zone.replaceAll("_", " ");

export function TimeZonePicker({ value, onChange, ...props }: { id?: string; value: string | null; onChange: (zone: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const auto = `Automatic (${name(Intl.DateTimeFormat().resolvedOptions().timeZone)})`;
  const pick = (zone: string | null) => { onChange(zone); setOpen(false); };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button {...props} type="button" variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal">
          <span className="truncate">{value ? name(value) : auto}</span><ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) p-0">
        <Command>
          <CommandInput placeholder="Search cities" />
          <CommandList>
            <CommandEmpty>No time zone found.</CommandEmpty>
            <CommandGroup>
              {[null, ...Intl.supportedValuesOf("timeZone")].map((zone) => (
                <CommandItem key={zone ?? "auto"} value={zone ? name(zone) : auto} onSelect={() => pick(zone)}>
                  {zone ? name(zone) : auto}<Check className={cn("ml-auto", zone !== value && "opacity-0")} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

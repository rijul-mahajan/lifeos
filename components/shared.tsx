"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { CircleQuestionMark } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ComponentProps, type ReactElement, type ReactNode, useEffect, useId, useState } from "react";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Field, FieldDescription, FieldError, FieldLabel, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { guide, toggleHint, tour } from "@/lib/guide";
import { HINTS } from "@/lib/help";
import { play } from "@/lib/sound";
import type { Category, Priority } from "@/lib/types";
import { cn } from "@/lib/utils";

/*
 * App-level compositions of the shadcn/ui components in components/ui.
 * Those files are the official source; anything specific to LifeOS belongs here instead.
 */

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/* ---------- Controls ---------- */

/** The app's one tooltip. For controls without visible text, or whose effect the text doesn't say. */
export function Tip({ label, children, ...props }: Omit<ComponentProps<typeof TooltipContent>, "children"> & { label: ReactNode; children: ReactElement }) {
  const [open, setOpen] = useState(false);
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      {/* Menu buttons cancel the press that normally closes a tooltip, so close it before they see it. */}
      <TooltipTrigger asChild onPointerDownCapture={() => setOpen(false)}>{children}</TooltipTrigger>
      <TooltipContent {...props}>{label}</TooltipContent>
    </Tooltip>
  );
}

/** `label` is the full name for screen readers. `tip` is the shorter text shown on screen, when the row already says the rest. */
export function IconButton({ label, tip = label, ...props }: ComponentProps<typeof Button> & { label: string; tip?: string }) {
  return (
    <Tip label={tip}>
      <Button type="button" variant="ghost" size="icon-sm" aria-label={label} {...props} className={cn("text-muted-foreground", props.className)} />
    </Tip>
  );
}

/** Text in a row that opens something. */
export const RowButton = ({ className, ...props }: ComponentProps<typeof Button>) => (
  <Button type="button" variant="ghost" {...props} className={cn("block h-auto min-h-0! rounded-sm p-0 text-left font-normal whitespace-normal hover:bg-transparent dark:hover:bg-transparent", className)} />
);

/** The round "done" checkbox used for tasks, habits and the daily minimum. */
export function Check({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Checkbox
      checked={checked}
      aria-label={label}
      onCheckedChange={() => { setPressed(true); onChange(); }}
      className={cn(
        "relative size-[22px] rounded-full border-[1.5px] transition duration-200 before:absolute before:-inset-[11px] hover:border-brand active:scale-90 dark:bg-transparent",
        "data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=checked]:text-brand-foreground dark:data-[state=checked]:bg-brand",
        "[&_svg]:animate-in [&_svg]:stroke-[3] [&_svg]:duration-300 [&_svg]:zoom-in-0",
        checked && pressed && "ripple",
      )}
    />
  );
}

/** A toggle shown as a symbol or a single letter. The tooltip sits inside so the toggle's own on/off data-state wins. */
export function ToggleTip({ label, children, ...props }: ComponentProps<typeof ToggleGroupItem> & { label: string }) {
  return (
    <Tooltip>
      <ToggleGroupItem asChild aria-label={label} {...props}><TooltipTrigger>{children}</TooltipTrigger></ToggleGroupItem>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/* ---------- Fields ---------- */

/** Label, control and message, wired together for screen readers. */
export function FormField({ label, hint, error, children }: {
  label: string; hint?: string; error?: string; children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode;
}) {
  const id = useId();
  return (
    <Field data-invalid={!!error || undefined} className="min-w-0 gap-2">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children({ id, "aria-describedby": error || hint ? `${id}-note` : undefined, "aria-invalid": !!error || undefined })}
      {error ? <FieldError id={`${id}-note`}>{error}</FieldError> : hint && <FieldDescription id={`${id}-note`}>{hint}</FieldDescription>}
    </Field>
  );
}

/** Pick one of a few options. */
export function Choice<T extends string>({ label, note, options, value, onChange }: {
  label: string; note?: string; options: readonly { value: T; label: string }[]; value: T | ""; onChange: (v: T) => void;
}) {
  return (
    <Field className="gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <FieldTitle>{label}</FieldTitle>
        {note && <span className="text-[13px] text-muted-foreground tabular-nums">{note}</span>}
      </div>
      <ToggleGroup type="single" variant="outline" aria-label={label} value={value} onValueChange={(v) => v && onChange(v as T)} className="w-full">
        {options.map((o) => <ToggleGroupItem key={o.value} value={o.value} className="flex-1 text-muted-foreground">{o.label}</ToggleGroupItem>)}
      </ToggleGroup>
    </Field>
  );
}

const NONE = "none"; // Radix reserves the empty string for "nothing chosen"

/** Dropdown for a list of options. An option with an empty value means "none" or "all". */
export function OptionSelect({ options, value, onChange, className, ...props }: Omit<ComponentProps<typeof SelectTrigger>, "value" | "onChange"> & {
  options: { value: string; label: ReactNode }[]; value: string; onChange: (value: string) => void;
}) {
  return (
    <Select value={value || NONE} onValueChange={(v) => { play("tap"); onChange(v === NONE ? "" : v); }}>
      <SelectTrigger {...props} className={cn("w-full min-w-0", className)}><SelectValue /></SelectTrigger>
      <SelectContent position="popper">
        {options.map((o) => <SelectItem key={o.value} value={o.value || NONE}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

/** Number box that lets you clear it while typing and settles on a valid value when you leave. */
export function NumberInput({
  value, onChange, min = 0, max, ...props
}: Omit<ComponentProps<typeof Input>, "value" | "onChange"> & { value: number; onChange: (n: number) => void; min?: number; max: number }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Input
      inputMode="numeric"
      {...props}
      value={draft ?? value}
      onChange={(e) => {
        const text = e.target.value.replace(/\D/g, "");
        setDraft(text);
        if (text) onChange(Math.min(max, Math.max(min, Number(text))));
      }}
      onBlur={() => setDraft(null)}
      className={cn("tabular-nums", props.className)}
    />
  );
}

/** shadcn's time picker: its Input without the browser's own clock button. */
export const TimeInput = (props: ComponentProps<typeof Input>) => (
  <Input type="time" {...props} className={cn("appearance-none tabular-nums [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none", props.className)} />
);

/* ---------- Surfaces ---------- */

export function Panel({ title, action, children, className, ...props }: Omit<ComponentProps<typeof Card>, "title"> & { title?: ReactNode; action?: ReactNode }) {
  return (
    <Card {...props} className={cn("block py-0 shadow-panel", className)}>
      {title && (
        <CardHeader className="flex min-h-14 items-center justify-between gap-3 px-5 pt-1.5">
          <CardTitle role="heading" aria-level={2} className="text-[15px] tracking-[-0.01em]">{title}</CardTitle>
          {action && <CardAction className="self-center">{action}</CardAction>}
        </CardHeader>
      )}
      {children}
    </Card>
  );
}

export function PageHeader({ title, children, note }: { title: string; note?: string; children?: ReactNode }) {
  const path = usePathname();
  const hint = HINTS[path];
  const seen = guide.use();
  const touring = tour.use() !== null;
  const open = !!hint && !!seen && !seen.closed.includes(path) && !touring;
  return (
    <>
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="flex items-center gap-1">
          <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.03em]">{title}</h1>
          {hint && <IconButton label="About this page" aria-expanded={open} onClick={() => toggleHint(path)}><CircleQuestionMark /></IconButton>}
        </div>
        {note && <p className="mt-1 text-soft">{note}</p>}
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </header>
    {open && (
      <aside aria-label="Hint" className="-mt-2 mb-5 flex animate-rise flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-brand-soft py-2.5 pr-2.5 pl-4 text-[13px]">
        <p className="min-w-60 flex-1">{hint.text}</p>
        <div className="flex max-sm:-ml-3">
          <Button asChild variant="ghost" size="sm"><Link href={`/dashboard/help?topic=${hint.topic}`}>More in Help</Link></Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => toggleHint(path)}>Got it</Button>
        </div>
      </aside>
    )}
    </>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Empty className="animate-rise">
      <EmptyHeader>
        <EmptyMedia className="mb-3"><LogoMark className="size-8 text-tick" /></EmptyMedia>
        <EmptyDescription>{title}</EmptyDescription>
      </EmptyHeader>
      {children && <EmptyContent>{children}</EmptyContent>}
    </Empty>
  );
}

/* ---------- Data ---------- */

export function Bar({ value, label, className, tone = "brand" }: { value: number; label: string; className?: string; tone?: "brand" | "coin" }) {
  return (
    <Progress
      aria-label={label}
      value={Math.round(Math.min(1, Math.max(0, value)) * 100)}
      className={cn("h-1 bg-tick [&>div]:rounded-full [&>div]:duration-700 [&>div]:ease-out", tone === "coin" ? "[&>div]:bg-coin" : "[&>div]:bg-brand", className)}
    />
  );
}

/** Counts up or down to a new value. Screen readers get the final number straight away. */
export function AnimatedNumber({ value }: { value: number }) {
  const still = useReducedMotion();
  const current = useMotionValue(value);
  const text = useTransform(current, (n) => Math.round(n).toLocaleString("en-US"));
  useEffect(() => {
    if (still) current.set(value);
    else return animate(current, value, { duration: 0.7, ease: [0.22, 1, 0.36, 1] }).stop;
  }, [value, still, current]);
  return (
    <span className="tabular-nums">
      <span className="sr-only">{value.toLocaleString("en-US")}</span>
      <motion.span aria-hidden>{text}</motion.span>
    </span>
  );
}

/** Names for --c0 to --c7 in app/globals.css. */
export const CATEGORY_COLORS = ["Teal", "Green", "Indigo", "Amber", "Slate", "Purple", "Rose", "Brown"];
export const Dot = ({ color }: { color: number }) => (
  <span aria-hidden style={{ background: `var(--c${color % CATEGORY_COLORS.length})` }} className="size-1.5 shrink-0 rounded-full" />
);

export function CategoryTag({ categories, id }: { categories: Category[]; id: string | null }) {
  const category = categories.find((c) => c.id === id);
  return category ? <span className="inline-flex min-w-0 items-center gap-1.5"><Dot color={category.color} /><span className="truncate">{category.name}</span></span> : null;
}

export const PRIORITIES = [{ value: "low", label: "Low" }, { value: "medium", label: "Medium" }, { value: "high", label: "High" }] as const;

export function PriorityIcon({ priority }: { priority: Priority }) {
  const level = { low: 1, medium: 2, high: 3 }[priority];
  return (
    <svg viewBox="0 0 14 14" className="size-3.5" aria-hidden>
      {[1, 2, 3].map((n) => (
        <rect key={n} x={n * 4 - 2.5} y={13 - n * 3.6} width="2.5" height={n * 3.6 - 1} rx="1" fill="currentColor" opacity={n <= level ? 1 : 0.28} />
      ))}
    </svg>
  );
}

/** Animates a row's height as it enters and leaves a list. Use inside AnimatePresence. */
export function Collapse({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.li
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0, transition: { duration: 0.3, delay, ease: [0.22, 1, 0.36, 1] } }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn("overflow-hidden", className)}
    >
      {children}
    </motion.li>
  );
}

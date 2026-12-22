"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { type ComponentProps, type ReactNode, useEffect, useId, useState } from "react";
import type { Category, Priority } from "@/lib/types";

export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

/* ---------- Buttons ---------- */

const VARIANTS = {
  primary: "bg-ink text-bg hover:opacity-85",
  secondary: "border border-line bg-raised text-ink shadow-panel hover:border-line-strong hover:bg-sunken",
  ghost: "text-ink-2 hover:bg-hover hover:text-ink",
  danger: "text-danger hover:bg-hover",
};

export function Button({
  variant = "secondary", className, ...props
}: ComponentProps<"button"> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-medium whitespace-nowrap transition duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 max-sm:h-10 [&_svg]:size-4",
        VARIANTS[variant], className,
      )}
    />
  );
}

export function IconButton({ label, className, ...props }: ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={cx(
        "grid size-8 shrink-0 place-items-center rounded-lg text-ink-3 transition duration-200 hover:bg-hover hover:text-ink active:scale-90 disabled:pointer-events-none disabled:opacity-30 max-sm:size-10 [&_svg]:size-4",
        className,
      )}
    />
  );
}

/* ---------- Checkbox ---------- */

export function Check({
  checked, onChange, label, disabled,
}: { checked: boolean; onChange: () => void; label: string; disabled?: boolean }) {
  const [pressed, setPressed] = useState(false);
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => { setPressed(true); onChange(); }}
      className={cx(
        "relative grid size-[22px] shrink-0 place-items-center rounded-full border-[1.5px] transition duration-200 before:absolute before:-inset-[11px] active:scale-90",
        checked ? "border-accent bg-accent text-on-accent" : "border-line-strong text-transparent hover:border-accent",
        checked && pressed && "ripple",
      )}
    >
      <svg viewBox="0 0 12 12" className="check size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M2.5 6.5 5 9l4.5-5.5" />
      </svg>
    </button>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx("relative h-6 w-10 shrink-0 rounded-full transition-colors duration-300 before:absolute before:-inset-2", checked ? "bg-accent" : "bg-line-strong")}
    >
      <span className={cx("absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow-sm transition-transform duration-300 ease-out", checked && "translate-x-4")} />
    </button>
  );
}

/* ---------- Fields ---------- */

const control =
  "w-full rounded-lg border border-line bg-bg px-3 text-ink transition duration-200 hover:border-line-strong focus:border-accent focus:outline-none focus:ring-3 focus:ring-accent-soft max-sm:text-base";

export const Input = ({ className, ...props }: ComponentProps<"input">) => (
  <input {...props} className={cx(control, "h-9 max-sm:h-11", className)} />
);
export const Textarea = ({ className, ...props }: ComponentProps<"textarea">) => (
  <textarea rows={2} {...props} className={cx(control, "field-sizing-content min-h-16 resize-none py-2", className)} />
);
export const Select = ({ className, ...props }: ComponentProps<"select">) => (
  <select {...props} className={cx(control, "h-9 appearance-none bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2212%22%20height=%2212%22%20fill=%22none%22%20stroke=%22%238a8a94%22%20stroke-width=%221.5%22%3E%3Cpath%20d=%22m3%204.5%203%203%203-3%22/%3E%3C/svg%3E')] bg-[position:right_10px_center] bg-no-repeat pr-8 max-sm:h-11", className)} />
);

/** Number box that lets you clear it while typing and settles on a valid value when you leave. */
export function NumberInput({
  value, onChange, min = 0, max, ...props
}: Omit<ComponentProps<"input">, "value" | "onChange"> & { value: number; onChange: (n: number) => void; min?: number; max: number }) {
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
      className={cx("tabular-nums", props.className)}
    />
  );
}

export function Field({ label, hint, error, children }: {
  label: string; hint?: string; error?: string; children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode;
}) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-ink-2">{label}</label>
      {children({ id, "aria-describedby": note && `${id}-note`, "aria-invalid": !!error || undefined })}
      {note && <p id={`${id}-note`} className={cx("mt-1.5 text-[13px]", error ? "text-danger" : "text-ink-3")}>{note}</p>}
    </div>
  );
}

/** A row of choices with a thumb that slides to the selected one. */
export function Segmented<T extends string>({ label, options, value, onChange, className }: {
  label: string; options: readonly { value: T; label: string }[]; value: T; onChange: (v: T) => void; className?: string;
}) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cx("flex rounded-lg bg-sunken p-0.5", className)}>
      {options.map((o) => (
        <label
          key={o.value}
          className={cx(
            "relative flex h-8 flex-1 items-center justify-center rounded-[7px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-200 has-focus-visible:outline-2 has-focus-visible:outline-accent max-sm:h-10",
            o.value === value ? "text-ink" : "text-ink-3 hover:text-ink-2",
          )}
        >
          <input type="radio" name={id} checked={o.value === value} onChange={() => onChange(o.value)} className="sr-only" />
          {o.value === value && (
            <motion.span layoutId={id} transition={{ type: "spring", bounce: 0.15, duration: 0.4 }} className="absolute inset-0 rounded-[7px] border border-line bg-raised shadow-panel" />
          )}
          <span className="relative">{o.label}</span>
        </label>
      ))}
    </div>
  );
}

/* ---------- Surfaces ---------- */

export function Panel({ title, action, children, className, ...props }: Omit<ComponentProps<"section">, "title"> & { title?: ReactNode; action?: ReactNode }) {
  return (
    <section {...props} className={cx("rounded-2xl border border-line bg-raised shadow-panel", className)}>
      {title && (
        <header className="flex min-h-14 items-center justify-between gap-3 px-5 pt-1.5">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, children, note }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.03em]">{title}</h1>
        {note && <p className="mt-1 text-ink-2">{note}</p>}
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </header>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex animate-rise flex-col items-center px-6 py-12 text-center">
      <div aria-hidden className="mb-5 flex h-7 items-center gap-1.5">
        {[10, 16, 28, 16, 10].map((h, i) => <span key={i} style={{ height: h }} className={cx("w-0.5 rounded-full", i === 2 ? "bg-accent" : "bg-tick")} />)}
      </div>
      <p className="max-w-xs text-ink-2">{title}</p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

/* ---------- Data ---------- */

export function Bar({ value, label, className, tone = "bg-accent" }: { value: number; label: string; className?: string; tone?: string }) {
  const percent = Math.min(100, Math.max(0, value * 100));
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100} className={cx("h-1 overflow-hidden rounded-full bg-tick", className)}>
      <div style={{ width: `${percent}%` }} className={cx("h-full rounded-full transition-[width] duration-700 ease-out", tone)} />
    </div>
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

export const CATEGORY_COLORS = 8;
export const Dot = ({ color }: { color: number }) => (
  <span aria-hidden style={{ background: `var(--c${color % CATEGORY_COLORS})` }} className="size-1.5 shrink-0 rounded-full" />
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
      className={cx("overflow-hidden", className)}
    >
      {children}
    </motion.li>
  );
}

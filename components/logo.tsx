import { cn } from "@/lib/utils";

/** An L holding a dot: "L" and "O", or a sun over the edge of the day. app/icon.svg is the same drawing. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-[22px] shrink-0", className)} fill="none" aria-hidden>
      <path d="M4.8 4.8v7.9a6.5 6.5 0 0 0 6.5 6.5h7.9" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
      <circle cx="15.6" cy="8.4" r="3.7" className="fill-brand" />
    </svg>
  );
}

/** The mark with the name beside it. */
export function Logo({ className, wordClassName }: { className?: string; wordClassName?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.02em]", className)}>
      <LogoMark />
      <span className={wordClassName}>LifeOS</span>
    </span>
  );
}

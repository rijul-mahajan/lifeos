"use client";

import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { CalendarCheck2, Check, CircleAlert, Gift, History, ListTodo, Moon, Settings, Sparkles, Sun, SunMedium, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";
import { DialogHost } from "@/components/dialogs/host";
import { AnimatedNumber, Bar, cx, IconButton } from "@/components/ui";
import { progression } from "@/lib/engine";
import { dispatch, init, useAppState, useLoaded, useToday } from "@/lib/store";
import { applyTheme } from "@/lib/theme";
import { dismiss, type Toast, toasts } from "@/lib/ui";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: SunMedium },
  { href: "/dashboard/tasks", label: "Tasks", icon: ListTodo },
  { href: "/dashboard/habits", label: "Habits", icon: CalendarCheck2 },
  { href: "/dashboard/rewards", label: "Rewards", icon: Gift },
  { href: "/dashboard/history", label: "History", icon: History },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function Shell({ children }: { children: ReactNode }) {
  const loaded = useLoaded();
  useEffect(() => { init(); }, []);
  return (
    <MotionConfig reducedMotion="user">
      <a href="#main" className="sr-only z-50 rounded-lg bg-ink px-3 py-2 text-bg focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      {loaded ? <Loaded>{children}</Loaded> : <Loading />}
      <Toaster />
    </MotionConfig>
  );
}

function Loaded({ children }: { children: ReactNode }) {
  const { settings } = useAppState();
  const today = useToday();
  useEffect(() => { dispatch({ type: "seen" }); }, [today]);
  useEffect(() => {
    applyTheme(settings.theme);
    if (settings.theme !== "system") return;
    const query = matchMedia("(prefers-color-scheme: light)");
    const update = () => applyTheme("system");
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [settings.theme]);

  return (
    <>
      <Frame>{children}</Frame>
      <DialogHost />
    </>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <div className="md:flex">
      <aside className="sticky top-0 hidden h-dvh w-[68px] shrink-0 flex-col border-r border-line px-3 py-5 md:flex lg:w-[232px]">
        <Link href="/dashboard" aria-label="LifeOS, go to dashboard" className="mb-7 flex items-center gap-2.5 rounded-lg px-2.5 text-[15px] font-semibold tracking-[-0.02em]">
          <Mark /><span className="max-lg:hidden">LifeOS</span>
        </Link>
        <nav aria-label="Main" className="flex flex-col gap-0.5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              title={label}
              aria-current={path === href ? "page" : undefined}
              className={cx("relative flex h-9 items-center gap-3 rounded-lg px-3 font-medium transition-colors duration-200", path === href ? "text-ink" : "text-ink-2 hover:text-ink")}
            >
              {path === href && <motion.span layoutId="nav" transition={{ type: "spring", bounce: 0.12, duration: 0.45 }} className="absolute inset-0 rounded-lg bg-sunken" />}
              <Icon className="relative size-[17px] shrink-0" strokeWidth={1.8} />
              <span className="relative max-lg:sr-only">{label}</span>
            </Link>
          ))}
        </nav>
        <Level />
      </aside>

      <div className="min-w-0 flex-1">
        <TopBar />
        <main id="main" className="mx-auto max-w-[1080px] px-4 pt-5 pb-32 sm:px-8 md:pt-10 md:pb-20">{children}</main>
      </div>

      <nav aria-label="Main" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 flex rounded-2xl border border-line bg-raised/85 p-1 shadow-float backdrop-blur-xl md:hidden">
        {NAV.slice(0, 5).map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
            className={cx("relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors", path === href ? "text-ink" : "text-ink-3")}
          >
            {path === href && <motion.span layoutId="tab" transition={{ type: "spring", bounce: 0.12, duration: 0.45 }} className="absolute inset-0 rounded-xl bg-hover" />}
            <Icon className="relative size-5" strokeWidth={1.7} />
            <span className="relative">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

function Mark() {
  return (
    <svg viewBox="0 0 20 20" className="size-5 shrink-0" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
      <path d="M2.5 8v4M6.2 6v8M13.8 6v8M17.5 8v4" opacity=".4" /><path d="M10 2.5v15" className="stroke-accent" />
    </svg>
  );
}

export function Coins({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-coin">
      <span aria-hidden className="size-2.5 rounded-full border-[1.5px] border-current" />
      <AnimatedNumber value={value} /><span className="sr-only">coins</span>
    </span>
  );
}

function Level() {
  const p = progression(useAppState());
  return (
    <Link href="/dashboard/rewards" className="mt-auto rounded-xl p-2.5 transition-colors hover:bg-hover" aria-label={`Level ${p.level}, ${p.xp} of ${p.next} XP, ${p.coins} coins`}>
      <div className="flex items-baseline justify-between font-medium max-lg:justify-center">
        <span><span className="max-lg:hidden">Level </span>{p.level}</span>
        <span className="text-[13px] max-lg:hidden"><Coins value={p.coins} /></span>
      </div>
      <Bar value={p.fraction} label="Progress to next level" className="mt-2.5" />
      <p className="mt-2 text-xs text-ink-3 tabular-nums max-lg:hidden">{p.xp.toLocaleString("en-US")} of {p.next.toLocaleString("en-US")} XP</p>
    </Link>
  );
}

function TopBar() {
  const state = useAppState();
  const p = progression(state);
  return (
    <div className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-line bg-bg/85 pr-2 pl-4 backdrop-blur-xl md:hidden">
      <Link href="/dashboard" className="flex items-center gap-2 font-semibold tracking-[-0.02em]"><Mark />LifeOS</Link>
      <div className="flex items-center gap-3 text-[13px] font-medium">
        <Link href="/dashboard/rewards" className="flex h-10 items-center gap-3"><span>Level {p.level}</span><Coins value={p.coins} /></Link>
        <Link href="/dashboard/settings" aria-label="Settings" className="grid size-10 place-items-center rounded-lg text-ink-2"><Settings className="size-[18px]" /></Link>
      </div>
    </div>
  );
}

export function ThemeButton() {
  const { settings } = useAppState();
  return (
    <IconButton
      label="Switch between light and dark"
      onClick={() => dispatch({ type: "settings/set", settings: { theme: document.documentElement.dataset.theme === "dark" ? "light" : "dark" } })}
    >
      {settings.theme === "light" ? <Moon /> : <Sun />}
    </IconButton>
  );
}

function Loading() {
  const block = "animate-pulse-soft rounded-2xl bg-raised border border-line";
  return (
    <div role="status" aria-label="Loading" className="md:flex">
      <div className="hidden h-dvh w-[68px] border-r border-line md:block lg:w-[232px]" />
      <div className="mx-auto w-full max-w-[1080px] flex-1 px-4 pt-20 sm:px-8 md:pt-10">
        <div className="h-8 w-56 animate-pulse-soft rounded-lg bg-sunken" />
        <div className={cx(block, "mt-9 h-56")} />
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_1fr]"><div className={cx(block, "h-72")} /><div className={cx(block, "h-72")} /></div>
      </div>
    </div>
  );
}

function Toaster() {
  const list = toasts.use();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex flex-col items-center gap-2 px-3 md:bottom-7">
      <AnimatePresence mode="popLayout">{list.map((t) => <ToastCard key={t.id} toast={t} />)}</AnimatePresence>
    </div>
  );
}

function ToastCard({ toast: t }: { toast: Toast }) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const start = () => { timer.current = setTimeout(() => dismiss(t.id), t.tone === "error" ? 12_000 : 5000); };
  const stop = () => clearTimeout(timer.current);
  useEffect(() => { start(); return stop; }, []);
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
      transition={{ type: "spring", bounce: 0.2, duration: 0.45 }}
      onPointerEnter={stop}
      onPointerLeave={start}
      onFocus={stop}
      onBlur={start}
      className="pointer-events-auto flex max-w-full items-center gap-3 rounded-xl border border-line bg-raised py-2 pr-2 pl-3.5 shadow-float sm:min-w-80"
    >
      {t.tone && (
        <span className={cx("shrink-0 [&_svg]:size-4", { done: "text-accent", milestone: "text-coin", error: "text-danger" }[t.tone])}>
          {t.tone === "done" ? <Check strokeWidth={2.5} /> : t.tone === "milestone" ? <Sparkles /> : <CircleAlert />}
        </span>
      )}
      <div className="min-w-0 flex-1 py-0.5 text-[13px]">
        <p className="truncate font-medium">{t.title}</p>
        {t.detail && <p className="text-ink-2 tabular-nums">{t.detail}</p>}
      </div>
      {t.action && (
        <button type="button" onClick={() => { t.action!.run(); dismiss(t.id); }} className="h-8 rounded-lg px-2.5 text-[13px] font-medium transition-colors hover:bg-hover max-sm:h-10">
          {t.action.label}
        </button>
      )}
      <IconButton label="Dismiss" onClick={() => dismiss(t.id)}><X /></IconButton>
    </motion.div>
  );
}

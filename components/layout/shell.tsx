"use client";

import { motion, MotionConfig } from "motion/react";
import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun, Timer, Volume2, VolumeX, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { useFocusTarget } from "@/components/focus/focus-dialog";
import { Tour } from "@/components/help/tour";
import { DialogHost } from "@/components/dialogs/host";
import { Logo } from "@/components/logo";
import { AnimatedNumber, Bar, IconButton, Tip } from "@/components/shared";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { progression } from "@/lib/engine";
import { useTimer } from "@/lib/focus";
import { connected } from "@/lib/config";
import { sync } from "@/lib/cloud";
import { loadGuide, tour } from "@/lib/guide";
import { shortcut, TOUR } from "@/lib/help";
import { waitingReminders } from "@/lib/reminders";
import { setSound, sound, startSound } from "@/lib/sound";
import { dispatch, init, startClock, useAppState, useLoaded, useToday } from "@/lib/store";
import { applyTheme, useIsLight } from "@/lib/theme";
import { openDialog, palette } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { Ambient } from "./ambient";
import { HELP, NAV, PAGES, SETTINGS, STUDY } from "./pages";
import { Palette } from "./palette";

export function Shell({ children }: { children: ReactNode }) {
  const loaded = useLoaded();
  useEffect(() => { init(); }, []);
  useEffect(startClock, []);
  useEffect(startSound, []);
  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={300}>
      <a href="#main" className="sr-only z-50 rounded-lg bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      {loaded ? <Loaded>{children}</Loaded> : <Loading />}
      <Toaster
        position="bottom-right"
        offset={28}
        mobileOffset={{ bottom: 96 }}
        closeButton
        toastOptions={{ duration: 5000, classNames: { closeButton: "bg-popover! hover:border-input!", toast: "pointer-events-auto! shadow-float!", description: "text-soft! tabular-nums", success: "[&_[data-icon]]:text-brand", error: "[&_[data-icon]]:text-destructive" } }}
      />
      </TooltipProvider>
    </MotionConfig>
  );
}

function Loaded({ children }: { children: ReactNode }) {
  const { settings, lastSeen } = useAppState();
  const today = useToday();
  const step = tour.use();
  // Only what a tour step asks for can be used while it runs.
  const locked = step !== null && !TOUR[step].attempt;
  // Not for someone who already uses LifeOS and is only new to this browser.
  useEffect(() => { if (loadGuide() && !lastSeen) openDialog({ type: "welcome" }); }, []);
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
      <div inert={locked} className="contents"><Frame>{children}</Frame></div>
      <Tour />
      <DialogHost />
      <Palette />
      <Ambient />
    </>
  );
}

/** Text beside a sidebar icon. It fades but stays in the page, so screen readers always have it. */
const LABEL = "relative whitespace-nowrap transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0";
// Same padding open and closed, so icons never move.
const ITEM = "h-8 gap-3 rounded-lg px-[9.5px] font-medium text-soft group-data-[collapsible=icon]:h-8! group-data-[collapsible=icon]:w-9! group-data-[collapsible=icon]:px-[9.5px]! [&>svg]:size-[17px]";

function Frame({ children }: { children: ReactNode }) {
  // The script in app/layout.tsx has already worked out the saved or default state.
  const [open, setOpen] = useState(() => document.documentElement.dataset.nav !== "collapsed");
  const change = (next: boolean) => {
    const nav = next ? "expanded" : "collapsed";
    setOpen(next);
    document.documentElement.dataset.nav = nav;
    try {
      localStorage.setItem("lifeos:nav", nav);
    } catch {} // Blocked storage only means it isn't remembered.
  };
  return (
    <SidebarProvider
      open={open}
      onOpenChange={change}
      style={{ "--sidebar-width": "14.5rem", "--sidebar-width-icon": "3.75rem" } as CSSProperties}
      className="[&_[data-slot=sidebar-container]]:duration-300 [&_[data-slot=sidebar-container]]:ease-out [&_[data-slot=sidebar-gap]]:duration-300 [&_[data-slot=sidebar-gap]]:ease-out"
    >
      <AppSidebar />
      <div className="min-w-0 flex-1">
        <TopBar />
        <main id="main" className="mx-auto max-w-[1080px] px-4 pt-5 pb-32 sm:px-8 md:pt-10 md:pb-20">{children}</main>
      </div>
      <TabBar />
    </SidebarProvider>
  );
}

/** A sidebar link or button. `badge` counts things that are waiting there. */
function Item({ icon: Icon, label, tip = label, href, badge = 0, onClick, className, ...props }: {
  icon: LucideIcon; label: string; tip?: string; href?: string; badge?: number; onClick?: () => void; className?: string; "data-tour"?: string;
}) {
  const at = usePathname();
  const path = at === STUDY.href ? "/dashboard/growth" : at;
  const { setOpenMobile } = useSidebar();
  const active = path === href;
  const select = () => { setOpenMobile(false); onClick?.(); };
  const content = (
    <>
      {active && <motion.span layoutId="nav" layoutDependency={path} transition={{ type: "spring", bounce: 0.12, duration: 0.45 }} className="absolute inset-0 rounded-lg bg-muted" />}
      <Icon className="relative" strokeWidth={1.8} />
      <span className={LABEL}>{label}</span>
      {badge > 0 && (
        <>
          <span className={cn(LABEL, "ml-auto text-xs text-brand tabular-nums")}>{badge}<span className="sr-only"> waiting</span></span>
          <span aria-hidden className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-brand opacity-0 transition-opacity group-data-[collapsible=icon]:opacity-100" />
        </>
      )}
    </>
  );
  return (
    <SidebarMenuItem {...props}>
      <SidebarMenuButton asChild={!!href} type={href ? undefined : "button"} tooltip={tip} isActive={active} onClick={select} className={cn(ITEM, "relative data-[active=true]:bg-transparent", className)}>
        {href ? <Link href={href} aria-current={active ? "page" : undefined}>{content}</Link> : content}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

function AppSidebar() {
  const state = useAppState();
  const { open, isMobile, toggleSidebar, setOpenMobile } = useSidebar();
  const waiting = waitingReminders(state).length;
  const toggleLabel = open ? "Collapse sidebar" : "Expand sidebar";
  return (
    <Sidebar collapsible="icon" role="region" aria-label="Sidebar">
      <SidebarHeader className="gap-4 overflow-hidden px-3 pt-5 pb-2.5">
        <Tip label="LifeOS home" side="right" hidden={open || isMobile}>
          <Link href="/dashboard" aria-label="LifeOS home" onClick={() => setOpenMobile(false)} className="flex h-6 items-center rounded-lg px-[7px]"><Logo wordClassName={LABEL} /></Link>
        </Tip>
        <SidebarMenu>
          <SidebarMenuItem data-tour="search">
            <SidebarMenuButton
              type="button"
              tooltip={`Search or add (${shortcut("K")})`}
              aria-keyshortcuts="Control+K Meta+K"
              onClick={() => { setOpenMobile(false); palette.set(true); }}
              className={cn(ITEM, "border border-border bg-card px-[8.5px] font-normal text-muted-foreground group-data-[collapsible=icon]:px-[8.5px]!")}
            >
              <Search strokeWidth={1.8} />
              <span className={LABEL}>Search or add</span>
              <kbd aria-hidden className={cn(LABEL, "ml-auto font-sans text-xs max-md:hidden")}>{shortcut("K")}</kbd>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="gap-0 px-3 group-data-[collapsible=icon]:overflow-x-hidden group-data-[collapsible=icon]:overflow-y-auto">
        <nav aria-label="Main" className="space-y-2 pb-1">
          {NAV.map((group, i) => (
            <div key={i} role="group" data-tour={group.label === "Areas" ? "areas" : undefined} aria-label={group.label ?? "Every day"}>
              {group.label && <SidebarGroupLabel aria-hidden className="h-6 px-[9.5px] text-xs font-normal text-muted-foreground group-data-[collapsible=icon]:pointer-events-none group-data-[collapsible=icon]:-mt-6">{group.label}</SidebarGroupLabel>}
              <SidebarMenu className="gap-px">
                {group.pages.map((p) => <Item key={p.href} {...p} badge={p.label === "Planner" ? waiting : 0} />)}
              </SidebarMenu>
            </div>
          ))}
        </nav>
      </SidebarContent>
      <SidebarFooter className="border-t px-3 pt-2.5 pb-3">
        <SidebarMenu className="gap-px">
          <SidebarMenuItem className="pb-1"><Level /></SidebarMenuItem>
          <FocusItem />
          <Item {...SETTINGS} />
          <Item {...HELP} data-tour="help" />
          {!isMobile && <Item icon={open ? PanelLeftClose : PanelLeftOpen} label={toggleLabel} tip={`${toggleLabel} (${shortcut("B")})`} onClick={toggleSidebar} />}
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail aria-hidden />
    </Sidebar>
  );
}

function FocusItem() {
  const timer = useTimer();
  const name = useFocusTarget(timer);
  const label = !timer ? "Focus" : `${timer.clock} ${timer.phase === "break" ? "break" : timer.running ? name ?? "left" : "paused"}`;
  return <Item icon={Timer} label={label} onClick={() => openDialog({ type: "focus" })} className={cn("[&>span]:truncate", timer && "text-brand tabular-nums hover:text-brand")} />;
}

const TABS = PAGES.filter((p) => ["Dashboard", "Tasks", "Habits", "Notes"].includes(p.label));
const TAB = "relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors";

function TabBar() {
  const path = usePathname();
  const { setOpenMobile } = useSidebar();
  const waiting = waitingReminders(useAppState()).length;
  const elsewhere = !TABS.some((t) => t.href === path);
  return (
    <nav aria-label="Main" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 flex rounded-2xl border border-border bg-card/85 p-1 shadow-float backdrop-blur-xl md:hidden">
      {TABS.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cn(TAB, path === href ? "text-foreground" : "text-muted-foreground")}>
          {path === href && <motion.span layoutId="tab" transition={{ type: "spring", bounce: 0.12, duration: 0.45 }} className="absolute inset-0 rounded-xl bg-accent" />}
          <Icon className="relative size-5" strokeWidth={1.7} />
          <span className="relative">{label}</span>
        </Link>
      ))}
      <Button type="button" variant="ghost" data-tour="more" onClick={() => setOpenMobile(true)} className={cn(TAB, "h-auto px-0 has-[>svg]:px-0", elsewhere ? "text-foreground" : "text-muted-foreground")}>
        {elsewhere && <motion.span layoutId="tab" transition={{ type: "spring", bounce: 0.12, duration: 0.45 }} className="absolute inset-0 rounded-xl bg-accent" />}
        <Menu className="relative size-5" strokeWidth={1.7} />
        <span className="relative">More</span>
        {waiting > 0 && <span className="absolute top-1.5 left-1/2 ml-2.5 size-1.5 rounded-full bg-brand"><span className="sr-only">{waiting} reminders waiting</span></span>}
      </Button>
    </nav>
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
  const { setOpenMobile } = useSidebar();
  const p = progression(useAppState());
  const n = (x: number) => x.toLocaleString("en-US");
  return (
    <SidebarMenuButton asChild tooltip={`Level ${p.level}, ${n(p.coins)} coins`} className="relative block h-auto rounded-lg p-2.5 group-data-[collapsible=icon]:size-auto! group-data-[collapsible=icon]:p-2.5!">
      <Link href="/dashboard/rewards" onClick={() => setOpenMobile(false)}>
        {/* The full and short versions cross-fade in place, so nothing jumps. */}
        <span className={cn(LABEL, "flex items-baseline justify-between font-medium")}>Level {p.level}<span className="text-[13px]"><Coins value={p.coins} /></span></span>
        <span aria-hidden className="absolute inset-x-0 top-2.5 text-center font-medium opacity-0 transition-opacity duration-200 group-data-[collapsible=icon]:opacity-100">{p.level}</span>
        <Bar value={p.fraction} label="Progress to next level" className="mt-2.5" />
        <span className={cn(LABEL, "mt-2 block text-xs text-muted-foreground tabular-nums")}>{n(p.xp)} of {n(p.next)} XP</span>
      </Link>
    </SidebarMenuButton>
  );
}

function TopBar() {
  const state = useAppState();
  const p = progression(state);
  const timer = useTimer();
  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-background/85 pr-2 pl-4 backdrop-blur-xl md:hidden">
      <Link href="/dashboard" className="rounded-lg"><Logo /></Link>
      <div className="flex items-center gap-1.5 text-[13px] font-medium">
        <Link href="/dashboard/rewards" className="flex h-10 items-center gap-3"><span>Level {p.level}</span><Coins value={p.coins} /></Link>
        {timer && <Button type="button" variant="ghost" size="sm" aria-label={`Focus timer, ${timer.clock} left`} onClick={() => openDialog({ type: "focus" })} className="px-2 text-brand tabular-nums"><Timer />{timer.clock}</Button>}
        <IconButton label="Search or add" data-tour="search" size="icon" onClick={() => palette.set(true)} className="text-soft"><Search className="size-[18px]" /></IconButton>
      </div>
    </header>
  );
}

export function ThemeButton() {
  const light = useIsLight();
  const next = light ? "dark" : "light";
  return (
    <IconButton label={`Switch to ${next} mode`} onClick={() => dispatch({ type: "settings/set", settings: { theme: next } })}>
      {light ? <Moon /> : <Sun />}
    </IconButton>
  );
}

export function SoundButton() {
  const { on } = sound.use();
  return (
    <IconButton label={on ? "Mute sounds" : "Turn sounds on"} onClick={() => setSound({ on: !on })}>
      {on ? <Volume2 /> : <VolumeX />}
    </IconButton>
  );
}

function Loading() {
  const status = sync.use();
  const stuck = connected && status !== "saved";
  return (
    <div role="status" aria-label="Loading" className="md:flex">
      <div className="fixed inset-x-0 top-0 flex h-14 items-center border-b px-4 md:hidden"><Logo /></div>
      <div className="hidden h-dvh w-[14.5rem] overflow-hidden border-r px-[19px] pt-5 md:block in-data-[nav=collapsed]:w-[3.75rem]"><Logo className="h-6" wordClassName="in-data-[nav=collapsed]:opacity-0" /></div>
      <div className="mx-auto w-full max-w-[1080px] flex-1 px-4 pt-20 sm:px-8 md:pt-10">
        {stuck && (
          <div role="alert" className="mb-8 rounded-xl border bg-card px-5 py-4 shadow-panel">
            <p className="font-medium">{status === "offline" ? "Your account can't be reached" : "Your data couldn't be loaded"}</p>
            <p className="mt-1 text-[13px] text-soft">Nothing is lost. Trying again every few seconds.</p>
          </div>
        )}
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-9 h-56 rounded-xl" />
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_1fr]"><Skeleton className="h-72 rounded-xl" /><Skeleton className="h-72 rounded-xl" /></div>
      </div>
    </div>
  );
}

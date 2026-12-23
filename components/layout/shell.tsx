"use client";

import { motion, MotionConfig } from "motion/react";
import { CalendarCheck2, Gift, History, ListTodo, Moon, PanelLeftClose, PanelLeftOpen, Settings, Sun, SunMedium } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { DialogHost } from "@/components/dialogs/host";
import { Logo } from "@/components/logo";
import { AnimatedNumber, Bar, IconButton, Tip } from "@/components/shared";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, useSidebar,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { progression } from "@/lib/engine";
import { dispatch, init, useAppState, useLoaded, useToday } from "@/lib/store";
import { applyTheme, useIsLight } from "@/lib/theme";
import { cn } from "@/lib/utils";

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

/** Text beside a sidebar icon. It fades but stays in the page, so screen readers always have it. */
const LABEL = "relative whitespace-nowrap transition-opacity duration-200 group-data-[collapsible=icon]:opacity-0";
// Same padding open and closed, so icons never move.
const ITEM = "h-9 gap-3 rounded-lg px-[9.5px] font-medium text-soft group-data-[collapsible=icon]:size-9! group-data-[collapsible=icon]:px-[9.5px]! [&>svg]:size-[17px]";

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

function AppSidebar() {
  const path = usePathname();
  const { open, toggleSidebar } = useSidebar();
  const toggleLabel = open ? "Collapse sidebar" : "Expand sidebar";
  const shortcut = /Mac|iP/.test(navigator.platform) ? "⌘B" : "Ctrl+B";
  const Toggle = open ? PanelLeftClose : PanelLeftOpen;
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="overflow-hidden px-3 pt-5 pb-5">
        <Tip label="LifeOS home" side="right" hidden={open}>
          <Link href="/dashboard" aria-label="LifeOS home" className="flex h-6 items-center rounded-lg px-[7px]"><Logo wordClassName={LABEL} /></Link>
        </Tip>
      </SidebarHeader>
      <SidebarContent className="px-3 group-data-[collapsible=icon]:overflow-x-hidden group-data-[collapsible=icon]:overflow-y-auto">
        <nav aria-label="Main">
          <SidebarMenu className="gap-0.5">
            {NAV.map(({ href, label, icon: Icon }) => (
              <SidebarMenuItem key={href}>
                <SidebarMenuButton asChild tooltip={label} isActive={path === href} className={cn(ITEM, "relative data-[active=true]:bg-transparent")}>
                  <Link href={href} aria-current={path === href ? "page" : undefined}>
                    {path === href && <motion.span layoutId="nav" layoutDependency={path} transition={{ type: "spring", bounce: 0.12, duration: 0.45 }} className="absolute inset-0 rounded-lg bg-muted" />}
                    <Icon className="relative" strokeWidth={1.8} />
                    <span className={LABEL}>{label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </nav>
      </SidebarContent>
      <SidebarFooter className="px-3 pb-4">
        <SidebarMenu className="gap-1">
          <SidebarMenuItem><Level /></SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton type="button" tooltip={`${toggleLabel} (${shortcut})`} aria-keyshortcuts="Control+B Meta+B" onClick={toggleSidebar} className={ITEM}>
              <Toggle strokeWidth={1.8} />
              <span className={LABEL}>{toggleLabel}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail aria-hidden />
    </Sidebar>
  );
}

function TabBar() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 flex rounded-2xl border border-border bg-card/85 p-1 shadow-float backdrop-blur-xl md:hidden">
      {NAV.slice(0, 5).map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? "page" : undefined}
          className={cn("relative flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors", path === href ? "text-foreground" : "text-muted-foreground")}
        >
          {path === href && <motion.span layoutId="tab" transition={{ type: "spring", bounce: 0.12, duration: 0.45 }} className="absolute inset-0 rounded-xl bg-accent" />}
          <Icon className="relative size-5" strokeWidth={1.7} />
          <span className="relative">{label}</span>
        </Link>
      ))}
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
  const p = progression(useAppState());
  const n = (x: number) => x.toLocaleString("en-US");
  return (
    <SidebarMenuButton asChild tooltip={`Level ${p.level}, ${n(p.coins)} coins`} className="relative block h-auto rounded-lg p-2.5 group-data-[collapsible=icon]:size-auto! group-data-[collapsible=icon]:p-2.5!">
      <Link href="/dashboard/rewards" aria-label={`Level ${p.level}, ${p.xp} of ${p.next} XP, ${p.coins} coins`}>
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
  return (
    <div className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-border bg-background/85 pr-2 pl-4 backdrop-blur-xl md:hidden">
      <Link href="/dashboard" className="rounded-lg"><Logo /></Link>
      <div className="flex items-center gap-3 text-[13px] font-medium">
        <Link href="/dashboard/rewards" className="flex h-10 items-center gap-3"><span>Level {p.level}</span><Coins value={p.coins} /></Link>
        <Tip label="Settings">
          <Link href="/dashboard/settings" aria-label="Settings" className="grid size-10 place-items-center rounded-lg text-soft"><Settings className="size-[18px]" /></Link>
        </Tip>
      </div>
    </div>
  );
}

export function ThemeButton() {
  const light = useIsLight(useAppState().settings.theme);
  const next = light ? "dark" : "light";
  return (
    <IconButton label={`Switch to ${next} mode`} onClick={() => dispatch({ type: "settings/set", settings: { theme: next } })}>
      {light ? <Moon /> : <Sun />}
    </IconButton>
  );
}

function Loading() {
  return (
    <div role="status" aria-label="Loading" className="md:flex">
      <div className="fixed inset-x-0 top-0 flex h-14 items-center border-b px-4 md:hidden"><Logo /></div>
      <div className="hidden h-dvh w-[14.5rem] overflow-hidden border-r px-[19px] pt-5 md:block in-data-[nav=collapsed]:w-[3.75rem]"><Logo className="h-6" wordClassName="in-data-[nav=collapsed]:opacity-0" /></div>
      <div className="mx-auto w-full max-w-[1080px] flex-1 px-4 pt-20 sm:px-8 md:pt-10">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-9 h-56 rounded-xl" />
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_1fr]"><Skeleton className="h-72 rounded-xl" /><Skeleton className="h-72 rounded-xl" /></div>
      </div>
    </div>
  );
}

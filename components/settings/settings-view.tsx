"use client";

import { Download, Plus, Upload, X } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useRef } from "react";
import { MinimumEditor } from "@/components/dashboard/minimum";
import { Button, CATEGORY_COLORS, Dot, Field, IconButton, Input, NumberInput, PageHeader, Panel, plural, Segmented, Select, Switch } from "@/components/ui";
import { newId } from "@/lib/defaults";
import { MAX_POINTS } from "@/lib/engine";
import { INTEGRATIONS } from "@/lib/integrations";
import { sampleState } from "@/lib/sample";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Points, Settings, State } from "@/lib/types";
import { openDialog, toast } from "@/lib/ui";
import { parseState } from "@/lib/validate";

const THEMES = [{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }, { value: "system", label: "System" }] as const;
const set = (settings: Partial<Settings>) => dispatch({ type: "settings/set", settings });

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-line py-8 first-of-type:border-0 first-of-type:pt-0 lg:grid-cols-[240px_1fr]">
      <div><h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>{note && <p className="mt-1 text-[13px] text-ink-3">{note}</p>}</div>
      <Panel className="min-w-0 p-5">{children}</Panel>
    </section>
  );
}

export function SettingsView() {
  const state = useAppState();
  const { settings } = state;
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return (
    <>
      <PageHeader title="Settings" note="Changes save as you make them." />
      <Section title="You">
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Display name">{(p) => <Input {...p} maxLength={60} value={settings.name} onChange={(e) => set({ name: e.target.value })} />}</Field>
            <Field label="Time zone">
              {(p) => (
                <Select {...p} value={settings.timeZone ?? ""} onChange={(e) => set({ timeZone: e.target.value || null })}>
                  <option value="">Automatic ({local.replaceAll("_", " ")})</option>
                  {Intl.supportedValuesOf("timeZone").map((z) => <option key={z} value={z}>{z.replaceAll("_", " ")}</option>)}
                </Select>
              )}
            </Field>
          </div>
          <div><p className="mb-1.5 text-[13px] font-medium text-ink-2">Appearance</p><Segmented label="Appearance" options={THEMES} value={settings.theme} onChange={(theme) => set({ theme })} className="sm:w-80" /></div>
          <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
            <div><p className="font-medium">Show streaks</p><p className="text-[13px] text-ink-3">A quiet count beside habits. Missing a day never costs points.</p></div>
            <Switch label="Show streaks" checked={settings.showStreaks} onChange={(showStreaks) => set({ showStreaks })} />
          </div>
        </div>
      </Section>

      <Section title="Daily targets" note="Aim for something you'd manage on an average day.">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <Field label="Tasks">{(p) => <NumberInput {...p} max={50} value={settings.taskTarget} onChange={(taskTarget) => set({ taskTarget })} />}</Field>
          <Field label="Habits">{(p) => <NumberInput {...p} max={50} value={settings.habitTarget} onChange={(habitTarget) => set({ habitTarget })} />}</Field>
          <Field label="Most coins in a day" hint="XP has no limit.">{(p) => <NumberInput {...p} max={10_000} value={settings.coinCap} onChange={(coinCap) => set({ coinCap })} />}</Field>
        </div>
      </Section>

      <Section title="Daily minimum" note="What you see when you choose “Just the minimum”."><MinimumEditor /></Section>
      <Section title="Default points" note="Used for new tasks and habits. Existing ones keep theirs."><PointsTable settings={settings} /></Section>
      <Section title="Categories" note="Removing one leaves its tasks and habits uncategorised."><Categories /></Section>

      <Section title="Habits and rewards">
        <div className="-my-2 divide-y divide-line">
          {[
            { href: "/dashboard/habits", label: "Manage habits", detail: `${state.habits.filter((h) => h.active).length} active, ${state.habits.filter((h) => !h.active).length} paused` },
            { href: "/dashboard/rewards", label: "Manage rewards", detail: `${plural(state.rewards.filter((r) => r.active).length, "reward")} in the store` },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="group flex items-center justify-between gap-4 rounded py-3"><span className="font-medium group-hover:underline">{l.label}</span><span className="text-[13px] text-ink-3">{l.detail}</span></Link>
          ))}
        </div>
      </Section>

      <Section title="Your data" note="Everything is stored in this browser and nowhere else."><Data state={state} /></Section>

      <Section title="Connections" note="LifeOS works fully without these. Each has a marked place in the code for connecting it later.">
        <ul className="-my-2 divide-y divide-line">
          {INTEGRATIONS.map((i) => (
            <li key={i.name} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
              <div><p className="font-medium">{i.name}</p><p className="text-[13px] text-ink-3">{i.detail}. See {i.where}.</p></div>
              <span className="text-[13px] text-ink-3">Not connected</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

function PointsTable({ settings }: { settings: Settings }) {
  const { task, habit, milestone } = settings.points;
  const save = (points: Partial<Settings["points"]>) => set({ points: { ...settings.points, ...points } });
  const rows: [string, Points, (p: Points) => void][] = [
    ["Easy task", task.easy, (easy) => save({ task: { ...task, easy } })],
    ["Moderate task", task.moderate, (moderate) => save({ task: { ...task, moderate } })],
    ["Difficult task", task.difficult, (difficult) => save({ task: { ...task, difficult } })],
    ["Small habit", habit.small, (small) => save({ habit: { ...habit, small } })],
    ["Moderate habit", habit.moderate, (moderate) => save({ habit: { ...habit, moderate } })],
    ["Milestone", milestone, (m) => save({ milestone: m })],
  ];
  return (
    <table className="w-full">
      <thead><tr className="text-left text-[13px] text-ink-3"><th className="font-normal"><span className="sr-only">Activity</span></th><th className="w-24 pb-1.5 font-normal">XP</th><th className="w-24 pb-1.5 font-normal">Coins</th></tr></thead>
      <tbody>
        {rows.map(([label, p, onChange]) => (
          <tr key={label}>
            <th scope="row" className="py-1 text-left font-medium">{label}</th>
            <td className="py-1 pr-2"><NumberInput aria-label={`${label} XP`} max={MAX_POINTS} value={p.xp} onChange={(xp) => onChange({ ...p, xp })} /></td>
            <td className="py-1"><NumberInput aria-label={`${label} coins`} max={MAX_POINTS} value={p.coins} onChange={(coins) => onChange({ ...p, coins })} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Categories() {
  const { categories, tasks, habits } = useAppState();
  const save = (next: typeof categories) => dispatch({ type: "category/set", categories: next });
  const remove = (id: string, name: string) => {
    const used = [...tasks, ...habits].filter((x) => x.category === id).length;
    const run = () => save(categories.filter((c) => c.id !== id));
    if (!used) return run();
    openDialog({ type: "confirm", title: `Remove “${name}”?`, label: "Remove", body: `${plural(used, "item")} will be left without a category.`, run });
  };
  return (
    <div className="space-y-2">
      {categories.map((c) => (
        <div key={c.id} className="flex items-center gap-2">
          <button type="button" aria-label={`Change colour of ${c.name}`} title="Change colour" onClick={() => save(categories.map((x) => (x.id === c.id ? { ...x, color: (x.color + 1) % CATEGORY_COLORS } : x)))} className="grid size-9 shrink-0 scale-100 place-items-center rounded-lg transition hover:bg-hover active:scale-90 [&_span]:size-2.5"><Dot color={c.color} /></button>
          <Input aria-label="Category name" maxLength={40} value={c.name} onChange={(e) => save(categories.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)))} />
          <IconButton label={`Remove ${c.name}`} onClick={() => remove(c.id, c.name)}><X /></IconButton>
        </div>
      ))}
      <Button onClick={() => save([...categories, { id: newId(), name: "New category", color: categories.length % CATEGORY_COLORS }])}><Plus />Add category</Button>
    </div>
  );
}

function Data({ state }: { state: State }) {
  const file = useRef<HTMLInputElement>(null);
  const today = useToday();

  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `lifeos-${today}.json` });
    a.click();
    URL.revokeObjectURL(url);
  };
  const open = async (f: File) => {
    let next: State | null = null;
    try {
      next = parseState(JSON.parse(await f.text()));
    } catch {}
    if (!next) return toast({ tone: "error", title: "That file can't be imported", detail: "It isn't a complete LifeOS backup. Nothing was changed." });
    const replacement = next;
    openDialog({
      type: "confirm", title: "Replace everything with this backup?", label: "Replace",
      body: `It has ${plural(next.tasks.length, "task")} and ${plural(next.habits.length, "habit")}. What's in this browser now will be overwritten.`,
      run: () => { dispatch({ type: "replace", state: replacement }); toast({ tone: "done", title: "Backup restored" }); },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button onClick={save}><Download />Export backup</Button>
        <Button onClick={() => file.current?.click()}><Upload />Import backup</Button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) open(f); }} />
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
        <Button onClick={() => openDialog({
          type: "confirm", title: "Load sample data?", label: "Load sample data",
          body: "This replaces what's in this browser now. Export a backup first if you want to keep it.",
          run: () => dispatch({ type: "replace", state: sampleState(new Date(), { timeZone: state.settings.timeZone, theme: state.settings.theme }) }),
        })}>Load sample data</Button>
        <Button variant="danger" onClick={() => openDialog({ type: "fresh" })}>Start fresh</Button>
      </div>
    </div>
  );
}

"use client";

import { Download, Plus, Upload, X } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useRef } from "react";
import { toast } from "sonner";
import { ColorPicker } from "@/components/color-picker";
import { MinimumEditor } from "@/components/dashboard/minimum";
import { CATEGORY_COLORS, Choice, FormField, IconButton, NumberInput, OptionSelect, PageHeader, Panel, plural } from "@/components/shared";
import { NotificationNote } from "@/components/planner/reminder-form";
import { Button } from "@/components/ui/button";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AREA_IDS, AREAS } from "@/lib/areas";
import { newId } from "@/lib/defaults";
import { MAX_POINTS } from "@/lib/engine";
import { connected, PLACE } from "@/lib/config";
import { INTEGRATIONS } from "@/lib/integrations";
import { notify, permission } from "@/lib/notify";
import { play, setSound, sound, VOLUMES } from "@/lib/sound";
import { dispatch, useAppState, useToday } from "@/lib/store";
import type { Category, Points, Settings, State } from "@/lib/types";
import { confirm, openDialog } from "@/lib/ui";
import { parseState } from "@/lib/validate";
import { Account } from "./account";
import { TimeZonePicker } from "./time-zone-picker";

const WEIGHTS = [{ value: "kg", label: "Kilograms" }, { value: "lb", label: "Pounds" }] as const;
const THEMES = [{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }, { value: "system", label: "System" }] as const;
const set = (settings: Partial<Settings>) => dispatch({ type: "settings/set", settings });

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-border py-8 first-of-type:border-0 first-of-type:pt-0 lg:grid-cols-[240px_1fr]">
      <div><h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>{note && <p className="mt-1 text-[13px] text-muted-foreground">{note}</p>}</div>
      <Panel className="min-w-0 p-5">{children}</Panel>
    </section>
  );
}

export function SettingsView() {
  const state = useAppState();
  const { settings } = state;

  return (
    <>
      <PageHeader title="Settings" note="Changes save as you make them." />
      {connected && <Section title="Account" note="Log in anywhere to see the same things."><Account /></Section>}
      <Section title="You">
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Display name">{(p) => <Input {...p} maxLength={60} value={settings.name} onChange={(e) => set({ name: e.target.value })} />}</FormField>
            <FormField label="Time zone">{(p) => <TimeZonePicker {...p} value={settings.timeZone} onChange={(timeZone) => set({ timeZone })} />}</FormField>
          </div>
          <Choice label="Appearance" options={THEMES} value={settings.theme} onChange={(theme) => set({ theme })} />
          <Field orientation="horizontal" className="border-t pt-4">
            <FieldContent>
              <FieldLabel htmlFor="streaks">Show streaks</FieldLabel>
              <FieldDescription>A quiet count beside habits. Missing a day never costs points.</FieldDescription>
            </FieldContent>
            <Switch id="streaks" checked={settings.showStreaks} onCheckedChange={(showStreaks) => set({ showStreaks })} />
          </Field>
          <Field orientation="horizontal" className="border-t pt-4">
            <FieldContent>
              <FieldLabel htmlFor="thought">Show a daily thought</FieldLabel>
              <FieldDescription>One line under the date on your dashboard. A new one each day.</FieldDescription>
            </FieldContent>
            <Switch id="thought" checked={settings.showThought} onCheckedChange={(showThought) => set({ showThought })} />
          </Field>
        </div>
      </Section>

      <Section title="Notifications" note="For reminders and the focus timer."><Notifications /></Section>
      <Section title="Sounds" note="Kept for this device only."><Sounds /></Section>

      <Section title="Daily targets" note="Aim for something you'd manage on an average day.">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <FormField label="Tasks">{(p) => <NumberInput {...p} max={50} value={settings.taskTarget} onChange={(taskTarget) => set({ taskTarget })} />}</FormField>
          <FormField label="Habits">{(p) => <NumberInput {...p} max={50} value={settings.habitTarget} onChange={(habitTarget) => set({ habitTarget })} />}</FormField>
          <FormField label="Most coins in a day" hint="XP has no limit.">{(p) => <NumberInput {...p} max={10_000} value={settings.coinCap} onChange={(coinCap) => set({ coinCap })} />}</FormField>
        </div>
      </Section>

      <Section title="Daily minimum" note="What you see when you choose “Just the minimum”."><MinimumEditor /></Section>
      <Section title="Default points" note="Used for new tasks and habits. Existing ones keep theirs."><PointsTable settings={settings} /></Section>
      <Section title="Categories" note="The area decides where its tasks and habits count. Removing a category leaves them uncategorised."><Categories /></Section>

      <Section title="Areas of life" note="Switched off, an area is left alone: nothing there is suggested.">
        <div className="space-y-5">
          <div className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
            {AREA_IDS.map((id) => (
              <Field key={id} orientation="horizontal">
                <FieldLabel htmlFor={`area-${id}`}>{AREAS[id].title}</FieldLabel>
                <Switch id={`area-${id}`} className="ml-auto" checked={!settings.pausedAreas.includes(id)} onCheckedChange={(on) => set({ pausedAreas: on ? settings.pausedAreas.filter((a) => a !== id) : [...settings.pausedAreas, id] })} />
              </Field>
            ))}
          </div>
          <Choice label="Weight in" note="Earlier weights aren't converted" options={WEIGHTS} value={settings.weightUnit} onChange={(weightUnit) => set({ weightUnit })} />
        </div>
      </Section>

      <Section title="Habits and rewards">
        <div className="-my-2 divide-y divide-border">
          {[
            { href: "/dashboard/habits", label: "Manage habits", detail: `${state.habits.filter((h) => h.active).length} active, ${state.habits.filter((h) => !h.active).length} paused` },
            { href: "/dashboard/rewards", label: "Manage rewards", detail: `${plural(state.rewards.filter((r) => r.active).length, "reward")} in the store` },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="group flex items-center justify-between gap-4 rounded py-3"><span className="font-medium group-hover:underline">{l.label}</span><span className="text-[13px] text-muted-foreground">{l.detail}</span></Link>
          ))}
        </div>
      </Section>

      <Section title="Your data" note={connected ? "Kept in your account, where other people using LifeOS can't see it. A backup is a file you own." : "Everything is stored in this browser and nowhere else."}><Data state={state} /></Section>

      <Section title="Connections" note="LifeOS works fully without these. Each has a marked place in the code for connecting it later.">
        <ul className="-my-2 divide-y divide-border">
          {INTEGRATIONS.map((i) => (
            <li key={i.name} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
              <div><p className="font-medium">{i.name}</p><p className="text-[13px] text-muted-foreground">{i.detail}. See {i.where}.</p></div>
              <span className="text-[13px] text-muted-foreground">Not connected</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

function Notifications() {
  const state = permission.use();
  return (
    <div className="space-y-4">
      <NotificationNote />
      {state === "granted" && <Button type="button" variant="outline" onClick={() => notify("Notifications are on", "This is how a reminder will look.", "lifeos-test")}>Send a test</Button>}
    </div>
  );
}

function Sounds() {
  const { on, volume } = sound.use();
  return (
    <div className="space-y-5">
      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel htmlFor="sounds">Play sounds</FieldLabel>
          <FieldDescription>Soft cues when you finish something, a reminder is due, or something needs a second look. Off also silences LifeOS notifications.</FieldDescription>
        </FieldContent>
        <Switch id="sounds" checked={on} onCheckedChange={(on) => { setSound({ on }); play("add"); }} />
      </Field>
      {on && <Choice label="Volume" options={VOLUMES} value={volume} onChange={(volume) => { setSound({ volume }); play("done"); }} />}
    </div>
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
    <Table>
      <TableHeader><TableRow className="hover:bg-transparent"><TableHead className="pl-0">Activity</TableHead><TableHead className="w-28">XP</TableHead><TableHead className="w-28 pr-0">Coins</TableHead></TableRow></TableHeader>
      <TableBody>
        {rows.map(([label, p, onChange]) => (
          <TableRow key={label} className="hover:bg-transparent">
            <TableCell className="pl-0 font-medium">{label}</TableCell>
            <TableCell><NumberInput aria-label={`${label} XP`} max={MAX_POINTS} value={p.xp} onChange={(xp) => onChange({ ...p, xp })} /></TableCell>
            <TableCell className="pr-0"><NumberInput aria-label={`${label} coins`} max={MAX_POINTS} value={p.coins} onChange={(coins) => onChange({ ...p, coins })} /></TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Categories() {
  const { categories, tasks, habits } = useAppState();
  const save = (next: Category[]) => dispatch({ type: "category/set", categories: next });
  const remove = (id: string, name: string) => {
    const used = [...tasks, ...habits].filter((x) => x.category === id).length;
    const run = () => save(categories.filter((c) => c.id !== id));
    if (!used) return run();
    confirm({ title: `Remove “${name}”?`, label: "Remove", body: `${plural(used, "item")} will be left without a category.`, run });
  };
  return (
    <div className="space-y-2">
      {categories.map((c) => (
        <div key={c.id} className="flex items-center gap-2">
          <ColorPicker of={c.name} value={c.color} onChange={(color) => save(categories.map((x) => (x.id === c.id ? { ...x, color: color ?? 0 } : x)))} />
          <Input aria-label="Category name" maxLength={40} value={c.name} onBlur={() => { if (!c.name.trim()) save(categories.map((x) => (x.id === c.id ? { ...x, name: "Untitled" } : x))); }} onChange={(e) => save(categories.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)))} />
          <OptionSelect aria-label={`Area of ${c.name}`} value={c.area} onChange={(area) => save(categories.map((x) => (x.id === c.id ? { ...x, area: area as Category["area"] } : x)))} options={[{ value: "", label: "No area" }, ...AREA_IDS.filter((id) => id !== "goals").map((id) => ({ value: id, label: AREAS[id].label }))]} className="w-36 shrink-0 max-sm:w-28" />
          <IconButton label={`Remove ${c.name}`} tip="Remove category" onClick={() => remove(c.id, c.name)}><X /></IconButton>
        </div>
      ))}
      <Button type="button" variant="outline" onClick={() => save([...categories, { id: newId(), name: "New category", color: categories.length % CATEGORY_COLORS.length, area: "" }])}><Plus />Add category</Button>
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
    play("done");
    URL.revokeObjectURL(url);
  };
  const open = async (f: File) => {
    let next: State | null = null;
    try {
      next = parseState(JSON.parse(await f.text()));
    } catch {}
    if (!next) return play("error"), toast.error("That file can't be imported", { description: "It isn't a complete LifeOS backup. Nothing was changed." });
    const replacement = next;
    confirm({
      title: "Replace everything with this backup?", label: "Replace",
      body: `It has ${plural(next.tasks.length, "task")} and ${plural(next.habits.length, "habit")}. What's in ${PLACE} now will be overwritten.`,
      run: () => { dispatch({ type: "replace", state: replacement }); toast.success("Backup restored"); },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={save}><Download />Export backup</Button>
        <Button type="button" variant="outline" onClick={() => file.current?.click()}><Upload />Import backup</Button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) open(f); }} />
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
        <Button type="button" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => openDialog({ type: "fresh" })}>Start fresh</Button>
      </div>
    </div>
  );
}

import { progression } from "./engine.ts";
import type { Action } from "./engine.ts";
import { external } from "./external.ts";
import type { State } from "./types.ts";

/**
 * Every sound in LifeOS. They are played from the notes below, so there are no audio files, and all share one
 * soft voice in A major so they sound related. Quietest and least important first: a sound can cut off an
 * earlier one in this list, never a later one.
 */
type Note = { hz: number; at: number; length: number; gain: number };
const note = (hz: number, at: number, length: number, gain: number): Note => ({ hz, at, length, gain });
const [Fs4, A4, Cs5, E5, A5, Cs6] = [370, 440, 554.4, 659.3, 880, 1108.7];

export const SOUNDS = {
  /** A press. */
  tap: [note(A5, 0, 0.05, 0.05)],
  /** Something undone or removed. */
  undo: [note(E5, 0, 0.14, 0.07), note(A4, 0.07, 0.24, 0.07)],
  /** Something added, or a small step finished. */
  add: [note(Cs5, 0, 0.12, 0.08), note(E5, 0.06, 0.24, 0.09)],
  /** A task, habit or operation completed. */
  done: [note(A4, 0, 0.18, 0.1), note(E5, 0.08, 0.2, 0.11), note(A5, 0.16, 0.5, 0.12)],
  /** The big ones: a level, a milestone, a focus session. */
  finish: [note(A4, 0, 0.3, 0.1), note(Cs5, 0.1, 0.3, 0.1), note(E5, 0.2, 0.4, 0.11), note(A5, 0.3, 0.6, 0.11), note(Cs6, 0.42, 1, 0.09)],
  /** Something needs attention: a reminder, or the end of a break. */
  notify: [note(E5, 0, 0.5, 0.15), note(A5, 0.16, 0.7, 0.15), note(E5, 0.6, 0.5, 0.11), note(A5, 0.76, 1, 0.11)],
  /** A pause before something that matters, or a form that isn't complete. */
  warn: [note(A4, 0, 0.16, 0.13), note(A4, 0.15, 0.3, 0.13)],
  /** Something failed. */
  error: [note(A4, 0, 0.2, 0.15), note(Fs4, 0.13, 0.42, 0.17)],
} satisfies Record<string, Note[]>;

export type Sound = keyof typeof SOUNDS;
const ORDER = Object.keys(SOUNDS) as Sound[];

/* ---------- Preferences ---------- */

export const VOLUMES = [{ value: "quiet", label: "Quiet" }, { value: "medium", label: "Medium" }, { value: "loud", label: "Loud" }] as const;
const GAIN = { quiet: 0.45, medium: 1, loud: 2 };
/** Belongs to this device, not to your data: a laptop in a library and a phone at home want different things. */
type Prefs = { on: boolean; volume: keyof typeof GAIN; taps: boolean };
const KEY = "lifeos:sound";
const DEFAULTS: Prefs = { on: true, volume: "medium", taps: true };
export const sound = external<Prefs>(DEFAULTS);

function parse(raw: string | null): Prefs {
  try {
    const p = { ...DEFAULTS, ...JSON.parse(raw ?? "null") };
    return { on: p.on !== false, volume: p.volume in GAIN ? p.volume : DEFAULTS.volume, taps: p.taps !== false };
  } catch {
    return DEFAULTS;
  }
}

export function setSound(change: Partial<Prefs>) {
  sound.set({ ...sound.get(), ...change });
  if (sound.get().on) unlock();
  else hush();
  try {
    localStorage.setItem(KEY, JSON.stringify(sound.get()));
  } catch {} // Without storage the choice lasts until the tab closes.
}

/* ---------- Playing ---------- */

const FADE = 0.025;
const IDLE = 10_000;

let context: AudioContext | undefined;
let pending: Sound | undefined;
let playing: { name: Sound; bus: GainNode; until: number } | undefined;
let idle: ReturnType<typeof setTimeout>;

/** Browsers only allow sound after the first press or key, so that's when the audio engine is made. */
function unlock() {
  if (context || !sound.get().on || typeof AudioContext === "undefined") return;
  context = new AudioContext({ latencyHint: "interactive" });
}

/** Lets the current sound fall away instead of clicking off. */
function hush() {
  if (!context || !playing) return;
  playing.bus.gain.setTargetAtTime(0, context.currentTime, FADE / 3);
  playing = undefined;
}

/** Asks for a sound. Requests made together, such as a press and what it causes, become the most important one. */
export function play(name: Sound) {
  if (pending) {
    if (ORDER.indexOf(name) > ORDER.indexOf(pending)) pending = name;
    return;
  }
  pending = name;
  setTimeout(start, 15);
}

async function start() {
  const name = pending!;
  pending = undefined;
  const { on, volume, taps } = sound.get();
  if (!context || !on || (name === "tap" && !taps)) return;
  const asked = performance.now();
  await context.resume().catch(() => {});
  // The browser can hold sound back for a while. Late feedback is worse than none.
  if (context.state !== "running" || performance.now() - asked > 400) return;

  const now = context.currentTime;
  if (playing && now < playing.until && ORDER.indexOf(name) < ORDER.indexOf(playing.name)) return;
  hush();
  const from = now + FADE;
  const notes = SOUNDS[name];
  const bus = new GainNode(context, { gain: GAIN[volume] });
  bus.connect(context.destination);
  for (const n of notes) {
    // A soft mallet: a plain tone, with a brief, faint overtone as it is struck.
    strike(context, bus, n.hz, from + n.at, n.length, n.gain);
    strike(context, bus, n.hz * 4, from + n.at, Math.min(0.06, n.length), n.gain * 0.12);
  }
  // Protected until its last note has been heard. After that a new sound may take over from the ringing.
  const mine = { name, bus, until: from + notes.at(-1)!.at + 0.12 };
  playing = mine;

  // An idle audio engine still costs battery.
  clearTimeout(idle);
  idle = setTimeout(() => context?.suspend(), IDLE);
}

function strike(ctx: AudioContext, out: AudioNode, hz: number, at: number, length: number, gain: number) {
  const level = new GainNode(ctx, { gain: 0 });
  level.gain.setValueAtTime(0, at);
  level.gain.linearRampToValueAtTime(gain, at + 0.006);
  level.gain.exponentialRampToValueAtTime(0.0001, at + length);
  const tone = new OscillatorNode(ctx, { frequency: hz });
  tone.connect(level).connect(out);
  tone.start(at);
  tone.stop(at + length);
}

/** False when LifeOS can't be heard yet but should be, so the device's own notification sound is still needed. */
export const handlesSound = () => !sound.get().on || !!context;

const PRESSABLE = "button, a[href], [role^=menuitem], [role=option]";
const OPENS_MENU = "[aria-haspopup=menu], [role=combobox]";

/** Reads the preferences and starts listening for presses. */
export function startSound() {
  try {
    sound.set(parse(localStorage.getItem(KEY)));
  } catch {}
  const onClick = (e: MouseEvent) => {
    unlock();
    if (e.target instanceof Element && e.target.closest(PRESSABLE)) play("tap");
  };
  // Menus open as the press starts and cover their own button, so it never gets a click. Go by the press instead.
  let menu = false;
  const onDown = (e: PointerEvent) => { menu = e.button === 0 && e.target instanceof Element && !!e.target.closest(OPENS_MENU); };
  const onUp = () => { if (menu) { unlock(); play("tap"); } };
  const follow = (e: StorageEvent) => { if (e.key === KEY) { sound.set(parse(e.newValue)); if (!sound.get().on) hush(); } };
  addEventListener("click", onClick, true);
  addEventListener("pointerdown", onDown, true);
  addEventListener("pointerup", onUp, true);
  addEventListener("keydown", unlock, true);
  addEventListener("storage", follow);
  return () => {
    removeEventListener("click", onClick, true);
    removeEventListener("pointerdown", onDown, true);
    removeEventListener("pointerup", onUp, true);
    removeEventListener("keydown", unlock, true);
    removeEventListener("storage", follow);
  };
}

/* ---------- Which change makes which sound ---------- */

const LISTS = ["tasks", "habits", "notes", "reminders", "rewards", "spaces"] as const;

/** Null for anything saved while typing or happening by itself. Those must stay silent. */
export function soundFor(prev: State, next: State, action: Action): Sound | null {
  if (action.type === "replace") return next.tasks === prev.tasks ? null : "done";
  const earned = next.ledger.slice(prev.ledger.length);
  if (earned.some((e) => e.type === "milestone") || progression(next).level > progression(prev).level) return "finish";
  switch (action.type) {
    case "task/status": {
      if (action.status === "done") return "done";
      return prev.tasks.some((t) => t.id === action.id && t.status === "done") ? "undo" : null;
    }
    case "habit/toggle": return next.habitLogs.length > prev.habitLogs.length ? "done" : "undo";
    case "reward/redeem": return "done";
    case "task/subtask": {
      const finished = (s: State) => s.tasks.find((t) => t.id === action.id)!.subtasks.filter((x) => x.done).length;
      return finished(next) > finished(prev) ? "add" : "undo";
    }
    case "minimum/toggle": {
      const checked = (s: State) => s.habitLogs.length + Object.values(s.minimumLogs).flat().length;
      return checked(next) > checked(prev) ? "add" : "undo";
    }
    case "note/save": return null; // The editor saves from the first letter. Whoever adds a finished note plays the sound.
    case "tasks/schedule": return "tap";
  }
  if (LISTS.some((l) => next[l].length < prev[l].length)) return "undo";
  return LISTS.some((l) => next[l].length > prev[l].length) ? "add" : null;
}

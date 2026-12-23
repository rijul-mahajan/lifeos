import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { toast } from "sonner";
import { supabase } from "./auth";
import { external } from "./external";
import { changes, fromServer, merge, noRows, type Row, toRows, toState } from "./rows";
import { browserStore, type DataStore, KEY } from "./storage";
import type { State } from "./types";
import { parseState } from "./validate";

/**
 * Keeps the state in the person's account. Changes show at once, are kept in this browser, and are sent within a
 * second. If sending fails they wait here and go later, even after a reload. When another device has saved in the
 * meantime the database refuses, and the two sets of changes are merged (lib/rows.ts).
 */

/** `base` is what the account held at `revision`. While it isn't `state`, something still has to be sent. */
type Copy = { revision: number; base: State | null; state: State };

/** "offline" retries by itself. "refused" means the database won't take the change. */
export const sync = external<"saved" | "saving" | "offline" | "refused">("saved");

const SEND_AFTER = 1000;
const LOOK_EVERY = 30_000;

let user = "";
let copy: Copy | null = null;
let notify: (state: State) => void = () => {};
let leaving = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | null = null;

const key = () => `lifeos:cloud:${user}`; // One per person, so nobody is shown someone else's.
const unsent = () => !!copy && copy.base !== copy.state;

function keep() {
  if (leaving || !copy) return false;
  try {
    localStorage.setItem(key(), JSON.stringify(unsent() ? copy : { revision: copy.revision, state: copy.state }));
    return true;
  } catch {
    return false; // Full or blocked. The account still gets it.
  }
}

function read(): Copy | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key()) ?? "null");
    const state = parseState(saved?.state);
    if (!state || !Number.isInteger(saved.revision)) return null;
    return { revision: saved.revision, state, base: "base" in saved ? parseState(saved.base) : state };
  } catch {
    return null;
  }
}

class Failure extends Error {
  waiting: boolean;
  constructor(message: string, status: number) {
    super(message);
    this.waiting = !status || status === 401 || status === 429 || status >= 500;
  }
}

/** What the account holds now. `state` is null for a new account. */
async function fetchAccount(): Promise<{ revision: number; state: State | null }> {
  const { data, error, status } = await supabase().rpc("load_state");
  if (error) throw new Failure(error.message, status);
  if (!data) return { revision: 0, state: null };
  const state = parseState(toState(fromServer(data as Record<string, Row[]>)));
  if (!state) throw new Failure("The account's data couldn't be read", 422);
  return { revision: data.revision, state };
}

/** Brings in what another device saved, underneath anything not sent from here yet. */
async function pull() {
  const account = await fetchAccount();
  const { base, state } = copy!; // Read after waiting, so nothing typed meanwhile is lost.
  const next = !account.state ? state
    : base === state ? account.state
    : parseState(toState(merge(base ? toRows(base) : noRows(), toRows(account.state), toRows(state))));
  if (!next) throw new Failure("The merged data couldn't be read", 422);
  copy = { revision: account.revision, base: account.state, state: next };
  keep();
  notify(next);
}

async function send() {
  while (unsent()) {
    const { base, state, revision } = copy!;
    const diff = changes(base ? toRows(base) : noRows(), toRows(state));
    let saved = revision;
    if (diff) {
      const { data, error, status } = await supabase().rpc("save_changes", { p_user: user, p_revision: revision, ...diff });
      if (error?.code === "PT409") { await pull(); continue; }
      if (error) throw new Failure(error.message, status);
      saved = data;
    }
    copy = { ...copy!, revision: saved, base: state };
    keep();
  }
}

/** Sends what's waiting. With `look`, first checks whether another device has saved. Only one runs at a time. */
const exchange = (look = false) => (running ??= (async () => {
  clearTimeout(timer);
  timer = undefined;
  let failed = false;
  try {
    // shortcut: other devices are noticed on focus and every half minute; use Supabase Realtime if that's too slow.
    if (look && !unsent()) {
      const { data, error, status } = await supabase().from("profiles").select("revision").maybeSingle();
      if (error) throw new Failure(error.message, status);
      if ((data?.revision ?? 0) !== copy!.revision) await pull();
    }
    await send();
    sync.set("saved");
    toast.dismiss("sync");
  } catch (e) {
    failed = true;
    report(e);
  } finally {
    running = null;
    if (unsent() && !failed) sendSoon(); // Changed while the last check was finishing.
  }
})());

function sendSoon() {
  timer ??= setTimeout(() => { timer = undefined; exchange(); }, SEND_AFTER);
}

function report(e: unknown) {
  const waiting = e instanceof Failure ? e.waiting : false;
  const before = sync.get();
  sync.set(waiting ? "offline" : "refused");
  if (!waiting) console.error(e);
  if (!unsent() || before === sync.get()) return;
  toast.error(waiting ? "Your account can't be reached" : "Changes aren't reaching your account", {
    id: "sync", duration: 12_000,
    description: waiting
      ? "Keep going. Changes are kept in this browser and sent when you're back online."
      : "They're kept in this browser for now. Export a backup from Settings to be safe.",
  });
}

const toLogIn = () => {
  leaving = true;
  location.replace(`/login?problem=expired&next=${encodeURIComponent(location.pathname + location.search)}`);
};

function watch() {
  supabase().auth.onAuthStateChange((event, session) => {
    if (leaving) return;
    if (event === "SIGNED_OUT") toLogIn();
    else if (session && session.user.id !== user) location.reload(); // Someone else signed in, in another tab.
  });
  addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); }); // Back button after logging out.
  addEventListener("storage", (e) => {
    if (e.key !== key() || !e.newValue) return;
    const other = read();
    if (other) { copy = other; notify(other.state); }
  });
  const look = () => { if (copy) exchange(true); };
  addEventListener("online", look);
  // Also when leaving, so the last second of changes goes out.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) look(); else if (unsent()) exchange(); });
  setInterval(() => { if (!document.hidden) look(); }, LOOK_EVERY);
}

const wait = (ms: number) => new Promise<void>((done) => { setTimeout(done, ms); });

/** Null when signed out. Being unable to reach Supabase isn't that, so it waits and says so on the loading screen. */
async function getSession() {
  const late = setTimeout(() => sync.set("offline"), 4000);
  for (;;) {
    const { data, error } = await supabase().auth.getSession();
    if (data.session || !isAuthRetryableFetchError(error)) {
      clearTimeout(late);
      sync.set("saved");
      return data.session;
    }
    await wait(1000);
  }
}

export const cloudStore: DataStore = {
  async load() {
    const session = await getSession();
    if (!session) { toLogIn(); return new Promise(() => {}); }
    user = session.user.id;
    watch();
    copy = read();
    if (copy) {
      // Usually up to date in a moment. On a bad connection, start with this browser's copy.
      await Promise.race([exchange(true), wait(2500)]);
      return copy.state;
    }
    for (;;) {
      try {
        const { revision, state } = await fetchAccount();
        sync.set("saved");
        if (state) {
          copy = { revision, base: state, state };
          keep();
          return state;
        }
        break;
      } catch (e) {
        // Never start with an empty app here: it would look like everything was gone.
        report(e);
        await wait(5000);
      }
    }
    // A new account takes over what this browser saved before there were accounts.
    const earlier = await browserStore.load().catch(() => null);
    if (!earlier) return null;
    copy = { revision: 0, base: null, state: earlier };
    if (keep()) localStorage.removeItem(KEY);
    sendSoon();
    toast.success("Welcome", { description: "What was saved in this browser is now in your account." });
    return earlier;
  },
  async save(state) {
    copy = { ...(copy ?? { revision: 0, base: null }), state };
    keep();
    if (sync.get() === "saved") sync.set("saving");
    sendSoon();
  },
  subscribe(onChange) {
    notify = onChange;
    return () => { notify = () => {}; };
  },
};

/** Logs out of this browser and removes what it kept. Says so instead when that would lose changes or didn't work. */
export async function logOut(evenIfUnsent = false): Promise<"unsent" | "failed" | void> {
  if (unsent()) { await running; await exchange(); }
  if (unsent() && !evenIfUnsent) return "unsent";
  leaving = true;
  const { error } = await supabase().auth.signOut({ scope: "local" });
  if (error) { leaving = false; return "failed"; }
  try {
    for (const k of [key(), "lifeos:focus", "lifeos:guide"]) localStorage.removeItem(k);
  } catch {} // Blocked storage has nothing in it.
  location.replace("/");
}

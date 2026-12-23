/** Both are public by design and end up in the browser. What protects the data is row-level security in the database. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

/** Without them there are no accounts, and LifeOS keeps everything in the browser. */
export const connected = !!SUPABASE_URL && !!SUPABASE_KEY;

/** Shown to everyone in the privacy policy and terms. */
export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";

/** Where someone's things are, for sentences that say so. */
export const PLACE = connected ? "your account" : "this browser";

/** Only ever send people to our own pages, whatever the address says. */
export const safeNext = (next: unknown) =>
  typeof next === "string" && /^\/(dashboard|reset)(?=[/?]|$)/.test(next) && !next.includes("\\") ? next : "/dashboard";

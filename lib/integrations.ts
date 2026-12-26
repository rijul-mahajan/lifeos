import { connected } from "./config";

/** Not connected. The Settings page lists them so it is clear what is and is not wired up. */
export const INTEGRATIONS = [
  ...(connected ? [] : [{ name: "Accounts and sync", detail: "Sign-in and the same data on every device, with Supabase", where: "docs/self-hosting.md" }]),
  { name: "Push notifications", detail: "Ring reminders while LifeOS is closed. Needs a server", where: "lib/notify.ts" },
  { name: "Calendar", detail: "Show appointments beside today's tasks", where: "lib/integrations.ts" },
];

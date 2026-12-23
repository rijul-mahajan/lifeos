/**
 * INTEGRATION POINTS that are deliberately not connected. Nothing here makes a network
 * request. The Settings page lists them so it is clear what is and is not wired up.
 */
export const INTEGRATIONS = [
  { name: "Cloud database", detail: "Sync between devices with Supabase", where: "lib/storage.ts" },
  { name: "Sign-in", detail: "Email and password with Supabase Auth", where: "app/dashboard/layout.tsx" },
  { name: "Push notifications", detail: "Ring reminders while LifeOS is closed. Needs a server", where: "lib/notify.ts" },
  { name: "Calendar", detail: "Show appointments beside today's tasks", where: "lib/integrations.ts" },
];

# LifeOS

A calm personal dashboard for tasks, habits, check-ins and rewards. Next.js, TypeScript, Tailwind CSS and shadcn/ui. No account, no server, no network requests: everything is stored in your browser.

Needs Node 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. It starts with sample data; press **Start fresh** when you want your own.

`npm test` checks the rules for points, habits, dates and backups. `npm run build` makes a production build.

## Where things are

| Path | What it holds |
|---|---|
| `lib/engine.ts` | Every rule: levels, coin cap, habit schedules, milestones. All changes go through `reduce` |
| `lib/store.ts` | Connects the rules to React and to storage |
| `lib/storage.ts` | Reads and writes browser storage |
| `lib/defaults.ts`, `lib/sample.ts` | Starter setup and sample data |
| `app/globals.css` | Colours, both themes, motion |
| `components/ui/` | shadcn/ui components, from the official source. `tooltip`, `sidebar`, `dialog` and `sonner` carry small LifeOS edits for tooltips, so check those before updating them |
| `components/logo.tsx`, `app/icon.svg` | The logo, and the same drawing as the browser tab icon |
| `components/shared.tsx` | LifeOS pieces built from them, such as the round "done" checkbox. Use `IconButton` or `Tip` for tooltips, never a `title` attribute |
| `components/` | Everything else, grouped by feature |

## Connecting services later

Search the code for `INTEGRATION POINT`.

- **Database:** run `supabase/schema.sql` in Supabase, then write a `DataStore` in `lib/storage.ts`. Its functions already stop double awards and overspending, and row-level security keeps each person's data separate. Milestone awards and ID conversion (starter items use short text IDs, the tables use UUIDs) still need writing.
- **Sign-in:** add the session check in `app/dashboard/layout.tsx`. Do this before putting real data online.
- **Calendar:** listed in `lib/integrations.ts`; nothing is built.

## Behaviour worth knowing

- Undoing a completion keeps its points, and redoing it pays nothing more.
- The daily coin cap covers tasks and habits. Milestones are one-off, so they sit outside it.
- A weekly habit stays open all week (Monday to Sunday) until it is done once.
- Clearing browser data erases LifeOS. Export a backup from Settings.

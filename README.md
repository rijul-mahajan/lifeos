# LifeOS

A calm personal hub: tasks, habits and rewards, a weekly planner with reminders, notes, a journal, and places for courses, applications and goals. Next.js, TypeScript, Tailwind CSS and shadcn/ui. No account, no server, no network requests: everything is stored in your browser.

Needs Node 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000 for the landing page, or http://localhost:3000/dashboard for the app. The app asks for your name and starts with a few basic habits and rewards. **Start fresh** in Settings erases everything and begins again.

`npm test` checks the rules for points, habits, dates, reminders, planning and backups. `npm run build` makes a production build.

## Where things are

| Path | What it holds |
|---|---|
| `lib/engine.ts` | Every rule: levels, coin cap, habit schedules, milestones. All changes go through `reduce` |
| `lib/reminders.ts`, `lib/agenda.ts` | When reminders ring; what shows on a day; deadlines and revision |
| `lib/focus.ts`, `lib/notify.ts`, `public/sw.js` | The focus timer and browser notifications |
| `lib/help.ts` | All teaching text: tour steps, page hints, guides, FAQs. Update it when a feature changes |
| `components/help/`, `lib/guide.ts` | Welcome, tour and Help page; what this browser has already seen (`lifeos:guide`) |
| `lib/sound.ts` | Every sound, the rules for which one plays, and the sound settings (`lifeos:sound`). Notes are generated, so there are no audio files |
| `lib/store.ts` | Connects the rules to React and to storage |
| `lib/storage.ts` | Reads and writes browser storage |
| `lib/defaults.ts` | Starter setup |
| `tests/sample.ts` | Five weeks of made-up use, for tests only |
| `app/globals.css` | Colours, both themes, motion |
| `lib/theme.ts` | Switching theme as one fade across the whole page |
| `app/error.tsx`, `app/not-found.tsx` | What shows when a page breaks or an address is wrong |
| `components/landing/` | The landing page at `/`. `landing.tsx` holds the sections and most of the words, `day.tsx` turns scrolling into a time of day, `sky.ts` draws the sky and its reflections, `pour.ts` draws the coins, `shots/` are pictures of the app with made-up data (retake them when the app's look changes) |
| `components/ui/` | shadcn/ui components, from the official source. `tooltip`, `sidebar`, `dialog` and `sonner` carry small LifeOS edits for tooltips and fonts, so check those before updating them |
| `components/layout/pages.ts` | The list of pages, used by the sidebar, the phone tabs and Ctrl+K |
| `components/logo.tsx`, `app/icon.svg` | The logo, and the same drawing as the browser tab icon |
| `components/shared.tsx` | LifeOS pieces built from them, such as the round "done" checkbox. Use `IconButton` or `Tip` for tooltips, never a `title` attribute |
| `components/` | Everything else, grouped by feature |

## Going live

**Hosting:** Vercel can deploy this as it is, with no settings or environment variables. Without a database, each visitor gets their own private copy in their own browser. `next.config.ts` sets the security headers.

## Connecting services later

Search the code for `INTEGRATION POINT`.

- **Sign-in buttons:** every Log in, Sign up and Get started link on the landing page opens the dashboard for now, and Continue with Google says it isn't connected. Change them in `components/landing/entry.tsx`.
- **Sign-in:** add the session check in `app/dashboard/layout.tsx`. Do this before putting real data online.
- **Database:** run `supabase/schema.sql` in Supabase, then write a `DataStore` in `lib/storage.ts`. The schema needs Postgres 15 or newer. Its functions already stop double awards and overspending, and row-level security keeps each person's data separate. Still to write:
  - Saving each action to its table, and converting IDs (starter items use short text IDs, the tables use UUIDs).
  - Milestone awards.
  - What happens when two devices change the same thing. Today the last save wins, which is fine for tabs in one browser.
  - Moving what someone already has in their browser into their account.
- **Keys:** the Supabase URL and publishable (anon) key go in `.env.local` and in Vercel's settings, as `NEXT_PUBLIC_…`. The secret (service role) key must never be `NEXT_PUBLIC_` or committed.
- **Network rule:** the app is only allowed to talk to itself. Add the Supabase address to `connect-src` in `next.config.ts`, or every request will be blocked.
- **Push notifications:** needed for reminders to ring while LifeOS is closed. See `lib/notify.ts`; it takes a server.
- **Calendar:** two-way sync is listed in `lib/integrations.ts`; nothing is built. Reminders can already be exported as an `.ics` file.

## Behaviour worth knowing

- Undoing a completion keeps its points, and redoing it pays nothing more.
- The daily coin cap covers tasks and habits. Milestones are one-off, so they sit outside it.
- A weekly habit stays open all week (Monday to Sunday) until it is done once.
- Courses, applications and goals are one type, `Space`. Assignments and exams are tasks with a `kind`, so they appear wherever tasks do.
- The journal is the notes field of that day's check-in, so there is one page per day.
- Reminders ring while LifeOS is open in a tab. Ones missed while it was closed show when it opens again, once each. Notifications need HTTPS or localhost.
- Only one sound plays at a time, and a more important one replaces a lesser one. Browsers allow sound only after the first press on the page.
- Focus time is recorded but earns no points.
- Data and backups from before the planner upgrade by themselves when loaded.
- Clearing browser data erases LifeOS. Export a backup from Settings.

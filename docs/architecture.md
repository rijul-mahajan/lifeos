# How LifeOS is built

For anyone changing the code. To run your own copy, see [self-hosting](self-hosting.md).

## The idea in one minute

Everything a person has in LifeOS is one object, `State` (`lib/types.ts`). Every change is an action that goes through one function, `reduce` in `lib/engine.ts`. The screens only show the state and send actions. This keeps the rules in plain functions that are easy to test without a browser.

```mermaid
flowchart LR
  A[Screens<br>components/] -- action --> B[Rules<br>lib/engine.ts]
  B -- new state --> A
  B --> C[Browser storage<br>lib/storage.ts]
  B -. with accounts .-> D[Sync<br>lib/cloud.ts, lib/rows.ts]
  D <--> E[(Supabase)]
```

## Where things are

| Path | What it holds |
|---|---|
| `lib/engine.ts` | Every rule: levels, coin cap, habit schedules, milestones. All changes go through `reduce` |
| `lib/reminders.ts`, `lib/agenda.ts` | When reminders ring; what shows on a day; deadlines and revision |
| `lib/areas.ts`, `lib/upkeep.ts`, `lib/money.ts`, `lib/health.ts`, `lib/people.ts`, `lib/shopping.ts` | The ten areas of life and the tools in each |
| `lib/advisor.ts`, `lib/load.ts`, `lib/patterns.ts`, `lib/review.ts` | What LifeOS works out from everything together: “Needs you”, days that are too full, patterns and the weekly review |
| `lib/focus.ts`, `lib/notify.ts`, `public/sw.js` | The focus timer and browser notifications |
| `lib/help.ts` | All teaching text: tour steps, page hints, guides, FAQs. Update it when a feature changes |
| `components/help/`, `lib/guide.ts` | Welcome, tour and Help page; what this browser has already seen (`lifeos:guide`) |
| `lib/sound.ts` | Every sound, the rules for which one plays, and the sound settings (`lifeos:sound`). Notes are generated, so there are no audio files |
| `lib/store.ts` | Connects the rules to React and to storage |
| `lib/config.ts` | Whether Supabase is connected, and its address and public key |
| `proxy.ts` | Runs before each page: keeps sessions fresh and sends signed-out visitors to the login page |
| `lib/auth.ts`, `app/(auth)/`, `app/auth/callback/`, `components/auth/` | Signing up, logging in, Google, and choosing a new password |
| `app/(legal)/`, `components/legal.tsx` | The privacy policy and terms of service |
| `lib/cloud.ts` | Loads and saves the account's data: retries, other devices, logging out |
| `lib/rows.ts` | Turns the app's data into database rows and back, finds what changed, merges two devices |
| `supabase/schema.sql` | Tables, row-level security, and the load and save functions |
| `lib/storage.ts` | The same job in browser storage, for running without Supabase |
| `lib/defaults.ts` | Starter setup |
| `tests/sample.ts` | Five weeks of made-up use, for tests only |
| `app/globals.css` | Colours, both themes, motion |
| `lib/theme.ts` | Switching theme as one fade across the whole page |
| `app/error.tsx`, `app/not-found.tsx` | What shows when a page breaks or an address is wrong |
| `components/landing/` | The landing page at `/`. `landing.tsx` holds the sections and most of the words, `example.ts` runs the app's real rules on a made-up morning for the “Needs you” demo, `day.tsx` turns scrolling into a time of day, `sky.ts` draws the sky and its reflections, `pour.ts` draws the coins, `shots/` are pictures of the app with made-up data (retake them when the app's look changes) |
| `components/ui/` | shadcn/ui components, from the official source. `tooltip`, `sidebar`, `dialog` and `sonner` carry small LifeOS edits for tooltips and fonts, so check those before updating them |
| `components/layout/pages.ts` | The list of pages, used by the sidebar, the phone tabs and Ctrl+K |
| `components/logo.tsx`, `app/icon.svg` | The logo, and the same drawing as the browser tab icon |
| `components/shared.tsx` | LifeOS pieces built from them, such as the round "done" checkbox. Use `IconButton` or `Tip` for tooltips, never a `title` attribute |
| `components/` | Everything else, grouped by feature |

## How accounts and sync work

- Changes show at once, are kept in this browser, and reach the database within about a second. If that fails they wait and are sent later, even after a reload.
- Other devices look for changes when you return to them and every half minute.
- When two devices change the same thing, both changes are kept. Only when they change the same field of the same item does the later save win. Editing something beats deleting it elsewhere. Nothing pays points twice, and the same coins can't be spent twice.
- The app may only send data to itself and to your Supabase project (`next.config.ts`).
- What a browser saved before accounts existed moves into the first new account made in it.
- A project that already runs LifeOS gets database changes from `supabase/updates`, in number order, each once and before deploying the code that needs it. `schema.sql` always includes them all.

## Changing what is stored

- When the data gets a new field, add it to `lib/types.ts`, `lib/validate.ts`, `lib/rows.ts` and a column in Supabase. Add the column first, then deploy.
- A new kind of record or space needs no database change. Add it to `lib/types.ts`, `lib/validate.ts` and, for records, `RECORDS` in `lib/areas.ts`. Tabs still open on the old version have to be refreshed.

## Behaviour worth knowing

- Undoing a completion keeps its points, and redoing it pays nothing more.
- The daily coin cap covers tasks and habits. Milestones are one-off, so they sit outside it.
- A weekly habit stays open all week (Monday to Sunday) until it is done once.
- The ten areas are in `lib/areas.ts`. Tasks and habits belong to one through their category, and goals choose one.
- Chores, bills, renewals, birthdays and keeping in touch are one type, `Upkeep` (`lib/upkeep.ts`). Spending, exercise, weight, learning and moments are another, `LifeRecord`. The shopping list is made of records too (`lib/shopping.ts`).
- "Needs you" is `lib/advisor.ts`: fixed rules, a reason and one action each, at most three shown. No AI, and nothing leaves the browser.
- Courses, applications, goals and people are one type, `Space`. Assignments and exams are tasks with a `kind`, so they appear wherever tasks do.
- The journal is the notes field of that day's check-in, so there is one page per day.
- Reminders ring while LifeOS is open in a tab. Ones missed while it was closed show when it opens again, once each. Notifications need HTTPS or localhost.
- Only one sound plays at a time, and a more important one replaces a lesser one. Browsers allow sound only after the first press on the page.
- Focus time is recorded but earns no points.
- Data and backups from before the planner upgrade by themselves when loaded.
- Without Supabase, clearing browser data erases LifeOS. Export a backup from Settings.

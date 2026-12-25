# LifeOS

A calm personal hub: tasks, habits and rewards, a weekly planner with reminders, notes, a journal, and places for courses, applications and goals. Next.js, TypeScript, Tailwind CSS and shadcn/ui, with accounts and sync through Supabase.

Needs Node 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000 for the landing page, or http://localhost:3000/dashboard for the app. Without any settings there are no accounts and everything stays in your browser. To run it with accounts, follow **Going live** below and put the two values in `.env.local` (copy `.env.example`). The app asks for your name and starts with a few basic habits and rewards. **Start fresh** in Settings erases everything and begins again.

`npm test` checks the rules for points, habits, dates, reminders, planning, backups and merging changes from two devices. `npm run build` makes a production build.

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
| `components/landing/` | The landing page at `/`. `landing.tsx` holds the sections and most of the words, `day.tsx` turns scrolling into a time of day, `sky.ts` draws the sky and its reflections, `pour.ts` draws the coins, `shots/` are pictures of the app with made-up data (retake them when the app's look changes) |
| `components/ui/` | shadcn/ui components, from the official source. `tooltip`, `sidebar`, `dialog` and `sonner` carry small LifeOS edits for tooltips and fonts, so check those before updating them |
| `components/layout/pages.ts` | The list of pages, used by the sidebar, the phone tabs and Ctrl+K |
| `components/logo.tsx`, `app/icon.svg` | The logo, and the same drawing as the browser tab icon |
| `components/shared.tsx` | LifeOS pieces built from them, such as the round "done" checkbox. Use `IconButton` or `Tip` for tooltips, never a `title` attribute |
| `components/` | Everything else, grouped by feature |

## Going live

Do these in order. Steps 1 to 3 are enough to try accounts on your own computer.

**1. Supabase**

1. Make a project at supabase.com. Open **SQL Editor**, paste all of `supabase/schema.sql`, and press Run. Once only.
2. Copy the project URL and the **publishable** key into `.env.local`. The secret key isn't used anywhere. Never put it in this project.
3. In **Authentication > URL Configuration**, add `http://localhost:3000/auth/callback**` to the redirect URLs. When you have a domain, set the Site URL to `https://YOUR-DOMAIN` and add `https://YOUR-DOMAIN/auth/callback**`.
4. In **Authentication > Sign In / Providers > Email**, set the shortest password to 8 characters. Keep **Confirm email** on: without it, someone could make an account with another person's address before they do.

**2. Google**

1. In Google Cloud Console, set up the OAuth consent screen, then create an OAuth client of type **Web application**.
2. Authorised JavaScript origins: `http://localhost:3000` and `https://YOUR-DOMAIN`.
3. Authorised redirect URI: `https://YOUR-PROJECT.supabase.co/auth/v1/callback`. This is Supabase's address, not yours.
4. Paste the client ID and secret into Supabase under **Authentication > Sign In / Providers > Google**. The secret goes nowhere else.
5. On the Branding page, the privacy policy is `https://YOUR-DOMAIN/privacy` and the terms are `https://YOUR-DOMAIN/terms`. Read both first, and keep them true when the app changes. Set `NEXT_PUBLIC_CONTACT_EMAIL` to show a contact address in them.
6. Publish the consent screen, or only the test users you list can sign in.

**3. Email**

Supabase's built-in email only reaches members of your Supabase team, about two messages an hour. That's fine for trying it out. Before anyone else signs up with an email address, connect an email service in **Authentication > Emails > SMTP Settings**. Until then other people can use Google.

Links in emails open in the browser that asked for them. Once you have an email service you can make them work in any browser: in the email templates, change the link in "Confirm sign up" to `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email`, and the one in "Reset password" to `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery`.

**4. GitHub and Vercel**

1. Make an empty private repository on GitHub and push this one to it.
2. In Vercel, import the repository. Before the first deploy, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` under Environment Variables. They are built into the app, so redeploy after changing them.
3. Put the domain you get into Supabase (step 1.3) and Google (step 2.2).

**5. Check it on the real domain**

Sign up with an email, sign in with Google, reload a dashboard page, open `/dashboard` in a private window (it should ask you to log in), change something and look at it on a second device, log out.

## How accounts and sync work

- Changes show at once, are kept in this browser, and reach the database within about a second. If that fails they wait and are sent later, even after a reload.
- Other devices look for changes when you return to them and every half minute.
- When two devices change the same thing, both changes are kept. Only when they change the same field of the same item does the later save win. Editing something beats deleting it elsewhere. Nothing pays points twice, and the same coins can't be spent twice.
- The app may only send data to itself and to your Supabase project (`next.config.ts`).
- What a browser saved before accounts existed moves into the first new account made in it.
- When the data gets a new field, add it to `lib/types.ts`, `lib/validate.ts`, `lib/rows.ts` and a column in Supabase. Add the column first, then deploy.
- A project that already runs LifeOS gets database changes from `supabase/updates`, in number order, each once and before deploying the code that needs it. `schema.sql` always includes them all.

## Not built

- **Push notifications:** needed for reminders to ring while LifeOS is closed. See `lib/notify.ts`; it takes a server.
- **Calendar:** two-way sync is listed in `lib/integrations.ts`. Reminders can already be exported as an `.ics` file.
- **Deleting an account:** delete the person in Supabase under Authentication > Users. Their data goes with them.

## Behaviour worth knowing

- Undoing a completion keeps its points, and redoing it pays nothing more.
- The daily coin cap covers tasks and habits. Milestones are one-off, so they sit outside it.
- A weekly habit stays open all week (Monday to Sunday) until it is done once.
- The ten areas are in `lib/areas.ts`. Tasks and habits belong to one through their category, and goals choose one.
- What LifeOS works out from everything together: `lib/advisor.ts` (Needs you), `lib/load.ts` (days that are too full), `lib/patterns.ts` and `lib/review.ts`. All fixed rules that run in the browser.
- Chores, bills, renewals, birthdays and keeping in touch are one type, `Upkeep` (`lib/upkeep.ts`). Spending, exercise, weight, learning and moments are another, `LifeRecord`. The shopping list is made of records too (`lib/shopping.ts`).
- "Needs you" is `lib/advisor.ts`: fixed rules, a reason and one action each, at most three shown. No AI, and nothing leaves the browser.
- Courses, applications, goals and people are one type, `Space`. Assignments and exams are tasks with a `kind`, so they appear wherever tasks do.
- The journal is the notes field of that day's check-in, so there is one page per day.
- Reminders ring while LifeOS is open in a tab. Ones missed while it was closed show when it opens again, once each. Notifications need HTTPS or localhost.
- Only one sound plays at a time, and a more important one replaces a lesser one. Browsers allow sound only after the first press on the page.
- Focus time is recorded but earns no points.
- Data and backups from before the planner upgrade by themselves when loaded.
- Without Supabase, clearing browser data erases LifeOS. Export a backup from Settings.

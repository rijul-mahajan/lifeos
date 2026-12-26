<div align="center">

<img src="docs/images/logo.svg" width="72" alt="">

# LifeOS

**A calm place to decide what to do next.**

Your tasks, habits, money, health, notes and people in one place,<br>with a short list of what actually needs you today.

[![Checks](https://github.com/rijul-mahajan/lifeos/actions/workflows/checks.yml/badge.svg)](https://github.com/rijul-mahajan/lifeos/actions/workflows/checks.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-15805a)](LICENSE)
[![Contributions welcome](https://img.shields.io/badge/contributions-welcome-15805a)](CONTRIBUTING.md)

### [Open LifeOS](https://lifeos-zen.vercel.app) · [Run it yourself](#getting-started) · [Report a bug](https://github.com/rijul-mahajan/lifeos/issues/new/choose)

<br>

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/images/dashboard-light.webp">
  <img src="docs/images/dashboard-dark.webp" width="900" alt="The LifeOS dashboard. “Needs you” lists a day that is too full, rent due in two days and a friend to catch up with. Below it, 42% of today is done.">
</picture>

</div>

## Contents

- [Why LifeOS](#why-lifeos)
- [What it does](#what-it-does)
- [Getting started](#getting-started)
- [Using LifeOS](#using-lifeos)
- [Settings](#settings)
- [Your data, and what LifeOS can't do](#your-data-and-what-lifeos-cant-do)
- [How it's built](#how-its-built)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License and credits](#license-and-credits)

## Why LifeOS

Most of us keep our lives in pieces: a to-do app, a budget in a spreadsheet, birthdays in a calendar, and the rest in our heads. Each piece knows nothing about the others, so remembering how they fit together is still your job.

LifeOS puts them side by side and does some of that remembering. It notices that Thursday is too full, that rent is due in two days, that you haven't called a friend in three weeks or that the milk is probably running out. Then it shows **at most three things**, says why, and gives you one button to deal with each.

It's for anyone who wants less to keep track of. You don't have to use all of it: start with one task and one habit, and pause any part of life you'd rather leave alone.

<div align="center">
<img src="docs/images/demo.gif" width="860" alt="Demo: one press moves two tasks off a day that is too full, another marks the rent as paid, and typing “450 groceries” in the search box adds it to spending.">
<br><sub>Clearing a full day, paying the rent and adding spending, all from the dashboard.</sub>
</div>

## What it does

| LifeOS… | How |
|---|---|
| **Tells you what needs you** | At most three suggestions at a time, each with a reason and one button. "Not now" puts one off. |
| **Keeps your week realistic** | Classes, tasks and reminders share one planner. When a day is too full, LifeOS offers to move what can wait. |
| **Is kind on bad days** | Low on energy? "Just the minimum" cuts today down to a few basics. Unfinished tasks move to tomorrow with no penalty. |
| **Shows what's safe to spend** | Your budget, minus what you've spent and the bills still to come. Plan savings and debts, or ask "Can I afford it?" |
| **Remembers what comes round again** | Bills, chores, check-ups, renewals and birthdays, with a warning while there's still time. |
| **Learns your shopping** | A list that notices how often you buy things and says when they're probably running low. |
| **Helps you keep in touch** | Choose how often you'd like to talk to someone, and see what you talked about last time. |
| **Looks back with you** | A five-minute weekly review, a daily journal, and patterns between your sleep, mood and habits. |
| **Makes small wins count** | Finishing things earns points and coins for rewards you invent yourself. Missing a day never costs you anything. |

There's also a focus timer, notes, and places for courses, job applications and goals.

<table>
  <tr>
    <td width="50%"><img src="docs/images/planner.webp" alt="The planner: a week of classes, tasks and reminders, with a suggestion to move two tasks"><br><sub><b>Planner.</b> The whole week, and a nudge when a day is too full.</sub></td>
    <td width="50%"><img src="docs/images/money.webp" alt="The Money page: 5,334.50 left of a 15,000 rupee budget, about 333 a day"><br><sub><b>Money.</b> What's left, with the bills already set aside.</sub></td>
  </tr>
  <tr>
    <td><img src="docs/images/shopping.webp" alt="The Home page: a shopping list that suggests milk and eggs are running low, beside household chores"><br><sub><b>Home.</b> A shopping list that learns, and chores that come round again.</sub></td>
    <td><img src="docs/images/weekly-review.webp" alt="The weekly review: tasks, habits, sleep, mood and spending over the last seven days"><br><sub><b>Weekly review.</b> What went well, what slipped and what matters next.</sub></td>
  </tr>
</table>

<br>

<div align="center">
<img src="docs/images/phone.webp" width="720" alt="LifeOS on a phone: the dashboard, the shopping list and the habits page">
<br><sub>Works on phones too, in dark and light. The people and numbers in these pictures are made up.</sub>
</div>

## Getting started

### Just use it

Open **[lifeos-zen.vercel.app](https://lifeos-zen.vercel.app)** and sign up with Google or an email address. There's nothing to install, and your things follow you to every device. A short tour shows you around.

On a phone or computer you can also install it from your browser's menu ("Install" or "Add to Home Screen"), so it opens in its own window.

### Run it on your computer

This version needs no account and no setup. Everything stays in your browser.

1. Install [Node.js](https://nodejs.org) 22 or newer, and [Git](https://git-scm.com/downloads).
2. Open a terminal and run these one at a time:

   ```bash
   git clone https://github.com/rijul-mahajan/lifeos.git
   ```

   ```bash
   cd lifeos
   ```

   ```bash
   npm install
   ```

   ```bash
   npm run dev
   ```

3. Open <http://localhost:3000/dashboard>. To stop, press `Ctrl+C` in the terminal.

### Host your own, with accounts

To give yourself or your family accounts and syncing, follow the **[self-hosting guide](docs/self-hosting.md)**. It uses Supabase for the data and Vercel for the site.

## Using LifeOS

**The first day.** Add one thing to do and check off one habit. That's enough. Bills, people and chores can come later, one at a time.

**The fastest way to add anything.** Press `Ctrl+K` (`⌘K` on a Mac) or the search button, type, and choose where it goes:

| Type | Choose | What happens |
|---|---|---|
| `call the dentist` | As a task for today | It's on today's list |
| `45 coffee` | As spending | Money counts it straight away |
| `milk, eggs, 2 kg rice` | To the shopping list | Three separate things to buy |
| `mute` | Mute sounds | Silence |

**A few good routines**

- **Each morning:** look at "Needs you", then at today's tasks.
- **Each evening:** press **Check-in** and answer what you like about sleep, energy and mood. After two weeks of these, LifeOS looks for patterns.
- **Each week:** do the weekly review when it's suggested, on Sunday unless you choose another day.
- **On a hard day:** press **Just the minimum**.

**Help** in the menu has guides for every page, fixes for common problems and the tour.

## Settings

Everything personal is inside the app under **Settings**: your name, time zone, theme, sounds, daily targets, points, categories and backups. Budgets and health targets are on their own pages.

Running your own copy? These go in a file called `.env.local`. All of them are optional.

| Variable | What it does |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`<br>`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Together they turn on accounts and syncing. Without them, everything stays in the browser. |
| `NEXT_PUBLIC_CONTACT_EMAIL` | A contact address for your privacy policy and terms. |

## Your data, and what LifeOS can't do

It's better to know these before you start.

**Your data**

- **No ads, no tracking and no AI.** Suggestions come from fixed rules that run in your browser.
- **With an account,** your data is kept in the site's database, and other people using it can't see it. It isn't end-to-end encrypted, so whoever runs the site could. If that matters to you, run it yourself.
- **Without an account,** it's only in your browser, and clearing the browser's data erases it.
- **Either way,** you can export a backup from Settings at any time.

**Limits today**

- Reminders ring only while LifeOS is open. Missed ones are waiting when you come back, and you can export reminders to your phone's calendar.
- Nothing connects to your bank, calendar or fitness tracker. You type things in.
- It needs a connection to open. There's no offline mode or app store version.
- It's in English only, and lists can't be shared with other people.
- It's a personal organiser, not medical or financial advice.

## How it's built

LifeOS is a website made with [Next.js](https://nextjs.org), [React](https://react.dev) and [TypeScript](https://www.typescriptlang.org). [Tailwind CSS](https://tailwindcss.com) and [shadcn/ui](https://ui.shadcn.com) shape how it looks, and [Supabase](https://supabase.com) handles accounts and storage.

```text
app/          Pages and addresses
components/   What you see, grouped by feature
lib/          The rules: points, planning, money, suggestions, syncing
supabase/     The database setup
tests/        Checks for the rules
docs/         Guides, and the pictures on this page
```

Want to know more? Read **[how LifeOS is built](docs/architecture.md)**.

## Roadmap

These are the gaps we know about. They're not promises, and there are no dates.

- [ ] Reminders that ring while LifeOS is closed
- [ ] Appointments from your calendar beside today's tasks
- [ ] Deleting your account from inside the app

Missing something? [Suggest it](https://github.com/rijul-mahajan/lifeos/issues/new/choose). The best suggestions describe a problem you keep having. LifeOS stays calm by saying no to things that are only nice to have.

## Contributing

You don't have to write code to help. Telling us what confused you is just as useful.

- **Something broken?** [Report a bug](https://github.com/rijul-mahajan/lifeos/issues/new/choose).
- **Have an idea?** [Suggest it](https://github.com/rijul-mahajan/lifeos/issues/new/choose).
- **Want to change something?** Read the [contributing guide](CONTRIBUTING.md), then open a pull request.
- **Found a security problem?** Please [report it privately](SECURITY.md).

## License and credits

LifeOS is free to use, change and share under the [MIT License](LICENSE).

Made by [Rijul Mahajan](https://github.com/rijul-mahajan), and built with [Claude Code](https://claude.com/claude-code). It stands on the work of the people behind Next.js, React, Supabase, Tailwind CSS and shadcn/ui, and also [Radix UI](https://www.radix-ui.com), [Motion](https://motion.dev), [Lucide](https://lucide.dev) icons, [Sonner](https://sonner.emilkowal.ski), [cmdk](https://github.com/pacocoursey/cmdk), [React DayPicker](https://daypicker.dev) and the [Geist](https://vercel.com/font) typeface.

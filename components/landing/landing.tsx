import { Bell, Download, History, type LucideIcon, Plus, Search, StickyNote, SunMoon, Timer, Volume2 } from "lucide-react";
import localFont from "next/font/local";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AREA_ICONS } from "@/components/layout/pages";
import { Logo } from "@/components/logo";
import { AREA_IDS, AREAS } from "@/lib/areas";
import type { AreaId } from "@/lib/types";
import { Advice } from "./advice";
import { Day } from "./day";
import { Entry, LOG_IN, SIGN_UP } from "./entry";
import { Features } from "./features";
import s from "./landing.module.css";
import { LowEnergy } from "./low-energy";
import dash from "./shots/dash.webp";
import phone from "./shots/phone.webp";
import review from "./shots/review.webp";
import { Tidy } from "./tidy";
import { Wins } from "./wins";

const display = localFont({ src: "./funnel-display.woff2", weight: "300 800", variable: "--font-display" });

const LINKS = [["#how", "How it works"], ["#areas", "Areas"], ["#features", "Features"], ["#questions", "Questions"]];
const CODE = "https://github.com/rijul-mahajan/lifeos";

const STEPS = [
  ["Type it anywhere", "One search box takes it all. “45 coffee” becomes spending, and “milk, eggs” goes on the shopping list."],
  ["LifeOS keeps count", "Bills and birthdays keep their dates. Chores and calls count from the last time you did them."],
  ["Leave the rest", "Unfinished tasks move along by themselves. Nobody tells you off."],
];

const IN_AREAS: Record<AreaId, string> = {
  health: "Sleep, exercise and weight, and a bedtime to aim for when your nights get short.",
  mind: "Your mood and energy, and what your better days have in common.",
  career: "Each application from saved to offer, and a nudge when one goes quiet.",
  money: "A budget, bills, savings and debts, and an answer to “Can I afford it?”",
  relationships: "When you last talked, what about, and the dates you don't want to miss.",
  growth: "Courses with their classes, exams and revision, and time spent learning.",
  home: "Chores when they're due again, and a shopping list that learns.",
  goals: "Big plans in small steps, and a nudge when one stops moving.",
  leisure: "Good moments, and time for the things you keep putting off.",
  admin: "Renewals and paperwork, with a warning while there's still time.",
};
const ALSO: [icon: LucideIcon, text: string][] = [
  [Timer, "Focus timer"], [Bell, "Reminders"], [StickyNote, "Notes"], [Search, "Search everything"], [History, "History"], [SunMoon, "Light and dark"], [Volume2, "Gentle sounds"], [Download, "Backups"],
];

const EVENING = [
  ["A page a day", "Write a line or a whole page in your journal, and meet it again a month or a year later."],
  ["Patterns, not guesses", "After two weeks of check-ins, LifeOS looks for what your better days share. It shows how many days that's based on, and never claims a cause."],
];

const PROMISES = [
  ["Free, and open", "There's no paid plan. Anyone can read the code, change it or run their own copy."],
  ["No ads, trackers or AI", "Suggestions follow fixed rules in your browser, and each one tells you why."],
  ["Points never go down", "Miss a day, or a month. Your level and history stay exactly where they were."],
  ["Leave with everything", "Your whole history exports as one file, whenever you like."],
];

const QUESTIONS: [question: string, answer: ReactNode][] = [
  ["Do I have to fill in all ten areas?", "No. Start with one task and one habit. An area stays quiet until you use it, and you can pause any you'd rather leave alone."],
  ["Does it work on my phone?", "Yes, in your browser, and you can add it to your home screen. It isn't in the app stores, and it needs a connection to open."],
  ["Who can see what I write?", <>Nobody else using LifeOS. It isn&apos;t end-to-end encrypted, though, so whoever runs the site could reach the database. If that matters to you, <a href={`${CODE}/blob/main/docs/self-hosting.md`}>run your own copy</a>. The <Link href="/privacy">Privacy Policy</Link> has the details.</>],
  ["Does it connect to my bank or calendar?", "No. You type things in yourself. Reminders can be exported to a calendar app."],
  ["Will reminders ring when it's closed?", "No. They ring while LifeOS is open, and any you miss are waiting when you come back. For alerts at any time, export them to your phone's calendar."],
];

/** One page, one day. `data-at` is each section's time, from dawn (0) to night (1); see day.tsx. */
export function Landing() {
  return (
    <div id="top" data-loading="" className={`${s.page} ${display.variable}`}>
      <Day />
      <a href="#main" className={s.skip}>Skip to content</a>
      <header className={s.nav}>
        <a href="#top" aria-label="LifeOS, back to top"><Logo /></a>
        <nav aria-label="Main">
          {LINKS.map(([href, label]) => <a key={href} href={href} className={s.wide}>{label}</a>)}
          <Link href={LOG_IN}>Log in</Link>
          <Link href={SIGN_UP} className={`${s.button} ${s.solid}`}>Sign up</Link>
        </nav>
      </header>

      <main id="main">
        <section data-at="0" className={s.hero}>
          <h1>Less to remember.</h1>
          <div className={s.wrap}>
            <p className={s.lead}>Tasks, bills, chores and people in one calm place that shows only what needs you today.</p>
            <Entry />
          </div>
        </section>

        <section id="how" data-at="0.11" className={`${s.wrap} ${s.morning}`}>
          <div className={s.split}>
            <header data-rise>
              <h2>Wake up to three things.</h2>
              <p className={s.lead}>Never more. LifeOS looks across your whole life, picks what can&apos;t wait and says why. One press deals with it.</p>
            </header>
            <Advice />
          </div>
          <div className={s.stage}>
            <div data-tilt className={s.window}>
              <Image src={dash} alt="The LifeOS dashboard: three things that need attention, how far today has come, and tasks and habits done" sizes="(width <= 860px) 1px, 1240px" loading="eager" className={s.wide} />
              <Image src={phone} alt="The LifeOS dashboard on a phone" sizes="(width <= 860px) 80vw, 1px" loading="eager" className={s.slim} />
            </div>
          </div>
        </section>

        <section data-at="0.26" className={`${s.wrap} ${s.how}`}>
          <header data-rise>
            <h2>Everything on your mind, put somewhere.</h2>
            <p className={s.lead}>To do, to pay, to buy, to call. Once a thing has a place, you can stop carrying it.</p>
          </header>
          <div data-rise><Tidy /></div>
          <ol>{STEPS.map(([title, text]) => <li key={title} data-rise><h3>{title}</h3><p>{text}</p></li>)}</ol>
        </section>

        <section id="areas" data-at="0.38" className={`${s.wrap} ${s.areas}`}>
          <header data-rise>
            <h2>Room for all of it.</h2>
            <p className={s.lead}>Ten areas of life that know about each other. Use one or two, and pause the rest.</p>
          </header>
          <ul data-rise className={s.grid}>
            {AREA_IDS.map((id) => { const Icon = AREA_ICONS[id]; return <li key={id}><Icon aria-hidden strokeWidth={1.7} /><h3>{AREAS[id].label}</h3><p>{IN_AREAS[id]}</p></li>; })}
          </ul>
          <ul data-rise aria-label="Also included" className={s.also}>{ALSO.map(([Icon, text]) => <li key={text}><Icon aria-hidden strokeWidth={1.8} />{text}</li>)}</ul>
        </section>

        <section id="features" data-at="0.5" className={`${s.wrap} ${s.features}`}>
          <h2 data-rise>The whole day, in good light.</h2>
          <Features />
        </section>

        <section data-at="0.62" className={`${s.wrap} ${s.easy}`}>
          <div data-rise>
            <h2>Low on energy? Dim the lights.</h2>
            <p className={s.lead}>One button narrows the day to a few basics you choose. That&apos;s enough, and it counts.</p>
          </div>
          <LowEnergy />
        </section>

        <section aria-label="Rewards" data-at="0.76" className={s.sunset}><Wins /></section>

        <section data-at="0.84" className={`${s.wrap} ${s.evening}`}>
          <div data-rise>
            <h2>Five minutes, once a week.</h2>
            <p className={s.lead}>See how the week went, find a place for what slipped, and choose up to three things that matter next.</p>
            <dl>{EVENING.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
          </div>
          <div data-rise className={s.window}><div><Image src={review} alt="The weekly review in LifeOS: tasks, habits, sleep, mood and spending over the last seven days" sizes="(width <= 860px) 170vw, 60vw" loading="eager" /></div></div>
        </section>

        <section id="questions" data-at="0.9" className={`${s.wrap} ${s.promises}`}>
          <h2 data-rise>No catch.</h2>
          <dl>{PROMISES.map(([title, text]) => <div key={title} data-rise><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
          <div data-rise className={s.questions}>
            <h3>Good to know</h3>
            <div>{QUESTIONS.map(([question, answer]) => <details key={question}><summary>{question}<Plus aria-hidden /></summary><p>{answer}</p></details>)}</div>
          </div>
        </section>

        <section data-at="1" className={s.night}>
          <h2 data-rise>It&apos;ll keep till morning.</h2>
          <p data-rise className={s.lead}>Put one thing down before you go to bed.</p>
          <div data-rise><Entry /></div>
        </section>
      </main>

      <footer className={`${s.wrap} ${s.footer}`}>
        <Logo />
        <nav aria-label="Footer">
          {LINKS.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          <Link href={LOG_IN}>Log in</Link>
          <Link href={SIGN_UP}>Sign up</Link>
          <a href={CODE}>GitHub</a>
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/terms">Terms of Service</Link>
        </nav>
      </footer>
    </div>
  );
}

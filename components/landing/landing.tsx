import localFont from "next/font/local";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { Day } from "./day";
import { Entry, LOG_IN, SIGN_UP } from "./entry";
import { Features } from "./features";
import s from "./landing.module.css";
import { LowEnergy } from "./low-energy";
import dash from "./shots/dash.webp";
import phone from "./shots/phone.webp";
import { Tidy } from "./tidy";
import { Wins } from "./wins";

const display = localFont({ src: "./funnel-display.woff2", weight: "300 800", variable: "--font-display" });

const LINKS = [["#how", "How it works"], ["#features", "Features"], ["#easy", "Easy days"]];

const STEPS = [
  ["Put it down", "Type a thought and press Enter. Dates and details can come later."],
  ["Do the next bit", "Big things break into steps, so you only ever face one."],
  ["Leave the rest", "Unfinished tasks move along by themselves. No red numbers."],
];

const PROMISES = [
  ["Points never go down", "Miss a day, or a month. Your level and history stay exactly where they were."],
  ["No ads, no trackers", "LifeOS doesn't watch you or sell anything about you."],
  ["Yours alone", "Nobody else using LifeOS can open your account or see what's in it."],
  ["Leave with everything", "Your whole history exports as one file, whenever you like."],
];

/** One page, one day. `data-at` is each section's time, from dawn (0) to night (1); see day.tsx. */
export function Landing() {
  return (
    <div id="top" className={`${s.page} ${display.variable}`}>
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
          <Ripple />
          <div className={s.reflection} aria-hidden>Today is enough.</div>
          <h1>Today is enough.</h1>
          <div className={s.wrap}>
            <p className={s.lead}>Your tasks, habits, notes and goals in one place, showing only what today needs.</p>
            <Entry />
          </div>
        </section>

        <section data-at="0.12" className={`${s.wrap} ${s.morning}`}>
          <header data-rise>
            <h2>Wake up to a short list.</h2>
            <p className={s.lead}>Three priorities, today's classes, and the habits that are due. The rest of your life is safely out of sight.</p>
          </header>
          <div className={s.stage}>
            <div data-tilt className={s.window}>
              <Image src={dash} alt="The LifeOS dashboard: how far today has come, three priorities, the schedule and habits" sizes="(width <= 860px) 1px, 1240px" className={s.wide} />
              <Image src={phone} alt="The LifeOS dashboard on a phone" sizes="(width <= 860px) 80vw, 1px" className={s.slim} />
            </div>
          </div>
        </section>

        <section id="how" data-at="0.3" className={`${s.wrap} ${s.how}`}>
          <header data-rise>
            <h2>Everything on your mind, put somewhere.</h2>
            <p className={s.lead}>Today, this week, or someday. Once a thing has a place, you can stop carrying it.</p>
          </header>
          <div data-rise><Tidy /></div>
          <ol>{STEPS.map(([title, text]) => <li key={title} data-rise><h3>{title}</h3><p>{text}</p></li>)}</ol>
        </section>

        <section id="features" data-at="0.45" className={`${s.wrap} ${s.features}`}>
          <h2 data-rise>The whole day, in good light.</h2>
          <Features />
        </section>

        <section id="easy" data-at="0.6" className={`${s.wrap} ${s.easy}`}>
          <div data-rise>
            <h2>Low on energy? Dim the lights.</h2>
            <p className={s.lead}>One button narrows the day to a few basics. Do those and the day counts, fully.</p>
          </div>
          <LowEnergy />
        </section>

        <section aria-label="Rewards" data-at="0.76" className={s.sunset}><Wins /></section>

        <section data-at="0.88" className={`${s.wrap} ${s.promises}`}>
          <h2 data-rise>Nothing to catch up on.</h2>
          <dl>{PROMISES.map(([title, text]) => <div key={title} data-rise><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
        </section>

        <section data-at="1" className={s.night}>
          <h2 data-rise>Tomorrow starts empty.</h2>
          <p data-rise className={s.lead}>Bring one thing to it.</p>
          <div data-rise><Entry /></div>
        </section>
      </main>

      <footer className={`${s.wrap} ${s.footer}`}>
        <Logo />
        <nav aria-label="Footer">
          {LINKS.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          <Link href={LOG_IN}>Log in</Link>
          <Link href={SIGN_UP}>Sign up</Link>
        </nav>
      </footer>
    </div>
  );
}

/** The wobble that makes the headline's reflection look like water. */
function Ripple() {
  return (
    <svg width="0" height="0" className={s.filter} aria-hidden>
      <filter id="ripple">
        <feTurbulence type="fractalNoise" baseFrequency=".004 .09" numOctaves="2" seed="4" />
        <feDisplacementMap in="SourceGraphic" scale="26" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

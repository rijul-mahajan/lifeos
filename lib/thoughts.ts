import { daysBetween } from "./dates.ts";
import type { Day } from "./types.ts";

// Written for LifeOS, so there is no one to misquote.
const THOUGHTS = [
  "Starting badly still counts as starting.",
  "You can be behind and still be on your way.",
  "The smallest version is a real version.",
  "Rest is part of the work, not the reward for it.",
  "Most things get clearer once you are ten minutes in.",
  "A plan is a guess. You're allowed to make a new one.",
  "Attention is the one thing you can only spend once.",
  "Being curious is a perfectly good reason.",
  "Finish something small before you fix something big.",
  "You don't have to feel ready to begin.",
  "Ordinary days are most of a life. Look after them.",
  "Ask the question. Someone else in the room needs it too.",
  "What you repeat matters more than what you manage once.",
  "Write it down and let your head put it down.",
  "Slow is a speed.",
  "It's easier to steer something that's moving.",
  "Say no to one thing, so a yes can mean something.",
  "You've been a beginner before. It worked out.",
  "Done today beats perfect someday.",
  "Leave tomorrow a clean desk and one clear next step.",
  "Difficult and wrong are different feelings.",
  "Go outside. The problem will still be there, only smaller.",
  "Progress is quiet while it's happening.",
  "Be on your own side today.",
  "If everything is important, pick the kindest one first.",
  "You can change your mind and keep what you learned.",
  "One honest hour is worth a distracted afternoon.",
  "The people you admire also have messy drafts.",
  "Notice one good thing before the day files it away.",
  "Enough is a decision.",
];

/** Openers for a blank journal page. */
export const PROMPTS = [
  "What's taking up the most room in my head?",
  "What's one good thing from today, however small?",
  "What did I learn, in class or otherwise?",
  "Who made today better?",
  "What am I putting off, and what's the real reason?",
  "What would make tomorrow easier?",
  "When did I feel most like myself today?",
  "What surprised me?",
  "What am I grateful for right now?",
  "If a friend had my day, what would I tell them?",
];

const pick = (list: string[], day: Day) => list[daysBetween("2024-01-01", day) % list.length];
export const thoughtFor = (day: Day) => pick(THOUGHTS, day);
export const promptIndex = (day: Day) => PROMPTS.indexOf(pick(PROMPTS, day));

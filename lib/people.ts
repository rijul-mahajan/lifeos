import type { State } from "./types.ts";

/** Each time you talked, newest first. */
export const talksWith = (state: State, spaceId: string) =>
  state.records.filter((r) => r.spaceId === spaceId && (r.kind === "talk" || (r.kind === "done" && r.id.startsWith(`${spaceId}:talk:`))))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));

/** "Last time: her new job", so a call has somewhere to start. Empty when nothing was written down. */
export function lastTopic(state: State, spaceId: string) {
  const topic = talksWith(state, spaceId).find((r) => r.kind === "talk" && r.label)?.label;
  return topic ? `Last time: ${topic}` : "";
}

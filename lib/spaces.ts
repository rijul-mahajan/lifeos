import type { SpaceKind, Stage } from "./types";

export const SPACE_META: Record<SpaceKind, { page: string; title: string; noun: string }> = {
  course: { page: "/dashboard/study", title: "Study", noun: "course" },
  application: { page: "/dashboard/career", title: "Career", noun: "application" },
  goal: { page: "/dashboard/goals", title: "Goals", noun: "goal" },
  person: { page: "/dashboard/relationships", title: "Relationships", noun: "person" },
};

export const spaceHref = (s: { kind: SpaceKind; id: string }) => `${SPACE_META[s.kind].page}?id=${s.id}`;

export const STAGES: { value: Stage; label: string }[] = [
  { value: "saved", label: "Saved" }, { value: "applied", label: "Applied" }, { value: "interview", label: "Interview" },
  { value: "offer", label: "Offer" }, { value: "closed", label: "Closed" },
];

/** Always http or https, whatever was typed or imported. */
export const safeLink = (link: string) => (/^https?:\/\//i.test(link) ? link : `https://${link}`);
export const linkName = (link: string) => link.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

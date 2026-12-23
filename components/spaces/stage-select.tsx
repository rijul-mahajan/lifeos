"use client";

import { OptionSelect } from "@/components/shared";
import { STAGES } from "@/lib/spaces";
import { dispatch } from "@/lib/store";
import type { Space, Stage } from "@/lib/types";

export const StageSelect = ({ space }: { space: Space }) => (
  <OptionSelect aria-label={`Stage of ${space.name}`} size="sm" value={space.stage} options={STAGES} onChange={(stage) => dispatch({ type: "space/save", space: { ...space, stage: stage as Stage } })} className="w-28" />
);

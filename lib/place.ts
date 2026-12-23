type Size = { width: number; height: number };
type Box = Size & { left: number; top: number };

const GAP = 14;
const EDGE = 12;

/** Where a card goes so it stays on screen and, whenever there's room, off the thing it describes. */
export function placeCard(target: Box | null, card: Size, view: Size): { left: number; top: number } {
  const clamp = (n: number, size: number, max: number) => Math.max(EDGE, Math.min(n, max - size - EDGE));
  const middle = clamp((view.width - card.width) / 2, card.width, view.width);
  if (!target) return { left: middle, top: clamp((view.height - card.height) / 2, card.height, view.height) };

  const right = target.left + target.width;
  const bottom = target.top + target.height;
  const lowest = view.height - card.height - EDGE;
  // Phones have no room beside anything: use whichever end of the screen is further away.
  if (view.width < 640) return { left: middle, top: target.top + target.height / 2 > view.height / 2 ? EDGE : lowest };

  const across = clamp(target.left, card.width, view.width);
  const along = clamp(target.top, card.height, view.height);
  const sides = [
    { left: right + GAP, top: along, fits: right + GAP + card.width + EDGE <= view.width },
    { left: target.left - GAP - card.width, top: along, fits: target.left - GAP - card.width >= EDGE },
  ];
  const ends = [
    { left: across, top: bottom + GAP, fits: bottom + GAP + card.height + EDGE <= view.height },
    { left: across, top: target.top - GAP - card.height, fits: target.top - GAP - card.height >= EDGE },
  ];
  const spot = [...(target.width < 300 ? sides : []), ...ends, ...sides].find((s) => s.fits);
  return spot ? { left: spot.left, top: spot.top } : { left: view.width - card.width - EDGE, top: lowest };
}

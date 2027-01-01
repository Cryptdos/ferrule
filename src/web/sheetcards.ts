/**
 * Every sheet as a picture (v0.9 E869): where a new one goes or a dragged one lands, by where the pointer is among the cards;
 * the card a key goes to; and which pictures are drawn next. Apart from the window, so they can be held by tests.
 */
interface CardBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}
/** Between two sheets: before the one at `at` in the set, drawn at that side of a card. */
export interface Gap {
  at: number;
  card: number;
  side: "l" | "r";
}

/** The gap nearest the pointer: at whichever side of the card it's over, or nearest to, one in its own row counting before one in another. */
export function gapAt(cards: readonly CardBox[], x: number, y: number): Gap | null {
  let near = -1;
  let least = Infinity;
  cards.forEach((c, i) => {
    const d = Math.hypot(Math.max(c.left - x, 0, x - c.right), 3 * Math.max(c.top - y, 0, y - c.bottom));
    if (d < least) [near, least] = [i, d];
  });
  const c = cards[near];
  if (!c) return null;
  const right = x > (c.left + c.right) / 2;
  return { at: near + (right ? 1 : 0), card: near, side: right ? "r" : "l" };
}

/** How many cards are on a row, as they're laid out. */
export const acrossOf = (cards: readonly Pick<CardBox, "top">[]): number => Math.max(1, cards.filter((c) => Math.abs(c.top - cards[0]!.top) < 2).length);
/** Which card an arrow goes to from `i`: the one beside it, or the one over or under it, and never off the end. */
export function cardBy(key: string, i: number, across: number, count: number): number | undefined {
  const by = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across } as Record<string, number>)[key];
  return by === undefined ? undefined : Math.max(0, Math.min(count - 1, i + by));
}

/** The pictures still to draw, those nearest the sheet being worked on first, `n` at a time so the window's up at once. */
export function nextDrawn(waiting: ReadonlySet<string>, order: readonly string[], from: string, n: number): string[] {
  const at = order.indexOf(from);
  return order
    .map((id, i) => ({ id, d: Math.abs(i - at) }))
    .filter((x) => waiting.has(x.id))
    .sort((a, b) => a.d - b.d)
    .slice(0, n)
    .map((x) => x.id);
}

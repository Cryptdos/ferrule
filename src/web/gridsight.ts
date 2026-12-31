/**
 * Which lines of a long grid are drawn (v0.9 E705, E735): those in sight, a few each side of them, and the one the cursor's
 * on. A grid of some thousands with every cell of every row on the page went through them all at each change: a word typed on
 * the FCU test set (4,065 plant) held the page for twelve seconds. A grid of up to `MANY` lines is drawn whole, as ever.
 */
export const MANY = 100;
/** How far past what's seen they're drawn, in px: half of it's scrolled before they're drawn afresh. */
export const SPARE = 420;

/** Where each line starts, down from the first, and at the end where the last one ends. */
export function lineTops<L>(lines: readonly L[], tall: (line: L) => number): Float64Array {
  const out = new Float64Array(lines.length + 1);
  lines.forEach((l, k) => (out[k + 1] = out[k]! + tall(l)));
  return out;
}

/** The line at a height: the last that starts at or over it, the first or the last where it's past them. */
function lineAt(tops: ArrayLike<number>, y: number): number {
  let [a, b] = [0, tops.length - 2];
  while (a < b) {
    const m = (a + b + 1) >> 1;
    if (tops[m]! <= y) a = m;
    else b = m - 1;
  }
  return a;
}

/** The lines drawn, as runs, each its first and its last: what's between `top` and `bottom`, and `here`, wherever it is (-1, nowhere). */
export function linesDrawn(tops: ArrayLike<number>, top: number, bottom: number, here = -1): [number, number][] {
  const run: [number, number] = [lineAt(tops, top - SPARE), lineAt(tops, bottom + SPARE)];
  if (here < 0 || here > tops.length - 2 || (here >= run[0] && here <= run[1])) return [run];
  return here < run[0] ? [[here, here], run] : [run, [here, here]];
}

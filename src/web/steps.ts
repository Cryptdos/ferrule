/** How long a piece of a step is, in characters. */
const PIECE = 4096;
/** How far on a piece is looked for once the two part, in pieces and in characters. */
const AHEAD = 4;
const WINDOW = 8 * PIECE;
/** Shorter than this, a piece is only taken where it stands: it'd be found anywhere. */
const SHORT = 64;

/** A string of its own: one cut from a longer one keeps the whole of that one held. */
const own = (s: string): string => JSON.parse(JSON.stringify(s)) as string;

function cut(s: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < s.length; i += PIECE) out.push(s.slice(i, i + PIECE));
  return out;
}

/** The step before's next piece that's in this one, here or a little further on. */
function meets(s: string, at: number, last: string[], i: number): { i: number; at: number } | undefined {
  if (i >= last.length) return undefined;
  if (s.startsWith(last[i]!, at)) return { i, at };
  const near = s.slice(at, at + WINDOW);
  for (let j = i; j < Math.min(last.length, i + AHEAD); j++) {
    const p = last[j]!.length < SHORT ? -1 : near.indexOf(last[j]!);
    if (p >= 0) return { i: j, at: at + p };
  }
  return undefined;
}

/**
 * The projects an undo list holds, one a step (v0.9 E837): each is whole, and shares with the step before it every piece
 * that's the same. Each held the whole project again before: about 200 MB for 200 steps of a forty-sheet drawing, and seven
 * times that for a job of eight panels.
 */
export class Steps {
  private all: string[][] = [];

  get length(): number {
    return this.all.length;
  }

  /** The characters held, a piece shared counted once. */
  get held(): number {
    return [...new Set(this.all.flat())].reduce((n, x) => n + x.length, 0);
  }

  push(s: string): void {
    const last = this.all.at(-1);
    if (!last) return void this.all.push(cut(s));
    const out: string[] = [];
    let i = 0;
    let at = 0;
    /** Where what's this step's own began. */
    let from = 0;
    const keep = (to: number) => {
      if (to > from) out.push(...cut(own(s.slice(from, to))));
    };
    while (at < s.length) {
      const m = meets(s, at, last, i);
      if (m) {
        keep(m.at);
        const piece = last[m.i]!;
        out.push(piece);
        from = at = m.at + piece.length;
        i = m.i + 1;
      } else {
        at = Math.min(s.length, at + PIECE);
        i++;
      }
    }
    keep(s.length);
    this.all.push(out);
  }

  /** The last step, taken off. */
  pop(): string | undefined {
    return this.all.pop()?.join("");
  }

  /** The first step let go of, once there are more than are kept. */
  shift(): void {
    this.all.shift();
  }
}

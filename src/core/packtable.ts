/**
 * The one table of the build pack (v0.9 E935, ruled 2 Jan 2027, 06:08 to 06:20, on two test sheets: "We need to pick one
 * system … The tables are all consistent, the sizing of the tables are consistent, and then the drawing is consistent").
 * Every page that lists what's done to a piece, or what goes on a rail, has it: its columns at the same places and widths, its
 * text the one size, 1.8 mm high, and bold for its headings, the figures worked to and a part's tag, nothing else. Each kind
 * of page had its own before, six between them.
 *
 * **A figure reads the one way on every page** (`figured`): **one is a centre, two are edge to edge, and in brackets is the
 * same from the opposite edge**, to check by: *140 to 176 (174)*. The drawing beside it has the figures alone.
 *
 * Laid out here, in the page's millimetres, so what goes on a page can be tested without one.
 */
import type { PackPage, PackRow } from "./buildpack";
import { PACK_BOTTOM, PACK_T, PACK_TOP, PACK_WHERE, writeFirst } from "./packpages";
import { textWidth } from "./textwidth";

/**
 * Its columns, mm from its left: the box to tick, the middle of what it's marked by (a number in its ring, a letter), what it
 * is, and its two figures; `short`, how wide one is with a single figure (how far along a rail). A row of one line and each
 * line more; its headings' baseline under what's said over it, and the rule under them; and how far apart a hole's boxes are
 * where they're drilled, ten to a row.
 */
export const TABLE = { x: 10, w: 106, done: 1, mark: 11.8, what: 17, across: 63.5, down: 85.5, short: 84, box: 3, ring: 1.9, line: 3.1, row: 4.8, heads: 5.4, rule: 1.5, hole: 10.6, lens: 3.6 } as const;
/** How much wider a word is in bold than the font measures it. */
const BOLD = 1.06;
const CAP = 1.8;

/** Some words of a line, bold or plain. */
export interface Span {
  text: string;
  b?: true;
}
/** A figure as it's written: what's worked to in bold; *to*, the brackets and any word plain. */
export const figured = (text: string): Span[] => [...text.matchAll(/\([^)]*\)|\d+(?:\.\d+)?|[^\d(]+/g)].map(([t]) => (/^\d/.test(t) ? { text: t, b: true } : { text: t }));
/** How wide words are on the page, mm. */
export const spansWide = (spans: readonly Span[]): number => spans.reduce((n, s) => n + textWidth(s.text, PACK_T) * (s.b ? BOLD : 1), 0);

/** A figure is never parted from its unit at a line's end: *24 V AC*, *32 A*, *130 mm*, *4 pole*. */
const GLUE = "\u0001";
const glued = (text: string) => text.replace(/(\d) (?=(?:V|kV|A|mA|kA|Ah|VA|kVA|W|kW|Hz|mm²?|m|poles?|ways?|contacts?|position)\b)/g, `$1${GLUE}`).replace(/V (?=[AD]C\b)/g, `V${GLUE}`);
/** Words on as many lines as a width takes; one too long for a line by itself keeps it. */
export function wrapSpans(spans: readonly Span[], w: number): Span[][] {
  const out: Span[][] = [];
  let line: Span[] = [];
  let used = 0;
  for (const s of spans)
    for (const word of glued(s.text).split(/ +/).filter(Boolean)) {
      const text = word.replaceAll(GLUE, " ");
      const wide = spansWide([{ ...s, text: line.length ? ` ${text}` : text }]);
      if (line.length && used + wide > w) {
        out.push(line);
        line = [{ ...s, text }];
        used = spansWide(line);
        continue;
      }
      const last = line.at(-1);
      if (last && last.b === s.b) last.text += ` ${text}`;
      // A space between bold and plain is the plain's.
      else line.push({ ...s, text: last ? ` ${text}` : text });
      used += wide;
    }
  return line.length ? [...out, line] : out;
}
export const plain = (text: string): Span[] => [{ text }];
/** A heading: what it's over in bold, then what's said of it. */
export const headed = (text: string): Span[] => (([name, ...rest]) => [{ text: rest.length ? `${name}:` : name!, b: true as const }, ...(rest.length ? plain(rest.join(": ")) : [])])(text.split(": "));

/** A line of it in its place: how far down the page it starts, and how tall it is, mm. */
export type TableLine = { y: number; tall: number } & (
  | { t: "group"; lines: Span[][]; colour?: string }
  | { t: "first"; lines: Span[][] }
  | { t: "row"; row: PackRow; words: Span[][]; figs: Span[][][] }
  | { t: "holes"; each: { x: number; letters: string; says?: string }[] }
  | { t: "note"; lines: Span[][] }
);
/** A line of it before it's in its place. */
type Unplaced = TableLine extends infer L ? (L extends TableLine ? Omit<L, "y"> : never) : never;
export interface Table {
  /** What's done on the page, over it, and its last line's baseline. */
  say: string[];
  top: number;
  /** Its columns' names, and their baseline; none over holes alone. */
  cols: { x: number; text: string; way?: "across" | "down" | "along" }[];
  heads: number;
  lines: TableLine[];
  /** Where it ends, mm down the page. */
  foot: number;
}
type TableOf = Partial<Pick<PackPage, "say" | "first" | "then" | "rows" | "holes" | "notes" | "held" | "rail">>;

/** How tall a row of this many lines is. */
export const rowTall = (n: number, row: number = TABLE.row): number => (n < 2 ? row : CAP + (n - 1) * TABLE.line + 1.7);
/** The baseline of a line of a row: its first line, and the rest under it. */
export const lineAt = (l: { y: number; tall: number }, n: number, k = 0): number => l.y + (l.tall - CAP - (n - 1) * TABLE.line) / 2 + CAP + k * TABLE.line;
/** How many lines a row's words and figures take. */
export const linesIn = (l: TableLine): number => (l.t === "row" ? Math.max(l.words.length, ...l.figs.map((f) => f.length)) : "lines" in l ? l.lines.length : 1);

/** Its columns by what its rows say: where each goes on the piece, how far along a rail, or its size. */
function columnsOf(pg: TableOf): Table["cols"] {
  const rows = pg.rows ?? [];
  const figure = rows.some((r) => r.across) ? [{ x: TABLE.across, text: "Across, mm", way: "across" as const }, { x: TABLE.down, text: "Down, mm", way: "down" as const }] : pg.rail ? [{ x: TABLE.across, text: "Along, mm", way: "along" as const }] : rows.some((r) => r.size) ? [{ x: TABLE.across, text: "Size, mm" }] : [];
  return [{ x: 0, text: "Done" }, { x: TABLE.mark - textWidth("Mark", PACK_T) / 2, text: "Mark" }, { x: TABLE.what, text: "What" }, ...figure];
}
/** What a row says it is: what to pick up, or its hole's size; then its tag and what it's for, under it or on from it. */
function wordsOf(r: PackRow, held = ""): Span[][] {
  const w = TABLE.across - TABLE.what - 2.5 - (r.colour && !r.alike ? TABLE.lens : 0);
  const what = r.alike ? [] : plain(r.what);
  const note = [r.note, r.fixed === held ? "" : r.fixed, r.butts ? `butts up to ${r.butts}` : ""].filter(Boolean).join(" · ");
  const more: Span[] = [...(r.tag ? [{ text: r.tag, b: true as const }] : []), ...(note ? plain(r.tag ? `· ${note}` : note) : [])];
  return r.flat ? wrapSpans([...what, ...(more.length ? plain("·") : []), ...more], w) : [...wrapSpans(what, w), ...wrapSpans(more, w)];
}
/** Its rows, a heading over each kind of them. */
function rowLines(rows: readonly PackRow[], held: string | undefined, figures: readonly ("across" | "down" | "along" | "size")[]): Unplaced[] {
  const out: Unplaced[] = [];
  let group: string | undefined;
  for (const row of rows) {
    // Several alike are under what they are, by how many of them this page has to pick up (v0.9 E948).
    const over = row.alike ? `${row.what}|${row.colour ?? ""}` : row.group;
    if (over && over !== group) {
      const n = rows.filter((r) => r.alike && r.what === row.what && r.colour === row.colour).length;
      const lines = wrapSpans(row.alike ? [{ text: `${n} × ${row.what}`, b: true }] : headed(over), TABLE.w - 2 - (row.alike && row.colour ? TABLE.lens : 0));
      out.push({ t: "group", tall: rowTall(lines.length) + 0.6, lines, ...(row.alike && row.colour ? { colour: row.colour } : {}) });
    }
    group = over;
    const words = wordsOf(row, held);
    const figs = figures.map((k) => (row[k] ?? "").split("\n").filter(Boolean).map((f) => (k === "size" ? plain(f) : figured(f))));
    out.push({ t: "row", tall: rowTall(Math.max(words.length, ...figs.map((f) => f.length))), row, words, figs });
  }
  return out;
}
/** What's drilled, a box a hole, ten to a row; or a label plate's holes together by its number (v0.9 E939), four to a row, one too long for its place taking two. */
function holeLines(holes: NonNullable<PackPage["holes"]>): Unplaced[] {
  return holes.flatMap((g) => {
    const lines = wrapSpans(headed(g.what), TABLE.w - 2);
    const out: Unplaced[] = [{ t: "group", tall: rowTall(lines.length) + 0.6, lines }];
    let row: { x: number; letters: string; says?: string }[] = [];
    let at = 0;
    for (const e of g.each) {
      const letters = e.letters.join(", ");
      const wide = TABLE.box + 3.5 + spansWide([{ text: e.says ? `${e.says} · ${letters}` : letters, b: true }]);
      const each = e.says ? 2.5 : 1;
      const n = each * Math.max(1, Math.ceil(wide / (each * TABLE.hole)));
      if (at && at + n > 10) {
        out.push({ t: "holes", tall: TABLE.row, each: row });
        [row, at] = [[], 0];
      }
      row.push({ x: at * TABLE.hole, letters, ...(e.says ? { says: e.says } : {}) });
      at += n;
    }
    return row.length ? [...out, { t: "holes", tall: TABLE.row, each: row }] : out;
  });
}

/** A page's table laid out, from `top` mm down it: what's said over it, then its holes, its columns' names and its rows, and its notes. */
export function layTable(pg: TableOf, top: number = PACK_TOP): Table {
  const say = pg.say ? wrapSpans([{ text: pg.say, b: true }], TABLE.w).map((l) => l.map((s) => s.text).join("")) : [];
  const cols = columnsOf(pg);
  const figures = cols.slice(3).map((c) => c.way ?? ("size" as const));
  // What's done before any of them, and after them all: a row each, with its own box.
  const alone = (text: string): Unplaced => ((lines) => ({ t: "first", tall: rowTall(lines.length), lines }))(wrapSpans([{ text, b: true }], (pg.rail ? TABLE.short : TABLE.w) - TABLE.what));
  const rows = [...(pg.first ? [alone(writeFirst(pg.first))] : []), ...rowLines(pg.rows ?? [], pg.held, figures), ...(pg.then ? [alone(pg.then)] : [])];
  const notes = (pg.notes ?? []).map((n): Unplaced => ((lines) => ({ t: "note", tall: CAP + (lines.length - 1) * TABLE.line + 2, lines }))(wrapSpans(plain(n), TABLE.w - 2)));
  // With nothing said over it, `top` is its columns' names'.
  const said = top + Math.max(0, say.length - 1) * TABLE.line;
  let y = say.length ? said : top - TABLE.heads;
  const lines: TableLine[] = [];
  const put = (these: readonly Unplaced[]) => {
    for (const l of these) {
      lines.push({ ...l, y } as TableLine);
      y += l.tall;
    }
  };
  if (pg.holes?.length) {
    y += TABLE.rule + 0.8;
    put(holeLines(pg.holes));
    if (rows.length) y += 0.6;
  }
  const heads = y + TABLE.heads;
  if (rows.length) {
    y = heads + TABLE.rule;
    put(rows);
  }
  if (notes.length) y += 1;
  put(notes);
  return { say, top: said, cols: rows.length ? cols : [], heads, lines, foot: y };
}

// ---------------------------------------------------------------------------
// What to pick up for a terminal strip (v0.9 E944)

/** Something to pick up for a strip: how many, what it is, and what sets them apart (*Details*); `sub`, one that goes with what's over it: a block's markers and end plates, a bracket's group markers. */
export interface PickRow {
  n: number;
  what: string;
  details?: string;
  sub?: true;
}
/**
 * The pick list's columns, mm from its left: how many, what, and its details; where an arrow to one that goes with what's
 * over it is, and how many of it, set in.
 */
export const PICK = { w: 76, arrow: 1.2, own: 5.2, what: 12, details: 32 } as const;
export interface PickLine {
  y: number;
  tall: number;
  row: PickRow;
  /** Under it there are others that go with it, so it's over them as a heading is. */
  over: boolean;
  /** The last that goes with what's over it: a rule under it. */
  last: boolean;
  what: Span[][];
  details: Span[][];
}
/**
 * The pick list as a table like the rest (v0.9 E944, ruled 2 Jan 2027, 06:29 and 06:30: "pick list wasn't tabled data, I'm
 * thinking it should be"): each thing a row, what goes with it under it behind an arrow with its own count and details, and
 * one rule under them together. A marker's number is never parted at its dash, only from the next.
 */
export function layPick(rows: readonly PickRow[], top: number = PACK_TOP, pitch: number = TABLE.row): { heads: number; lines: PickLine[]; foot: number } {
  const heads = top + TABLE.heads;
  let y = heads + TABLE.rule;
  const lines = rows.map((row, i): PickLine => {
    const next = rows[i + 1];
    const over = !row.sub && !!next?.sub;
    const what = wrapSpans([{ text: row.what, ...(over ? { b: true as const } : {}) }], row.details ? PICK.details - PICK.what - 1 : PICK.w - PICK.what);
    const details = row.details ? wrapSpans(plain(row.details), PICK.w - PICK.details) : [];
    const line = { y, tall: rowTall(Math.max(what.length, details.length), pitch), row, over, last: !next?.sub, what, details };
    y += line.tall;
    return line;
  });
  return { heads, lines, foot: y };
}
/** What goes under a pick list, *Where it goes* and *Where you are*: how far under it, and how tall they take at least, mm. */
export const UNDER_PICK = { gap: 5.5, tall: PACK_WHERE.head + PACK_WHERE.h + 6 } as const;
/**
 * A strip's pick list on its page, with room left under it for its two pictures: closed up where it's long, as its fitting
 * list is (v0.9 E912), then its markers' numbers left to that list, which has every one; and the pictures left out before
 * any of it runs off the page (`pictures`).
 */
export function pickOn(rows: readonly PickRow[], foot: number = PACK_BOTTOM): ReturnType<typeof layPick> & { pictures: boolean } {
  const plainer = rows.map((r) => (r.sub && r.details && /\d/.test(r.details) && r.n > 6 ? { ...r, details: "numbered as in the list" } : r));
  const ways = [[rows, TABLE.row], [rows, 3.9], [rows, 3.5], [plainer, 3.5]] as const;
  const laid = ways.map(([these, pitch]) => layPick(these, PACK_TOP, pitch));
  const at = laid.find((p) => p.foot + UNDER_PICK.gap + UNDER_PICK.tall <= foot);
  return at ? { ...at, pictures: true } : { ...(laid.find((p) => p.foot <= foot) ?? laid.at(-1)!), pictures: false };
}

/** What holds the most of a page's rows: said once over them, and by the line of any other. */
export function heldBy(rows: readonly Pick<PackRow, "fixed">[]): string {
  const n = new Map<string, number>();
  for (const r of rows) if (r.fixed) n.set(r.fixed, (n.get(r.fixed) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}
/** A label's words on one line, its blank lines left out. */
export const oneLine = (words: string): string => words.split(/\n/).map((w) => w.trim()).filter(Boolean).join(" / ");

/** Where a rail's two tables are (v0.9 E241, E935), side by side over its picture along the foot, mm: each one's left, and how far down they go. */
export const RAIL_TABLES = { xs: [TABLE.x, TABLE.x + TABLE.short + 4], foot: 110.5 } as const;
/** What goes on a rail in them, as many rows as there's room for, the picture `down` mm further down the page than it stands: the tables, and how many rows they have. */
export function railTables(pg: TableOf, down = 0): { tables: Table[]; rows: number } {
  const all = pg.rows ?? [];
  const tables: Table[] = [];
  let rows = 0;
  for (const _ of RAIL_TABLES.xs) {
    const first = tables[0];
    const lay = (n: number) => layTable({ ...pg, say: first ? undefined : pg.say, rows: all.slice(rows, rows + n), then: rows + n === all.length ? pg.then : undefined }, first?.heads);
    let n = Math.min(40, all.length - rows);
    while (n > 1 && lay(n).foot > RAIL_TABLES.foot + down + 1e-6) n--;
    if (!n) break;
    tables.push(lay(n));
    rows += n;
  }
  return { tables, rows };
}

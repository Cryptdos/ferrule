/**
 * The build pack's one list at its front (v0.9 E235): what to cut, the fixings, the parts and the terminal strips' (v0.9
 * E911), how many first and a box to tick by each. What's in it (`inventory`), and where each line goes on its pages (`inventoryPages`): the print only draws
 * it. Nothing is on it twice: rail, trunking and earth bars are cut, so they aren't parts; a part on two surfaces, or by
 * two devices that read alike, is one line.
 */
import { fixingsCount } from "./buildpack";
import { deviceLabels } from "./devicelabels";
import { gaItemDevice } from "./ga";
import { bareSaid } from "./picksaid";
import type { Project } from "./model";
import { PACK_BOTTOM, PACK_T, PACK_TOP, wrapWords } from "./packpages";
import { headed, plain, rowTall, TABLE, wrapSpans, type Span } from "./packtable";
import { doorLooms } from "./packend";
import { platesToMake, type PlateToMake } from "./platemake";
import { billOfMaterials, cutList, cutPieces, natural } from "./schedules";
import { textWidth } from "./textwidth";

/** A length to cut: how many, how long, and the pieces by number, each with its box. */
interface InvCut {
  n: number;
  long: number;
  pieces: number[];
}
interface InvSection {
  section: string;
  rows: InvCut[];
  /** Its metres in all; an earth bar's, which is bought by its ways, the maker and part of the device picked for it. */
  foot?: string;
}
/** A fixing or a part to get: how many, what, and where it goes or what's bought, and its tags. */
interface InvGot {
  n: string;
  what: string;
  /** A fixing's: where it goes. */
  where?: string;
  /** A part's: its maker and part number, or nothing where no device is picked (`unpicked`). */
  maker?: string;
  unpicked?: true;
  /** Which they are, by their tags, where something they're picked by isn't said (v0.9 E933), so it can be asked about. */
  tags?: string;
}
/** A plate by what it looks like (v0.9 E933): how many alike, and the tags they go by: a label plate's, or its device's. */
export interface InvPlate {
  n: number;
  plate: PlateToMake;
  marks: string[];
}
interface Inventory {
  cut: InvSection[];
  fixings: InvGot[];
  parts: InvGot[];
  /** The terminal strips' own (v0.9 E911), apart from what's fitted beside them, in the order they're picked up. */
  strips: InvGot[];
  /** Every plate that's made (v0.9 E933): the label plates by number, then the parts' own legend plates by their tags. */
  plates: InvPlate[];
}
/** What a strip's built of, in the order it's picked up (v0.9 E911): its blocks first, then what goes with them. */
const STRIP_ORDER: RegExp[] = [/^(Push-in|Screw),/, /^End plate\b/, /^Partition/, /^End bracket/, /^Group marker/, /^Jumper/, /cover/i, /^Fuse\b/, /^Terminal marker/];

const UNPICKED = " (no device picked)";
const KINDS = ["Trunking", "DIN rail", "Earth bar"];
const rank = (s: string) => KINDS.findIndex((k) => s.startsWith(k));

export function inventory(project: Project): Inventory {
  const list = cutList(project);
  const pieces = cutPieces(project);
  const items = new Map(project.pages.flatMap((p) => (p.gaItems ?? []).map((it) => [it.id, it] as const)));
  const cut = [...new Set(list.rows.map((r) => r.section))]
    .sort((a, b) => rank(a) - rank(b))
    .map((section): InvSection => {
      const metres = list.totals.find((t) => t.section === section)!.length / 1000;
      const bars = [...new Set(pieces.filter((c) => c.section === section).map((c) => items.get(c.id)!).map((it) => gaItemDevice(project, it)).map((d) => (d ? [d.maker, d.part].filter(Boolean).join(" ") : "")))].filter(Boolean).join(", ");
      const foot = section.startsWith("Earth bar") ? bars : `${Math.round(metres * 100) / 100} m in all`;
      return { section, rows: list.rows.filter((r) => r.section === section).map((r) => ({ n: r.count, long: r.length, pieces: r.pieces })), ...(foot ? { foot } : {}) };
    });
  // One line a kind of fixing, however many surfaces it goes in.
  const fix = new Map<string, { n: number; at: string[]; why: string }>();
  for (const f of fixingsCount(project)) {
    const r = fix.get(f.one) ?? { n: 0, at: [], why: f.why };
    r.n += f.count;
    r.at.push(f.piece);
    fix.set(f.one, r);
  }
  const fixings = [...fix].map(([what, r]): InvGot => ({ n: String(r.n), what, where: `${r.at.join(", ")}${r.why ? `: ${r.why}` : ""}` }));
  // A label for each device, on the trunking above it (v0.9 E253, one since v0.9 E345; one on it too, v0.9 E950), printed from
  // their own list: by how many each has.
  const labels = deviceLabels(project);
  for (const n of [1, 2]) {
    const its = labels.filter((l) => l.n === n);
    if (its.length) fixings.push({ n: String(its.length * n), what: `device label, ${n} each`, where: "From Schedules, Device labels" });
  }
  const parts = new Map<string, { n: number; row: InvGot; tags: Set<string>; strip?: true }>();
  for (const b of billOfMaterials(project)) {
    if (b.cut || b.plate) continue;
    const unpicked = b.item.includes(UNPICKED);
    // A pan assembly's own fixings aren't counted, as how many it takes is its maker's (v0.9 E242).
    const what = b.item.replace(UNPICKED, "") + (b.own ? ", fixings to suit" : "");
    const maker = [b.maker, b.part].filter(Boolean).join(" ");
    const key = JSON.stringify([what, maker, unpicked]);
    const r = parts.get(key) ?? { n: 0, row: { n: "", what, ...(maker ? { maker } : {}), ...(unpicked ? { unpicked: true as const } : {}) }, tags: new Set<string>(), ...(b.strip ? { strip: true as const } : {}) };
    r.n += b.quantity;
    // Its tags only where there's something to ask about it (v0.9 E933): each part's is on the page that fits it.
    if (b.ask || unpicked) for (const t of b.names) r.tags.add(t);
    parts.set(key, r);
  }
  // A grommet for every cut-out with nothing in it (v0.9 E279, ruled 22 Dec 2026), by its size: one size a line, counted.
  const grommets = new Map<string, number>();
  for (const pg of project.pages)
    for (const it of pg.gaItems ?? []) {
      const said = bareSaid(project, pg, it);
      if (said?.grommet) grommets.set(said.what, (grommets.get(said.what) ?? 0) + 1);
    }
  for (const [what, n] of grommets) parts.set(JSON.stringify(["Grommet", what]), { n, row: { n: "", what }, tags: new Set() });
  // A way cover on each pole of a pan with nothing on it (v0.9 E284): from the bill of materials since its ruling of 22 Dec 2026.
  // A door loom for each door, or leaf of one, with a wired part on it (v0.9 E269): its type and size the builder's.
  const looms = doorLooms(project);
  if (looms.length) parts.set(JSON.stringify(["Door loom"]), { n: looms.length, row: { n: "", what: "Door loom, type and size to suit" }, tags: new Set() });
  const said = (strips: boolean) => [...parts.values()].filter((r) => !!r.strip === strips).map((r): InvGot => ({ ...r.row, n: String(Math.round(r.n * 100) / 100), ...(r.tags.size ? { tags: [...r.tags].sort(natural).join(", ") } : {}) }));
  const place = (r: InvGot) => STRIP_ORDER.findIndex((re) => re.test(r.what)) + 1 || STRIP_ORDER.length + 1;
  return {
    cut,
    fixings,
    parts: said(false).sort((a, b) => natural(a.what, b.what)),
    strips: said(true).sort((a, b) => place(a) - place(b) || natural(a.what, b.what)),
    plates: platesAlike(platesToMake(project)),
  };
}

/** The plates by what they look like (v0.9 E933): those that can't be told apart together, in the order the first comes. */
function platesAlike(plates: readonly PlateToMake[]): InvPlate[] {
  const out = new Map<string, InvPlate>();
  for (const plate of plates) {
    const { w, h, colour, symbol, lines, captions, cutouts, holes } = plate;
    const look = JSON.stringify([w, h, colour.name, symbol, lines, captions, cutouts.map(({ of: _of, ...c }) => c), holes]);
    const r = out.get(look) ?? { n: 0, plate, marks: [] };
    r.n++;
    r.marks.push(plate.tag.replace(/ legend$/, ""));
    out.set(look, r);
  }
  return [...out.values()];
}

// ---------------------------------------------------------------------------
// Its pages

/** What's under a plate's picture: a line of it, its tag in bold (`b`), then its size at `at` mm along; or its words. */
export interface PlateCaption {
  b?: string;
  at: number;
  text: string;
}
/**
 * Its two columns a page (v0.9 E935), mm from the page's left: in each, its tables in the one table's way, what to tick, how
 * many and what it is at the one table's places, and the second thing said of it at `b`; a cut piece's box and its number in
 * a ring at `piece.x`, `piece.a` to a line, `piece.step` apart.
 */
export const INV = { xs: [10, 152], w: 135, b: 85, piece: { x: 38, step: 10.6, a: 9, line: 4.6 }, foot: PACK_BOTTOM - 3.6 } as const;
/** A line of it in its column: a title's and its columns' names' baselines, or the top of a row `tall` mm tall. */
export type InvLine = { x: number; y: number; tall: number } & (
  | { t: "title"; text: string }
  | { t: "head"; cells: [number, string][] }
  | { t: "group"; lines: Span[][] }
  | { t: "cut"; n: number; long: number; pieces: number[][] }
  | { t: "got"; n: string; what: Span[][]; b: Span[][]; quiet?: true }
  | ({ t: "plate"; k: number; under: PlateCaption[] } & InvPlate)
);
type Unplaced = InvLine extends infer L ? (L extends InvLine ? Omit<L, "x" | "y"> : never) : never;
/**
 * A plate's place in its list (v0.9 E933), mm: room at its left for its tick and how many; its picture as large as reads,
 * its smallest words at `read`, no larger than it is nor than `w` × `h`; under it its tag and its size on one line, and what
 * it says where the picture's too small to read it by (under `least`).
 */
export const INV_PLATE = { tick: 6.5, w: 58, h: 20, read: 2.4, least: 1.7, line: 2.8, t: 2.2, across: 3.5, down: 3 } as const;

/** Laid out down two columns on as many pages as it takes: a list carried on has its title and its columns' names again. */
export function inventoryPages(inv: Inventory): InvLine[][] {
  const pages: InvLine[][] = [[]];
  let col = 0;
  /** How far down this column is filled; at its top, nothing on it yet. */
  let y = PACK_TOP;
  let fresh = true;
  const next = () => {
    if (col) pages.push([]);
    [col, y, fresh] = [col ? 0 : 1, PACK_TOP, true];
  };
  const put = (l: Unplaced) => {
    pages.at(-1)!.push({ ...l, x: INV.xs[col], y } as InvLine);
    y += l.tall;
  };
  const over = TABLE.heads + TABLE.rule;
  const heading = (text: string, cells: [number, string][], need: number) => {
    if (!fresh && y + 7 + over + need > INV.foot) next();
    else if (!fresh) y += 7;
    put({ t: "title", tall: TABLE.heads, text });
    put({ t: "head", tall: TABLE.rule, cells });
    fresh = false;
  };
  /** A table of these, carried on where it won't all go in this column: a group's heading goes with its first row, and is said again over the rest. */
  const table = (title: string, cells: [number, string][], rows: { group?: Unplaced; line: Unplaced }[]) => {
    if (!rows.length) return;
    rows.forEach((r, i) => {
      const over = r.group && r.group !== rows[i - 1]?.group ? r.group : undefined;
      const need = r.line.tall + (over?.tall ?? 0);
      if (!i) heading(title, cells, need);
      else if (y + need > INV.foot) {
        next();
        heading(`${title} (continued)`, cells, r.line.tall + (r.group?.tall ?? 0));
        if (r.group) put(r.group);
        put(r.line);
        return;
      }
      if (over) put(over);
      put(r.line);
    });
  };
  const qty: [number, string] = [TABLE.mark - textWidth("Qty", PACK_T) / 2, "Qty"];
  table(
    "Cut to length",
    [qty, [TABLE.what, "Length"], [INV.piece.x, "Cut: tick each piece by its number"]],
    inv.cut.flatMap((s) => {
      const lines = wrapSpans(headed(s.foot ? `${s.section}: ${s.foot}` : s.section), INV.w - 2);
      const group: Unplaced = { t: "group", tall: rowTall(lines.length) + 0.6, lines };
      return s.rows.map((r) => {
        const pieces = Array.from({ length: Math.ceil(r.pieces.length / INV.piece.a) }, (_, k) => r.pieces.slice(k * INV.piece.a, (k + 1) * INV.piece.a));
        return { group, line: { t: "cut" as const, tall: TABLE.row + (pieces.length - 1) * INV.piece.line, n: r.n, long: r.long, pieces } };
      });
    }),
  );
  const got = (title: string, what: string, b: string, rows: InvGot[], says: (r: InvGot) => string) =>
    table(
      title,
      [[0, "Got"], qty, [TABLE.what, what], [INV.b, b]],
      rows.map((r) => {
        const whats = wrapSpans(plain(r.what), INV.b - TABLE.what - 1.2);
        // Which they are only where something's not said (v0.9 E933), to ask about.
        const bs = [says(r), r.tags ? `ask about ${r.tags}` : ""].filter(Boolean).flatMap((w) => wrapSpans(plain(w), INV.w - INV.b - 0.5));
        return { line: { t: "got" as const, tall: rowTall(Math.max(whats.length, bs.length)), n: r.n, what: whats, b: bs, ...(r.unpicked ? { quiet: true as const } : {}) } };
      }),
    );
  got("Fixings", "What", "Where", inv.fixings, (r) => r.where ?? "");
  got("Parts to fit", "What", "Maker and part number", inv.parts, (r) => (r.unpicked ? "no device picked" : (r.maker ?? "")));
  got("Terminal strips", "What", "Part number", inv.strips, (r) => r.maker ?? "");
  // The plates last, as they're pictures (v0.9 E933): one of each along rows as full as they'll go.
  const { t, tick, across, line, down } = INV_PLATE;
  const cells = inv.plates.map((p) => {
    const words = [...p.plate.lines, ...p.plate.captions];
    const least = Math.min(...words.map((l) => l.mm));
    const k = Math.min(1, INV_PLATE.w / p.plate.w, INV_PLATE.h / p.plate.h, words.length ? INV_PLATE.read / least : 1);
    const size = `${p.plate.w} × ${p.plate.h}`;
    const marks = wrapWords(p.marks.join(", "), Math.max(p.plate.w * k - textWidth(size, t) - 2, 16), t);
    const after = textWidth(marks.at(-1)!, t) * 1.08 + 1.6;
    const said = words.length && least * k < INV_PLATE.least ? wrapWords(words.map((l) => l.text).join(" / "), Math.max(p.plate.w * k, 30), t) : [];
    const under: PlateCaption[] = [...marks.map((b, i) => (i === marks.length - 1 ? { b, at: after, text: size } : { b, at: 0, text: "" })), ...said.map((text) => ({ at: 0, text }))];
    const wide = Math.max(p.plate.w * k, ...under.map((u) => (u.b && !u.text ? textWidth(u.b, t) * 1.08 : u.at + textWidth(u.text, t))));
    return { ...p, k, under, w: tick + wide + across, h: p.plate.h * k + under.length * line + 0.6 + down };
  });
  const head: [number, string][] = [[0, "Got"], [tick, "As each looks, with its tag and its size, mm"]];
  for (let i = 0; i < cells.length; ) {
    let n = i;
    for (let w = 0; n < cells.length && (n === i || w + cells[n]!.w - across <= INV.w); n++) w += cells[n]!.w;
    const row = cells.slice(i, n);
    const tall = Math.max(...row.map((c) => c.h));
    if (!i) heading("Label plates", head, tall + 2);
    else if (y + tall - down > INV.foot) {
      next();
      heading("Label plates (continued)", head, tall + 2);
    }
    if (pages.at(-1)!.at(-1)!.t === "head") y += 2;
    let x = 0;
    for (const { w, h: _h, ...c } of row) {
      pages.at(-1)!.push({ t: "plate", ...c, x: INV.xs[col]! + x, y, tall });
      x += w;
    }
    y += tall;
    i = n;
  }
  return pages;
}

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
import { PACK_BOTTOM, PACK_LINE, wrapWords } from "./packpages";
import { doorLooms } from "./packend";
import { platesToMake, type PlateToMake } from "./platemake";
import { PLATES_TOP } from "./platesheet";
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
  // A label for each device, on the trunking above it (v0.9 E253, one since v0.9 E345), printed from their own list.
  const labels = deviceLabels(project);
  if (labels.length) fixings.push({ n: String(labels.reduce((a, l) => a + l.n, 0)), what: "device label, 1 each", where: "From Schedules, Device labels" });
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
/** Its columns, mm from the page's left. */
export const INV = { x: 10, r: 287, long: { head: 70, n: 77.5, at: 81 }, piece: { x: 128, step: 13.4, a: 11 }, got: { n: 23, by: 24, what: 28.5, b: 120, c: 185 } } as const;
/** A line of it, its baseline `y` mm down the page. */
export type InvLine = { y: number } & (
  | { t: "title"; text: string }
  | { t: "head"; cells: [number, string][] }
  | { t: "cut"; section?: string; n: number; long: number; pieces: number[][] }
  | { t: "total"; text: string }
  | { t: "rule" }
  | { t: "got"; n: string; what: string[]; b: string[]; c: string[]; quiet?: true }
  | ({ t: "plate"; x: number; k: number; under: PlateCaption[] } & InvPlate)
);
/**
 * A plate's place in its list (v0.9 E933), mm: room at its left for its tick and how many; its picture as large as reads,
 * its smallest words at `read`, no larger than it is nor than `w` × `h`; under it its tag and its size on one line, and what
 * it says where the picture's too small to read it by (under `least`).
 */
export const INV_PLATE = { tick: 6.5, w: 62, h: 20, read: 2.4, least: 1.7, line: 2.8, t: 2.2, across: 3.5, down: 3 } as const;
const CUT_ROW = 6.2;
const GOT_ROW = 4.7;

/** Laid out down as many pages as it takes: a list carried on has its heading and its columns' names again. */
export function inventoryPages(inv: Inventory): InvLine[][] {
  const pages: InvLine[][] = [[]];
  let y: number = PLATES_TOP;
  const fresh = () => {
    pages.push([]);
    y = PLATES_TOP;
  };
  const put = (l: InvLine extends infer L ? (L extends { y: number } ? Omit<L, "y"> : never) : never, at: number) => pages.at(-1)!.push({ ...l, y: at } as InvLine);
  const heading = (text: string, cells: [number, string][], need: number, more = false) => {
    if (pages.at(-1)!.length && y + 14 + need > PACK_BOTTOM) fresh();
    else if (pages.at(-1)!.length) y += 5;
    put({ t: "title", text: more ? `${text} (continued)` : text }, y + 0.6 * PACK_LINE);
    put({ t: "head", cells }, y + 7.2);
    y += 13;
  };
  const cutHead: [number, string][] = [[INV.x, "Section"], [INV.long.head, "How many, and how long"], [INV.piece.x, "Cut: tick each piece by its number"]];
  if (inv.cut.length) heading("Cut to length", cutHead, CUT_ROW);
  for (const s of inv.cut) {
    s.rows.forEach((r, i) => {
      const lines = Array.from({ length: Math.ceil(r.pieces.length / INV.piece.a) }, (_, k) => r.pieces.slice(k * INV.piece.a, (k + 1) * INV.piece.a));
      const tall = CUT_ROW + (lines.length - 1) * 5 + (i === s.rows.length - 1 && s.foot ? 5 : 0);
      const broke = y + tall > PACK_BOTTOM;
      if (broke) {
        fresh();
        heading("Cut to length", cutHead, CUT_ROW, true);
      }
      put({ t: "cut", ...(i && !broke ? {} : { section: s.section }), n: r.n, long: r.long, pieces: lines }, y);
      y += CUT_ROW + (lines.length - 1) * 5;
    });
    if (s.foot) {
      put({ t: "total", text: s.foot }, y - 0.8);
      y += 4.4;
    }
    put({ t: "rule" }, y - 3.6);
    y += 2.4;
  }
  const got = (title: string, cells: [number, string][], rows: InvGot[], b: (r: InvGot) => string, c: (r: InvGot) => string) => {
    if (!rows.length) return;
    heading(title, cells, GOT_ROW);
    for (const r of rows) {
      const what = wrapWords(r.what, INV.got.b - INV.got.what - 3);
      const bs = wrapWords(b(r), (c(r) ? INV.got.c : INV.r) - INV.got.b - 3);
      const cs = wrapWords(c(r), INV.r - INV.got.c);
      const tall = GOT_ROW + (Math.max(what.length, bs.length, cs.length) - 1) * PACK_LINE;
      if (y + tall - GOT_ROW > PACK_BOTTOM) {
        fresh();
        heading(title, cells, GOT_ROW, true);
      }
      put({ t: "got", n: r.n, what, b: bs, c: cs, ...(r.unpicked ? { quiet: true as const } : {}) }, y);
      y += tall;
    }
  };
  // Which they are only where something's not said (v0.9 E933), to ask about.
  const ask: [number, string] = [INV.got.c, "Ask about"];
  // The plates, a picture of each along rows as full as they'll go (v0.9 E933).
  const plates = () => {
    const { t, tick, across, line, down } = INV_PLATE;
    const head: [number, string][] = [[INV.x, "Got"], [INV.x + tick, "As each looks; under it the tag it goes by, and its size in mm"]];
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
    if (!cells.length) return;
    heading("Label plates", head, cells[0]!.h);
    y -= 2;
    for (let i = 0; i < cells.length; ) {
      let n = i;
      for (let x: number = INV.x; n < cells.length && (n === i || x + cells[n]!.w - across <= INV.r); n++) x += cells[n]!.w;
      const row = cells.slice(i, n);
      const tall = Math.max(...row.map((c) => c.h));
      if (y + tall - down > PACK_BOTTOM) {
        fresh();
        heading("Label plates", head, tall, true);
        y -= 2;
      }
      let x: number = INV.x;
      for (const { w, h: _h, ...c } of row) {
        put({ t: "plate", x, ...c }, y);
        x += w;
      }
      y += tall;
      i = n;
    }
    y += 2;
  };
  got("Fixings", [[INV.x, "Got"], [INV.got.what, "What"], [INV.got.b, "Where"]], inv.fixings, (r) => r.where ?? "", () => "");
  got("Parts to fit", [[INV.x, "Got"], [INV.got.what, "Part"], [INV.got.b, "Maker and part number"], ask], inv.parts, (r) => (r.unpicked ? "no device picked" : (r.maker ?? "")), (r) => r.tags ?? "");
  got("Terminal strips", [[INV.x, "Got"], [INV.got.what, "Part"], [INV.got.b, "Part number"], ask], inv.strips, (r) => r.maker ?? "", (r) => r.tags ?? "");
  // Last, as they're pictures (v0.9 E933).
  plates();
  // No column of what to ask about over a list with nothing in it, on each page of it.
  return pages.map((ls) =>
    ls.map((l, i) => {
      if (l.t !== "head" || !l.cells.includes(ask)) return l;
      const end = ls.findIndex((m, j) => j > i && m.t === "title");
      const any = ls.slice(i, end < 0 ? undefined : end).some((m) => m.t === "got" && m.c.some(Boolean));
      return any ? l : { ...l, cells: l.cells.filter((c) => c !== ask) };
    }),
  );
}

/**
 * The build pack's one list at its front (v0.9 E235): what to cut, the fixings, the parts and the terminal strips' (v0.9
 * E911), how many first and a box to tick by each. What's in it (`inventory`), and where each line goes on its pages (`inventoryPages`): the print only draws
 * it. Nothing is on it twice: rail, trunking and earth bars are cut, so they aren't parts; a part on two surfaces, or by
 * two devices that read alike, is one line.
 */
import { fixingsCount } from "./buildpack";
import { deviceLabels } from "./devicelabels";
import { gaItemDevice, gaItemName, gaWords, ovalRound } from "./ga";
import { bareCutout } from "./forshow";
import type { Project } from "./model";
import { PACK_LINE, wrapWords } from "./packpages";
import { doorLooms } from "./packend";
import { PLATES_BOTTOM, PLATES_TOP } from "./platesheet";
import { billOfMaterials, cutList, cutPieces, natural } from "./schedules";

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
  tags?: string;
}
interface Inventory {
  cut: InvSection[];
  fixings: InvGot[];
  parts: InvGot[];
  /** The terminal strips' own (v0.9 E911), apart from what's fitted beside them, in the order they're picked up. */
  strips: InvGot[];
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
    if (b.cut) continue;
    const unpicked = b.item.includes(UNPICKED);
    // A pan assembly's own fixings aren't counted, as how many it takes is its maker's (v0.9 E242).
    const what = b.item.replace(UNPICKED, "") + (b.own ? ", fixings to suit" : "");
    const maker = [b.maker, b.part].filter(Boolean).join(" ");
    const key = JSON.stringify([what, maker, unpicked]);
    const r = parts.get(key) ?? { n: 0, row: { n: "", what, ...(maker ? { maker } : {}), ...(unpicked ? { unpicked: true as const } : {}) }, tags: new Set<string>(), ...(b.strip ? { strip: true as const } : {}) };
    r.n += b.quantity;
    for (const t of b.names) r.tags.add(t);
    parts.set(key, r);
  }
  // A grommet for every cut-out with nothing in it (v0.9 E279, ruled 22 Dec 2026), generic, by its size: a round one's
  // diameter; an oval's or a rectangle's size, then the length round it, as strip is bought by the metre. One size a line,
  // counted. A round one in a side, the top or the bottom is a cable gland's, so none.
  const grommets = new Map<string, { n: number; tags: Set<string> }>();
  for (const pg of project.pages)
    for (const it of pg.gaItems ?? []) {
      const c = bareCutout(project, it);
      if (!c) continue;
      const v = pg.ga?.view;
      if ("d" in c && (v === "top" || v === "bottom" || v === "side-left" || v === "side-right")) continue;
      const metres = (mm: number) => `${(Math.ceil(mm) / 1000).toFixed(2)} m`;
      const what = "d" in c ? `Grommet, Ø${c.d}` : c.oval ? `Grommet, ${c.w} × ${c.h} oval, ${metres(ovalRound(c.w, c.h))}` : `Grommet, ${c.w} × ${c.h}, ${metres(2 * (c.w + c.h))}`;
      const r = grommets.get(what) ?? { n: 0, tags: new Set<string>() };
      r.n++;
      const name = gaItemName(project, it) || gaWords(project, it.text);
      if (name) r.tags.add(name);
      grommets.set(what, r);
    }
  for (const [what, r] of grommets) parts.set(JSON.stringify(["Grommet", what]), { n: r.n, row: { n: "", what }, tags: r.tags });
  // A way cover on each pole of a pan with nothing on it (v0.9 E284): from the bill of materials since its ruling of 22 Dec 2026.
  // A door loom for each door, or leaf of one, with a wired part on it (v0.9 E269): its type and size the builder's.
  const looms = doorLooms(project);
  if (looms.length) parts.set(JSON.stringify(["Door loom"]), { n: looms.length, row: { n: "", what: "Door loom, type and size to suit" }, tags: new Set(looms) });
  const said = (strips: boolean) => [...parts.values()].filter((r) => !!r.strip === strips).map((r): InvGot => ({ ...r.row, n: String(Math.round(r.n * 100) / 100), tags: [...r.tags].sort(natural).join("  ") }));
  const place = (r: InvGot) => STRIP_ORDER.findIndex((re) => re.test(r.what)) + 1 || STRIP_ORDER.length + 1;
  return {
    cut,
    fixings,
    parts: said(false).sort((a, b) => natural(a.what, b.what)),
    strips: said(true).sort((a, b) => place(a) - place(b) || natural(a.what, b.what)),
  };
}

// ---------------------------------------------------------------------------
// Its pages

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
);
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
    if (pages.at(-1)!.length && y + 14 + need > PLATES_BOTTOM) fresh();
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
      const broke = y + tall > PLATES_BOTTOM;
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
      if (y + tall - GOT_ROW > PLATES_BOTTOM) {
        fresh();
        heading(title, cells, GOT_ROW, true);
      }
      put({ t: "got", n: r.n, what, b: bs, c: cs, ...(r.unpicked ? { quiet: true as const } : {}) }, y);
      y += tall;
    }
  };
  got("Fixings", [[INV.x, "Got"], [INV.got.what, "What"], [INV.got.b, "Where"]], inv.fixings, (r) => r.where ?? "", () => "");
  got("Parts to fit", [[INV.x, "Got"], [INV.got.what, "Part"], [INV.got.b, "Maker and part number"], [INV.got.c, "Tags"]], inv.parts, (r) => (r.unpicked ? "no device picked" : (r.maker ?? "")), (r) => r.tags ?? "");
  got("Terminal strips", [[INV.x, "Got"], [INV.got.what, "Part"], [INV.got.b, "Part number"], [INV.got.c, "Strips, or a fuse's terminals"]], inv.strips, (r) => r.maker ?? "", (r) => r.tags ?? "");
  return pages;
}

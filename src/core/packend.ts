/**
 * The end of the build pack: *Put together* (v0.9 E254), its step after the last thing's fitted. What's ticked there and
 * where each line goes down its pages; the print only draws it. It says what's bonded to what and never how: no size, crimp
 * or stud, which are the builder's, and nothing here is on the schematic.
 */
import { glandSide } from "./forshow";
import { doorOwner, doorPanes, gaSize, panelFront, plateCell } from "./ga";
import { FINISHING_PARTS, type GaItem, type GlandSide, type Project } from "./model";
import { PACK_ROW, piecesOf } from "./buildpack";
import { PACK_LINE, PACK_T, wrapWords } from "./packpages";
import { PLATES_BOTTOM, PLATES_TOP } from "./platesheet";

/** A piece of steel by its name in a line: *Door*, *Door, leaf 1*, *Door C1:R2*, *Backplate C1*. */
const said = (name: string) => name.replace(/: Leaf (\d+)$/, ", leaf $1").replace(/: (?=C\d)/, " ");

/**
 * Whether a part on a door is wired (v0.9 E269): a part of the schematic, or a module, through it or inside it. An
 * isolator's handle isn't, as it works its body behind the door, nor is a plate or a generic part, which have no wires.
 */
const wiredPart = (it: GaItem) => it.kind === "device" && it.part !== "handle" && (!!it.refs?.length || !!it.module);

/**
 * The doors that take a door loom (v0.9 E269): each door, or leaf of one, with a wired part on it, at its front or inside
 * it (from inside, mirrored to the front's), by its name as a line says it. A door with nothing wired on it has none.
 * Ferrule doesn't size a loom or pick its type, nor draw it: the builder's.
 */
export function doorLooms(project: Project): string[] {
  const out: string[] = [];
  for (const pc of piecesOf(project)) {
    if (pc.kind !== "door" || !pc.cell) continue;
    const cell = pc.cell;
    const W = pc.page.ga!.enclosure.w;
    const inCell = (x: number, y: number) => x >= cell.x && x < cell.x + cell.w && y >= cell.y && y < cell.y + cell.h;
    const front = (pc.page.gaItems ?? []).some((it) => wiredPart(it) && pc.holds(it));
    const inside = project.pages
      .filter((p) => p.ga?.view === "door-back" && doorOwner(project, p) === pc.page)
      .some((p) => (p.gaItems ?? []).some((it) => wiredPart(it) && inCell(W - it.x - it.w / 2, it.y + it.h / 2)));
    if (front || inside) out.push(said(pc.name));
  }
  return out;
}

/** What goes into the enclosure, the doors' looms (v0.9 E269), and what's bonded to what, for a panel with these plates and doors. */
export function togetherList(project: Project, steel: readonly { kind: string; name: string }[]): { into: string[]; looms: string[]; bonds: [string, string][] } {
  const plates = steel.filter((s) => s.kind === "plate").map((s) => said(s.name));
  const doors = steel.filter((s) => s.kind === "door").map((s) => said(s.name));
  const walls = [...new Set(project.pages.filter((p) => p.ga?.view === "wall").map((p) => (p.title || "Internal wall").replace(/: .*$/, "")))];
  const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  // A line to tick a door: named where the panel has more than one (v0.9 E269).
  const loom = "door loom fixed both sides of the hinge; the door opens fully without pulling it and shuts without pinching it";
  const looms = doorLooms(project).map((n) => (doors.length > 1 ? `${n}: ${loom}` : loom.charAt(0).toUpperCase() + loom.slice(1)));
  return {
    into: [...plates.map((n) => `${n} in`), ...doors.map((n) => `${n} on`)],
    looms,
    bonds: [
      ...doors.map((n): [string, string] => [n, "the enclosure"]),
      ["Gland plates, every one", "the enclosure"],
      // As some enclosures' come off, and an internal wall may (v0.9 E150).
      ...["Left side", "Right side", "Top", "Back", ...walls].map((n): [string, string] => [`${n}, if it comes off`, "the enclosure"]),
      // The enclosure to each backplate, which ties the rest to the incoming earth.
      ...(plates.length > 1 ? plates.map((n): [string, string] => ["Enclosure", low(n)]) : [["Enclosure", "the backplate"] as [string, string]]),
      [plates.length > 1 ? "The backplate the supply comes to" : "Backplate", "the incoming earth"],
    ],
  };
}

/** Its columns, mm from the page's left, and its rows' pitch. */
export const TOGETHER = { x: 10, na: 22, what: 36, to: 100, r: 196, row: 6.6, pic: { x: 210, y: 48, w: 72, h: 74 } } as const;
export type TogetherLine = { y: number } & (
  | { t: "sub"; text: string }
  /** A row, its words carried on to lines under it (`more`) where they're too long for one. */
  | { t: "row"; what: string; more?: string[]; to?: string; na?: true }
  | { t: "foot"; text: string }
  | { t: "guide"; box: LoomGuide }
);

/**
 * *Choosing a door loom* (v0.9 E269), guidance and no more, as the pack says what's to be done and leaves how to the
 * builder: a point by what it's about. The size is a rule of thumb, not from a standard.
 */
export const LOOM_GUIDE: readonly (readonly [string, string])[] = [
  ["Spiral wrap:", "a wire can leave it anywhere, and one can be added later."],
  ["Braided sleeve:", "neater, but harder to add a wire to."],
  ["Flexible conduit:", "the best protection, but stiffer, with a fitting at each end."],
  ["Size:", "the bundle's diameter is about 1.2 × √(number of wires) × a wire's outside diameter. In 3 mm wire, 10 wires come to about 11 mm, 20 to 16, 30 to 20 and 50 to 25. Allow some spare."],
  ["Wire:", "flexible only, with no joints where it bends. The door's earth bond is separate from it."],
];
/** The box, mm: at the right of the page, under the picture on the first page (its foot at most 125 mm down) or at its top. */
export const GUIDE = { x: 210, r: 287, pad: 3, head: 6, gap: 1.4, under: 132 } as const;
/** The box where it's drawn: its top and height, and its lines, a point's first starting with what it's about, in bold. */
export interface LoomGuide {
  y: number;
  h: number;
  lines: { y: number; lead?: string; text: string }[];
}
export function loomGuide(top: number): LoomGuide {
  const w = GUIDE.r - GUIDE.x - 2 * GUIDE.pad;
  const lines: LoomGuide["lines"] = [];
  let y = top + GUIDE.pad + GUIDE.head + PACK_T;
  for (const [lead, text] of LOOM_GUIDE) {
    // Bold is a little wider than the measure: kept clear of the box's edge. A figure stays on its line with its unit.
    const words = wrapWords(`${lead} ${text.replace(/(\d) mm\b/g, "$1\u0001mm")}`, w - 2).map((l) => l.replaceAll("\u0001", " "));
    words.forEach((l, i) => lines.push({ y: y + i * PACK_LINE, ...(i ? { text: l } : { lead, text: l.slice(lead.length).trimStart() }) }));
    y += words.length * PACK_LINE + GUIDE.gap;
  }
  return { y: top, h: y - GUIDE.gap - PACK_LINE + GUIDE.pad + 1 - top, lines };
}

/** Down as many pages as it takes: a list carried on has its heading again. The looms' box once, on their first page. */
export function togetherPages(list: { into: string[]; looms?: string[]; bonds: [string, string][] }): TogetherLine[][] {
  const pages: TogetherLine[][] = [[]];
  let y = PLATES_TOP + PACK_ROW.head + 4;
  const part = (text: string, rows: { what: string; to?: string; na?: true }[]) => {
    if (!rows.length) return;
    const head = () => {
      pages.at(-1)!.push({ t: "sub", text, y });
      y += TOGETHER.row;
    };
    const fresh = () => {
      pages.push([]);
      y = PLATES_TOP + PACK_ROW.head + 4;
    };
    if (y + 2 * TOGETHER.row > PLATES_BOTTOM - 8) fresh();
    head();
    for (const r of rows) {
      const [what, ...more] = wrapWords(r.what, (r.to ? TOGETHER.to : TOGETHER.r) - TOGETHER.what - 2);
      if (y + more.length * PACK_LINE > PLATES_BOTTOM - 8) {
        fresh();
        head();
      }
      pages.at(-1)!.push({ t: "row", ...r, what: what ?? r.what, ...(more.length ? { more } : {}), y });
      y += TOGETHER.row + more.length * PACK_LINE;
    }
    y += 3.4;
  };
  part("Into the enclosure", list.into.map((what) => ({ what })));
  const looms = list.looms ?? [];
  part(looms.length > 1 ? "Door looms" : "Door loom", looms.map((what) => ({ what })));
  if (looms.length) {
    // Beside the looms' lines, on the page they start on: under the picture on the first page.
    const on = pages.findIndex((pg) => pg.some((l) => l.t === "sub" && l.text.startsWith("Door loom")));
    pages[on]!.push({ t: "guide", y: 0, box: loomGuide(on ? TOGETHER.pic.y : GUIDE.under) });
  }
  part("Bonding", list.bonds.map(([what, to]) => ({ what, to, na: true as const })));
  pages.at(-1)!.push({ t: "foot", text: "Sized to suit the panel. None of this is on the schematic.", y: y - 2 });
  return pages;
}

/** The small picture beside it: the enclosure from the front with its plates, the doors it has at either side, and the bonds. */
export interface BondPicture {
  w: number;
  h: number;
  plates: { x: number; y: number; w: number; h: number; name: string }[];
  /** Which sides a door's hinged at. */
  hinges: ("left" | "right")[];
  /** Which its gland plates are on, as the 3D view has them (v0.9 E259). */
  glands: GlandSide;
}
export function bondPicture(project: Project): BondPicture {
  const front = panelFront(project);
  const plates = project.pages.filter((p) => p.ga?.view === "backplate");
  const size = project.panel ?? (front ? gaSize(project, front) : plates[0] ? plates[0].ga!.enclosure : { w: 600, h: 800 });
  return {
    w: size.w,
    h: size.h,
    plates: plates.map((p) => ({ ...plateCell(p), name: (p.title || "Backplate").toUpperCase() })),
    hinges: front ? [...new Set(doorPanes(front).map((d) => d.hinge))].sort() : [],
    glands: glandSide(project),
  };
}

// ---------------------------------------------------------------------------
// Finish and sign off (v0.9 E256)

/** The last page: the checks in a column at the left; what was built otherwise, who signs, and which pack it is, at the right, mm. */
export const FINISH = { x: 10, what: 20, r: 138, row: 6.4, right: { x: 152, r: 287 }, lines: 7, sign: [[0, 52], [56, 44], [104, 31]] } as const;
export type FinishLine = { y: number } & ({ t: "sub"; text: string } | { t: "row"; words: string[] });

/** The project's finishing checks, a part at a time, down as many pages as they take. */
export function finishPages(project: Project): FinishLine[][] {
  const pages: FinishLine[][] = [[]];
  const top = PLATES_TOP + 7;
  let y: number = top;
  for (const [k, text] of FINISHING_PARTS) {
    const lines = project.finishingChecks[k].map((l) => wrapWords(l, FINISH.r - FINISH.what));
    if (!lines.length) continue;
    const tall = (words: string[]) => FINISH.row + (words.length - 1) * PACK_LINE;
    if (y + FINISH.row + tall(lines[0]!) > PLATES_BOTTOM) {
      pages.push([]);
      y = top;
    }
    pages.at(-1)!.push({ t: "sub", text, y });
    y += FINISH.row;
    for (const words of lines) {
      if (y + tall(words) - FINISH.row > PLATES_BOTTOM - 3) {
        pages.push([{ t: "sub", text: `${text} (continued)`, y: top }]);
        y = top + FINISH.row;
      }
      pages.at(-1)!.push({ t: "row", words, y });
      y += tall(words);
    }
    y += 2.6;
  }
  return pages;
}

/** Which pack this is, in words, so a signed page can't be taken for another panel's: the panel, its revision, its serial number, the day it was exported. */
export function thisPack(details: { label: string; value: string }[]): string {
  const of = (label: string) => details.find((d) => d.label === label)?.value;
  const rev = of("Revision");
  const serial = of("Serial no.");
  return [of("Panel") ?? of("Project"), rev && `revision ${rev}`, serial && `serial no. ${serial}`, `exported ${of("Date exported")}`].filter(Boolean).join(", ");
}

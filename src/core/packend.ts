/**
 * The end of the build pack: *Put together* (v0.9 E254), its step after the last thing's fitted. What's ticked there and
 * where each line goes down its pages; the print only draws it. It says what's bonded to what and never how: no size, crimp
 * or stud, which are the builder's, and nothing here is on the schematic.
 */
import { glandSide } from "./forshow";
import { doorOwner, doorPanes, gaSize, panelFront, plateCell } from "./ga";
import { FINISHING_PARTS, type GaItem, type GlandSide, type Project } from "./model";
import { piecesOf } from "./buildpack";
import { PACK_BOTTOM, PACK_TOP, wrapWords } from "./packpages";
import { rowTall, TABLE } from "./packtable";
import { billOfMaterials } from "./schedules";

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
  // Its spare fuses (v0.9 E943), so what's supplied with the panel is in it when it goes.
  const spares = billOfMaterials(project).flatMap((r) => (/^Fuse, .*, spare$/.test(r.item) ? [`${r.quantity} × ${r.item.replace(/^.* mm, (.*), spare$/, "$1")}`] : []));
  return {
    into: [...plates.map((n) => `${n} in`), ...doors.map((n) => `${n} on`), ...(spares.length ? [`Spare fuses in: ${spares.join(", ")}`] : [])],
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

/** Its columns, mm from the page's left, in the one table's places (v0.9 E935), *N/A* where a mark is; and its picture. */
export const TOGETHER = { x: 10, na: TABLE.mark, what: TABLE.what, to: 85, w: 135, pic: { x: 165, y: 44, w: 105, h: 108 } } as const;
/** A line of it, its top `y` mm down the page and how tall it is. */
export type TogetherLine = { y: number; tall: number } & (
  | { t: "sub"; text: string }
  | { t: "row"; what: string[]; to?: string; na?: true }
  | { t: "foot"; text: string }
);
/** Where a page's first row goes, under its columns' names. */
const FIRST = PACK_TOP + TABLE.heads + TABLE.rule;
/** How far down a page they go. */
const FOOT = PACK_BOTTOM - 4;


/** Down as many pages as it takes: a list carried on has its heading again. The looms' box once, on their first page. */
export function togetherPages(list: { into: string[]; looms?: string[]; bonds: [string, string][] }): TogetherLine[][] {
  const pages: TogetherLine[][] = [[]];
  let y = FIRST;
  const put = (l: Omit<Extract<TogetherLine, { t: "sub" }>, "y"> | Omit<Extract<TogetherLine, { t: "row" }>, "y"> | Omit<Extract<TogetherLine, { t: "foot" }>, "y">) => {
    pages.at(-1)!.push({ ...l, y });
    y += l.tall;
  };
  const part = (text: string, rows: { what: string; to?: string; na?: true }[]) => {
    rows.forEach((r, i) => {
      const what = wrapWords(r.what, (r.to ? TOGETHER.to : TOGETHER.w) - TOGETHER.what - 1.5);
      const row = { ...r, t: "row" as const, what, tall: rowTall(what.length) };
      const over = y + row.tall + (i ? 0 : TABLE.row + 0.6) > FOOT;
      if (over) {
        pages.push([]);
        y = FIRST;
      }
      if (!i || over) put({ t: "sub", tall: TABLE.row + 0.6, text: i ? `${text} (continued)` : text });
      put(row);
    });
  };
  part("Into the enclosure", list.into.map((what) => ({ what })));
  const looms = list.looms ?? [];
  part(looms.length > 1 ? "Door looms" : "Door loom", looms.map((what) => ({ what })));
  // No *Choosing a door loom* box since v0.9 E269's ruling of 22 Dec 2026: the loom's a line item, its type the builder's.
  part("Bonding", list.bonds.map(([what, to]) => ({ what, to, na: true as const })));
  put({ t: "foot", tall: TABLE.row, text: "Sized to suit the panel. None of this is on the schematic." });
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
export const FINISH = { x: 10, what: TABLE.what, w: 135, right: { x: 152, r: 287 }, lines: 7, sign: [[0, 52], [56, 44], [104, 31]] } as const;
/** A line of it, its top `y` mm down the page and how tall it is. */
export type FinishLine = { y: number; tall: number } & ({ t: "sub"; text: string } | { t: "row"; words: string[] });

/** The project's finishing checks, a part at a time, down as many pages as they take. */
export function finishPages(project: Project): FinishLine[][] {
  const pages: FinishLine[][] = [[]];
  let y = FIRST;
  const sub = TABLE.row + 0.6;
  for (const [k, text] of FINISHING_PARTS)
    project.finishingChecks[k].map((l) => wrapWords(l, FINISH.w - FINISH.what - 1)).forEach((words, i) => {
      const tall = rowTall(words.length);
      const over = y + tall + (i ? 0 : sub) > FOOT;
      if (over) {
        pages.push([]);
        y = FIRST;
      }
      if (!i || over) {
        pages.at(-1)!.push({ t: "sub", text: i ? `${text} (continued)` : text, y, tall: sub });
        y += sub;
      }
      pages.at(-1)!.push({ t: "row", words, y, tall });
      y += tall;
    });
  return pages;
}

/** Which pack this is, in words, so a signed page can't be taken for another panel's: the panel, its revision, its serial number, the day it was exported. */
export function thisPack(details: { label: string; value: string }[]): string {
  const of = (label: string) => details.find((d) => d.label === label)?.value;
  const rev = of("Revision");
  const serial = of("Serial no.");
  return [of("Panel") ?? of("Project"), rev && `revision ${rev}`, serial && `serial no. ${serial}`, `exported ${of("Date exported")}`].filter(Boolean).join(", ");
}

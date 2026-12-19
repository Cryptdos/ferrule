/**
 * The end of the build pack: *Put together* (v0.9 E254), its step after the last thing's fitted. What's ticked there and
 * where each line goes down its pages; the print only draws it. It says what's bonded to what and never how: no size, crimp
 * or stud, which are the builder's, and nothing here is on the schematic.
 */
import { doorPanes, gaSize, panelFront, plateCell } from "./ga";
import type { Project } from "./model";
import { PACK_ROW } from "./buildpack";
import { PLATES_BOTTOM, PLATES_TOP } from "./platesheet";

/** A piece of steel by its name in a line: *Door*, *Door, leaf 1*, *Door C1:R2*, *Backplate C1*. */
const said = (name: string) => name.replace(/: Leaf (\d+)$/, ", leaf $1").replace(/: (?=C\d)/, " ");

/** What goes into the enclosure, and what's bonded to what, for a panel with these plates and doors. */
export function togetherList(project: Project, steel: readonly { kind: string; name: string }[]): { into: string[]; bonds: [string, string][] } {
  const plates = steel.filter((s) => s.kind === "plate").map((s) => said(s.name));
  const doors = steel.filter((s) => s.kind === "door").map((s) => said(s.name));
  const walls = [...new Set(project.pages.filter((p) => p.ga?.view === "wall").map((p) => (p.title || "Internal wall").replace(/: .*$/, "")))];
  const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  return {
    into: [...plates.map((n) => `${n} in`), ...doors.map((n) => `${n} on`)],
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
export type TogetherLine = { y: number } & ({ t: "sub"; text: string } | { t: "row"; what: string; to?: string; na?: true } | { t: "foot"; text: string });

/** Down as many pages as it takes: a list carried on has its heading again. */
export function togetherPages(list: { into: string[]; bonds: [string, string][] }): TogetherLine[][] {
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
      if (y > PLATES_BOTTOM - 8) {
        fresh();
        head();
      }
      pages.at(-1)!.push({ t: "row", ...r, y });
      y += TOGETHER.row;
    }
    y += 3.4;
  };
  part("Into the enclosure", list.into.map((what) => ({ what })));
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
  };
}

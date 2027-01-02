/**
 * The panel's data and build notes as one grid (v0.9 E537, as drafted): a row each, its name, its one value and two ticks,
 * *Build notes* and *Panel data*, each saying which table on a sheet shows it, so the two never say different things (two
 * pages before, each its own values, v0.9 E14). What each cell says, what a value offers, and a cell set: the rows that
 * are the panel's own settings (v0.9 E457, E488) set the panel, as their controls did; the rest are typed.
 */
import { glandSide } from "./forshow";
import { BACKPLATE_OFF, type GlandSide, type Project } from "./model";
import { OpError, setCanopy, setGlandPlates, setPanelFrame, setPanelSize, setStandoff } from "./ops";
import type { PanelDataRow } from "./annotations";
import { sparesSaid } from "./panelrows";
import { isPanelChoice, PANEL_CHOICES } from "./panelsays";
import { mmFigure, type FieldValues, type ValueFields } from "./valuefields";

/** The grid's columns: its name, its value, then the two tables that may show it. */
export type PanelCol = "name" | "value" | "build" | "panel";
export const PANEL_COLS: { key: PanelCol; label: string; w: number }[] = [
  // Each column in the window's page at its width as it opens, the two ticks' in view (v0.9 E537).
  { key: "name", label: "Row", w: 230 },
  { key: "value", label: "Value", w: 236 },
  { key: "build", label: "Build notes", w: 88 },
  { key: "panel", label: "Panel data", w: 84 },
];

const SIDE = { top: "Top", bottom: "Bottom" } as const;
/** A tick as typed or pasted: *Yes* (or *y*, *true*, *1*, ✓, *x*) ticks it; anything else unticks it. */
export const tickOf = (v: string): boolean => /^(y|yes|true|1|✓|x|on|ticked)$/i.test(v.trim());

/** A value's words in the grid: what it prints, but a gland plate going by itself *Auto (Top)*, as its list says. */
export function panelValueText(project: Pick<Project, "panel" | "pages">, r: PanelDataRow): string {
  if (r.setting === "glandPlate" && project.panel && !project.panel.glandPlates) return `Auto (${SIDE[glandSide(project as Project)]})`;
  return r.value;
}

/** What a setting's value offers, as its control did (v0.9 E457, E488), or a row's two ways (v0.9 E947, E950); none for a row that's typed. */
export function panelValueChoices(project: Pick<Project, "panel" | "pages">, r: PanelDataRow): string[] | undefined {
  if (isPanelChoice(r.key)) return [...PANEL_CHOICES[r.key]];
  if (!r.setting || !project.panel) return undefined;
  if (r.setting === "frame") return ["None", "Fitted"];
  if (r.setting === "weather") return ["None", "Rain canopy"];
  if (r.setting === "glandPlate") {
    const auto = glandSide({ ...(project as Project), panel: { ...project.panel, glandPlates: undefined } });
    return [`Auto (${SIDE[auto]})`, "Top", "Bottom"];
  }
  return undefined;
}

/**
 * What a value says on hover (v0.9 E537: its control's title, as each said it, v0.9 E457, E488, E191): the Enclosure's
 * sizes whose they are (the overall size from its sheet with a frame, v0.9 E190; inside without).
 */
export function panelValueTitle(project: Pick<Project, "panel">, r: PanelDataRow): string | undefined {
  const box = project.panel;
  if (r.key === "lock") return "The key its locks take: pick one, or type your own. One from the list is on the lock in the 3D view; anything else is a plain round lock";
  if (r.key === "spareFuses") return "How many spare to supply with the fuses its terminals take: a percentage of each rating, like 20%, rounded up, or how many of each, like 5. They're on the bill of materials and in the build pack, each rating's on a line of its own";
  if (r.key === "termLevels") return "Which of a terminal block's levels takes the lower number: its lower, as the standard has it, or its upper. It's the order numbers go on in from now on, and the order levels are listed in; a number that's on a block stays where it is";
  if (r.key === "deviceLabels") return "How many labels each device has: one above it, on the trunking or what it's fixed to, or one on the device as well. Device labels in Schedules, the build pack, the layouts and 3D go by it";
  if (!r.setting || !box) return undefined;
  // Its size alone since v0.9 E568, set in its Values window.
  if (r.setting === "enclosure")
    return box.frame
      ? "Its overall width, height and depth, from its sheet, in mm: the figures for the frame are taken off them. Set in its Values window: double-click it"
      : "Its width, height and depth, inside, in mm: its sides, its top and its bottom are worked out from them, and Check reads parts' depths against its depth. Set in its Values window: double-click it";
  if (r.setting === "frame") return "A frame of posts and cross members inside it and inside its doors, as a floor-standing one often has. The backplate starts 100 mm narrower and 112 mm shorter than the enclosure, to go inside it (50 mm each way without); Check warns of a part on a door's frame; the 3D view shows it";
  if (r.setting === "standoff") return "How far each backplate's face is from the enclosure's back, in mm: Check reads the depths of what's on it, and the 3D view shows it, from there. 51 mm to start, and again where it's emptied; less where your enclosure's sheet says so";
  if (r.setting === "glandPlate") return "Which side its gland plates are on, in the 3D view and in the build pack's picture of what bonds to what: the top, as most are, unless its glands are laid out on the bottom and not the top, or it has a rain canopy";
  return "A sloped hood over its top, out past its front and both sides, as one that stands outside has: its gland plates are then on the bottom, unless set. For show, in the 3D view and the pictures taken from it; the panel's own sizes don't change";
}

/** What its editor starts with: the stand-off's figure alone; the rest as they read (the Enclosure's is set in its Values window, v0.9 E568). */
export function panelEditValue(project: Pick<Project, "panel">, r: PanelDataRow): string {
  if (r.setting === "standoff" && project.panel) return String(project.panel.standoff ?? BACKPLATE_OFF);
  return r.value;
}

/** The Enclosure row's name in the grid (v0.9 E568): what its value is made of; a sheet's table prints *Enclosure*. */
export const ENCLOSURE_ROW = "Enclosure (W × H × D)";

/**
 * The Enclosure's size as a value of three (v0.9 E568, ruled 27 Dec 2026, 07:22): *Width*, *Height* and *Depth*, each in
 * mm and checked as it's typed, set in its Values window and shown joined, *900 × 1040 × 250 mm*; three cells pasted
 * into it fill them in order. Its size alone: what followed it in the row went (07:04). None with no panel yet.
 */
export function enclosureFields(project: Pick<Project, "panel">): ValueFields | undefined {
  const box = project.panel;
  if (!box) return undefined;
  const side = box.frame ? "overall, from its sheet" : "inside";
  return {
    title: ENCLOSURE_ROW,
    from: `Panel data and build notes · its size ${side}`,
    fields: [
      { id: "w", label: "Width", kind: "number", unit: "mm", check: mmFigure, why: `Its width ${side}, across its front, in mm` },
      { id: "h", label: "Height", kind: "number", unit: "mm", check: mmFigure, why: `Its height ${side}, top to bottom, in mm` },
      { id: "d", label: "Depth", kind: "number", unit: "mm", check: mmFigure, why: `Its depth ${side}, front to back, in mm: Check reads parts' depths against it` },
    ],
    values: { w: String(box.w), h: String(box.h), d: String(box.d) },
    join: (v: FieldValues) => `${v.w} × ${v.h} × ${v.d} mm`,
  };
}

/** The Enclosure's size set from its Values window (v0.9 E568): its width, height and depth, as one change. */
export function setEnclosureSize(project: Project, v: FieldValues): void {
  const mm = (s: string | undefined) => Number(String(s ?? "").replace(",", "."));
  setPanelSize(project, { w: mm(v.w), h: mm(v.h), d: mm(v.d) });
}

/**
 * One cell set (v0.9 E537): a row of your own's name; a value, a setting's on the panel as its control set it (the
 * frame, the gland plate and the weather protection from their lists; the stand-off's figure, emptied back to its 51
 * mm); a tick, as `tickOf` reads it. The rows as they now are, to write back with `setPanelData`. A setting typed wrong
 * is refused, saying what it takes; the Enclosure's size isn't typed at all, but set in its Values window (v0.9 E568).
 */
export function setPanelCell(project: Project, rows: PanelDataRow[], key: string, col: PanelCol, value: string): PanelDataRow[] {
  const r = rows.find((x) => x.key === key);
  if (!r) return rows;
  const put = (patch: Partial<PanelDataRow>) => rows.map((x) => (x.key === key ? { ...x, ...patch } : x));
  if (col === "build" || col === "panel") return put({ [col]: tickOf(value) });
  if (col === "name") return r.own ? put({ name: value.trim() }) : rows;
  const v = value.trim();
  if (r.key === "spareFuses" && v && !sparesSaid(v)) throw new OpError("Spare fuses takes a percentage of each rating, like 20%, or how many of each, like 5");
  if (isPanelChoice(r.key)) {
    const [one, two] = PANEL_CHOICES[r.key];
    const way = !v ? one : [one, two].find((x) => x.toLowerCase() === v.toLowerCase());
    if (!way) throw new OpError(`${r.name} is ${one} or ${two}`);
    return put({ value: way });
  }
  if (!r.setting || !project.panel) return put({ value: v });
  if (r.setting === "enclosure") throw new OpError(`${ENCLOSURE_ROW} is set in its Values window: double-click it, or paste its three values`);
  if (r.setting === "standoff") {
    const mm = v === "" ? undefined : Number(v.replace(/\s*mm$/i, ""));
    setStandoff(project, mm);
    return rows;
  }
  if (r.setting === "frame") {
    if (!/^(none|fitted)$/i.test(v)) throw new OpError("Mounting frame is None or Fitted");
    setPanelFrame(project, /^fitted$/i.test(v));
    return rows;
  }
  if (r.setting === "glandPlate") {
    const auto = /^auto\b/i.test(v) || v === "";
    if (!auto && !/^(top|bottom)$/i.test(v)) throw new OpError("Gland plate is Auto, Top or Bottom");
    setGlandPlates(project, auto ? undefined : (v.toLowerCase() as GlandSide));
    return rows;
  }
  if (!/^(none|rain canopy)$/i.test(v)) throw new OpError("Weather protection is None or Rain canopy");
  setCanopy(project, /^rain canopy$/i.test(v));
  return rows;
}

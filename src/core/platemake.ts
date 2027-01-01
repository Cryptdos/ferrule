/**
 * What's a plate to make (v0.8 E4, ruled 11 Dec 2026: every plate that exists): every label plate on every GA sheet,
 * every selector's own legend plate (E192) and every lamp's or push button's legend on no label plate. Worked out,
 * nothing stored. On a label plate on a door front, a door device wholly on it (E243) is a cut-out in it and its legend
 * a caption where the legend sits (E5); a selector's words and ticks are on it round its cut-out (E192). In plate mm,
 * measured from the plate's top left corner, for the schedule and the drawing an engraver gets.
 */
import { resolveFields } from "./fields";
import {
  LEGEND_TEXT_MM,
  doorCutout,
  gaItemName,
  doorDeviceLayout,
  doorDevicePart,
  doorHoleCentre,
  deviceById,
  doorLegendText,
  doorOwner,
  legendLines,
  legendMm,
  legendSizes,
  plateTag,
  plateUnder,
  selectorPlate,
  throughPlate, plateCutBand } from "./ga";
import type { GaItem, Page, Project } from "./model";
import { FIXING_NAMES, fitPlateWords, plateColours, plateFitNote, plateRoom, plateFixing, plateHoles, plateLineSizes, plateLinesLayout, plateTextBox, symbolBox, symbolName, PLATE_HOLE_MM, type PlateArrow } from "./plates";
import { displayTag } from "./tags";
import { textWidth } from "./textwidth";

/** A legend plate's engraved text, mm (ruled 11 Dec 2026: to be judged on the printout at full size). */
const LEGEND_PLATE_TEXT_MM = 4;
/** Clear round a legend plate's words, mm. */
const LEGEND_PLATE_CLEAR = 3;

export interface PlateText {
  text: string;
  mm: number;
  /** Its middle, mm from the plate's top left corner. */
  at: [number, number];
  anchor: "start" | "middle" | "end";
  /** Turned, degrees (a selector's word along its direction). */
  angle?: number;
}

export interface PlateToMake {
  /** *LP3*; a legend plate's its device's tag (*H1 legend*). */
  tag: string;
  kind: "label" | "legend";
  where: "door front" | "inside the door" | "backplate";
  sheet: number;
  /** The item it is or comes from, and its sheet: for *Show*. */
  item: string;
  page: string;
  /** Where its top left goes on its surface, mm: a legend plate, as made, centred where its door draws it. */
  x: number;
  y: number;
  w: number;
  h: number;
  colour: { fill: string; text: "black" | "white"; name: string };
  symbol?: { value: string; name: string; arrow?: PlateArrow; x: number; y: number; size: number };
  /** Its own words, each line at its height. */
  lines: PlateText[];
  /** Where its text won't fit it (v0.8 E373): what's said, *Too big for the plate: …*. */
  tooBig?: string;
  /** What's engraved for the devices on it: their legends, a selector's words. */
  captions: PlateText[];
  cutouts: { at: [number, number]; d?: number; w?: number; h?: number; of: string }[];
  holes: { d: number; at: [number, number][] };
  fixing: string;
}

const whereOf = (page: Page): PlateToMake["where"] => (page.ga?.view === "door-back" ? "inside the door" : page.ga?.view === "backplate" ? "backplate" : "door front");
const rel = (pl: { x: number; y: number }, at: [number, number]): [number, number] => [at[0] - pl.x, at[1] - pl.y];

/** Every plate to make in the project, the label plates first by tag, then the legend plates by their device's tag. */
export function platesToMake(project: Project): PlateToMake[] {
  const labels: PlateToMake[] = [];
  const legends: PlateToMake[] = [];
  for (const page of project.pages) {
    if (!page.ga) continue;
    const own = page.gaItems ?? [];
    for (const pl of own) if (pl.kind === "label") labels.push(labelPlate(project, page, pl));
    for (const it of own) {
      const made = legendPlateOf(project, page, it);
      if (made) legends.push(made);
    }
  }
  const byNo = (a: PlateToMake, b: PlateToMake) => a.tag.localeCompare(b.tag, undefined, { numeric: true });
  return [...labels.sort(byNo), ...legends.sort(byNo)];
}

/** A door device's own legend plate to make; none where it sits on a label plate, or its device comes with one. */
export function legendPlateOf(project: Project, page: Page, it: GaItem): PlateToMake | null {
  // Door devices are made where their door is laid out (a door-front sheet of another's shows them, never twice).
  if (it.kind !== "device" || page.ga?.view !== "door-front" || doorOwner(project, page) !== page) return null;
  const dp = doorDevicePart(project, it);
  if (!dp || dp.kind === "handle") return null;
  // With its own legend plate (v0.8 E377), none is made for it.
  if (deviceById(project, dp.el.device)?.ownPlate === true) return null;
  if (dp.kind === "selector") {
    const sp = selectorPlate(project, page, it);
    return sp && !sp.onPlate ? selectorLegendPlate(project, page, it) : null;
  }
  const lines = legendLines(doorLegendText(project, dp.el), it.w, legendMm(it));
  const box = doorDeviceLayout(it, lines, legendMm(it)).legend;
  return plateUnder(page, it, box) ? null : legendPlate(project, page, it);
}

/** A label plate as it's made: its words, and the legends engraved and the holes cut in it for what goes through it. */
export function labelPlate(project: Project, page: Page, pl: GaItem): PlateToMake {
  const back = page.ga?.view === "door-back";
  const typed = (resolveFields(pl.text || "LABEL", project, { page }) || "LABEL").split("\n");
  const tb = plateTextBox(pl, back);
  // Wrapped at its spaces to the plate (v0.8 E373); where it still won't fit, made as it is and said.
  // Split above and below its cut-out (v0.9 E287), at a blank line in its text.
  const fitted = fitPlateWords(pl, typed, plateRoom(pl, back), textWidth);
  const words = fitted.lines;
  const sizes = fitted.sizes;
  const lay = plateLinesLayout(pl.textAt, tb, sizes, Math.max(1, Math.max(...sizes) * 0.5), pl.textAt === "split" ? { above: fitted.above ?? 1, band: back ? null : plateCutBand(project, page, pl) } : undefined);
  const sb = symbolBox(pl, back);
  const captions: PlateText[] = [];
  const cutouts: PlateToMake["cutouts"] = [];
  if (page.ga?.view === "door-front") {
    for (const it of page.gaItems ?? []) {
      const dp = it.kind === "device" ? doorDevicePart(project, it) : null;
      // Any other part through the door on the plate (v0.9 E5): a meter's cut-out through it, as a lamp's.
      if (it.kind === "device" && !dp && !it.part && plateUnder(page, it) === pl) {
        const cs = cutoutOn(project, pl, it);
        if (cs) cutouts.push(cs);
        continue;
      }
      if (!dp || dp.kind === "handle") continue;
      if (dp.kind === "selector") {
        // A selector on it (E192): its words and its label engraved round its cut-out.
        const sp = selectorPlate(project, page, it, LEGEND_TEXT_MM);
        if (!sp || plateUnder(page, it, sp) !== pl) continue;
        const cs = cutoutOn(project, pl, it);
        if (cs) cutouts.push(cs);
        for (const w of sp.words) if (w.text) captions.push({ text: w.text, mm: sp.textMm, at: rel(pl, w.at), anchor: "middle", angle: w.angle });
        sp.labels.forEach((l, i) => captions.push({ text: l, mm: sp.textMm, at: rel(pl, [sp.labelAt[0], sp.labelAt[1] + i * sp.textMm * 1.3]), anchor: "middle" }));
        continue;
      }
      // At its legend's text height (v0.9 E27), each line at its own.
      const lm = legendMm(it);
      const lines = legendLines(doorLegendText(project, dp.el), it.w, lm);
      const box = doorDeviceLayout(it, lines, lm).legend;
      if (plateUnder(page, it, box) !== pl) continue;
      const cs = cutoutOn(project, pl, it);
      if (cs) cutouts.push(cs);
      const sz = legendSizes(it, lines.length, lm);
      const tot = sz.reduce((a, x) => a + x * 1.3, 0) - (sz.at(-1) ?? lm) * 0.3;
      lines.forEach((l, i) => captions.push({ text: l, mm: sz[i]!, at: rel(pl, [box.x + box.w / 2, box.y + box.h / 2 - tot / 2 + sz.slice(0, i).reduce((a, x) => a + x * 1.3, 0) + sz[i]! / 2]), anchor: "middle" }));
    }
  }
  return {
    tag: plateTag(pl),
    kind: "label",
    where: whereOf(page),
    sheet: page.number,
    item: pl.id,
    page: page.id,
    x: pl.x,
    y: pl.y,
    w: pl.w,
    h: pl.h,
    colour: plateColours(pl),
    ...(sb && pl.symbol ? { symbol: { value: pl.symbol, name: symbolName(pl.symbol), ...(pl.arrow ? { arrow: pl.arrow } : {}), ...sb } } : {}),
    lines: words.map((t, i) => ({ text: t, mm: sizes[i]!, at: [lay.x, lay.ys[i]!] as [number, number], anchor: lay.anchor })),
    ...(fitted.fits ? {} : { tooBig: plateFitNote(fitted, plateLineSizes(pl, 1)[0]!, pl) }),
    captions,
    cutouts,
    holes: plateHoles(pl, back),
    fixing: FIXING_NAMES[plateFixing(pl, back)],
  };
}

/** A cut-out through a plate, from its part's (none where it isn't set, v0.9 E6: no hole its face's size is made). */
function cutoutOn(project: Project, pl: GaItem, it: GaItem): PlateToMake["cutouts"][number] | null {
  const c = doorCutout(project, it);
  if (!c) return null;
  const at = rel(pl, doorHoleCentre(it));
  const dp = doorDevicePart(project, it);
  const of = dp ? displayTag(dp.el, project) : gaItemName(project, it);
  return "d" in c ? { at, d: c.d, of } : { at, w: c.w, h: c.h, of };
}

/**
 * A lamp's or push button's legend on no plate (ruled 11 Dec 2026): its words at 4 mm, 3 mm clear round them; white,
 * black text, adhesive. A label plate's features where its legend plate sets them (v0.9 E27): its text height and its
 * second line's, and a symbol at its left, read as a label plate's are.
 */
function legendPlate(project: Project, page: Page, it: GaItem): PlateToMake {
  const dp = doorDevicePart(project, it)!;
  const mm = it.legendPlate?.textMm && it.legendPlate.textMm > 0 ? it.legendPlate.textMm : LEGEND_PLATE_TEXT_MM;
  const lines = legendLines(doorLegendText(project, dp.el), it.w, mm);
  if (it.through) return throughLegendPlate(project, page, it, lines);
  const sz = legendSizes({ legendPlate: { ...it.legendPlate, textMm: mm } }, lines.length, mm);
  const th = sz.reduce((a, x) => a + x * 1.3, 0) - (sz.at(-1) ?? mm) * 0.3;
  const h = th + 2 * LEGEND_PLATE_CLEAR;
  // Its symbol's square at its left, two thirds of its height, a sixth in (as a label plate's).
  const sym = it.legendPlate?.symbol ? { size: (h * 2) / 3, x: h / 6, y: h / 6 } : null;
  const left = sym ? sym.x + sym.size : 0;
  const w = left + Math.max(...lines.map((l, i) => textWidth(l, sz[i]!))) + 2 * LEGEND_PLATE_CLEAR;
  const drawn = doorDeviceLayout(it, lines, mm).legend;
  const tag = displayTag(dp.el, project);
  return ownLegendPlate(it, {
    tag: `${tag} legend`,
    kind: "legend",
    where: "door front",
    sheet: page.number,
    item: it.id,
    page: page.id,
    x: drawn.x + (drawn.w - w) / 2,
    y: drawn.y + (drawn.h - h) / 2,
    w: round(w),
    h: round(h),
    colour: plateColours({}),
    ...(sym ? { symbol: { value: it.legendPlate!.symbol!, name: symbolName(it.legendPlate!.symbol), ...(it.legendPlate!.arrow ? { arrow: it.legendPlate!.arrow } : {}), ...sym } } : {}),
    lines: lines.map((t, i) => ({ text: t, mm: sz[i]!, at: [left + (w - left) / 2, LEGEND_PLATE_CLEAR + sz.slice(0, i).reduce((a, x) => a + x * 1.3, 0) + sz[i]! / 2] as [number, number], anchor: "middle" })),
    captions: [],
    cutouts: [],
    holes: { d: PLATE_HOLE_MM, at: [] },
    fixing: "Adhesive",
  });
}

/**
 * A legend through its plate (v0.8 E296), at 4 mm: one plate round the device's hole and its words on their side, 3 mm
 * clear past both; held by the device, adhesive. Its cut-out where the device's hole is.
 */
function throughLegendPlate(project: Project, page: Page, it: GaItem, lines: string[]): PlateToMake {
  const dp = doorDevicePart(project, it)!;
  const mm = LEGEND_PLATE_TEXT_MM;
  const legend = doorDeviceLayout(it, lines, mm).legend;
  const box = throughPlate(it, legend, LEGEND_PLATE_CLEAR);
  const pl = { x: box.x, y: box.y };
  const tag = displayTag(dp.el, project);
  return ownLegendPlate(it, {
    tag: `${tag} legend`,
    kind: "legend",
    where: "door front",
    sheet: page.number,
    item: it.id,
    page: page.id,
    x: box.x,
    y: box.y,
    w: round(box.w),
    h: round(box.h),
    colour: plateColours({}),
    // Its words midway between the hole's edge and the plate's on their side (v0.8 E309), centred on the hole across.
    lines: (() => {
      const hc = rel(pl, doorHoleCentre(it));
      const c = doorCutout(project, it) ?? { w: 0, h: 0 };
      const rx = "d" in c ? c.d / 2 : c.w / 2;
      const ry = "d" in c ? c.d / 2 : c.h / 2;
      const side = it.legend ?? "above";
      const mid: [number, number] =
        side === "below" ? [hc[0], (hc[1] + ry + box.h) / 2] : side === "left" ? [(hc[0] - rx) / 2, hc[1]] : side === "right" ? [(hc[0] + rx + box.w) / 2, hc[1]] : [hc[0], (hc[1] - ry) / 2];
      return lines.map((t, i) => ({ text: t, mm, at: [mid[0], mid[1] + (i - (lines.length - 1) / 2) * mm * 1.3] as [number, number], anchor: "middle" as const }));
    })(),
    captions: [],
    cutouts: [cutoutOn(project, { ...it, x: box.x, y: box.y } as GaItem, it)].filter((c) => !!c),
    holes: { d: PLATE_HOLE_MM, at: [] },
    fixing: "Adhesive",
  });
}

/** A selector's own legend plate (E192), at 4 mm, round its cut-out: held by the switch, adhesive. */
function selectorLegendPlate(project: Project, page: Page, it: GaItem): PlateToMake {
  const dp = doorDevicePart(project, it)!;
  const sp = selectorPlate(project, page, it, LEGEND_PLATE_TEXT_MM)!;
  const pl = { x: sp.x, y: sp.y };
  const tag = displayTag(dp.el, project);
  return ownLegendPlate(it, {
    tag: `${tag} legend`,
    kind: "legend",
    where: "door front",
    sheet: page.number,
    item: it.id,
    page: page.id,
    x: sp.x,
    y: sp.y,
    w: round(sp.w),
    h: round(sp.h),
    colour: plateColours({}),
    lines: [],
    captions: [
      ...sp.words.filter((w) => w.text).map((w) => ({ text: w.text, mm: sp.textMm, at: rel(pl, w.at), anchor: "middle" as const, angle: w.angle })),
      ...sp.labels.map((l, i) => ({ text: l, mm: sp.textMm, at: rel(pl, [sp.labelAt[0], sp.labelAt[1] + i * sp.textMm * 1.3]), anchor: "middle" as const })),
    ],
    cutouts: [cutoutOn(project, { ...it, x: sp.x, y: sp.y } as GaItem, it)].filter((c) => !!c),
    holes: { d: PLATE_HOLE_MM, at: [] },
    fixing: "Adhesive",
  });
}

/**
 * A legend plate as its device sets it (v0.8 E307): white, black text, adhesive to start. Given holes, it grows by a
 * label plate's rule: each hole's centre twice its diameter in from the edge, and the words kept clear past it, so it
 * grows half a diameter more than that each side (2 holes: each end, at mid height; 4: a corner each, so it grows
 * across and up). Nothing on it moves against its words.
 */
function ownLegendPlate(it: GaItem, p: PlateToMake): PlateToMake {
  const lp = it.legendPlate;
  if (!lp) return p;
  const colour = plateColours({ colour: lp.colour });
  if (!lp.fixing) return { ...p, colour };
  const d = lp.holeMm && lp.holeMm > 0 ? lp.holeMm : PLATE_HOLE_MM;
  const g = 2.5 * d;
  const gy = lp.fixing === "4" ? g : 0;
  const mv = (at: [number, number]): [number, number] => [at[0] + g, at[1] + gy];
  const w = round(p.w + 2 * g);
  const h = round(p.h + 2 * gy);
  const inset = 2 * d;
  const at: [number, number][] = lp.fixing === "2" ? [[inset, h / 2], [w - inset, h / 2]] : [[inset, inset], [w - inset, inset], [inset, h - inset], [w - inset, h - inset]];
  return {
    ...p,
    x: p.x - g,
    y: p.y - gy,
    w,
    h,
    colour,
    lines: p.lines.map((l) => ({ ...l, at: mv(l.at) })),
    captions: p.captions.map((c) => ({ ...c, at: mv(c.at) })),
    cutouts: p.cutouts.map((c) => ({ ...c, at: mv(c.at) })),
    holes: { d, at },
    fixing: lp.fixing === "2" ? "2 holes" : "4 holes",
  };
}

const round = (v: number) => Math.round(v * 10) / 10;

/** A cut-out as the schedule writes it: *Ø22.3*, *92 × 92*. */
const cutoutName = (c: PlateToMake["cutouts"][number]): string => (c.d ? `Ø${round(c.d)}` : `${round(c.w!)} × ${round(c.h!)}`);

/** A plate's cut-outs, counted: *3 × Ø22.3*, or *none*. */
export function cutoutsText(p: PlateToMake): string {
  if (!p.cutouts.length) return "none";
  const by = new Map<string, number>();
  for (const c of p.cutouts) by.set(cutoutName(c), (by.get(cutoutName(c)) ?? 0) + 1);
  return [...by].map(([n, k]) => `${k} × ${n}`).join(", ");
}

/** Its engraving as one line for the schedule: symbol, its lines (a line break as /), its captions. */
export function engravingText(p: PlateToMake): string {
  const parts: string[] = [];
  if (p.symbol) parts.push(`Symbol: ${p.symbol.name.toLowerCase()}.`);
  if (p.lines.length) parts.push(p.lines.map((l) => l.text).join(" / "));
  if (p.captions.length) parts.push(`${p.lines.length ? "; " : ""}captions ${p.captions.map((c) => c.text).join(", ")}`);
  return parts.join(" ").replace(" ; ", "; ");
}

/** Its text heights for the schedule: its lines', then its captions' (*10; 7*, *6; captions 5*). */
export function heightsText(p: PlateToMake): string {
  const own = [...new Set(p.lines.map((l) => l.mm))].join("; ");
  const cap = [...new Set(p.captions.map((c) => c.mm))];
  return [own, cap.length ? `captions ${cap.join("; ")}` : ""].filter(Boolean).join("; ");
}

/** What's said of a label plate whose text won't fit it (v0.8 E373): empty where it fits. Properties and Check. */
export function plateTooBig(project: Project, page: Page, pl: GaItem): string {
  if (pl.kind !== "label") return "";
  const typed = (resolveFields(pl.text || "LABEL", project, { page }) || "LABEL").split("\n");
  const fitted = fitPlateWords(pl, typed, plateRoom(pl, page.ga?.view === "door-back"), textWidth);
  return plateFitNote(fitted, plateLineSizes(pl, 1)[0]!, pl);
}

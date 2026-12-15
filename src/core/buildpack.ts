/**
 * The build pack (v0.8 E383, as steps since E386): a PDF that walks the builder through the panel, read from the layouts
 * and changing none of them. After *What's in the box*, numbered steps, one a page, in E383's build order (trunking,
 * rails, what's screwed down, what clips to each rail, the door's cut-outs, then what's fitted to it, the plates), its
 * stage the heading over its steps. A step adds one thing, or a few alike side by side. Each page draws the plate (or
 * the door) as it stands by then, what's fitted already light and the step's things heavy and numbered, with a box of
 * what to take for it, and each of its things placed by dimension lines: from the plate's edges, the trunking over it,
 * the one before it on its rail, or the nearest thing fitted.
 */
import { resolveFields } from "./fields";
import { billOfMaterials, cutList, cutPieces, pieceNumbers } from "./schedules";
import { isSideView, overRail, partMounting, doorCutout, doorDevicePart, doorHoleCentre, doorOwner, gaItemDevice, gaItemName, plateRect, plateTag, railRow, railUnder, uprightRailUnder } from "./ga";
import type { GaItem, Page, Project } from "./model";

/** A thing drawn on a page: light where it's fitted already, heavy and numbered where it's fitted in this step. */
export interface PackItem {
  id: string;
  kind: GaItem["kind"] | "cutout";
  x: number;
  y: number;
  w: number;
  h: number;
  heavy: boolean;
  no?: number;
  /** A round cut-out's diameter, drawn as a circle. */
  d?: number;
  /** A cut-out not set (v0.9 E6): marked at its centre (`x`, `y`) in place of a hole. */
  unset?: true;
}

/** A line of a step's box: its number, its tag and name, its size or cut length, and a word where it butts up. */
export interface PackRow {
  no: number;
  what: string;
  size: string;
  note?: string;
}

/**
 * A dimension (v0.8 E386), in the layout's mm from the plate's (or the door's) top left corner: what's measured runs
 * from `a` to `b` along x (`h`) or y (`v`); its figure is the distance in mm. Drawn in a band above the drawing (`h`)
 * or left of it (`v`), with extension lines from `a` and `b`.
 */
export interface PackDim {
  dir: "h" | "v";
  a: [number, number];
  b: [number, number];
  text: string;
}

export interface PackPage {
  /** The stage, the heading over its steps: *Trunking*, *DIN rails*, … */
  title: string;
  /** The step's number, from 1 after *What's in the box* (which has none). */
  step?: number;
  /** The layout it's of: *Backplate: C1 R1 (sheet 13)*; empty on the first page. */
  of: string;
  /** What's drawn, in the layout's mm, from the plate's (or the door's) top left corner. */
  area: { w: number; h: number } | null;
  items: PackItem[];
  /** The step's box: what to take for it. */
  rows: PackRow[];
  dims: PackDim[];
  /** The first page (*What's in the box*): the cut list and the parts to fit. */
  cut?: string[][];
  parts?: string[][];
}

const r1 = (v: number) => String(Math.round(v * 10) / 10);
const sizeOf = (it: GaItem) => `${r1(it.w)} × ${r1(it.h)}`;

/** A layout item's name for the box: its tag and its name, both, fields filled in. */
function nameOf(project: Project, it: GaItem): string {
  if (it.kind === "label") return `${plateTag(it)} ${resolveFields(it.text ?? "", project).replace(/\n/g, " / ")}`.trim();
  const els = (it.refs ?? []).map((r) => project.pages.flatMap((pg) => pg.elements).find((e) => e.id === r)).filter((e) => !!e);
  const page = els[0] ? project.pages.find((pg) => pg.elements.includes(els[0]!)) : undefined;
  const label = els[0]?.label ? resolveFields(els[0].label, project, page ? { page } : {}).replace(/\s*\n\s*/g, " ").trim() : "";
  const name = gaItemName(project, it) || it.text || "";
  return [name, label && !name.includes(label) ? label : ""].filter(Boolean).join(" · ") || it.kind;
}

/** How a sheet's things are measured: from the plate's corner on a backplate, from the sheet's on a door. */
function origin(page: Page): { x: number; y: number; w: number; h: number } {
  const ga = page.ga!;
  if (ga.view === "backplate") {
    const p = plateRect(ga);
    return { x: p.x, y: p.y, w: p.w, h: p.h };
  }
  return { x: 0, y: 0, w: ga.enclosure.w, h: ga.enclosure.h };
}

/** The most things a step adds (v0.8 E386): a few alike side by side, never a whole rail. */
export const PACK_STEP_MAX = 6;
/** The first page's lines a column (the cut list, the parts to fit). */
export const PACK_BOX_LINES = 38;

/**
 * Things in build order cut into steps (v0.8 E386): one a step, or a run of alike ones (`key`) that sit side by side,
 * in one row or one column (`aligned` with the one before), at most `PACK_STEP_MAX`.
 */
export function stepsOf<T>(things: T[], key: (t: T) => string, aligned: (a: T, b: T) => boolean): T[][] {
  const out: T[][] = [];
  for (const t of things) {
    const last = out.at(-1);
    const prev = last?.at(-1);
    if (last && prev !== undefined && last.length < PACK_STEP_MAX && key(prev) === key(t) && aligned(prev, t)) last.push(t);
    else out.push([t]);
  }
  return out;
}

/** A dimension from `a` to `b`, its figure the distance; none where they meet. */
function dim(dir: "h" | "v", a: [number, number], b: [number, number]): PackDim[] {
  const d = dir === "h" ? Math.abs(b[0] - a[0]) : Math.abs(b[1] - a[1]);
  return d < 0.05 ? [] : [{ dir, a, b, text: r1(d) }];
}

/**
 * Each dimension's level (v0.8 E386, as E308 pushes figures apart): its line is drawn beside what it measures, just
 * above it (`h`) or left of it (`v`), and one that would touch another at the same level, its line or its figure (about
 * `charW` mm a character), at page scale `k`, goes a level further out.
 */
export function dimLevels(dims: PackDim[], k: number, charW = 1.15): number[] {
  const taken: { dir: number; base: number; level: number; lo: number; hi: number }[] = [];
  return dims.map((d) => {
    const i = d.dir === "h" ? 0 : 1;
    const lo = Math.min(d.a[i], d.b[i]) * k;
    const hi = Math.max(d.a[i], d.b[i]) * k;
    const mid = (lo + hi) / 2;
    const half = (d.text.length * charW) / 2 + 0.8;
    const span = { lo: Math.min(lo, mid - half), hi: Math.max(hi, mid + half) };
    const base = d.b[1 - i]! * k;
    let level = 0;
    const at = (b: number, l: number) => b - DIM_GAP - l * DIM_STEP;
    while (taken.some((t) => t.dir === i && Math.abs(at(t.base, t.level) - at(base, level)) < DIM_STEP - 0.5 && t.lo < span.hi + 1 && span.lo < t.hi + 1)) level++;
    taken.push({ dir: i, base, level, ...span });
    return level;
  });
}

/** A dimension level's depth beside what it measures, and its first's gap from it, in page mm. */
export const DIM_STEP = 3.5;
export const DIM_GAP = 2.5;

/** The pack's pages (v0.8 E383, E386): what's in the box (carried on where it's long), then each step, numbered. */
export function buildPack(project: Project): PackPage[] {
  const out: PackPage[] = [];
  let step = 0;
  for (const pg of stages(project)) {
    if (pg.cut) {
      const cut = pg.cut,
        parts = pg.parts ?? [];
      const n = Math.max(1, Math.ceil(Math.max(cut.length, parts.length) / PACK_BOX_LINES));
      for (let i = 0; i < n; i++) out.push({ ...pg, title: i ? `${pg.title} (continued)` : pg.title, cut: cut.slice(i * PACK_BOX_LINES, (i + 1) * PACK_BOX_LINES), parts: parts.slice(i * PACK_BOX_LINES, (i + 1) * PACK_BOX_LINES) });
      continue;
    }
    out.push({ ...pg, step: ++step });
  }
  return out;
}

function stages(project: Project): PackPage[] {
  const out: PackPage[] = [];
  const pieces = new Map(cutPieces(project).map((p) => [p.id, p.no]));
  const list = cutList(project);
  out.push({
    title: "What's in the box",
    of: "",
    area: null,
    items: [],
    rows: [],
    dims: [],
    cut: [...list.rows.map((r) => [r.section, String(r.length), String(r.count), pieceNumbers(r.pieces)]), ...list.totals.map((t) => [`Total ${t.section}`, String(t.length), "", ""])],
    parts: billOfMaterials(project).map((b) => [b.item, [b.maker, b.part].filter(Boolean).join(" "), String(Math.round(b.quantity * 100) / 100), b.unit, b.tags]),
  });
  for (const page of project.pages) {
    const ga = page.ga;
    if (!ga || ga.view === "detail") continue;
    if (ga.view === "door-front" && doorOwner(project, page) !== page) continue;
    const o = origin(page);
    // A surface by its name (v0.9 E1); a layout still on a sheet by its number.
    const name = page.title || (ga.view === "backplate" ? "Backplate" : ga.view === "door-front" ? "Door" : ga.view === "side-left" ? "Left side" : ga.view === "side-right" ? "Right side" : "Inside the door");
    const of = page.surface ? name : `${name} (sheet ${page.number})`;
    const all = page.gaItems ?? [];
    const fitted = new Set<string>();
    /** Its box in the plate's (or door's) mm. */
    const box = (it: GaItem) => ({ x: it.x - o.x, y: it.y - o.y, w: it.w, h: it.h });
    const light = () => all.filter((it) => fitted.has(it.id)).map((it): PackItem => ({ id: it.id, kind: it.kind, ...box(it), heavy: false }));
    const along = (a: GaItem, b: GaItem) => Math.abs(a.y - b.y) < 1 || Math.abs(a.x - b.x) < 1;
    const alikeKey = (it: GaItem) => `${it.kind}|${Math.round(it.w)}|${Math.round(it.h)}|${it.upright ? 1 : 0}|${gaItemDevice(project, it)?.id ?? it.text ?? ""}`;

    /**
     * A stage's steps: its things cut into steps, each a page with what's fitted already light, the step's things
     * heavy and numbered (a cut piece by its cut-list number, anything else counted on through the stage), its box,
     * and its dimensions.
     */
    const stage = (title: string, things: GaItem[], row: (it: GaItem, no: number) => PackRow, dims: (step: GaItem[]) => PackDim[], key = alikeKey, aligned = along) => {
      let n = 0;
      for (const s of stepsOf(things, key, aligned)) {
        const nos = new Map(s.map((it) => [it.id, pieces.get(it.id) ?? ++n] as const));
        const items = [...light(), ...s.map((it): PackItem => ({ id: it.id, kind: it.kind, ...box(it), heavy: true, no: nos.get(it.id)! }))];
        out.push({ title, of, area: { w: o.w, h: o.h }, items, rows: s.map((it) => row(it, nos.get(it.id)!)), dims: dims(s) });
        for (const it of s) fitted.add(it.id);
      }
    };
    /** The nearest thing fitted to its left (and alongside it) and above it (and over it), or the plate's edges. */
    const nearestLeft = (it: GaItem, among: GaItem[]) =>
      Math.max(0, ...among.filter((x) => fitted.has(x.id) && x.y < it.y + it.h && it.y < x.y + x.h && x.x + x.w <= it.x + 0.01).map((x) => box(x).x + x.w));
    const nearestAbove = (it: GaItem, among: GaItem[]) =>
      Math.max(0, ...among.filter((x) => fitted.has(x.id) && x.x < it.x + it.w && it.x < x.x + x.w && x.y + x.h <= it.y + 0.01).map((x) => box(x).y + x.h));
    /** From the nearest thing to its left and above (or the plate's edges), to its top left corner. */
    const fromNearest = (step: GaItem[], among: GaItem[]) =>
      step.flatMap((it, i) => {
        const b = box(it);
        const prev = step[i - 1];
        const row = prev && Math.abs(prev.y - it.y) < 1;
        return [...dim("h", [row ? box(prev).x + prev.w : nearestLeft(it, among), b.y], [b.x, b.y]), ...(row ? [] : dim("v", [b.x, nearestAbove(it, among)], [b.x, b.y]))];
      });
    /** From the plate's (or door's) edges it's nearer, to its nearer corner. */
    const fromEdges = (step: GaItem[]) =>
      step.flatMap((it, i) => {
        const b = box(it);
        const prev = step[i - 1];
        // The next of a row of alike ones: from the one before it.
        if (prev && Math.abs(prev.y - it.y) < 1) return dim("h", [box(prev).x + prev.w, b.y], [b.x, b.y]);
        const right = o.w - (b.x + b.w) < b.x;
        const below = o.h - (b.y + b.h) < b.y;
        return [
          ...(right ? dim("h", [b.x + b.w, b.y], [o.w, b.y]) : dim("h", [0, b.y], [b.x, b.y])),
          ...(below ? dim("v", [b.x, b.y + b.h], [b.x, o.h]) : dim("v", [b.x, 0], [b.x, b.y])),
        ];
      });
    const length = (it: GaItem) => `${r1(it.upright ? it.h : it.w)} long`;
    const onRail = (it: GaItem) => {
      const r = it.upright ? uprightRailUnder(page, it) : railUnder(page, it);
      return r && (it.upright ? Math.abs(it.x + it.w / 2 - (r.x + r.w / 2)) < 1 : Math.abs(it.y + it.h / 2 - (r.y + r.h / 2)) < 1) ? r : null;
    };
    if (ga.view === "backplate" || ga.view === "door-back") {
      // Trunking: from the plate's left and top edges.
      const trunking = all.filter((it) => it.kind === "trunking").sort((a, b) => a.y - b.y || a.x - b.x);
      stage("Trunking", trunking, (it, no) => ({ no, what: `Trunking ${r1(it.upright ? it.w : it.h)} mm wide${it.upright ? ", upright" : ""}`, size: length(it) }), (s) =>
        s.flatMap((it, i) => {
          const b = box(it);
          const prev = s[i - 1];
          const row = prev && Math.abs(prev.y - it.y) < 1;
          return [...dim("h", [row ? box(prev).x + prev.w : 0, b.y], [b.x, b.y]), ...(row ? [] : dim("v", [b.x, 0], [b.x, b.y]))];
        }),
      );
      // A rail: from the trunking over it (or the plate's top edge), and from the plate's left edge.
      const rails = all.filter((it) => it.kind === "rail").sort((a, b) => a.y - b.y || a.x - b.x);
      stage("DIN rails", rails, (it, no) => ({ no, what: `DIN rail 35 mm${it.upright ? ", upright" : ""}`, size: length(it) }), (s) =>
        s.flatMap((it) => {
          const b = box(it);
          return [...dim("h", [it.upright ? nearestLeft(it, trunking) : 0, b.y], [b.x, b.y]), ...dim("v", [b.x, nearestAbove(it, trunking)], [b.x, b.y])];
        }),
      );
      const devices = all.filter((it) => it.kind === "device" && !doorDevicePart(project, it));
      // By the part's mounting (v0.9 E3): its device's one tick, or where it's placed (over a rail, centred or not).
      const screwed = devices.filter((it) => partMounting(project, page, it) !== "din");
      const screwedAll = screwed.concat(all.filter((it) => it.kind === "earthbar")).sort((a, b) => a.y - b.y || a.x - b.x);
      // What's screwed down: from the plate's edges or the nearest thing fitted.
      stage("Screwed to the plate", screwedAll, (it, no) => ({ no, what: it.kind === "earthbar" ? `Earth bar ${it.hole ?? "M5"}, ${it.points ?? 10} ways` : nameOf(project, it), size: sizeOf(it) }), (s) => fromNearest(s, all));
      // What clips to each rail, in order along it: from the one before it, the first from the rail's end.
      for (const r of rails) {
        // On this rail: over it, centred or not (v0.9 E3), in order along it.
        const parts = devices.filter((d) => !screwed.includes(d) && (overRail(page, d) ?? onRail(d))?.id === r.id).sort((a, b) => (r.upright ? a.y - b.y : a.x - b.x));
        if (!parts.length) continue;
        const startOf = (a: GaItem) => (r.upright ? box(a).y : box(a).x);
        const endOf = (a: GaItem) => (r.upright ? box(a).y + a.h : box(a).x + a.w);
        const gapBefore = (it: GaItem) => {
          const i = parts.indexOf(it);
          return i ? startOf(it) - endOf(parts[i - 1]!) : startOf(it) - startOf(r);
        };
        stage(
          `On rail ${pieces.get(r.id) ?? ""}`.trim(),
          parts,
          (it, no) => ({ no, what: nameOf(project, it), size: sizeOf(it), ...(parts.indexOf(it) && gapBefore(it) < 0.5 ? { note: "against the one before" } : {}) }),
          (s) =>
            s.flatMap((it) => {
              const i = parts.indexOf(it);
              const from = i ? endOf(parts[i - 1]!) : startOf(r);
              const b = box(it);
              return r.upright ? dim("v", [b.x, from], [b.x, b.y]) : dim("h", [from, b.y], [b.x, b.y]);
            }),
          (it) => `${alikeKey(it)}`,
          () => true,
        );
      }
    }
    // Through a door or a side (v0.9 E5, widening E383's door): every part on it, a meter or a fan as a lamp. Its
    // cut-outs and drilling first, a row of alike ones a step, from the left and top edges to their centres; then
    // what's fitted, the same. A part with no cut-out set is marked *cut-out not set* at its centre (v0.9 E6), never a
    // hole its face's size.
    if (ga.view === "door-front" || isSideView(ga.view)) {
      const where = ga.view === "door-front" ? "The door" : `The ${ga.view === "side-right" ? "right" : "left"} side`;
      const doors = all.filter((it) => it.kind === "device");
      const centre = (it: GaItem) => {
        const [cx, cy] = doorHoleCentre(it);
        return [cx - o.x, cy - o.y] as [number, number];
      };
      const sorted = [...doors].sort((a, b) => Math.round(centre(a)[1]) - Math.round(centre(b)[1]) || centre(a)[0] - centre(b)[0]);
      const cutText = (it: GaItem) => {
        const c = doorCutout(project, it);
        return !c ? "cut-out not set" : "d" in c ? `Ø${r1(c.d)}` : `${r1(c.w)} × ${r1(c.h)}`;
      };
      const rowOf = (a: GaItem, b: GaItem) => Math.abs(centre(a)[1] - centre(b)[1]) < 1;
      const centreDims = (s: GaItem[]) => [...s.flatMap((it) => dim("h", [0, centre(it)[1]], centre(it))), ...dim("v", [centre(s[0]!)[0], 0], centre(s[0]!))];
      const cutTitle = `${where}: cut-outs and drilling`;
      let n = 0;
      for (const s of stepsOf(sorted, cutText, rowOf)) {
        // What's fitted already, and the cut-outs made in earlier steps, light; this step's heavy.
        const earlier = out.filter((p) => p.of === of && p.title === cutTitle).flatMap((p) => p.items.filter((i) => i.heavy).map(({ no: _no, ...i }): PackItem => ({ ...i, heavy: false })));
        const items: PackItem[] = [
          ...light(),
          ...earlier,
          ...s.map((it): PackItem => {
            const c = doorCutout(project, it);
            const [cx, cy] = centre(it);
            if (!c) return { id: `${it.id}~cut`, kind: "cutout", x: cx, y: cy, w: 0, h: 0, unset: true, heavy: true, no: ++n };
            return "d" in c ? { id: `${it.id}~cut`, kind: "cutout", x: cx - c.d / 2, y: cy - c.d / 2, w: c.d, h: c.d, d: c.d, heavy: true, no: ++n } : { id: `${it.id}~cut`, kind: "cutout", x: cx - c.w / 2, y: cy - c.h / 2, w: c.w, h: c.h, heavy: true, no: ++n };
          }),
        ];
        out.push({ title: cutTitle, of, area: { w: o.w, h: o.h }, items, rows: s.map((it, i) => ({ no: n - s.length + i + 1, what: nameOf(project, it), size: cutText(it) })), dims: centreDims(s) });
      }
      stage(`${where}: what's fitted`, sorted, (it, no) => ({ no, what: nameOf(project, it), size: sizeOf(it) }), centreDims, (it) => `${alikeKey(it)}`, rowOf);
    }
    // A plate: from the edges it's near.
    const plates = all.filter((it) => it.kind === "label").sort((a, b) => (a.plateNo ?? 0) - (b.plateNo ?? 0));
    stage("Label plates and legends", plates, (it, no) => ({ no, what: nameOf(project, it), size: sizeOf(it) }), fromEdges, (it) => `${it.kind}|${Math.round(it.w)}|${Math.round(it.h)}`, (a, b) => Math.abs(a.y - b.y) < 1);
  }
  return out;
}

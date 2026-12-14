/**
 * The build pack (v0.8 E383): a PDF that walks the builder through the panel, a stage a page, read from the layouts and
 * changing none of them. Each page draws the plate (or the door) as it stands by then, what's fitted already light and
 * what's fitted in this stage heavy and numbered, with a list under it: number, what it is, its size or cut length,
 * and where it goes, dimensioned from the plate's left and top edges (a part on a rail by the gap before it).
 */
import { resolveFields } from "./fields";
import { billOfMaterials, cutList, cutPieces, pieceNumbers } from "./schedules";
import { doorCutout, doorDevicePart, doorHoleCentre, doorOwner, gaItemDevice, gaItemName, plateRect, plateTag, railRow, railUnder, uprightRailUnder } from "./ga";
import type { GaItem, Page, Project } from "./model";

/** A thing drawn on a page: light where it's fitted already, heavy and numbered where it's fitted in this stage. */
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
}

/** A line of a page's list: its number, what it is, its size or cut length, and where it goes. */
export interface PackRow {
  no: number;
  what: string;
  size: string;
  place: string;
}

export interface PackPage {
  /** The stage: *Trunking*, *DIN rails*, … */
  title: string;
  /** The layout it's of: *Backplate: C1 R1 (sheet 13)*; empty on the first page. */
  of: string;
  /** What's drawn, in the layout's mm, from the plate's (or the door's) top left corner. */
  area: { w: number; h: number } | null;
  items: PackItem[];
  rows: PackRow[];
  /** The first page (*What's in the box*): the cut list and the parts to fit. */
  cut?: string[][];
  parts?: string[][];
}

const r1 = (v: number) => String(Math.round(v * 10) / 10);
const sizeOf = (it: GaItem) => `${r1(it.w)} × ${r1(it.h)}`;

/** A layout item's name for the list: its tag and its name, both. */
function nameOf(project: Project, it: GaItem): string {
  if (it.kind === "label") return `${plateTag(it)} ${resolveFields(it.text ?? "", project).replace(/\n/g, " / ")}`.trim();
  const els = (it.refs ?? []).map((r) => project.pages.flatMap((pg) => pg.elements).find((e) => e.id === r)).filter((e) => !!e);
  const label = els[0]?.label?.replace(/\s*\n\s*/g, " ").trim() ?? "";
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

/** A stage page's list: nine lines a column, two columns; past that it carries on, on a page of its own. */
export const PACK_LIST_ROWS = 18;
/** The first page's lines a column (the cut list, the parts to fit). */
export const PACK_BOX_LINES = 38;

/** The pack's pages (v0.8 E383), in build order: what's in the box, then each layout's stages. A list too long for
 *  its page carries on, on the next, under the same title with *(continued)* and the same drawing. */
export function buildPack(project: Project): PackPage[] {
  const out: PackPage[] = [];
  for (const pg of stages(project)) {
    if (pg.cut) {
      const cut = pg.cut, parts = pg.parts ?? [];
      const n = Math.max(1, Math.ceil(Math.max(cut.length, parts.length) / PACK_BOX_LINES));
      for (let i = 0; i < n; i++) out.push({ ...pg, title: i ? `${pg.title} (continued)` : pg.title, cut: cut.slice(i * PACK_BOX_LINES, (i + 1) * PACK_BOX_LINES), parts: parts.slice(i * PACK_BOX_LINES, (i + 1) * PACK_BOX_LINES) });
      continue;
    }
    const n = Math.max(1, Math.ceil(pg.rows.length / PACK_LIST_ROWS));
    for (let i = 0; i < n; i++) out.push({ ...pg, title: i ? `${pg.title} (continued)` : pg.title, rows: pg.rows.slice(i * PACK_LIST_ROWS, (i + 1) * PACK_LIST_ROWS) });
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
    cut: [...list.rows.map((r) => [r.section, String(r.length), String(r.count), pieceNumbers(r.pieces)]), ...list.totals.map((t) => [`Total ${t.section}`, String(t.length), "", ""])],
    parts: billOfMaterials(project).map((b) => [b.item, [b.maker, b.part].filter(Boolean).join(" "), String(Math.round(b.quantity * 100) / 100), b.unit, b.tags]),
  });
  for (const page of project.pages) {
    const ga = page.ga;
    if (!ga || ga.view === "detail") continue;
    if (ga.view === "door-front" && doorOwner(project, page) !== page) continue;
    const o = origin(page);
    const of = `${page.title || (ga.view === "backplate" ? "Backplate" : ga.view === "door-front" ? "Door" : "Inside the door")} (sheet ${page.number})`;
    const all = page.gaItems ?? [];
    const fitted = new Set<string>();
    const rel = (it: { x: number; y: number }) => ({ x: it.x - o.x, y: it.y - o.y });
    const stage = (title: string, heavy: GaItem[], row: (it: GaItem, no: number) => PackRow, extra: PackItem[] = []) => {
      if (!heavy.length && !extra.length) return;
      let n = 0;
      const nos = new Map<string, number>();
      for (const it of heavy) nos.set(it.id, pieces.get(it.id) ?? ++n);
      // A stage's own numbers count from 1 where its things aren't cut pieces.
      const items: PackItem[] = [
        ...all.filter((it) => fitted.has(it.id)).map((it) => ({ id: it.id, kind: it.kind, ...rel(it), w: it.w, h: it.h, heavy: false })),
        ...heavy.map((it) => ({ id: it.id, kind: it.kind, ...rel(it), w: it.w, h: it.h, heavy: true, no: nos.get(it.id)! })),
        ...extra,
      ];
      out.push({ title, of, area: { w: o.w, h: o.h }, items, rows: heavy.map((it) => row(it, nos.get(it.id)!)), ...{} });
      for (const it of heavy) fitted.add(it.id);
    };
    const place = (it: GaItem) => `${r1(rel(it).x)} from left, ${r1(rel(it).y)} from top`;
    const length = (it: GaItem) => `${r1(it.upright ? it.h : it.w)} long`;
    const onRail = (it: GaItem) => {
      const r = it.upright ? uprightRailUnder(page, it) : railUnder(page, it);
      return r && (it.upright ? Math.abs(it.x + it.w / 2 - (r.x + r.w / 2)) < 1 : Math.abs(it.y + it.h / 2 - (r.y + r.h / 2)) < 1) ? r : null;
    };
    if (ga.view === "backplate" || ga.view === "door-back") {
      const trunking = all.filter((it) => it.kind === "trunking").sort((a, b) => a.y - b.y || a.x - b.x);
      stage("Trunking", trunking, (it, no) => ({ no, what: `Trunking ${r1(it.upright ? it.w : it.h)} mm wide${it.upright ? ", upright" : ""}`, size: length(it), place: place(it) }));
      const rails = all.filter((it) => it.kind === "rail").sort((a, b) => a.y - b.y || a.x - b.x);
      stage("DIN rails", rails, (it, no) => {
        // From the trunking beside it where that's nearer than the plate's edge.
        const t = trunking.find((x) => Math.abs(x.y + x.h - it.y) < Math.abs(rel(it).y) && x.x < it.x + it.w && it.x < x.x + x.w);
        return { no, what: `DIN rail 35 mm${it.upright ? ", upright" : ""}`, size: length(it), place: t && !it.upright ? `${r1(rel(it).x)} from left, ${r1(it.y - (t.y + t.h))} below the trunking` : place(it) };
      });
      const devices = all.filter((it) => it.kind === "device" && !doorDevicePart(project, it));
      const screwed = devices.filter((it) => gaItemDevice(project, it)?.mounting === "backplate" || !onRail(it));
      stage("Screwed to the plate", screwed.filter((it) => it.kind === "device").concat(all.filter((it) => it.kind === "earthbar")), (it, no) => ({ no, what: it.kind === "earthbar" ? `Earth bar ${it.hole ?? "M5"}, ${it.points ?? 10} ways` : nameOf(project, it), size: `${sizeOf(it)}`, place: place(it) }));
      // What clips to each rail, in order along it, with the gap before each: a rail a page where there are many.
      const railed = rails.map((r) => ({ r, parts: (r.upright ? devices.filter((d) => onRail(d)?.id === r.id).sort((a, b) => a.y - b.y) : railRow(page, r)).filter((d) => !screwed.includes(d)) })).filter((x) => x.parts.length);
      const groups = railed.length > 3 ? railed.map((x) => [x]) : railed.length ? [railed] : [];
      for (const g of groups) {
        const heavy = g.flatMap((x) => x.parts);
        stage(g.length === 1 && groups.length > 1 ? `On rail ${pieces.get(g[0]!.r.id) ?? ""}` : "On the rails", heavy, (it, no) => {
          const x = g.find((q) => q.parts.includes(it))!;
          const i = x.parts.indexOf(it);
          const prev = x.parts[i - 1];
          const along = (a: GaItem) => (x.r.upright ? a.y : a.x);
          const end = (a: GaItem) => (x.r.upright ? a.y + a.h : a.x + a.w);
          const gap = prev ? along(it) - end(prev) : along(it) - along(x.r);
          return { no, what: nameOf(project, it), size: sizeOf(it), place: `rail ${pieces.get(x.r.id) ?? "?"}, ${i === 0 ? `${r1(gap)} from its ${x.r.upright ? "top" : "left"} end` : `${r1(gap)} after the one before`}` };
        });
      }
    }
    if (ga.view === "door-front") {
      // Its cut-outs and drilling first, then what's fitted to it.
      const doors = all.filter((it) => it.kind === "device" && doorDevicePart(project, it));
      const cuts: PackItem[] = doors.map((it) => {
        const c = doorCutout(project, it);
        const [cx, cy] = doorHoleCentre(it);
        return "d" in c ? { id: `${it.id}~cut`, kind: "cutout", x: cx - o.x - c.d / 2, y: cy - o.y - c.d / 2, w: c.d, h: c.d, d: c.d, heavy: true } : { id: `${it.id}~cut`, kind: "cutout", x: cx - o.x - c.w / 2, y: cy - o.y - c.h / 2, w: c.w, h: c.h, heavy: true };
      });
      if (doors.length) {
        out.push({
          title: "The door: cut-outs and drilling",
          of,
          area: { w: o.w, h: o.h },
          items: cuts.map((c, i) => ({ ...c, no: i + 1 })),
          rows: doors.map((it, i) => {
            const c = doorCutout(project, it);
            const [cx, cy] = doorHoleCentre(it);
            return { no: i + 1, what: nameOf(project, it), size: "d" in c ? `Ø${r1(c.d)}` : `${r1(c.w)} × ${r1(c.h)}`, place: `centre ${r1(cx - o.x)} from left, ${r1(cy - o.y)} from top` };
          }),
        });
        stage("The door: what's fitted", doors, (it, no) => ({ no, what: nameOf(project, it), size: sizeOf(it), place: place(it) }));
      }
    }
    const plates = all.filter((it) => it.kind === "label").sort((a, b) => (a.plateNo ?? 0) - (b.plateNo ?? 0));
    stage("Label plates and legends", plates, (it, no) => ({ no, what: nameOf(project, it), size: sizeOf(it), place: place(it) }));
  }
  return out;
}

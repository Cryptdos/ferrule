/**
 * *Place sheets* (v0.9 E780, asked for 30 Dec 2026, 16:41, and ruled 17:16): a sheet for each of a controller's modules
 * that isn't drawn yet, or two or more for one whose channels, with their plant drawn under them, are wider than a sheet.
 * What it'd make is worked out here and shown before anything's placed. The host is first, its power supply and adapters
 * with it; then the controller map, every module's IO on one sheet; then the rest in rail order (18:06). It draws the
 * modules, never the plant (R17): that's *To draw*'s, module by module.
 */
import { AREA_UNITS, textUnits } from "./geometry";
import { plantLabel, type Controller, type Element, type ModuleInfo, type Page, type PlantItem, type Project } from "./model";
import { controllersInOrder, controllerTag, moduleDrawn, moduleType, moduleTypeName, undrawnChannels, viewsOf } from "./modules";
import { mapEntriesOf } from "./ctrlmap";
import { addElement, addPage, moduleParam, movePage, placePlantView, plantPinsParam, setBoundary } from "./ops";
import { localGeometry, viewLeastWidth } from "./symbols";
import { numbersHidden } from "./terminals";
import { textWidth } from "./textwidth";

/** The widest a sheet's row of views is, three units clear at each side, as a view placed by hand is held to. */
export const SHEET_ROOM = AREA_UNITS.w - 6;
/** Between one plant and the next under a module, and between two modules on a sheet. */
const GAP = 2;
const BESIDE = 4;
/** A plant's name under its box wraps at about this. */
const NAME_W = 14;
/** A relay's contact or its coil under a module, its tag beside it. */
const RELAY_W = 7;
/** The map's width, and the tallest it goes on a sheet. */
const MAP_W = SHEET_ROOM - 4;
const MAP_H = AREA_UNITS.h - 10;
/** How wide a module's drawn, in hundredths of the sheet, where it isn't said: its channels spread out, to line up with their plant (18:04). */
export const WIDE = 78;
/** The least and the most that's set to. */
export const WIDE_FROM = 40;
export const WIDE_TO = Math.floor((SHEET_ROOM / AREA_UNITS.w) * 100);
/** The top of a module's box, down the sheet. */
const TOP = 8;
/** The boundary where no sheet with a module on it has one to go by. */
const BOUNDARY = 66;

type Module = PlantItem & { module: ModuleInfo };

/** What's asked of it by hand: how many channels a row takes, its sheet's title, the rows left out, and whether one shares the sheet of the row above. */
export interface SheetsAsk {
  cuts?: Readonly<Record<string, number>>;
  titles?: Readonly<Record<string, string>>;
  out?: ReadonlySet<string>;
  shares?: Readonly<Record<string, boolean>>;
  /** The most channels on a view (18:15); none said, as many as fit. */
  most?: number;
}
/** A module's view it'd place: some of its channels, or all of it where it has none; or a controller's map. */
export interface ModuleSheet {
  /** Its module and the first of its channels: what's asked of it by hand is kept by this. */
  key: string;
  /** Empty on a map's row, which has its controller. */
  module: string;
  map?: string;
  /** The map with its IO, as long as that fits a sheet. */
  io?: boolean;
  first: number;
  count: number;
  /** How many of its channels are left from the first, one after another: the most it could take. */
  most: number;
  title: string;
  /** Which of the sheets made it's on, from 0; none where it's left out. */
  sheet?: number;
  shares: boolean;
  /** The plant with a point on its channels, in their order. */
  plant: string[];
  /** How wide its sheet's modules are, and the plant under them, in units; over `SHEET_ROOM`, it doesn't fit. */
  wide: number;
  under: number;
}

/** What things take across a sheet, each worked out once. */
class Room {
  #views = new Map<string, number>();
  #plant = new Map<string, number>();
  readonly on: Map<string, { plant: PlantItem; point: string }[]>;
  constructor(readonly project: Project) {
    this.on = new Map();
    for (const it of project.plant) {
      if (it.module) continue;
      for (const q of it.points ?? []) if (q.channel) this.on.set(`${q.channel.module} ${q.channel.point}`, [...(this.on.get(`${q.channel.module} ${q.channel.point}`) ?? []), { plant: it, point: q.name }]);
    }
  }
  /** The points on a run of a module's channels, by plant, in the channels' order. */
  under(m: PlantItem, first: number, count: number): Map<PlantItem, string[]> {
    const out = new Map<PlantItem, string[]>();
    for (const ch of (m.points ?? []).slice(first, first + count)) for (const x of this.on.get(`${m.id} ${ch.name}`) ?? []) out.set(x.plant, [...(out.get(x.plant) ?? []), x.point]);
    return out;
  }
  view(m: Module, first: number, count: number): number {
    const key = `${m.id} ${first} ${count}`;
    if (!this.#views.has(key)) {
      const pts = m.points ?? [];
      const mine = new Set(pts.slice(first, first + count).flatMap((q) => q.pins));
      const inOne = new Set(pts.flatMap((q) => q.pins));
      const show = m.terminals.filter((t) => mine.has(t) || (!inOne.has(t) && first === 0));
      this.#views.set(key, this.#width(m, show, { pmod: moduleParam(m, this.project) }));
    }
    return this.#views.get(key)!;
  }
  /**
   * A plant's points as they'd be drawn under it: its box, or its name where that's wider. One by a relay (v0.9 E890) has
   * the relay there, its plant on a sheet of its own.
   */
  plantWidth(it: PlantItem, all: readonly string[]): number {
    const by = new Set((it.points ?? []).filter((q) => q.goesTo === "relay").map((q) => q.name));
    const names = all.filter((n) => !by.has(n));
    const relays = (all.length - names.length) * (RELAY_W + GAP);
    if (!names.length) return relays - GAP;
    const io = (it.points ?? []).filter((q) => q.channel && !by.has(q.name));
    // All of it there, it's drawn whole, its power with it; else those points alone.
    const whole = io.every((q) => names.includes(q.name));
    const key = `${it.id} ${whole ? "" : names.join("|")}`;
    if (!this.#plant.has(key)) {
      const pins = new Set((it.points ?? []).filter((q) => whole || names.includes(q.name)).flatMap((q) => q.pins));
      const box = this.#width(it, it.terminals.filter((t) => pins.has(t) || (whole && !(it.points ?? []).length)), it.mark ? { pmark: it.mark } : {});
      const name = Math.max(textWidth(plantLabel(it), textUnits("tag")), ...it.description.split("\n").map((l) => textWidth(l, textUnits("detail"))));
      this.#plant.set(key, Math.max(box, Math.min(NAME_W, name)));
    }
    return this.#plant.get(key)! + relays;
  }
  plants(m: PlantItem, first: number, count: number): number {
    const ws = [...this.under(m, first, count)].map(([it, names]) => this.plantWidth(it, names));
    return ws.reduce((a, w) => a + w, 0) + GAP * Math.max(0, ws.length - 1);
  }
  #width(it: PlantItem, show: string[], more: Element["params"]): number {
    const params = { plant: it.id, terms: it.terminals.join(","), show: show.join(","), ppins: plantPinsParam(it, this.project, new Set(show)), ...(numbersHidden(it) ? { phide: true } : {}), ...more };
    return viewLeastWidth({ id: "", symbol: "plant-view", tag: "", label: "", pos: [0, 0], rot: 0, zone: "internal", links: [], params } as Element);
  }
}

/** A controller's map as it'd be on a sheet, with its IO or without. */
function mapSize(project: Project, ctrl: string, io: boolean): { w: number; h: number } {
  const el = { id: "", symbol: "ctrlmap", tag: "", label: "", pos: [0, 0], rot: 0, zone: "internal", links: [], params: { ctrl, width: MAP_W, io } } as Element;
  return localGeometry(el, { tag: "", modules: mapEntriesOf(project, el) }).body;
}

/** What *Place sheets* would make, a row a module's view, in rail order. */
export function moduleSheets(project: Project, ask: SheetsAsk = {}): ModuleSheet[] {
  const room = roomOf(project);
  const ctrls = controllersInOrder(project);
  const rows: ModuleSheet[] = [];
  let sheet = -1;
  /** What the sheet being filled has across it already, and whether all of it is modules with no channels. */
  let has = { wide: 0, under: 0, plain: false };
  /** The map has its sheet to itself. */
  let afterMap = false;
  /** Whose modules they are, where a project has more than one controller. */
  const lead = (c: Controller) => (ctrls.length > 1 ? `${controllerTag(project, c) || c.description || "Controller"} · ` : "");
  for (const { ctrl, modules } of ctrls) {
    const first = (x: PlantItem) => !moduleType(x.module!.type).channels;
    const order: (PlantItem | undefined)[] = [...modules.filter(first), undefined, ...modules.filter((x) => !first(x))];
    for (const mod of order) {
      if (!mod) {
        // The map: once, of a controller with more than its host.
        if (modules.length < 2 || project.pages.some((pg) => pg.elements.some((e) => e.symbol === "ctrlmap" && (String(e.params.ctrl || ctrls[0]!.ctrl.id) === ctrl.id)))) continue;
        const key = `map:${ctrl.id}`;
        const gone = !!ask.out?.has(key);
        if (!gone) sheet++;
        afterMap = !gone;
        rows.push({ key, module: "", map: ctrl.id, io: mapSize(project, ctrl.id, true).h <= MAP_H, first: 0, count: 0, most: 0, title: `${lead(ctrl)}IO module overview`, ...(gone ? {} : { sheet }), shares: false, plant: [], wide: 0, under: 0 });
        continue;
      }
      const m = mod as Module;
      if (moduleDrawn(project, m)) continue;
      const mine: ModuleSheet[] = [];
      for (const run of runsLeft(project, m)) {
        let at = run.first;
        const end = run.first + run.count;
        while (at < end || (!run.count && !mine.length)) {
          const key = `${m.id}:${at}`;
          const left = end - at;
          const gone = !!ask.out?.has(key);
          // A power supply, a host and an adapter go on one sheet by themselves, as far as they fit.
          const plain = !run.count || !room.under(m, at, left).size && !moduleType(m.module.type).channels;
          const shares = !gone && sheet >= 0 && !afterMap && (ask.shares?.[key] ?? (plain && has.plain && has.wide + BESIDE + room.view(m, at, run.count ? left : 0) <= SHEET_ROOM));
          const base = shares ? has : { wide: 0, under: 0 };
          const count = run.count ? Math.max(1, Math.min(left, ask.cuts?.[key] ?? fits(room, m, at, left, base, moduleType(m.module.type).channels ? ask.most : undefined))) : 0;
          if (!gone && !shares) sheet++;
          const wide = room.view(m, at, count) + (base.wide ? base.wide + BESIDE : 0);
          const u = room.plants(m, at, count);
          const under = u + (base.under && u ? base.under + GAP : base.under);
          if (!gone) (has = { wide, under, plain: plain && (!shares || has.plain) }), (afterMap = false);
          mine.push({ key, module: m.id, first: at, count, most: left, title: "", ...(gone ? {} : { sheet }), shares, plant: [...room.under(m, at, count).keys()].map((x) => x.id), wide, under });
          at += Math.max(1, count);
        }
      }
      // Its number on the rail, as its own heading has it, and its channels on that sheet (18:08): *Module 2 · DI1–8*.
      const n = ctrl.slots.findIndex((s) => s.module === m.id) + 1;
      for (const r of mine) r.title = `${lead(ctrl)}Module ${n} · ${moduleType(m.module.type).channels && r.count ? channelsShort(m, r.first, r.count) : moduleTypeName(m.module)}`;
      rows.push(...mine);
    }
  }
  // A sheet's title is its first row's, with those that share it after; one typed on its first row is the sheet's.
  const bySheet = new Map<number, ModuleSheet[]>();
  for (const r of rows) if (r.sheet !== undefined) bySheet.set(r.sheet, [...(bySheet.get(r.sheet) ?? []), r]);
  for (const rs of bySheet.values()) {
    const title = ask.titles?.[rs[0]!.key] ?? rs.map((r) => r.title).join(", ");
    for (const r of rs) {
      r.title = title;
      Object.assign(r, { wide: rs[rs.length - 1]!.wide, under: rs[rs.length - 1]!.under });
    }
  }
  return rows;
}
/** A module's channels no view draws yet, in runs one after another; a module with none, one empty run. */
function runsLeft(project: Project, m: PlantItem): { first: number; count: number }[] {
  const left = undrawnChannels(project, m);
  if (!(m.points ?? []).length) return viewsOf(project, m.id).length ? [] : [{ first: 0, count: 0 }];
  const out: { first: number; count: number }[] = [];
  for (const i of left) {
    const last = out[out.length - 1];
    if (last && last.first + last.count === i) last.count++;
    else out.push({ first: i, count: 1 });
  }
  return out;
}
/**
 * How many of a module's channels go on a sheet: all that are left where they fit with their plant under them, else
 * shared out over as few sheets as they need, as evenly as they go, or up to the most there's to be on a view; a plant's
 * channels kept together wherever they can be with no sheet more for it.
 */
function fits(room: Room, m: Module, first: number, left: number, has: { wide: number; under: number }, limit = Infinity): number {
  const ok = (at: number, n: number, on = { wide: 0, under: 0 }) =>
    room.view(m, at, n) + (on.wide ? on.wide + BESIDE : 0) <= SHEET_ROOM && room.plants(m, at, n) + (on.under ? on.under + GAP : 0) <= SHEET_ROOM;
  if (left <= limit && ok(first, left, has)) return left;
  const splits = (cut: number) => [...room.under(m, first, left)].some(([it]) => {
    const at = (m.points ?? []).flatMap((q, i) => ((room.on.get(`${m.id} ${q.name}`) ?? []).some((x) => x.plant === it) ? [i] : []));
    return at.some((i) => i < cut) && at.some((i) => i >= cut);
  });
  const most = (at: number, n: number, on = { wide: 0, under: 0 }, lim = limit) => {
    let c = Math.min(n, lim);
    while (c > 1 && !ok(at, c, on)) c--;
    if (c === n) return c;
    let k = c;
    while (k > 1 && splits(at + k)) k--;
    return splits(at + k) ? c : k;
  };
  const need = (at: number, lim = limit) => {
    let n = 0;
    for (; at < first + left; n++) at += most(at, first + left - at, undefined, lim);
    return n;
  };
  // Where the most there's to be on a view is what makes the sheets, each is filled to it; else they're shared evenly.
  const filled = limit < Infinity && need(first) > need(first, Infinity);
  // Beside another module: its share of its channels, as many as there's room for, never leaving a channel or two over.
  if (has.wide || has.under) {
    const c = most(first, left, has);
    if (c === left) return c;
    const want = filled ? c : Math.min(c, Math.ceil(left / (1 + need(first + c))));
    const near = Array.from({ length: c }, (_, i) => i + 1).sort((a, b) => Number(splits(first + a)) - Number(splits(first + b)) || Math.abs(a - want) - Math.abs(b - want));
    return near[0]!;
  }
  const sheets = need(first);
  const even = filled ? limit : Math.ceil(left / sheets);
  const tries = [...Array(left - 1).keys()].map((i) => i + 1).filter((n) => n <= limit && ok(first, n) && need(first + n) <= sheets - 1);
  tries.sort((a, b) => Number(splits(first + a)) - Number(splits(first + b)) || Math.abs(a - even) - Math.abs(b - even) || b - a);
  return tries[0] ?? most(first, left);
}

/** The height of the boundary on most sheets with a module on them, else on most that have one, else the usual. */
export function usualBoundary(project: Project): number {
  const count = (ys: number[]) => [...ys.reduce((m, y) => m.set(y, (m.get(y) ?? 0) + 1), new Map<number, number>())].sort((a, b) => b[1] - a[1])[0]?.[0];
  const mods = new Set(project.plant.filter((p) => p.module).map((p) => p.id));
  const has = project.pages.filter((p) => p.boundaryY !== null);
  return count(has.filter((p) => p.elements.some((e) => e.symbol === "plant-view" && mods.has(String(e.params.plant)))).map((p) => p.boundaryY!)) ?? count(has.map((p) => p.boundaryY!)) ?? BOUNDARY;
}
/** Where they'd go by themselves: after the last sheet with a module on it, else the last sheet that isn't a layout. */
export function usualStart(project: Project): number {
  const mods = new Set(project.plant.filter((p) => p.module).map((p) => p.id));
  const sheets = project.pages.filter((p) => !p.surface);
  const last = (f: (p: Page) => boolean) => sheets.reduce((at, p, i) => (f(p) ? i + 1 : at), 0);
  return (last((p) => p.elements.some((e) => e.symbol === "plant-view" && mods.has(String(e.params.plant)))) || last((p) => !p.ga)) + 1;
}

/** The sheets made, from sheet `at` on, each with its modules side by side along its top, spread across `wide` hundredths of it and centred. */
export function placeModuleSheets(project: Project, rows: readonly ModuleSheet[], at: number, boundary: number | null, wide = WIDE): Page[] {
  const made: Page[] = [];
  const placed: Element[] = [];
  const sheets = Math.max(-1, ...rows.map((r) => r.sheet ?? -1)) + 1;
  for (let n = 0; n < sheets; n++) {
    const mine = rows.filter((r) => r.sheet === n);
    if (!mine.length) continue;
    const page = addPage(project, mine[0]!.title);
    movePage(project, page.id, at - 1 + made.length);
    const map = mine.find((r) => r.map);
    if (map) {
      const size = mapSize(project, map.map!, !!map.io);
      addElement(project, page.id, "ctrlmap", [Math.max(3, Math.round((AREA_UNITS.w - size.w) / 2)), 5], { params: { ctrl: map.map!, width: MAP_W, io: !!map.io } });
      made.push(page);
      continue;
    }
    const els = mine.map((r) => {
      const m = project.plant.find((p) => p.id === r.module)!;
      const chans = (m.points ?? []).slice(r.first, r.first + r.count);
      return placePlantView(project, page.id, m.id, [AREA_UNITS.w / 2, 30], chans.length ? [chans[0]!.pins[0]!, chans[chans.length - 1]!.pins[0]!] : undefined);
    });
    // As wide as that's to be between them, each by its own size, and never narrower than they need.
    const least = els.map((el) => viewLeastWidth(el));
    const all = least.reduce((a, w) => a + w, 0);
    const room = Math.min(SHEET_ROOM, Math.round((AREA_UNITS.w * wide) / 100)) - BESIDE * (els.length - 1);
    if (room > all) els.forEach((el, i) => (el.params.span = Math.floor((least[i]! * room) / all)));
    const bodies = els.map((el) => localGeometry(el, "").body);
    let x = (AREA_UNITS.w - bodies.reduce((a, b) => a + b.w, 0) - BESIDE * (els.length - 1)) / 2;
    els.forEach((el, i) => {
      el.pos = [Math.round(x - bodies[i]!.x), Math.round(TOP - bodies[i]!.y)];
      x += bodies[i]!.w + BESIDE;
    });
    setBoundary(project, page.id, boundary);
    placed.push(...els);
    made.push(page);
  }
  // Each as tall as the tallest, once they're all there (E752): one placed before it grew up from its foot, past the sheet's top.
  for (const el of placed) el.pos = [el.pos[0], Math.round(TOP - localGeometry(el, "").body.y)];
  return made;
}

const rooms = new WeakMap<Project, Room>();
const roomOf = (project: Project): Room => {
  let r = rooms.get(project);
  if (!r) rooms.set(project, (r = new Room(project)));
  return r;
};
/** How many of its channels a row could take, from one to all that are left, and whether each fits a sheet by itself. */
export function sheetCuts(project: Project, row: Pick<ModuleSheet, "module" | "first" | "most">): { count: number; fits: boolean; plant: number }[] {
  const m = project.plant.find((p) => p.id === row.module) as Module | undefined;
  if (!m) return [];
  const room = roomOf(project);
  return Array.from({ length: row.most }, (_, i) => ({ count: i + 1, fits: room.view(m, row.first, i + 1) <= SHEET_ROOM && room.plants(m, row.first, i + 1) <= SHEET_ROOM, plant: room.under(m, row.first, i + 1).size }));
}
/** A run of a module's channels for a title: *DI1–8*. */
function channelsShort(m: PlantItem, first: number, count: number): string {
  const c = (m.points ?? []).slice(first, first + count).map((q) => q.name);
  const [a, b] = [/^(.*?)(\d+)$/.exec(c[0] ?? ""), /^(.*?)(\d+)$/.exec(c[c.length - 1] ?? "")];
  return c.length < 2 ? (c[0] ?? "") : a && b && a[1] === b[1] ? `${a[1]}${a[2]}–${b[2]}` : `${c[0]}–${c[c.length - 1]}`;
}
/** A run of a module's channels as it's said: *DI1 to DI8*, *DO3*; none for a module with none. */
export function channelsSaid(m: PlantItem | undefined, first: number, count: number): string {
  const c = (m?.points ?? []).slice(first, first + count).map((q) => q.name);
  return c.length > 1 ? `${c[0]} to ${c[c.length - 1]}` : (c[0] ?? "");
}

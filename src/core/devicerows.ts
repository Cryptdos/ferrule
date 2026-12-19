/**
 * Design's Devices view (v0.5 A70, design-design-workbench.md §8): everything
 * in the job that needs a real device, in one list, each with the device it
 * is. One row for each drawn part, one for each terminal strip, and one for
 * each module and plant item, in the field or in the panel.
 */
import { SUITS, earthBarSize, deviceById, stripCommonDevice, deviceSize, gaSizes, moduleGaSize, sizeKey, suitsKey } from "./ga";
import { suitsKind, type ProjectDevice } from "./devices";
import { EARTH_BAR, type Element, type Project } from "./model";
import { moduleTypeName, viewsOf } from "./modules";
import { deviceKeySuits, plantLabel } from "./ops";
import { getSymbol, isolatorAux } from "./symbols";
import { slavesOf } from "./xref";
import { PAN_START, panOf, panSize } from "./pan";
import { SHELF_START, shelfSays } from "./shelf";
import { displayTag } from "./tags";
import { resolveFields } from "./fields";
import { stripTerminals } from "./strips";

export type DeviceGroup = "coils" | "switchgear" | "door" | "other" | "strips" | "controller" | "plant";

/** The groups, in the order they're listed. */
export const DEVICE_GROUPS: { key: DeviceGroup; label: string }[] = [
  { key: "coils", label: "Coils" },
  { key: "switchgear", label: "Breakers, isolators and fuses" },
  { key: "door", label: "Lamps, push buttons and selectors" },
  { key: "other", label: "Blocks and transformers" },
  { key: "strips", label: "Terminal strips" },
  { key: "controller", label: "Controller" },
  { key: "plant", label: "Plant" },
];

export interface DeviceRow {
  /** `el:<element id>`, `strip:<name>` or `plant:<plant id>`: what `setDevices` takes. */
  key: string;
  group: DeviceGroup;
  tag: string;
  /** What it is, in a few words: "Coil, relay · Supply fan run". */
  what: string;
  /** Its type, for *Pick by type* (v0.8 E108): "Coil, relay", "Indicator lamp", "Terminal strip", "Plant". */
  type: string;
  /** The SUITS keys a device for it may have: a device of one of them (v0.9 E49: one suiting *Anything* none). */
  suits: string[];
  device?: ProjectDevice;
  /**
   * A strip (v0.8 E316): every device it uses (its terminals', ends', markers' and plates'), and whether each terminal
   * has one: a strip is done when every terminal has a device, whichever.
   */
  uses?: string[];
  done?: boolean;
  /** The sheet it's first on, for sorting; 0 for plant not drawn yet. */
  sheet: number;
}

const GROUP_OF: Record<string, DeviceGroup> = {
  relay: "coils",
  contactor: "coils",
  timer: "coils",
  mcb: "switchgear",
  isolator: "switchgear",
  fuse: "switchgear",
  lamp: "door",
  pushbutton: "door",
  selector: "door",
  panelSwitch: "switchgear",
};

/** What kind of part it is, in a few words: *Coil, relay*, *Indicator lamp*. */
function partKind(project: Project, el: Element): string {
  const k = suitsKey(project, el);
  return k === "relay" ? "Coil, relay" : k === "contactor" ? (el.symbol === "coil" ? "Coil, contactor" : "Contactor") : k === "timer" ? "Coil, timer" : (SUITS.find((s) => s.key === k)?.label ?? getSymbol(el.symbol)?.name ?? el.symbol);
}

/** What a part is, in a few words: its kind, then its label. */
function partWhat(project: Project, el: Element): string {
  const kind = partKind(project, el);
  const label = resolveFields(el.label, project).replace(/\s+/g, " ").trim();
  return label ? `${kind} · ${label}` : kind;
}

/** Every row of the Devices view, grouped in order, each group by sheet then tag. */
export function deviceRows(project: Project): DeviceRow[] {
  const rows: DeviceRow[] = [];
  const strips = new Map<string, { n: number; sheet: number }>();
  for (const pg of project.pages) {
    if (pg.ga) continue;
    for (const el of pg.elements) {
      if (!sizeKey(project, el)) continue;
      if (el.symbol === "terminal") {
        const s = String(el.params.strip ?? "X1");
        const was = strips.get(s);
        strips.set(s, { n: (was?.n ?? 0) + 1, sheet: was?.sheet ?? pg.number });
        continue;
      }
      const k = suitsKey(project, el);
      if (!k) continue;
      const group = k === "contactor" && el.symbol !== "coil" ? "switchgear" : (GROUP_OF[k] ?? "other");
      rows.push({ key: `el:${el.id}`, group, tag: displayTag(el, project), what: partWhat(project, el), type: partKind(project, el), suits: [k], device: deviceById(project, el.device), sheet: pg.number });
    }
  }
  for (const [name, s] of strips) {
    const key = `strip:${name}`;
    const ts = stripTerminals(project, name);
    const st = project.strips?.[name] ?? {};
    const uses = [...new Set([...ts.map((e) => e.device), st.clampDevice, st.carrierDevice, st.plateDevice].filter((d): d is string => !!d && !!deviceById(project, d)))];
    const done = ts.every((e) => !!deviceById(project, e.device));
    rows.push({ key, group: "strips", tag: name, what: `${s.n} terminal${s.n === 1 ? "" : "s"}`, type: "Terminal strip", suits: deviceKeySuits(project, key) ?? [], device: stripCommonDevice(project, ts.map((e) => e.id)), uses, done, sheet: s.sheet });
  }
  // Each earth bar on the layout (v0.8 E149): no tag, by its size, with the other blocks.
  for (const pg of project.pages)
    for (const it of pg.gaItems ?? []) {
      // A pan assembly (v0.9 E153), by its tag.
      if (it.kind === "assembly") {
        const s = panOf(project, it);
        rows.push({ key: `asm:${it.id}`, group: "other", tag: it.tag ?? "", what: `Pan assembly · ${s.ways} ways, ${s.poles === 3 ? "three pole" : "single pole"}`, type: "Pan assembly", suits: ["assembly"], device: deviceById(project, it.device), sheet: pg.number });
        continue;
      }
      // A shelf (v0.9 E196), by its tag.
      if (it.kind === "shelf") {
        const dev = deviceById(project, it.device);
        rows.push({ key: `shelf:${it.id}`, group: "other", tag: it.tag ?? "", what: `Metal shelf · ${shelfSays({ w: it.w, h: it.h, d: dev?.d ?? SHELF_START.d })}`, type: "Metal shelf", suits: ["shelf"], device: dev, sheet: pg.number });
        continue;
      }
      if (it.kind !== "earthbar") continue;
      const z = earthBarSize(it);
      rows.push({ key: `ebar:${it.id}`, group: "other", tag: "", what: `Earth bar · ${z.hole}, ${z.points} ways, ${z.length} × ${z.width} mm`, type: "Earth bar", suits: ["earthBar"], device: deviceById(project, it.device), sheet: pg.number });
    }
  for (const it of project.plant) {
    const sheet = viewsOf(project, it.id)[0]?.page.number ?? 0;
    if (it.module) {
      rows.push({ key: `plant:${it.id}`, group: "controller", tag: plantLabel(it), what: moduleTypeName(it.module), type: "Controller module", suits: ["module"], device: deviceById(project, it.device), sheet });
      continue;
    }
    const where = it.inPanel ? "panel" : "field";
    rows.push({ key: `plant:${it.id}`, group: "plant", tag: plantLabel(it), what: [it.description, where].filter(Boolean).join(" · "), type: "Plant", suits: ["plant"], device: deviceById(project, it.device), sheet });
  }
  const order = new Map(DEVICE_GROUPS.map((g, i) => [g.key, i]));
  // The controller keeps rail order; the rest go by sheet, then tag.
  const rail = new Map((project.controllers ?? []).flatMap((c) => c.slots.map((s, i) => [s.module ?? "", i] as const)));
  return rows.sort(
    (a, b) =>
      order.get(a.group)! - order.get(b.group)! ||
      (a.group === "controller" ? (rail.get(a.key.slice(6)) ?? 0) - (rail.get(b.key.slice(6)) ?? 0) : 0) ||
      (a.group === "plant" ? 0 : a.sheet - b.sheet) ||
      a.tag.localeCompare(b.tag, undefined, { numeric: true }),
  );
}


/** Does a device suit a row: made for the kind of thing it is (v0.9 E49: `suitsKind`). */
export const deviceSuits = (d: Pick<ProjectDevice, "kind">, row: Pick<DeviceRow, "suits">): boolean =>
  row.suits.length ? row.suits.some((k) => suitsKind(d, k)) : !d.kind;

/** Whether a row has its device (a strip: every terminal has one, v0.8 E316). */
export const rowHasDevice = (r: DeviceRow): boolean => r.done ?? !!r.device;

/**
 * Whether a row's thing needs a device (v0.9 E213, E214), read alike by Design's *No device* and Check's line. An earth
 * bar's size is worked out from its thread and ways, so a device is only for one of a size of its own; a terminal strip's
 * devices are its terminals', and what they take and draw is nothing: Check says those by strip.
 */
export const rowNeedsDevice = (r: DeviceRow): boolean => r.type !== "Earth bar" && r.group !== "strips";
/** What's left to give a device: what needs one and has none. */
export const rowLeft = (r: DeviceRow): boolean => rowNeedsDevice(r) && !rowHasDevice(r);

/** A strip's terminals by device (v0.9 E214): each device with how many have it, the most first, and how many have none. */
export function stripDevices(project: Project, strip: string): { devices: { device: ProjectDevice; n: number }[]; none: number; terminals: number } {
  const ts = stripTerminals(project, strip);
  const by = new Map<string, number>();
  let none = 0;
  for (const e of ts) {
    if (deviceById(project, e.device)) by.set(e.device!, (by.get(e.device!) ?? 0) + 1);
    else none++;
  }
  return { devices: [...by].map(([id, n]) => ({ device: deviceById(project, id)!, n })).sort((a, b) => b.n - a.n || a.device.name.localeCompare(b.device.name)), none, terminals: ts.length };
}

/** The devices a row uses (a strip: all of them, v0.8 E316). */
export const rowDevices = (r: DeviceRow): string[] => r.uses ?? (r.device ? [r.device.id] : []);

export function rowsUsing(rows: DeviceRow[], deviceId: string): DeviceRow[] {
  return rows.filter((r) => (r.uses ? r.uses.includes(deviceId) : r.device?.id === deviceId));
}

/**
 * A new device for a row (`+ Device`, v0.5 A70): what it suits and the size
 * the row has today with no device, so it starts where the drawing is.
 */
export function newDeviceFor(project: Project, key: string | undefined): { kind: string; w: number; h: number } {
  const plain = { kind: "", w: 20, h: 40 };
  if (!key) return plain;
  const [kind, ...rest] = key.split(":");
  const id = rest.join(":");
  const suits = deviceKeySuits(project, key);
  if (!suits) return plain;
  const sizes = gaSizes(project);
  if (kind === "strip") return { kind: "terminal", w: sizes.terminal!.w, h: sizes.terminal!.h };
  if (kind === "ebar") return { kind: "earthBar", w: EARTH_BAR.w, h: EARTH_BAR.h };
  if (kind === "asm") return { kind: "assembly", ...panSize(PAN_START) };
  if (kind === "shelf") return { kind: "shelf", ...SHELF_START };
  if (kind === "plant") {
    const it = project.plant.find((x) => x.id === id)!;
    return { kind: suits[0]!, ...moduleGaSize(project, { ...it, device: undefined }) };
  }
  const el = project.pages.flatMap((pg) => pg.elements).find((e) => e.id === id)!;
  return { kind: suits[0]!, ...deviceSize(project, { ...el, device: undefined }) };
}

/** The types in the view, with how many rows of each (v0.8 E108), in the order rows are listed. */
export function rowTypes(rows: DeviceRow[]): { type: string; n: number }[] {
  const out = new Map<string, number>();
  for (const r of rows) out.set(r.type, (out.get(r.type) ?? 0) + 1);
  return [...out].map(([type, n]) => ({ type, n }));
}

/**
 * Where a row's thing is on the drawing (v0.8 E265, E266): a part itself, a plant's first view, a strip's first
 * terminal, an earth bar on its layout; for *Go to it* and *Used by*.
 */
export function rowTarget(project: Project, key: string): string | undefined {
  const [kind, ...rest] = key.split(":");
  const id = rest.join(":");
  if (kind === "el" || kind === "ebar" || kind === "asm" || kind === "shelf") return id;
  if (kind === "plant") return viewsOf(project, id)[0]?.el.id;
  if (kind === "strip") return project.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "terminal" && String(e.params.strip ?? "X1") === id)?.id;
  return undefined;
}

/**
 * Is a row's thing on a layout (v0.8 E265's *Not placed*): a part on a GA sheet, a strip with a terminal placed, a
 * module, a plant in the panel; an earth bar always is. Field plant isn't placed.
 */
export function rowPlaced(project: Project, key: string): boolean {
  const [kind, ...rest] = key.split(":");
  const id = rest.join(":");
  if (kind === "ebar" || kind === "asm" || kind === "shelf") return true;
  const onGa = (pred: (refs: string[], module?: string) => boolean) => project.pages.some((pg) => (pg.gaItems ?? []).some((it) => it.kind === "device" && pred(it.refs ?? [], it.module)));
  if (kind === "el") return onGa((refs) => refs.includes(id));
  if (kind === "strip") {
    const terms = new Set(project.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "terminal" && String(e.params.strip ?? "X1") === id).map((e) => e.id));
    return onGa((refs) => refs.some((r) => terms.has(r)));
  }
  if (kind === "plant") {
    const it = project.plant.find((p) => p.id === id);
    if (it?.module) return onGa((_, m) => m === id);
    const views = new Set(viewsOf(project, id).map((v) => v.el.id));
    return onGa((refs) => refs.some((r) => views.has(r)));
  }
  return false;
}

/** How many poles a coil's contacts use (its symbol's own, and the Contacts it drives), as Check counts them (v0.8 E363). */
export function polesUsed(project: Project, el: Element): number {
  if (el.symbol !== "coil") return 0;
  return slavesOf(project, el).reduce((n, s) => n + (s.el.symbol === "isolator" ? (Number(s.el.params.poles) || 1) + isolatorAux(s.el).length : 1), 0);
}

/** What the parts in some rows need of a device (v0.8 E348, a part's *Device* step): the poles the most of them use. */
export function rowsNeed(project: Project, rows: readonly DeviceRow[]): { poles: number; by?: string } {
  let poles = 0;
  let by: string | undefined;
  for (const r of rows) {
    if (!r.key.startsWith("el:")) continue;
    const id = r.key.slice(3);
    const el = project.pages.flatMap((p) => p.elements).find((e) => e.id === id);
    const n = el ? polesUsed(project, el) : 0;
    if (n > poles) {
      poles = n;
      by = r.tag;
    }
  }
  return { poles, ...(by ? { by } : {}) };
}

/**
 * Why a device can't be given to these parts (v0.8 E348: *what isn't offered is shown with why*), or undefined where
 * it can: a kind that isn't theirs, or fewer poles than one of them uses.
 */
export function whyNot(project: Project, rows: readonly DeviceRow[], d: Pick<ProjectDevice, "kind" | "poles">): string | undefined {
  const off = rows.find((r) => !deviceSuits(d, r));
  if (off) return d.kind ? `it's ${SUITS.find((s) => s.key === d.kind)?.label.toLowerCase() ?? d.kind}: not for ${off.type.toLowerCase()}` : `it suits Anything: set what it suits to give it to ${off.type.toLowerCase()}`;
  const need = rowsNeed(project, rows);
  if (need.poles && typeof d.poles === "number" && d.poles < need.poles) return `${d.poles} pole${d.poles === 1 ? "" : "s"}: ${need.by} uses ${need.poles}`;
  return undefined;
}

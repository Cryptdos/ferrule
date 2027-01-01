/**
 * Keys 1 to 6 pick a part (v0.6 E20) from the hotbar (v0.9 E76): each workbench with a list (Draft, Annotate,
 * Layout) has a bar of six, set by dragging a part from its list onto a square, kept for this browser, and empty to
 * start. The lists themselves are here, in the order they're drawn, so the Browser, the bar and the keys read one
 * place.
 */
import { listSymbols } from "../core/symbols";
import type { GaItem } from "../core/model";
import type { IconName } from "./icons";
import type { Editor } from "./editor.svelte";
import { sheetTakes } from "../core/ga";
import { SHOWN_PLATE } from "../core/shownplate";

/** One entry in Draft's or Annotate's list: a part to place, or a drawing tool. */
export interface PaletteItem {
  key: string;
  name: string;
  group: string;
  symbol?: string;
  icon?: IconName;
  params?: Record<string, string>;
  tool?: "section" | "cloud" | "polygon" | "ga-dim";
  /** It opens a list to pick from first (v0.9 E926): one of the panel's label plates. */
  opens?: "plates";
}

/**
 * Draft's or Annotate's list, in the order it's drawn: by group, each group
 * where its first part comes. Each workbench shows only its own parts:
 * electrics in Draft; in Annotate, text, boxes and plates with the section,
 * cloud, picture and logo (T2).
 */
export function paletteItems(bench: "draft" | "annotate"): PaletteItem[] {
  const parts: PaletteItem[] = listSymbols()
    .filter((s) => s.palette && (s.bench ?? "draft") === bench)
    .map((s): PaletteItem =>
      // A polygon is drawn corner by corner with its own tool, not placed in one click.
      s.id === "polygon"
        ? { key: "tool:polygon", name: s.name, group: s.group, symbol: s.id, tool: "polygon" }
        : s.id === SHOWN_PLATE
          ? { key: s.id, name: `${s.name}…`, group: s.group, symbol: s.id, icon: "plate", opens: "plates" }
        : { key: s.id, name: s.name, group: s.group, symbol: s.id, icon: s.id === "image" ? "picture" : undefined },
    );
  const all =
    bench === "annotate"
      ? [
          // *Dimension* with the other annotate tools (v0.9 E535, E536: the browser's own before, dragged as Panel's, so
          // Annotate's hotbar refused it): on a layout sheet, a view's or a detail's dimensions.
          { key: "tool:ga-dim", name: "Dimension", group: "Drawing", icon: "dimension" as const, tool: "ga-dim" as const },
          { key: "tool:section", name: "Section", group: "Drawing", icon: "section" as const, tool: "section" as const },
          { key: "tool:cloud", name: "Revision cloud", group: "Drawing", icon: "cloud" as const, tool: "cloud" as const },
          ...parts,
        ]
      : parts;
  const groups = new Map<string, PaletteItem[]>();
  for (const it of all) groups.set(it.group, [...(groups.get(it.group) ?? []), it]);
  return [...groups.values()].flat();
}

type GaToolKey = "ga-rail" | "ga-trunking" | "ga-dim" | "ga-label" | "ga-detail" | "ga-device" | "ga-earthbar" | "ga-pan";
/** Layout's tools, in the order they're listed. */
export const GA_TOOLS: { tool: GaToolKey; kind: GaItem["kind"]; name: string; icon: "rail" | "trunking" | "dimension" | "plate" | "detail" | "earthbar" | "pan"; how: string }[] = [
  { tool: "ga-rail", kind: "rail", name: "DIN rail", icon: "rail", how: "Drag along where it goes (35 mm); between two runs of trunking it's held midway, Alt for free." },
  { tool: "ga-trunking", kind: "trunking", name: "Trunking", icon: "trunking", how: "Click where it starts, then where it ends, at the width in use; it butts up to the runs it meets." },
  { tool: "ga-dim", kind: "dim", name: "Dimension", icon: "dimension", how: "Click each point (it snaps to edges and middles), then double-click where the line goes." },
  { tool: "ga-label", kind: "label", name: "Label plate", icon: "plate", how: "Click where it goes on the door; set its text and size in its properties." },
  { tool: "ga-device", kind: "device", name: "Generic part", icon: "plate", how: "Click where it goes: what's purely physical and on no schematic: a tray, a shelf, a bracket, a grommet, a drawing pocket, a louvre. Set its name, tag, size, depth and cut-out in its properties; another part can stand on it." },
  { tool: "ga-detail", kind: "detail", name: "Detail", icon: "detail", how: "Drag a box round an area to show it larger on a layout sheet; give it a title in its properties." },
  // An earth bar (v0.8 E149): a part of its own, with no tag. Last, so the number keys pick what they did.
  { tool: "ga-earthbar", kind: "earthbar", name: "Earth bar", icon: "earthbar", how: "Click where it goes on the backplate; pick its thread and ways in its properties." },
  // A pan assembly (v0.9 E153): a board's chassis, one piece, its parts then placed on its ways.
  { tool: "ga-pan", kind: "assembly", name: "Pan assembly", icon: "pan", how: "Click where it goes on the backplate; its ways, its incomer's place and its bars are its device's. Breakers go on its ways from Place parts…, the incomer in its place." },
];

export type KeyBench = "draft" | "annotate" | "layout";
/** How many number keys pick a part: the hotbar's squares (v0.9 E76). */
export const PART_KEYS = 6;
type Bar = Partial<Record<KeyBench, string[]>>;

/** A workbench's list as key and name. */
function benchList(bench: KeyBench): { key: string; name: string }[] {
  return bench === "layout" ? GA_TOOLS.map((t) => ({ key: t.tool, name: t.name })) : paletteItems(bench).map((i) => ({ key: i.key, name: i.name }));
}

/**
 * What keys 1 to 6 pick on a workbench: its hotbar's squares (v0.9 E76), "" where a square's empty. Empty to start;
 * a square naming something no longer in the list is empty.
 */
export function partKeys(bench: KeyBench, set?: Bar): string[] {
  const list = benchList(bench).map((x) => x.key);
  const mine = set?.[bench] ?? [];
  return Array.from({ length: PART_KEYS }, (_, i) => (mine[i] && list.includes(mine[i]!) ? mine[i]! : ""));
}

/**
 * A square set (v0.9 E76): a part dropped on it takes it, replacing what was there; one already on another square
 * moves (a part is on the bar once). "" clears it, as a part dragged off the bar does.
 */
export function setSlot(set: Bar, bench: KeyBench, i: number, key: string): Bar {
  if (i < 0 || i >= PART_KEYS) return set;
  const keys = partKeys(bench, set).map((k) => (key && k === key ? "" : k));
  keys[i] = key;
  return { ...set, [bench]: keys };
}

/** The workbench whose bar is shown, from the workbench open: none in Design or Simulate. */
export const barBench = (mode: string): KeyBench | null => (mode === "draft" ? "draft" : mode === "annotate" ? "annotate" : mode === "ga" ? "layout" : null);

/** The number key (1 to 6) for an item on a workbench, if it has one. */
export function keyFor(bench: KeyBench, key: string, set?: Partial<Record<KeyBench, string[]>>): number | null {
  const i = partKeys(bench, set).indexOf(key);
  return i >= 0 ? i + 1 : null;
}

/** Is this part in hand to be placed, as this use of it. */
export const isHeld = (editor: Pick<Editor, "tool" | "placeSymbol" | "placeParams">, it: PaletteItem, params?: Record<string, string>): boolean =>
  editor.tool === "place" && editor.placeSymbol === it.symbol && JSON.stringify({ ...(it.params ?? {}), ...params }) === JSON.stringify(editor.placeParams);

/**
 * Pick an item from a workbench's list, ready to place, as clicking it does.
 * Clicked when it's already picked, the list puts it down again; a key
 * always picks.
 */
export function pickItem(editor: Editor, bench: KeyBench, key: string, opts: { toggle?: boolean; /** Placed as one use of it (v0.9 E229). */ params?: Record<string, string> } = {}): void {
  if (bench === "layout") {
    const t = GA_TOOLS.find((x) => x.tool === key);
    if (!t) return;
    if (!editor.page.ga || !sheetTakes(editor.project, editor.page, t.kind)) {
      editor.flash(`${t.name} doesn't go on this sheet`);
      return;
    }
    editor.gaPlace = null;
    editor.tool = opts.toggle && editor.tool === t.tool ? "select" : t.tool;
    return;
  }
  const it = paletteItems(bench).find((x) => x.key === key);
  if (!it) return;
  // One of several things there are, picked from its list (v0.9 E926): the list, and then it's in hand.
  if (it.opens) {
    editor.open[it.opens] = !(opts.toggle && editor.open[it.opens]);
    return;
  }
  const active = it.tool ? editor.tool === it.tool : isHeld(editor, it, opts.params);
  if (opts.toggle && active) {
    editor.tool = "select";
    editor.placeSymbol = null;
  } else if (it.tool) {
    // Dimension measures what's laid out (v0.9 E536): on a layout sheet only, its views and details.
    if (it.tool === "ga-dim" && !editor.onLayoutSheet) return editor.flash("Dimension goes on a layout sheet");
    editor.gaPlace = null;
    editor.tool = it.tool;
    editor.placeSymbol = null;
    if (it.tool === "polygon") editor.flash("Click each corner. Click the first corner again, double-click or press Enter to close it.");
  } else {
    editor.tool = "place";
    editor.placeSymbol = it.symbol!;
    // Start clean: nothing carried over from the last thing placed (e.g. a plant view).
    editor.placeParams = { ...(it.params ?? {}), ...opts.params };
  }
}

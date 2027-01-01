/**
 * Docking windows into tiles (design-v0.3 §7): while a window is dragged by
 * its title bar over a tile, `over` is that tile, whose dock guides show
 * (v0.6 E35), and `hint` says where it would go when it's over one of them
 * (the tile and the side); dropping it there calls `dock`, which the editor
 * view sets.
 */
import type { DropZone } from "./tiles";

type Rect = { left: number; top: number; width: number; height: number };
export const docking = $state<{
  over: { tile: string; rect: Rect } | null;
  hint: { tile: string; zone: DropZone; rect: Rect } | null;
  dock: ((name: string, tile: string, zone: DropZone) => void) | null;
  /** A window's ⌃ (after v0.6): into a tile beside the sheet being worked on. */
  beside: ((name: string) => void) | null;
  /** Whether a window can be put in a tile here: not in Design, which shows no tiles (v0.7 E16). */
  allowed: boolean;
}>({ over: null, hint: null, dock: null, beside: null, allowed: true });

/**
 * Windows, which can go in a tile (v0.5 A32): anything opened from a button
 * on the row and left open to work beside, with closing it the only way out.
 * A prompt (one step of an action, finished by a button) and a panel
 * (Properties, the Simulation panel: they come up by themselves) always float.
 */
// Terminals is a prompt (v0.7 E16): it always floats.
// Devices tiles too (v0.8 E222): a full window, worked beside the sheet.
// *To draw* (v0.8 E262) tiles as Devices does, in place of Draft's Plant window.
// *Characters and fields* (v0.8 E334) moves, minimises and tiles as the others do.
// The panel in 3D (v0.9 E129) tiles beside the panel, and follows it as it's worked on.
// The Panel window (v0.9 E14) moves and tiles as the Supplies window does.
// The Terminals window (v0.9 E400) moves and tiles too: a strip's table, worked beside the panel.
// Every sheet as a picture (v0.9 E869) tiles too: the set beside the sheet that's being drawn.
// So do the label plates to show on a sheet (v0.9 E926).
export const DOCKABLE = ["todraw", "templates", "schedules", "sheets", "table", "distribution", "logic", "checks", "place", "plates", "project", "settings", "devices", "chars", "panel", "view3d", "strips"] as const;
type DockableName = (typeof DOCKABLE)[number];
export const isDockable = (name: string): name is DockableName => (DOCKABLE as readonly string[]).includes(name);

/** Window titles, for a docked window's tile bar. */
export const WINDOW_TITLES: Record<DockableName, string> = {
  todraw: "To draw",
  templates: "Templates",
  schedules: "Schedules",
  sheets: "Sheets",
  table: "Table",
  distribution: "Supplies",
  logic: "Logic",
  checks: "Check",
  place: "Place parts",
  plates: "Label plates",
  project: "Project details",
  settings: "Settings",
  devices: "Devices",
  chars: "Characters and fields",
  panel: "Panel",
  view3d: "Panel in 3D",
  strips: "Terminals",
};

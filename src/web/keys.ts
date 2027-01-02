/**
 * The one table of keys (v0.8 E206, E207): every modifier key and short key Ferrule reads is a row here, with where it
 * applies, the key, and what it does. The canvas and the editor decide what to do by this table (`held`), and the hint
 * box (E207) shows its rows that apply now; the specification's keys and mouse tables are written from it. A new key is
 * a new row, and its hint comes with it. A test fails where code reads Ctrl, Alt or Shift anywhere but here.
 *
 * The scheme (E206, R41): **Ctrl is fine control, Alt the alternative, Shift the bigger step and selecting.** Keys
 * people already know keep their meaning: Shift+click and Ctrl+click add to a selection, Shift and a drag on a layout
 * boxes, Ctrl+Z, Ctrl+Y, Ctrl+S, Ctrl+A, Ctrl+D, Ctrl+C and Ctrl+V as they are.
 */

/** Where a row applies: a workbench (Draft, Annotate, Layout, Simulate) or anywhere. */
export type Bench = "draft" | "annotate" | "layout" | "simulate";

/**
 * What a row is about (E207): what the pointer is over, or the tool in use. `sheet` is anywhere on the sheet with
 * nothing in hand; the hint box shows nothing for it on its own. `sheet-list` and `window-title` are off the sheet (the
 * Sheets list, a window's title bar): their rows are in the table, and the specification's, but never in the hint box.
 */
export type KeyContext =
  | "sheet"
  | "part"
  | "plant"
  | "coil"
  | "coil-tag"
  | "rail"
  | "rail-code"
  | "wire"
  | "wire-text"
  | "label"
  | "text"
  | "terminal"
  | "placing"
  | "drawing-wire"
  | "dragging"
  | "layout-item"
  | "layout-placing"
  | "layout-dragging"
  | "number-box"
  | "sim-button"
  | "sim-selector"
  | "sim-contactor"
  | "sim-timer"
  | "sim-coil"
  | "placing-turns"
  | "contact"
  | "link"
  | "break-words"
  /** A row of a *Contents* table (v0.9 E858). */
  | "contents"
  | "drawing-polygon"
  | "layout-dimension"
  | "layout-rail"
  | "sheet-list"
  | "window-title"
  /** The *Terminals* window's table holding the keyboard (v0.9 E400). */
  | "strip-table"
  /** A strip on its rail on Panel (v0.9 E410). */
  | "layout-strip"
  /** A grid holding the keyboard (v0.9 E419's, the plant's; the network's, E420; Schedules', E424; the Table's, E425). */
  | "grid"
  /** The *Logic* window's lines holding the keyboard (v0.9 E863). */
  | "logic"
  /** Every sheet as a picture, holding the keyboard (v0.9 E869). */
  | "sheets"
  /** The short codes offered in the box they're typed in (v0.9 E954); said along the list's own foot. */
  | "codes"
  /** The sheet's right-click menu (v0.9 E497): its items' keys, shown on the menu, never in the hint box. */
  | "menu";

type Mod = "shift" | "ctrl" | "alt";

export interface KeyRow {
  id: string;
  /** The workbenches it applies on; none: everywhere. */
  bench?: Bench[];
  /** What it's about: what's under the pointer, or the tool in use. */
  on: KeyContext[];
  /** As shown: `Alt+click`, `Ctrl`, `R`. */
  key: string;
  /** What it does, in a few words. */
  does: string;
  /** The modifiers it reads: held when any of them is down (Ctrl takes Cmd on a Mac). */
  mods?: Mod[];
  /** Two modifiers that must both be down. */
  both?: [Mod, Mod];
}

export const KEYS = [
  // --- Selecting, kept as people expect it ----------------------------------------------------------------------
  // Both Shift and Ctrl do it, so the row names both (v0.8 E236, R41). A picked part is taken out on release, and only
  // if it wasn't dragged (E237).
  { id: "select-add", on: ["part", "plant", "wire", "coil", "rail", "terminal"], key: "Shift or Ctrl+click", does: "add to or take from the selection", mods: ["shift", "ctrl"] },
  { id: "box-add", on: ["sheet"], key: "Shift or Ctrl+drag", does: "box, adding to the selection", mods: ["shift", "ctrl"] },
  { id: "layout-box", bench: ["layout"], on: ["layout-item", "sheet"], key: "Shift+drag", does: "a selection box, moving nothing", mods: ["shift"] },
  { id: "layout-pick-add", bench: ["layout"], on: ["layout-item"], key: "Shift or Ctrl+click", does: "add to or take from the selection", mods: ["shift", "ctrl"] },
  // --- Ctrl, fine control ---------------------------------------------------------------------------------------
  { id: "label-snap", bench: ["draft", "annotate"], on: ["label", "coil-tag", "rail", "coil", "text"], key: "Ctrl", does: "half-unit steps while dragging a label, name, table or Text", mods: ["ctrl"] },
  { id: "rail-code-snap", bench: ["draft", "annotate"], on: ["rail-code"], key: "Ctrl", does: "half-unit steps along the rail", mods: ["ctrl"] },
  { id: "wire-text-snap", bench: ["draft", "annotate"], on: ["wire-text"], key: "Ctrl", does: "half-unit steps along the wire", mods: ["ctrl"] },
  { id: "mark-snap", bench: ["draft"], on: ["plant"], key: "Ctrl", does: "half-unit steps sliding a plant's mark", mods: ["ctrl"] },
  { id: "layout-fine", bench: ["layout"], on: ["layout-dragging", "layout-placing"], key: "Ctrl", does: "1 mm steps (5 mm without)", mods: ["ctrl"] },
  { id: "zoom-fast", on: ["sheet"], key: "Ctrl+wheel", does: "zoom in bigger steps", mods: ["ctrl"] },
  // --- Alt, the alternative -------------------------------------------------------------------------------------
  { id: "keep-placing", bench: ["draft", "annotate"], on: ["placing"], key: "Alt+click", does: "place and keep placing", mods: ["alt"] },
  // A part placed or moved onto a wire is cut into it (v0.9 E393); with Alt it's placed as before, the wire jogging round it.
  { id: "place-uncut", bench: ["draft"], on: ["placing", "dragging"], key: "Alt", does: "onto a wire without cutting it in: the wire jogs out of its way", mods: ["alt"] },
  { id: "layout-place-next", bench: ["layout"], on: ["layout-placing"], key: "Alt+click", does: "place and pick up the next", mods: ["alt"] },
  { id: "coil-tag-out", bench: ["draft"], on: ["coil", "coil-tag"], key: "Alt+drag", does: "pull the tag out of its box", mods: ["alt"] },
  { id: "layout-free", bench: ["layout"], on: ["layout-dragging"], key: "Alt", does: "no helpers: no guides or distances, no butting, no midway", mods: ["alt"] },
  { id: "rail-alone", bench: ["layout"], on: ["layout-rail"], key: "Alt+drag", does: "move the rail alone, leaving what's on it (v0.8 E253)", mods: ["alt"] },
  { id: "layout-fine-free", bench: ["layout"], on: ["layout-dragging"], key: "Ctrl+Alt", does: "1 mm steps with the helpers off", both: ["ctrl", "alt"] },
  { id: "sim-latch", bench: ["simulate"], on: ["sim-button"], key: "Alt+click", does: "latch it in; again to let it out", mods: ["alt"] },
  // Shift, not R41's Alt (v0.8 E365): the same step backwards, as Shift+Tab is; Alt and a click already latches a button.
  { id: "sim-step-back", bench: ["simulate"], on: ["sim-selector"], key: "Shift+click", does: "one position the other way", mods: ["shift"] },
  { id: "sim-push-in", bench: ["simulate"], on: ["sim-contactor"], key: "Alt+click", does: "leave it pushed in", mods: ["alt"] },
  { id: "sim-flag-now", bench: ["simulate"], on: ["sim-timer"], key: "Alt+click", does: "flag it over at once, its time skipped", mods: ["alt"] },
  // --- Shift, the bigger step -----------------------------------------------------------------------------------
  { id: "nudge-big", on: ["part", "plant", "coil", "rail", "terminal", "layout-item", "layout-strip"], key: "Shift+arrow", does: "a bigger nudge (2 units; 5 mm on a layout)", mods: ["shift"] },
  { id: "number-big", on: ["number-box"], key: "Shift+wheel", does: "ten steps at a time", mods: ["shift"] },
  { id: "picture-stretch", bench: ["annotate"], on: ["dragging"], key: "Shift", does: "stretch a picture out of its shape", mods: ["shift"] },
  // --- Short keys, as they are ----------------------------------------------------------------------------------
  // On the page's own copy and paste (v0.9 E230), so whichever was copied last is pasted, a picture or parts.
  { id: "copy-paste", bench: ["draft", "annotate", "layout"], on: ["part", "plant", "coil", "rail", "terminal", "text", "layout-item"], key: "Ctrl+C · Ctrl+V", does: "copy what's picked, its wires too, and paste it on the open sheet", mods: ["ctrl"] },
  { id: "cut", bench: ["draft", "annotate"], on: ["part", "plant", "coil", "rail", "terminal", "text"], key: "Ctrl+X", does: "cut what's picked: pasted on another sheet it's moved there, its wiring as it was (Esc lets go)", mods: ["ctrl"] },
  { id: "shortcut", on: ["sheet"], key: "Ctrl+Z · Ctrl+Y · Ctrl+S", does: "undo, redo, save", mods: ["ctrl"] },
  { id: "redo", on: ["sheet"], key: "Ctrl+Shift+Z", does: "redo", mods: ["shift"] },
  { id: "nudge", on: ["part", "plant", "coil", "rail", "terminal", "layout-item", "layout-strip"], key: "Arrows", does: "nudge (1 unit; 1 mm on a layout; a strip along its rail)" },
  { id: "part-key", bench: ["draft", "annotate", "layout"], on: ["sheet"], key: "1 to 6", does: "pick a part from the workbench's list" },
  // Alt on its own stays on the sheet: Ferrule stops it reaching the browser's menu (E206, tried on Windows).
  { id: "menu-alt", on: ["sheet"], key: "Alt", does: "kept on the sheet, never the browser's menu", mods: ["alt"] },
  // v0.9 E77: the workbenches by number, in the bar's order; the sixth is Verify's (v0.10).
  { id: "bench-key", on: ["sheet"], key: "Alt+1 to 6", does: "change workbench: Design, Draft, Annotate, Panel; 5 turns Simulate on and off", mods: ["alt"] },
  // Only for a part that turns (v0.8 E236): a contact being placed doesn't.
  { id: "turn", bench: ["draft", "annotate"], on: ["placing-turns"], key: "R", does: "turn" },
  { id: "cancel", on: ["placing", "drawing-wire", "layout-placing", "dragging", "layout-dragging"], key: "Esc", does: "drop it" },
  { id: "wire-finish", bench: ["draft"], on: ["drawing-wire"], key: "Click a terminal", does: "finish the wire there" },
  { id: "wire-end", bench: ["draft"], on: ["wire", "link"], key: "Drag an end", does: "to another terminal, a wire or bare paper: pick the wire first, or drag a loose end" },
  { id: "wire-bare", bench: ["draft"], on: ["drawing-wire"], key: "Double-click", does: "end on bare paper: a link end" },
  { id: "sim-hold", bench: ["simulate"], on: ["sim-button"], key: "Click", does: "held while the mouse is down" },
  { id: "sim-step", bench: ["simulate"], on: ["sim-selector"], key: "Click", does: "one position along, turning back at the end" },
  { id: "sim-push", bench: ["simulate"], on: ["sim-contactor"], key: "Click", does: "pushed in while the mouse is down" },
  { id: "sim-flag", bench: ["simulate"], on: ["sim-timer", "sim-coil"], key: "Click", does: "flag it by hand" },
  // --- What the mouse does: every double-click Ferrule reads (v0.8 E236) -------------------------------------------
  { id: "dbl-contact", bench: ["draft", "simulate"], on: ["contact"], key: "Double-click", does: "go to its coil" },
  { id: "dbl-link", bench: ["draft", "simulate"], on: ["link"], key: "Double-click", does: "go to its partner" },
  { id: "click-table", bench: ["draft", "simulate"], on: ["coil"], key: "Click a row of its table", does: "go to that contact" },
  { id: "dbl-break", bench: ["draft", "simulate"], on: ["break-words"], key: "Double-click", does: "go to the plant's other section" },
  { id: "dbl-contents", bench: ["draft", "annotate", "layout", "simulate"], on: ["contents"], key: "Double-click", does: "go to that sheet" },
  { id: "dbl-polygon", bench: ["annotate"], on: ["drawing-polygon"], key: "Double-click", does: "close the polygon" },
  { id: "dbl-dimension", bench: ["layout"], on: ["layout-dimension"], key: "Double-click", does: "put the dimension's line here" },
  // A strip on its rail (v0.9 E410): slid along it, and opened in the Terminals window, from Panel.
  { id: "strip-slide", bench: ["layout"], on: ["layout-strip"], key: "Drag", does: "slide it along its rail, or onto another, or off" },
  { id: "dbl-strip", bench: ["layout"], on: ["layout-strip"], key: "Double-click", does: "open it in the Terminals window" },
  { id: "dbl-sheet", on: ["sheet-list"], key: "Double-click a sheet's name", does: "open its settings" },
  { id: "dbl-window", on: ["window-title"], key: "Double-click the title bar", does: "fold the window to its title, or open it again" },
  // The Terminals window's table (v0.9 E400, 10:28): keys alongside clicks, seconds a block, for strips of 100 and more.
  { id: "strip-pick-add", on: ["strip-table"], key: "Ctrl+click", does: "add a row to the pick, or take it away", mods: ["ctrl"] },
  { id: "strip-pick-run", on: ["strip-table"], key: "Shift+click", does: "pick every row from the last picked to this one", mods: ["shift"] },
  { id: "strip-copy", on: ["strip-table"], key: "Enter", does: "a copy of the block above, under the picked row; on the last row, at the foot" },
  { id: "strip-default", on: ["strip-table"], key: "D", does: "the strip's default block, under the picked row" },
  { id: "strip-gap", on: ["strip-table"], key: "G", does: "a gap, under the picked row" },
  { id: "strip-delete", on: ["strip-table"], key: "Del", does: "take the picked rows out" },
  { id: "strip-move", on: ["strip-table"], key: "↑ ↓", does: "move the pick" },
  // Its numbers list and cells (v0.9 E401, 16:20, 16:33): numbers dropped onto blocks, or typed in a cell.
  { id: "strip-num-run", on: ["strip-table"], key: "Shift+click", does: "pick a run of numbers in the list, from the last one picked", mods: ["shift"] },
  { id: "strip-num-add", on: ["strip-table"], key: "Ctrl+click", does: "add a number to the run picked, or take it away", mods: ["ctrl"] },
  { id: "strip-cell-type", on: ["strip-table"], key: "Click a terminal", does: "type its number: ↵ places it, Tab the next cell, Esc leaves it" },
  // Jumpers as lanes beside the rows (v0.9 E402, 17:23): made with J, edited on their lanes.
  { id: "strip-jumper", on: ["strip-table"], key: "J", does: "a jumper across the picked rows, on their level, where the blocks can take it" },
  { id: "strip-jumper-end", on: ["strip-table"], key: "Drag a lane's end", does: "stretch or shorten its jumper, as far as its blocks allow: where it stops, it says why" },
  { id: "strip-jumper-tooth", on: ["strip-table"], key: "Click a lane's dot", does: "take its tooth out, or put it back" },
  { id: "strip-jumper-off", on: ["strip-table"], key: "Del, a jumper picked", does: "take the jumper off" },
  // The grid (v0.9 E419, 18:45): its keys along its foot, brief; then how cells are picked, as a spreadsheet's (E424).
  { id: "grid-edit", on: ["grid"], key: "Enter", does: "edits" },
  // A list whose rows open what they're of, the Terminals window's strips (v0.9 E919): in place of *edits*.
  { id: "grid-open", on: ["grid"], key: "Enter", does: "opens it" },
  { id: "grid-copy", on: ["grid"], key: "Ctrl+C, X, V", does: "copy, cut, paste" },
  // Delete empties what's picked (v0.9 E674), as the right-click's *Clear*.
  { id: "grid-clear", on: ["grid"], key: "Delete", does: "clears" },
  { id: "grid-duplicate", on: ["grid"], key: "Ctrl+Shift+D", does: "Duplicate ×n" },
  // A tick box in a grid's cell (v0.9 E537): Space with it picked, as a box anywhere, or a click on it.
  { id: "grid-tick", on: ["grid"], key: "Space", does: "ticks or unticks" },
  // Find and replace over the whole grid (v0.9 E510): its bar over the grid's top right; in a read-only grid, find.
  { id: "grid-find", on: ["grid"], key: "Ctrl+F", does: "find and replace" },
  { id: "grid-find-only", on: ["grid"], key: "Ctrl+F", does: "find" },
  // A right-click on a cell (v0.9 E528): a menu for what's picked, each item with its key.
  { id: "grid-menu", on: ["grid"], key: "Right-click", does: "more" },
  // Every cell shown, as its corner picks them (v0.9 E508).
  { id: "grid-all", on: ["grid"], key: "Ctrl+A", does: "pick every row and column shown" },
  { id: "grid-undo", on: ["grid"], key: "Ctrl+Z", does: "undo" },
  // Redo in the grid as everywhere (v0.9 E501): Ctrl+Y, or Ctrl+Shift+Z.
  { id: "grid-redo", on: ["grid"], key: "Ctrl+Y · Ctrl+Shift+Z", does: "redo", mods: ["shift"] },
  { id: "grid-range", on: ["grid"], key: "Shift+click · Shift+arrows · drag", does: "pick a range of cells", mods: ["shift"] },
  { id: "grid-back", on: ["grid"], key: "Shift+Tab", does: "the cell before", mods: ["shift"] },
  { id: "grid-add", on: ["grid"], key: "Ctrl+click", does: "pick another range as well", mods: ["ctrl"] },
  // As a spreadsheet's (v0.9 E715 and E735).
  { id: "grid-up", on: ["grid"], key: "Shift+Enter", does: "set it, and up a row", mods: ["shift"] },
  { id: "grid-row", on: ["grid"], key: "Shift+Space", does: "the whole row", mods: ["shift"] },
  { id: "grid-column", on: ["grid"], key: "Ctrl+Space", does: "the whole column", mods: ["ctrl"] },
  { id: "grid-edge", on: ["grid"], key: "Ctrl+arrows · Ctrl+Home · Ctrl+End", does: "to the edge of what's filled, and the grid's ends", mods: ["ctrl"] },
  { id: "grid-fill", on: ["grid"], key: "Ctrl+D", does: "fill down from the first row picked", mods: ["ctrl"] },
  { id: "grid-insert", on: ["grid"], key: "Ctrl++ · Ctrl+-", does: "put a row in, and take one out", mods: ["ctrl"] },
  { id: "grid-move", on: ["grid"], key: "Alt+↑ · Alt+↓", does: "move the row", mods: ["alt"] },
  { id: "grid-details", on: ["grid"], key: "F4", does: "Details, opened and shut" },
  // A schedule, read only (v0.9 E424): what's picked copied for a spreadsheet, its column heads first.
  { id: "grid-copy-heads", on: ["grid"], key: "Ctrl+C", does: "copy, with the column heads" },
  // The sheet's right-click menu (v0.9 E497): what's under the pointer, each item with its key, so the menu teaches them.
  { id: "logic-line", on: ["logic"], key: "↑ ↓", does: "to the line before, or after" },
  { id: "logic-right", on: ["logic"], key: "Enter", does: "mark the line you're on right, and go to the next" },
  { id: "sheets-go", on: ["sheets"], key: "Enter", does: "go to the one picked, or put the new one after it" },
  { id: "sheets-pick-add", on: ["sheets"], key: "Ctrl+click", does: "pick another sheet as well, or let it go", mods: ["ctrl"] },
  { id: "sheets-pick-run", on: ["sheets"], key: "Shift+click", does: "pick every sheet from the last picked to this one", mods: ["shift"] },
  { id: "sheets-rename", on: ["sheets"], key: "F2", does: "type its title" },
  { id: "sheets-duplicate", on: ["sheets"], key: "Ctrl+D", does: "duplicate those picked", mods: ["ctrl"] },
  { id: "sheets-size", on: ["sheets"], key: "Ctrl+wheel", does: "bigger pictures, or smaller", mods: ["ctrl"] },
  { id: "codes-go", on: ["codes"], key: "↑ ↓", does: "to the code before, or after" },
  { id: "codes-take", on: ["codes"], key: "Enter", does: "put it in (Tab too)" },
  { id: "codes-capitals", on: ["codes"], key: "Shift+Enter", does: "put it in so it gives capitals", mods: ["shift"] },
  { id: "codes-away", on: ["codes"], key: "Esc", does: "put the list away, the box left as it is" },
  { id: "menu-open", bench: ["draft", "annotate"], on: ["sheet"], key: "Right-click", does: "a menu for what's under the pointer, each item with its key" },
  { id: "menu-rotate", bench: ["draft", "annotate"], on: ["menu"], key: "R", does: "turn it" },
  { id: "menu-cut", bench: ["draft", "annotate"], on: ["menu"], key: "Ctrl+X", does: "cut what's picked, to move it to another sheet" },
  { id: "menu-copy", bench: ["draft", "annotate"], on: ["menu"], key: "Ctrl+C", does: "copy what's picked" },
  { id: "menu-paste", bench: ["draft", "annotate"], on: ["menu"], key: "Ctrl+V", does: "paste what was copied" },
  { id: "menu-delete", bench: ["draft", "annotate"], on: ["menu"], key: "Del", does: "delete what's picked" },
  { id: "menu-all", bench: ["draft", "annotate"], on: ["menu"], key: "Ctrl+A", does: "pick everything the workbench edits" },
] as const satisfies readonly KeyRow[];

export type KeyId = (typeof KEYS)[number]["id"];

/**
 * The keys along every grid's foot (v0.9 E512: every grid to one standard, as the Table's): brief, from this table. An
 * editable grid's: Enter edits, copy and paste, undo, and Duplicate ×n where it duplicates; a read-only one's: copy with
 * the column heads.
 */
export function gridFootKeys(o: { readonly?: boolean; duplicate?: boolean; ticks?: boolean; opens?: boolean } = {}): KeyRow[] {
  // Find (and replace where it edits) on Ctrl+F, in every grid (v0.9 E510); its right-click menu last (v0.9 E528, E512);
  // Space where it has tick boxes (v0.9 E537).
  const ids: string[] = o.readonly ? [...(o.opens ? ["grid-open"] : []), "grid-copy-heads", "grid-find-only", "grid-menu"] : ["grid-edit", ...(o.ticks ? ["grid-tick"] : []), "grid-copy", "grid-clear", "grid-undo", "grid-find", ...(o.duplicate ? ["grid-duplicate"] : []), "grid-menu"];
  return ids.map((id) => (KEYS as readonly KeyRow[]).find((k) => k.id === id)).filter((k): k is KeyRow => !!k);
}

/** What a pointer or key event carries of the modifiers. */
export interface Mods {
  shiftKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey?: boolean;
}

const down = (e: Mods, m: Mod) => (m === "shift" ? e.shiftKey : m === "alt" ? e.altKey : e.ctrlKey || !!e.metaKey);

/** Is a row's key held? The one place Ferrule reads Ctrl, Alt or Shift (E206, E207). */
export function held(e: Mods | null | undefined, id: KeyId): boolean {
  if (!e) return false;
  const row = KEYS.find((r) => r.id === id) as KeyRow | undefined;
  if (!row) return false;
  if (row.both) return down(e, row.both[0]) && down(e, row.both[1]);
  return (row.mods ?? []).some((m) => down(e, m));
}

/** Is Ctrl (or Cmd) down: for the short keys (Ctrl+Z and the rest), read through the table's `shortcut` row. */
export const ctrlHeld = (e: Mods) => held(e, "shortcut");

/** A key by itself: nothing held but Shift, which a letter may need. A grid's or a list's own letters are read so. */
export const plainKey = (e: Mods) => !down(e, "ctrl") && !down(e, "alt");

/** The rows that apply on a workbench for what's in hand or under the pointer (E207's box). */
export function keysFor(bench: Bench, on: KeyContext[]): KeyRow[] {
  const rows = (KEYS as readonly KeyRow[]).filter((r) => (!r.bench || r.bench.includes(bench)) && r.on.some((c) => on.includes(c)));
  const seen = new Set<string>();
  return rows.filter((r) => !seen.has(`${r.key}|${r.does}`) && seen.add(`${r.key}|${r.does}`));
}

/** The modifiers an event carries, kept to light the hint box's lines (E207). */
export const modsOf = (e: Mods): Mods => ({ shiftKey: e.shiftKey, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: !!e.metaKey });

/** Which modifiers a row lights up with, held now (E207: pressing a key lights its line). */
export function lit(e: Mods | null, row: KeyRow): boolean {
  if (!e) return false;
  if (row.both) return down(e, row.both[0]) && down(e, row.both[1]);
  return !!row.mods?.length && row.mods.some((m) => down(e, m));
}

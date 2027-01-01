/**
 * The sheet's right-click menu (v0.9 E497, ruled 21:40: in Draft and Annotate; Panel's right-click stays its align and
 * distribute, v0.8 E199): a short menu for what's under the pointer, each item with its key, so the menu teaches them.
 *
 * - **A part:** its Properties, Go to device ↗ (where it has one), Rotate (where it turns), Flip (where it flips),
 *   Cut, Copy, Delete, Show in Table; a link end with a partner, Go to its other end; a label plate shown on the sheet,
 *   Go to it on the panel ↗ (v0.9 E926).
 * - **A wire:** Fix its number (Unfix where it's fixed), Go to its other end (where it ends on a linked link end).
 * - **Several picked:** Cut, Copy, Delete, Align.
 * - **The sheet:** Paste, Select all, Characters and fields.
 *
 * What it applies to and what each does is the canvas's; which items there are, their words and their keys are here,
 * the keys read from the one table (`keys.ts`, R41).
 */
import type { AlignHow } from "../core/align";
import { KEYS, type KeyId } from "./keys";

export type MenuOn = "part" | "wire" | "several" | "sheet";
export type MenuItemId = "props" | "device" | "rotate" | "flip" | "cut" | "copy" | "delete" | "table" | "fixNumber" | "unfixNumber" | "otherEnd" | "plate" | "paste" | "all" | "chars" | `align:${AlignHow}`;

export interface SheetMenuItem {
  id: MenuItemId;
  label: string;
  /** Its key, as the table of keys shows it. */
  key?: string;
  /** A rule before it, starting a group. */
  sep?: boolean;
  /** A group's heading before it (*Align*). */
  head?: string;
}

/** What's under the pointer, as far as the menu needs it. */
export interface MenuFacts {
  on: MenuOn;
  hasDevice?: boolean;
  turns?: boolean;
  flips?: boolean;
  /** In the Table's list (a drawn part; not an annotation). */
  inTable?: boolean;
  numberFixed?: boolean;
  otherEnd?: boolean;
  /** One of the panel's label plates, shown here (v0.9 E926). */
  plate?: boolean;
}

const keyOf = (id: KeyId): string => KEYS.find((r) => r.id === id)?.key ?? "";

export const ALIGNS: [AlignHow, string][] = [
  ["left", "Left"],
  ["centre", "Centre"],
  ["right", "Right"],
  ["top", "Top"],
  ["middle", "Middle"],
  ["bottom", "Bottom"],
];

/** The items for what's under the pointer, in order. */
export function sheetMenu(f: MenuFacts): SheetMenuItem[] {
  const out: SheetMenuItem[] = [];
  if (f.on === "part") {
    out.push({ id: "props", label: "Properties" });
    if (f.hasDevice) out.push({ id: "device", label: "Go to device ↗" });
    if (f.otherEnd) out.push({ id: "otherEnd", label: "Go to its other end" });
    if (f.plate) out.push({ id: "plate", label: "Go to it on the panel ↗" });
    if (f.turns) out.push({ id: "rotate", label: "Rotate", key: keyOf("menu-rotate"), sep: true });
    if (f.flips) out.push({ id: "flip", label: "Flip", ...(f.turns ? {} : { sep: true }) });
    out.push({ id: "cut", label: "Cut", key: keyOf("menu-cut"), sep: true });
    out.push({ id: "copy", label: "Copy", key: keyOf("menu-copy") });
    out.push({ id: "delete", label: "Delete", key: keyOf("menu-delete") });
    if (f.inTable) out.push({ id: "table", label: "Show in Table", sep: true });
  } else if (f.on === "wire") {
    out.push(f.numberFixed ? { id: "unfixNumber", label: "Unfix its number" } : { id: "fixNumber", label: "Fix its number" });
    if (f.otherEnd) out.push({ id: "otherEnd", label: "Go to its other end" });
  } else if (f.on === "several") {
    out.push({ id: "cut", label: "Cut", key: keyOf("menu-cut") });
    out.push({ id: "copy", label: "Copy", key: keyOf("menu-copy") });
    out.push({ id: "delete", label: "Delete", key: keyOf("menu-delete") });
    ALIGNS.forEach(([how, name], i) => out.push({ id: `align:${how}`, label: name, ...(i === 0 ? { head: "Align", sep: true } : {}) }));
  } else {
    out.push({ id: "paste", label: "Paste", key: keyOf("menu-paste") });
    out.push({ id: "all", label: "Select all", key: keyOf("menu-all") });
    out.push({ id: "chars", label: "Characters and fields", sep: true });
  }
  return out;
}

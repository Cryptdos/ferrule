/**
 * What the panel's data says that Ferrule goes by (v0.9 E947, E950): two rows with two ways each, the first the one it starts
 * with. Held in the row as any other value is (`panelData`), so either prints with the rest on a *Panel data* or a *Build
 * notes* table; empty is the first.
 */
import type { Project } from "./model";

export const PANEL_CHOICES = {
  /** Which of a block's levels is numbered first, and listed first (ruled 2 Jan 2027, 06:36; R56). */
  termLevels: ["Lower first", "Upper first"],
  /** How many labels a device has, and where (ruled 2 Jan 2027, 06:57: "can we make this optional"). */
  deviceLabels: ["Above each device", "Above each device and on it"],
} as const;
type ChoiceRow = keyof typeof PANEL_CHOICES;
export const isPanelChoice = (key: string): key is ChoiceRow => Object.hasOwn(PANEL_CHOICES, key);

let last: { json: string; second: Partial<Record<ChoiceRow, boolean>> } | undefined;
/** Whether a row has its second way. The project's data is read once while it's the same. */
function second(project: Pick<Project, "panelData">, key: ChoiceRow): boolean {
  const json = project.panelData ?? "";
  if (!json.includes(`"${key}"`)) return false;
  if (last?.json !== json) last = { json, second: {} };
  return (last.second[key] ??= (() => {
    try {
      const v = (JSON.parse(json) as Record<string, { value?: unknown } | undefined>)[key]?.value;
      return typeof v === "string" && v.trim().toLowerCase() === PANEL_CHOICES[key][1].toLowerCase();
    } catch {
      return false;
    }
  })());
}

/** A row's way, in its words: the first where it's empty, or says neither. */
export const panelWay = (project: Pick<Project, "panelData">, key: ChoiceRow): string => PANEL_CHOICES[key][second(project, key) ? 1 : 0];
/** Whether a strip's levels are numbered and listed the upper first; the lower to start, as the standard has it. */
export const upperFirst = (project: Pick<Project, "panelData">): boolean => second(project, "termLevels");
/** Whether each device has a label on itself, as well as the one above it. */
export const labelsOnDevices = (project: Pick<Project, "panelData">): boolean => second(project, "deviceLabels");

/** A block's levels, or what goes with each, in the order they're numbered and listed: from a block's own order, upper first. */
export const inLevelOrder = <T>(project: Pick<Project, "panelData">, levels: readonly T[]): T[] => (upperFirst(project) ? [...levels] : [...levels].reverse());

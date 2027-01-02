/**
 * Panel data drives the panel (v0.9 E457, ruled 25 Dec 2026, 15:19 and 16:56, on mock-up 07): the rows that describe
 * one of the panel's own settings are where it's set, as Enclosure's controls were, and read back from the panel
 * wherever the row is shown, in the Panel window's grid or a Panel data or Build notes table on a sheet. The rest stay
 * typed, as they were. *Enclosure*: its width, height and depth alone (v0.9 E568: what else the row said went); *Mounting
 * frame*; *Gland plate*, its side alone (16:56: no material); *Weather protection*, none or a rain canopy; *Backplate
 * stands off*, its figure in mm (v0.9 E488, ruled 26 Dec 2026, 07:20: once on Enclosure's page).
 */
import { panelData, type PanelDataRow } from "./annotations";
import { glandSide } from "./forshow";
import { BACKPLATE_OFF, type Project } from "./model";
import { isPanelChoice, panelWay } from "./panelsays";

export const PANEL_SETTING_ROWS = ["enclosure", "frame", "glandPlate", "weather", "standoff"] as const;
export type PanelSettingRow = (typeof PANEL_SETTING_ROWS)[number];
export const isPanelSetting = (key: string): key is PanelSettingRow => (PANEL_SETTING_ROWS as readonly string[]).includes(key);

/** A side's word, as a row prints it. */
const SIDE = { top: "Top", bottom: "Bottom" } as const;
/** What a setting's row prints: the panel's; the Enclosure's its size alone (v0.9 E568), what followed it no more. */
export function settingText(project: Pick<Project, "panel" | "pages">, key: PanelSettingRow, rest = ""): string {
  const box = project.panel;
  if (!box) return key === "enclosure" ? "" : rest;
  if (key === "enclosure") return `${box.w} × ${box.h} × ${box.d} mm`;
  if (key === "frame") return box.frame ? "Fitted" : "None";
  if (key === "glandPlate") return SIDE[glandSide(project as Project)];
  if (key === "standoff") return `${box.standoff ?? BACKPLATE_OFF} mm`;
  return box.canopy ? "Rain canopy" : "None";
}

/**
 * The rows as they're shown and printed (v0.9 E537: one set, each row ticked for the tables that show it): the settings'
 * read from the panel. Nothing's kept in a setting's row since v0.9 E568, the Enclosure's words after its size gone.
 */
export function panelRows(project: Pick<Project, "panelData" | "panel" | "pages">): PanelDataRow[] {
  // A row with a way or another says the one it starts with where it's empty (v0.9 E947, E950).
  return panelData(project).map((r) => (r.own ? r : isPanelSetting(r.key) ? { ...r, setting: r.key, rest: "", value: settingText(project, r.key) } : isPanelChoice(r.key) ? { ...r, value: panelWay(project, r.key) } : r));
}

/**
 * What *Spare fuses* asks for (v0.9 E943, ruled 2 Jan 2027, 06:22: "% or Count"): a percentage of each rating's, *20%*, or
 * how many of each, *5*; none where it's empty, or says neither.
 */
export type Spares = { percent: number } | { each: number };
export function sparesSaid(text: string): Spares | undefined {
  const percent = /^\s*(\d+(?:[.,]\d+)?)\s*%(?:\s*of each)?\s*$/i.exec(text);
  if (percent) return { percent: Number(percent[1]!.replace(",", ".")) };
  const each = /^\s*(\d+)\s*(?:(?:of )?each)?\s*$/i.exec(text);
  return each ? { each: Number(each[1]) } : undefined;
}
/** How many spare go with these many of one rating: a percentage rounded up, so there's one at the least. */
export function spareFuses(project: Pick<Project, "panelData">, n: number): number {
  const s = sparesSaid(panelData(project).find((r) => r.key === "spareFuses")?.value ?? "");
  return !s || !n ? 0 : "percent" in s ? Math.ceil((n * s.percent) / 100 - 1e-9) : s.each;
}

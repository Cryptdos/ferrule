/**
 * Panel data drives the panel (v0.9 E457, ruled 25 Dec 2026, 15:19 and 16:56, on mock-up 07): the rows that describe
 * one of the panel's own settings are where it's set, as Enclosure's controls were, and read back from the panel
 * wherever the row is shown, in Panel data or Build notes, in the Panel window or in a table on a sheet. The rest stay
 * typed, as they were. *Enclosure*: its width, height and depth, then whatever else the row says (*steel*); *Mounting
 * frame*; *Gland plate*, its side alone (16:56: no material); *Weather protection*, none or a rain canopy; *Backplate
 * stands off*, its figure in mm (v0.9 E488, ruled 26 Dec 2026, 07:20: once on Enclosure's page).
 */
import { panelSet, type PanelDataRow, type PanelSet } from "./annotations";
import { glandSide } from "./forshow";
import { BACKPLATE_OFF, type Project } from "./model";

export const PANEL_SETTING_ROWS = ["enclosure", "frame", "glandPlate", "weather", "standoff"] as const;
export type PanelSettingRow = (typeof PANEL_SETTING_ROWS)[number];
export const isPanelSetting = (key: string): key is PanelSettingRow => (PANEL_SETTING_ROWS as readonly string[]).includes(key);

/** A side's word, as a row prints it. */
const SIDE = { top: "Top", bottom: "Bottom" } as const;
/** What a setting's row prints: the panel's, then (the Enclosure's) what else the row says. */
export function settingText(project: Pick<Project, "panel" | "pages">, key: PanelSettingRow, rest = ""): string {
  const box = project.panel;
  if (!box) return rest;
  if (key === "enclosure") return `${box.w} × ${box.h} × ${box.d} mm${rest.trim() ? `, ${rest.trim()}` : ""}`;
  if (key === "frame") return box.frame ? "Fitted" : "None";
  if (key === "glandPlate") return SIDE[glandSide(project as Project)];
  if (key === "standoff") return `${box.standoff ?? BACKPLATE_OFF} mm`;
  return box.canopy ? "Rain canopy" : "None";
}

/** A set's rows as they're shown and printed: the settings' read from the panel, what's kept in each row as `rest`. */
export function panelRows(project: Pick<Project, "panelData" | "buildNotes" | "panel" | "pages">, which: PanelSet): PanelDataRow[] {
  return panelSet(project, which).map((r) => (isPanelSetting(r.key) && !r.own ? { ...r, setting: r.key, rest: r.key === "enclosure" ? r.value : "", value: settingText(project, r.key, r.key === "enclosure" ? r.value : "") } : r));
}

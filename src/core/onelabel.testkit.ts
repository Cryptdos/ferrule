/**
 * A project with one label a device, above it, as every one starts (v0.9 E345): KS-01 has one on each as well, for v0.9
 * E950's case, and the tests of where the one goes were written before it.
 */
import type { Project } from "./model";
import { setPanelData } from "./ops";
import { setPanelCell } from "./panelgrid";
import { panelRows } from "./panelrows";

export function oneLabel<P extends Project>(project: P): P {
  setPanelData(project, setPanelCell(project, panelRows(project), "deviceLabels", "value", ""));
  return project;
}

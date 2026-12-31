/**
 * *Project details* as a property list (v0.9 E855): what the project's called, its logo, where its file is, its backups, the
 * checks its test sheets and its build pack end with, and how its sheets are numbered and drawn. The rows as data, and what
 * a change to one does; the window draws a detail's box itself, for its characters and its dates.
 */
import { PROJECT_FIELDS } from "./fields";
import type { GridRow } from "./grid";
import { setNumberingLock } from "./locks";
import { BACKUP_LIMITS, FINISHING_PARTS, type FinishingChecks, type Project, type ProjectInfo } from "./model";
import { addAsset, setLogo, setShowPanWays, updateProjectInfo } from "./ops";
import { parseBackups } from "./validate";

/** What each detail is for, before how any text can say it. */
const FOR: Record<keyof ProjectInfo, string> = {
  title: "The project's name, in every sheet's title block",
  panelName: "The panel the set is of, in every sheet's title block",
  client: "Who it's for, in every sheet's title block",
  jobNo: "Your number for the job, in every sheet's title block",
  drawingNo: "The set's drawing number, in every sheet's title block",
  serialNo: "Made once, when the project was made, and never typed: a copy gets a new one, a rename or a restored backup keeps it. Printed small under every sheet's title block",
  drawnBy: "Who drew it, in the title block. A new issue's Drawn starts as this",
  drawnDate: "When it was drawn, in the title block: typed, or picked from its calendar",
  checkedBy: "Who checked it, in the title block",
  checkedDate: "When it was checked, in the title block: typed, or picked from its calendar",
};

/** A list of checks to tick: the Inspection test sheet's own, or a part of the build pack's finishing (v0.9 E872). */
export type Checklist = "inspection" | keyof FinishingChecks;
export const CHECKLISTS: { id: Checklist; name: string; on: string }[] = [
  { id: "inspection", name: "Inspection", on: "The Inspection test sheet's general checks" },
  ...FINISHING_PARTS.map(([id, name]) => ({ id, name, on: id === "whole" ? "The build pack's last page alone" : "At the end of the build pack's steps for it, and on its last page" })),
];
export const checklist = (project: Pick<Project, "inspectionChecks" | "finishingChecks">, id: Checklist): string[] => (id === "inspection" ? project.inspectionChecks : project.finishingChecks[id]);
/** A list's lines as they're kept: each on one line, none of them blank. */
export function setChecklist(project: Project, id: Checklist, lines: readonly string[]): void {
  const kept = lines.map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (id === "inspection") project.inspectionChecks = kept;
  else project.finishingChecks[id] = kept;
}

/** A file's name, and its folder, from its path (Windows or anywhere else). */
export const fileOf = (path: string): string => path.split(/[\\/]/).pop() ?? "";
export const folderOf = (path: string): string => path.slice(0, Math.max(0, path.length - fileOf(path).length - 1));

/** `path`: where its file is, where Ferrule knows. */
export function projectRows(project: Project, path = ""): GridRow[] {
  const logo = project.logo ? project.assets?.[project.logo] : undefined;
  const lock = project.numberingLock;
  return [
    ...PROJECT_FIELDS.map((f): GridRow => ({
      id: `info:${f.key}`,
      category: "Title block",
      label: f.label,
      value: project.project[f.key] ?? "",
      editor: f.typed ? { kind: "held" } : { kind: "read" },
      why: `${FOR[f.key]}. {project:${f.key}} says it in any text`,
    })),
    { id: "logo", category: "Title block", label: "Logo", value: logo ? (logo.name ?? "Logo") : "", editor: { kind: "pictures", one: true, items: logo ? [{ id: project.logo!, name: logo.name ?? "Logo", src: logo.data }] : [] }, why: "The title block's logo box. Choose a picture, drop one on this line, or paste one (Ctrl+V) while this window's open. × takes it off" },
    ...(path
      ? ([
          { id: "file", category: "File", label: "File", value: fileOf(path), editor: { kind: "read" }, why: "The file this project is" },
          { id: "folder", category: "File", label: "Folder", value: folderOf(path), editor: { kind: "read" }, why: "Where its file is, on the computer Ferrule runs on", after: { label: "Show in folder", to: "reveal", title: "Open the folder it's in, with the file picked, on the computer Ferrule runs on" } },
        ] satisfies GridRow[])
      : []),
    { id: "backups.every", category: "Backups", label: "A copy at most every", value: String(project.backups.every), editor: { kind: "number", unit: "min", min: BACKUP_LIMITS.every.min, max: BACKUP_LIMITS.every.max }, why: `${BACKUP_LIMITS.every.min} to ${BACKUP_LIMITS.every.max} minutes. Copies are taken while the project changes, into Backups beside its file` },
    { id: "backups.keep", category: "Backups", label: "Copies kept", value: String(project.backups.keep), editor: { kind: "number", min: BACKUP_LIMITS.keep.min, max: BACKUP_LIMITS.keep.max }, why: `The latest this many, the oldest going first; ${BACKUP_LIMITS.keep.min}, no copies. They're restored from the project list's Backups…, into a new project` },
    ...CHECKLISTS.map((c): GridRow => {
      const n = checklist(project, c.id).length;
      return { id: `checks:${c.id}`, category: "Inspection and finishing checks", label: c.name, value: String(n), shown: n ? `${n} check${n === 1 ? "" : "s"}…` : "None yet…", editor: { kind: "link", to: `checks:${c.id}`, act: true }, why: `${c.on}: what's ticked as it's done. Opens in a window of its own, a line a check` };
    }),
    { id: "lock", category: "Sheets", label: "Lock numbering", value: lock ? "1" : "0", editor: { kind: "tick" }, why: lock ? `${lock.at ? `Locked at issue ${lock.at}` : "Locked"}: Renumber numbers only what's added since, and what's released in its Properties` : "Off, Renumber numbers everything not locked by hand. On, every tag, terminal number and wire number that exists is kept, and something added since never takes one that's held. Turn it on when the numbers are final" },
    { id: "panWays", category: "Sheets", label: "Show pan ways", value: project.showPanWays ? "1" : "0", editor: { kind: "tick" }, why: "A breaker on a pan assembly's way says which beside its tag, F3 · 1L1, and a rail on the pan's own lines its name, 16 (PAN_L1) · PAN1" },
    { id: "library", category: "Devices", label: "Use the shared library", value: project.useDeviceLibrary === false ? "0" : "1", editor: { kind: "tick" }, why: "Sizes and pictures from the device library every project shares. Off, only this project's own devices are offered; those in use stay" },
  ];
}

/** One of its rows set, as the window's editors say it. */
export function setProjectRow(project: Project, id: string, value: string): void {
  if (id.startsWith("info:")) return updateProjectInfo(project, { [id.slice(5)]: value });
  if (id === "backups.every" || id === "backups.keep") project.backups = parseBackups({ ...project.backups, [id.slice(8)]: Number(value.trim() || NaN) });
  else if (id === "lock") setNumberingLock(project, value === "1");
  else if (id === "panWays") setShowPanWays(project, value === "1");
  else if (id === "library") {
    if (value === "1") delete project.useDeviceLibrary;
    else project.useDeviceLibrary = false;
  }
}
/** Its logo, or none. */
export const putLogo = (project: Project, img: Parameters<typeof addAsset>[1] | null): void => setLogo(project, img && addAsset(project, img));

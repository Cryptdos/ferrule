/**
 * Fields in labels (DESIGN.md §8): `{plant:p1.tag}` or `{plant:SF-01.description}`
 * fill in from the plant list, so section titles, motor labels and door
 * labels always match the plant tag. The plant can be named by id (what the
 * UI inserts; survives renaming) or by tag.
 */
import { plantLabel } from "./model";
import type { Project, ProjectInfo } from "./model";

const FIELD = /\{plant:([^.}]+)\.(tag|description)\}/g;
/** Project fields for cover sheets and labels: {project:title}, {project:drawingNo}… plus {sheets} and {rev}. */
const PROJECT_FIELD = /\{project:([A-Za-z]+)\}/g;

export function resolveFields(text: string, project: Pick<Project, "plant"> & Partial<Pick<Project, "project" | "pages" | "revisions">>): string {
  if (!text.includes("{")) return text;
  let out = text.replace(FIELD, (whole, ref: string, field: "tag" | "description") => {
    const p = project.plant.find((x) => x.id === ref) ?? project.plant.find((x) => x.tag === ref);
    // A plant not yet numbered shows its prefix and "?", like any other part.
    return p ? (field === "tag" ? plantLabel(p) : p[field]) : whole;
  });
  if (project.project) {
    const info = project.project as unknown as Record<string, string>;
    out = out.replace(PROJECT_FIELD, (whole, key: string) => (typeof info[key] === "string" ? info[key]! : whole));
  }
  if (project.pages) out = out.replace(/\{sheets\}/g, String(project.pages.length));
  if (project.revisions) out = out.replace(/\{rev\}/g, project.revisions[project.revisions.length - 1]?.rev ?? "");
  return out;
}

/**
 * The project's details, by their names in the Project window: one list, read by the window and by the field
 * picker (v0.8 E176), so a detail added later is offered as a field without being added twice. The serial
 * number is never typed (v0.8 E7): the window shows it read only.
 */
export const PROJECT_FIELDS: { key: keyof ProjectInfo; label: string; typed: boolean }[] = [
  { key: "title", label: "Project", typed: true },
  { key: "panelName", label: "Panel name", typed: true },
  { key: "client", label: "Client", typed: true },
  { key: "jobNo", label: "Job no.", typed: true },
  { key: "drawingNo", label: "Drawing ref.", typed: true },
  { key: "serialNo", label: "Serial no.", typed: false },
  { key: "drawnBy", label: "Drawn by", typed: true },
  { key: "drawnDate", label: "Drawn date", typed: true },
  { key: "checkedBy", label: "Checked by", typed: true },
  { key: "checkedDate", label: "Checked date", typed: true },
];

export interface FieldChoice {
  /** What goes in the text: `{project:serialNo}`. */
  field: string;
  /** Its name, as the Project window or the plant list says it. */
  name: string;
  /** What it gives now. */
  now: string;
}

/**
 * Every field a text can take (v0.8 E176), in groups: *Project* (each detail, the sheet count and the latest
 * revision), then *Plant* (each item's tag and description). Each with what it gives now.
 */
export function fieldChoices(project: Pick<Project, "plant" | "project" | "pages" | "revisions">): { group: string; fields: FieldChoice[] }[] {
  const now = (field: string) => resolveFields(field, project);
  const proj: FieldChoice[] = [
    ...PROJECT_FIELDS.map((f) => ({ field: `{project:${f.key}}`, name: f.label, now: now(`{project:${f.key}}`) })),
    { field: "{sheets}", name: "Sheet count", now: now("{sheets}") },
    { field: "{rev}", name: "Latest revision", now: now("{rev}") },
  ];
  const plant: FieldChoice[] = project.plant.flatMap((p) => [
    { field: `{plant:${p.id}.tag}`, name: `${plantLabel(p)} tag`, now: plantLabel(p) },
    { field: `{plant:${p.id}.description}`, name: `${plantLabel(p)} description`, now: p.description },
  ]);
  return [
    { group: "Project", fields: proj },
    ...(plant.length ? [{ group: "Plant", fields: plant }] : []),
  ];
}

/** Plant ids a text refers to (used when stamping templates). */
export function fieldPlantRefs(text: string): string[] {
  return [...text.matchAll(FIELD)].map((m) => m[1]!);
}

/** Swap plant references in a text, e.g. when stamping a template for another fan. */
export function remapFields(text: string, map: Map<string, string>): string {
  return text.replace(FIELD, (whole, ref: string, field: string) => (map.has(ref) ? `{plant:${map.get(ref)}.${field}}` : whole));
}

/**
 * The drafting characters the picker offers (v0.8 E306, ruled 11 Dec 2026: every one asked for, to start with). The
 * drawing font has Ω, µ, °, Ø, ±, ² and ³; the rest are drawn by whatever font the browser falls back to, on the sheet
 * and in the PDF, and nothing warns.
 */
export const DRAFTING_CHARACTERS: { char: string; name: string }[] = [
  { char: "⏚", name: "Earth" },
  { char: "⊥", name: "Up tack (earth, functional)" },
  { char: "Ω", name: "Ohm" },
  { char: "µ", name: "Micro" },
  { char: "⎓", name: "Direct current" },
  { char: "∿", name: "Alternating current" },
  { char: "⏻", name: "Power" },
  { char: "⏼", name: "Power on-off" },
  { char: "⏽", name: "Power on" },
  { char: "⭘", name: "Power off" },
  { char: "°", name: "Degree" },
  { char: "⏾", name: "Sleep" },
  { char: "¬", name: "Not" },
  { char: "Ø", name: "Diameter" },
  { char: "±", name: "Plus or minus" },
  { char: "²", name: "Squared" },
  { char: "³", name: "Cubed" },
];

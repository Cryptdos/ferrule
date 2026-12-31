/**
 * A value made of several (v0.9 E568, ruled 27 Dec 2026, 07:01 to 07:22: "this helper basically pulls in a direct data
 * driver from the row, so it's a row settings helper window, agnostic to any data row"): a row's cell that says what
 * it's made of, its fields and how they make its value, set in the one *Values* window and never typed as words (07:04:
 * "we'll rely on this helper window for managing user input, instead of complicated regex or validation of free text
 * input"). The Enclosure's size, W × H × D; a device's cut-out (v0.9 E570). Cells pasted into it fill its fields in
 * order, each checked as the window checks it (07:06); copied, it's as shown, flat (07:25).
 */

/** What a value's fields hold, by each field's id. */
export type FieldValues = Readonly<Record<string, string>>;

/** One of a value's fields, a row of the *Values* window's grid. */
export interface ValueField {
  id: string;
  /** Its name (*Width*); its unit after its value, not in its name (06:58). */
  label: string;
  kind: "number" | "text" | "choice";
  /** After its value (*mm*). */
  unit?: string;
  /** A choice's options. */
  options?: readonly { value: string; label: string }[];
  /** What it's for, in the window's help with it picked (every one's, v0.9 E821). */
  why: string;
  /** Shown only where this says so, from the others' values (a round cut-out's *Diameter*, v0.9 E570). */
  shows?: (values: FieldValues) => boolean;
  /** What's wrong with a value, or null, checked as it's typed. */
  check?: (value: string, values: FieldValues) => string | null;
}

/** A row's value made of several: what the window shows and how its values make the cell's words. */
export interface ValueFields {
  /** The row's title, the window's head (*Enclosure (W × H × D)*). */
  title: string;
  /** Where it's from, a line under the head (*Panel data and build notes*). */
  from?: string;
  fields: readonly ValueField[];
  values: FieldValues;
  /** Its values as the cell shows them, joined (*900 × 1040 × 250 mm*). */
  join: (values: FieldValues) => string;
  /** Cells pasted into it read into its values, or why they can't be; unset, its fields shown take them in order. */
  read?: (cells: readonly string[]) => Record<string, string> | string;
}

/** A row's value of several as a grid holds it (v0.9 E568): what it's made of, and how it's saved back, as one change. */
export interface HeldFields extends ValueFields {
  save: (values: FieldValues) => void;
}

/** Its fields shown with these values. */
export const shownFields = (vf: Pick<ValueFields, "fields">, values: FieldValues): ValueField[] => vf.fields.filter((f) => !f.shows || f.shows(values));

/** Each shown field's fault, or null. */
export function fieldFaults(vf: Pick<ValueFields, "fields">, values: FieldValues): Record<string, string | null> {
  return Object.fromEntries(shownFields(vf, values).map((f) => [f.id, f.check?.(values[f.id] ?? "", values) ?? null]));
}

/** Its first fault, said with its field's name (*Width: give it a figure*), or empty where every one reads. */
export function firstFault(vf: Pick<ValueFields, "fields">, values: FieldValues): string {
  const faults = fieldFaults(vf, values);
  const f = shownFields(vf, values).find((x) => faults[x.id]);
  return f ? `${f.label}: ${faults[f.id]!.charAt(0).toLowerCase()}${faults[f.id]!.slice(1)}` : "";
}

/** A spreadsheet's cells as they're copied: one a tab or a line, down or across, the last empty line dropped. */
export function splitCells(text: string): string[] {
  const cells = text.replace(/\r\n?/g, "\n").replace(/\n+$/, "").split(/[\t\n]/).map((c) => c.trim());
  return cells.length === 1 && cells[0] === "" ? [] : cells;
}

/**
 * Cells pasted into a value (07:06: "if I selected A1, A2, A3 in Excel and pasted into that cell"): its own reading where
 * it has one; else its fields shown take them in order, as many cells as fields, each checked as the window checks it.
 * Its values, or why not.
 */
export function readCells(vf: ValueFields, cells: readonly string[]): Record<string, string> | string {
  if (vf.read) return vf.read(cells);
  const fields = shownFields(vf, vf.values);
  if (cells.length !== fields.length)
    return `${vf.title} takes ${fields.length} values, ${fields.map((f) => f.label).join(", ")}: ${cells.length === 1 ? "one was" : `${cells.length} were`} pasted. Double-click it to set them in its Values window`;
  const values: Record<string, string> = { ...vf.values };
  fields.forEach((f, i) => (values[f.id] = (cells[i] ?? "").replace(f.unit ? new RegExp(`\\s*${f.unit}$`, "i") : /$^/, "").trim()));
  const fault = firstFault(vf, values);
  return fault ? `Not pasted into ${vf.title}: ${fault}` : values;
}

/** A figure in mm over 0 (the Enclosure's sides, a cut-out's): its fault, or null. */
export function mmFigure(v: string): string | null {
  const t = v.trim();
  if (!t) return "Give it a figure";
  const n = Number(t.replace(",", "."));
  return Number.isFinite(n) && n > 0 ? null : "A figure over 0, in mm";
}

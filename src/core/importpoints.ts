/**
 * Import points (v0.7 E21): Ferrule's own points layout, and only that, read
 * back from a CSV: System, Tag, Description, Point, Form, Signal, Type, the
 * first columns of the points schedule it exports. What it would do is shown
 * first, row by row, and applied as one undo step. It allocates nothing,
 * picks no device and makes no terminals.
 */
import { tagForm } from "./tagform";
import { POINT_FORMS, type PointForm, type Project } from "./model";
import { addDesignPlant, addDesignPoint, addSystem, deleteDesignPoint, pointType, setPlantDesign, signalsFor, updateDesignPoint } from "./design";
import { deletePlant, OpError, plantLabel, updatePlant } from "./ops";
import { viewsOf } from "./modules";
import { pointsSchedule, toCsv } from "./schedules";

/** The columns read, by their headings in the points schedule (`POINTS_COLS`). */
export const IMPORT_COLS = [
  ["system", "System"],
  ["tag", "Tag"],
  ["description", "Description"],
  ["point", "Point"],
  ["form", "Form"],
  ["signal", "Signal"],
  ["type", "Type"],
] as const;
export type Col = (typeof IMPORT_COLS)[number][0];
/** Which of the file's columns each of Ferrule's is read from (v0.8 E348): an index into its first line, or -1 for none. */
export type ColumnMap = Record<Col, number>;

/** A file's first line, its headings as written. */
export function fileHeadings(text: string): string[] {
  return (parseCsv(text)[0] ?? []).map((h) => h.trim());
}

/** Each of Ferrule's columns found by its heading (any case); -1 where the file has none of that name. */
export function guessColumns(headings: string[]): ColumnMap {
  const low = headings.map((h) => h.toLowerCase());
  return Object.fromEntries(IMPORT_COLS.map(([k, h]) => [k, low.indexOf(h.toLowerCase())])) as ColumnMap;
}

/** The columns a read can't go without: a row is matched by its tag. */
export const NEEDED_COLS: Col[] = ["tag"];

/** *Get points template*: an empty CSV with Ferrule's own columns. */
export function pointsTemplate(): string {
  return toCsv([] as Record<Col, string>[], IMPORT_COLS.map(([k, h]) => [k, h]) as [Col, string][]);
}

/**
 * *Export what's here* (v0.9 E300): the project's plant and points in the import's own layout, its columns only, so the
 * file goes out to a spreadsheet and comes back in: often the best template, as it's the user's own.
 */
export function pointsExport(project: Project): string {
  const rows = pointsSchedule(project).map((r) => Object.fromEntries(IMPORT_COLS.map(([k]) => [k, r[k]])) as Record<Col, string>);
  return toCsv(rows, IMPORT_COLS.map(([k, h]) => [k, h]) as [Col, string][]);
}

/** A CSV's rows and cells: quoted cells, doubled quotes, commas and line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim()));
}

/** One row of the file as read: its line, and each column's text. */
export interface ImportRow {
  line: number;
  system: string;
  tag: string;
  description: string;
  point: string;
  form?: PointForm;
  /** "comms" for a comms device with no points, as the schedule lists one. */
  comms?: boolean;
  signal: string;
}

/** A form as the schedule writes it (*volt-free contact*), or its stored value. */
function formOf(text: string): PointForm | "comms" | undefined {
  const t = text.trim().toLowerCase();
  if (!t) return undefined;
  if (t === "comms") return "comms";
  return POINT_FORMS.find((f) => f.label.toLowerCase() === t || f.value === t)?.value;
}

/**
 * Read a points file. With no `map`, Ferrule's layout: the seven headings must be there (others, as the schedule exports
 * them, are passed over). With a `map` (v0.8 E348, *which column is which*), each of Ferrule's columns is read from the
 * file's column it names, and one set to none is read as empty; only *Tag* can't be none.
 */
export function readPointsFile(text: string, map?: ColumnMap): { rows: ImportRow[]; problems: { line: number; text: string }[] } {
  const all = parseCsv(text);
  const at = map ?? guessColumns((all[0] ?? []).map((h) => h.trim()));
  const missing = (map ? IMPORT_COLS.filter(([k]) => NEEDED_COLS.includes(k)) : IMPORT_COLS).filter(([k]) => at[k] < 0).map(([, h]) => h);
  if (missing.length)
    throw new OpError(map ? `Pick the file's column for ${missing.join(", ")}: a row is matched by its tag` : `This isn't Ferrule's points layout: it has no ${missing.join(", ")} column${missing.length === 1 ? "" : "s"}. Paste the schedule into the points template.`);
  const rows: ImportRow[] = [];
  const problems: { line: number; text: string }[] = [];
  all.slice(1).forEach((cells, i) => {
    const line = i + 2;
    const get = (k: Col) => (at[k] < 0 ? "" : (cells[at[k]] ?? "")).trim();
    // Made capitals and hyphens, as a typed one is (v0.9 E301): *fcu 04 n 02 tt* is FCU-04-N-02-TT.
    const tag = tagForm(get("tag"));
    if (!tag) return void problems.push({ line, text: "No tag: a row is matched by its tag" });
    if (/\?$/.test(tag)) return void problems.push({ line, text: `${tag} isn't numbered yet: type a tag` });
    const formText = get("form");
    const form = formOf(formText);
    if (formText && !form) return void problems.push({ line, text: `${tag}: "${formText}" isn't one of Ferrule's forms` });
    const point = get("point");
    if (point && form === "comms") return void problems.push({ line, text: `${tag} ${point}: a point can't be comms` });
    if (point && !form) return void problems.push({ line, text: `${tag} ${point}: no form` });
    const signal = get("signal");
    if (form && form !== "comms" && signal) {
      const ok = signalsFor({ id: "", tag, terminals: [], description: "" }, { name: point, form, pins: [] });
      if (!ok.includes(signal)) return void problems.push({ line, text: `${tag} ${point}: "${signal}" isn't a signal for a ${formText.toLowerCase()}${ok.length ? ` (${ok.join(", ")})` : ""}` });
    }
    const type = get("type").toUpperCase();
    if (form && form !== "comms" && type && type !== (pointType(form) ?? "")) return void problems.push({ line, text: `${tag} ${point}: type ${type} isn't what a ${formText.toLowerCase()} needs (${pointType(form) ?? "none"})` });
    rows.push({ line, system: get("system"), tag, description: get("description"), point, ...(form && form !== "comms" ? { form } : {}), ...(form === "comms" ? { comms: true } : {}), signal: form === "comms" ? "" : signal });
  });
  return { rows, problems };
}

/** How the file is taken. */
export type ImportMode = "add" | "update" | "match";
export const IMPORT_MODES: { value: ImportMode; label: string }[] = [
  { value: "add", label: "Add what's new" },
  { value: "update", label: "Add, and update what's there" },
  { value: "match", label: "Make the project match the file" },
];

/** What a row (or a project's plant or point) comes to. */
export interface ImportStep {
  what: "add plant" | "add point" | "change plant" | "change point" | "skip" | "remove plant" | "remove point" | "can't";
  tag: string;
  point?: string;
  line?: number;
  /** What changes, or why. */
  text: string;
  /** Something removed that's drawn, allocated or named. */
  warn?: string;
}

/** What importing would do, row by row, for the way picked; nothing is changed. */
export function importPlan(project: Project, read: ReturnType<typeof readPointsFile>, mode: ImportMode): ImportStep[] {
  const steps: ImportStep[] = read.problems.map((p) => ({ what: "can't" as const, tag: "", line: p.line, text: p.text }));
  const byTag = new Map(project.plant.filter((p) => !p.module).map((p) => [p.tag, p]));
  const seenPlant = new Set<string>();
  const seenPoint = new Set<string>();
  const added = new Set<string>();
  for (const r of read.rows) {
    const it = byTag.get(r.tag);
    const first = !seenPlant.has(r.tag);
    seenPlant.add(r.tag);
    if (!it && !added.has(r.tag)) {
      added.add(r.tag);
      steps.push({ what: "add plant", tag: r.tag, line: r.line, text: [r.description, r.system && `in ${r.system}`, r.comms && "comms"].filter(Boolean).join(", ") });
    } else if (it && mode !== "add" && first) {
      // The plant's own fields, from its first row in the file.
      const changes = [
        (it.description ?? "") !== r.description && `description to "${r.description}"`,
        (it.system ?? "") !== r.system && `system to ${r.system || "none"}`,
      ].filter(Boolean);
      if (changes.length) steps.push({ what: "change plant", tag: r.tag, line: r.line, text: changes.join(", ") });
    }
    if (!r.point) continue;
    const key = `${r.tag}\u0000${r.point}`;
    if (seenPoint.has(key)) {
      steps.push({ what: "can't", tag: r.tag, point: r.point, line: r.line, text: `${r.tag} ${r.point} is in the file twice` });
      continue;
    }
    seenPoint.add(key);
    const q = it?.points?.find((x) => x.name === r.point);
    if (!q) steps.push({ what: "add point", tag: r.tag, point: r.point, line: r.line, text: [formLabelOf(r.form), r.signal].filter(Boolean).join(", ") });
    else if (mode === "add") steps.push({ what: "skip", tag: r.tag, point: r.point, line: r.line, text: "already there" });
    else {
      const changes = [r.form && q.form !== r.form && `form to ${formLabelOf(r.form)}`, (q.signal ?? "") !== r.signal && `signal to ${r.signal || "none"}`].filter(Boolean);
      if (changes.length) steps.push({ what: "change point", tag: r.tag, point: r.point, line: r.line, text: changes.join(", ") });
    }
  }
  if (mode === "match") {
    const named = (plant: string, point?: string) => {
      const refs = [...project.expectations.flatMap((x) => [x.point ?? "", ...x.when.map((c) => c.ref)]), ...project.plant.flatMap((p) => (p.interlocks ?? []).flatMap((il) => [`plant:${p.id}:${il.point}`, ...il.when.map((c) => c.ref)]))];
      return refs.some((ref) => (point ? ref === `plant:${plant}:${point}` : ref.startsWith(`plant:${plant}:`)));
    };
    for (const it of project.plant) {
      // A controller's module and a panel device aren't in the points schedule's rows to begin with.
      if (it.module || it.inPanel) continue;
      if (!seenPlant.has(it.tag)) {
        const notes = [viewsOf(project, it.id).length && "drawn", (it.points ?? []).some((q) => q.channel) && "allocated", named(it.id) && "named by an interlock or expectation"].filter(Boolean);
        steps.push({ what: "remove plant", tag: plantLabel(it), text: it.description, ...(notes.length ? { warn: notes.join(", ") } : {}) });
        continue;
      }
      for (const q of it.points ?? []) {
        if (seenPoint.has(`${it.tag}\u0000${q.name}`)) continue;
        const notes = [q.channel && "allocated", named(it.id, q.name) && "named by an interlock or expectation"].filter(Boolean);
        steps.push({ what: "remove point", tag: it.tag, point: q.name, text: formLabelOf(q.form), ...(notes.length ? { warn: notes.join(", ") } : {}) });
      }
    }
  }
  return steps;
}

const formLabelOf = (f: PointForm | undefined) => (f ? (POINT_FORMS.find((x) => x.value === f)?.label.toLowerCase() ?? f) : "");

/** *Apply*: do what the plan says, in one go (the caller makes it one undo step). Returns how many things changed. */
export function applyImport(project: Project, read: ReturnType<typeof readPointsFile>, mode: ImportMode): number {
  const plan = importPlan(project, read, mode);
  const ensureSystem = (name: string) => {
    if (name && !(project.systems ?? []).includes(name)) addSystem(project, name);
  };
  const plantOf = (tag: string) => project.plant.find((p) => !p.module && p.tag === tag);
  let n = 0;
  for (const r of read.rows) {
    let it = plantOf(r.tag);
    if (!it) {
      ensureSystem(r.system);
      it = addDesignPlant(project, r.system);
      updatePlant(project, it.id, { tag: r.tag, description: r.description });
      if (r.comms) setPlantDesign(project, it.id, { connects: "comms" });
      n++;
    } else if (mode !== "add" && plan.some((s) => s.line === r.line && s.what === "change plant")) {
      ensureSystem(r.system);
      updatePlant(project, it.id, { description: r.description });
      setPlantDesign(project, it.id, { system: r.system });
      n++;
    }
    if (!r.point) continue;
    const q = it.points?.find((x) => x.name === r.point);
    if (!q) {
      addDesignPoint(project, it.id, { name: r.point, ...(r.form ? { form: r.form } : {}), ...(r.signal ? { signal: r.signal } : {}) });
      n++;
    } else if (mode !== "add" && plan.some((s) => s.line === r.line && s.what === "change point")) {
      updateDesignPoint(project, it.id, r.point, { ...(r.form ? { form: r.form } : {}), signal: r.signal });
    }
  }
  for (const s of plan) {
    if (s.what === "remove point") {
      const it = plantOf(s.tag);
      if (it) {
        deleteDesignPoint(project, it.id, s.point!);
        n++;
      }
    }
    if (s.what === "remove plant") {
      const it = project.plant.find((p) => !p.module && plantLabel(p) === s.tag);
      if (it) {
        deletePlant(project, it.id);
        n++;
      }
    }
  }
  return n;
}

/** The plan's counts, for *Apply*: "Add 4 plant items and 12 points, remove 3 plant items, 1 of them drawn". */
export function planSummary(plan: ImportStep[]): string {
  const count = (w: ImportStep["what"]) => plan.filter((s) => s.what === w).length;
  const parts: string[] = [];
  const add = [count("add plant") && `${count("add plant")} plant item${count("add plant") === 1 ? "" : "s"}`, count("add point") && `${count("add point")} point${count("add point") === 1 ? "" : "s"}`].filter(Boolean);
  if (add.length) parts.push(`add ${add.join(" and ")}`);
  const ch = count("change plant") + count("change point");
  if (ch) parts.push(`change ${ch}`);
  const rp = plan.filter((s) => s.what === "remove plant");
  const rq = plan.filter((s) => s.what === "remove point");
  if (rp.length) parts.push(`remove ${rp.length} plant item${rp.length === 1 ? "" : "s"}${rp.some((s) => s.warn) ? `, ${rp.filter((s) => s.warn).length} of them drawn, allocated or named` : ""}`);
  if (rq.length) parts.push(`remove ${rq.length} point${rq.length === 1 ? "" : "s"}${rq.some((s) => s.warn) ? `, ${rq.filter((s) => s.warn).length} of them allocated or named` : ""}`);
  const s = parts.join("; ");
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Nothing to change";
}


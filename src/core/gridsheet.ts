/**
 * Equipment out to a spreadsheet and back (E767, ruled 30 Dec 2026, 15:37 and 16:11: "The template should match the GRID
 * layout, and headings"): one sheet, the grid's own columns under its own headings, a row a point. What's exported, what
 * the template asks for, what's pasted and what's imported are the same thing.
 *
 * What a sheet would do is worked out by doing it on a copy, by the same cells the grid is set by, so the review and what's
 * taken never disagree: each row new, a change (each cell with what it was), the same, or with a problem said at its cell.
 * **An empty cell leaves what's there.** What a plant's device sets is its device's: what the sheet says of it isn't taken.
 */
import { tidiedOnce } from "./tidying";
import { addDesignPlant, addDesignPoint, deleteDesignPoint, setPlantDesign } from "./design";
import { parseCsv } from "./csv";
import { PLANT_MARKS, PROTOCOLS, clone, type PlantItem, type Project } from "./model";
import type { DeviceEntry } from "./devices";
import { networkLayout, type NetLine } from "./netsheet";
import { OpError, deletePlant, heldByDevice, heldCol, useLibraryDevice } from "./ops";
import { POWER_SIGNALS, SIGNALS } from "./iotype";
import { PLANT_COLS, actualOf, cellOf, fillCell, gridPlant, rowsOfPlant, setCell, takeKept, type PCol, type PRow } from "./plantgrid";
import type { RawRow, RowKind } from "./review";
import { tagForm } from "./tagform";
import type { WordSheet, XSheet } from "./xlsx";

/** The sheet's columns: the grid's, but where it's drawn, which is Ferrule's to say. */
export const SHEET_COLS = PLANT_COLS.filter((c) => c.key !== "drawn");
const PLANT_SIDE: PCol[] = ["system", "description", "mark", "power"];
/** What's the plant's own, whichever of its rows it's on: its device with them. */
const PLANT_OWN: PCol[] = [...PLANT_SIDE, "device"];
const POINT_SIDE: PCol[] = ["type", "signal", "terminals", "channel", "network"];

/** Every row of Equipment, in its order, under its headings; `drawn` with where each is drawn, for a sheet to read. */
export function equipmentRows(project: Project, drawn = true): string[][] {
  const cols = drawn ? PLANT_COLS : SHEET_COLS;
  return [cols.map((c) => c.label), ...gridPlant(project).flatMap(rowsOfPlant).map((r) => cols.map((c) => cellOf(project, r, c.key).text))];
}
const LISTS: Partial<Record<PCol, string[]>> = {
  power: ["None", "By others", "From the panel"],
  type: ["DI", "DO", "AI", "AO", "PWR", "COMMS"],
  signal: [...new Set([...Object.values(SIGNALS).flatMap((l) => l.map((s) => s.value)), ...PROTOCOLS, ...POWER_SIGNALS])],
  mark: PLANT_MARKS.map((m) => m.label),
};
const colsOf = (keys: readonly { key: PCol; w: number }[]): XSheet["cols"] => keys.map((c) => ({ w: Math.round(c.w / 7), ...(LISTS[c.key] ? { list: LISTS[c.key] } : {}) }));
export const equipmentSheet = (project: Project): XSheet => ({ name: "Equipment", rows: equipmentRows(project), cols: colsOf(PLANT_COLS) });

/** What each column takes, for the template's second sheet and the window. */
export const COL_SAYS: Record<PCol, [says: string, eg: string]> = {
  system: ["What it belongs to. One that isn't there yet is made", "Ventilation"],
  tag: ["Its tag. A row with a tag that's in the project already changes that plant", "FCU-01-TT"],
  description: ["What it is", "FCU-01 supply air temperature"],
  mark: ["The letter or shape it's drawn with, or none", "T"],
  power: ["None, By others, or From the panel", "None"],
  point: ["The point's name. A plant with several has a row for each, its tag on every one", "Sensor"],
  type: ["DI, DO, AI, AO, PWR for a supply in or out, COMMS for a bus or a LAN", "AI"],
  signal: ["How it's carried. DI: Volt-free, Voltage or Pulse. DO: Relay. AI: Voltage, Current or Resistance. AO: Voltage or Current. PWR: its voltage and which way, 24 V AC in. COMMS: the protocol. A range or a sensor's curve is read for what it is: 0-10V is Voltage, 10K3A1 Resistance", "Resistance"],
  terminals: ["Each terminal and what it is, a space between", "T1=Signal T2=Return"],
  channel: ["Its module's tag and the channel. Leave it empty for Suggest", "A1-17 DI1"],
  network: ["The network a comms point is on, by its name", "Bus 1"],
  device: ["The device's name, where Ferrule has it: its points, signals and terminals are then the device's, so those can be left empty", "TT-100"],
  drawn: ["Where it's drawn, by sheet and column. Ferrule's to say: never read back", "1-24"],
};
/** *The template*: the grid's columns with three rows to follow, tagged # so they're never taken, and what each column takes. */
export function equipmentTemplate(): WordSheet[] {
  const eg = (cells: Partial<Record<PCol, string>>) => SHEET_COLS.map((c) => cells[c.key] ?? "");
  const rows = [
    SHEET_COLS.map((c) => c.label),
    eg({ system: "Ventilation", tag: "#FCU-01-TT", description: "FCU-01 supply air temperature", mark: "T", power: "None", point: "Sensor", type: "AI", signal: "Resistance", terminals: "T1=Signal T2=Return" }),
    eg({ system: "Ventilation", tag: "#EF-01", description: "Extract fan", mark: "Fan", power: "By others", point: "Enable", type: "DO", signal: "Relay", terminals: "1=Input 2=Common" }),
    eg({ system: "Ventilation", tag: "#EF-01", description: "Extract fan", mark: "Fan", power: "By others", point: "Fault", type: "DI", signal: "Volt-free", terminals: "C=Common NO=NO" }),
  ];
  return [
    { name: "Equipment", rows, cols: colsOf(SHEET_COLS) },
    { name: "What each column takes", rows: [["Column", "What it takes", "For example"], ...SHEET_COLS.map((c) => [c.label, ...COL_SAYS[c.key]]), ["", "A row whose tag starts # is an example: it's never taken", ""]], cols: [{ w: 14 }, { w: 90 }, { w: 34 }] },
  ];
}
/** A sheet as a CSV, for what can't take a workbook. */
export const asCsv = (rows: readonly string[][]): string => `\ufeff${rows.map((r) => r.map((c) => (/[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",")).join("\r\n")}\r\n`;
/** A CSV's rows, read as it was saved: a spreadsheet's own save isn't always UTF-8. */
export function csvRows(b: Uint8Array): string[][] {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(b);
  } catch {
    text = new TextDecoder("windows-1252").decode(b);
  }
  text = text.replace(/^\ufeff/, "");
  const first = text.split("\n", 1)[0] ?? "";
  // Saved with another mark between its cells, as some places' spreadsheets do.
  const [semi, comma, tab] = [";", ",", "\t"].map((c) => first.split(c).length);
  if (tab! > comma!) return text.split(/\r?\n/).filter(Boolean).map((l) => l.split("\t"));
  return parseCsv(semi! > comma! ? text.split(/\r?\n/).map((l) => l.split(";").map((c) => (c.includes(",") && !c.startsWith('"') ? `"${c}"` : c)).join(",")).join("\n") : text);
}

// ---------------------------------------------------------------------------
// A sheet read, reviewed and taken

/** What a file's rows are: the grid's own layout, a network sheet, or a list laid out its own way, to match. */
export type Layout = { kind: "grid"; lines: SheetLine[]; examples: number; not: string[]; carried: number } | { kind: "network"; lines: NetLine[]; examples: number; not: string[] } | { kind: "other" };
export function layoutOf(rows: readonly string[][]): Layout {
  const net = networkLayout(rows);
  if (net) return { kind: "network", ...net };
  // *What kind* was a column of its own till E797: read with *Signal*. A column goes by its other names too (E852).
  const label = new Map<string, SheetKey>([...PLANT_COLS.flatMap((c) => [...(c.also ?? []), c.label].map((l) => [l.toLowerCase(), c.key] as const)), ["what kind", "kind"]]);
  for (let i = 0; i < Math.min(10, rows.length); i++) {
    const heads = rows[i]!.map((h) => h.trim());
    const said = heads.filter(Boolean);
    if (said.length < 2) continue;
    const keys = heads.map((h) => label.get(h.toLowerCase()));
    const own = keys.filter(Boolean).length;
    if (keys.includes("tag") && own >= 3 && own >= said.length / 2 && keys.some((k) => k === "point" || k === "type" || k === "device" || k === "mark")) return { kind: "grid", ...linesOf(rows.slice(i + 1), keys, i + 2), not: heads.filter((h, k) => h && !keys[k]) };
  }
  return { kind: "other" };
}
type SheetKey = PCol | "kind";
type Cells = Partial<Record<PCol, string>>;
/**
 * A line with a point and no tag is another point on the plant above, as a list often says a tag once (v0.9 E340): its tag
 * filled in, wherever rows come in, from a sheet or pasted (v0.9 E856). Says how many were.
 */
export function tagsFromAbove(lines: readonly { cells: Cells }[]): number {
  let above = "";
  let n = 0;
  for (const { cells } of lines) {
    if (!cells.tag && cells.point && above) (cells.tag = above), n++;
    above = cells.tag ?? above;
  }
  return n;
}
/**
 * Lines pasted into Equipment put in as new plant: a line whose tag's the line above's, or here already, is another point on
 * it, as is one with a point and no tag (`tagsFromAbove`); nothing above that has one, on the plant with none it follows.
 * `above`, the plant they run on from, past the grid's last row: lines of points alone, with no tag among their columns, are
 * more points on it. Returns the plant made.
 */
export function addPlantLines(project: Project, lines: readonly (readonly string[])[], keys: readonly PCol[], above?: string): string[] {
  const read = lines.map((l) => ({ cells: Object.fromEntries(keys.map((k, i) => [k, (l[i] ?? "").trim()])) as Cells })).filter((r) => Object.values(r.cells).some(Boolean));
  tagsFromAbove(read);
  const plant = (id: string | undefined) => (id ? project.plant.find((x) => x.id === id) : undefined);
  const onto = keys.some((k) => k === "tag" || k === "description" || k === "system") ? undefined : plant(above);
  const made: string[] = [];
  // Their devices last: a device given to plant with its points in matches them, and adds none that weren't pasted.
  const devices = new Map<string, string>();
  let last = project.plant.filter((x) => !x.module && !x.equipment).pop()?.id;
  let before = plant(above);
  for (const { cells: v } of read) {
    let it = v.tag ? project.plant.find((x) => !x.module && x.tag === tagForm(v.tag!)) : (onto ?? (v.point ? before : undefined));
    if (!it) {
      it = addDesignPlant(project, "", last);
      made.push(it.id);
      last = it.id;
      for (const k of ["tag", ...PLANT_SIDE] as PCol[]) if (v[k]) fillCell(project, { id: "", plant: it.id, first: true }, k, v[k]!);
      // *Panel* in its *System* is what plant in the panel says there, as the import reads it.
      if (v.system === "Panel") setPlantDesign(project, it.id, { inPanel: true });
    }
    before = it;
    if (v.device) devices.set(it.id, v.device);
    if (!v.point && !POINT_SIDE.some((k) => v[k])) continue;
    const name = it.points?.find((q) => q.name === v.point)?.name ?? addDesignPoint(project, it.id, v.point ? { name: v.point } : {}).name;
    for (const k of POINT_SIDE) if (v[k]) setCell(project, { id: "", plant: it.id, point: name, first: false }, k, v[k]!);
  }
  for (const [id, d] of devices) setCell(project, { id: "", plant: id, first: true }, "device", d);
  return made;
}
/** An older sheet's two columns as the one is: its kind, unless that's which way a power point's power goes. */
const bothSaid = (kind: string, signal: string) => (/power (in|out)put/i.test(kind) ? `${signal} ${/in/i.test(kind) ? "in" : "out"}`.trim() : kind || signal);
/** Rows in the grid's columns: an example's (#) left out. */
function linesOf(rows: readonly string[][], keys: readonly (SheetKey | undefined)[], from: number): { lines: SheetLine[]; examples: number; carried: number } {
  const lines: SheetLine[] = [];
  let examples = 0;
  rows.forEach((r, i) => {
    const { kind = "", ...read } = Object.fromEntries(keys.flatMap((k, n) => (k && k !== "drawn" ? [[k, (r[n] ?? "").trim()]] : []))) as Partial<Record<SheetKey, string>>;
    const cells: Partial<Record<PCol, string>> = kind ? { ...read, signal: bothSaid(kind, read.signal ?? "") } : read;
    if (!Object.values(cells).some(Boolean)) return;
    if (cells.tag?.startsWith("#") && !EXCEL_LOST.test(cells.tag)) return void examples++;
    lines.push({ line: from + i, cells });
  });
  return { lines, examples, carried: tagsFromAbove(lines) };
}
/** A list laid out its own way, once matched (E423): the grid's own columns and words already. */
export const linesOfMatched = (rows: readonly RawRow[]): SheetLine[] => rows.map(({ line, cells }) => ({ line, cells: Object.fromEntries(Object.entries(cells).filter(([, v]) => v)) }));

/** A row as read: its line in the sheet and its cells, in the grid's columns. */
export interface SheetLine {
  line: number;
  cells: Partial<Record<PCol, string>>;
}
export interface SheetRow {
  /** Its line in the sheet, or the plant or the point for one that's not in it. */
  id: string;
  line?: number;
  kind: RowKind;
  /** Its cells as they'd be once it's taken. */
  cells: Record<PCol, string>;
  /** What each changed cell was. */
  was?: Partial<Record<PCol, string>>;
  /** What's wrong with a cell, and what's meant where it can be told. */
  bad?: Partial<Record<PCol, { says: string; meant?: string }>>;
  what: string;
  /** A rename: the tag it renames. */
  from?: string;
  /** Its row on the copy it was tried on, for what its cells can be set to. */
  at?: PRow;
}
export interface SheetReview {
  rows: SheetRow[];
  /** The project as it'd be with every row that can be taken. */
  after: Project;
}
const EXCEL_LOST = /^#(NAME\?|REF!|VALUE!|N\/A|DIV\/0!|NUM!|NULL!)$/;
const blank = (): Record<PCol, string> => Object.fromEntries(PLANT_COLS.map((c) => [c.key, ""])) as Record<PCol, string>;

/** A row's cells tidied as the grid would have them: a tag's form, a type's capitals, a kind for a form's own words. */
function tidy(cells: Partial<Record<PCol, string>>): Partial<Record<PCol, string>> {
  const c = Object.fromEntries(Object.entries(cells).map(([k, v]) => [k, (v ?? "").trim()])) as Partial<Record<PCol, string>>;
  if (c.tag && !c.tag.startsWith("#")) c.tag = tagForm(c.tag);
  if (c.type) c.type = /^power$/i.test(c.type) ? "PWR" : c.type.toUpperCase();
  return c;
}
/** A plant's shape but for its tag, to find a rename by: its description and its points. */
const shapeOf = (rows: Partial<Record<PCol, string>>[]) => rows.map((r) => [r.description, r.point, r.type].join("\u0001")).sort().join("\u0002");

/** The lines put into a project, by the grid's own cells: new plant, new points, and what's said of those there. */
const putLines = (project: Project, lines: readonly PutLine[], library: readonly DeviceEntry[] = [], said?: Said): void => tidiedOnce(project, () => putEach(project, lines, library, said));
type PutLine = { cells: Partial<Record<PCol, string>>; from?: string };
type Said = (i: number, c: PCol, why: string) => void;
function putEach(project: Project, lines: readonly PutLine[], library: readonly DeviceEntry[], said?: Said): void {
  const devices = new Map<string, { name: string; i: number }>();
  // A plant's own cells are on every row of it: the first that says something else is taken, the rest don't put it back.
  const told = new Set<string>();
  const byTag = (tag: string) => project.plant.find((p) => !p.module && p.tag === tag);
  let last = project.plant.filter((x) => !x.module && !x.equipment).pop()?.id;
  const attempt = (i: number, c: PCol, f: () => void) => {
    try {
      f();
    } catch (e) {
      if (!(e instanceof OpError)) throw e;
      said?.(i, c, e.message);
    }
  };
  lines.forEach(({ cells: c, from }, i) => {
    let it = byTag(c.tag!);
    if (!it && from) {
      const old = byTag(from);
      if (old) attempt(i, "tag", () => setCell(project, { id: "", plant: old.id, first: true }, "tag", c.tag!));
      it = old;
    }
    const fresh = !it;
    if (!it) {
      it = addDesignPlant(project, "", last);
      last = it.id;
      setCell(project, { id: "", plant: it.id, first: true }, "tag", c.tag!);
    }
    const id = it.id;
    const plant = () => project.plant.find((p) => p.id === id)!;
    const row = (point?: string): PRow => ({ id: "", plant: id, ...(point ? { point } : {}), first: true });
    const put = (r: PRow, k: PCol) => {
      // Worked out from its tag already, in the same words: it follows its pattern, never typed over it (v0.9 E296, E619).
      if (k === "description" && plant().descByTag && plant().description === c[k]) return;
      if (c[k] && (fresh || actualOf(project, r, k) !== c[k])) attempt(i, k, () => setCell(project, r, k, c[k]!));
    };
    // *Panel* is no system: what's in the panel itself, fed or on a network there.
    if (fresh && c.system === "Panel") setPlantDesign(project, id, { inPanel: true });
    for (const k of PLANT_SIDE) {
      if ((k === "system" && c.system === "Panel") || told.has(`${id}:${k}`) || !c[k] || (!fresh && actualOf(project, row(), k) === c[k])) continue;
      told.add(`${id}:${k}`);
      put(row(), k);
    }
    if (c.device && !devices.has(id) && actualOf(project, row(), "device") !== c.device) devices.set(id, { name: c.device, i });
    if (!c.point && !POINT_SIDE.some((k) => c[k])) return;
    const h = heldByDevice(project, plant());
    let q = plant().points?.find((x) => x.name.toLowerCase() === (c.point ?? "").toLowerCase()) ?? (c.point ? undefined : plant().points?.length === 1 ? plant().points![0] : undefined);
    if (!q) {
      if (h?.points) return void said?.(i, "point", `${h.dev.name} has no point called ${c.point || "that"}: which it has is its device's`);
      const name = addDesignPoint(project, id, c.point ? { name: c.point } : {}).name;
      q = plant().points!.find((x) => x.name === name)!;
    }
    const at = row(q.name);
    for (const k of POINT_SIDE) if (!heldCol(h, k, q)) put(at, k);
  });
  // Devices last, so each finds its plant's points there and takes them as its own.
  for (const [id, d] of devices)
    attempt(d.i, "device", () => {
      // One it hasn't got yet that the library has comes in from there, as picking it would bring it.
      const lib = !project.devices?.some((x) => x.name.toLowerCase() === d.name.toLowerCase()) ? library.find((x) => x.name.toLowerCase() === d.name.toLowerCase()) : undefined;
      setCell(project, { id: "", plant: id, first: true }, "device", lib ? useLibraryDevice(project, lib).name : d.name);
    });
}

/** Rows reviewed against the project. `asNew` the renames taken as new plant instead; `whole`, what's not in the sheet said too. */
export function reviewSheet(project: Project, raw: readonly SheetLine[], opts: { edits?: Record<string, Partial<Record<PCol, string>>>; asNew?: ReadonlySet<string>; whole?: boolean; library?: readonly DeviceEntry[] } = {}): SheetReview {
  const lines = raw.map((r) => ({ id: `line:${r.line}`, line: r.line, cells: tidy({ ...r.cells, ...(opts.edits?.[`line:${r.line}`] ?? {}) }) })).filter((r) => !r.cells.tag?.startsWith("#"));
  const out: SheetRow[] = [];
  const mine = project.plant.filter((p) => !p.module && !p.equipment);
  const known = new Map(mine.filter((p) => p.tag).map((p) => [p.tag, p]));
  const inSheet = new Map<string, typeof lines>();
  for (const l of lines) if (l.cells.tag) inSheet.set(l.cells.tag, [...(inSheet.get(l.cells.tag) ?? []), l]);
  // A plant whose tag isn't in the sheet, and a new tag there with its words and points: it's been renamed.
  const gone = mine.filter((p) => p.tag && !inSheet.has(p.tag) && !p.inPanel);
  const cellsNow = (p: PlantItem) => rowsOfPlant(p).map((r) => Object.fromEntries(PLANT_COLS.map((c) => [c.key, actualOf(project, r, c.key)])) as Record<PCol, string>);
  const renamed = new Map<string, PlantItem>();
  for (const [tag, ls] of inSheet) {
    if (known.has(tag) || opts.asNew?.has(tag)) continue;
    const shape = shapeOf(ls.map((l) => l.cells));
    const was = gone.find((p) => p.description && ![...renamed.values()].includes(p) && shapeOf(cellsNow(p)) === shape);
    if (was) renamed.set(tag, was);
  }
  // Problems of the row itself: it isn't tried.
  const seen = new Set<string>();
  const good: typeof lines = [];
  const say = (l: (typeof lines)[number], col: PCol, says: string) => out.push({ id: l.id, line: l.line, kind: "problem", cells: { ...blank(), ...l.cells }, what: says, bad: { [col]: { says } } });
  for (const l of lines) {
    const lost = (Object.entries(l.cells) as [PCol, string][]).find(([, v]) => EXCEL_LOST.test(v));
    const key = `${l.cells.tag}\u0000${(l.cells.point ?? "").toLowerCase()}`;
    if (lost) say(l, lost[0], `Excel took what was here for a formula and lost it. Import the workbook itself (.xlsx) and it's read as it was typed`);
    else if (!l.cells.tag) say(l, "tag", "No tag: a row is matched by its tag");
    else if (/\?$/.test(l.cells.tag)) say(l, "tag", `${l.cells.tag} isn't numbered yet: type a tag`);
    else if (l.cells.point && seen.has(key)) say(l, "point", `${l.cells.tag} ${l.cells.point} is in it twice`);
    else (seen.add(key), good.push(l));
  }
  // Done on a copy, and read back.
  const after = clone(project);
  const wrong = new Map<number, Partial<Record<PCol, { says: string; meant?: string }>>>();
  putLines(after, good.map((l) => ({ cells: l.cells, ...(renamed.has(l.cells.tag!) ? { from: renamed.get(l.cells.tag!)!.tag } : {}) })), opts.library, (i, c, says) => wrong.set(i, { ...(wrong.get(i) ?? {}), [c]: { says } }));
  // As it's taken: what one row waited on another for is right once they're all in (two points' numbers changed over, E843).
  takeKept(after);
  const firstSeen = new Set<string>();
  const shownAt = new Set<string>();
  good.forEach((l, i) => {
    const tag = l.cells.tag!;
    const it = after.plant.find((p) => !p.module && p.tag === tag);
    const first = !firstSeen.has(tag);
    firstSeen.add(tag);
    const bad = { ...(wrong.get(i) ?? {}) };
    const from = renamed.get(tag);
    if (!it) return void out.push({ id: l.id, line: l.line, kind: "problem", cells: { ...blank(), ...l.cells }, bad, what: Object.values(bad)[0]?.says ?? "It can't be taken" });
    const row = (p: PlantItem): PRow => {
      const q = (p.points ?? []).find((x) => x.name.toLowerCase() === (l.cells.point ?? "").toLowerCase()) ?? (l.cells.point ? undefined : p.points?.[0]);
      return { id: "", plant: p.id, ...(q ? { point: q.name } : {}), first: true };
    };
    const cells = blank();
    const old = known.get(tag) ?? from;
    const p = old && project.plant.find((x) => x.id === old.id);
    for (const c of PLANT_COLS) {
      const x = cellOf(after, row(it), c.key);
      cells[c.key] = x.text;
      // What's flagged in the project already and isn't changed by the sheet is Equipment's to say, not the import's (E786).
      if (x.wrong && !bad[c.key] && !(p && cellOf(project, row(p), c.key).wrong && actualOf(project, row(p), c.key) === x.text)) bad[c.key] = x.wrong;
    }
    for (const k of Object.keys(bad) as PCol[]) if (l.cells[k]) cells[k] = l.cells[k]!;
    const said = { ...(Object.keys(bad).length ? { bad } : {}), at: row(it) };
    const q = p && (l.cells.point ? p.points?.find((x) => x.name.toLowerCase() === l.cells.point!.toLowerCase()) : (p.points?.[0] ?? null));
    if (!p) return void out.push({ id: l.id, line: l.line, kind: "add", cells, what: first ? "New plant" : "Another point on it", ...said });
    const added = q === undefined && !bad.point;
    const was: SheetRow["was"] = {};
    for (const c of SHEET_COLS) {
      const own = PLANT_OWN.includes(c.key) || c.key === "tag";
      const v = actualOf(project, added ? { id: "", plant: p.id, first: true } : row(p), c.key);
      if (v === cells[c.key] || bad[c.key] || (added && !own)) continue;
      // The plant's own, once, on the row that says it.
      if (own) {
        if (shownAt.has(`${p.id}:${c.key}`) || (l.cells[c.key] !== undefined && l.cells[c.key] !== cells[c.key])) continue;
        shownAt.add(`${p.id}:${c.key}`);
      }
      was[c.key] = v;
    }
    const n = Object.keys(was).length;
    const words = (Object.entries(was) as [PCol, string][]).map(([k, v]) => `${PLANT_COLS.find((c) => c.key === k)!.label} ${v || "none"} → ${cells[k] || "none"}`).join(" · ");
    if (added) return void out.push({ id: l.id, line: l.line, kind: "add", cells, ...(n ? { was } : {}), what: ["A new point on it", words].filter(Boolean).join(" · "), ...said, ...(from ? { from: from.tag } : {}) });
    if (from) return void out.push({ id: l.id, line: l.line, kind: "rename", cells, was, from: from.tag, what: first ? `${from.tag} renamed` : `With ${from.tag}'s rename`, ...said });
    out.push({ id: l.id, line: l.line, kind: n ? "change" : Object.keys(bad).length ? "problem" : "same", cells, ...(n ? { was } : {}), what: n ? words : (Object.values(bad)[0]?.says ?? "The same"), ...said });
  });
  if (opts.whole) {
    const taken = new Set([...renamed.values()].map((p) => p.id));
    for (const p of mine) {
      if (taken.has(p.id) || p.inPanel || !p.tag) continue;
      const rows = rowsOfPlant(p);
      if (!inSheet.has(p.tag)) rows.slice(0, 1).forEach((r) => out.push({ id: `plant:${p.id}`, kind: "gone", cells: Object.fromEntries(PLANT_COLS.map((c) => [c.key, actualOf(project, r, c.key)])) as Record<PCol, string>, what: "In the project, not in the sheet" }));
      else for (const q of p.points ?? []) if (!seen.has(`${p.tag}\u0000${q.name.toLowerCase()}`) && !inSheet.get(p.tag)!.some((l) => !l.cells.point)) out.push({ id: `point:${p.id}:${q.name}`, kind: "gone", cells: Object.fromEntries(PLANT_COLS.map((c) => [c.key, actualOf(project, { id: "", plant: p.id, point: q.name, first: true }, c.key)])) as Record<PCol, string>, what: "In the project, not in the sheet" });
    }
  }
  const order = (r: SheetRow) => r.line ?? 1e9;
  return { rows: out.sort((a, b) => order(a) - order(b)), after };
}
/**
 * The rows to be taken, put in; what's to go, taken out. The caller makes it one undo. What's its plant's own is said once, on
 * one of its rows: left there, another of them doesn't bring it in (E899).
 */
export function takeSheet(project: Project, rows: readonly SheetRow[], taken: (r: SheetRow) => boolean, library: readonly DeviceEntry[] = []): void {
  const here = new Set(project.plant.filter((p) => !p.module).map((p) => p.tag));
  const brings = (r: SheetRow) => (Object.entries(r.cells) as [PCol, string][]).filter(([k]) => k !== "drawn" && (!PLANT_OWN.includes(k) || !here.has(r.from ?? r.cells.tag) || r.was?.[k] !== undefined || !!r.bad?.[k]));
  putLines(project, rows.filter((r) => r.line !== undefined && taken(r) && r.kind !== "same" && !(r.kind === "problem" && !r.cells.tag)).map((r) => ({ cells: Object.fromEntries(brings(r)), ...(r.from ? { from: r.from } : {}) })), library);
  for (const r of rows) {
    if (r.kind !== "gone" || !taken(r)) continue;
    const [what, id, ...name] = r.id.split(":");
    if (what === "point") deleteDesignPoint(project, id!, name.join(":"));
    else if (project.plant.some((p) => p.id === id)) deletePlant(project, id!);
  }
}

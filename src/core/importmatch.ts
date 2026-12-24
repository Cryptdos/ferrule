/**
 * The import's matching (v0.9 E423, N1's board 6, ruled 22 Dec 2026 20:11 to 20:57 and 23 Dec 18:57, as drawn): a points
 * list laid out its own way read into Ferrule's fields. Its headings are found (a title above them isn't taken), its
 * columns suggested to Ferrule's fields from their headings for you to check, each changeable, with a note where one
 * isn't taken or is read with something dropped; its values put to Ferrule's words where they aren't Ferrule's already,
 * an unclear one asked (*an NTC 10k is a curve: which?*); its section titles left out, a plant's later rows taking the
 * tag above where theirs is empty, *tbc* addresses taken with no channel; a column holding two things read as the
 * point after the plant's description, or split by a character picked, or taken whole. It's matched afresh for each
 * file: nothing is kept for the next (20:21). What it reads goes on to the review (v0.9 E422).
 */
import { POINT_FORMS, READ_SIGNALS, DRIVEN_SIGNALS, DIGITAL_SIGNALS, VOLT_FREE, RESISTANCE_CURVES, type PointForm, type Project } from "./model";
import { modulesOf } from "./modules";
import { parseCsv } from "./importpoints";
import type { RawRow, RCol } from "./review";

/** What a file's column can be read as: one of Ferrule's fields, both a kind and a signal, or not taken. */
export type MField = RCol | "kindSignal" | "channel" | "controller" | "";
export const MFIELDS: { value: MField; label: string }[] = [
  { value: "", label: "—" },
  { value: "system", label: "System" },
  { value: "tag", label: "Tag" },
  { value: "description", label: "Description" },
  { value: "point", label: "Point" },
  { value: "type", label: "IO type" },
  { value: "form", label: "What kind" },
  { value: "signal", label: "Signal" },
  { value: "kindSignal", label: "What kind and signal" },
  { value: "terminals", label: "Terminals" },
  { value: "channel", label: "Channel" },
  { value: "controller", label: "Controller" },
];

/** The words a heading is known by (any case, its punctuation and spaces aside). */
const HEADS: [MField, string[]][] = [
  ["system", ["system", "area", "service", "section", "group", "systemname"]],
  ["tag", ["tag", "plantref", "plantreference", "ref", "reference", "planttag", "equipment", "equipmenttag", "equipmentref", "item", "devicetag", "asset", "assettag"]],
  ["description", ["description", "plantdescription", "desc", "plantname", "equipmentdescription", "name"]],
  ["point", ["point", "pointdescription", "pointname", "function", "iodescription", "signalname", "pointdesc"]],
  ["type", ["type", "pttype", "iotype", "io", "pointtype", "i/o", "i/otype"]],
  ["form", ["form", "whatkind", "kind"]],
  ["kindSignal", ["signal", "signaltype", "sensor", "sensortype", "range", "signalrange"]],
  ["terminals", ["terminals", "terminal"]],
  ["channel", ["channel", "address", "ioaddress", "hardwareaddress", "pointaddress", "hwaddress"]],
  ["controller", ["outstation", "controller", "os", "outstationref", "controllerref"]],
];
const squash = (s: string) => s.toLowerCase().replace(/[\s_.\-:()#]+/g, "");

/** A heading's field, where its words are one of Ferrule's; else none. */
export function headingField(h: string): MField {
  const k = squash(h);
  if (!k) return "";
  for (const [f, words] of HEADS) if (words.includes(k)) return f;
  return "";
}

/** A file read as rows of cells, and where its headings are: the first of its first ten rows with two headings known. */
export function findHeadings(all: string[][]): number {
  for (let i = 0; i < Math.min(10, all.length); i++) if ((all[i] ?? []).filter((c) => headingField(c)).length >= 2) return i;
  return 0;
}

/** A value in a file and how Ferrule reads it, with the IO type it was found with. */
export interface ValueMatch {
  /** Its text as written, and the row's IO type it goes with (*VFC* with DO, *VFC* with DI). */
  text: string;
  with: string;
  /** Ferrule's form and signal for it. */
  form?: PointForm;
  signal?: string;
  /** Unclear: the question, and the choices; `form`/`signal` the suggestion till it's answered. */
  ask?: string;
  options?: string[];
}

/** A form's words as the review reads them (*volt-free contact*). */
const formWord = (f: PointForm) => POINT_FORMS.find((x) => x.value === f)?.label.toLowerCase() ?? f;
/** A value's family in any case, spaces and dashes aside: *0-10V*, *0–10 v*, *vfc*. */
const vkey = (s: string) => s.toLowerCase().replace(/[\s\-–_.]+/g, "");

/** The signals Ferrule names, by their squashed spelling. */
const OWN_SIGNALS = new Map([...READ_SIGNALS, ...DRIVEN_SIGNALS, ...DIGITAL_SIGNALS, VOLT_FREE].map((s) => [vkey(s), s] as const));
const VOLT_FREE_WORDS = ["vfc", "voltfree", "vf", "voltfreecontact", "drycontact", "contact", "dry", "vfco"];
const NTC10K = ["ntc10k", "ntc10kohm", "10kntc", "ntc10"];

/**
 * How Ferrule reads a value of a *What kind and signal* column (or a *Signal* one) with its row's IO type: a volt-free
 * contact by its side, a voltage or current by its range, a resistance by its curve; an NTC 10k asked, as it's a curve
 * by more than one name. Ferrule's own signals read as they are. None where it doesn't know it.
 */
export function readValue(text: string, type: string): ValueMatch | undefined {
  const k = vkey(text);
  const t = type.trim().toUpperCase();
  if (!k) return undefined;
  if (VOLT_FREE_WORDS.includes(k)) {
    if (t === "DO") return { text, with: t, form: "dry-in", signal: VOLT_FREE };
    return { text, with: t || "DI", form: "contact", signal: VOLT_FREE };
  }
  if (NTC10K.includes(k)) {
    const curves = RESISTANCE_CURVES.flatMap((g) => g.list).filter((c) => /10k/i.test(c));
    return { text, with: t || "AI", form: "analogue-out", signal: "10K3A1", ask: "an NTC 10k is a curve: which?", options: curves };
  }
  const own = OWN_SIGNALS.get(k);
  if (own) {
    const digital = DIGITAL_SIGNALS.includes(own) || own === VOLT_FREE;
    if (own === VOLT_FREE) return { text, with: t, form: t === "DO" ? "dry-in" : "contact", signal: own };
    if (digital) return { text, with: t, form: t === "DO" ? "powered-in" : "powered-out", signal: own };
    // A range read by the controller (AI) or driven by it (AO).
    if (t === "AO") return DRIVEN_SIGNALS.includes(own) ? { text, with: t, form: "analogue-in", signal: own } : undefined;
    return READ_SIGNALS.includes(own) ? { text, with: t || "AI", form: "analogue-out", signal: own } : undefined;
  }
  // A digital voltage as typed (*24vdc*).
  const m = /^(\d+(?:\.\d+)?)v?(ac|dc)$/.exec(k);
  if (m) {
    const s = `${Number(m[1])} V ${m[2]!.toUpperCase()}`;
    return { text, with: t, form: t === "DO" ? "powered-in" : "powered-out", signal: s };
  }
  return undefined;
}

/** A column as matched: the file's heading, its first rows, the field it's read as, and its note. */
export interface ColMatch {
  index: number;
  heading: string;
  first: string[];
  field: MField;
  note: string;
}
/** A column holding two things (18:57): the point after the plant's description, split by a character, or whole. */
export type Split = { how: "after" } | { how: "char"; char: string } | { how: "whole" };

export interface Matching {
  /** All the file's rows, and its headings' row among them (the rows above are its title, not taken). */
  all: string[][];
  head: number;
  cols: ColMatch[];
  /** The values found that aren't Ferrule's words, each with how it's read; `answer` set once an unclear one's picked. */
  values: (ValueMatch & { answer?: string })[];
  /** The *Point* column's two things, where it holds the plant's words as well. */
  split: Split;
}

/** The file's columns' fields as matched: each field's column, -1 for none. */
const at = (m: Pick<Matching, "cols">, f: MField): number => m.cols.find((c) => c.field === f)?.index ?? -1;

/** A module named by its place (*1/*): the project's controller's modules in rail order, from 1. */
function moduleByNo(project: Project, no: number): string | undefined {
  const ctrl = project.controllers?.[0];
  const mods = ctrl ? modulesOf(project, ctrl) : [];
  return mods[no - 1]?.tag;
}

/**
 * Match a file afresh (E423): its headings found, its columns suggested from them with their notes, its values that
 * aren't Ferrule's words listed with how they're read. Nothing is kept for the next file (20:21).
 */
export function matchFile(project: Project, text: string): Matching {
  const all = parseCsv(text);
  const head = findHeadings(all);
  const heads = all[head] ?? [];
  const body = all.slice(head + 1);
  const used = new Set<MField>();
  const cols: ColMatch[] = heads.map((h, index) => {
    let field = headingField(h);
    // One column a field: a second named the same is offered, not taken.
    if (field && used.has(field)) field = "";
    if (field) used.add(field);
    return { index, heading: h.trim(), first: body.slice(0, 3).map((r) => (r[index] ?? "").trim()), field, note: "" };
  });
  // *Point Description* holding the plant's words too: taken as the point, after the plant's description.
  const m: Matching = { all, head, cols, values: [], split: { how: "after" } };
  annotate(project, m);
  m.values = valuesOf(m);
  return m;
}

/** Each column's note (E423): what isn't taken and why, what's dropped as it's read. */
export function annotate(project: Project, m: Matching): void {
  const body = m.all.slice(m.head + 1);
  const ctrls = project.controllers?.length ?? 0;
  for (const c of m.cols) {
    c.note = "";
    if (!c.field) c.note = "not taken";
    else if (c.field === "controller") c.note = ctrls <= 1 ? "not taken: one controller here" : "not taken: its points are put on a channel by Channel";
    else if (c.field === "channel") {
      // A module by its place (*1/DO1*): the place dropped, the module named.
      const v = body.map((r) => (r[c.index] ?? "").trim()).find((x) => /^\d+\s*\//.test(x));
      if (v) {
        const no = Number(/^(\d+)/.exec(v)![1]);
        const tag = moduleByNo(project, no);
        c.note = tag ? `${no}/ dropped: module ${no} is ${tag}` : `${no}/ dropped: no module ${no} here, taken with no channel`;
      }
    } else if (c.field === "point" && m.split.how === "after" && at(m, "description") >= 0) c.note = "the words after the plant's: Enable, …";
  }
  const vals = valuesOf(m);
  const ks = m.cols.find((c) => c.field === "kindSignal" || c.field === "signal");
  if (ks && vals.length) ks.note = `${vals.length} value${vals.length === 1 ? "" : "s"} to match, below`;
}

/** The values of a kind-and-signal (or a signal) column that aren't Ferrule's words, each once with its row's IO type. */
function valuesOf(m: Matching): ValueMatch[] {
  const col = at(m, "kindSignal") >= 0 ? at(m, "kindSignal") : at(m, "signal");
  if (col < 0) return [];
  const typeCol = at(m, "type");
  const seen = new Map<string, ValueMatch>();
  for (const r of m.all.slice(m.head + 1)) {
    const text = (r[col] ?? "").trim();
    if (!text) continue;
    const type = typeCol >= 0 ? (r[typeCol] ?? "").trim().toUpperCase() : "";
    const key = `${vkey(text)}\u0000${type}`;
    if (seen.has(key)) continue;
    // Ferrule's own words, read as they are, aren't listed.
    if (at(m, "kindSignal") < 0 && [...OWN_SIGNALS.values()].includes(text)) continue;
    const v = readValue(text, type) ?? { text, with: type, ask: "Ferrule doesn't know it: which?", options: optionsFor(type) };
    seen.set(key, v);
  }
  return [...seen.values()];
}
/** What a value can be read as, by its row's IO type. */
function optionsFor(type: string): string[] {
  switch (type) {
    case "AI":
      return READ_SIGNALS;
    case "AO":
      return DRIVEN_SIGNALS;
    default:
      return [VOLT_FREE, ...DIGITAL_SIGNALS];
  }
}
/** How many values are matched, and how many still to answer (an unclear one not yet picked). */
export function valueCounts(m: Matching): { matched: number; toAnswer: number } {
  return { matched: m.values.filter((v) => !v.ask || v.answer).length, toAnswer: m.values.filter((v) => v.ask && !v.answer).length };
}

/** What a row's rows note (E423's *Its rows*): the headings' row, section titles, tags carried down, *tbc* addresses. */
export interface RowsNote {
  headRow: number;
  title: number;
  sections: string[];
  carried: number;
  tbc: number;
}

/**
 * The file's rows read into Ferrule's fields (E423), for the review (E422): a section title (a row with no tag and no
 * point) isn't a row; a row with no tag takes the one above's; a *tbc* address is no channel. A kind-and-signal value
 * is read as its match says, an answered one as answered.
 */
export function matchedRows(project: Project, m: Matching): { rows: RawRow[]; note: RowsNote } {
  const body = m.all.slice(m.head + 1);
  const col = (f: MField) => at(m, f);
  const ks = col("kindSignal");
  const note: RowsNote = { headRow: m.head + 1, title: m.head, sections: [], carried: 0, tbc: 0 };
  const rows: RawRow[] = [];
  let lastTag = "";
  let lastDesc = "";
  let lastSystem = "";
  body.forEach((r, i) => {
    const line = m.head + 2 + i;
    const get = (f: MField) => (col(f) < 0 ? "" : (r[col(f)] ?? "").trim());
    let tag = get("tag");
    let point = get("point");
    // A section title: nothing in the tag or the point (*VENTILATION*), or a lone word with no number in the tag's
    // column (a tag has one): not a row, its words noted.
    const words = r.map((c) => c.trim()).filter(Boolean);
    if ((!tag && !point) || (words.length === 1 && tag && !point && !/\d/.test(tag))) {
      if (words.length) note.sections.push(words[0]!);
      return;
    }
    let description = get("description");
    if (!tag && lastTag) {
      tag = lastTag;
      if (!description) description = lastDesc;
      note.carried++;
    }
    // The point after the plant's description, where the point column holds both (*Supply Fan Enable*).
    if (point) {
      if (m.split.how === "after" && description && point.toLowerCase().startsWith(description.toLowerCase())) point = point.slice(description.length).trim() || point;
      else if (m.split.how === "char") {
        const at2 = point.lastIndexOf(m.split.char);
        if (at2 >= 0) point = point.slice(at2 + 1).trim();
      }
    }
    const type = get("type").toUpperCase();
    let form = get("form");
    let signal = get("signal");
    if (ks >= 0) {
      const text = (r[ks] ?? "").trim();
      const v = m.values.find((x) => vkey(x.text) === vkey(text) && x.with === (type || x.with));
      const got = v ? { form: v.form, signal: v.answer ?? v.signal } : readValue(text, type);
      if (got?.form) form = formWord(got.form);
      if (got?.signal) signal = got.signal;
    } else if (signal) {
      const v = m.values.find((x) => vkey(x.text) === vkey(signal) && x.with === type);
      if (v?.answer) signal = v.answer;
      else if (v?.signal) signal = v.signal;
    }
    // A form from the IO type alone, where none is given (*AI*: an analogue output).
    if (!form && point && type) {
      const f = { DI: "contact", DO: "dry-in", AI: "analogue-out", AO: "analogue-in" }[type] as PointForm | undefined;
      if (f) form = formWord(f);
    }
    let channel = get("channel");
    if (/^tbc$/i.test(channel)) {
      channel = "";
      note.tbc++;
    } else if (/^\d+\s*\//.test(channel)) {
      const no = Number(/^(\d+)/.exec(channel)![1]);
      const mod = moduleByNo(project, no);
      channel = mod ? `${mod} ${channel.replace(/^\d+\s*\/\s*/, "")}` : "";
    }
    const system = get("system") || lastSystem;
    lastTag = tag;
    lastDesc = description;
    lastSystem = system;
    rows.push({ line, cells: { system, tag, description, point, form, signal, type, terminals: get("terminals"), ...(channel ? { channel } : {}) } });
  });
  return { rows, note };
}

/** The foot's count (E423): *9 columns, 7 taken · 5 values matched, 1 to answer*. */
export function matchSummary(m: Matching): string {
  const taken = m.cols.filter((c) => c.field && c.field !== "controller").length;
  const v = valueCounts(m);
  return `${m.cols.length} column${m.cols.length === 1 ? "" : "s"}, ${taken} taken · ${v.matched} value${v.matched === 1 ? "" : "s"} matched${v.toAnswer ? `, ${v.toAnswer} to answer` : ""}`;
}

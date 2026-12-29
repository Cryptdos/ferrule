/**
 * Plant as a grid (v0.9 E419, N1's board 1 as redrawn at 18:45, ruled 22 Dec 2026 20:11 and 23 Dec 18:38 to 18:45): a view
 * of its own, led by the data, for setting up: **one row a point**, a plant's tag and description repeated grey on its
 * other rows; the columns *Tag*, *Description*, *Point*, *IO type*, *What kind*, *Signal*, *Terminals*, *Channel*,
 * *Device* and *Network* (and *System*, a column like any other when it isn't grouped by); **drop-downs filtered by the
 * row**; **a wrong value kept as typed and flagged**, with what's meant offered (*NO doesn't suit an analogue input. You
 * may want Return*), Check counting it; Ctrl+C and Ctrl+V with a spreadsheet, a paste going through the import's review
 * first (v0.9 E422). Each change is one undo (the caller's). The list and its pages stay for everything else.
 */
import { DRAWN_ONLY, DRIVEN_GROUPS, POINT_FORMS, POINT_ROLES, READ_GROUPS, VOLTAGE_FORMS, plantLabel, powerVoltage, type IoPoint, type PinRole, type PlantItem, type PointForm, type Project } from "./model";
import { addDesignPlant, addDesignPoint, addSystem, allocate, channelTypes, pointOnChannel, pointType, setPlantDesign, signalsFor, systemGroups, updateDesignPoint } from "./design";
import { OpError, deviceKeySuits, setDevices, updatePlant } from "./ops";
import { suitsKind } from "./devices";
import { aOrAn, ROLE_WORDS, roleMisfit, roleOfWord, termsText } from "./points";
import { setPointTerms } from "./importpoints";
import { channelFor, channelText, type RawRow } from "./review";
import { tagForm } from "./tagform";

export type PCol = "system" | "tag" | "description" | "point" | "type" | "kind" | "signal" | "terminals" | "channel" | "device" | "network";
/** The grid's columns (18:38), with *System* first where it isn't grouped by. */
export const PLANT_COLS: { key: PCol; label: string; w: number }[] = [
  { key: "system", label: "System", w: 150 },
  { key: "tag", label: "Tag", w: 150 },
  { key: "description", label: "Description", w: 240 },
  { key: "point", label: "Point", w: 110 },
  { key: "type", label: "IO type", w: 84 },
  { key: "kind", label: "What kind", w: 140 },
  { key: "signal", label: "Signal", w: 100 },
  { key: "terminals", label: "Terminals", w: 190 },
  { key: "channel", label: "Channel", w: 110 },
  { key: "device", label: "Device", w: 140 },
  { key: "network", label: "Network", w: 120 },
];

/** A row: a point, or a plant with none; `first` the plant's first row (its tag and description shown black). */
export interface PRow {
  id: string;
  plant: string;
  point?: string;
  first: boolean;
}
export interface PGroup {
  key: string;
  label: string;
  /** A system's name ("" for none, `PANEL_GROUP` for the panel's): its key, as the list folds it. */
  system: string;
  plant: number;
  points: number;
  rows: PRow[];
}

/** Each plant's rows, a point a row, in the list's order. */
export function rowsOfPlant(p: PlantItem): PRow[] {
  const pts = p.points ?? [];
  if (!pts.length) return [{ id: `${p.id}:`, plant: p.id, first: true }];
  return pts.map((q, i) => ({ id: `${p.id}:${q.name}`, plant: p.id, point: q.name, first: i === 0 }));
}

/** The panel's group's key, as the list folds it (`\u0000panel`). */
export const PANEL_GROUP = "\u0000panel";

/**
 * The grid's groups (*Group by: System*, 18:38), as the list's (`systemGroups`): the panel's first, then each system in
 * the project's order, then *No system*; keyed as the list folds them, so a group folded in one is folded in the other.
 */
export function plantGroups(project: Project): PGroup[] {
  return systemGroups(project).map((g) => {
    const key = g.panel ? PANEL_GROUP : g.name;
    return { key, label: g.panel ? "Panel" : g.name || "No system", system: key, plant: g.plant.length, points: g.plant.reduce((a, p) => a + (p.points?.length ?? 0), 0), rows: g.plant.flatMap(rowsOfPlant) };
  });
}
/** The plant the grid shows, as the list: field plant and the panel's, never a module or network equipment. */
const gridPlant = (project: Project) => systemGroups(project).flatMap((g) => g.plant);
/** Every row, ungrouped. */
export const plantRows = (project: Project): PRow[] => plantGroups(project).flatMap((g) => g.rows);

const plantOf = (project: Project, r: Pick<PRow, "plant">) => project.plant.find((p) => p.id === r.plant);
const pointOf = (p: PlantItem | undefined, r: Pick<PRow, "point">) => (r.point ? p?.points?.find((q) => q.name === r.point) : undefined);

/** What kind a point is, in the grid's words (18:38): a contact, a voltage, a resistance, a current… by its form and signal. */
export function kindOf(q: Pick<IoPoint, "form" | "signal">): string {
  switch (q.form) {
    case "contact":
      return "Volt-free contact";
    case "dry-in":
      return "Volt-free";
    case "powered-out":
    case "powered-in":
      return "Voltage";
    case "analogue-out":
    case "analogue-in": {
      const g = [...READ_GROUPS, ...DRIVEN_GROUPS].find((x) => x.list.includes(q.signal ?? ""));
      return g ? (g.label.startsWith("Resistance") ? "Resistance" : g.label) : "";
    }
    case "supply-in":
      return "Power";
    default:
      return "";
  }
}
/** The kinds a point of an IO type can be, each with its form and its signals' family. */
const KINDS: Record<string, { kind: string; form: PointForm; family?: string[] }[]> = {
  DI: [
    { kind: "Volt-free contact", form: "contact" },
    { kind: "Voltage", form: "powered-out" },
  ],
  DO: [
    { kind: "Volt-free", form: "dry-in" },
    { kind: "Voltage", form: "powered-in" },
  ],
  AI: READ_GROUPS.map((g) => ({ kind: g.label.startsWith("Resistance") ? "Resistance" : g.label, form: "analogue-out" as PointForm, family: g.list })),
  AO: DRIVEN_GROUPS.map((g) => ({ kind: g.label, form: "analogue-in" as PointForm, family: g.list })),
  PWR: [{ kind: "Power", form: "supply-in" }],
};
/** A point's IO type in the grid: its channel's side, *PWR* for power, *COMMS* for a comms plant's row. */
export function typeOf(p: PlantItem, q: IoPoint | undefined): string {
  if (!q) return p.connects === "comms" ? "COMMS" : "";
  if (q.form === "supply-in" || q.form === "supply-out" || q.form === "through") return "PWR";
  if (q.form === "comms") return "COMMS";
  return pointType(q.form) ?? "";
}

/** A cell as the grid shows it: its text, grey where it's the plant's repeated, red where it's a wrong value kept as typed. */
export interface PCell {
  text: string;
  grey?: boolean;
  /** A description worked out from its tag and not yet kept (v0.9 E296, 18:56): grey italic. */
  worked?: boolean;
  wrong?: { says: string; meant?: string };
}
/** The text of a cell, as the project has it. */
function valueOf(project: Project, p: PlantItem, q: IoPoint | undefined, c: PCol): string {
  switch (c) {
    case "system":
      return p.inPanel ? "Panel" : (p.system ?? "");
    case "tag":
      return plantLabel(p);
    case "description":
      return p.description;
    case "point":
      return q?.name ?? "";
    case "type":
      return typeOf(p, q);
    case "kind":
      return q ? kindOf(q) : "";
    case "signal":
      return q?.signal ?? "";
    case "terminals":
      return q ? termsText(p, q) : "";
    case "channel":
      return channelText(project, q);
    case "device":
      return p.device ? (project.devices?.find((d) => d.id === p.device)?.name ?? "") : "";
    case "network":
      return p.network ? (project.networks?.find((n) => n.id === p.network)?.name ?? "") : "";
  }
}
/** A cell's value as the project has it, never what's kept as typed: what a paste leaves alone is read from it. */
export function actualOf(project: Project, r: PRow, c: PCol): string {
  const p = plantOf(project, r);
  return p ? valueOf(project, p, pointOf(p, r), c) : "";
}
/** A cell: its value, or what was typed and kept where it was wrong (with what's meant), grey on a plant's later rows. */
export function cellOf(project: Project, r: PRow, c: PCol): PCell {
  const p = plantOf(project, r);
  if (!p) return { text: "" };
  const q = pointOf(p, r);
  const kept = (q && isPointCol(c) ? q.typed?.[c] : !isPointCol(c) ? p.typed?.[c] : undefined) ?? undefined;
  if (kept !== undefined) return { text: kept, wrong: why(project, p, q, c, kept) ?? { says: "kept as typed" } };
  const text = valueOf(project, p, q, c);
  return { text, ...(!r.first && (c === "tag" || c === "description" || c === "system") ? { grey: true } : {}), ...(c === "description" && p.descByTag === "worked" ? { worked: true } : {}) };
}
/** The point's own columns (a wrong one kept on the point); the rest are the plant's. */
const isPointCol = (c: PCol) => c === "point" || c === "type" || c === "kind" || c === "signal" || c === "terminals" || c === "channel";

/** The usual terminal sets for a form (18:38: *Sig=Signal Ret=Return* for an AI, *C=Common NO=NO* for a contact), named. */
export function termSets(form: PointForm): { text: string; says: string }[] {
  const r = (ps: [string, PinRole][]) => ps.map(([t, role]) => `${t}=${ROLE_WORDS[role]}`).join(" ");
  switch (form) {
    case "analogue-out":
      return [
        // Its supply a terminal with no role where it has one: an analogue point's roles are Signal and Return.
        { text: `+V ${r([["Sig", "signal"]])}`, says: "loop powered" },
        { text: r([["Sig", "signal"], ["Ret", "return"]]), says: "two wire" },
        { text: `+V ${r([["Sig", "signal"], ["0V", "return"]])}`, says: "three wire" },
      ];
    case "analogue-in":
      return [{ text: r([["Sig", "signal"], ["Ret", "return"]]), says: "two wire" }];
    case "contact":
      return [
        { text: r([["C", "common"], ["NO", "no"]]), says: "normally open" },
        { text: r([["C", "common"], ["NC", "nc"]]), says: "normally closed" },
        { text: r([["C", "common"], ["NO", "no"], ["NC", "nc"]]), says: "changeover" },
      ];
    case "dry-in":
      return [{ text: r([["1", "input"], ["2", "common"]]), says: "its input and common" }];
    case "powered-out":
    case "powered-in":
      return [{ text: r([["1", "signal"], ["2", "return"]]), says: "its signal and return" }];
    case "supply-in":
      return [
        { text: r([["L", "line"], ["N", "neutral"], ["E", "earth"]]), says: "mains" },
        { text: r([["+V", "+v"], ["0V", "0v"]]), says: "DC" },
      ];
    default: {
      // Its own roles; FE, drawn only, is never part of a usual set (v0.9 E611).
      const own = (POINT_ROLES[form] ?? []).filter((x) => !DRAWN_ONLY.has(x.role));
      return own.length ? [{ text: own.map((x) => `${ROLE_WORDS[x.role]}=${ROLE_WORDS[x.role]}`).join(" "), says: "" }] : [];
    }
  }
}

/** The drop-down's choices for a cell, filtered by its row (18:38: the hierarchy, as everywhere). */
export function optionsOf(project: Project, r: PRow, c: PCol): string[] {
  const p = plantOf(project, r);
  if (!p) return [];
  const q = pointOf(p, r);
  switch (c) {
    case "system":
      return ["", ...(project.systems ?? [])];
    case "type":
      return q ? ["DI", "DO", "AI", "AO", "PWR"] : [];
    case "kind":
      return q ? (KINDS[typeOf(p, q)] ?? []).map((k) => k.kind) : [];
    case "signal": {
      if (!q) return [];
      const all = signalsFor(p, q);
      const fam = (KINDS[typeOf(p, q)] ?? []).find((k) => k.kind === kindOf(q))?.family;
      return fam ? all.filter((s) => fam.includes(s)) : all;
    }
    case "terminals":
      return q ? termSets(q.form).map((s) => s.text) : [];
    case "channel": {
      if (!q) return [];
      const t = pointType(q.form);
      if (!t) return [];
      const out: string[] = [];
      for (const m of project.plant.filter((x) => x.module))
        for (const ch of m.points ?? []) {
          if (!channelTypes(m, ch).includes(t)) continue;
          const on = pointOnChannel(project, { module: m.id, point: ch.name });
          if (on && !(on.plant === p && on.point === q)) continue;
          out.push(`${plantLabel(m)} ${ch.name}`);
        }
      return ["", ...out];
    }
    case "device": {
      // The devices that suit it, as its page's Device picks from (v0.9 E49).
      const suits = deviceKeySuits(project, `plant:${p.id}`) ?? [];
      return ["", ...(project.devices ?? []).filter((d) => suits.some((k) => suitsKind(d, k))).map((d) => d.name)];
    }
    case "network":
      return p.connects === "comms" || p.connects === "both" ? ["", ...(project.networks ?? []).map((n) => n.name)] : [];
    default:
      return [];
  }
}

/** An IO type in words, for a flag (18:38: *NO doesn't suit an analogue input*). */
const IO_WORDS: Record<string, string> = { DI: "digital input", DO: "digital output", AI: "analogue input", AO: "analogue output", PWR: "power supply" };

/** What's wrong with a value typed in a cell, and what's meant where it's clear; none where it's right. */
export function why(project: Project, p: PlantItem, q: IoPoint | undefined, c: PCol, typed: string): { says: string; meant?: string } | undefined {
  const t = typed.trim();
  if (!t) return undefined;
  const r: PRow = { id: "", plant: p.id, ...(q ? { point: q.name } : {}), first: true };
  const opts = optionsOf(project, r, c);
  const near = (list: string[]) => list.find((x) => x.toLowerCase() === t.toLowerCase()) ?? list.find((x) => x.toLowerCase().replace(/[\s\-–]/g, "") === t.toLowerCase().replace(/[\s\-–]/g, ""));
  switch (c) {
    case "type":
    case "kind":
    case "signal":
    case "device":
    case "network":
    case "system": {
      if (opts.includes(t)) return undefined;
      // A power point's voltage off the list, typed as a device's *Takes* is (v0.9 E611): *110 V AC*.
      const typed = c === "signal" && q && !p.module && VOLTAGE_FORMS.has(q.form) ? powerVoltage(t) : undefined;
      if (typed) return typed === t ? undefined : { says: `${t} reads as ${typed}`, meant: typed };
      const m = near(opts);
      if (m !== undefined && m === t) return undefined;
      const what = c === "type" ? "an IO type" : c === "kind" ? `a kind ${q ? `for ${aOrAn(typeOf(p, q))}` : ""}`.trim() : c === "signal" ? `a signal for ${aOrAn(kindOf(q ?? { form: "none" as PointForm }).toLowerCase() || "this point")}` : c === "device" ? "one of the project's devices" : c === "network" ? "one of the project's networks" : "one of the project's systems";
      return { says: `${t} isn't ${what}`, ...(m ? { meant: m } : {}) };
    }
    case "terminals": {
      if (!q) return { says: "terminals need a point to be on" };
      for (const tok of t.split(/[\s,]+/).filter(Boolean)) {
        const eq = tok.indexOf("=");
        if (eq < 0) continue;
        const role = roleOfWord(tok.slice(eq + 1));
        if (!role) return { says: `${tok.slice(eq + 1)} isn't a role` };
        const bad = roleMisfit(role, q.form);
        if (bad) {
          // What's meant (18:38: *You may want Return*): the form's role not written yet.
          const toks = t.split(/[\s,]+/).filter(Boolean);
          const taken = new Set(toks.map((x) => roleOfWord(x.slice(x.indexOf("=") + 1))).filter(Boolean));
          // Never *FE* (v0.9 E611): drawn only, it's offered, never what's meant.
          const meant = POINT_ROLES[q.form].map((x) => x.role).find((x) => x !== "fe" && !taken.has(x));
          const io = IO_WORDS[typeOf(p, q)] ?? POINT_FORMS.find((f) => f.value === q.form)?.label.toLowerCase() ?? "";
          return { says: `${ROLE_WORDS[role]} doesn't suit ${aOrAn(io)}`, ...(meant ? { meant: toks.map((x) => (x === tok ? `${tok.slice(0, eq)}=${ROLE_WORDS[meant]}` : x)).join(" ") } : {}) };
        }
      }
      return undefined;
    }
    case "channel": {
      if (!q) return { says: "a channel needs a point" };
      const got = channelFor(project, t, pointType(q.form), { tag: p.tag, point: q.name });
      return got.why ? { says: got.why.replace(/, taken with no channel$/, "") } : undefined;
    }
    default:
      return undefined;
  }
}

/** A wrong value's meant word, for its flag's *You may want …*: the role word alone where it's a terminal's. */
export function meantWord(typed: string, meant: string): string {
  const a = typed.split(/\s+/);
  const b = meant.split(/\s+/);
  const i = b.findIndex((x, k) => x !== a[k]);
  return i >= 0 ? (b[i]!.split("=")[1] ?? b[i]!) : meant;
}

/** Keep a value as typed, flagged (18:38), on the point or the plant. */
function keep(p: PlantItem, q: IoPoint | undefined, c: PCol, typed: string): void {
  if (q && isPointCol(c)) q.typed = { ...(q.typed ?? {}), [c]: typed };
  else p.typed = { ...(p.typed ?? {}), [c]: typed };
}
/** A cell put right: what was kept as typed goes. */
function clear(p: PlantItem, q: IoPoint | undefined, c: PCol): void {
  const from = q && isPointCol(c) ? q : p;
  if (!from.typed) return;
  delete from.typed[c];
  if (!Object.keys(from.typed).length) delete from.typed;
}

/**
 * A cell set (18:38): the tag renames the plant, the description and system its own, the point its name; the IO type,
 * kind and signal its form and signal; the terminals as the one line writes them; the channel, device and network
 * theirs. **A value that isn't right is kept as typed and flagged,** never refused, until it's put right (Check counts
 * it). One undo (the caller's).
 */
export function setCell(project: Project, r: PRow, c: PCol, value: string): void {
  const p = plantOf(project, r);
  if (!p) throw new OpError("That row's plant is gone");
  const q = pointOf(p, r);
  const v = value.trim();
  const bad = why(project, p, q, c, v);
  if (bad) {
    // The meant word itself typed is taken as it (a case or a dash apart).
    if (bad.meant && c !== "terminals" && bad.meant.toLowerCase().replace(/[\s\-–]/g, "") === v.toLowerCase().replace(/[\s\-–]/g, "")) return setCell(project, r, c, bad.meant);
    keep(p, q, c, v);
    return;
  }
  clear(p, q, c);
  switch (c) {
    case "system":
      if (v === "Panel") return;
      if (v && !(project.systems ?? []).includes(v)) addSystem(project, v);
      setPlantDesign(project, p.id, { system: v });
      return;
    case "tag":
      updatePlant(project, p.id, { tag: tagForm(v) });
      return;
    case "description":
      updatePlant(project, p.id, { description: v });
      return;
    case "point":
      if (!v) return;
      if (q) updateDesignPoint(project, p.id, q.name, { name: v });
      else addDesignPoint(project, p.id, { name: v });
      return;
    case "type": {
      if (!q) return;
      const kinds = KINDS[v] ?? [];
      if (kinds.some((k) => k.form === q.form)) return;
      if (kinds[0]) updateDesignPoint(project, p.id, q.name, { form: kinds[0].form });
      return;
    }
    case "kind": {
      if (!q) return;
      const k = (KINDS[typeOf(p, q)] ?? []).find((x) => x.kind === v);
      if (!k) return;
      if (q.form !== k.form) updateDesignPoint(project, p.id, q.name, { form: k.form });
      const now = pointOf(p, r)!;
      if (k.family && !k.family.includes(now.signal ?? "")) {
        const first = signalsFor(p, now).find((s) => k.family!.includes(s));
        if (first) updateDesignPoint(project, p.id, now.name, { signal: first });
      }
      return;
    }
    case "signal":
      if (q) updateDesignPoint(project, p.id, q.name, { signal: v });
      return;
    case "terminals":
      if (!q) return;
      setPointTerms(
        project,
        p.id,
        q.name,
        v.split(/[\s,]+/).filter(Boolean).map((tok) => {
          const eq = tok.indexOf("=");
          const role = eq < 0 ? undefined : roleOfWord(tok.slice(eq + 1));
          return { id: eq < 0 ? tok : tok.slice(0, eq), ...(role ? { role } : {}) };
        }),
      );
      return;
    case "channel": {
      if (!q) return;
      if (!v) return allocate(project, p.id, q.name, null);
      const got = channelFor(project, v, pointType(q.form), { tag: p.tag, point: q.name });
      if (got.ref) allocate(project, p.id, q.name, got.ref);
      return;
    }
    case "device": {
      const d = project.devices?.find((x) => x.name === v);
      setDevices(project, [`plant:${p.id}`], d?.id ?? null);
      return;
    }
    case "network": {
      const n = project.networks?.find((x) => x.name === v);
      setPlantDesign(project, p.id, { network: n?.id ?? "" });
      return;
    }
  }
}

/**
 * The empty row at a system's foot (18:38): a point typed in *Point* goes on the plant above; a tag typed in *Tag* is a
 * new plant in that system. Returns the new row's id.
 */
export function addFromEmpty(project: Project, g: Pick<PGroup, "system" | "rows">, c: PCol, value: string): string | undefined {
  const v = value.trim();
  if (!v) return undefined;
  if (c === "point") {
    const above = g.rows[g.rows.length - 1];
    if (!above) throw new OpError("No plant above: type a new plant's tag first");
    const q = addDesignPoint(project, above.plant, { name: v });
    return `${above.plant}:${q.name}`;
  }
  if (c === "tag") {
    const system = g.system === PANEL_GROUP ? "" : g.system;
    const it = addDesignPlant(project, system, g.rows[g.rows.length - 1]?.plant);
    updatePlant(project, it.id, { tag: tagForm(v) });
    if (g.system === PANEL_GROUP) setPlantDesign(project, it.id, { inPanel: true });
    return `${it.id}:`;
  }
  return undefined;
}

/** A row's cells as a spreadsheet's line, tab-separated, in the columns given. */
export function copyRows(project: Project, rows: PRow[], cols: PCol[]): string {
  return rows.map((r) => cols.map((c) => cellOf(project, r, c).text.replace(/[\t\n]/g, " ")).join("\t")).join("\n");
}

/** A spreadsheet's lines, tab-separated (a quoted cell as a spreadsheet writes one). */
export function parseTsv(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && !cell) quoted = true;
    else if (ch === "\t") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      out.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    out.push(row);
  }
  return out.filter((r) => r.some((x) => x.trim()));
}

/** A kind and its IO type in the import's words: the form's label (*volt-free contact*). */
function formWordOf(kind: string, type: string): string {
  const k = (KINDS[type.toUpperCase()] ?? []).find((x) => x.kind.toLowerCase() === kind.trim().toLowerCase());
  return k ? (POINT_FORMS.find((f) => f.value === k.form)?.label.toLowerCase() ?? "") : kind;
}

/**
 * A paste read as the import's rows (18:38): its lines from the row and column it's pasted at, across the columns shown
 * from there; a line over a row keeps that row's other cells (its tag and point), one past the last a new row of its own,
 * in the group pasted into (`groupSystem`). A copy across groups carries its rows' systems first (`copyRows` with
 * *System*): pasted at the first column shown, grouped, a line one cell longer than the columns is read so. What's read
 * goes to the review first (E422), nothing in till it's taken.
 */
export function pasteRows(project: Project, text: string, at: { row: number; col: PCol }, rows: PRow[], cols: PCol[], groupSystem = ""): RawRow[] {
  const lines = parseTsv(text);
  const from = Math.max(0, cols.indexOf(at.col));
  const systemFirst = from === 0 && !cols.includes("system") && lines.length > 0 && lines.every((l) => l.length === cols.length + 1);
  const out: RawRow[] = [];
  lines.forEach((all, i) => {
    const cells = systemFirst ? all.slice(1) : all;
    const under = rows[at.row + i];
    const now: Record<PCol, string> = Object.fromEntries(PLANT_COLS.map((c) => [c.key, under ? actualOf(project, under, c.key) : ""])) as Record<PCol, string>;
    if (!under) now.system = groupSystem;
    cells.forEach((v, k) => {
      const c = cols[from + k];
      if (c) now[c] = v.trim();
    });
    if (systemFirst) now.system = all[0]!.trim();
    // The panel's rows aren't a system.
    if (now.system === "Panel" || now.system === PANEL_GROUP) now.system = "";
    // A kind left blank over a row keeps its point's form (an analogue point with no signal yet has no kind to show).
    const was = under ? pointOf(plantOf(project, under), under) : undefined;
    const form = now.type === "COMMS" ? "comms" : now.kind ? formWordOf(now.kind, now.type) : was ? (POINT_FORMS.find((f) => f.value === was.form)?.label.toLowerCase() ?? "") : "";
    out.push({ line: i + 1, cells: { system: now.system, tag: now.tag, description: now.description, point: now.point, type: now.type === "PWR" || now.type === "COMMS" ? "" : now.type, form, signal: now.signal, terminals: now.terminals, channel: now.channel } });
  });
  return out;
}

/** How many cells are kept as typed, wrong (Check counts them, 18:38). */
export function keptCount(project: Project): number {
  return gridPlant(project).reduce((a, p) => a + Object.keys(p.typed ?? {}).length + (p.points ?? []).reduce((b, q) => b + Object.keys(q.typed ?? {}).length, 0), 0);
}

/** Each value kept as typed, for Check (v0.9 E419): its plant, point, column, what's typed and what's wrong. */
export function keptValues(project: Project): { plant: PlantItem; point?: IoPoint; col: PCol; typed: string; says: string; meant?: string }[] {
  const out: { plant: PlantItem; point?: IoPoint; col: PCol; typed: string; says: string; meant?: string }[] = [];
  for (const p of gridPlant(project)) {
    for (const [c, t] of Object.entries(p.typed ?? {})) out.push({ plant: p, col: c as PCol, typed: t, ...(why(project, p, undefined, c as PCol, t) ?? { says: "kept as typed" }) });
    for (const q of p.points ?? []) for (const [c, t] of Object.entries(q.typed ?? {})) out.push({ plant: p, point: q, col: c as PCol, typed: t, ...(why(project, p, q, c as PCol, t) ?? { says: "kept as typed" }) });
  }
  return out;
}

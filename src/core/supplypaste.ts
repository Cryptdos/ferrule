/**
 * Rows of Supplies that come in, a spreadsheet's or another project's (E812, ruled 30 Dec 2026, 21:18; E853, ruled 31 Dec
 * 2026, 15:08: "follow import rules?"): each its cells by column. A supply's known by its name, a conductor by its *Role*, a
 * switched line by its name under the one it's *from*; a line with no supply's name is the one above's; the Earth's is built
 * in, and passed over; *Signals*', *External ELV*'s and *External LV*'s (v0.9 E921, E952) set the colour and size of those rows. One that isn't here is added. One that is follows *Import*'s rules: a cell that differs is changed, an
 * empty one leaves what's there, and nothing's removed. As there, what a paste would do is worked out by doing it on a copy.
 */
import { nextName } from "./devices";
import { ROLE_NAMES, WIRE_ROWS, clone, roleLetter, systemOf, type Distribution, type Project, type Supply, type WireRow } from "./model";
import { OpError, addSupply, addSwitchedLine, conductorsOf, switchableFrom, updateSupply } from "./ops";
import type { RowKind } from "./review";
import { BUILT_ROWS, SUPPLY_COLS, builtText, readSystem, readVolts, setSupplyCell, supplyRows, supplyText, type SCol } from "./supplygrid";

type Cells = Partial<Record<SCol, string>>;
/** The columns a sheet says: not what's read from the drawing. */
export const SUPPLY_SHEET = SUPPLY_COLS.filter((c) => c.key !== "fed" && c.key !== "sheets");
type Said = Exclude<SCol, "fed" | "sheets">;
/** A line, by where it was pasted. */
interface Line { i: number; cells: Cells }
type Say = (i: number, col: Said, why: string) => void;

const said = (c: Cells) => c.role?.trim().toLowerCase() ?? "";
/** The conductor a switched line's *from*. */
const from = (c: Cells) => /^(?:switched\s+)?from\s+(.+)$/i.exec(c.role?.trim() ?? "")?.[1]?.trim();

/** One of the two built-in rows that are wires and no supply (v0.9 E921), by its name: a supply that's called that has a voltage, a role or a system. */
const builtOf = (l: Cells): WireRow | undefined => (l.voltage?.trim() || l.role?.trim() || !/^(built in)?$/i.test(l.system?.trim() ?? "") ? undefined : BUILT_ROWS.find((r) => r.name.toLowerCase() === l.supply?.trim().toLowerCase())?.row);
const OWN_ROW = ["colour", "size"] as const;
/** Their lines, the last of each. */
const builtLines = (lines: readonly Cells[]): { i: number; row: WireRow; cells: Cells }[] => [...new Map(lines.flatMap((cells, i) => { const row = builtOf(cells); return row ? [[row, { i, row, cells }] as const] : []; })).values()];

/** The lines, a supply's together, each with its supply's name. */
function bySupply(lines: readonly Cells[]): Map<string, Line[]> {
  const by = new Map<string, Line[]>();
  let above = "";
  lines.forEach((l, i) => {
    if (!Object.values(l).some((v) => v?.trim()) || builtOf(l)) return;
    const name = l.supply?.trim() || above;
    above = name;
    if (name && !(name.toLowerCase() === "earth" && (said(l) === "earth" || !l.voltage))) by.set(name, [...(by.get(name) ?? []), { i, cells: { ...l, supply: name } }]);
  });
  return by;
}
/** Whether any of them is a supply that's here already, or a built-in row that's filled: they're reviewed before they go in (E853). */
export const anyHere = (project: Project, lines: readonly Cells[]): boolean => [...bySupply(lines).keys()].some((n) => project.supplies.some((s) => s.name === n)) || builtLines(lines).some((l) => OWN_ROW.some((c) => l.cells[c]?.trim() && builtText(project, l.row, c)));

/** Its own cells set, those a line says; one that can't be is said, and left. */
function put(project: Project, d: Distribution, l: Line, cols: readonly Said[], say: Say): void {
  for (const c of cols) {
    if (!l.cells[c]?.trim()) continue;
    try {
      setSupplyCell(project, d.id, c, l.cells[c]!);
    } catch (e) {
      if (!(e instanceof OpError)) throw e;
      say(l.i, c, e.message);
    }
  }
}
/** A built-in row's line put in: its colour and its size, those it says. */
function putBuilt(project: Project, l: { i: number; row: WireRow; cells: Cells }, say: Say): void {
  for (const c of OWN_ROW) {
    if (!l.cells[c]?.trim()) continue;
    try {
      setSupplyCell(project, `row:${l.row}`, c, l.cells[c]!);
    } catch (e) {
      if (!(e instanceof OpError)) throw e;
      say(l.i, c, e.message);
    }
  }
}
const OWN: readonly Said[] = ["tag", "byName", "byTerminal", "colour", "size"];
/** What's its supply's own, whichever of its lines it's on. */
const SUPPLYS: readonly Said[] = ["system", "voltage"];

/** Lines put on one supply, new or here already: its conductors by their roles, then its switched lines under theirs. `cols`, those of its own it takes. */
function onSupply(project: Project, s: Supply, ls: readonly Line[], fresh: boolean, cols: readonly Said[], say: Say, at: Map<number, string>): void {
  const its = conductorsOf(project, s.id);
  const took = new Map<Distribution, Line>();
  const roleOf = (d: Distribution) => [ROLE_NAMES[d.role].toLowerCase(), roleLetter(d.role).toLowerCase()];
  const free = (d: Distribution) => !took.has(d);
  for (const l of ls) {
    if (from(l.cells)) continue;
    const role = said(l.cells);
    // By its role; with none said, one here already by its name, else the next in their order.
    const d = role ? its.find((x) => free(x) && roleOf(x).includes(role)) : ((fresh ? undefined : its.find((x) => free(x) && x.name === l.cells.name?.trim())) ?? its.find(free));
    if (d) (took.set(d, l), at.set(l.i, d.id));
    else say(l.i, "role", !role ? "it has no more conductors" : its.some((x) => roleOf(x).includes(role)) ? `${l.cells.role!.trim()} is in it twice` : `${l.cells.role!.trim()} isn't one of a ${systemOf(s.system).label} supply's`);
  }
  // Every one its name at once, so two can change places; one that's taken leaves it as it was.
  const names = its.map((d) => took.get(d)?.cells.name?.trim() || d.name);
  const others = project.distributions.filter((x) => x.supply === s.id && !its.includes(x)).map((x) => x.name);
  const clash = its.map((d, i) => names[i] !== d.name && (others.includes(names[i]!) || names.some((n, k) => k !== i && n === names[i])));
  its.forEach((d, i) => {
    if (fresh) return void (d.name = names.indexOf(names[i]!) === i ? names[i]! : roleLetter(d.role));
    if (clash[i]) return say(took.get(d)!.i, "name", `This supply already has a conductor called ${names[i]}`);
    d.name = names[i]!;
  });
  for (const [d, l] of took) put(project, d, l, cols, say);
  // A switched line under its own, whichever order they come in.
  let waits = ls.filter((l) => from(l.cells));
  for (let n = -1; waits.length && waits.length !== n; ) {
    n = waits.length;
    waits = waits.filter((l) => {
      const here = project.distributions.find((x) => x.supply === s.id && !!x.from && x.name === l.cells.name?.trim() && ![...at.values()].includes(x.id));
      const line = switchableFrom(project, s.id, here?.id).find((x) => x.name.toLowerCase() === from(l.cells)!.toLowerCase());
      if (!line) return true;
      const d = here ?? addSwitchedLine(project, line.id);
      at.set(l.i, d.id);
      put(project, d, l, here ? ["role", ...cols] : ["name", ...cols], say);
      return false;
    });
  }
  for (const l of waits) say(l.i, "role", `there's no ${from(l.cells)} for it to be switched from`);
}
/** Its supply's system and voltage, from the first line that says each. */
function itsOwn(project: Project, ls: readonly Line[], say: Say): { system?: NonNullable<ReturnType<typeof readSystem>>; volts?: number } {
  const [sys, v] = (["system", "voltage"] as const).map((c) => ls.find((l) => l.cells[c]?.trim()));
  const system = sys && readSystem(sys.cells.system!);
  if (sys && !system) say(sys.i, "system", `${sys.cells.system!.trim()} isn't a system`);
  const volts = v && readVolts(v.cells.voltage!);
  if (v && volts === undefined) say(v.i, "voltage", `${v.cells.voltage!.trim()} isn't a voltage`);
  return { ...(system ? { system } : {}), ...(volts !== undefined ? { volts } : {}) };
}
function addOne(project: Project, name: string, ls: readonly Line[], cols: readonly Said[], say: Say, at: Map<number, string>): Supply {
  const its = itsOwn(project, ls, say);
  const s = addSupply(project, { name, voltage: its.volts ?? 0, system: its.system ?? "1ph" });
  onSupply(project, s, ls, true, cols, say, at);
  return s;
}

/** What a paste did: the first conductor of each supply it made, what's here already and left as it is, and what couldn't go in. */
export interface SuppliesPasted {
  made: string[];
  here: string[];
  left: string[];
  /** The built-in rows it filled (v0.9 E921). */
  rows?: WireRow[];
}
/**
 * Lines that are more rows, put straight in: a new supply for each name that isn't here, with its numbers, so they match from
 * panel to panel. `copies`, whole supplies of this project's own pasted again: each a copy under the next name free, on the
 * next free wire numbers (E857). One here already is left as it is: `reviewSupplies` is where it's changed.
 */
export function pasteSupplies(project: Project, lines: readonly Cells[], copies = false): SuppliesPasted {
  const out: SuppliesPasted = { made: [], here: [], left: [] };
  for (const [name, ls] of bySupply(lines)) {
    const there = project.supplies.find((s) => s.name === name);
    if (there && !(copies && ls.filter((l) => !from(l.cells)).length >= conductorsOf(project, there.id).length)) {
      out.here.push(name);
      continue;
    }
    const say: Say = (i, _c, why) => void out.left.push(`${ls.find((l) => l.i === i)?.cells.name?.trim() || name}: ${why}`);
    const s = addOne(project, there ? nextName(name, project.supplies.map((x) => x.name)) : name, ls, there ? OWN.filter((c) => c !== "tag") : OWN, say, new Map());
    out.made.push(conductorsOf(project, s.id)[0]!.id);
  }
  // Theirs fill what's empty: a row that says something else already is the review's.
  if (!copies)
    for (const l of builtLines(lines)) {
      const empty = Object.fromEntries(OWN_ROW.filter((c) => !builtText(project, l.row, c)).map((c) => [c, l.cells[c]]));
      const had = JSON.stringify(project.wireRows?.[l.row] ?? {});
      putBuilt(project, { ...l, cells: empty }, (_i, _c, why) => void out.left.push(`${WIRE_ROWS[l.row]}: ${why}`));
      if (JSON.stringify(project.wireRows?.[l.row] ?? {}) !== had) out.rows = [...(out.rows ?? []), l.row];
    }
  return out;
}
/** What it did, said: how many came in, what's here already, and the first of what couldn't go in. */
export function suppliesPastedSaid(project: Project, r: SuppliesPasted): string {
  const and = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}` : (l[0] ?? ""));
  const names = r.made.map((id) => project.supplies.find((s) => s.id === project.distributions.find((d) => d.id === id)?.supply)?.name ?? "");
  return [
    r.made.length ? `${and(names)} added` : "",
    r.rows ? `${and(r.rows.map((x) => WIRE_ROWS[x]))} set` : "",
    r.here.length ? `${and(r.here)} ${r.here.length === 1 ? "is" : "are"} here already, left as ${r.here.length === 1 ? "it is" : "they are"}` : "",
    r.left.length ? `${r.left[0]}${r.left.length > 1 ? `, and ${r.left.length - 1} more left out` : ""}` : "",
  ].filter(Boolean).join(". ");
}

/** A line reviewed against the project: what it does, each cell it changes with what it was, and what's wrong with one. */
export interface SupplyReviewRow {
  id: string;
  line: number;
  kind: RowKind;
  what: string;
  cells: Record<Said, string>;
  was?: Partial<Record<Said, string>>;
  bad?: Partial<Record<Said, { says: string }>>;
}
/** Lines put in, those of a supply that's here on it. Which conductor each came to. */
function putLines(project: Project, lines: readonly Cells[], say: Say): Map<number, string> {
  const at = new Map<number, string>();
  for (const [name, ls] of bySupply(lines)) {
    const s = project.supplies.find((x) => x.name === name);
    if (!s) {
      addOne(project, name, ls, OWN, say, at);
      continue;
    }
    const its = itsOwn(project, ls, say);
    const first = conductorsOf(project, s.id)[0]!.id;
    if (its.system && its.system !== s.system) setSupplyCell(project, first, "system", its.system);
    if (its.volts !== undefined && its.volts !== s.voltage) updateSupply(project, s.id, { voltage: its.volts });
    onSupply(project, s, ls, false, OWN, say, at);
  }
  return at;
}
/** The lines pasted against the project (E853), `edits` what's been put right in them in the review. */
export function reviewSupplies(project: Project, raw: readonly Cells[], edits: Record<string, Cells> = {}): SupplyReviewRow[] {
  const lines = raw.map((l, i) => ({ ...l, ...(edits[`line:${i + 1}`] ?? {}) }));
  const wrong = new Map<number, Partial<Record<Said, { says: string }>>>();
  const after = clone(project);
  const at = putLines(after, lines, (i, c, says) => wrong.set(i, { ...(wrong.get(i) ?? {}), [c]: { says } }));
  for (const l of builtLines(lines)) putBuilt(after, l, (i, c, says) => wrong.set(i, { ...(wrong.get(i) ?? {}), [c]: { says } }));
  const [now, before] = [after, project].map((p) => new Map(supplyRows(p).map((r) => [r.id, r])));
  const told = new Set<string>();
  const out: SupplyReviewRow[] = [];
  for (const [, ls] of bySupply(lines))
    for (const l of ls) {
      const row = { id: `line:${l.i + 1}`, line: l.i + 1 };
      const bad = wrong.get(l.i);
      const r = now!.get(at.get(l.i) ?? "");
      const typed = Object.fromEntries(SUPPLY_SHEET.map((c) => [c.key, l.cells[c.key]?.trim() ?? ""])) as Record<Said, string>;
      if (!r) {
        out.push({ ...row, kind: "problem", cells: typed, what: Object.values(bad ?? {})[0]?.says ?? "It can't be taken", ...(bad ? { bad } : {}) });
        continue;
      }
      const cells = Object.fromEntries(SUPPLY_SHEET.map((c) => [c.key, bad?.[c.key as Said] ? typed[c.key as Said] : supplyText(after, r, c.key as Said)])) as Record<Said, string>;
      const flags = bad ? { bad } : {};
      const b = before!.get(r.id);
      // What it's set against: its own row, or, a new conductor, another of its supply's for what's the supply's own.
      const b0 = b ?? [...before!.values()].find((x) => x.supply.id === r.supply.id);
      if (!b0) {
        out.push({ ...row, kind: "add", cells, what: told.has(r.supply.id) ? "Another conductor on it" : "New supply", ...flags });
        told.add(r.supply.id);
        continue;
      }
      const was: Partial<Record<Said, string>> = {};
      for (const { key } of SUPPLY_SHEET as readonly { key: Said }[]) {
        const v = supplyText(project, b0, key);
        if (v === cells[key] || bad?.[key] || (!b && !SUPPLYS.includes(key))) continue;
        // Its supply's own, once, on the row that says it.
        if (SUPPLYS.includes(key)) {
          if (told.has(`${r.supply.id}:${key}`)) continue;
          told.add(`${r.supply.id}:${key}`);
        }
        was[key] = v;
      }
      const words = (Object.entries(was) as [Said, string][]).map(([k, v]) => `${SUPPLY_COLS.find((c) => c.key === k)!.label} ${v || "none"} → ${cells[k] || "none"}`);
      // A system with fewer conductors takes the others with it, which is said on the row that does it.
      const gone = was.system === undefined ? [] : [...before!.values()].filter((x) => x.supply.id === r.supply.id && !now!.has(x.id)).map((x) => x.d.name);
      if (gone.length) words.push(`${gone.join(", ")} go${gone.length === 1 ? "es" : ""}, and what's on ${gone.length === 1 ? "it" : "them"} is local`);
      if (!b) out.push({ ...row, kind: "add", cells, what: ["A new conductor on it", ...words].join(" · "), ...(words.length ? { was } : {}), ...flags });
      else out.push({ ...row, kind: words.length ? "change" : bad ? "problem" : "same", cells, what: words.join(" · ") || Object.values(bad ?? {})[0]?.says || "The same", ...(words.length ? { was } : {}), ...flags });
    }
  for (const l of builtLines(lines)) {
    const bad = wrong.get(l.i);
    const cells = Object.fromEntries(SUPPLY_SHEET.map((c) => [c.key, bad?.[c.key as Said] ? (l.cells[c.key] ?? "").trim() : builtText(after, l.row, c.key)])) as Record<Said, string>;
    const was = Object.fromEntries(OWN_ROW.filter((c) => !bad?.[c] && builtText(project, l.row, c) !== cells[c]).map((c) => [c, builtText(project, l.row, c)]));
    const words = OWN_ROW.filter((c) => c in was).map((c) => `${SUPPLY_COLS.find((x) => x.key === c)!.label} ${was[c] || "none"} → ${cells[c] || "none"}`);
    out.push({ id: `line:${l.i + 1}`, line: l.i + 1, kind: words.length ? "change" : bad ? "problem" : "same", cells, what: words.join(" · ") || Object.values(bad ?? {})[0]?.says || "The same", ...(words.length ? { was } : {}), ...(bad ? { bad } : {}) });
  }
  return out.sort((a, b) => a.line - b.line);
}
/**
 * Those ticked, put in: a new one whole, of one here the cells that change alone. The caller makes it one undo. What's its
 * supply's own is said once, on one of its rows: left there, a new conductor's doesn't bring it in (E899).
 */
export function takeSupplies(project: Project, rows: readonly SupplyReviewRow[], taken: (r: SupplyReviewRow) => boolean): void {
  const here = new Set(project.supplies.map((s) => s.name));
  const lines = rows.filter((r) => taken(r) && (r.kind === "add" || r.kind === "change")).map((r): Cells => {
    const ok = Object.fromEntries((Object.entries(r.cells) as [Said, string][]).filter(([k]) => !r.bad?.[k] && (!SUPPLYS.includes(k) || !here.has(r.cells.supply) || r.was?.[k] !== undefined)));
    if (r.kind === "add") return ok;
    return Object.fromEntries((Object.entries(ok) as [Said, string][]).filter(([k]) => k === "supply" || k === "role" || k === "name" || r.was?.[k] !== undefined));
  });
  putLines(project, lines, () => undefined);
  for (const l of builtLines(lines)) putBuilt(project, l, () => undefined);
}

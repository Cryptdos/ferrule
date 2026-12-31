/**
 * Network out to a spreadsheet and back (E792, ruled 30 Dec 2026, 18:32: "the goal being for import/export and data
 * driving, like equipment and plant"): one sheet, the table's own columns under its own headings, a row a thing. What's
 * exported, what the template asks for, what's pasted and what's imported are the same thing.
 *
 * What a sheet would do is worked out by doing it on a copy, through the table's own cells, so the review and what's taken
 * never disagree. **An empty cell leaves what's there.** Rows can come in any order: the networks are put in first, then
 * what's on them, then what's plugged into what. A network that's only named on another row is made.
 */
import type { DeviceEntry } from "./devices";
import { withElementIndex } from "./elementindex";
import { EQUIPMENT_KINDS } from "./equipment";
import { clone, type EquipmentKind, type PlantItem, type Project } from "./model";
import { controllerHost } from "./nettopo";
import { NET_COLS, atOnce, dropNetRows, isDevice, netCell, netOptions, netRows, networkNamed, newDevice, newEquipment, newSet, rowById, rowOfNet, rowOfPlant, rowOfSet, setNetCell, PLAIN_ETHERNET, type NCol, type NRow } from "./nettable";
import { updateNetwork } from "./network";
import { OpError } from "./ops";
import type { RowKind } from "./review";
import { tagsSaid, setTags } from "./runs";
import { tagForm } from "./tagform";
import type { WordSheet, XSheet } from "./xlsx";

type Cells = Partial<Record<NCol, string>>;
export interface NetLine {
  line: number;
  cells: Cells;
}
/** What a sheet's read for: the table's columns but those Ferrule works out. */
export const NET_TAKEN = NET_COLS.filter((c) => !c.read);

/** What each column takes, for the template's second sheet. */
const SAYS: Record<NCol, [says: string, eg: string]> = {
  network: ["The network: its own row names it, a row for what's on it says which it's on. One that isn't there yet is made", "Bus 1"],
  type: ["Site LAN, LAN or Bus for a network. On one: Switch, Converter, Patch point, Device or Set. Controller is the panel's own", "Bus"],
  name: ["What it is. A network's name is under Network", "Zone dampers, north"],
  tag: ["Its tag. A set's: its first, or all of them as 001 to 015", "VAV-N-001 to 015"],
  count: ["How many. More than one is a set: many of one kind, drawn as one block", "15"],
  device: ["The device's name, where Ferrule has it", "VAV controller"],
  plug: ["On a LAN, the box it's plugged into, by its name; the LAN's own name where it's straight in. For a network, what it leaves from; for the site's, where it comes from, in words: by others", "Switch 1"],
  wired: ["How a set is plugged in: Each plugged in, Daisy chain or Ring. For a device that starts a chain, Daisy chain or Ring", "Daisy chain"],
  protocol: ["A network's. Plain Ethernet, BACnet/IP, BACnet MS/TP, Modbus RTU, M-Bus…", "BACnet MS/TP"],
  ul: ["What each puts on an RS-485 or M-Bus bus, in unit loads, where its device doesn't say. On an RS-485 bus's own row, its master's", "0.125"],
  up: ["A converter with two ports it could link up by: which, by its name", "ETH1"],
  uplinks: ["How many links the site gives the panel", "2"],
  ret: ["Yes where a bus's return leg ends in the panel", "Yes"],
  ifs: ["A box's ports, as many of each kind, where its device doesn't say them: Ethernet, Fibre, RS-485, RS-232, M-Bus, Pulse / digital input, DALI, KNX TP", "8 × Ethernet, 2 × Fibre"],
  used: ["What's used of a box's ports, or of a bus. Ferrule's to say: never read back", "3 of 5 Ethernet"],
  drawn: ["Where it's drawn, by sheet and column. Ferrule's to say: never read back", "3-24"],
};
const LISTS: Partial<Record<NCol, string[]>> = { type: ["Site LAN", "LAN", "Bus", "Controller", ...EQUIPMENT_KINDS.map((k) => k.label), "Device", "Set"], ret: ["Yes", "No"], wired: ["Each plugged in", "Daisy chain", "Ring"] };
const colsOf = (keys: readonly { key: NCol; w: number }[]): XSheet["cols"] => keys.map((c) => ({ w: Math.max(9, Math.round(c.w / 7)), ...(LISTS[c.key] ? { list: LISTS[c.key] } : {}) }));

/** Every row, in the table's order, under its headings. */
export function networkSheetRows(project: Project): string[][] {
  return withElementIndex(project, () => [NET_COLS.map((c) => c.label), ...netRows(project).map((r) => NET_COLS.map((c) => netCell(project, r, c.key).text))]);
}
export const networkSheet = (project: Project): XSheet => ({ name: "Network", rows: networkSheetRows(project), cols: colsOf(NET_COLS) });
/** *The template*: the table's columns with rows to follow, their names starting # so they're never taken, and what each column takes. */
export function networkTemplate(): WordSheet[] {
  const eg = (cells: Cells) => NET_TAKEN.map((c) => cells[c.key] ?? "");
  return [
    {
      name: "Network",
      rows: [
        NET_TAKEN.map((c) => c.label),
        eg({ network: "#Site LAN", type: "Site LAN", uplinks: "1" }),
        eg({ network: "#Site LAN", type: "Patch point", name: "Patch point 1", count: "1", plug: "Site LAN" }),
        eg({ network: "#Site LAN", type: "Controller", name: "Panel controller", plug: "Patch point 1" }),
        eg({ network: "#Site LAN", type: "Switch", name: "Switch 1", count: "1", plug: "Panel controller", ifs: "8 × Ethernet" }),
        eg({ network: "#Bus 1", type: "Bus", protocol: "BACnet MS/TP", plug: "Panel controller" }),
        eg({ network: "#Bus 1", type: "Set", name: "Zone dampers", tag: "VAV-N-001 to 015", count: "15", device: "VAV controller", ul: "0.125" }),
      ],
      cols: colsOf(NET_TAKEN),
    },
    { name: "What each column takes", rows: [["Column", "What it takes", "For example"], ...NET_TAKEN.map((c) => [c.label, ...SAYS[c.key]]), ["", "A row whose network starts # is an example: it's never taken", ""]], cols: [{ w: 18 }, { w: 90 }, { w: 24 }] },
  ];
}

/** Other words a list has for the table's headings. */
const ALIASES: Record<string, NCol> = { kind: "type", quantity: "count", qty: "count", "no. off": "count", count: "count", parent: "plug", "leaves from": "plug", "connects to": "plug", "connected to": "plug", tags: "tag", model: "device", ul: "ul", ports: "ifs" };
const headOf = (h: string): NCol | undefined => {
  const w = h.trim().toLowerCase();
  return NET_COLS.find((c) => c.label.toLowerCase() === w)?.key ?? NET_COLS.find((c) => c.also?.some((x) => x.toLowerCase() === w))?.key ?? ALIASES[w];
};
/** Headings that are plant's and its points': such a sheet is Equipment's, whatever else it has. */
const POINTS = ["system", "point", "io type", "what kind", "signal", "terminals", "channel", "mark", "power"];
/** Those only the network's table has: one of them, or *Network* with nothing else to go by, says what a sheet is. *Description* is Equipment's too, so it says nothing; *Name*, as it was called, does. */
const OWN: NCol[] = ["type", "name", "count", "plug", "wired", "protocol", "ul", "up", "ifs", "uplinks", "ret"];
/** A file's rows as the network's: its headings found in the first few, *Network* among them and nothing of a point's. */
export function networkLayout(rows: readonly string[][]): { lines: NetLine[]; examples: number; not: string[] } | undefined {
  for (let i = 0; i < Math.min(10, rows.length); i++) {
    const heads = rows[i]!.map((h) => h.trim());
    const low = heads.map((h) => h.toLowerCase());
    const keys = heads.map(headOf);
    if (!keys.includes("network") || low.some((h) => POINTS.includes(h)) || !keys.some((k, j) => k && OWN.includes(k) && low[j] !== "description")) continue;
    const lines: NetLine[] = [];
    let examples = 0;
    rows.slice(i + 1).forEach((r, n) => {
      const cells = Object.fromEntries(keys.flatMap((k, j) => (k && NET_TAKEN.some((c) => c.key === k) ? [[k, (r[j] ?? "").trim()]] : []))) as Cells;
      if (!Object.values(cells).some(Boolean)) return;
      if (cells.network?.startsWith("#") || cells.tag?.startsWith("#")) return void examples++;
      lines.push({ line: i + n + 2, cells });
    });
    return { lines, examples, not: heads.filter((h, j) => h && !keys[j]) };
  }
  return undefined;
}

type Is = { kind: "net" | "ctrl" | "dev" | "set" } | { kind: "equip"; is: EquipmentKind };
/** What a row is, by its *Type*, else by what it says. */
function isWhat(c: Cells): Is | string {
  const t = (c.type ?? "").trim().toLowerCase();
  if (/^(site lan|lan|bus|network)$/.test(t)) return { kind: "net" };
  if (t === "controller") return { kind: "ctrl" };
  if (t === "device") return { kind: "dev" };
  if (t === "set") return { kind: "set" };
  const eq = EQUIPMENT_KINDS.find((k) => k.label.toLowerCase() === t)?.value ?? (/^(network switch)$/.test(t) ? "switch" : /^(gateway|router|media converter)$/.test(t) ? "converter" : /^patch/.test(t) ? "patch" : undefined);
  if (eq) return { kind: "equip", is: eq };
  if (t) return `${c.type} isn't a type: ${LISTS.type!.join(", ")}`;
  if (!c.name && !c.tag && !c.device) return { kind: "net" };
  return { kind: Number(c.count) > 1 || tagsSaid(c.tag ?? "").length > 1 ? "set" : "dev" };
}
const same = (a: string | undefined, b: string | undefined) => (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

/** The row a line is of, where it's there already: a network by its name; a thing by its tag, else its description; a set by its tags, its first, or its description. */
function rowFor(project: Project, c: Cells, w: Is): string | undefined {
  if (w.kind === "net") {
    const n = (project.networks ?? []).find((x) => same(x.name, c.network || c.name));
    return n && rowOfNet(n.id);
  }
  if (w.kind === "ctrl") { const on = (project.networks ?? []).find((n) => n.sitsOn); return on && controllerHost(project) ? `c:${on.id}` : undefined; }
  if (w.kind === "set") {
    const nets = (project.networks ?? []).filter((n) => !c.network || same(n.name, c.network));
    const sets = nets.flatMap((n) => n.sets ?? []);
    const first = tagsSaid(c.tag ?? "")[0];
    const by = c.tag ? sets.find((s) => same(setTags(s), c.tag)) ?? sets.find((s) => first && (s.names?.[0]?.tag ?? s.tagFrom) === first) : undefined;
    const named = c.name ? sets.filter((s) => same(s.description, c.name)) : [];
    const it = by ?? (named.length === 1 && !c.tag ? named[0] : undefined);
    return it && rowOfSet(it.id);
  }
  const mine = (p: PlantItem) => (w.kind === "equip" ? !!p.equipment : isDevice(project, p) || (!!c.tag && !p.module && !p.equipment));
  const it = (c.tag ? project.plant.find((p) => mine(p) && p.tag === tagForm(c.tag!)) : undefined) ?? (c.name ? project.plant.find((p) => mine(p) && same(p.description, c.name) && (!c.tag || !p.tag)) : undefined);
  return it && rowOfPlant(it.id);
}

/** The lines put in, by the table's own cells: which row each came to, and what a cell couldn't take. `before`, the cells as they were. */
function putLines(project: Project, lines: readonly Cells[], said: (i: number, c: NCol, why: string) => void, before: ReadonlyMap<string, { cells: Record<NCol, string> }>, library: readonly DeviceEntry[] = []): (string | undefined)[] {
  const at: (string | undefined)[] = lines.map(() => undefined);
  let known = atOnce(project);
  const what = lines.map(isWhat);
  const attempt = <T>(i: number, c: NCol, f: () => T): T | undefined => {
    try {
      return f();
    } catch (e) {
      if (!(e instanceof OpError)) throw e;
      said(i, c, e.message);
      return undefined;
    }
  };
  // A row by its id, on its network as it is by then.
  const rowAt = (id: string): NRow | undefined => rowById(project, id, known);
  const put = (i: number, cols: readonly NCol[]) => {
    if (!at[i]) return;
    for (const c of cols) {
      const v = lines[i]![c];
      if (!v) continue;
      const r = rowAt(at[i]!);
      if (!r) return;
      if (same(before.get(at[i]!)?.cells[c], v)) continue;
      // A device made many is a set from then on.
      at[i] = attempt(i, c, () => setNetCell(project, r, c, v, known, library))?.row ?? at[i];
    }
  };
  // The networks first.
  what.forEach((w, i) => {
    const c = lines[i]!;
    if (typeof w === "string") return said(i, "type", w);
    if (w.kind !== "net") return;
    const name = c.network || c.name;
    if (!name) return said(i, "network", "A network needs its name, under Network");
    const had = rowFor(project, c, w);
    const n = attempt(i, "network", () => networkNamed(project, name, { type: c.type, protocol: c.protocol }));
    if (!n) return;
    at[i] = rowOfNet(n.id);
    if (!had && same(c.type, "Site LAN")) updateNetwork(project, n.id, { sitsOn: true });
    if (c.protocol && !same(c.protocol, PLAIN_ETHERNET) && !had && !same(n.protocol, c.protocol)) attempt(i, "protocol", () => updateNetwork(project, n.id, { protocol: c.protocol! }));
    put(i, ["type", "protocol", "uplinks", "ret"]);
  });
  // Then what's on them, each found or made.
  what.forEach((w, i) => {
    const c = lines[i]!;
    if (typeof w === "string" || w.kind === "net") return;
    at[i] = rowFor(project, c, w);
    const fresh = !at[i];
    if (w.kind === "ctrl") {
      if (!at[i]) return said(i, "type", project.controllers?.length ? "The controller sits on no LAN yet: a Site LAN's row makes it one" : "There's no controller yet: add it in Controller");
      return put(i, ["network"]);
    }
    if (!at[i] && !c.name && !c.tag && !c.device) return said(i, "name", "Nothing says what it is: give it a description, a tag or a device");
    const net = c.network ? attempt(i, "network", () => networkNamed(project, c.network!, { protocol: c.protocol })) : undefined;
    if (!at[i]) at[i] = attempt(i, "type", () => (w.kind === "equip" ? newEquipment(project, "", w.is) : w.kind === "set" ? newSet(project, net?.id ?? "") : newDevice(project, net?.id ?? "")));
    // Made on its network and of its type, it needs neither put.
    const rest: NCol[] = w.kind === "equip" ? ["type", "device", "ifs", "name", "tag", "network"] : w.kind === "set" ? ["network", "name", "tag", "count", "device"] : ["network", "name", "tag", "device", "count"];
    put(i, fresh ? rest.filter((k) => k !== "type" && (k !== "network" || w.kind === "equip")) : rest);
  });
  // Then what each is plugged into, now that everything's there.
  known = atOnce(project);
  what.forEach((w, i) => typeof w !== "string" && put(i, w.kind === "net" ? ["plug", "ul"] : ["plug", "up", "ul"]));
  // A chain's there once what's plugged into what is.
  known = atOnce(project);
  what.forEach((w, i) => typeof w !== "string" && w.kind !== "net" && put(i, ["wired"]));
  return at;
}

export interface NetReviewRow {
  id: string;
  line?: number;
  kind: RowKind;
  cells: Record<NCol, string>;
  was?: Partial<Record<NCol, string>>;
  bad?: Partial<Record<NCol, { says: string; meant?: string }>>;
  what: string;
  /** Its row in the table, for what isn't in the sheet. */
  row?: NRow;
}
const cellsNow = (project: Project): Map<string, { row: NRow; cells: Record<NCol, string>; wrong: Partial<Record<NCol, { says: string }>> }> =>
  withElementIndex(project, () => new Map(netRows(project).map((r) => {
    const all = NET_COLS.map((c) => [c.key, netCell(project, r, c.key)] as const);
    return [r.id, { row: r, cells: Object.fromEntries(all.map(([k, x]) => [k, x.text])) as Record<NCol, string>, wrong: Object.fromEntries(all.flatMap(([k, x]) => (x.wrong ? [[k, x.wrong]] : []))) as Partial<Record<NCol, { says: string }>> }];
  })));
const blank = (): Record<NCol, string> => Object.fromEntries(NET_COLS.map((c) => [c.key, ""])) as Record<NCol, string>;

/** A sheet reviewed against the project: each row new, a change, the same or with a problem; `whole`, what isn't in it said too. */
export function reviewNetwork(project: Project, raw: readonly NetLine[], opts: { edits?: Record<string, Cells>; whole?: boolean; library?: readonly DeviceEntry[] } = {}): { rows: NetReviewRow[]; after: Project; at: Map<string, NRow> } {
  const lines = raw.map((l) => ({ id: `line:${l.line}`, line: l.line, cells: { ...l.cells, ...(opts.edits?.[`line:${l.line}`] ?? {}) } }));
  const before = cellsNow(project);
  const after = clone(project);
  const wrong = new Map<number, NetReviewRow["bad"]>();
  const at = putLines(after, lines.map((l) => l.cells), (i, c, says) => wrong.set(i, { ...(wrong.get(i) ?? {}), [c]: { says } }), before, opts.library);
  const now = cellsNow(after);
  const seen = new Map<string, number>();
  const rows: NetReviewRow[] = [];
  const places = new Map<string, NRow>();
  lines.forEach((l, i) => {
    const bad = { ...(wrong.get(i) ?? {}) };
    const x = at[i] ? now.get(at[i]!) : undefined;
    if (!x) return void rows.push({ id: l.id, line: l.line, kind: "problem", cells: { ...blank(), ...l.cells }, bad, what: Object.values(bad)[0]?.says ?? "It can't be taken" });
    const twice = seen.get(at[i]!);
    if (twice !== undefined) return void rows.push({ id: l.id, line: l.line, kind: "problem", cells: { ...blank(), ...l.cells }, bad: { [l.cells.tag ? "tag" : "name"]: { says: `It's on row ${twice} already` } }, what: `It's on row ${twice} already` });
    seen.set(at[i]!, l.line);
    places.set(l.id, x.row);
    const cells = { ...x.cells };
    const old = before.get(at[i]!);
    for (const [k, w] of Object.entries(x.wrong) as [NCol, { says: string }][]) if (!bad[k] && !(old?.wrong[k] && old.cells[k] === cells[k])) bad[k] = w;
    for (const k of Object.keys(bad) as NCol[]) if (l.cells[k]) cells[k] = l.cells[k]!;
    const more = Object.keys(bad).length ? { bad } : {};
    if (!old) return void rows.push({ id: l.id, line: l.line, kind: "add", cells, what: x.row.kind === "net" ? "A new network" : `New, on ${cells.network || "no network yet"}`, ...more });
    // What it changes; what Ferrule works out from the rest isn't the sheet's.
    const was: NetReviewRow["was"] = {};
    for (const c of NET_TAKEN) if (old.cells[c.key] !== cells[c.key] && !bad[c.key] && !(x.row.kind === "net" && c.key === "count") && l.cells[c.key]) was[c.key] = old.cells[c.key];
    const n = Object.keys(was).length;
    const words = (Object.entries(was) as [NCol, string][]).map(([k, v]) => `${NET_COLS.find((c) => c.key === k)!.label} ${v || "none"} → ${cells[k] || "none"}`).join(" · ");
    rows.push({ id: l.id, line: l.line, kind: n ? "change" : wrong.has(i) ? "problem" : "same", cells, ...(n ? { was } : {}), what: n ? words : (Object.values(wrong.get(i) ?? {})[0]?.says ?? "The same"), ...more });
  });
  if (opts.whole) {
    const left = (x: { row: NRow }) => !seen.has(x.row.id) && x.row.kind !== "ctrl" && !!x.row.net;
    for (const x of before.values()) if (left(x)) rows.push({ id: x.row.id, kind: "gone", cells: x.cells, what: "In the project and not in the sheet", row: x.row });
  }
  return { rows, after, at: places };
}

/** The rows ticked put in, and those to go taken out. The caller makes it one undo. */
export function takeNetwork(project: Project, rows: readonly NetReviewRow[], raw: readonly NetLine[], edits: Record<string, Cells>, taken: (r: NetReviewRow) => boolean, library: readonly DeviceEntry[] = []): void {
  const on = new Set(rows.filter((r) => r.line !== undefined && taken(r) && r.kind !== "same" && r.kind !== "problem").map((r) => r.id));
  putLines(project, raw.filter((l) => on.has(`line:${l.line}`)).map((l) => ({ ...l.cells, ...(edits[`line:${l.line}`] ?? {}) })), () => undefined, cellsNow(project), library);
  dropNetRows(project, rows.filter((r) => r.kind === "gone" && taken(r) && r.row).map((r) => r.row!));
}
/** Lines pasted into the table, no review: the rows they came to, and the first thing that couldn't be taken. */
export function pasteNetwork(project: Project, lines: readonly Cells[], library: readonly DeviceEntry[] = []): { ids: string[]; said: string } {
  const whys: string[] = [];
  const ids = putLines(project, lines, (_i, _c, why) => void whys.push(why), cellsNow(project), library);
  const said = whys.length ? `${whys.length} cell${whys.length === 1 ? "" : "s"} left out: ${whys[0]}` : "";
  return { ids: [...new Set(ids.filter((x): x is string => !!x))], said };
}
/** What a cell of a review can be set to: read from the project as the sheet would leave it. */
export function netReviewChoices(r: { after: Project; at: Map<string, NRow> } | undefined, id: string, col: string): { list: { text: string; says?: string }[] } | undefined {
  const at = r?.at.get(id);
  const list = r && at ? netOptions(r.after, at, col as NCol).map((t) => ({ text: t, says: t === "" ? "none" : "" })) : [];
  return list.length ? { list } : undefined;
}
/** Whether lines are to be looked over before they go in: one's of something that's here already, or has a cell that can't be taken. */
export const needsReview = (project: Project, raw: readonly NetLine[], library: readonly DeviceEntry[] = []): boolean =>
  reviewNetwork(project, raw, { library }).rows.some((r) => r.kind !== "add" || NET_TAKEN.some((c) => r.bad?.[c.key]));

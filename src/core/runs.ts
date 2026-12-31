/**
 * A network's sets (v0.8 E295, E299): many field devices on a network with no plant made for each. A set is how many
 * of one kind of device, tagged and addressed counting on from its first, and sits in the network's order among its
 * plant: moved as a row while the port isn't wired, placed where its block is once it is. Sets next to each other in
 * the order are one block on a sheet, *Networked Devices*; sets parted by plant make a block each. Its devices are
 * on its network only: the address table, the diagram, the network schedule and Check's address checks. Never plant
 * (R17), never a Parts row, never on the bill of materials. (The block's symbol is still `run` inside the code.)
 */
import { tagForm } from "./tagform";
import { countValues, tagRuns } from "./tagranges";
import { terminalId } from "./terminals";
import { blockWidth, localGeometry, terminalNames } from "./symbols";
import { isEarthBar, isEarthPart } from "./wires";
import { blockCore, blockSlot, coreSide, RUN_KEYS, USUAL_CORES } from "./cores";
import { wiredLots } from "./netdrawn";
import { newId, type Network, type NetSet, type PlantItem, type Project } from "./model";
import { OpError, addElement } from "./ops";
import type { Element, Page } from "./model";
import { columnOf, type Vec } from "./geometry";
import { protocolFields, type AddressField } from "./addresses";

const netOf = (project: Project, netId: string): Network => {
  const net = project.networks?.find((n) => n.id === netId);
  if (!net) throw new OpError("No such network");
  return net;
};
const setOf = (net: Network, setId: string): NetSet => {
  const s = net.sets?.find((x) => x.id === setId);
  if (!s) throw new OpError("No such set");
  return s;
};

/** The network's plant, as `devicesOn` has it: its order while the port isn't wired. Kept here so nothing imports round. */
const plantOn = (project: Project, net: Network): PlantItem[] =>
  project.plant.filter((p) => !p.module && p.network === net.id && p.equipment !== "switch");

/** Its sets in the network's order: by where each sits among the plant, then as listed. */
export function orderedSets(net: Network, plantCount: number): NetSet[] {
  const at = (s: NetSet) => Math.min(s.at ?? plantCount, plantCount);
  return (net.sets ?? []).map((s, i) => ({ s, i })).sort((a, b) => at(a.s) - at(b.s) || a.i - b.i).map((x) => x.s);
}

/** Sets next to each other in the order: one block on a sheet (v0.8 E299). `<network id>#<n>`, from 0. */
export interface SetGroup {
  id: string;
  sets: NetSet[];
}

/** A network's groups of sets, in its order. */
export function setGroups(project: Project, net: Network): SetGroup[] {
  const n = plantOn(project, net).length;
  const out: SetGroup[] = [];
  let lastAt: number | null = null;
  for (const s of orderedSets(net, n)) {
    const at = Math.min(s.at ?? n, n);
    if (lastAt === at && out.length) out[out.length - 1]!.sets.push(s);
    else out.push({ id: `${net.id}#${out.length}`, sets: [s] });
    lastAt = at;
  }
  return out;
}

/** Every group of sets in the project, with its network. */
export const allGroups = (project: Project): { net: Network; group: SetGroup }[] => (project.networks ?? []).flatMap((net) => setGroups(project, net).map((group) => ({ net, group })));

/** A group by its id, with its network. */
export function findGroup(project: Project, groupId: string): { net: Network; group: SetGroup } | undefined {
  const [netId] = groupId.split("#");
  const net = project.networks?.find((n) => n.id === netId);
  const group = net ? setGroups(project, net).find((g) => g.id === groupId) : undefined;
  return net && group ? { net, group } : undefined;
}

/** A tag counted on by n in its last group of digits, keeping its width: VAV-S-009 and 1 is VAV-S-010. */
export function tagAt(from: string, n: number): string {
  const m = /^(.*?)(\d+)(\D*)$/.exec(from);
  if (!m) return n ? `${from}-${n + 1}` : from;
  return `${m[1]}${String(Number(m[2]) + n).padStart(m[2]!.length, "0")}${m[3]}`;
}

/** A value counted on by n: an IP address in its last part, a number, or text in its last group of digits. */
export function addressAt(from: string, n: number): string {
  if (!n) return from;
  // An IP counts on in its last part, 1 to 254; past .254 it carries into the part before (v0.8 E300).
  const ip = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(from);
  if (ip) {
    const [a, b, c, d] = ip.slice(1).map(Number) as [number, number, number, number];
    const k = (a * 256 + b) * 256 * 254 + c * 254 + (Math.max(1, d) - 1) + n;
    const last = (k % 254) + 1;
    const third = Math.floor(k / 254) % 256;
    const second = Math.floor(k / 254 / 256) % 256;
    const first = Math.floor(k / 254 / 256 / 256);
    return `${first}.${second}.${third}.${last}`;
  }
  return tagAt(from, n);
}

/** The field a set's *First address* counts on: the protocol's own address, the first of its device fields unique on the network. */
export const countedField = (protocol: string): AddressField | undefined => protocolFields(protocol).device.find((f) => f.unique === "network");

/** One device of a set, worked out. */
interface SetDevice {
  set: NetSet;
  /** Its place in its set, from 0. */
  index: number;
  /** `<set id>#<index>`: how a row is picked and typed over. */
  key: string;
  tag: string;
  description: string;
  /** Its address fields: the counted one from *First address*, the rest as typed. */
  address: Record<string, string>;
  /** The fields typed over on it. */
  typed: string[];
}

/** A set's devices' tags, in order (v0.8 E329): its list's where it's *Named*, else counted on from *Tags from*. */
const tagsOf = (set: NetSet): string[] => (set.names ? set.names.map((n) => n.tag) : Array.from({ length: set.count }, (_v, i) => tagAt(set.tagFrom, i)));

/** A list of sets' devices, set by set, as listed. */
export function devicesOfSets(net: Network, sets: NetSet[]): SetDevice[] {
  const counted = countedField(net.protocol)?.key;
  const out: SetDevice[] = [];
  for (const set of sets) {
    const tags = tagsOf(set);
    for (let i = 0; i < tags.length; i++) {
      const over = set.over?.[String(i)] ?? {};
      const address: Record<string, string> = {};
      if (counted && set.firstAddress) address[counted] = addressAt(set.firstAddress, i * (set.step ?? 1));
      for (const [k, v] of Object.entries(over)) address[k] = v;
      const typed = Object.keys(over);
      // A named row's own address (v0.8 E329): typed in its list, in the counted field.
      const own = set.names?.[i]?.address;
      if (counted && own) {
        address[counted] = own;
        if (!typed.includes(counted)) typed.push(counted);
      }
      out.push({ set, index: i, key: `${set.id}#${i}`, tag: tags[i]!, description: set.description ?? "", address, typed });
    }
  }
  return out;
}

/** A network's sets' devices, in the network's order. */
export const netSetDevices = (project: Project, net: Network): SetDevice[] => devicesOfSets(net, orderedSets(net, plantOn(project, net).length));

/** How many devices some sets have. */
export const setsCount = (sets: NetSet[]): number => sets.reduce((n, s) => n + s.count, 0);

/** A set's tags as one line, every run and gap in it (E771): *VAV-N-001 to 015; VAV-E-001, 003*. */
export const setTags = (set: NetSet): string => tagRuns(tagsOf(set)).join("; ");

/**
 * A block's lines (v0.8 E295, E301): a set's tags, how many and what it is, in wiring order (*VAV-S-001 to 016 · 16 ·
 * VAV controller*: its addresses with them till v0.9 E678, R58); a set of several runs a line for each, then how many and
 * what they are (E771, 16:26); then the network's name and protocol (*Bus 1 · Modbus RTU*). Every set's said, however many.
 */
export function blockLines(project: Project, groupId: string): string[] {
  const f = findGroup(project, groupId);
  if (!f) return ["Networked Devices (gone)"];
  const { net, group } = f;
  return [...group.sets.flatMap(setLines), [net.name, net.protocol].filter(Boolean).join(" · ")];
}
/** A set's own lines on its block: one where it's one run, else one a run, a long one carried on under itself. */
function setLines(s: NetSet): string[] {
  const runs = tagRuns(tagsOf(s));
  if (runs.length === 1 && runs[0]!.length <= LINE) return [[runs[0], String(s.count), s.device].filter(Boolean).join(" · ")];
  return [...runs.flatMap(carried), `${s.count} × ${s.device || setWhat(s)}`];
}
const LINE = 48;
function carried(run: string): string[] {
  const out: string[] = [];
  let cur = "";
  for (const p of run.split(", ")) {
    if (cur && `${cur}, ${p}`.length > LINE) {
      out.push(`${cur},`);
      cur = p;
    } else cur = cur ? `${cur}, ${p}` : p;
  }
  return [...out, cur];
}

/** One part of a block (v0.8 E329): a set's line, or a set ticked *List each on its block*, its heading and a row a device. */
type BlockPart = { line: string } | { head: string; rows: { tag: string }[]; perCol?: number };

/**
 * A block's listing (v0.8 E337): the sets it lists, each with its *Rows* (v0.8 E345, in place of *Columns*; 0: twelve),
 * kept on the block as its `list` param, `set=rows` by commas (`s1=0,s2=5`). A set not in it is a line.
 */
export function blockListing(el: Pick<Element, "params">): Map<string, number> {
  const out = new Map<string, number>();
  for (const part of String(el.params.list ?? "").split(",")) {
    const [id, n] = part.split("=");
    if (!id) continue;
    const r = Math.floor(Number(n));
    out.set(id, r >= 1 && r <= 999 ? r : 0);
  }
  return out;
}
/** A listing as its param says it. */
export const listingParam = (m: Map<string, number>): string => [...m].map(([id, n]) => `${id}=${n}`).join(",");

/**
 * A block's parts (v0.8 E329, E337): as `blockLines`, but a set its block lists is its heading (*5 × Heat meter*, its
 * description after it) and a row a device, its tag (its address with it till v0.9 E678), each with a box to tick on
 * paper, in its *Columns* (unset: Auto); the last part is the network's line. With no set listed, the lines alone.
 */
export function blockParts(project: Project, groupId: string, listing: Map<string, number> = new Map()): BlockPart[] {
  const f = findGroup(project, groupId);
  const lines = blockLines(project, groupId);
  if (!f || !f.group.sets.some((s) => listing.has(s.id))) return lines.map((line) => ({ line }));
  const { net, group } = f;
  const out: BlockPart[] = group.sets.flatMap((s): BlockPart[] => {
    if (!listing.has(s.id)) return setLines(s).map((line) => ({ line }));
    const rows = devicesOfSets(net, [s]).map((d) => ({ tag: d.tag }));
    const perCol = listing.get(s.id)!;
    return [{ head: [`${s.count} × ${s.device || setWhat(s)}`, s.device ? (s.description ?? "") : ""].filter(Boolean).join(" · "), rows, ...(perCol ? { perCol } : {}) }];
  });
  return [...out, { line: lines[lines.length - 1]! }];
}

/** List a set on its block, or not (`null`), with its *Rows* (0: twelve) (v0.8 E337, E345): the block's, in Draft. */
export function setBlockListing(project: Project, pageId: string, elId: string, setId: string, rows: number | null): void {
  const el = project.pages.find((p) => p.id === pageId)?.elements.find((e) => e.id === elId);
  if (!el || el.symbol !== "run") throw new OpError("That isn't a Networked Devices block");
  const m = blockListing(el);
  if (rows === null) m.delete(setId);
  else m.set(setId, Math.max(0, Math.min(999, Math.floor(rows))));
  const v = listingParam(m);
  if (v) el.params.list = v;
  else delete el.params.list;
}

/** A bus's cores on its block (E771): its pair, always there, and its reference, where there's one to bring to it; how many of the pair come before it on the port. */
export interface BusCores {
  pair: [string, string];
  ref: string;
  refAt: number;
}
/**
 * Which core is on each terminal of every bus's block (E805, ruled 30 Dec 2026, 20:54: "were these terminals supposed to
 * react to the wire that feeds into each terminal?"; 16:25: "wire them up in whatever order without the wires crossing"),
 * by block: OUT's then RETURN's, as `blockSlot` reads them. A terminal wired through to the network's port has what the
 * port has there; to another box's bus terminal, that one's side; to a block before it, that one's; to an earth, the
 * cable's screen. What nothing's said of takes what's left, in the port's order.
 */
function coresOnBlocks(project: Project): Map<string, { outs: string; rets: string }> {
  const out = new Map<string, { outs: string; rets: string }>();
  const blocks = project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements.filter((e) => e.symbol === "run").map((el) => ({ el, pg }))));
  if (!blocks.length) return out;
  const { lot } = wiredLots(project);
  const plant = new Map(project.plant.map((p) => [p.id, p]));
  const views = project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements));
  for (const net of project.networks ?? []) {
    if (net.kind !== "bus") continue;
    const mine = blocks.filter((b) => String(b.el.params.run ?? "").split("#")[0] === net.id);
    if (!mine.length) continue;
    const port = portCores(project, net);
    /** Which core each lot is, the surest first. */
    const is = new Map<string, number>();
    const say = (l: string, slot: number | undefined) => void (slot !== undefined && !is.has(l) && is.set(l, slot));
    const bySide = (name: string) => {
      const s = coreSide(name);
      if (s === "g") return 2;
      const i = s ? port.pair.findIndex((n) => coreSide(n) === s) : -1;
      return i < 0 ? undefined : i;
    };
    const pins = (own: boolean) => {
      for (const el of views) {
        const it = el.symbol === "plant-view" ? plant.get(String(el.params.plant)) : undefined;
        if (!it) continue;
        for (const t of String(el.params.show ?? "").split(",").filter(Boolean)) {
          const g = it.pins?.[t];
          if (!g?.port || g.shownAs || (it.id === net.port?.plant && g.group === net.port?.group) !== own) continue;
          const name = terminalId(it, t).trim();
          const at = own ? port.pair.indexOf(name) : -1;
          say(lot(el.id, t), at >= 0 ? at : own && name === port.ref ? 2 : bySide(name));
        }
      }
    };
    pins(true);
    pins(false);
    for (const el of views) {
      if (isEarthPart(el) || isEarthBar(el)) for (const t of terminalNames(el)) say(lot(el.id, t), 3);
    }
    const order = [...RUN_KEYS.slice(0, 2), "S"] as string[];
    order.splice(port.refAt, 0, "G");
    const usual = [0, 1, 3];
    usual.splice(port.refAt, 0, 2);
    const ranked = orderedSets(net, plantOn(project, net).length);
    const rank = (b: { el: Element }) => ranked.findIndex((s) => findGroup(project, String(b.el.params.run ?? ""))?.group.sets.includes(s));
    for (const { el, pg } of [...mine].sort((a, b) => rank(a) - rank(b))) {
      const on = new Set(pg.segments.flatMap((s) => [s.from, s.to]).filter((r) => r[0] === el.id).map((r) => r[1]));
      const side = (s: string) => {
        const read = order.map((k) => (on.has(s + k) ? is.get(lot(el.id, s + k)) : undefined));
        const left = usual.filter((x) => !read.includes(x));
        const got = read.map((x) => x ?? left.shift()!);
        order.forEach((k, i) => on.has(s + k) && say(lot(el.id, s + k), got[i]));
        return RUN_KEYS.map((k) => got[order.indexOf(k)]).join("");
      };
      out.set(el.id, { outs: side("O"), rets: side("R") });
    }
  }
  return out;
}

/** A lot of terminals' names as a pair and a reference: by what they say (*A-*, *GND*), else by their places. */
function asCores(names: readonly string[]): { pair: string[]; ref?: string; refAt: number } {
  const g = names.findIndex((n) => coreSide(n) === "g");
  const pair = names.filter((n) => coreSide(n) !== "g");
  if (pair.length < 2) return { pair: names.slice(0, 2), ...(names[2] ? { ref: names[2] } : {}), refAt: 2 };
  return { pair: pair.slice(0, 2), ...(g >= 0 ? { ref: names[g]! } : {}), refAt: g < 0 ? 2 : Math.min(2, g) };
}
/** What a set's device calls its bus's terminals, where the project has it and it says. */
function deviceCores(project: Project, sets: readonly NetSet[]): string[] | undefined {
  const found = sets.map((s) => (project.devices ?? []).find((d) => !!s.device.trim() && (d.name === s.device.trim() || d.id === s.device.trim())));
  if (!found.length || found.some((d) => !d || d !== found[0])) return undefined;
  const d = found[0]!;
  const pins = d.points?.find((p) => p.form === "comms")?.pins ?? [];
  const names = pins.map((k) => d.terminals?.find((t) => t.n === k || t.id === k)?.id ?? k).filter((x) => !!x && !x.startsWith("~"));
  return names.length >= 2 ? names : undefined;
}
/**
 * The bus's cores as they're wired straight across (E771, ruled 30 Dec 2026, 16:25: "mirror terminal values from
 * controller", and 16:55: "some sets may not have a GND"): in the order the port it leaves from has them, by its names;
 * where the set's device names its own (*D+*, *D-*), by those, plus on plus. Neither said, + and −.
 */
export function busCores(project: Project, net: Network | undefined, sets: readonly NetSet[] = []): BusCores {
  const port = portCores(project, net);
  const own = deviceCores(project, sets);
  if (!own) return { pair: [port.pair[0]!, port.pair[1]!], ref: port.ref ?? "GND", refAt: port.refAt };
  const dev = asCores(own);
  const letter = (n: string) => n.replace(/[+\-−–]/g, "").trim().toUpperCase();
  const at = (n: string) => dev.pair.find((x) => coreSide(x) !== undefined && coreSide(x) === coreSide(n)) ?? dev.pair.find((x) => coreSide(x) === undefined && letter(x) === letter(n));
  const pair: [string, string] = [at(port.pair[0]!) ?? dev.pair[0]!, at(port.pair[1]!) ?? dev.pair[1]!];
  return { pair: pair[0] === pair[1] ? [dev.pair[0]!, dev.pair[1]!] : pair, ref: dev.ref ?? port.ref ?? "GND", refAt: port.refAt };
}

/** The port's own cores, in its order, by its names. */
function portCores(project: Project, net: Network | undefined): { pair: string[]; ref?: string; refAt: number } {
  const it = net?.kind === "bus" && net.port ? project.plant.find((p) => p.id === net.port!.plant) : undefined;
  const ts = it ? it.terminals.filter((t) => it.pins?.[t]?.group === net!.port!.group && !it.pins?.[t]?.shownAs) : [];
  const names = ts.map((t) => terminalId(it!, t).trim()).filter(Boolean);
  return asCores(names.length >= 2 ? names : ["+", "-", "GND"]);
}

/**
 * A block's own settings (v0.8 E295, E299): a LAN's one Ethernet port; RETURN where the network's return leg ends in the
 * panel; its cores' names, and how wide it is for what it says (E771). `flex`: of its reference and its screen, those a
 * wire's brought to (16:56: "only have the other two if a wire is brought to them"): the rest aren't printed.
 */
export function blockParams(project: Project, groupId: string, el?: Pick<Element, "params" | "id">, page?: Page, on?: { outs: string; rets: string }): { run: string; lan: boolean; ret: boolean; cores: string; refAt: number; outs?: string; rets?: string; flex: string; w: number } {
  const f = findGroup(project, groupId);
  const [netId] = groupId.split("#");
  const net = f?.net ?? project.networks?.find((n) => n.id === netId);
  const lan = net?.kind === "lan";
  const ret = net?.returnInPanel === true && !lan;
  const cores = busCores(project, net, f?.group.sets ?? []);
  const wired = el && page ? page.segments.flatMap((s) => [s.from, s.to]).filter((r) => r[0] === el.id).map((r) => r[1]) : [];
  const { outs, rets } = on && !lan ? on : { outs: USUAL_CORES, rets: USUAL_CORES };
  // On its own side: a screen brought to OUT says nothing of RETURN's.
  const flex = lan ? "" : ["O", "R"].flatMap((side) => (["G", "S"] as const).filter((_, i) => wired.some((t) => t[0] === side && blockSlot({ outs, rets }, t) === i + 2)).map((k) => side + k)).join(" ");
  const listing = el ? blockListing(el) : new Map<string, number>();
  return { run: groupId, lan, ret, cores: lan ? "" : [...cores.pair, cores.ref].join("|"), refAt: lan ? 2 : cores.refAt, ...(outs === USUAL_CORES ? {} : { outs }), ...(rets === USUAL_CORES ? {} : { rets }), flex, w: blockWidth(blockParts(project, groupId, listing), lan ? 1 : 4, ret) };
}

// ---------------------------------------------------------------------------
// The site's LAN on a sheet (E772, ruled 30 Dec 2026, 16:15)

/** How many links the site gives (v0.9 E668): one where it isn't said. */
export const uplinksOf = (net: Pick<Network, "uplinks">): number => Math.max(1, net.uplinks ?? 1);
/** How many it gives, set on the network: never fewer than are wired on a sheet, whose sockets would go. */
export function setUplinks(project: Project, netId: string, n: number): void {
  const net = netOf(project, netId);
  const up = Math.max(1, Math.min(24, Math.floor(n)));
  const on = siteBlock(project, netId);
  const wired = on ? Math.max(0, ...on.page.segments.flatMap((s) => [s.from, s.to]).filter((r) => r[0] === on.el.id).map((r) => Number(r[1].slice(1)))) : 0;
  if (up < wired) throw new OpError(`${net.name}'s uplink ${wired} is wired on sheet ${on!.n}: take its cable off first`);
  if (up === 1) delete net.uplinks;
  else net.uplinks = up;
}
/** What a set is, in words: its name, as a box is named by its own, else its device's. */
export const setWhat = (s: Pick<NetSet, "description" | "device">): string => s.description?.trim() || s.device.trim() || "device";
/** The site's LAN's box and its sheet, where it's drawn. */
export function siteBlock(project: Pick<Project, "pages">, netId: string): { page: Page; el: Element; n: number } | undefined {
  for (const [i, page] of project.pages.entries()) {
    const el = page.elements.find((e) => e.symbol === "sitelan" && e.params.net === netId);
    if (el) return { page, el, n: i + 1 };
  }
  return undefined;
}
/** Where the site's LAN comes from, as it's printed under its name (E796, ruled 30 Dec 2026, 19:24): *by others* till it's said, or nothing. */
export const siteFrom = (net: Pick<Network, "beyond">): string => net.beyond ?? "by others";
/** What its box says: where it comes from, then its name. */
export function siteLines(project: Project, netId: string): string[] {
  const net = project.networks?.find((n) => n.id === netId);
  return net ? [siteFrom(net), net.name].filter(Boolean) : ["Site LAN (gone)"];
}
export const siteParams = (net: Network): { net: string; up: number } => ({ net: net.id, up: uplinksOf(net) });
/**
 * Where a network's block goes as it's placed: a set's block straight under the port its network leaves from, the site's
 * LAN under a free Ethernet port that faces it, where the pointer's near one, so what's between them is a straight drop;
 * else where the pointer is.
 */
export function lineUp(project: Project, page: Page, symbol: string, params: Element["params"], at: Vec): Vec {
  const net = symbol === "sitelan" ? undefined : findGroup(project, String(params.run ?? ""))?.net;
  if (symbol !== "sitelan" && !net) return at;
  const wired = new Set(page.segments.flatMap((s) => [s.from, s.to]).map((r) => `${r[0]} ${r[1]}`));
  let best: { x: number; y: number; d: number } | undefined;
  for (const el of page.elements) {
    const it = el.symbol === "plant-view" ? project.plant.find((p) => p.id === el.params.plant) : undefined;
    if (!it || (net && net.port?.plant !== it.id)) continue;
    const mine = localGeometry(el, "").terminals.filter((t) => t.dir === "down" && (net ? it.pins?.[t.name]?.group === net.port!.group : it.pins?.[t.name]?.shownAs === "ethernet" && !wired.has(`${el.id} ${t.name}`)));
    for (const t of net ? mine.slice(0, 1) : mine) {
      const x = el.pos[0] + t.at[0] - (net ? 2 : 3);
      const y = el.pos[1] + t.at[1];
      const d = Math.abs(x - at[0]);
      if (d <= 10 && at[1] > y - 2 && (!best || d < best.d)) best = { x, y, d };
    }
  }
  return best ? [best.x, Math.max(at[1], Math.ceil(best.y) + 2)] : at;
}
/** The site's LAN placed on a schematic sheet, once. */
export function placeSite(project: Project, pageId: string, netId: string, at: Vec): Element {
  const net = netOf(project, netId);
  if (!net.sitsOn) throw new OpError(`${net.name} isn't the site's: it leaves from the panel`);
  const on = siteBlock(project, netId);
  if (on) throw new OpError(`${net.name} is drawn already, on sheet ${on.n}`);
  const page = project.pages.find((p) => p.id === pageId);
  if (!page || page.ga) throw new OpError(`${net.name} goes on a schematic sheet`);
  return addElement(project, pageId, "sitelan", at, { params: siteParams(net) });
}

/**
 * Every block brought up to its network (v0.8 E295): its terminals follow the network's kind and its tick. A wire on one
 * that goes goes with it. Returns the sheets a block changed on, their wires to be routed again.
 */
export function syncSetBlocks(project: Project): Page[] {
  const changed = new Set<Page>();
  const on = coresOnBlocks(project);
  for (const pg of project.pages) {
    if (pg.elements.some((e) => e.symbol === "sitelan")) {
      // The site's: a socket an uplink. One that's gone, or isn't the site's any more, goes with its wires.
      const site = (e: Element) => project.networks?.find((n) => n.id === e.params.net && n.sitsOn);
      const gone = new Set(pg.elements.filter((e) => e.symbol === "sitelan" && !site(e)).map((e) => e.id));
      if (gone.size) {
        pg.elements = pg.elements.filter((e) => !gone.has(e.id));
        pg.segments = pg.segments.filter((sg) => !gone.has(sg.from[0]) && !gone.has(sg.to[0]));
        changed.add(pg);
      }
      for (const el of pg.elements) {
        if (el.symbol !== "sitelan") continue;
        const up = uplinksOf(site(el)!);
        if (el.params.up === up) continue;
        changed.add(pg);
        el.params = { ...el.params, up };
        pg.segments = pg.segments.filter((sg) => ![sg.from, sg.to].some((r) => r[0] === el.id && Number(r[1].slice(1)) > up));
      }
    }
    for (const el of pg.elements) {
      if (el.symbol !== "run") continue;
      const want = blockParams(project, String(el.params.run ?? ""), el, pg, on.get(el.id));
      const same = el.params.lan === want.lan && el.params.ret === want.ret && el.params.w === want.w && Number(el.params.refAt ?? 2) === want.refAt;
      const read = el.params.outs === want.outs && el.params.rets === want.rets;
      if (same && read && (el.params.cores ?? "") === want.cores && (el.params.flex ?? "") === want.flex) continue;
      // Its names, or a wire brought to its reference, move nothing.
      if (!same) changed.add(pg);
      el.params = { ...el.params, lan: want.lan, ret: want.ret, cores: want.cores, refAt: want.refAt, flex: want.flex, w: want.w };
      if (!want.cores) delete el.params.cores;
      if (want.refAt === 2) delete el.params.refAt;
      if (!want.flex) delete el.params.flex;
      for (const k of ["outs", "rets"] as const)
        if (want[k]) el.params[k] = want[k]!;
        else delete el.params[k];
      const keep = new Set(blockTerminals(want.lan, want.ret));
      pg.segments = pg.segments.filter((sg) => ![sg.from, sg.to].some((r) => r[0] === el.id && !keep.has(r[1])));
    }
  }
  return [...changed];
}

/** A block's terminals by name: its cores by their place, whatever the port calls them, and its cable's screen. */
export function blockTerminals(lan: boolean, ret: boolean): string[] {
  const cores = lan ? ["E"] : RUN_KEYS;
  return [...cores.map((c) => `O${c}`), ...(ret && !lan ? cores.map((c) => `R${c}`) : [])];
}

/** A block's terminal as it's lettered on it: *OUT A-*, *RETURN B+*, *uplink 2*. */
export function blockTerminalSaid(el: Pick<Element, "params" | "symbol">, t: string): string {
  if (el.symbol === "sitelan") return Number(el.params.up ?? 1) > 1 ? `uplink ${t.slice(1)}` : "its uplink";
  const core = t[1] === "E" ? "Ethernet" : blockCore(el.params, t);
  return `${t[0] === "R" ? "RETURN" : "OUT"} ${core}`;
}
/** A wire's end on a network's block, as a list or a schedule says it: *Bus 1 OUT A-*, *Site LAN uplink 2*; none on anything else. */
export function blockEndSaid(project: Project, el: Pick<Element, "params" | "symbol">, t: string): string | undefined {
  if (el.symbol !== "run" && el.symbol !== "sitelan") return undefined;
  const id = el.symbol === "run" ? String(el.params.run ?? "").split("#")[0] : el.params.net;
  const net = project.networks?.find((n) => n.id === id)?.name ?? (el.symbol === "run" ? "Networked Devices" : "Site LAN");
  return el.symbol === "sitelan" && Number(el.params.up ?? 1) <= 1 ? net : `${net} ${blockTerminalSaid(el, t)}`;
}


/** Which sheets a group's block is on (v0.8 E295), by number: placed once. */
export const blockSheets = (project: Project, groupId: string): number[] =>
  project.pages.flatMap((pg, i) => (pg.elements.some((e) => e.symbol === "run" && e.params.run === groupId) ? [i + 1] : []));

/** Where a set's block is, its sheet and column, to go to; none where it isn't drawn. */
export function setBlockAt(project: Project, netId: string, setId: string): { said: string; el: string } | undefined {
  const net = project.networks?.find((n) => n.id === netId);
  const group = net && setGroups(project, net).find((g) => g.sets.some((s) => s.id === setId));
  if (!group) return undefined;
  for (const page of project.pages) {
    const el = page.elements.find((e) => e.symbol === "run" && e.params.run === group.id);
    if (el) return { said: `${page.number}-${columnOf(el.pos[0])}`, el: el.id };
  }
  return undefined;
}

/** Blocks whose group has gone (its sets removed, or brought together with the one before): deleted, with their wires. */
export function dropOrphanBlocks(project: Project): void {
  const live = new Set(allGroups(project).map((g) => g.group.id));
  for (const pg of project.pages) {
    const gone = new Set(pg.elements.filter((e) => e.symbol === "run" && !live.has(String(e.params.run))).map((e) => e.id));
    if (!gone.size) continue;
    pg.elements = pg.elements.filter((e) => !gone.has(e.id));
    pg.segments = pg.segments.filter((sg) => !gone.has(sg.from[0]) && !gone.has(sg.to[0]));
  }
}

// ---------------------------------------------------------------------------
// Ops

/** What's been typed for the project's sets (v0.8 E302): offered as a set's *Device* is typed, and nothing else. */
export const setDeviceNames = (project: Project): string[] =>
  [...new Set((project.networks ?? []).flatMap((n) => (n.sets ?? []).map((s) => s.device.trim()).filter(Boolean)))].sort((a, b) => a.localeCompare(b));

/**
 * *Add set*: a set at the end of the network's order, what it is as the last set's (or empty), tagged on from the last
 * set's last tag, its first address on from the last set's last.
 */
export function addNetSet(project: Project, netId: string, init: Partial<Omit<NetSet, "id">> = {}): NetSet {
  const net = netOf(project, netId);
  const sets = orderedSets(net, plantOn(project, net).length);
  const last = sets[sets.length - 1];
  const lastTag = last?.names?.[last.names.length - 1]?.tag;
  const tagFrom = (init.tagFrom !== undefined ? tagForm(init.tagFrom) : "") || (lastTag ? tagAt(lastTag, 1) : last ? tagAt(last.tagFrom, last.count) : "D-001");
  const firstAddress = init.firstAddress ?? (last?.firstAddress ? addressAt(last.firstAddress, last.count * (last.step ?? 1)) : undefined);
  const set: NetSet = {
    id: newId("set"),
    device: (init.device ?? last?.device ?? "").trim(),
    count: Math.max(1, Math.floor(init.count ?? 1)),
    tagFrom,
    ...(firstAddress ? { firstAddress } : {}),
    ...(init.step && init.step !== 1 ? { step: init.step } : {}),
    ...(init.description ? { description: init.description } : {}),
    ...(init.at !== undefined ? { at: init.at } : {}),
  };
  net.sets = [...(net.sets ?? []), set];
  return set;
}

export function updateNetSet(
  project: Project,
  netId: string,
  setId: string,
  patch: Partial<Pick<NetSet, "device" | "count" | "tagFrom" | "firstAddress" | "step" | "description">>,
): void {
  const set = setOf(netOf(project, netId), setId);
  if (patch.device !== undefined) set.device = patch.device.trim();
  if (patch.count !== undefined && set.names) throw new OpError("A named set has as many as its list");
  if (patch.count !== undefined) {
    const n = Math.floor(patch.count);
    if (!(n >= 1)) throw new OpError("A set has at least one");
    set.count = n;
    if (set.over) {
      for (const k of Object.keys(set.over)) if (Number(k) >= n) delete set.over[k];
      if (!Object.keys(set.over).length) delete set.over;
    }
  }
  if (patch.tagFrom !== undefined) {
    // Capitals and hyphens (v0.9 E301).
    const v = tagForm(patch.tagFrom);
    if (!v) throw new OpError("A set needs its first tag");
    set.tagFrom = v;
  }
  // Its tags counted on by hand: the ranges they came from no longer say them (v0.9 E671).
  if (patch.count !== undefined || patch.tagFrom !== undefined) delete set.pattern;
  if (patch.firstAddress !== undefined) {
    const v = patch.firstAddress.trim();
    if (v) set.firstAddress = v;
    else delete set.firstAddress;
  }
  if (patch.step !== undefined) {
    const n = Math.floor(patch.step);
    if (!(n >= 1)) throw new OpError("A step is 1 or more");
    if (n === 1) delete set.step;
    else set.step = n;
  }
  if (patch.description !== undefined) {
    const v = patch.description.trim();
    if (v) set.description = v;
    else delete set.description;
  }
}

/**
 * A set moved one place earlier (-1) or later (+1) in the network's order (v0.8 E299), as a device's row is: past
 * the set or plant next to it. Refused once the port is wired: the drawing's order then.
 */
export function moveNetSet(project: Project, netId: string, setId: string, by: -1 | 1, drawn = false): void {
  const net = netOf(project, netId);
  if (drawn) throw new OpError(`${net.name}'s order comes from the drawing`);
  const n = plantOn(project, net).length;
  const sets = orderedSets(net, n);
  const set = setOf(net, setId);
  const i = sets.indexOf(set);
  const at = Math.min(set.at ?? n, n);
  const other = sets[i + by];
  // A set next to it at the same place: they swap in the list.
  if (other && Math.min(other.at ?? n, n) === at) {
    const list = net.sets!;
    const a = list.indexOf(set);
    const b = list.indexOf(other);
    list[a] = other;
    list[b] = set;
    for (const s of [set, other]) s.at = at;
  } else {
    // Else past the plant next to it.
    const to = at + by;
    if (to < 0 || to > n) return;
    set.at = to;
  }
  // Brought together, or parted: blocks follow their groups; one left over goes.
  dropOrphanBlocks(project);
}

export function removeNetSet(project: Project, netId: string, setId: string): void {
  const net = netOf(project, netId);
  setOf(net, setId);
  net.sets = (net.sets ?? []).filter((s) => s.id !== setId);
  if (!net.sets.length) delete net.sets;
  dropOrphanBlocks(project);
}

/** Type over one device of a set (its key `<set id>#<index>`): one of its address fields or its name. Empty clears it. */
export function setNetSetAddress(project: Project, netId: string, key: string, field: string, value: string): void {
  const net = netOf(project, netId);
  if (!protocolFields(net.protocol).device.some((f) => f.key === field)) throw new OpError(`${net.protocol || "This protocol"} has no "${field}"`);
  const [setId, idx] = key.split("#");
  const set = (net.sets ?? []).find((s) => s.id === setId);
  if (!set || !/^\d+$/.test(idx ?? "") || Number(idx) >= set.count) throw new OpError("No such device in a set");
  // A named set's counted field is its row's own address (v0.8 E329), typed in its list or here alike.
  if (set.names && field === countedField(net.protocol)?.key) {
    setNamedAddress(net, set, Number(idx), value);
    return;
  }
  const v = value.trim();
  const over = { ...(set.over ?? {}) };
  const mine = { ...(over[idx!] ?? {}) };
  // The counted field typed back to what it counts to isn't typed over.
  const counted = countedField(net.protocol)?.key;
  const worked = field === counted && set.firstAddress ? addressAt(set.firstAddress, Number(idx) * (set.step ?? 1)) : undefined;
  if (v && v !== worked) mine[field] = v;
  else delete mine[field];
  if (Object.keys(mine).length) over[idx!] = mine;
  else delete over[idx!];
  if (Object.keys(over).length) set.over = over;
  else delete set.over;
}

// ---------------------------------------------------------------------------
// Named sets (v0.8 E329)

/** A named row's address: typed over, or back to what it counts to (then no longer typed over). */
function setNamedAddress(net: Network, set: NetSet, i: number, value: string): void {
  const row = set.names?.[i];
  if (!row) throw new OpError("No such device in a set");
  const v = value.trim();
  const worked = set.firstAddress ? addressAt(set.firstAddress, i * (set.step ?? 1)) : undefined;
  if (v && v !== worked) row.address = v;
  else delete row.address;
  void net;
}

/** `over` with its rows moved as the list's are: `from[i]` is the old place of what's now at i. */
function remapOver(set: NetSet, from: number[]): void {
  if (!set.over) return;
  const over: Record<string, Record<string, string>> = {};
  from.forEach((old, i) => {
    const o = set.over![String(old)];
    if (o) over[String(i)] = o;
  });
  if (Object.keys(over).length) set.over = over;
  else delete set.over;
}

/**
 * A set's *Tags* (v0.8 E329): *Counted* or *Named*. Made named, its list is its tags as they count now, each with any
 * address typed over in the counted field. Made counted again, *Tags from* is its first row's tag, *How many* its
 * list's length, and a row's typed address goes back to being typed over.
 */
export function setNetSetTags(project: Project, netId: string, setId: string, named: boolean): void {
  const net = netOf(project, netId);
  const set = setOf(net, setId);
  const counted = countedField(net.protocol)?.key;
  // A set by ranges (v0.9 E671) is counted already; made named, its tags stand as they are, a row each, its ranges gone.
  if (set.pattern) {
    if (!named) return;
    delete set.pattern;
  }
  if (named && !set.names) {
    set.names = tagsOf(set).map((tag, i) => {
      const a = counted ? set.over?.[String(i)]?.[counted] : undefined;
      return a ? { tag, address: a } : { tag };
    });
    if (counted && set.over) {
      for (const k of Object.keys(set.over)) {
        delete set.over[k]![counted];
        if (!Object.keys(set.over[k]!).length) delete set.over[k];
      }
      if (!Object.keys(set.over).length) delete set.over;
    }
  } else if (!named && set.names) {
    const names = set.names;
    delete set.names;
    set.tagFrom = names[0]?.tag || set.tagFrom;
    set.count = Math.max(1, names.length);
    if (counted)
      names.forEach((n, i) => {
        if (!n.address) return;
        set.over = { ...(set.over ?? {}), [String(i)]: { ...(set.over?.[String(i)] ?? {}), [counted]: n.address } };
      });
  }
}

/** A named set's row changed: its tag (never empty) or its address. */
export function updateNetSetName(project: Project, netId: string, setId: string, i: number, patch: { tag?: string; address?: string }): void {
  const net = netOf(project, netId);
  const set = setOf(net, setId);
  const row = set.names?.[i];
  if (!row) throw new OpError("No such row");
  if (patch.tag !== undefined) {
    // Capitals and hyphens (v0.9 E301).
    const v = tagForm(patch.tag);
    if (!v) throw new OpError("A row needs its tag");
    row.tag = v;
    // Its tags typed one by one aren't its ranges any more (v0.9 E671).
    delete set.pattern;
  }
  if (patch.address !== undefined) setNamedAddress(net, set, i, patch.address);
}

/** A row added at the end of a named set: its tag counted on from the last row's. */
export function addNetSetName(project: Project, netId: string, setId: string): void {
  const set = setOf(netOf(project, netId), setId);
  if (!set.names) throw new OpError("That set's tags are counted");
  const last = set.names[set.names.length - 1]?.tag;
  set.names.push({ tag: last ? tagAt(last, 1) : set.tagFrom });
  set.count = set.names.length;
  delete set.pattern;
}

/** A named set's row removed (never its last), what's typed over the rows after it moved up with them. */
export function removeNetSetName(project: Project, netId: string, setId: string, i: number): void {
  const set = setOf(netOf(project, netId), setId);
  if (!set.names?.[i]) throw new OpError("No such row");
  if (set.names.length === 1) throw new OpError("A set has at least one");
  const from = set.names.map((_n, k) => k).filter((k) => k !== i);
  set.names.splice(i, 1);
  set.count = set.names.length;
  delete set.pattern;
  remapOver(set, from);
}

/** A named set's row moved one place earlier (-1) or later (+1), what's typed over it with it. */
export function moveNetSetName(project: Project, netId: string, setId: string, i: number, by: -1 | 1): void {
  const set = setOf(netOf(project, netId), setId);
  const j = i + by;
  if (!set.names?.[i] || !set.names[j]) return;
  const from = set.names.map((_n, k) => (k === i ? j : k === j ? i : k));
  [set.names[i], set.names[j]] = [set.names[j]!, set.names[i]!];
  delete set.pattern;
  remapOver(set, from);
}

/**
 * A column of tags pasted in (v0.8 E329): a tag a line, blank lines dropped, filling the named set's list from the top;
 * the list is then as long as what's pasted, each row keeping the address typed at its place.
 */
export function pasteNetSetNames(project: Project, netId: string, setId: string, text: string): void {
  const set = setOf(netOf(project, netId), setId);
  const tags = text
    .split(/\r?\n/)
    .map((l) => l.split("\t")[0]!.trim())
    .filter(Boolean);
  if (!tags.length) throw new OpError("Nothing to paste: a tag a line");
  const was = set.names ?? [];
  set.names = tags.map((tag, i) => (was[i]?.address ? { tag, address: was[i]!.address } : { tag }));
  set.count = set.names.length;
  delete set.pattern;
  if (set.over) {
    for (const k of Object.keys(set.over)) if (Number(k) >= set.count) delete set.over[k];
    if (!Object.keys(set.over).length) delete set.over;
  }
}

/** A set's tags, every one, in order (v0.9 E671): counted on from its first, or its list's. */
export const setTagList = (set: NetSet): string[] => tagsOf(set);

/** Tags taken already, but a set's own (v0.9 E671): a plant's, or another set's. */
export function takenTags(project: Project, exceptSet = ""): Set<string> {
  const out = new Set(project.plant.map((x) => x.tag).filter((t): t is string => !!t));
  for (const n of project.networks ?? []) for (const st of n.sets ?? []) if (st.id !== exceptSet) for (const t of tagsOf(st)) out.add(t);
  return out;
}

/** Every set's tag used more than once in the project (v0.8 E329), with the networks it's on. */
export function setTagsTwice(project: Project): { tag: string; nets: string[] }[] {
  const seen = new Map<string, string[]>();
  for (const net of project.networks ?? []) for (const s of net.sets ?? []) for (const t of tagsOf(s)) seen.set(t, [...(seen.get(t) ?? []), net.name]);
  return [...seen].filter(([, nets]) => nets.length > 1).map(([tag, nets]) => ({ tag, nets }));
}

/** Place a group's block on a schematic sheet (v0.8 E295, E299): once, from To draw's *Networked Devices*. */
export function placeSetBlock(project: Project, pageId: string, groupId: string, at: Vec): Element {
  const f = findGroup(project, groupId);
  if (!f) throw new OpError("No such sets");
  const where = blockSheets(project, groupId);
  if (where.length) throw new OpError(`Its block is drawn already, on sheet ${where[0]}`);
  const page = project.pages.find((p) => p.id === pageId);
  if (!page || page.ga) throw new OpError("Networked Devices go on a schematic sheet");
  return addElement(project, pageId, "run", at, { params: blockParams(project, groupId) });
}


// ---------------------------------------------------------------------------
// A set's tags by ranges (v0.9 E671, ruled 28 Dec 2026, 23:58, as on the board), as Duplicate ×n makes its copies'
// (`tagranges.ts`): a tag with its parts in brackets, a range (*[001..050]*, *[01..20/2]*, *[A..D]*) or a list
// (*[N|S]*), each a part of every tag in turn; several, each its own, between semicolons.

/** The tags a set's ranges give, in capitals and hyphens as every tag; or why there are none. At most 2000. */
export function expandTags(pattern: string, most = 2000): { tags: string[]; error?: string } {
  const out: string[] = [];
  for (const seg of pattern.split(/[;\n]/).map((x) => x.trim()).filter(Boolean)) {
    let acc = [""];
    for (const piece of seg.split(/(\[[^\]]*\])/).filter((x) => x !== "")) {
      let opts: string[];
      if (piece.startsWith("[") && piece.endsWith("]")) {
        const inner = piece.slice(1, -1).trim();
        const m = /^([^.]+)\.\.([^/]+)(?:\/(\d+))?$/.exec(inner);
        opts = m ? countValues(m[1]!.trim(), m[2]!.trim(), Number(m[3] ?? 1)) : inner.split(/[|,]/).map((x) => x.trim().toUpperCase()).filter(Boolean);
        if (!opts.length) return { tags: [], error: `Nothing in ${piece}` };
      } else opts = [piece.toUpperCase()];
      const next: string[] = [];
      for (const a of acc)
        for (const o of opts) {
          next.push(a + o);
          if (out.length + next.length > most) return { tags: [], error: `More than ${most} tags` };
        }
      acc = next;
    }
    out.push(...acc.map((t) => tagForm(t)).filter(Boolean));
  }
  return { tags: out };
}

/**
 * Tags as a set says them, read back (E792; `tagRuns`' other way about): *VAV-N-001 to 015*, *VAV-E-001, 003 to 005, 007*,
 * *VAV-S-001 to 019, odd*, several between semicolons; or by ranges in brackets, as they're typed. One tag is itself.
 */
export function tagsSaid(text: string): string[] {
  const out: string[] = [];
  for (const seg of text.split(/[;\n]/).map((x) => x.trim()).filter(Boolean)) {
    if (seg.includes("[")) {
      out.push(...expandTags(seg).tags);
      continue;
    }
    let head = "";
    let last: { from: string; to: string; tail: string; at: number } | undefined;
    for (const part of seg.split(",").map((x) => x.trim()).filter(Boolean)) {
      if (/^(odd|even)$/i.test(part) && last) {
        out.splice(last.at, out.length, ...countValues(last.from, last.to, 2).map((n) => tagForm(`${head}${n}${last!.tail}`)));
        continue;
      }
      const m = /^(.*?)(\d+)([^\d]*?)\s*(?:\bto\b|–|\.\.)\s*(\d+)[^\d]*$/i.exec(part);
      const one = /^(.*?)(\d+)(\D*)$/.exec(part);
      if (!m && !one) {
        out.push(tagForm(part));
        continue;
      }
      const [, h, from, tail] = (m ?? one)!;
      // What follows the first says its number alone; one with words of its own starts again.
      if (h!.trim()) head = h!;
      last = { from: from!, to: m ? m[4]! : from!, tail: tail!, at: out.length };
      out.push(...countValues(last.from, last.to, 1).map((n) => tagForm(`${head}${n}${tail}`)));
    }
  }
  return out.filter(Boolean);
}

/** A set's tags set (E671): counted on from the first where they count by one, else named a row each (v0.8 E329), the addresses typed in its list kept by place. */
function giveTags(set: NetSet, tags: string[]): void {
  set.tagFrom = tags[0]!;
  set.count = tags.length;
  if (tags.every((t, i) => t === tagAt(tags[0]!, i))) delete set.names;
  else set.names = tags.map((tag, i) => ({ tag, ...(set.names?.[i]?.address ? { address: set.names[i]!.address } : {}) }));
  // What was typed over its devices past its new end goes, as *How many* drops it.
  if (set.over) {
    for (const k of Object.keys(set.over)) if (Number(k) >= tags.length) delete set.over[k];
    if (!Object.keys(set.over).length) delete set.over;
  }
}

/**
 * A set's *Tags* typed (E671): ranges give its tags, kept as typed (`pattern`); a plain tag is its first, *How many*
 * counting on from it, as before.
 */
export function setSetPattern(project: Project, netId: string, setId: string, pattern: string): void {
  const set = setOf(netOf(project, netId), setId);
  const p = pattern.trim();
  if (!/[[;]/.test(p)) {
    const v = tagForm(p);
    if (!v) throw new OpError("A set needs its first tag");
    delete set.pattern;
    delete set.names;
    set.tagFrom = v;
    return;
  }
  const { tags, error } = expandTags(p);
  if (error) throw new OpError(error);
  if (!tags.length) throw new OpError("Those ranges give no tags");
  set.pattern = p;
  giveTags(set, tags);
}

/** A set's tags as the Duplicate window gives them (E671, its *Ranges…*): its tags alone, as Duplicate counts tags alone (v0.9 E678). */
export function setSetTags(project: Project, netId: string, setId: string, tags: string[]): void {
  const set = setOf(netOf(project, netId), setId);
  const ts = tags.map((t) => tagForm(t)).filter(Boolean);
  if (!ts.length) throw new OpError("A set has at least one");
  delete set.pattern;
  giveTags(set, ts);
}

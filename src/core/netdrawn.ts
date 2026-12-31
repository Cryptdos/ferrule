/**
 * What the sheets say of the networks (E773, ruled 30 Dec 2026, 16:16 to 16:19: "draft driven design"): every cable
 * drawn between two ports, a box's, a set's block's or the site's uplink's, straight through terminals and from sheet to
 * sheet; which boxes are on a sheet; and a bus's cores crossed. Network shows a thing where it's wired, and says what
 * isn't drawn yet. Read only: nothing here changes the project.
 */
import { projectMemo } from "./elementindex";
import { blockCore, blockSlot, coreSide, RUN_KEYS } from "./cores";
import { columnOf } from "./geometry";
import type { Element, Network, Page, PlantItem, Project } from "./model";
import { requireSymbol, terminalPoint } from "./symbols";
import { terminalId } from "./terminals";

export interface NetEnd {
  /** Whose port: a plant item's id, `run:` and a set group's, or `site:` and its network's. */
  box: string;
  /** Its port: *eth0*, *RS485 1*, *uplink 1*, and the group its terminals are in; its terminal there, and that terminal's name (*A-*). */
  port: string;
  group: string;
  pin: string;
  name: string;
  eth: boolean;
  /** Where it's drawn: its sheet and column, *1-23*, and the element. */
  at: string;
  el: string;
}
export interface NetLink {
  a: NetEnd;
  b: NetEnd;
}
export interface DrawnNets {
  /** Every Ethernet or fibre cable drawn between two ports. */
  cables: NetLink[];
  /** The boxes, blocks and the site's box on a sheet. */
  placed: Set<string>;
  /** The boxes with a port wired at all, by box: its ports. */
  used: Map<string, Set<string>>;
  /** A bus's cores wired across: one's *+* to another's *−*, once for each two ports. */
  crossed: NetLink[];
}

const termPlace = (pg: Page, el: Element, t: string): string => `${pg.number}-${columnOf((terminalPoint(el, t) ?? el.pos)[0])}`;

export const drawnNets = (project: Project): DrawnNets => projectMemo(project, project, "drawnNets", () => read(project));

const key = (el: string, t: string) => `${el}\u0000${t}`;
/** Everything wired together on the schematic sheets, straight through terminals and from sheet to sheet by links: which lot a terminal is in. */
export function wiredLots(project: Project): { lot: (el: string, t: string) => string; join: (a: string, b: string) => void } {
  const up = new Map<string, string>();
  const find = (x: string): string => {
    let r = x;
    while (up.get(r) !== undefined && up.get(r) !== r) r = up.get(r)!;
    up.set(x, r);
    return r;
  };
  const join = (a: string, b: string) => void up.set(find(a), find(b));
  for (const pg of project.pages) {
    if (pg.ga) continue;
    for (const s of pg.segments) join(key(...s.from), key(...s.to));
    for (const el of pg.elements) {
      if (el.symbol === "link") for (const o of el.links) join(key(el.id, "1"), key(o, "1"));
      else if (el.symbol !== "plant-view" && el.symbol !== "sitelan" && el.symbol !== "run")
        for (const g of requireSymbol(el.symbol).bridged?.(el, project) ?? []) for (const t of g.slice(1)) join(key(el.id, g[0]!), key(el.id, t));
    }
  }
  return { lot: (el, t) => find(key(el, t)), join };
}

function read(project: Project): DrawnNets {
  const { lot: lotOf, join } = wiredLots(project);
  const find = (k: string) => lotOf(...(k.split("\u0000") as [string, string]));
  const plant = new Map(project.plant.map((p) => [p.id, p]));
  const ends = new Map<string, NetEnd>();
  const placed = new Set<string>();
  const wired = new Set<string>();
  project.pages.forEach((pg) => {
    if (pg.ga) return;
    for (const s of pg.segments) {
      wired.add(key(...s.from));
      wired.add(key(...s.to));
    }
    for (const el of pg.elements) {
      if (el.symbol === "plant-view") {
        const it = plant.get(String(el.params.plant));
        if (!it) continue;
        placed.add(it.id);
        for (const t of String(el.params.show ?? "").split(",").filter(Boolean)) {
          const g = it.pins?.[t];
          const eth = g?.shownAs === "ethernet" || g?.shownAs === "fibre";
          if (!g || !(eth || g.port)) continue;
          ends.set(key(el.id, t), { box: it.id, port: eth ? portName(it, t) : (g.group ?? ""), group: g.group ?? "", pin: t, name: terminalId(it, t), eth, at: termPlace(pg, el, t), el: el.id });
        }
        continue;
      }
      if (el.symbol === "sitelan") {
        placed.add(`site:${el.params.net}`);
        for (let i = 1; i <= Number(el.params.up ?? 1); i++) ends.set(key(el.id, `U${i}`), { box: `site:${el.params.net}`, port: `uplink ${i}`, group: "", pin: `U${i}`, name: "", eth: true, at: termPlace(pg, el, `U${i}`), el: el.id });
        continue;
      }
      if (el.symbol === "run") {
        placed.add(`run:${el.params.run}`);
        const lan = el.params.lan === true;
        for (const k of lan ? ["E"] : RUN_KEYS)
          for (const side of ["O", "R"]) {
            // Its screen goes to an earth (E771), so it isn't one of the bus's own ways.
            if (!lan && blockSlot(el.params, side + k) === 3) continue;
            ends.set(key(el.id, side + k), { box: `run:${el.params.run}`, port: side === "O" ? "OUT" : "RETURN", group: "", pin: side + k, name: lan ? "" : blockCore(el.params, side + k), eth: lan, at: termPlace(pg, el, side + k), el: el.id });
          }
      }
    }
  });
  // A port drawn in two views is one port.
  const first = new Map<string, string>();
  for (const [k, e] of ends) {
    const id = `${e.box}\u0000${e.pin}`;
    if (first.has(id)) join(k, first.get(id)!);
    else first.set(id, k);
  }
  const lots = new Map<string, NetEnd[]>();
  const used = new Map<string, Set<string>>();
  for (const [k, e] of ends) {
    if (!wired.has(k)) continue;
    used.set(e.box, (used.get(e.box) ?? new Set()).add(e.port));
    const r = find(k);
    const lot = lots.get(r) ?? [];
    if (!lot.some((x) => x.box === e.box && x.pin === e.pin)) lot.push(e);
    lots.set(r, lot);
  }
  const cables: NetLink[] = [];
  const crossed: NetLink[] = [];
  const said = new Set<string>();
  for (const lot of lots.values()) {
    const eth = lot.filter((e) => e.eth);
    for (let i = 1; i < eth.length; i++) cables.push({ a: eth[i - 1]!, b: eth[i]! });
    const bus = lot.filter((e) => !e.eth).map((e) => ({ e, side: coreSide(e.name) })).filter((x) => x.side);
    const odd = bus.find((x) => x.side !== bus[0]!.side);
    if (!odd) continue;
    const [a, b] = [bus[0]!.e, odd.e];
    const pair = [`${a.box}|${a.port}`, `${b.box}|${b.port}`].sort().join(">");
    if (!said.has(pair)) (said.add(pair), crossed.push({ a, b }));
  }
  return { cables, placed, used, crossed };
}
/** Whether an end's port is one another LAN leaves from: that LAN's, not the one its box is on. */
const leaves = (project: Project, e: NetEnd, except: string) => (project.networks ?? []).some((n) => n.kind === "lan" && n.id !== except && n.port?.plant === e.box && n.port.group === e.group);

/**
 * The boxes a LAN's cables reach, from the site's uplinks and the controller on it, or from the port it leaves from, on
 * through patch points, switches and any box with ports to spare, but never by a port another LAN leaves from.
 */
export function lanReach(project: Project, net: Network, host?: PlantItem): Set<string> {
  const { cables } = drawnNets(project);
  const reach = new Set<string>();
  if (!cables.length) return reach;
  const owner = net.port?.plant;
  const queue = net.sitsOn ? [`site:${net.id}`, ...(host ? [host.id] : [])] : owner ? [owner] : [];
  const seen = new Set(queue);
  while (queue.length) {
    const box = queue.shift()!;
    for (const c of cables)
      for (const [mine, other] of [[c.a, c.b], [c.b, c.a]] as const) {
        if (mine.box !== box || seen.has(other.box)) continue;
        if (box === owner && !net.sitsOn ? mine.group !== net.port!.group : leaves(project, mine, net.id)) continue;
        seen.add(other.box);
        reach.add(other.box);
        queue.push(other.box);
      }
  }
  return reach;
}
/** A socket's own name, as its box has it: *eth0*, *ETH1*. */
export const portName = (it: PlantItem, t: string): string => it.pins?.[t]?.id || it.ports?.find((p) => p.key === t || p.name === it.pins?.[t]?.group)?.name || it.pins?.[t]?.group || t;

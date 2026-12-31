/**
 * The network's *Draft*, drawn from the concept (v0.9 E666, ruled 29 Dec 2026, 01:01, as on the network board, with E660
 * and E644 it takes over): what the concept holds, as the network sheet prints it, read only, a sheet at a time.
 *
 * - An outline from the site's cloud (or the controller): each box (the controller and network equipment double-lined,
 *   the kit in the panel) with what's plugged into it under it, each off its trunk, its ports counted (*12 of 18 ports*,
 *   E668); a network off a box hangs from it by a dashed line, its words a line of their own (its interface's kind, its
 *   name, its protocol and, on a bus, its load: *RS-485 · MS/TP 3 · BACnet MS/TP · 5.5 of 32 UL*), what's on it under
 *   them. No address (R58).
 * - A bus is a chain: its devices dropped off a heavy cable, stopped with a bar after its last; a LAN's lines are thin.
 * - Devices plugged one into the next are drawn in series, the chain said at its first (*chain · 6 of 20*); closed back
 *   by RSTP, bracketed (*RSTP ring · 4 of 50*), E677 B.
 * - Rows flow down a column and on to the next across the sheet, then to the next sheet: never a box cut, a column
 *   continued from another headed by what it's continued from (*… Floor switch, continued*), each sheet marked *1 of 3*
 *   where there's more than one. Comms on no network wrap at its foot (E660).
 *
 * Every line, box and word of a network carries its id (`net`), so the view lights it.
 */
import { withElementIndex } from "./elementindex";
import { lineUnits, textUnits } from "./geometry";
import type { NetSet, Network, PlantItem, Project } from "./model";
import { plantLabel } from "./model";
import type { Prim } from "./symbols";
import { textWidth } from "./textwidth";
import { busLoads, controllerHost, hungNets, kindCounts, lanTree, netsOffBox, type PlugNode } from "./nettopo";
import { portShown } from "./network";
import { networkMembers } from "./addresses";
import { setWhat } from "./runs";
import { controllerTag } from "./modules";
import { NET_SHEET_H } from "./networkdraw";

const DETAIL = textUnits("detail");
const NOTE = textUnits("note");
const THIN = lineUnits("thin");
/** A bus's cable: heavier than a LAN's lines, so a chain never reads as a star. */
const CABLE = lineUnits("thick");
const PAD = 1.2;
/** Each level in by this. */
const IND = 4;
/** A trunk this far in from its box's left. */
const TR = 1.6;
const COLGAP = 5;
const BOX_MAX = 36;
const TOP = 4;
/** A continued column's head. */
const CTX = 2.6;
/** Room at a column's foot for where it carries on. */
const FOOT = 2.2;
const ONE_H = 3.6;
const TWO_H = 5.5;
const GAP = 1.6;
const LABEL_BAND = 3.4;

type Style = "thin" | "cable";
interface Row {
  level: number;
  kind: "box" | "set" | "label" | "text";
  top: string;
  sub: string;
  double?: boolean;
  net?: string;
  /** How it hangs from what's over it: plugged in, a network off a box (dashed), dropped off a bus, in series with the row before (a chain). */
  elbow: "plug" | "off" | "drop" | "series" | "none";
  /** Its parent's trunk: a LAN's thin line, a bus's cable. */
  trunk: Style;
  last: boolean;
  /** For each level over its parent's: whether that trunk goes on past it, and how it's drawn. */
  conts: { cont: boolean; style: Style }[];
  /** What hangs from it, and its trunk's look. */
  kids: Style | "";
  /** The next row is in series with it, a chain. */
  seriesNext?: boolean;
  /** Words right of its box: a chain's or a set's count. */
  note?: string;
  noteShort?: boolean;
  /** In a ring closed by RSTP: its bracket's place right of the box's left, where it starts and ends, its words at its first. */
  ring?: { x: number; first: boolean; last: boolean; words: string; short: boolean };
  /** What it hangs from, named, for a column continued. */
  ctx: string;
  /** Kept with the next row: a box over its first, a network's words over what's on it. */
  keepNext: boolean;
}

const ln = (net: string | undefined, style: Style | "dash", ...pts: [number, number][]): Prim => ({ t: "line", pts, w: style === "cable" ? CABLE : THIN, ...(style === "dash" ? { dash: true } : {}), ...(net ? { net } : {}) });
const rect = (x: number, y: number, w: number, h: number, net: string | undefined): Prim => ln(net, "thin", [x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]);
const tx = (x: number, y: number, s: string, size: number, anchor: "start" | "middle" | "end", net: string | undefined, more: { bold?: boolean; italic?: boolean } = {}): Prim => ({
  t: "text",
  at: [x, y],
  text: s,
  size,
  anchor,
  role: "label",
  ...(more.bold ? { bold: true } : {}),
  ...(more.italic ? { italic: true } : {}),
  ...(net ? { net } : {}),
});
/** Words cut to a width with an ellipsis, so no box runs past what it's given. */
const clip = (s: string, size: number, max: number): string => {
  if (textWidth(s, size) <= max) return s;
  let t = s;
  while (t.length > 1 && textWidth(`${t}…`, size) > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
};
/** A tag once it's given (v0.9 E672): none while it's *U?*. */
const tagOf = (it: PlantItem): string => {
  const t = plantLabel(it);
  return t && !t.endsWith("?") ? t : "";
};
/** Its name first (v0.9 E672), its tag standing in where it has none. */
const nameOf = (it: PlantItem): string => it.description || plantLabel(it);

/** Its tag under its name; none where its tag is its name already, a device with no description (the board's said it twice). */
const tagUnder = (it: PlantItem): string => (it.description ? tagOf(it) : "");

const boxW = (r: Row): number => Math.max(12, textWidth(r.top, NOTE) + 2 * PAD, r.sub ? textWidth(r.sub, DETAIL) + 2 * PAD : 0) + (r.kind === "set" ? 0.8 : 0);
const boxH = (r: Row): number => (r.sub ? TWO_H : ONE_H);
const band = (r: Row): number => (r.kind === "label" || r.kind === "text" ? LABEL_BAND : boxH(r) + (r.kind === "set" ? 0.8 : 0) + GAP);
const rowW = (r: Row): number => {
  const x = r.level * IND;
  if (r.kind === "label") return x + textWidth(r.top, DETAIL) + 2 * PAD;
  if (r.kind === "text") return x + textWidth(r.top, DETAIL) + 1;
  let w = x + boxW(r);
  if (r.note) w += 1.2 + textWidth(r.note, DETAIL);
  if (r.ring) w = Math.max(w, x + r.ring.x + 1.4 + (r.ring.first ? textWidth(r.ring.words, DETAIL) : 0));
  return w;
};

interface Ctx {
  project: Project;
  rows: Row[];
  seen: Set<string>;
}

/** The controller by its name and its tag once it's given. */
const ctrlName = (project: Project): { top: string; tag: string } => {
  const c = project.controllers?.[0];
  const tag = c ? controllerTag(project, c) : "";
  return { top: c?.description?.trim() || "Controller", tag: tag && !tag.endsWith("?") ? tag : "" };
};

/** Its ports as its counter says them (E668): *12 of 18 ports*, a ring's two among them. */
function portsSaid(project: Project, it: PlantItem, k: PlugNode): string {
  const ks = kindCounts(project, it, k);
  const used = ks.reduce((a, x) => a + x.used, 0);
  const total = ks.reduce((a, x) => a + x.total, 0);
  return total > 1 ? `${used} of ${total} ports` : "";
}

/** A child of a row: what to add, and how it hangs. */
type Kid = { kind: "plug"; node: PlugNode; net: Network } | { kind: "net"; net: Network } | { kind: "member"; it: PlantItem; net: Network } | { kind: "set"; set: NetSet; net: Network };

/** Rows for kids under a parent: at `level`, off its trunk `trunk`, the levels over it `conts`. */
function addKids(cx: Ctx, kids: Kid[], level: number, trunk: Style, conts: Row["conts"], parent: string): void {
  for (let i = 0; i < kids.length; i++) {
    const k = kids[i]!;
    const last = i === kids.length - 1;
    if (k.kind === "net") addNet(cx, k.net, level, last, conts, trunk, parent);
    else if (k.kind === "set") cx.rows.push(setRow(k.set, k.net.id, level, trunk === "cable" ? "drop" : "plug", trunk, last, conts, parent));
    else if (k.kind === "member") {
      const it = k.it;
      const off = netsOffBox(cx.project, it, k.net.id).filter((x) => !cx.seen.has(x.id));
      cx.rows.push({ level, kind: "box", top: clip(nameOf(it), NOTE, BOX_MAX), sub: clip(tagUnder(it), DETAIL, BOX_MAX), double: !!it.equipment, net: k.net.id, elbow: "drop", trunk, last, conts, kids: off.length ? "thin" : "", ctx: parent, keepNext: off.length > 0 });
      if (off.length) addKids(cx, off.map((x) => ({ kind: "net" as const, net: x })), level + 1, "thin", [...conts, { cont: !last, style: trunk }], nameOf(it));
    } else addPlug(cx, k.node, k.net, level, trunk, last, conts, parent);
  }
}

/** A thing on a LAN's tree: its row, what's plugged into it and the networks off it under it; a chain in series. */
function addPlug(cx: Ctx, k: PlugNode, net: Network, level: number, trunk: Style, last: boolean, conts: Row["conts"], parent: string): void {
  if (k.kind === "set") {
    cx.rows.push(setRow(k.set, net.id, level, "plug", trunk, last, conts, parent, k));
    return;
  }
  // A chain: this and each one plugged into the one before, in series at this level (E677 B).
  const run: (PlugNode & { kind: "box" | "dev" })[] = [k];
  if (k.chain) {
    let c: PlugNode = k;
    while (run.length < k.chain && c.kind === "box" && c.kids.length === 1 && c.kids[0]!.kind !== "set") {
      c = c.kids[0]!;
      run.push(c as PlugNode & { kind: "box" | "dev" });
    }
  }
  const ringX = k.ring ? Math.max(...run.map((r) => boxW(plugRowOf(cx, r, net, level, "plug", trunk, true, conts, parent)))) + 1.4 : 0;
  run.forEach((r, j) => {
    const isLast = j === run.length - 1;
    const row = plugRowOf(cx, r, net, level, j === 0 ? "plug" : "series", trunk, last, conts, parent);
    if (!isLast) row.seriesNext = true;
    // A chain's count beside its first; a ring's bracket says its own, so a ring has none.
    if (j === 0 && k.chain && !k.ring) {
      row.note = `chain · ${k.chain}${k.chainMost ? ` of ${k.chainMost}` : ""}`;
      row.noteShort = !!k.chainMost && k.chain > k.chainMost;
    }
    if (k.ring) row.ring = { x: ringX, first: j === 0, last: isLast, words: `RSTP ring · ${k.ring.n}${k.ring.most ? ` of ${k.ring.most}` : ""}`, short: !!k.ring.most && k.ring.n > k.ring.most };
    // What's plugged into it and the networks off it, under it, but for the next in the chain.
    const kids: Kid[] = [
      ...(r.kind === "box" ? r.kids.filter((c) => isLast || c !== run[j + 1]).map((c) => ({ kind: "plug" as const, node: c, net })) : []),
      ...r.nets.filter((n) => !cx.seen.has(n.id)).map((n) => ({ kind: "net" as const, net: n })),
    ];
    row.kids = kids.length ? "thin" : "";
    row.keepNext = kids.length > 0 || !isLast;
    cx.rows.push(row);
    if (kids.length) addKids(cx, kids, level + 1, "thin", [...conts, { cont: !last, style: trunk }], r.kind === "box" && r.ctrl ? ctrlName(cx.project).top : nameOf(r.item));
  });
}

function plugRowOf(cx: Ctx, r: PlugNode & { kind: "box" | "dev" }, net: Network, level: number, elbow: Row["elbow"], trunk: Style, last: boolean, conts: Row["conts"], parent: string): Row {
  const it = r.item;
  const ports = r.kind === "box" ? portsSaid(cx.project, it, r) : "";
  if (r.kind === "box" && r.ctrl) {
    const n = ctrlName(cx.project);
    return { level, kind: "box", top: clip(n.top, NOTE, BOX_MAX), sub: clip([n.tag, ports].filter(Boolean).join(" · "), DETAIL, BOX_MAX), double: true, net: net.id, elbow, trunk, last, conts, kids: "", ctx: parent, keepNext: false };
  }
  return { level, kind: "box", top: clip(nameOf(it), NOTE, BOX_MAX), sub: clip([tagUnder(it), ports].filter(Boolean).join(" · "), DETAIL, BOX_MAX), double: !!it.equipment, net: net.id, elbow, trunk, last, conts, kids: "", ctx: parent, keepNext: false };
}

/** A set: a stacked box, its count and kind, its tags (v0.8 E295); daisy-chained or a ring, said beside it. */
function setRow(st: NetSet, net: string, level: number, elbow: Row["elbow"], trunk: Style, last: boolean, conts: Row["conts"], parent: string, k?: PlugNode): Row {
  const tags = st.names?.length ? `${st.names[0]!.tag} to ${st.names[st.names.length - 1]!.tag}` : st.count > 1 ? `${st.tagFrom} on` : st.tagFrom;
  const row: Row = { level, kind: "set", top: clip(`${st.count} × ${setWhat(st)}`, NOTE, BOX_MAX), sub: clip(tags, DETAIL, BOX_MAX), net, elbow, trunk, last, conts, kids: "", ctx: parent, keepNext: false };
  if (k && k.kind === "set" && k.chain) {
    row.note = k.ring ? `RSTP ring · ${k.ring.n}${k.ring.most ? ` of ${k.ring.most}` : ""}` : `chain · ${k.chain}${k.chainMost ? ` of ${k.chainMost}` : ""}`;
    row.noteShort = k.ring ? !!k.ring.most && k.ring.n > k.ring.most : !!k.chainMost && k.chain > k.chainMost;
  }
  return row;
}

/** A network: its words, then what's on it: a LAN of its own's tree, a bus's devices off its cable. */
function addNet(cx: Ctx, n: Network, level: number, last: boolean, conts: Row["conts"], trunk: Style, parent: string): void {
  cx.seen.add(n.id);
  // Hung under its box by its interface's kind (E644, taken over by E666): no address.
  const from = n.port ? portShown(cx.project, n) : "";
  const words = [from, n.name, n.protocol || (n.kind === "lan" ? "plain Ethernet" : "")].filter(Boolean).join(" · ");
  const below: Row["conts"] = [...conts, { cont: !last, style: trunk }];
  if (n.kind === "lan") {
    const lt = lanTree(cx.project, n);
    const flag = lt.said.length || lt.short.length ? "  (!)" : "";
    cx.rows.push({ level, kind: "label", top: clip(`${words}${flag}`, DETAIL, 120), sub: "", net: n.id, elbow: level ? "off" : "none", trunk, last, conts, kids: lt.top.length ? "thin" : "", ctx: parent, keepNext: lt.top.length > 0 });
    addKids(cx, lt.top.map((k) => ({ kind: "plug" as const, node: k, net: n })), level + 1, "thin", below, n.name);
    return;
  }
  const ld = busLoads(cx.project, n);
  const leaving = n.port?.plant;
  const ms = networkMembers(cx.project, n).filter((m) => !m.host && m.item.id !== leaving && !m.item.module);
  const kids: Kid[] = [...ms.map((m) => ({ kind: "member" as const, it: m.item, net: n })), ...(n.sets ?? []).map((st) => ({ kind: "set" as const, set: st, net: n }))];
  cx.rows.push({ level, kind: "label", top: clip(`${words}${ld ? ` · ${ld.said}` : ""}${ld?.over ? "  (!)" : ""}`, DETAIL, 120), sub: "", net: n.id, elbow: level ? "off" : "none", trunk, last, conts, kids: kids.length ? "cable" : "", ctx: parent, keepNext: kids.length > 0 });
  addKids(cx, kids, level + 1, "cable", below, n.name);
}

/** One row drawn at a column's left `x0`, its band's top `yb`. */
function drawRow(r: Row, x0: number, yb: number, out: Prim[]): void {
  const net = r.net;
  const bnd = band(r);
  const bx = x0 + r.level * IND;
  const isText = r.kind === "label" || r.kind === "text";
  const h = isText ? LABEL_BAND - 0.6 : boxH(r);
  const my = isText ? yb + 1.5 : yb + h / 2;
  // The trunks of what's over it that go on past it, through its band, so a line runs unbroken from a box to its last
  // child whatever's drawn between (the user's QA of the board's Draft, 15:52: lines that didn't join). `conts[a]` is
  // whether its ancestor at level a has more after it: the trunk that ancestor hangs from, at x(a − 1).
  r.conts.forEach((c, a) => {
    if (a >= 1 && a <= r.level - 1 && c.cont) out.push(ln(undefined, c.style, [x0 + (a - 1) * IND + TR, yb], [x0 + (a - 1) * IND + TR, yb + bnd]));
  });
  if (r.level >= 1 && r.elbow !== "none") {
    const tx0 = x0 + (r.level - 1) * IND + TR;
    if (r.elbow === "series") {
      if (!r.last) out.push(ln(net, r.trunk, [tx0, yb], [tx0, yb + bnd]));
    } else {
      out.push(ln(net, r.trunk, [tx0, yb], [tx0, r.last ? my : yb + bnd]));
      out.push(ln(net, r.elbow === "off" ? "dash" : "thin", [tx0, my], [bx, my]));
      // A bus's cable stopped with a bar after its last.
      if (r.last && r.trunk === "cable") out.push(ln(net, "cable", [tx0, my], [tx0, my + 1]), ln(net, "cable", [tx0 - 0.8, my + 1], [tx0 + 0.8, my + 1]));
    }
  }
  if (r.kind === "label") {
    // A network's words in a frame of its own (15:55: a new style), so a network reads apart from what's on it; what's
    // on it hangs from the frame's foot.
    out.push(rect(bx, yb + 0.25, textWidth(r.top, DETAIL) + 2 * PAD, LABEL_BAND - 0.85, net));
    out.push(tx(bx + PAD, yb + 2.15, r.top, DETAIL, "start", net, { bold: true }));
    if (r.kids) out.push(ln(net, r.kids === "cable" ? "cable" : "thin", [bx + TR, yb + LABEL_BAND - 0.6], [bx + TR, yb + bnd]));
    return;
  }
  if (isText) {
    out.push(tx(bx, yb + 2.2, r.top, DETAIL, "start", net));
    return;
  }
  const w = boxW(r) - (r.kind === "set" ? 0.8 : 0);
  if (r.kind === "set") out.push(ln(net, "thin", [bx + w, yb + 0.8], [bx + w + 0.8, yb + 0.8], [bx + w + 0.8, yb + h + 0.8], [bx + 0.8, yb + h + 0.8], [bx + 0.8, yb + h]));
  out.push(rect(bx, yb, w, h, net));
  if (r.double) out.push(rect(bx + 0.35, yb + 0.35, w - 0.7, h - 0.7, net));
  const ty = yb + 0.6 + NOTE * 0.75;
  out.push(tx(bx + w / 2, ty, r.top, NOTE, "middle", net, { bold: !!r.double }));
  if (r.sub) out.push(tx(bx + w / 2, ty + 1.9, r.sub, DETAIL, "middle", net));
  if (r.note) out.push(tx(bx + boxW(r) + 1.2, my + DETAIL * 0.35, r.note, DETAIL, "start", net, { bold: !!r.noteShort }));
  // In a chain, the next plugged into this one: a line from its foot to the next's top (E677 B).
  if (r.seriesNext) out.push(ln(net, "thin", [bx + TR, yb + h], [bx + TR, yb + bnd]));
  else if (r.kids) out.push(ln(net, r.kids === "cable" ? "cable" : "thin", [bx + TR, yb + h + (r.kind === "set" ? 0.8 : 0)], [bx + TR, yb + bnd]));
  if (r.ring) {
    const rx = bx + r.ring.x;
    const top = r.ring.first ? my : yb;
    const foot = r.ring.last ? my : yb + bnd;
    out.push(ln(net, "dash", [rx, top], [rx, foot]));
    if (r.ring.first) out.push(ln(net, "dash", [rx - 1.2, my], [rx, my]), tx(rx + 1.2, my + DETAIL * 0.35, r.ring.words, DETAIL, "start", net, { bold: true }));
    if (r.ring.last) out.push(ln(net, "dash", [rx - 1.2, my], [rx, my]));
  }
}

/** The Draft as drawn: its prims, its width and height, and how many sheets it takes. */
export interface DraftDrawing {
  prims: Prim[];
  w: number;
  h: number;
  parts: number;
}

/** The comms on no network (E660): a plant that connects by comms that no network has, by its tag or its name. */
export function looseComms(project: Project): PlantItem[] {
  const nets = project.networks ?? [];
  return project.plant.filter((p) => !p.module && !p.equipment && (p.connects === "comms" || p.connects === "both") && !p.network && !nets.some((n) => networkMembers(project, n).some((m) => m.item.id === p.id)));
}

/** The rows, top to bottom: the site's LAN (or the controller) and what's under it, networks off nothing after. */
function draftRows(project: Project, width: number): Row[] {
  const cx: Ctx = { project, rows: [], seen: new Set() };
  const nets = project.networks ?? [];
  const site = nets.find((n) => n.sitsOn);
  const host = controllerHost(project);
  if (site) {
    cx.seen.add(site.id);
    const lt = lanTree(project, site);
    cx.rows.push({ level: 0, kind: "box", top: site.name, sub: `beyond the panel · ${lt.uplinks} uplink${lt.uplinks === 1 ? "" : "s"}, ${lt.links} used`, net: site.id, elbow: "none", trunk: "thin", last: true, conts: [], kids: lt.top.length ? "thin" : "", ctx: "", keepNext: lt.top.length > 0 });
    addKids(cx, lt.top.map((k) => ({ kind: "plug" as const, node: k, net: site })), 1, "thin", [{ cont: false, style: "thin" }], site.name);
  } else if (host) {
    const n = ctrlName(project);
    const off = netsOffBox(project, host);
    cx.rows.push({ level: 0, kind: "box", top: n.top, sub: n.tag, double: true, elbow: "none", trunk: "thin", last: true, conts: [], kids: off.length ? "thin" : "", ctx: "", keepNext: off.length > 0 });
    addKids(cx, off.map((x) => ({ kind: "net" as const, net: x })), 1, "thin", [{ cont: false, style: "thin" }], n.top);
  }
  const hung = hungNets(project);
  for (const n of nets) if (!n.sitsOn && !hung.has(n.id) && !cx.seen.has(n.id)) addNet(cx, n, 0, true, [], "thin", "");
  // Comms on no network, wrapped to a column's width (E660).
  const loose = looseComms(project);
  if (loose.length) {
    let cur = "Comms, on no network: ";
    const lines: string[] = [];
    for (const name of loose.map((p) => tagOf(p) || p.description)) {
      const fresh = cur.endsWith(": ") || cur === "";
      if (!fresh && textWidth(`${cur}, ${name}`, DETAIL) > Math.min(width, 70)) {
        lines.push(`${cur},`);
        cur = name;
      } else cur = fresh ? `${cur}${name}` : `${cur}, ${name}`;
    }
    lines.push(cur);
    for (const l of lines) cx.rows.push({ level: 0, kind: "text", top: l, sub: "", elbow: "none", trunk: "thin", last: true, conts: [], kids: "", ctx: "", keepNext: false });
  }
  return cx.rows;
}

/**
 * The Draft, a sheet at a time: rows down a column, columns along the sheet, then the next sheet. `part` 1 on is that
 * sheet alone (the network sheet's); 0 (the Network view's) is every sheet, one under the other, each in a dashed outline
 * and marked where there's more than one.
 */
export function draftDiagram(project: Project, width = 146, opts: { height?: number; part?: number } = {}): DraftDrawing {
  const height = opts.height ?? NET_SHEET_H;
  // What it reads of the drawing (which box a cable reaches, a network's devices) is worked out once, not once a row.
  const rows = withElementIndex(project, () => draftRows(project, width));
  const sheets: { prims: Prim[]; w: number; h: number }[] = [];
  let sheet: Prim[] = [];
  let sx = 0;
  let sw = 0;
  let sh = 0;
  let i = 0;
  while (i < rows.length) {
    const head = rows[i]!.level > 0 ? CTX : 0;
    let y = TOP + head;
    let j = i;
    while (j < rows.length && (j === i || y + band(rows[j]!) <= height - FOOT)) y += band(rows[j++]!);
    // A network whole in one column where it fits one (15:55): one that would run on past this column starts the next.
    for (let k = i + 1; k < j; k++) {
      if (rows[k]!.kind !== "label") continue;
      let m = k + 1;
      while (m < rows.length && rows[m]!.level > rows[k]!.level) m++;
      if (m <= j) continue;
      const tall = rows.slice(k, m).reduce((a, r) => a + band(r), 0);
      if (tall <= height - TOP - CTX - FOOT) {
        j = k;
        break;
      }
    }
    // Never a box left at a column's foot with what hangs from it at the next's top.
    while (j - 1 > i && j < rows.length && rows[j - 1]!.keepNext) j--;
    const ctxWords = head ? `… ${rows[i]!.ctx}, continued` : "";
    const colW = Math.max(...rows.slice(i, j).map(rowW), head ? textWidth(ctxWords, DETAIL) : 0);
    if (sx > 0 && sx + colW > width) {
      sheets.push({ prims: sheet, w: sw, h: sh });
      sheet = [];
      sx = 0;
      sw = 0;
      sh = 0;
    }
    let yb = TOP + head;
    if (head) sheet.push(tx(sx, TOP + 1.6, ctxWords, DETAIL, "start", undefined, { italic: true }));
    for (let k = i; k < j; k++) {
      drawRow(rows[k]!, sx, yb, sheet);
      yb += band(rows[k]!);
    }
    // Where what it holds goes on into the next column, said at its foot, as the next says what it's continued from.
    if (j < rows.length && rows[j]!.level > 0) sheet.push(tx(sx, Math.min(yb + 1.6, height - 0.4), `${rows[j]!.ctx}, continued in the next column ›`, DETAIL, "start", undefined, { italic: true }));
    sw = Math.max(sw, sx + colW);
    sh = Math.max(sh, yb);
    sx += colW + COLGAP;
    i = j;
  }
  if (sheet.length) sheets.push({ prims: sheet, w: sw, h: sh });
  const n = sheets.length;
  // Each sheet marked where there's more than one, at its right, as the old drawing's were.
  if (n > 1) sheets.forEach((s, k) => s.prims.push(tx(width - 1, 2.6, `${k + 1} of ${n}`, NOTE, "end", undefined)));
  if (opts.part && opts.part >= 1) {
    const s = sheets[Math.min(opts.part, n) - 1];
    return { prims: s?.prims ?? [], w: n > 1 ? width : Math.max(s?.w ?? 40, 40), h: height, parts: Math.max(n, 1) };
  }
  const prims: Prim[] = [];
  sheets.forEach((s, k) => {
    const dy = k * (height + 8);
    // Where each sheet is, on the view alone: a dashed outline.
    if (n > 1) prims.push(ln(undefined, "dash", [-1, dy - 1], [width + 1, dy - 1], [width + 1, dy + height + 1], [-1, dy + height + 1], [-1, dy - 1]));
    for (const p of s.prims) prims.push(shift(p, dy));
  });
  // One sheet's view as tall as what's on it; more, each a whole sheet, so they read as pages.
  return { prims, w: n > 1 ? width : Math.max(sheets[0]?.w ?? 40, 40), h: n > 1 ? n * height + (n - 1) * 8 : Math.max((sheets[0]?.h ?? 8) + 1, 10), parts: Math.max(n, 1) };
}

/** A prim moved down by dy. */
function shift(p: Prim, dy: number): Prim {
  if (!dy) return p;
  if (p.t === "line") return { ...p, pts: p.pts.map(([x, y]) => [x, y + dy] as [number, number]) };
  if (p.t === "text") return { ...p, at: [p.at[0], p.at[1] + dy] as [number, number] };
  return p;
}

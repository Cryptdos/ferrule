/**
 * The network drawing (design-v0.4 §7), pure: laid out in sheet units from
 * the data, for the Network view and the network sheet alike. Kept apart
 * from the network ops so the symbols can draw it without importing them.
 */
import { lineUnits, textUnits } from "./geometry";
import type { Network } from "./model";
import type { Prim } from "./symbols";
import { textWidth } from "./textwidth";

export interface NetworkData {
  /** The controller's tag and description, if there is one. */
  controller?: { tag: string; description: string };
  lans: NetworkRun[];
  buses: NetworkRun[];
  /** Comms plant on no network. */
  loose: string[];
}

/** A network as drawn: its devices' tags, each one's address under it where it has one (v0.7 E22), and its settings in its heading. */
export interface NetworkRun {
  net: Network;
  devices: string[];
  /** Each device's address, by place in `devices`; empty where it has none. */
  addresses?: string[];
  /** Its settings as one line ("19200 8E1"). */
  settings?: string;
  port?: string;
  /**
   * The network switches its wires pass through (v0.8 E293): each a box with its tag and description, joined to the
   * controller (`via` -1) or to the switch it hangs from (an index into this list). Not among its devices.
   */
  switches?: { tag: string; description: string; via: number }[];
  /** Each device's switch, by place in `devices`: an index into `switches`, or -1 straight off the controller. */
  via?: number[];
}

const TAG = textUnits("tag");
const DETAIL = textUnits("detail");
const NOTE = textUnits("note");
const THIN = lineUnits("thin");
const BOX_H_PLAIN = 3.6;
const BOX_H_ADDRESSED = 5.2;
const GAP = 1.6;
/** Device boxes per row on a LAN, and rows before the rest are counted. */
const PER_ROW = 4;
const ROWS = 4;
/** Devices drawn on a bus before the rest are counted. */
const BUS_MAX = 8;

const box = (x: number, y: number, w: number, h: number, dash = false): Prim => ({
  t: "line",
  pts: [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
    [x, y],
  ],
  ...(dash ? { dash: true } : {}),
});
const line = (...pts: [number, number][]): Prim => ({ t: "line", pts, w: THIN });
const txt = (x: number, y: number, s: string, size = TAG, anchor: "start" | "middle" | "end" = "middle", bold = false): Prim => ({
  t: "text",
  at: [x, y],
  text: s,
  size,
  anchor,
  role: "label",
  ...(bold ? { bold: true } : {}),
});

/** "… FCU-17 to FCU-19 (3 more)". */
const rest = (tags: string[]) => (tags.length === 1 ? `… and ${tags[0]}` : `… ${tags[0]} to ${tags[tags.length - 1]} (${tags.length} more)`);

/**
 * The network drawing, in sheet units from (0, 0): the controller at the top
 * left, each LAN a trunk off it to its right with its devices along it and any
 * network switch a box of its own (v0.8 E293), each bus a daisy chain from the
 * controller along the bottom.
 */
export function networkDiagram(d: NetworkData, width = 150): { prims: Prim[]; w: number; h: number } {
  const prims: Prim[] = [];
  const runs = [...d.lans, ...d.buses];
  // With an address under a tag (v0.7 E22), every box is deep enough for it; with none, as before.
  const addressed = runs.some((n) => n.addresses?.some(Boolean));
  const BOX_H = addressed ? BOX_H_ADDRESSED : BOX_H_PLAIN;
  const devW = Math.max(9, ...runs.flatMap((n) => n.devices).map((t) => textWidth(t, NOTE) + 2), ...runs.flatMap((n) => n.addresses ?? []).map((a) => textWidth(a, DETAIL) + 2));
  /** A device's box: its tag, and its address under it. */
  const device = (bx: number, by: number, run: NetworkRun, k: number) => {
    prims.push(box(bx, by, devW, BOX_H));
    const a = run.addresses?.[k];
    if (addressed) {
      prims.push(txt(bx + devW / 2, by + 0.6 + NOTE * 0.75, run.devices[k]!, NOTE));
      if (a) prims.push(txt(bx + devW / 2, by + BOX_H - 0.6, a, DETAIL));
    } else prims.push(txt(bx + devW / 2, by + BOX_H / 2 + NOTE * 0.35, run.devices[k]!, NOTE));
  };
  /** A network's heading: its port, name, protocol and settings, and how many devices (*COM A: Bus 1 · Modbus RTU · 19200 8E1 · 3 devices*). */
  const heading = (n: NetworkRun) =>
    `${n.port ? `${n.port}: ` : ""}${n.net.name}${n.net.protocol ? ` · ${n.net.protocol}` : ""}${n.settings ? ` · ${n.settings}` : ""} · ${n.devices.length} device${n.devices.length === 1 ? "" : "s"}`;
  const headW = 22;
  const headH = 7;
  // The controller.
  const cx = 2;
  prims.push(box(cx, 0, headW, headH));
  prims.push(txt(cx + headW / 2, 3, d.controller?.tag ?? "Controller", TAG, "middle", true));
  prims.push(txt(cx + headW / 2, 5.6, d.controller ? (d.controller.description || "Controller") : "No controller yet", NOTE));
  let y = headH;
  let maxX = cx + headW;
  // Its LANs (v0.8 E293), each a trunk off the controller, side by side to its right: what's wired straight on hangs
  // from the trunk; a network switch its wires pass through is a box of its own off the trunk, what's wired on from it
  // under it. No box stands for a switch that isn't there. Each LAN leaves the controller at its own height, the
  // farthest highest, so no line crosses another; its heading sits right of its trunk, clear of every line.
  if (d.lans.length) {
    const SW_H = BOX_H_ADDRESSED;
    const swW = (s: { tag: string; description: string }) => Math.max(devW, textWidth(s.tag, NOTE) + 2, textWidth(s.description, DETAIL) + 2);
    /** One LAN's entries under a trunk (or a switch): its devices, then its switches, each with theirs under it. */
    const drawUnder = (lan: NetworkRun, x: number, top: number, from: number): { h: number; w: number } => {
      const idx = lan.devices.map((_t, k) => k).filter((k) => (lan.via?.[k] ?? -1) === from);
      const subs = (lan.switches ?? []).map((s, k) => ({ s, k })).filter((e) => e.s.via === from);
      let yy = top + 1;
      let w = 3;
      let last = top;
      const shown = idx.slice(0, PER_ROW * ROWS);
      shown.forEach((k, n) => {
        const r = Math.floor(n / PER_ROW);
        const c = n % PER_ROW;
        const bx = x + 2 + c * (devW + GAP);
        const by = yy + r * (BOX_H + GAP);
        if (c === 0) prims.push(line([x, by + BOX_H / 2], [bx, by + BOX_H / 2]));
        else prims.push(line([bx - GAP, by + BOX_H / 2], [bx, by + BOX_H / 2]));
        device(bx, by, lan, k);
        last = by + BOX_H / 2;
        w = Math.max(w, bx + devW - x);
      });
      if (shown.length) yy += Math.ceil(shown.length / PER_ROW) * (BOX_H + GAP);
      if (idx.length > shown.length) {
        const by = yy;
        const more = rest(idx.slice(shown.length).map((k) => lan.devices[k]!));
        prims.push(line([x, by + BOX_H / 2], [x + 2, by + BOX_H / 2]));
        prims.push(txt(x + 3, by + BOX_H / 2 + NOTE * 0.35, more, NOTE, "start"));
        last = by + BOX_H / 2;
        w = Math.max(w, 3 + textWidth(more, NOTE));
        yy += BOX_H + GAP;
      }
      for (const { s, k } of subs) {
        const bw = swW(s);
        const by = yy;
        prims.push(line([x, by + SW_H / 2], [x + 2, by + SW_H / 2]));
        prims.push(box(x + 2, by, bw, SW_H));
        prims.push(txt(x + 2 + bw / 2, by + 0.6 + NOTE * 0.75, s.tag, NOTE, "middle", true));
        if (s.description) prims.push(txt(x + 2 + bw / 2, by + SW_H - 0.6, s.description, DETAIL));
        last = by + SW_H / 2;
        w = Math.max(w, 2 + bw);
        // What's wired on from it hangs under it, from a trunk of its own down its left.
        const sx = x + 5;
        const under = drawUnder(lan, sx, by + SW_H, k);
        w = Math.max(w, sx - x + under.w);
        yy = by + SW_H + GAP + under.h;
      }
      if (last > top) prims.push(line([x, top], [x, last]));
      return { h: idx.length || subs.length ? yy - top : 0, w };
    };
    const colW = (lan: NetworkRun) => {
      const n = (lan.switches?.length ?? 0) + 1;
      return Math.max(textWidth(heading(lan), NOTE) + 3, 3 + PER_ROW * (devW + GAP) + n * 3);
    };
    const top = headH + 7;
    let x = cx + headW + 6;
    const xs = d.lans.map((lan) => {
      const at = x;
      x += colW(lan) + 4;
      return at;
    });
    let rowH = 0;
    d.lans.forEach((lan, i) => {
      const lx = xs[i]!;
      // Out of the controller's right side, the farthest LAN highest, then down its trunk.
      const ly = headH / 2 - ((d.lans.length - 1) / 2 - (d.lans.length - 1 - i)) * Math.min(1.4, (headH - 2) / Math.max(1, d.lans.length - 1));
      prims.push(line([cx + headW, ly], [lx, ly], [lx, top]));
      prims.push(txt(lx + 1.2, top - 1.2, heading(lan), NOTE, "start"));
      const under = drawUnder(lan, lx, top, -1);
      if (!lan.devices.length && !(lan.switches?.length)) prims.push(txt(lx + 2, top + 2.5, "no devices yet", NOTE, "start"));
      rowH = Math.max(rowH, under.h, 4);
      maxX = Math.max(maxX, lx + colW(lan));
    });
    y = top + rowH;
  }
  // Buses, each a daisy chain from the controller.
  const busX = cx + 1.5;
  let busLineTop = headH;
  for (const bus of d.buses) {
    y += 6;
    // The port it's on, at the controller end (v0.4.x T5).
    const label = heading(bus);
    prims.push(txt(busX + 2, y - 0.8, label, NOTE, "start"));
    const by = y + 1;
    prims.push(line([busX, busLineTop], [busX, by + BOX_H / 2]));
    busLineTop = by + BOX_H / 2;
    let x = busX + Math.max(textWidth(label, NOTE) + 6, 12);
    prims.push(line([busX, by + BOX_H / 2], [x, by + BOX_H / 2]));
    const shown = bus.devices.slice(0, BUS_MAX);
    shown.forEach((_t, k) => {
      if (k) prims.push(line([x - 3, by + BOX_H / 2], [x, by + BOX_H / 2]));
      device(x, by, bus, k);
      x += devW + 3;
    });
    if (bus.devices.length > shown.length) {
      prims.push(line([x - 3, by + BOX_H / 2], [x - 1, by + BOX_H / 2]));
      prims.push(txt(x, by + BOX_H / 2 + NOTE * 0.35, rest(bus.devices.slice(shown.length)), NOTE, "start"));
      x += textWidth(rest(bus.devices.slice(shown.length)), NOTE) + 2;
    }
    if (!bus.devices.length) prims.push(txt(x, by + BOX_H / 2 + NOTE * 0.35, "no devices yet", NOTE, "start"));
    maxX = Math.max(maxX, x);
    y = by + BOX_H;
  }
  if (d.loose.length) {
    y += 5;
    prims.push(txt(2, y, `Comms, on no network: ${d.loose.join(", ")}`, NOTE, "start"));
  }
  if (!d.lans.length && !d.buses.length && !d.loose.length) {
    y += 5;
    prims.push(txt(2, y, "No networks yet: + Network, then put comms plant on one", NOTE, "start"));
  }
  return { prims, w: Math.max(maxX, 40), h: y + 2 };
}

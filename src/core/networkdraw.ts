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
  /** Each device's description, by place in `devices` (v0.8 E294). */
  descriptions?: string[];
  /**
   * Its runs (v0.8 E295), each at its place: `at` devices before it, hanging from a switch (`via`) or the controller
   * (-1); a stacked box for each set.
   */
  runs?: { at: number; via: number; count: number; sets: { tags: string; what: string; addresses: string }[] }[];
  /** Where it comes back into the panel (v0.8 E294): the terminals its return leg lands on (*X20 : 4 5 6*). */
  back?: string;
}

const TAG = textUnits("tag");
const DETAIL = textUnits("detail");
const NOTE = textUnits("note");
const THIN = lineUnits("thin");
const GAP = 1.6;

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
 * The network drawing, read down (v0.8 E294), in sheet units from (0, 0): the controller at the top, each network a
 * column under the port it leaves from, laid out across the sheet's width and onto bands below where they won't fit.
 * A LAN fans out on lines, a line from its trunk to each device, a network switch a box of its own with what's wired
 * on from it under it (v0.8 E293). A bus is one line with a drop to each device, in wiring order, wrapping onto rows,
 * and ends at a dashed box where it comes back into the panel. Each box is its tag, description and address; a run
 * (v0.8 E295) is a stacked box for each of its sets. Each network's heading sits clear of every line and box.
 */
export function networkDiagram(d: NetworkData, width = 150): { prims: Prim[]; w: number; h: number } {
  const prims: Prim[] = [];
  const nets = [...d.lans, ...d.buses];
  const addressed = nets.some((n) => n.addresses?.some(Boolean));
  const described = nets.some((n) => n.descriptions?.some(Boolean));
  /** A device's box: tag, then its description and address where there are any. */
  const DEV_H = 3.6 + (described ? 1.9 : 0) + (addressed ? 1.9 : 0);
  const RUN_H = 3.6 + 1.9 * 2;
  const MAX_DESC = 28;
  const clip = (t: string, size: number) => {
    if (textWidth(t, size) <= MAX_DESC) return t;
    let s = t;
    while (s.length > 1 && textWidth(`${s}…`, size) > MAX_DESC) s = s.slice(0, -1);
    return `${s.trimEnd()}…`;
  };
  const allSets = nets.flatMap((n) => (n.runs ?? []).flatMap((r) => r.sets));
  const devW = Math.max(
    10,
    ...nets.flatMap((n) => n.devices).map((t) => textWidth(t, NOTE) + 2),
    ...nets.flatMap((n) => n.descriptions ?? []).map((t) => textWidth(clip(t, DETAIL), DETAIL) + 2),
    ...nets.flatMap((n) => n.addresses ?? []).map((a) => textWidth(a, DETAIL) + 2),
    ...allSets.flatMap((x) => [textWidth(x.tags, NOTE) + 3, textWidth(clip(x.what, DETAIL), DETAIL) + 3, textWidth(x.addresses, DETAIL) + 3]),
  );
  const swW = (sw: { tag: string; description: string }) => Math.max(devW, textWidth(sw.tag, NOTE) + 2, textWidth(clip(sw.description, DETAIL), DETAIL) + 2);
  /** One entry of a network, in its order: a device, one set of a run, or where it comes back into the panel. */
  type Entry = { kind: "device"; k: number } | { kind: "set"; set: { tags: string; what: string; addresses: string } } | { kind: "back"; text: string };
  const entryH = (e: Entry) => (e.kind === "set" ? RUN_H : e.kind === "back" ? 5.2 : DEV_H);
  const drawEntry = (n: NetworkRun, e: Entry, bx: number, by: number) => {
    if (e.kind === "device") {
      prims.push(box(bx, by, devW, DEV_H));
      let ty = by + 0.6 + NOTE * 0.75;
      prims.push(txt(bx + devW / 2, ty, n.devices[e.k]!, NOTE));
      const desc = n.descriptions?.[e.k];
      if (described) {
        ty += 1.9;
        if (desc) prims.push(txt(bx + devW / 2, ty, clip(desc, DETAIL), DETAIL));
      }
      const a = n.addresses?.[e.k];
      if (addressed && a) prims.push(txt(bx + devW / 2, ty + 1.9, a, DETAIL));
    } else if (e.kind === "set") {
      // A stacked box (v0.8 E295): the set's many, one behind the other.
      prims.push(box(bx + 0.8, by - 0.8, devW, RUN_H));
      prims.push({ t: "poly", pts: [[bx, by], [bx + devW, by], [bx + devW, by + RUN_H], [bx, by + RUN_H]], fill: false, bg: true });
      prims.push(box(bx, by, devW, RUN_H));
      prims.push(txt(bx + devW / 2, by + 0.6 + NOTE * 0.75, e.set.tags, NOTE, "middle", true));
      prims.push(txt(bx + devW / 2, by + 0.6 + NOTE * 0.75 + 1.9, clip(e.set.what, DETAIL), DETAIL));
      if (e.set.addresses) prims.push(txt(bx + devW / 2, by + 0.6 + NOTE * 0.75 + 3.8, e.set.addresses, DETAIL));
    } else {
      // Back into the panel: dashed, naming the terminals.
      prims.push(box(bx, by, devW, 5.2, true));
      prims.push(txt(bx + devW / 2, by + 0.6 + NOTE * 0.75, e.text, NOTE));
      prims.push(txt(bx + devW / 2, by + 4.4, "back in the panel", DETAIL));
    }
  };
  /** Its entries in order, under one trunk or switch (`from`: -1 the controller): devices with its runs' sets at their places. */
  const entriesOf = (n: NetworkRun, from: number): Entry[] => {
    const ks = n.devices.map((_t, k) => k).filter((k) => (n.via?.[k] ?? -1) === from);
    const out: Entry[] = [];
    const runs = (n.runs ?? []).filter((r) => r.via === from);
    let placed = 0;
    const putRuns = (before: number) => {
      for (const r of runs) if (r.at === before) for (const set of r.sets) out.push({ kind: "set", set });
    };
    for (const k of ks) {
      putRuns(k);
      out.push({ kind: "device", k });
      placed = k + 1;
    }
    for (const r of runs) if (r.at >= placed || !ks.length) for (const set of r.sets) if (!out.some((e) => e.kind === "set" && e.set === set)) out.push({ kind: "set", set });
    if (from === -1 && n.back) out.push({ kind: "back", text: n.back });
    return out;
  };
  const tagOfEntry = (n: NetworkRun, e: Entry) => (e.kind === "device" ? n.devices[e.k]! : e.kind === "set" ? e.set.tags : e.text);
  const runCount = (n: NetworkRun) => (n.runs ?? []).reduce((a, r) => a + r.count, 0);
  /** A network's heading: its port, name, protocol and settings, and how many devices, a run's counted (*COM A: Bus 1 · Modbus RTU · 19200 8E1 · 3 devices*). */
  const heading = (n: NetworkRun) => {
    const c = n.devices.length + runCount(n);
    return `${n.port ? `${n.port}: ` : ""}${n.net.name}${n.net.protocol ? ` · ${n.net.protocol}` : ""}${n.settings ? ` · ${n.settings}` : ""} · ${c} device${c === 1 ? "" : "s"}`;
  };

  /** A LAN's column (v0.8 E294): its trunk down the left, a row off it for every few entries, a line down to each; a switch's own under it. */
  const lanUnder = (n: NetworkRun, x: number, top: number, from: number, maxW: number): { h: number; w: number } => {
    const es = entriesOf(n, from);
    const subs = (n.switches ?? []).map((sw, k) => ({ sw, k })).filter((e) => e.sw.via === from);
    const pitch = devW + 0.8 + GAP + 1;
    const perRow = Math.max(1, Math.floor((maxW - 2) / pitch));
    let yy = top;
    let w = 3;
    let last = top;
    const shown = es.slice(0, 16);
    for (let i = 0; i < shown.length; i += perRow) {
      const row = shown.slice(i, i + perRow);
      const ly = yy + 1.5;
      const rowH = Math.max(...row.map(entryH));
      const xs = row.map((_e, c) => x + 2 + c * pitch);
      prims.push(line([x, ly], [xs[xs.length - 1]! + devW / 2, ly]));
      row.forEach((e, c) => {
        prims.push(line([xs[c]! + devW / 2, ly], [xs[c]! + devW / 2, ly + 1.5]));
        drawEntry(n, e, xs[c]!, ly + 1.5);
      });
      last = ly;
      w = Math.max(w, xs[xs.length - 1]! + devW + 0.8 - x);
      yy = ly + 1.5 + rowH + GAP;
    }
    if (es.length > shown.length) {
      const more = rest(es.slice(shown.length).map((e) => tagOfEntry(n, e)));
      prims.push(line([x, yy + 1.5], [x + 2, yy + 1.5]));
      prims.push(txt(x + 3, yy + 1.5 + NOTE * 0.35, more, NOTE, "start"));
      last = yy + 1.5;
      w = Math.max(w, 3 + textWidth(more, NOTE));
      yy += 3 + GAP;
    }
    for (const { sw, k } of subs) {
      const bw = swW(sw);
      const SW_H = 5.2;
      yy += 0.5;
      prims.push(line([x, yy + SW_H / 2], [x + 2, yy + SW_H / 2]));
      prims.push(box(x + 2, yy, bw, SW_H));
      prims.push(txt(x + 2 + bw / 2, yy + 0.6 + NOTE * 0.75, sw.tag, NOTE, "middle", true));
      if (sw.description) prims.push(txt(x + 2 + bw / 2, yy + SW_H - 0.6, clip(sw.description, DETAIL), DETAIL));
      last = yy + SW_H / 2;
      w = Math.max(w, 2 + bw);
      // What's wired on from it hangs under it, off a trunk of its own down from the switch.
      const under = lanUnder(n, x + 5, yy + SW_H, k, maxW - 5);
      w = Math.max(w, 5 + under.w);
      yy += SW_H + GAP + under.h;
    }
    if (last > top) prims.push(line([x, top], [x, last]));
    return { h: yy - top, w };
  };

  /** A bus's column: one line, a drop to each entry, wrapping onto rows (each row back the way it came). */
  const busUnder = (n: NetworkRun, x: number, top: number, maxW: number): { h: number; w: number } => {
    const es = entriesOf(n, -1);
    const shown = es.slice(0, 24);
    const pitch = devW + 0.8 + GAP + 1;
    const perRow = Math.max(1, Math.min(shown.length || 1, Math.floor((maxW - 2) / pitch)));
    const rows: Entry[][] = [];
    for (let i = 0; i < shown.length; i += perRow) rows.push(shown.slice(i, i + perRow));
    let ly = top + 1.5;
    const right = x + 2 + perRow * pitch - GAP;
    prims.push(line([x, top], [x, ly]));
    rows.forEach((row, r) => {
      const ltr = r % 2 === 0;
      const rowH = Math.max(...row.map(entryH));
      const xsOf = row.map((_e, i) => (ltr ? x + 2 + i * pitch : right - devW - i * pitch));
      const a = ltr ? x : right;
      const b = ltr ? xsOf[xsOf.length - 1]! + devW / 2 : xsOf[xsOf.length - 1]! + devW / 2;
      prims.push(line([a, ly], [b, ly]));
      row.forEach((e, i) => {
        const bx = xsOf[i]!;
        prims.push(line([bx + devW / 2, ly], [bx + devW / 2, ly + 1.5]));
        drawEntry(n, e, bx, ly + 1.5);
      });
      const next = ly + 1.5 + rowH + 2.4;
      if (r < rows.length - 1) {
        // On to the next row, down its far end, clear of this row's boxes.
        const edge = ltr ? right + 1 : x - 1;
        prims.push(line([b, ly], [edge, ly], [edge, next], [ltr ? right : x, next]));
      }
      ly = next;
    });
    if (!es.length) prims.push(txt(x + 2, ly + 1, "no devices yet", NOTE, "start"));
    let h = ly - top;
    if (es.length > shown.length) {
      const more = rest(es.slice(shown.length).map((e) => tagOfEntry(n, e)));
      prims.push(txt(x + 2, ly + 1, more, NOTE, "start"));
      h += 3;
    }
    return { h: Math.max(h, 4), w: Math.max(right - x + 1.5, 10) };
  };

  const headW = Math.max(22, d.controller ? textWidth(d.controller.description || "Controller", NOTE) + 4 : 22);
  const headH = 7;
  const cx = 2;
  prims.push(box(cx, 0, headW, headH));
  prims.push(txt(cx + headW / 2, 3, d.controller?.tag ?? "Controller", TAG, "middle", true));
  prims.push(txt(cx + headW / 2, 5.6, d.controller ? d.controller.description || "Controller" : "No controller yet", NOTE));
  let y = headH;
  let maxX = cx + headW;
  if (nets.length) {
    // Each network a column under the port it leaves from, across the sheet, onto a band below where it won't fit.
    const feedX = cx + 2;
    // As wide as its heading, and its entries side by side where the sheet has room (a switch's under it, stepped in).
    const most = (n: NetworkRun) => Math.max(1, entriesOf(n, -1).length, ...(n.switches ?? []).map((_s, k) => entriesOf(n, k).length));
    const colW = (n: NetworkRun) => Math.max(textWidth(heading(n), NOTE) + 3, Math.min(width - 6, 4 + Math.min(most(n), 4) * (devW + 3.4) + 5 * (n.switches?.length ?? 0)));
    let bandTop = headH + 3;
    let x = feedX + 3;
    let bandH = 0;
    let feedLast = headH;
    let feedY = bandTop;
    const startBand = () => {
      prims.push(line([feedX, feedLast], [feedX, feedY]));
      feedLast = feedY;
    };
    startBand();
    for (const n of nets) {
      const w = Math.min(colW(n), width - feedX - 3);
      if (x > feedX + 3 && x + w > width) {
        bandTop += bandH + 6;
        feedY = bandTop;
        startBand();
        x = feedX + 3;
        bandH = 0;
      }
      // *Addresses by others* (v0.8 E305): said under its name, its column moved down for it.
      const others = n.net.byOthers ? 2.6 : 0;
      const top = feedY + 6 + others;
      // Off the controller's feed, across, then down into the column; its heading right of the drop, clear of it.
      prims.push(line([feedX, feedY], [x, feedY], [x, top]));
      prims.push(txt(x + 1.2, feedY + 3.2, heading(n), NOTE, "start"));
      if (others) prims.push(txt(x + 1.2, feedY + 3.2 + others, "addresses by others", NOTE, "start"));
      const under = n.net.kind === "lan" ? lanUnder(n, x, top, -1, w) : busUnder(n, x, top, w);
      if (n.net.kind === "lan" && !n.devices.length && !n.switches?.length && !n.runs?.length) prims.push(txt(x + 2, top + 2.5, "no devices yet", NOTE, "start"));
      const cw = Math.max(w, under.w);
      bandH = Math.max(bandH, 6 + others + under.h);
      maxX = Math.max(maxX, x + cw);
      x += cw + 5;
    }
    y = bandTop + bandH;
  }
  if (d.loose.length) {
    y += 5;
    prims.push(txt(2, y, `Comms, on no network: ${d.loose.join(", ")}`, NOTE, "start"));
  }
  if (!nets.length && !d.loose.length) {
    y += 5;
    prims.push(txt(2, y, "No networks yet: + Network, then put comms plant on one", NOTE, "start"));
  }
  return { prims, w: Math.max(maxX, 40), h: y + 2 };
}

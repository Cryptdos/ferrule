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
  /**
   * The network the controller sits on (v0.8 E323), drawn above it: its heading, what's beyond it (typed), dashed where
   * its addresses are by others; the controller's port and address on it; its other devices beside the controller.
   */
  above?: { /** Its id (v0.8 E326), for the view's highlight. */ net?: string; heading: string; beyond?: string; byOthers: boolean; port?: string; address?: string; others: { tag: string; id?: string; description?: string; address?: string }[] };
  /** Comms plant on no network. */
  loose: string[];
}

/** A network as drawn: its devices' tags, each one's address under it where it has one (v0.7 E22), and its settings in its heading. */
export interface NetworkRun {
  net: Network;
  /** Its devices' tags, in its order. */
  devices: string[];
  /**
   * Its devices' items (v0.9 E290), by place in `devices`: a box, a drop and a click go by the item, never its tag, so
   * two not yet drawn (both *U?*) are two boxes.
   */
  ids?: string[];
  /** Each device's address, by place in `devices`; empty where it has none. */
  addresses?: string[];
  /** Its settings as one line ("19200 8E1"). */
  settings?: string;
  port?: string;
  /**
   * The network switches its wires pass through (v0.8 E293): each a box with its tag and description, joined to the
   * controller (`via` -1) or to the switch it hangs from (an index into this list). Not among its devices.
   */
  switches?: { tag: string; id?: string; description: string; via: number }[];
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
  /**
   * The network equipment it leaves from (v0.8 E324), the item (v0.9 E290: its tag before): drawn as the row straight
   * under that equipment's row, its line dropped from the box's foot (v0.8 E325). From the controller where it isn't
   * drawn.
   */
  from?: string;
}

const TAG = textUnits("tag");
const DETAIL = textUnits("detail");
const NOTE = textUnits("note");
const THIN = lineUnits("thin");
const GAP = 1.6;
/** Between two lines leaving the controller's side (v0.8 E325). */
const LANE = 1.4;
/** A heading's line pitch. */
const HEAD_LH = 2.6;
/** A network diagram sheet's height for the diagram (v0.8 E325): the sheet's 90 units, less the netmap's place at 3 and a margin. */
export const NET_SHEET_H = 85;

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

/** What `networkDiagram` gives: its prims, its size, and how many parts (sheets) it takes (v0.8 E325). */
export interface NetworkDrawing {
  prims: Prim[];
  w: number;
  h: number;
  /** How many sheets it takes at the height asked for: 1 where it fits on one. */
  parts: number;
}

/**
 * The network drawing, read down (v0.8 E294), in sheet units from (0, 0): the controller at the top left and **each
 * network a row** (v0.8 E325), in port order, leaving the controller's side on a lane of its own; a lower row leaves
 * lower and turns nearer the controller, so no line crosses another. Its heading over its row; its devices hang from its
 * line, left to right in its order. A LAN's switch is a box on its row, the devices through it after it (v0.8 E293). A
 * bus ends at a dashed box where it comes back into the panel. A row too long for its stack wraps under itself, back the
 * way it came. **A network leaving a gateway's or a converter's port** is the row straight under that equipment's row,
 * its line dropped from the box's foot (v0.8 E324). Rows fill `height`, then carry on in a second stack to the right,
 * whose lines leave the controller above the first stack's, run across the top and drop down a gutter of their own; a
 * gateway's network stays in its gateway's stack. Past two stacks it carries on in a next part, the controller drawn again
 * at its head, each part saying which it is (*2 of 2*). Nothing is shrunk. `part` 0 draws every part, one under the
 * other (the Network view); else that part alone (a sheet, from 1). The network the controller sits on is above it (E323).
 */
export function networkDiagram(d: NetworkData, width = 150, opts: { height?: number; part?: number } = {}): NetworkDrawing {
  const height = opts.height ?? Number.POSITIVE_INFINITY;
  const want = opts.part ?? 1;
  const nets = [...d.lans, ...d.buses];
  const addressed = nets.some((n) => n.addresses?.some(Boolean));
  const described = nets.some((n) => n.descriptions?.some(Boolean));
  /** A device's box: tag, then its description and address where there are any. */
  const DEV_H = 3.6 + (described ? 1.9 : 0) + (addressed ? 1.9 : 0);
  const RUN_H = 3.6 + 1.9 * 2;
  const SW_H = 5.2;
  const BACK_H = 5.2;
  const MAX_DESC = 28;
  const clip = (t: string, size: number) => {
    if (textWidth(t, size) <= MAX_DESC) return t;
    let s = t;
    while (s.length > 1 && textWidth(`${s}…`, size) > MAX_DESC) s = s.slice(0, -1);
    return `${s.trimEnd()}…`;
  };
  const allSets = nets.flatMap((n) => (n.runs ?? []).flatMap((r) => r.sets));
  /**
   * A box's two lines (v0.9 E290): its description first and its tag under it, the tag left off while it's still to
   * number (*U?*); with no description, its tag alone.
   */
  const lead = (tag: string, description: string | undefined): [string, string] => (description ? [clip(description, NOTE), tag.endsWith("?") ? "" : tag] : [tag, ""]);
  const allSwitches = nets.flatMap((n) => n.switches ?? []);
  const devW = Math.max(
    10,
    ...nets.flatMap((n) => n.devices).map((t) => textWidth(t, NOTE) + 2),
    // A description leads at the tag's size (v0.9 E290).
    ...nets.flatMap((n) => n.descriptions ?? []).map((t) => textWidth(clip(t, NOTE), NOTE) + 2),
    ...nets.flatMap((n) => n.addresses ?? []).map((a) => textWidth(a, DETAIL) + 2),
    ...allSets.flatMap((x) => [textWidth(x.tags, NOTE) + 3, textWidth(clip(x.what, DETAIL), DETAIL) + 3, textWidth(x.addresses, DETAIL) + 3]),
    ...allSwitches.flatMap((sw) => [textWidth(sw.tag, NOTE) + 2, textWidth(clip(sw.description, NOTE), NOTE) + 2]),
  );
  const PITCH = devW + 0.8 + GAP + 1;

  /** One entry of a row, in its order: a device, a switch, one set of a run, or where it comes back into the panel. */
  type Entry =
    | { kind: "device"; k: number }
    | { kind: "switch"; k: number }
    | { kind: "set"; set: { tags: string; what: string; addresses: string } }
    | { kind: "back"; text: string };
  const entryH = (e: Entry) => (e.kind === "set" ? RUN_H : e.kind === "back" ? BACK_H : e.kind === "switch" ? SW_H : DEV_H);
  const tagOfEntry = (n: NetworkRun, e: Entry) => (e.kind === "device" ? n.devices[e.k]! : e.kind === "switch" ? n.switches![e.k]!.tag : e.kind === "set" ? e.set.tags : e.text);
  /** A box's item (v0.9 E290): its id where it has one, never its tag, which two not yet drawn share (*U?*). */
  const idOf = (n: NetworkRun, k: number) => n.ids?.[k] ?? n.devices[k]!;
  const swId = (sw: { tag: string; id?: string }) => sw.id ?? sw.tag;
  const idOfEntry = (n: NetworkRun, e: Entry) => (e.kind === "device" ? idOf(n, e.k) : e.kind === "switch" ? swId(n.switches![e.k]!) : tagOfEntry(n, e));
  /**
   * A row's entries: its devices with its runs' sets at their places, and its switches. What's through a switch is a
   * row of its own under it (v0.8 E332: a switch is a layer), so a row holds only what's reached from `from` straight.
   */
  const entriesUnder = (n: NetworkRun, from: number): Entry[] => {
    const ks = n.devices.map((_t, k) => k).filter((k) => (n.via?.[k] ?? -1) === from);
    const out: Entry[] = [];
    const runs = (n.runs ?? []).filter((r) => r.via === from);
    let placed = 0;
    for (const k of ks) {
      for (const r of runs) if (r.at === k) for (const set of r.sets) out.push({ kind: "set", set });
      out.push({ kind: "device", k });
      placed = k + 1;
    }
    for (const r of runs) if (r.at >= placed || !ks.length) for (const set of r.sets) if (!out.some((e) => e.kind === "set" && e.set === set)) out.push({ kind: "set", set });
    (n.switches ?? []).forEach((sw, k) => {
      if (sw.via !== from) return;
      out.push({ kind: "switch", k });
    });
    return out;
  };
  const runCount = (n: NetworkRun) => (n.runs ?? []).reduce((a, r) => a + r.count, 0);
  /** A network's heading: its port, name, protocol and settings, and how many devices, a run's counted (*COM A: Bus 1 · Modbus RTU · 19200 8E1 · 3 devices*). */
  const heading = (n: NetworkRun) => {
    const c = n.devices.length + runCount(n);
    return `${n.port ? `${n.port}: ` : ""}${n.net.name}${n.net.protocol ? ` · ${n.net.protocol}` : ""}${n.settings ? ` · ${n.settings}` : ""} · ${c} device${c === 1 ? "" : "s"}`;
  };
  /** Its heading in a width: one line, else its port and name, then the rest (v0.8 E324). */
  const headLines = (n: NetworkRun, w: number): string[] => {
    const one = heading(n);
    if (textWidth(one, NOTE) + 3 <= w) return [one];
    const at = one.indexOf(" · ");
    return at > 0 ? [one.slice(0, at), one.slice(at + 3)] : [one];
  };
  const headW = (lines: string[]) => Math.max(0, ...lines.map((l) => textWidth(l, NOTE)));

  // Each network's children: those leaving equipment that's a device on it (v0.8 E324), found round by round, as one
  // may leave equipment on another that does. One whose equipment isn't drawn hangs from the controller.
  const tagsOf = (n: NetworkRun) => [...n.devices.map((_t, k) => idOf(n, k)), ...(n.switches ?? []).map(swId)];
  const childrenOf = new Map<NetworkRun, NetworkRun[]>();
  const tops: NetworkRun[] = [];
  {
    const reached = new Map<string, NetworkRun>();
    const placed = new Set<NetworkRun>();
    for (const n of nets)
      if (!n.from) {
        tops.push(n);
        placed.add(n);
        for (const t of tagsOf(n)) reached.set(t, n);
      }
    for (let more = true; more; ) {
      more = false;
      for (const n of nets) {
        if (placed.has(n) || !n.from || !reached.has(n.from)) continue;
        const parent = reached.get(n.from)!;
        childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), n]);
        placed.add(n);
        for (const t of tagsOf(n)) reached.set(t, n);
        more = true;
      }
    }
    // Equipment not drawn: from the controller, at its place in port order.
    for (const n of nets) if (!placed.has(n)) tops.splice(nets.filter((x) => tops.includes(x) || x === n).indexOf(n), 0, n);
  }

  // ------------------------------------------------------------------ measuring
  /**
   * A row drawn at (x, y): `x` the stack's left, where its heading and entries start; `y` the top of its heading. `line`
   * where its line starts (the lane, or the equipment's foot). Returns its prims, its height, and each box's foot.
   */
  type Drawn = { prims: Prim[]; h: number; feet: Map<string, [number, number]>; right: number; lineY: number };
  /** A switch with anything through it: it has a layer under it (v0.8 E332). */
  const hasLayer = (n: NetworkRun, k: number) =>
    n.devices.some((_t, i) => (n.via?.[i] ?? -1) === k) || (n.runs ?? []).some((r) => r.via === k) || (n.switches ?? []).some((sw) => sw.via === k);
  /**
   * A row: `via` -1 the network's own (its heading, then what its port reaches straight), else the layer under switch
   * `via` (no heading: it's the same network, its line dropped from the switch's foot).
   */
  const drawRow = (n: NetworkRun, via: number, x: number, y: number, right: number, from: [number, number] | null, lineFromX: number): Drawn => {
    const prims: Prim[] = [];
    const feet = new Map<string, [number, number]>();
    let es = entriesUnder(n, via);
    // A LAN's entries with anything under them go last (a star has no order), so the rows under them hang clear.
    if (n.net.kind === "lan") {
      const parents = new Set((childrenOf.get(n) ?? []).map((c) => c.from!));
      const under = (e: Entry) => parents.has(idOfEntry(n, e)) || (e.kind === "switch" && hasLayer(n, e.k));
      es = [...es.filter((e) => !under(e)), ...es.filter(under)];
    }
    const cap = n.net.kind === "lan" ? 16 : 24;
    const shown = es.slice(0, cap);
    if (via < 0 && n.net.kind === "bus" && n.back) shown.push({ kind: "back", text: n.back });
    // The heading, clear of the line coming down to it: right of a drop from equipment where it fits, else at the left.
    const avail = right - x;
    let hl = via < 0 ? headLines(n, avail) : [];
    let hx = x + 1.2;
    if (from) {
      const fits = (ls: string[]) => from[0] + 1.2 + headW(ls) <= right;
      if (fits(hl)) hx = from[0] + 1.2;
      else if (x + 1.2 + headW(hl) > from[0] - 1) {
        hl = headLines(n, 0);
        hx = fits(hl) ? from[0] + 1.2 : x + 1.2;
      }
    }
    const others = via < 0 && n.net.byOthers ? HEAD_LH : 0;
    hl.forEach((l, k) => prims.push(txt(hx, y + 2 + HEAD_LH * k, l, NOTE, "start")));
    if (others) prims.push(txt(hx, y + 2 + HEAD_LH * hl.length, "addresses by others", NOTE, "start"));
    const ly0 = via < 0 ? y + 2 + HEAD_LH * (hl.length - 1) + others + 1.8 : y + 1.5;
    // The line to it: from the lane, or down from its equipment's foot.
    if (from) prims.push(line(from, [from[0], ly0]));
    let maxRight = Math.max(hx + headW(hl), x);
    if (!shown.length) {
      prims.push(line([Math.min(lineFromX, from?.[0] ?? lineFromX), ly0], [x + 2, ly0]));
      prims.push(txt(x + 3, ly0 + NOTE * 0.35, "no devices yet", NOTE, "start"));
      return { prims, h: ly0 - y + 3, feet, right: Math.max(maxRight, x + 3 + textWidth("no devices yet", NOTE)), lineY: ly0 };
    }
    // As many as fit with the line coming round their far end (its edge one past the last) inside the stack.
    const perRow = Math.max(1, Math.floor((right - x - 3 + GAP) / PITCH));
    const rows: Entry[][] = [];
    for (let i = 0; i < shown.length; i += perRow) rows.push(shown.slice(i, i + perRow));
    const used = Math.min(perRow, shown.length);
    const farX = x + 2 + used * PITCH - GAP;
    let ly = ly0;
    rows.forEach((row, r) => {
      const ltr = r % 2 === 0;
      const rowH = Math.max(...row.map(entryH));
      const xs = row.map((_e, i) => (ltr ? x + 2 + i * PITCH : farX - devW - i * PITCH));
      const lastMid = xs[xs.length - 1]! + devW / 2;
      // The first row's line from where it comes in; a later row's from the end it came round.
      const a = r === 0 ? Math.min(lineFromX, from?.[0] ?? lineFromX) : ltr ? x + 1 : farX + 1;
      prims.push(line([a, ly], [lastMid, ly]));
      // Its line reaches to a drop from equipment to its right.
      if (r === 0 && from && from[0] > lastMid) prims.push(line([lastMid, ly], [from[0], ly]));
      row.forEach((e, i) => {
        const bx = xs[i]!;
        prims.push(line([bx + devW / 2, ly], [bx + devW / 2, ly + 1.5]));
        drawEntry(prims, feet, n, e, bx, ly + 1.5);
        maxRight = Math.max(maxRight, bx + devW + 0.8);
      });
      const next = ly + 1.5 + rowH + 2.4;
      if (r < rows.length - 1) {
        // On to the next row, down its far end, clear of this row's boxes.
        const edge = ltr ? farX + 1 : x + 1;
        prims.push(line([lastMid, ly], [edge, ly], [edge, next], [ltr ? farX + 1 - 0.0001 : x + 1, next]));
        maxRight = Math.max(maxRight, farX + 1);
      }
      ly = next;
    });
    let h = ly - y - 2.4 + 1;
    if (es.length > shown.filter((e) => e.kind !== "back").length) {
      const more = rest(es.slice(cap).map((e) => tagOfEntry(n, e)));
      prims.push(txt(x + 2, ly + 1, more, NOTE, "start"));
      h += 3;
      maxRight = Math.max(maxRight, x + 2 + textWidth(more, NOTE));
    }
    return { prims, h, feet, right: maxRight, lineY: ly0 };
  };
  /** Every prim from `from` on is part of the box of that item (v0.9 E69, E70; by its id since E290, not its tag). */
  const ofTag = (prims: Prim[], from: number, tag: string | undefined) => {
    if (tag) for (let i = from; i < prims.length; i++) prims[i]!.of = tag;
  };
  const drawEntry = (prims: Prim[], feet: Map<string, [number, number]>, n: NetworkRun, e: Entry, bx: number, by: number) => {
    const s0 = prims.length;
    if (e.kind === "device") {
      prims.push(box(bx, by, devW, DEV_H));
      feet.set(idOf(n, e.k), [bx + devW / 2, by + DEV_H]);
      // Its description first (v0.9 E290), its tag under it, left off while it's *U?*; a box with none its tag.
      let ty = by + 0.6 + NOTE * 0.75;
      const [first, second] = lead(n.devices[e.k]!, n.descriptions?.[e.k]);
      prims.push(txt(bx + devW / 2, ty, first, NOTE));
      if (described) {
        ty += 1.9;
        if (second) prims.push(txt(bx + devW / 2, ty, second, DETAIL));
      }
      const a = n.addresses?.[e.k];
      if (addressed && a) prims.push(txt(bx + devW / 2, ty + 1.9, a, DETAIL));
      ofTag(prims, s0, idOf(n, e.k));
    } else if (e.kind === "switch") {
      // A switch (v0.8 E293, E332): a box on its row, bold; what's through it is the row under it.
      const sw = n.switches![e.k]!;
      prims.push(box(bx, by, devW, SW_H));
      feet.set(swId(sw), [bx + devW / 2, by + SW_H]);
      const [first, second] = lead(sw.tag, sw.description);
      prims.push(txt(bx + devW / 2, by + 0.6 + NOTE * 0.75, first, NOTE, "middle", true));
      if (second) prims.push(txt(bx + devW / 2, by + SW_H - 0.6, second, DETAIL));
      ofTag(prims, s0, swId(sw));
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
      prims.push(box(bx, by, devW, BACK_H, true));
      prims.push(txt(bx + devW / 2, by + 0.6 + NOTE * 0.75, e.text, NOTE));
      prims.push(txt(bx + devW / 2, by + 4.4, "back in the panel", DETAIL));
    }
  };
  /**
   * A row and the rows under it (its children, each straight under its equipment's row): drawn at (x, y) in a stack
   * from x to right. A single child starts at the stack's left; several, each at its equipment's foot, the furthest
   * right first, so no drop runs through another's row.
   */
  const drawGroup = (n: NetworkRun, x: number, y: number, right: number, from: [number, number] | null, lineFromX: number, via = -1): Drawn => {
    const me = drawRow(n, via, x, y, right, from, lineFromX);
    const prims = [...me.prims];
    // Every prim of a network's own drawing says which it is (v0.8 E326).
    for (const p of prims) p.net = n.net.id;
    const feet = new Map(me.feet);
    let h = me.h;
    let maxRight = me.right;
    // Under the row: each switch's layer (v0.8 E332) and each network leaving equipment on it, the furthest right first.
    type Kid = { foot: [number, number]; draw: (cx: number, cy: number, foot: [number, number]) => Drawn };
    const kids: Kid[] = [];
    (n.switches ?? []).forEach((sw, k) => {
      if (sw.via !== via || !me.feet.has(swId(sw)) || !hasLayer(n, k)) return;
      kids.push({ foot: me.feet.get(swId(sw))!, draw: (cx, cy, foot) => drawGroup(n, cx, cy, right, foot, cx + 2 + devW / 2, k) });
    });
    for (const c of childrenOf.get(n) ?? [])
      if (me.feet.has(c.from!)) kids.push({ foot: me.feet.get(c.from!)!, draw: (cx, cy, foot) => drawGroup(c, cx, cy, right, foot, cx + 2 + devW / 2) });
    kids.sort((a, b) => b.foot[0] - a.foot[0]);
    for (const kid of kids) {
      const cx = kids.length === 1 ? x : kid.foot[0] - 2;
      const g = kid.draw(cx, y + h + 3, kid.foot);
      prims.push(...g.prims);
      for (const [k, v] of g.feet) feet.set(k, v);
      h += 3 + g.h;
      maxRight = Math.max(maxRight, g.right);
    }
    return { prims, h, feet, right: maxRight, lineY: me.lineY };
  };

  // ------------------------------------------------------------------ the controller's head
  const cx = 2;
  const ab = d.above;
  const abW = ab ? Math.max(30, textWidth(ab.heading, NOTE) + 4, ab.beyond ? textWidth(ab.beyond, DETAIL) + 4 : 0) : 0;
  const abH = ab ? 4.2 + (ab.beyond || ab.byOthers ? 2.2 : 0) : 0;
  const ctrlW = Math.max(22, d.controller ? textWidth(d.controller.description || "Controller", NOTE) + 4 : 22);
  /** The controller, and on part 1 the network it sits on above it, at the top of a part. */
  const drawHead = (prims: Prim[], withAbove: boolean, exits: number): { topY: number; ctrlH: number; exitAt: (k: number) => number; below: number } => {
    const topY = withAbove && ab ? abH + 7 : 0;
    // Exits on its side below the others beside it (E323), a lane apart; the box tall enough for them.
    const othersH = withAbove && ab?.others.length ? DEV_H + 1 : 0;
    const first = othersH ? othersH + 1 : 1.4;
    const ctrlH = Math.max(7, first + exits * LANE + 0.6);
    if (withAbove && ab) {
      const s = prims.length;
      prims.push(box(cx, 0, abW, abH, ab.byOthers));
      prims.push(txt(cx + 1.5, 2.6, ab.heading, NOTE, "start", true));
      const second = [ab.byOthers ? "by others" : "", ab.beyond ?? ""].filter(Boolean).join(" · ");
      if (second) prims.push(txt(cx + 1.5, 4.9, second, DETAIL, "start"));
      const lx = cx + ctrlW / 2;
      prims.push(line([lx, abH], [lx, topY]));
      const said = [ab.port ?? "", ab.address ?? ""].filter(Boolean).join(" · ");
      if (said) prims.push(txt(lx + 1.2, abH + 3.8, said, DETAIL, "start"));
      if (ab.others.length) {
        let ox = cx + ctrlW + 5;
        for (const o of ab.others) {
          const [first, second] = lead(o.tag, o.description);
          const ow = Math.max(devW, textWidth(first, NOTE) + 2);
          prims.push(line([ox + ow / 2, abH], [ox + ow / 2, topY]));
          const o0 = prims.length;
          prims.push(box(ox, topY, ow, DEV_H));
          prims.push(txt(ox + ow / 2, topY + 0.6 + NOTE * 0.75, first, NOTE));
          if (second && described) prims.push(txt(ox + ow / 2, topY + 0.6 + NOTE * 0.75 + 1.9, second, DETAIL));
          if (o.address) prims.push(txt(ox + ow / 2, topY + 0.6 + NOTE * 0.75 + (described ? 3.8 : 1.9), o.address, DETAIL));
          ofTag(prims, o0, o.id ?? o.tag);
          ox += ow + 4;
        }
        prims.push(line([cx + ctrlW / 2, abH + 1.5], [ox - 4 - Math.max(devW, textWidth(ab.others[ab.others.length - 1]!.tag, NOTE) + 2) / 2, abH + 1.5]));
      }
      if (ab.net) for (let i = s; i < prims.length; i++) prims[i]!.net = ab.net;
    }
    const c0 = prims.length;
    prims.push(box(cx, topY, ctrlW, ctrlH));
    prims.push(txt(cx + ctrlW / 2, topY + 3, d.controller?.tag ?? "Controller", TAG, "middle", true));
    prims.push(txt(cx + ctrlW / 2, topY + 5.6, d.controller ? d.controller.description || "Controller" : "No controller yet", NOTE));
    ofTag(prims, c0, d.controller?.tag);
    return { topY, ctrlH, exitAt: (k) => topY + first + k * LANE, below: Math.max(topY + ctrlH, othersH ? topY + DEV_H : 0) };
  };
  const ctrlRight = cx + ctrlW;
  const othersRight = ab?.others.length ? cx + ctrlW + 5 + ab.others.reduce((a, o) => a + Math.max(devW, textWidth(o.tag, NOTE) + 2) + 4, 0) - 4 : 0;

  // ------------------------------------------------------------------ stacks and parts
  /** A stack's groups, measured at a width; a group's height drawn at a scratch place. */
  const groupH = (n: NetworkRun, w: number) => drawGroup(n, 0, 0, w, null, 0).h;
  type Stack = { groups: NetworkRun[] };
  type Part = { stacks: Stack[] };
  /** Lay the groups into parts: one stack where all fit the height, else two to a part, a group never split. */
  const layout = (): { parts: Part[]; stackW: (stacks: number, lanes1: number, lanes2: number) => number } => {
    const left = (lanes: number) => ctrlRight + 1 + lanes * LANE + 1;
    const stackW = (stacks: number, lanes1: number, lanes2: number) => {
      const l = left(lanes1);
      if (stacks === 1) return width - l;
      return (width - l - (1 + lanes2 * LANE + 1) - 3) / 2;
    };
    const top0 = (ab ? abH + 7 : 0) + 2 + (ab?.others.length ? DEV_H + 2 : 0);
    // One stack, everything: does it fit?
    const one = stackW(1, tops.length, 0);
    const tall = tops.reduce((a, n) => a + groupH(n, one) + 3, 0);
    if (!tops.length || top0 + tall <= height) return { parts: [{ stacks: [{ groups: [...tops] }] }], stackW };
    // Else two stacks a part, each filled to the height in port order. Both start under the second stack's lines,
    // which run across the top, and are as wide as the lanes beside them leave: how many each holds is found by
    // trying, measured at the widths those counts give, until it settles (a few rounds).
    const parts: Part[] = [];
    const hsAt = new Map<number, number[]>();
    const hs = (w: number) => {
      const key = Math.round(w * 100);
      if (!hsAt.has(key)) hsAt.set(key, tops.map((n) => groupH(n, w) + 3));
      return hsAt.get(key)!;
    };
    let i = 0;
    while (i < tops.length) {
      const topY = parts.length === 0 ? top0 : 2;
      const fill = (from: number, top: number, h: number[]): number => {
        let used = top;
        let k = from;
        while (k < tops.length && (k === from || used + h[k]! - 3 <= height)) used += h[k++]!;
        return k;
      };
      let [m1, m2] = [Math.min(tops.length - i, 6), 0];
      let a = i;
      let b = i;
      for (let round = 0; round < 8; round++) {
        const h = hs(stackW(2, Math.max(m1, 1), Math.max(m2, 1)));
        const top = topY + (m2 ? LANE * m2 + 2 : 0);
        a = fill(i, top, h);
        b = a < tops.length ? fill(a, top, h) : a;
        if (a - i === m1 && b - a === m2) break;
        [m1, m2] = [a - i, b - a];
      }
      parts.push({ stacks: [{ groups: tops.slice(i, a) }, ...(b > a ? [{ groups: tops.slice(a, b) }] : [])] });
      i = b;
    }
    return { parts, stackW };
  };
  const { parts, stackW } = layout();

  /** One part drawn from (0, 0). */
  const drawPart = (pi: number): { prims: Prim[]; w: number; h: number } => {
    const prims: Prim[] = [];
    const part = parts[pi]!;
    const [s1, s2] = [part.stacks[0]!, part.stacks[1]];
    const m1 = s1.groups.length;
    const m2 = s2?.groups.length ?? 0;
    const head = drawHead(prims, pi === 0, m1 + m2);
    let maxX = Math.max(ctrlRight, pi === 0 && ab ? cx + abW : 0, othersRight);
    let maxY = head.below;
    if (parts.length > 1) {
      const said = `${pi + 1} of ${parts.length}`;
      prims.push(txt(width - 1, 2.6, said, NOTE, "end"));
    }
    const stacks = part.stacks.length;
    const w = stackW(stacks, m1, m2);
    // Stack 1 starts right of its lanes; stack 2 right of stack 1 and its own lanes, in a gutter of their own.
    const x1 = ctrlRight + 1 + m1 * LANE + 1;
    const g2 = x1 + w + 1.5;
    const x2 = g2 + 1 + m2 * LANE + 1;
    // Stack 2's lines leave the controller above stack 1's and run across the top: stack 1 starts below them.
    const lanesTop = head.topY + (m2 ? head.exitAt(m2 - 1) - head.topY + 2 : 0);
    const contentTop = Math.max(lanesTop, pi === 0 && ab?.others.length ? head.topY + DEV_H + 2 : head.topY);
    const drawStack = (st: Stack, x: number, laneBase: number, exitBase: number, top: number) => {
      const m = st.groups.length;
      let y = top;
      st.groups.forEach((n, r) => {
        // A lower row leaves lower and turns nearer the controller.
        const ey = head.exitAt(exitBase + r);
        const lx = laneBase + (m - 1 - r) * LANE;
        const g = drawGroup(n, x, y, x + w, null, lx);
        // Its lane: out of the side, across to its turn, down to its row's line.
        const lane = line([ctrlRight, ey], [lx, ey], [lx, g.lineY]);
        lane.net = n.net.id;
        prims.push(lane, ...g.prims);
        maxX = Math.max(maxX, g.right);
        y += g.h + 3;
        maxY = Math.max(maxY, y - 3);
      });
    };
    // Stack 2's rows take the top exits, stack 1's those under them.
    if (s2) drawStack(s2, x2, g2 + 1, 0, head.topY + Math.max(0, lanesTop - head.topY));
    drawStack(s1, x1, ctrlRight + 1, m2, contentTop);
    if (pi === parts.length - 1) {
      let y = maxY;
      if (d.loose.length) {
        y += 5;
        prims.push(txt(2, y, `Comms, on no network: ${d.loose.join(", ")}`, NOTE, "start"));
      }
      if (!nets.length && !d.loose.length) {
        y += 5;
        prims.push(txt(2, y, "No networks yet: + Network, then put comms plant on one", NOTE, "start"));
      }
      maxY = y;
    }
    return { prims, w: Math.max(maxX, 40), h: maxY + 2 };
  };

  if (want >= 1) {
    const p = drawPart(Math.min(want, parts.length) - 1);
    return { ...p, parts: parts.length };
  }
  // Every part, one under the other (the Network view), each where a sheet would start.
  const prims: Prim[] = [];
  let y = 0;
  let w = 40;
  parts.forEach((_p, i) => {
    const p = drawPart(i);
    for (const q of p.prims) prims.push(shift(q, y));
    w = Math.max(w, p.w);
    y += p.h + (i < parts.length - 1 ? 8 : 0);
  });
  return { prims, w, h: y, parts: parts.length };
}

/** A prim moved down by dy. */
function shift(p: Prim, dy: number): Prim {
  if (!dy) return p;
  const v = ([x, y]: [number, number]): [number, number] => [x, y + dy];
  switch (p.t) {
    case "line":
    case "poly":
      return { ...p, pts: p.pts.map(v) };
    case "circle":
    case "ellipse":
      return { ...p, c: v(p.c) };
    case "arc":
      return { ...p, from: v(p.from), to: v(p.to) };
    default:
      return { ...p, at: v(p.at) };
  }
}

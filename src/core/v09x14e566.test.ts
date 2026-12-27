import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addNetwork } from "./network";
import { addNetSet, setGroups } from "./runs";
import { localGeometry, portPrims, textBounds, type Prim } from "./symbols";
import { elementTexts } from "./tags";

// v0.9 E566 (ruled 27 Dec 2026, 06:45): the LAN block's ETH under its socket, centred on it, and OUT under ETH, centred
// too; the block taller where they need it. Found on 0.9.157: ETH beside the socket, OUT under the two.
const blockOf = (run: string, lan: boolean) => ({ id: "b", symbol: "run", pos: [0, 0], rot: 0, tag: "", label: "", params: { run, lan, ret: false } }) as never;
type Text = Extract<Prim, { t: "text" }>;

function block(kind: "lan" | "bus") {
  const p = newProject("t");
  const net = addNetwork(p, kind, kind === "lan" ? "BACnet/IP" : "Modbus RTU");
  addNetSet(p, net.id, { device: "Room controller", count: 12, tagFrom: "RC-001", firstAddress: kind === "lan" ? "10.10.5.250" : "1" });
  const el = blockOf(setGroups(p, net)[0]!.id, kind === "lan");
  return localGeometry(el, elementTexts(el, p));
}
const textOf = (g: ReturnType<typeof block>, s: string) => g.prims.find((q) => q.t === "text" && q.text === s) as Text;
const ys = (pts: readonly (readonly [number, number])[]) => pts.map((q) => q[1]);

describe("v0.9 E566: the LAN block's ETH and OUT under its socket", () => {
  test("ETH under the socket, centred on it, clear of its foot", () => {
    const g = block("lan");
    const out = g.terminals.find((t) => t.name === "OE")!;
    const eth = textOf(g, "ETH");
    expect(eth.anchor).toBe("middle");
    expect(eth.at[0]).toBe(out.at[0]);
    const foot = Math.max(...portPrims("ethernet", out.at, "up").flatMap((q) => (q.t === "line" ? ys(q.pts) : [])));
    expect(textBounds(eth).y).toBeGreaterThan(foot);
  });

  test("OUT under ETH, centred too, clear of it; the lines under OUT, clear of it", () => {
    const g = block("lan");
    const eth = textOf(g, "ETH");
    const out = textOf(g, "OUT");
    expect(out.anchor).toBe("middle");
    expect(out.at[0]).toBe(eth.at[0]);
    const e = textBounds(eth);
    const o = textBounds(out);
    expect(o.y).toBeGreaterThanOrEqual(e.y + e.h);
    const first = g.prims.find((q) => q.t === "text" && /^RC-001 to RC-012/.test(q.text)) as Text;
    expect(textBounds(first).y).toBeGreaterThanOrEqual(o.y + o.h);
  });

  test("the block taller for them, by as much as its lines moved; a bus's block as it was", () => {
    const lan = block("lan");
    const bus = block("bus");
    expect(lan.body.h - bus.body.h).toBeCloseTo(1.9, 6);
    const firstOf = (g: typeof lan) => (g.prims.find((q) => q.t === "text" && /^RC-001 to RC-012/.test(q.text)) as Text).at[1];
    expect(firstOf(lan) - firstOf(bus)).toBeCloseTo(1.9, 6);
    expect(textOf(bus, "OUT").at[1]).toBe(3.4);
    expect(textOf(bus, "+").at[1]).toBe(1.6);
  });
});

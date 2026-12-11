/** v0.8.x13 step 14: the network diagram, a line a port, and the network the controller sits on (E323). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { FORMAT_VERSION, newProject } from "./model";
import { addNetwork, networkData, networkDiagram, updateNetwork } from "./network";
import { parseProject } from "./validate";

type Line = { t: "line"; pts: [number, number][]; dash?: boolean };
const lines = (prims: { t: string }[]) => prims.filter((p): p is Line => p.t === "line");
const texts = (prims: { t: string }[]) => prims.filter((p) => p.t === "text").map((p) => (p as unknown as { text: string }).text);

describe("E323: the network the controller sits on", () => {
  test("the format moves on; one network at most, kept in the file", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(68);
    const p = newProject("t");
    const a = addNetwork(p, "lan");
    const b = addNetwork(p, "lan");
    updateNetwork(p, a.id, { sitsOn: true, beyond: "to the site WAN" });
    updateNetwork(p, b.id, { sitsOn: true });
    expect([a.sitsOn, b.sitsOn]).toEqual([undefined, true]);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect(back.networks!.map((n) => [n.sitsOn, n.beyond])).toEqual([[undefined, "to the site WAN"], [true, undefined]]);
  });
  test("KS-01: the site LAN above the controller, dashed, by others, what's beyond it typed; not a column under it", () => {
    const { project: p } = buildKs01(null);
    const d = networkData(p);
    expect(d.above?.heading).toBe("Site LAN · BACnet/IP · 10.10.5.0/24");
    expect(d.above?.byOthers).toBe(true);
    expect([...d.lans, ...d.buses].some((n) => n.net.name === "Site LAN")).toBe(false);
    const dg = networkDiagram(d);
    expect(lines(dg.prims).some((l) => l.dash && l.pts[0]![1] === 0)).toBe(true);
    expect(texts(dg.prims)).toContain("by others · to the site WAN");
  });
});

describe("E323: a line a network", () => {
  test("each network leaves the controller's foot from a place of its own, and no two lines share a place", () => {
    const { project: p } = buildKs01(null);
    const d = networkData(p);
    const dg = networkDiagram(d);
    // Since step 16 (E324), a network leaving a gateway leaves its box, not the controller.
    const n = [...d.lans, ...d.buses].filter((x) => !x.from).length;
    // Lines that start on the controller's foot: one a network, each at its own x.
    const ctlTop = Math.max(...lines(dg.prims).filter((l) => l.dash && l.pts[0]![1] === 0).map((l) => l.pts[2]![1])) + 7;
    const feet = lines(dg.prims).filter((l) => l.pts.length === 4 && Math.abs(l.pts[0]![1] - (ctlTop + 7)) < 0.01);
    expect(feet.length).toBe(n);
    expect(new Set(feet.map((l) => l.pts[0]![0])).size).toBe(n);
  });
});

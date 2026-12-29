/** v0.8.x13 step 14: the network diagram, a line a port, and the network the controller sits on (E323). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
// KS-01 without its network concept (v0.9 E661 to E677): the diagram as drawn before the Draft (v0.9 E666), its cases.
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
  // Its subnet, *by others* and what's beyond it drawn till v0.9 E678 (R58): kept in the file, shown nowhere.
  test("KS-01: the site LAN above the controller, not a column under it; nothing of its addresses or what's beyond it", () => {
    const { project: p } = buildKs01(null, { concept: false });
    const d = networkData(p);
    // Plain Ethernet, the site's LAN having no protocol of its own (v0.9 E636).
    expect(d.above?.heading).toBe("Site LAN · plain Ethernet");
    expect([...d.lans, ...d.buses].some((n) => n.net.name === "Site LAN")).toBe(false);
    const dg = networkDiagram(d);
    expect(texts(dg.prims).some((t) => /by others|to the site WAN|10\.10\.5/.test(t))).toBe(false);
  });
});

describe("E323: a line a network", () => {
  test("each network leaves the controller from a place of its own, and no two lines share a place", () => {
    const { project: p } = buildKs01(null, { concept: false });
    const d = networkData(p);
    const dg = networkDiagram(d);
    // Since step 16 (E324), a network leaving a gateway leaves its box, not the controller.
    const n = [...d.lans, ...d.buses].filter((x) => !x.from).length;
    // Since v0.8.x14 (E325), from its side: a lane each, out, across to its turn and down, each at its own height and turn.
    const right = Math.max(...lines(dg.prims).filter((l) => l.pts.length === 3).map((l) => l.pts[0]![0]));
    const lanes = lines(dg.prims).filter((l) => l.pts.length === 3 && l.pts[0]![0] === right);
    expect(lanes.length).toBe(n);
    expect(new Set(lanes.map((l) => l.pts[0]![1])).size).toBe(n);
    expect(new Set(lanes.map((l) => l.pts[1]![0])).size).toBe(n);
  });
});

/** v0.9 E290: Network goes by the item, never its tag, and leads with its description. */
import { describe, expect, test } from "bun:test";
import { newProject, type Project } from "./model";
import { addController } from "./controllers";
import { addEquipment, addEquipmentPorts } from "./equipment";
import { addNetwork, networkData, putOnNetwork, updateNetwork } from "./network";
import { networkDiagram } from "./networkdraw";
import { updatePlant } from "./ops";

/** Two gateways not drawn (both *U?*), each on LAN 1, each with a bus on its own *COM A*. */
function twoGateways(): { p: Project; g1: string; g2: string; b1: string; b2: string } {
  const p = newProject("t");
  addController(p, "Outstation");
  const lan = addNetwork(p, "lan", "BACnet/IP");
  const g1 = addEquipment(p, "gateway");
  const g2 = addEquipment(p, "gateway");
  updatePlant(p, g1.id, { description: "Gateway 1" });
  updatePlant(p, g2.id, { description: "Gateway 2" });
  for (const g of [g1, g2]) {
    addEquipmentPorts(p, g.id, "ethernet", 1);
    addEquipmentPorts(p, g.id, "rs485", 1);
    putOnNetwork(p, [g.id], lan.id);
  }
  const b1 = addNetwork(p, "bus", "Modbus RTU");
  const b2 = addNetwork(p, "bus", "Modbus RTU");
  updateNetwork(p, b1.id, { port: { plant: g1.id, group: "COM A" } });
  updateNetwork(p, b2.id, { port: { plant: g2.id, group: "COM A" } });
  return { p, g1: g1.id, g2: g2.id, b1: b1.id, b2: b2.id };
}

/** Where a network's line drops from: its first upright line's x. */
const dropX = (prims: ReturnType<typeof networkDiagram>["prims"], net: string) => {
  const l = prims.find((x) => x.net === net && x.t === "line" && x.pts.length === 2 && x.pts[0]![0] === x.pts[1]![0]);
  return l && l.t === "line" ? l.pts[0]![0] : undefined;
};

describe("E290: by the item", () => {
  test("two gateways not drawn, a bus on each one's COM A: each bus drawn under its own", () => {
    const { p, b1, b2 } = twoGateways();
    const d = networkDiagram(networkData(p), 146);
    const x1 = dropX(d.prims, b1);
    const x2 = dropX(d.prims, b2);
    expect(x1).toBeDefined();
    expect(x2).toBeDefined();
    expect(x1).not.toBe(x2);
  });
});

describe("E290: led by the description", () => {
  const texts = (prims: ReturnType<typeof networkDiagram>["prims"], of: string) => prims.filter((x) => x.of === of && x.t === "text").map((x) => (x.t === "text" ? x.text : ""));
  test("a box reads its description first, its tag under it, left off while it's U?", () => {
    const { p, g1 } = twoGateways();
    const d = networkDiagram(networkData(p), 146);
    expect(texts(d.prims, g1)[0]).toBe("Gateway 1");
    expect(texts(d.prims, g1)).not.toContain("U?");
    updatePlant(p, g1, { tag: "U1-56" });
    expect(texts(networkDiagram(networkData(p), 146).prims, g1).slice(0, 2)).toEqual(["Gateway 1", "U1-56"]);
  });
  test("network equipment starts with a description to change, numbered: Gateway 3, Switch 1", () => {
    const { p } = twoGateways();
    expect(addEquipment(p, "gateway").description).toBe("Gateway 3");
    expect(addEquipment(p, "switch").description).toBe("Switch 1");
  });
  test("the box it leaves from by the item, grouped, its description first; never without a description", async () => {
    const { readFileSync } = await import("node:fs");
    const props = readFileSync(new URL("../web/components/NetProps.svelte", import.meta.url), "utf8");
    // The box it leaves from since v0.9 E675 (E643's interfaces before it), grouped, each reading its description first;
    // a row of its Properties since v0.9 E652, whose select draws a group as the step's did.
    expect(props).toContain('label: `${netName(project, it)} · ${Math.max(0, gs.length - used)} of ${gs.length} ${net.kind === "lan" ? "Ethernet" : "serial"} free`, group: it.module ? "Controller" : "Network equipment"');
    expect(readFileSync(new URL("../web/components/PropGrid.svelte", import.meta.url), "utf8")).toContain("{#if g.name}<optgroup label={g.name}>");
    // No Done to grey since v0.9 E651: an empty description is refused on its card and in its Properties.
    expect(props).toContain('if (!value.trim()) throw new OpError("Network equipment needs a description: Network names it by it");');
    const topo = readFileSync(new URL("../web/components/NetTopo.svelte", import.meta.url), "utf8");
    expect(topo).toContain('if (!v) return void editor.flash("Network equipment needs a description: Network names it by it");');
  });
});

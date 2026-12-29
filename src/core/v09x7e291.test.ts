/** v0.9 E291: a switch on a network is listed with its devices. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject } from "./model";
import { addController } from "./controllers";
import { addEquipment } from "./equipment";
import { addNetwork, moveOnNetwork, networkData, onNetworkList, putOnNetwork } from "./network";
import { networkMembers } from "./addresses";
import { addPlant, plantLabel } from "./ops";
import { setPlantDesign } from "./design";

function lan() {
  const p = newProject("t");
  addController(p, "Outstation");
  const net = addNetwork(p, "lan", "BACnet/IP");
  const a = addPlant(p, "PC-01", "Supervisor PC");
  setPlantDesign(p, a.id, { connects: "comms" });
  const sw = addEquipment(p, "switch");
  const b = addPlant(p, "PC-02", "Engineer's PC");
  setPlantDesign(p, b.id, { connects: "comms" });
  putOnNetwork(p, [a.id, sw.id, b.id], net.id);
  return { p, net, a, sw, b };
}

describe("E291: a switch on a network is listed with its devices", () => {
  test("in its place in the order, as a device; the diagram's rule stays (not drawn till something's wired through it)", () => {
    const { p, net, sw } = lan();
    expect(onNetworkList(p, net.id).map((x) => x.description)).toEqual(["Supervisor PC", "Switch 1", "Engineer's PC"]);
    const m = networkMembers(p, net);
    expect(m.map((x) => [x.item.description, !!x.switch])).toEqual([["Supervisor PC", false], ["Switch 1", true], ["Engineer's PC", false]]);
    const run = networkData(p).lans[0]!;
    expect(run.ids).not.toContain(sw.id);
    expect(run.switches ?? []).toEqual([]);
  });
  test("moved with the same ↑ and ↓, and taken off with ✕", () => {
    const { p, net, sw } = lan();
    moveOnNetwork(p, sw.id, -1);
    expect(onNetworkList(p, net.id).map((x) => plantLabel(x))).toEqual(["U?", "PC-01", "PC-02"]);
    putOnNetwork(p, [sw.id], "");
    expect(onNetworkList(p, net.id).map((x) => x.description)).toEqual(["Supervisor PC", "Engineer's PC"]);
  });
  test("its Properties say which network it's on, wherever it's wired on one (v0.9 E376), its card a ✕ where it's on it in Design only", () => {
    // Its page went with v0.9 E651 and E652 (the board's): set up on its card and in its Properties.
    const props = readFileSync(new URL("../web/components/NetProps.svelte", import.meta.url), "utf8");
    expect(props).toContain('shown: net ? `${net.name} · ${wired.has(it.id) ? "from the drawing" : "in Design only"}` : "On no network yet: drag it onto one"');
    const topo = readFileSync(new URL("../web/components/NetTopo.svelte", import.meta.url), "utf8");
    expect(topo).toContain("{#if n.item.network && !wiredNow.has(n.item.id)}");
  });
});

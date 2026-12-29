// v0.9 E672 (ruled 28 Dec 2026, 23:58, as on the board): the network side names things by their names, a tag shown only
// once it's given; Check's network findings too, the tag after in brackets.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "./model";
import { addPlant, setGroupPort } from "./ops";
import { addNetwork, givenTag, netName, netNamed, networkData, putOnNetwork, updateNetwork } from "./network";
import { netCell, netGroups, netSub } from "./netgrid";
import { networkSideChecks } from "./addresses";
import { buildCp01 } from "../bench/cp01";

describe("v0.9 E672: names first, a tag once it's given", () => {
  test("a box or device by its name; the controller by its own; a tag only once given", () => {
    const p = newProject("t");
    const aq = addPlant(p, "", "Air quality sensor, plant room");
    const gw = addPlant(p, "GW-01", "Gateway, BACnet/IP");
    const bare = addPlant(p, "TT-01", "");
    expect([netName(p, aq), givenTag(aq), netNamed(p, aq)]).toEqual(["Air quality sensor, plant room", "", "Air quality sensor, plant room"]);
    expect(netNamed(p, gw)).toBe("Gateway, BACnet/IP · GW-01");
    expect(netName(p, bare)).toBe("TT-01");
    const { project: c } = buildCp01(null);
    const host = c.plant.find((x) => x.module && c.networks!.some((n) => n.port?.plant === x.id))!;
    expect(netName(c, host)).toBe("AHU-01 controller");
  });
  test("the grid: Name before Tag, a tag not given blank; its heading names the box it leaves from", () => {
    const p = newProject("t");
    const lan = addNetwork(p, "lan");
    const aq = addPlant(p, "", "Air quality sensor, plant room");
    putOnNetwork(p, [aq.id], lan.id);
    const row = netGroups(p)[0]!.rows.find((r) => r.plant === aq.id)!;
    expect([netCell(p, row, "description").text, netCell(p, row, "tag").text]).toEqual(["Air quality sensor, plant room", ""]);
    const { project: c } = buildCp01(null);
    const fans = c.networks!.find((n) => n.name === "AHU fans bus")!;
    expect(netSub(c, fans)).toBe("Modbus RTU · Bus · off AHU-01 controller · COM A");
  });
  test("Check's network findings name by name, the tag after in brackets once given", () => {
    const p = newProject("t");
    const pins = { "1": { id: "A", group: "COM A" }, "2": { id: "B", group: "COM A" } };
    const host = addPlant(p, "A1", "Bus master", ["1", "2"], { pins });
    setGroupPort(p, host.id, "COM A", true);
    const net = addNetwork(p, "bus", "Modbus RTU");
    updateNetwork(p, net.id, { port: { plant: host.id, group: "COM A" } });
    putOnNetwork(p, [addPlant(p, "EM-01", "Meter 1").id, addPlant(p, "EM-02", "Meter 2").id], net.id);
    const said = networkSideChecks(p, () => ({ serial: ["BACnet MS/TP"], busMax: 1 })).map((f) => f.message);
    expect(said).toEqual([`${net.name} is Modbus RTU, which Bus master (A1)'s serial port doesn't speak (BACnet MS/TP)`, `${net.name} has 2 devices; Bus master (A1)'s port takes 1`]);
  });
  test("the grid's foot row takes a name; the concept names first", () => {
    const grid = readFileSync(join(import.meta.dir, "../web/components/NetworkGrid.svelte"), "utf8");
    expect(grid).toContain('cols: { description: "a device\'s name", tag: "or its tag, once drafted" }');
    expect(grid).toContain('const it = addPlant(p, "", name);');
    // The card's table, *Devices on it*, went with v0.9 E650: its devices are on the concept, named first.
    const view = readFileSync(join(import.meta.dir, "../web/components/NetworkView.svelte"), "utf8");
    expect(view).not.toContain("<th>Name</th><th>Tag</th><th>Port</th>");
    const topo = readFileSync(join(import.meta.dir, "../web/components/NetTopo.svelte"), "utf8");
    expect(topo).toContain('<span class="bt"><strong>{netName(editor.project, it)}</strong><small>{it.equipment ? portsText(it) : givenTag(it)}</small></span>');
    void networkData;
  });
});

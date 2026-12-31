// v0.9 E672 (ruled 28 Dec 2026, 23:58, as on the board): the network side names things by their names, a tag shown only
// once it's given; Check's network findings too, the tag after in brackets.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject, type PinInfo } from "./model";
import { addPlant } from "./ops";
import { addNetwork, givenTag, netName, netNamed, networkData, putOnNetwork, updateNetwork } from "./network";
import { netCell, netRows } from "./nettable";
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
    const row = netRows(p).find((r) => r.plant === aq.id)!;
    expect([netCell(p, row, "name").text, netCell(p, row, "tag").text]).toEqual(["Air quality sensor, plant room", ""]);
    const { project: c } = buildCp01(null);
    const fans = c.networks!.find((n) => n.name === "AHU fans bus")!;
    const bus = netRows(c).find((r) => r.kind === "net" && r.net === fans.id)!;
    expect((["type", "plug", "protocol"] as const).map((k) => netCell(c, bus, k).text)).toEqual(["Bus", "AHU-01 controller · COM A", "Modbus RTU"]);
  });
  test("Check's network findings name by name, the tag after in brackets once given", () => {
    const p = newProject("t");
    const pins: Record<string, PinInfo> = { "1": { id: "A", group: "COM A", port: true }, "2": { id: "B", group: "COM A", port: true } };
    const host = addPlant(p, "A1", "Bus master", ["1", "2"], { pins });
    const net = addNetwork(p, "bus", "Modbus RTU");
    updateNetwork(p, net.id, { port: { plant: host.id, group: "COM A" } });
    putOnNetwork(p, [addPlant(p, "EM-01", "Meter 1").id, addPlant(p, "EM-02", "Meter 2").id], net.id);
    const said = networkSideChecks(p, () => ({ serial: ["BACnet MS/TP"], busMax: 1 })).map((f) => f.message);
    expect(said).toEqual([`${net.name} is Modbus RTU, which Bus master (A1)'s serial port doesn't speak (BACnet MS/TP)`, `${net.name} has 2 devices; Bus master (A1)'s port takes 1`]);
  });
  test("the concept names first", () => {
    // The card's table, *Devices on it*, went with v0.9 E650: its devices are on the concept, named first.
    const view = readFileSync(join(import.meta.dir, "../web/components/NetworkView.svelte"), "utf8");
    expect(view).not.toContain("<th>Name</th><th>Tag</th><th>Port</th>");
    const topo = readFileSync(join(import.meta.dir, "../web/components/NetTopo.svelte"), "utf8");
    expect(topo).toContain('<span class="bt"><strong>{netName(editor.project, it)}</strong><small>{it.equipment ? portsText(it) : givenTag(it)}</small>{@render against(it.id)}</span>');
    void networkData;
  });
});

// v0.9 E636 (ruled 28 Dec 2026, 22:21, as on the board): a LAN with no protocol is plain Ethernet, and *None* is an
// answer; the site's LAN has none of its own; a bus keeps its protocol.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "./model";
import { addNetwork, asksProtocol, networkData, protocolAnswer, protocolWords, updateNetwork } from "./network";
import { networkDiagram } from "./networkdraw";
import { netCell, netRows } from "./nettable";
import { buildKs01 } from "../bench/ks01";

describe("v0.9 E636: None is an answer, a LAN's plain Ethernet", () => {
  test("a new LAN starts None, plain Ethernet; a bus Modbus RTU", () => {
    const p = newProject("t");
    const lan = addNetwork(p, "lan");
    const bus = addNetwork(p, "bus");
    expect([lan.protocol, bus.protocol]).toEqual(["", "Modbus RTU"]);
    expect(protocolAnswer(lan)).toBe("None: plain Ethernet");
    expect(protocolWords(lan)).toBe("plain Ethernet");
    updateNetwork(p, bus.id, { protocol: "" });
    // A bus with none: *None*, set; nothing said of it in its words.
    expect([protocolAnswer(bus), protocolWords(bus)]).toEqual(["None", ""]);
    updateNetwork(p, lan.id, { protocol: "BACnet/IP" });
    expect([protocolAnswer(lan), protocolWords(lan)]).toEqual(["BACnet/IP", "BACnet/IP"]);
  });
  test("the site's LAN has no protocol of its own: ticked, it goes; its words plain Ethernet; no Protocol to set", () => {
    const p = newProject("t");
    const lan = addNetwork(p, "lan", "BACnet/IP");
    expect(asksProtocol(lan)).toBe(true);
    updateNetwork(p, lan.id, { sitsOn: true });
    expect([lan.protocol, protocolWords(lan), asksProtocol(lan)]).toEqual(["", "plain Ethernet", false]);
    const bus = addNetwork(p, "bus", "BACnet MS/TP");
    expect(asksProtocol(bus)).toBe(true);
  });
  test("on the sheet and the grid's heading: a LAN with none, and the site's, plain Ethernet", () => {
    const p = newProject("t");
    const lan = addNetwork(p, "lan");
    const texts = networkDiagram(networkData(p)).prims.flatMap((x) => (x.t === "text" ? [x.text] : []));
    expect(texts.some((t) => /^LAN 1 · plain Ethernet · 0 devices$/.test(t))).toBe(true);
    const row = netRows(p).find((r) => r.net === lan.id)!;
    expect((["type", "plug", "protocol"] as const).map((k) => netCell(p, row, k).text)).toEqual(["LAN", "", "Plain Ethernet"]);
    const { project: ks } = buildKs01(null);
    expect(networkData(ks).above?.heading).toBe("Site LAN · plain Ethernet");
  });
});

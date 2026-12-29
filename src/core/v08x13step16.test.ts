/** v0.8.x13 step 16: network equipment on a sheet, traced, drawn, on Layout and the bill of materials (E324b). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
// KS-01 without its network concept (v0.9 E661 to E677): the diagram as drawn before the Draft (v0.9 E666), its cases.
import { toDraw } from "./design";
import { networkChain, networkData, networkDiagram } from "./network";
import { NET_SHEET_H } from "./networkdraw";
import { billOfMaterials } from "./schedules";
import { checkProject } from "./checks";

const ks = () => buildKs01(null, { concept: false });
const net = (p: ReturnType<typeof ks>["project"], name: string) => p.networks!.find((n) => n.name === name)!;
const texts = (prims: { t: string }[]) => prims.flatMap((x) => (x.t === "text" ? [(x as unknown as { text: string }).text] : []));

describe("E324b: traced as it's wired", () => {
  test("a patch point passes the cable straight through: the meter on ETH B, the patch point not a device", () => {
    const { project, plant } = ks();
    const ch = networkChain(project, net(project, "LAN straight"));
    expect(ch.drawn).toBe(true);
    expect(ch.devices.map((d) => d.id)).toEqual([plant.meter!.id]);
    expect(ch.via.get(plant.meter!.id)).toBe("");
  });
  test("a patch point is never loose comms, nor a box on the diagram", () => {
    const { project, plant } = ks();
    const d = networkData(project);
    expect(d.loose).not.toContain(plant.patchPoint!.tag);
    expect(texts(networkDiagram(d).prims)).not.toContain(plant.patchPoint!.tag);
  });
  // With its address under it till v0.9 E678 (R58).
  test("the gateway a device on the LAN through the switch, under the switch", () => {
    const { project, plant } = ks();
    const ch = networkChain(project, net(project, "LAN through a switch"));
    expect(ch.devices.map((d) => d.id)).toContain(plant.mbusGateway!.id);
    expect(ch.via.get(plant.mbusGateway!.id)).toBe(plant.netSwitch!.id);
    const run = networkData(project).lans.find((r) => r.net.name === "LAN through a switch")!;
    expect(run.devices).toContain(plant.mbusGateway!.tag);
    expect(texts(networkDiagram(networkData(project)).prims)).not.toContain("192.168.30.12");
  });
});

describe("E324b: a bus leaving the gateway's port", () => {
  test("named by its port and drawn from the gateway's box, not the controller's foot", () => {
    const { project, plant } = ks();
    const d = networkData(project);
    const mb = d.buses.find((r) => r.net.name === "M-Bus from the gateway")!;
    expect(mb.port).toBe(`${plant.mbusGateway!.tag} MBUS1`);
    // By the item since v0.9 E290.
    expect(mb.from).toBe(plant.mbusGateway!.id);
    const dg = networkDiagram(d);
    const t = texts(dg.prims);
    expect(t.some((x) => x.startsWith(`${plant.mbusGateway!.tag} MBUS1: M-Bus from the gateway`))).toBe(true);
    // Named one by one since v0.8.x14 (E329): its first and last tags.
    expect(t).toContain("HM-CHW-01 … HM-DHW-01");
    // Its line starts at the gateway box's foot: a box drawn with the gateway's tag, and a line from under it.
    const tagAt = (dg.prims.find((x) => x.t === "text" && (x as unknown as { text: string }).text === plant.mbusGateway!.tag) as unknown as { at: [number, number] }).at;
    const lines = dg.prims.filter((x) => x.t === "line") as unknown as { pts: [number, number][] }[];
    // Since v0.8.x14 (E325) a drop straight down from the box's foot to its row's line.
    expect(lines.some((l) => l.pts.length === 2 && Math.abs(l.pts[0]![0] - tagAt[0]) < 0.01 && l.pts[0]![1] > tagAt[1] && l.pts[1]![0] === l.pts[0]![0])).toBe(true);
  });
  test("the diagram fits its sheet: KS-01's is no taller than a sheet's drawing area", () => {
    const { project } = ks();
    // A sheet high (v0.8 E325): one part.
    const r = networkDiagram(networkData(project), 146, { height: NET_SHEET_H });
    expect(r.parts).toBe(1);
    expect(r.h).toBeLessThanOrEqual(NET_SHEET_H);
  });
});

describe("E324b: To draw, Layout and the bill of materials", () => {
  test("To draw: each piece of equipment under Networked Devices, a block each, drawn on the network sheet", () => {
    const { project, plant } = ks();
    const eq = toDraw(project).equipment;
    // With sheet 26's two converters (v0.8.x14, E330).
    expect(eq.map((t) => t.item.id).sort()).toEqual([plant.netSwitch!.id, plant.mbusGateway!.id, plant.patchPoint!.id, plant.pulseConverter!.id, plant.mediaConverter!.id].sort());
    expect(eq.every((t) => t.sheets.length === 1)).toBe(true);
    expect(toDraw(project).panel.some((t) => t.item.equipment)).toBe(false);
    const view = readFileSync(new URL("../web/components/ToDrawView.svelte", import.meta.url), "utf8");
    // A group of its list since v0.9 E418, a row each.
    expect(view).toContain("...lists.equipment.map((t) =>");
  });
  test("on the backplate by its device, so on the bill of materials; with none picked, by its description", () => {
    const { project, plant } = ks();
    const bom = billOfMaterials(project);
    for (const [it, part] of [[plant.netSwitch!, "NSW-10"], [plant.mbusGateway!, "GW-MB"], [plant.patchPoint!, "PB-2"]] as const)
      expect(bom.some((r) => r.part === part && r.tags.split(", ").includes(it.tag))).toBe(true);
    delete plant.mbusGateway!.device;
    const row = billOfMaterials(project).find((r) => r.tags.split(", ").includes(plant.mbusGateway!.tag))!;
    expect(row.item).toBe("Gateway, Ethernet to M-Bus (no device picked)");
  });
  test("Check: a piece of equipment with no device counted as a part with none", () => {
    const { project, plant } = ks();
    const before = checkProject(project).find((f) => /things have no device yet/.test(f.message))!.message;
    delete plant.mbusGateway!.device;
    const after = checkProject(project).find((f) => /things have no device yet/.test(f.message))!.message;
    const n = (m: string) => Number(/(\d+) of/.exec(m)![1]);
    expect(n(after)).toBe(n(before) + 1);
  });
});

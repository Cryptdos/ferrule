/** v0.8.x11 step 7c: a LAN is drawn as it's wired, through a plant marked as a switch (E293). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { networkMembers } from "./addresses";
import { checkProject } from "./checks";
import { setEquipmentKind } from "./equipment";
import { FORMAT_VERSION } from "./model";
import { isNetSwitch, networkChain, networkData, networkDiagram } from "./network";

const ks = () => buildKs01(null);
const lan = (p: ReturnType<typeof ks>["project"], name: string) => p.networks!.find((n) => n.name === name)!;
const texts = (prims: { t: string }[]) => prims.flatMap((x) => (x.t === "text" ? [(x as unknown as { text: string }).text] : []));

describe("E293: traced as it's wired", () => {
  test("through the switch: the display one device, the switch not one of them, the display under it", () => {
    const { project, plant } = ks();
    const ch = networkChain(project, lan(project, "LAN through a switch"));
    expect(ch.drawn).toBe(true);
    // Since v0.8.x13 (E324) the M-Bus gateway is on it too, under the switch.
    expect(ch.devices.map((d) => d.id)).toEqual([plant.display!.id, plant.mbusGateway!.id]);
    expect(ch.switches.map((s) => [s.item.id, s.via])).toEqual([[plant.netSwitch!.id, ""]]);
    expect(ch.via.get(plant.display!.id)).toBe(plant.netSwitch!.id);
  });
  test("straight: the meter off the controller, no switch", () => {
    const { project, plant } = ks();
    const ch = networkChain(project, lan(project, "LAN straight"));
    expect(ch.devices.map((d) => d.id)).toEqual([plant.meter!.id]);
    expect(ch.switches).toEqual([]);
    expect(ch.via.get(plant.meter!.id)).toBe("");
  });
  test("made a gateway, the switch is a device again (since v0.8.x13, E324: a switch is network equipment, not a tick)", () => {
    const { project, plant } = ks();
    setEquipmentKind(project, plant.netSwitch!.id, "gateway");
    expect(isNetSwitch(project, plant.netSwitch!)).toBe(false);
    expect(networkChain(project, lan(project, "LAN through a switch")).devices.map((d) => d.id)).toEqual([plant.netSwitch!.id, plant.display!.id, plant.mbusGateway!.id]);
  });
});

describe("E293's tick, turned round by E324", () => {
  test("a switch is network equipment made a switch; nothing on a plant or its device says so", () => {
    const { project, plant } = ks();
    expect(plant.netSwitch!.equipment).toBe("switch");
    expect(isNetSwitch(project, plant.netSwitch!)).toBe(true);
    expect(project.devices!.find((d) => d.id === plant.netSwitch!.device)!.kind).toBe("netEquipment");
  });
  test("the file keeps it, at format 69 or on", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(69);
  });
});

describe("E293: the drawing", () => {
  test("no box named Switch; the switch a box with its tag and description; two devices on that LAN", () => {
    const { project, plant } = ks();
    const t = texts(networkDiagram(networkData(project)).prims);
    expect(t).not.toContain("Switch");
    expect(t).toContain(plant.netSwitch!.tag);
    expect(t).toContain("Network switch, ten ports");
    // Its subnet in its heading till v0.9 E678 (R58).
    expect(t.some((x) => /LAN through a switch · BACnet\/IP · 2 devices$/.test(x))).toBe(true);
    // Its heading on one line where its row is wide enough (v0.8 E325).
    expect(t.some((x) => /^U18-11 ETH B: LAN straight · BACnet\/IP · 1 device$/.test(x))).toBe(true);
  });
  test("each heading clear of every line", () => {
    const { project } = ks();
    const { prims } = networkDiagram(networkData(project));
    const heads = prims.filter((x) => x.t === "text" && / · \d+ devices?$/.test((x as { text: string }).text)) as { at: [number, number]; text: string; size: number }[];
    const lines = prims.filter((x) => x.t === "line") as { pts: [number, number][] }[];
    for (const h of heads) {
      const box = { x0: h.at[0], x1: h.at[0] + h.text.length * h.size * 0.5, y0: h.at[1] - h.size, y1: h.at[1] };
      for (const l of lines)
        for (let i = 1; i < l.pts.length; i++) {
          const [a, b] = [l.pts[i - 1]!, l.pts[i]!];
          const crosses = a[0] === b[0] ? a[0] > box.x0 && a[0] < box.x1 && Math.max(a[1], b[1]) > box.y0 && Math.min(a[1], b[1]) < box.y1 : a[1] > box.y0 && a[1] < box.y1 && Math.max(a[0], b[0]) > box.x0 && Math.min(a[0], b[0]) < box.x1;
          expect(crosses).toBe(false);
        }
    }
  });
  test("CP-02: its switch marked; its LAN not wired, the display straight off", () => {
    const { project, plant } = buildCp02(null);
    expect(isNetSwitch(project, plant.NSW!)).toBe(true);
    const d = networkData(project);
    expect(d.lans[0]!.devices).toEqual([plant.DSP!.tag]);
    expect(d.lans[0]!.switches).toBeUndefined();
  }, 30_000);
});

describe("E293: addresses", () => {
  test("the switch's row headed as the switch; nothing asked of it", () => {
    const { project, plant } = ks();
    const m = networkMembers(project, lan(project, "LAN through a switch"));
    expect(m.map((x) => [x.item.id, x.host, !!x.switch])).toEqual([
      [plant.gateway!.id, true, false],
      [plant.netSwitch!.id, false, true],
      [plant.display!.id, false, false],
      [plant.mbusGateway!.id, false, false],
    ]);
    expect(checkProject(project).some((f) => /no address yet/.test(f.message))).toBe(false);
  });
  test("LAN and Bus, and no *LAN, off a switch*", () => {
    const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
    // Chips in its Kind step since v0.8 E348; since v0.9 E648 and E652 (the board's), a network's kind is the one it's made
    // as, off its box on the concept, a bus or a LAN, and read in its Properties.
    const topo = web("NetTopo.svelte");
    expect(topo).toContain('addNetworkOff(p, from, "bus")');
    expect(topo).toContain('addNetworkOff(p, from, "lan")');
    expect(web("NetProps.svelte")).toContain('shown: net.kind === "lan" ? "LAN" : "Bus", editor: { kind: "read" }');
    for (const f of ["NetworkView.svelte", "NetTopo.svelte", "NetProps.svelte", "NetAddWindow.svelte"]) expect(web(f)).not.toContain("off a switch");
  });
});

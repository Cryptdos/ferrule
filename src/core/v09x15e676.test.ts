// v0.9 E676 (ruled 28 Dec 2026, 20:53, as drafted; turning round in part v0.8 E324): network equipment found and
// placed as other panel parts. Design's list has it under a group of its own, *Network equipment*, after *Panel*, found
// by its search, its page as any part's, its set-up the Network view's; in Panel it's offered to place once it's on a
// network, the network drawing being its drawing, with no block drawn.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "./model";
import { designGroups, systemGroups } from "./design";
import { addEquipment, addEquipmentPorts } from "./equipment";
import { addNetwork, putOnNetwork, setLeavesFrom } from "./network";
import { gaCandidates, kindPlural } from "./ga";
import { addPlant, plantLabel } from "./ops";
import { buildKs01 } from "../bench/ks01";

describe("v0.9 E676: Design's list", () => {
  test("network equipment a group of its own after Panel; the systems' groups as they were", () => {
    const p = newProject("t");
    const fan = addPlant(p, "F");
    const sw = addEquipment(p, "switch");
    expect(designGroups(p).map((g) => [g.name, g.plant.map((x) => x.id)])).toEqual([
      ["Network equipment", [sw.id]],
      ["", [fan.id]],
    ]);
    // Schedules, the grid and To draw read the systems' groups, which still leave it out.
    expect(systemGroups(p).flatMap((g) => g.plant.map((x) => x.id))).toEqual([fan.id]);
  });
  test("KS-01: after Panel, its patch point among it, found by its tag", () => {
    const { project } = buildKs01(null);
    const gs = designGroups(project);
    expect(gs[0]!.panel).toBe(true);
    expect(gs[1]!.name).toBe("Network equipment");
    const pp = gs[1]!.plant.find((x) => x.equipment === "patch")!;
    expect(pp.description).toBe("Patch point, two RJ45");
    expect(plantLabel(pp).startsWith("X")).toBe(true);
  });
  test("the list: its head, no drag into a system; its page with Set it up in Network", () => {
    const read = (f: string) => readFileSync(join(import.meta.dir, "../web", f), "utf8");
    const list = read("components/PlantList.svelte");
    expect(list).toContain("const groups = $derived(designGroups(editor.project)");
    expect(list).toContain('{g.equipment ? "Network equipment" : g.panel ? "Panel" : "No system"}');
    expect(list).toContain("groups.filter((g) => !g.equipment).map((g) =>");
    const page = read("components/PlantPage.svelte");
    expect(page).toContain("{#if plant && plant.equipment}");
    expect(page).toContain('onclick={() => editor.goToEquipment(plant.id)} title="Design\'s Network view with it picked">Set it up in Network →</button>');
    expect(read("editor.svelte.ts")).toContain('this.designView = "network";\n    this.networkEquip = id;');
    // Picked on the concept, its properties opened (v0.9 E652).
    expect(read("components/NetworkView.svelte")).toContain('editor.networkEquip = "";\n      pickOn({ of: id });');
  });
});

describe("v0.9 E676: Panel offers it once it's on a network", () => {
  function rig() {
    const p = newProject("t");
    const sw = addEquipment(p, "switch");
    addEquipmentPorts(p, sw.id, "ethernet", 4);
    const cv = addEquipment(p, "converter");
    addEquipmentPorts(p, cv.id, "ethernet", 1);
    addEquipmentPorts(p, cv.id, "rs485", 1);
    return { p, sw, cv };
  }
  const offered = (p: ReturnType<typeof rig>["p"]) => gaCandidates(p, () => "").filter((c) => c.kind === "Network equipment").map((c) => c.modules![0]!.id);
  test("on no network, not offered: it waits for a network or its block", () => {
    const { p } = rig();
    expect(offered(p)).toEqual([]);
  });
  test("on a network, or a network leaving it, offered under Network equipment with no block drawn", () => {
    const { p, sw, cv } = rig();
    const lan = addNetwork(p, "lan");
    putOnNetwork(p, [sw.id], lan.id);
    expect(offered(p)).toEqual([sw.id]);
    const bus = addNetwork(p, "bus");
    setLeavesFrom(p, bus.id, cv.id);
    expect(offered(p).sort()).toEqual([sw.id, cv.id].sort());
    expect(kindPlural("Network equipment")).toBe("Network equipment");
  });
  test("KS-01: its network equipment drawn, offered under Network equipment", () => {
    const { project } = buildKs01(null);
    const kinds = new Set(gaCandidates(project, () => "").filter((c) => c.modules?.some((m) => project.plant.find((x) => x.id === m.id)?.equipment)).map((c) => c.kind));
    expect([...kinds]).toEqual(["Network equipment"]);
  });
});

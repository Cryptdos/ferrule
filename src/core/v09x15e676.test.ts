// v0.9 E676 (ruled 28 Dec 2026, 20:53, as drafted; turning round in part v0.8 E324): network equipment found and
// placed as other panel parts. Design's list has it under a group of its own, *Network equipment*, after *Panel*, found
// by its search, its page as any part's, its set-up the Network view's; in Panel it's offered to place once it's on a
// network, the network drawing being its drawing, with no block drawn.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { newProject } from "./model";
import { systemGroups } from "./design";
import { addEquipment, addEquipmentPorts } from "./equipment";
import { addNetwork, putOnNetwork, setLeavesFrom } from "./network";
import { gaCandidates, kindPlural } from "./ga";
import { netRows } from "./nettable";
import { addPlant, plantLabel } from "./ops";
import { buildKs01 } from "../bench/ks01";

describe("v0.9 E676: in Design", () => {
  test("no system's group has it: Schedules, the grid and To draw leave it out", () => {
    const p = newProject("t");
    const fan = addPlant(p, "F");
    addEquipment(p, "switch");
    expect(systemGroups(p).flatMap((g) => g.plant.map((x) => x.id))).toEqual([fan.id]);
  });
  // Design's list had a group for it; Equipment's grid has none (v0.9 E705): its rows are the Network view's grid's (v0.9 E791).
  test("KS-01: every one of its equipment a row of the Network view's grid", () => {
    const { project } = buildKs01(null);
    const eq = project.plant.filter((x) => x.equipment).map((x) => x.id);
    expect(eq.length).toBeGreaterThan(0);
    const rows = netRows(project).flatMap((r) => r.plant ?? []);
    for (const id of eq) expect(rows).toContain(id);
  });
  test("gone to from a sheet, Panel or Check, it's picked in Network, as it isn't on Equipment's grid; every way there is the one", () => {
    const web = (f: string) => readFileSync(join(import.meta.dir, "../web", f), "utf8");
    const ed = web("editor.svelte.ts");
    expect(ed).toContain('if (item?.equipment) return void ((this.designView = "network"), (this.networkEquip = id));');
    expect(ed).toContain('if (kind === "plant") return this.goToPlant(rest.join(":"));');
    expect(web("components/Props.svelte")).toContain("if (item) editor.goToPlant(item.id);");
    expect(web("showfinding.ts")).toContain("return editor.goToPlant(plant, point);");
    expect(web("components/ChecksDialog.svelte").split("editor.goToPlant(").length - 1).toBe(2);
    for (const f of ["components/Props.svelte", "components/ChecksDialog.svelte", "showfinding.ts"]) expect(web(f)).not.toContain('designView = "equipment"');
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

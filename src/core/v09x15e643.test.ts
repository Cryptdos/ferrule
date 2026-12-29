// v0.9 E643 (ruled 28 Dec 2026, 23:58, as on the board): a network's *Port* is its *Interface*, offered only where a
// network can leave, the controller's named as the controller's; the site's LAN has none.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { buildCp02 } from "../bench/cp02";
import { interfaceName, interfaceOptions } from "./network";

describe("v0.9 E643: a network's interface", () => {
  test("named as whose it is: the controller's as the controller's, a box by its description and tag", () => {
    const { project: c } = buildCp02(null);
    const bms = c.networks!.find((n) => n.name === "BMS network")!;
    expect(interfaceName(c, bms)).toMatch(/^Plant room controller A15-21 · /);
    const { project: k } = buildKs01(null);
    const bus = k.networks!.find((n) => n.name === "Bus with sets")!;
    expect(interfaceName(k, bus)).toBe("Bus master, RS-485 U20-9 · COM A");
  });
  test("offered only where a network can leave: the controller's first, then equipment's, then other comms off any network", () => {
    const { project: c } = buildCp02(null);
    const bms = c.networks!.find((n) => n.name === "BMS network")!;
    expect(interfaceOptions(c, bms).map((g) => g.group)).toEqual(["Plant room controller A15-21", "Network equipment"]);
    const { project: k } = buildKs01(null);
    const lan = k.networks!.find((n) => n.name === "LAN with a set")!;
    const labels = interfaceOptions(k, lan).flatMap((g) => g.options.map((o) => o.label));
    // KS-01's controller has no interface of its own; its devices on networks (the display, the meters) aren't offered.
    expect(interfaceOptions(k, lan)[0]!.group).toBe("Network equipment");
    expect(labels.some((l) => /^Network switch, ten ports U18-33 · /.test(l))).toBe(true);
    const onNets = k.plant.filter((p) => !p.module && !p.equipment && p.network);
    for (const d of onNets) expect(labels.some((l) => l.includes(`${d.description}`) && l.includes(d.tag))).toBe(false);
  });
  test("the step: Interface, none on the site's LAN; the schedule's column Interface", () => {
    const view = readFileSync(join(import.meta.dir, "../web/components/NetworkView.svelte"), "utf8");
    expect(view).toContain('...(net.sitsOn ? [] : [{ key: "port", label: "Interface", hint: "the interface it leaves from"');
    expect(view).toContain("{#each interfaceOptions(editor.project, net) as g (g.group)}");
    const sched = readFileSync(join(import.meta.dir, "../web/components/SchedulesDialog.svelte"), "utf8");
    expect(sched).toContain('["port", "Interface"]');
  });
});

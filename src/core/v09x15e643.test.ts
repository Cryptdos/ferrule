// v0.9 E643 (ruled 28 Dec 2026, 23:58, as on the board): a network's *Port* is its *Interface*, offered only where a
// network can leave, the controller's named as the controller's; the site's LAN has none.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import { buildCp02 } from "../bench/cp02";
import { interfaceName } from "./network";

describe("v0.9 E643: a network's interface", () => {
  test("named as whose it is: the controller's as the controller's, a box by its description and tag", () => {
    const { project: c } = buildCp02(null);
    const bms = c.networks!.find((n) => n.name === "BMS network")!;
    expect(interfaceName(c, bms)).toMatch(/^Plant room controller A15-21 · /);
    const { project: k } = buildKs01(null);
    const bus = k.networks!.find((n) => n.name === "Bus with sets")!;
    expect(interfaceName(k, bus)).toBe("Bus master, RS-485 U20-9 · COM A");
  });
  // Offered as interfaces, the controller's first (E643), till v0.9 E675 made it the box, its port the drawing's: the
  // boxes offered are E675's test's.
  test("the step: none on the site's LAN (Leaves from since E675); the schedule's column Interface", () => {
    const view = readFileSync(join(import.meta.dir, "../web/components/NetworkView.svelte"), "utf8");
    expect(view).toContain('...(net.sitsOn ? [] : [{ key: "port", label: "Leaves from"');
    const sched = readFileSync(join(import.meta.dir, "../web/components/SchedulesDialog.svelte"), "utf8");
    expect(sched).toContain('["port", "Interface"]');
  });
});

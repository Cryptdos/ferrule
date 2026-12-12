/** v0.8.x15 step 5: CP-01's meters as sets (E336). */
import { describe, expect, test } from "bun:test";
import { buildCp01 } from "./cp01";
import { checkProject } from "../core/checks";
import { networkData } from "../core/network";
import { blockListing, setGroups } from "../core/runs";

const { project: p, modules } = buildCp01(null);
const meters = p.networks!.find((n) => n.name === "Meters bus")!;

describe("E336: CP-01's meters as sets", () => {
  test("two named sets, listed, the bus's port COM B; no meter is plant", () => {
    expect(meters.port).toEqual({ plant: modules[1]!.id, group: "COM B" });
    const block = p.pages.find((pg) => pg.title === "Meters bus")!.elements.find((e) => e.symbol === "run")!;
    const listing = blockListing(block);
    expect(meters.sets!.map((s) => [s.device, s.names!.map((x) => x.tag).join(" "), listing.get(s.id)])).toEqual([
      ["Heat meter", "HM-01 HM-02 HM-03 HM-04", 0],
      ["Electricity meter", "EM-01 EM-02 EM-03 EM-04", 0],
    ]);
    expect(p.plant.some((x) => /^(HM|EM)-0\d$/.test(x.tag))).toBe(false);
  });
  test("its block is on its own sheet after the controller's modules (E344), wired from COM B through X4 by link ends; Check doesn't say it's unconnected", () => {
    const i = p.pages.findIndex((pg) => pg.title === "Meters bus");
    expect(p.pages[i - 1]!.title).toBe("Controller: modules");
    const last = p.pages[i]!;
    const block = last.elements.find((e) => e.symbol === "run")!;
    expect(block.params.run).toBe(setGroups(p, meters)[0]!.id);
    expect(last.elements.filter((e) => e.symbol === "terminal" && e.params.strip === "X4").length).toBe(3);
    expect(last.elements.filter((e) => e.symbol === "link").length).toBe(3);
    expect(checkProject(p).some((f) => /Networked Devices block isn't connected/.test(f.message))).toBe(false);
  });
  test("the diagram: two stacked boxes on the meters bus, eight devices", () => {
    const run = networkData(p).buses.find((n) => n.net.id === meters.id)!;
    expect(run.runs!.flatMap((r) => r.sets.map((x) => x.tags))).toEqual(["HM-01 … HM-04", "EM-01 … EM-04"]);
    expect(run.port).toBe("COM B");
  });
});

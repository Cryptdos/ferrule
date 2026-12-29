// v0.9 E661 to E668 (ruled 28 Dec 2026, as on the network board): the concept in the Network view, in the diagram's place
// till the view is reshaped round it (v0.9 E648, PR 11); a device's unit load in Devices (E668).
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (name: string) => readFileSync(join(import.meta.dir, "components", name), "utf8");

describe("v0.9 E661: the concept beside the diagram", () => {
  const view = read("NetworkView.svelte");
  test("*Concept | Draft* at the concept's top, kept on this machine (v0.9 E639; *Diagram | Concept* on its card in PR 10)", () => {
    expect(view).toContain('const VIEW = "ferrule.network.view";');
    expect(view).toContain('onclick={() => setView("concept")}');
    expect(view).toContain('onclick={() => setView("draft")}');
    expect(view).toContain("<NetTopo ");
  });
  test("the concept: buckets, boxes with their interfaces, ports counted by kind, a bus's load with its why", () => {
    const topo = read("NetTopo.svelte");
    expect(topo).toContain("lanTree(");
    expect(topo).toContain("kindCounts(");
    expect(topo).toContain("busLoads(");
    expect(topo).toContain("beyond the panel");
    // Ferrule's own icons for the equipment (v0.9 E662), not the board's.
    expect(topo).toContain("equipmentIcon(");
  });
  test("a two-way converter's *Links up by*: *Worked out: Fibre*, as the concept works it out (v0.9 E663, E668), in its Properties (v0.9 E652)", () => {
    const props = readFileSync(join(import.meta.dir, "components/NetProps.svelte"), "utf8");
    expect(props).toContain("const worked = linkUpKind(project, it);");
    expect(props).toContain('{ value: "", label: `Worked out${worked ? `: ${kindLabel(worked)}` : ""}` }');
  });
  test("a drag held in one place while it's on", () => {
    expect(read("netdrag.svelte.ts")).toContain("export const drag = $state<{ what: Dragged | null }>({ what: null });");
  });
});

describe("v0.9 E668: a device's unit load, a decimal as its data sheet gives it", () => {
  test("in Devices, under *Network*: a number box that takes thousandths, a whole one where empty", () => {
    const props = read("DeviceProps.svelte");
    expect(props).toContain('add({ id: "unitLoad", category: c, label: "Unit load"');
    expect(props).toContain('editor: { kind: "number", unit: "UL", min: 0.001, step: 0.001, placeholder: "1" }');
    expect(props).toContain("isn't a unit load: a figure above 0, as its data sheet gives it (0.18, say)");
  });
});

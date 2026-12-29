/** v0.9.x8 PR 2: Design follows Draft on networks (E376). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { networkMembers } from "./addresses";
import { checkProject } from "./checks";
import { devicesOn, putOnNetwork, wiredOn } from "./network";
import { addPlant, plantLabel } from "./ops";

const ks = () => buildKs01(null).project;
const net = (p: ReturnType<typeof ks>, name: string) => p.networks!.find((n) => n.name === name)!;
const by = (p: ReturnType<typeof ks>, name: string) => Object.fromEntries(networkMembers(p, net(p, name)).filter((m) => !m.host).map((m) => [plantLabel(m.item), m.by]));

describe("v0.9 E376: what the wiring puts on a network is on it in Design", () => {
  test("KS-01's wired devices are on their networks from the drawing", () => {
    const p = ks();
    expect(by(p, "LAN through a switch")).toEqual({ "U18-33": "drawing", "P18-55": "drawing", "U18-60": "drawing" });
    expect(by(p, "LAN straight")).toEqual({ "P18-33": "drawing" });
  });

  test("taken off in Design, a wired device stays on it from the drawing, and Check says nothing", () => {
    const p = ks();
    const meter = p.plant.find((x) => plantLabel(x) === "P18-55")!;
    putOnNetwork(p, [meter.id], "");
    expect(devicesOn(p, net(p, "LAN through a switch").id)).toContain(meter);
    expect(by(p, "LAN through a switch")["P18-55"]).toBe("drawing");
    expect(checkProject(p).some((f) => f.message.includes("P18-55") && /Design/.test(f.message))).toBe(false);
  });

  test("Design still adds what isn't drawn yet, marked in Design only", () => {
    const p = ks();
    const pc = addPlant(p, "PC-01", "Engineer's PC", [], { connects: "comms" } as never);
    putOnNetwork(p, [pc.id], net(p, "LAN straight").id);
    expect(by(p, "LAN straight")).toEqual({ "P18-33": "drawing", "PC-01": "design" });
    expect(wiredOn(p).has(pc.id)).toBe(false);
  });

  test("wired to one network and put on another in Design: the one thing Check says", () => {
    const p = ks();
    const meter = p.plant.find((x) => plantLabel(x) === "P18-33")!;
    meter.network = net(p, "Site LAN").id;
    const said = checkProject(p).filter((f) => f.message.startsWith("P18-33 is wired on"));
    expect(said.map((f) => f.message)).toEqual([expect.stringMatching(/^P18-33 is wired on LAN straight from .+, and put on Site LAN in Design$/)]);
    // It's on the one it's wired on.
    expect(devicesOn(p, net(p, "LAN straight").id)).toContain(meter);
    expect(devicesOn(p, net(p, "Site LAN").id)).not.toContain(meter);
  });

  test("Network says from the drawing or in Design only; X9's note and its + are gone", () => {
    const v = readFileSync("src/web/components/NetworkView.svelte", "utf8");
    expect(v).not.toContain("wired on it, not on it in Design");
    expect(v).not.toContain('class="put"');
    // The cards under the diagram went with v0.9 E650: what's picked says it in its Properties, and only what's on it in
    // Design only has a ✕ on the concept.
    const props = readFileSync("src/web/components/NetProps.svelte", "utf8");
    expect(props).toContain('shown: `${net.name} · ${wired ? "from the drawing" : "in Design only"}`');
    expect(readFileSync("src/web/components/NetTopo.svelte", "utf8")).toContain('{#if !wiredNow.has(it.id)}<button class="chipx" title="Take it off its network"');
    expect(readFileSync("src/web/components/PlantSetUp.svelte", "utf8")).toContain("(from the drawing)");
  });
});

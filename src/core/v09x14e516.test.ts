import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { AvoidLib } from "libavoid-js";
import { buildBms01 } from "../bench/bms01";
import { deviceCell, givesPower, givingDraw, givingEfficiency } from "./devices";
import { deviceChips } from "./drives";
import { compile, initialState } from "./sim";
import { rolesAsGuessed } from "./testing";
import { supplyLoads } from "./supplyload";
import type { Project } from "./model";

await AvoidLib.load();

// v0.9 E516: a device that gives power draws what it gives (ruled 21:34, on mock-up 03). Found on 0.9.153: a power supply
// module's *Draw* read as if it were the whole, though Simulate added its modules' draws to it, with no efficiency.
const fig = (p: Project) => {
  const c = compile(rolesAsGuessed(p));
  const r = supplyLoads(p, c, initialState(c));
  return r.supplies.find((x) => /24V out/.test(x.name))!;
};

describe("v0.9 E516: no Draw box on a device that gives; its draw worked out", () => {
  test("a giving device's draw reads what it gives ÷ its efficiency: 85% unless set, a transformer's 100%", () => {
    expect(givesPower({ gives: { v: 24, ac: false } })).toBe(true);
    expect(givesPower({})).toBe(false);
    expect(givingEfficiency({}, "module")).toBe(0.85);
    expect(givingEfficiency({}, "transformer")).toBe(1);
    expect(givingEfficiency({ efficiency: 0.9 }, "plant")).toBe(0.9);
    expect(givingDraw({}, "module")).toBe("what it gives ÷ 85%");
    // Its Draw cell and chip: never *not set*.
    expect(deviceCell({ gives: { v: 24, ac: false } }, "va", "module")).toMatchObject({ text: "what it gives ÷ 85%", unset: false });
    expect(deviceCell({}, "va", "module")).toMatchObject({ unset: true });
    expect(deviceChips({ gives: { v: 24, ac: false } }, "module").find((c) => c.key === "va")).toMatchObject({ unset: false });
  });
  test("a controller's power supply module that gives carries what its modules draw ÷ its efficiency, none of its own", () => {
    const { project: p, modules } = buildBms01(AvoidLib.getInstance());
    const base = fig(p).worstVa;
    const mods = Object.values(modules);
    // Each module's device draws 3 VA: the power supply module's too, as before E516, while it gives nothing.
    const devs = new Map(mods.map((m) => [m.device!, p.devices!.find((d) => d.id === m.device)!]));
    for (const d of devs.values()) d.va = 3;
    const before = fig(p).worstVa;
    expect(before - base).toBeCloseTo(mods.length * 3, 6);
    // Its device gives 24 V: its own 3 VA goes, its modules' are ÷ 85%.
    const psu = mods.find((m) => (m.points ?? []).some((q) => q.form === "supply-in"))!;
    const psuDev = p.devices!.find((d) => d.id === psu.device)!;
    if ([...devs.values()].filter((d) => d === psuDev).length !== 1) throw new Error("the power supply module shares its device");
    psuDev.gives = { v: 24, ac: false };
    const others = mods.filter((m) => m.device !== psu.device).length;
    expect(fig(p).worstVa - base).toBeCloseTo((others * 3) / 0.85, 6);
    psuDev.efficiency = 0.9;
    expect(fig(p).worstVa - base).toBeCloseTo((others * 3) / 0.9, 6);
  });
  test("a transformer, a PSU or a UPS the same: a draw typed on one that gives isn't added", () => {
    const sl = readFileSync(new URL("./supplyload.ts", import.meta.url), "utf8");
    expect(sl).toContain("return givesPower(d) ? undefined : positive(d?.va);");
    expect(sl).toContain("const passed = givesPower(psu) ? sum / givingEfficiency(psu!, psu!.kind ?? \"\") : sum;");
  });
  test("its page's Draw row reads it, nothing to type; Efficiency's placeholder its default", () => {
    const props = readFileSync(new URL("../web/components/DeviceProps.svelte", import.meta.url), "utf8");
    expect(props).toContain('shown: `Worked out: ${givingDraw(d, d.kind ?? "")}`, editor: { kind: "read" }');
    expect(props).toContain('placeholder: String(Math.round(givingEfficiency({}, d.kind ?? "") * 100))');
  });
});

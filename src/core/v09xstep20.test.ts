import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import * as ga from "./ga";
import { FORMAT_VERSION } from "./model";
import { updateProjectDevice } from "./ops";
import { parseProject } from "./validate";

const web = (f: string) => readFileSync(join(import.meta.dir, "../web/components", f), "utf8");
const g = ga as unknown as Record<string, (...a: unknown[]) => unknown>;

describe("v0.9 E26: a selector's and a rotary handle's positions at set angles", () => {
  const { project: p } = buildKs01(null);
  const sel = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "selector" && e.params.positions === "3" && e.device)!;
  const iso = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "isolator" && e.device)!;

  test("the usual where none is set: a selector's spread over the top, a lever's 0 at 12 and I at 9 (v0.9 E189)", () => {
    expect(g.selectorAngles!(p, sel)).toEqual([-45, 0, 45]);
    expect(g.handleAngles!(p, iso)).toEqual([0, -90]);
    expect(g.clockText!(-45)).toBe("about 10:30");
    expect(g.clockText!(90)).toBe("3");
    expect(g.clockText!(180)).toBe("6");
  });

  test("set on the device in 7.5° steps: a larger switch at 9, 12, 3; a handle turning 6 to 9", () => {
    updateProjectDevice(p, sel.device!, { angles: [-90, 0, 90] } as never);
    expect(g.selectorAngles!(p, sel)).toEqual([-90, 0, 90]);
    // Simulate's knob: position 1 is the left.
    expect(g.selectorAngle!(sel, 1, p)).toBe(-90);
    updateProjectDevice(p, iso.device!, { angles: [180, -90] } as never);
    expect(g.handleAngles!(p, iso)).toEqual([180, -90]);
    expect(() => updateProjectDevice(p, iso.device!, { angles: [0, 95] } as never)).toThrow(/7\.5°/);
    const back = parseProject(JSON.parse(JSON.stringify(p)));
    expect((back.devices!.find((d) => d.id === sel.device) as unknown as { angles: number[] }).angles).toEqual([-90, 0, 90]);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(85);
  });

  test("its plate's words go where its positions point", () => {
    const pg = p.pages.find((x) => (x.gaItems ?? []).some((it) => it.refs?.includes(sel.id)));
    const it = pg?.gaItems?.find((i) => i.refs?.includes(sel.id));
    if (!pg || !it) return;
    const sp = ga.selectorPlate(p, pg, it)!;
    // At 9 o'clock its first word is level with the switch's middle, to its left.
    expect(Math.abs(sp.words[0]!.at[1] - (it.y + it.h / 2))).toBeLessThan(0.5);
    expect(sp.words[0]!.at[0]).toBeLessThan(it.x + it.w / 2 - 1);
  });
});

describe("v0.9 E39, in its colours since v0.9 E270 (line only from v0.9 E94): a door handle drawn as the door devices are", () => {
  test("its plate, the heavy collar, its grip's two sides and a solid pointer; its grip and collar in its Handle colours", () => {
    const s = web("GaLayer.svelte");
    expect(s).toContain('<circle class="bezel" {cx} {cy} r={R} style:stroke-width={ringW} style:fill={hc.grip} />');
    expect(s).toContain('<circle class="collar" {cx} {cy} r={m / 2} style:fill={hc.collar} />');
    expect(s.match(/<polyline class="grip"/g)!.length).toBe(2);
    expect(s).toContain('<polygon class="knob" points=');
    expect(s).not.toContain("gripFill");
    expect(s).not.toContain("hbase");
  });
});

describe("v0.9 E40: a door handle's type is shown on the handle", () => {
  test("its Properties show its type and a lever's length from its device, with Devices →", () => {
    const s = web("GaProps.svelte");
    expect(s).toContain('hdev?.handle === "lever" ? `Lever, ${hdev.leverLength ?? "its own"} mm` : "Rotary"');
    // Its row a link to its device (v0.9 E414: the grid's), Devices opened on it.
    expect(s).toContain('editor: { kind: "link", to: hdev ? `device:${hdev.id}` : "devices" }');
    expect(s).toContain('if (to.startsWith("device:")) return editor.goToDevice(to.slice(7));');
  });
});

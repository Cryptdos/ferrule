/** v0.8.x16 step 23: E347, interlocks and expectations built step by step in the fly-out. */
import { describe, expect, test } from "bun:test";

import { buildCp01 } from "../bench/cp01";
import { addInterlock, addInterlockCondition, updateInterlock } from "../core/design";
import { describeInterlock } from "../core/interlocks";
import { things } from "../core/points";

describe("E347: an interlock can name a part", () => {
  test("a coil, de-energised, then any of a point; its never expectations follow; said in its own words", () => {
    const { project: p } = buildCp01(null);
    const sf = p.plant.find((x) => x.tag === "AHU-01-SF")!;
    const coil = things(p).find((t) => t.kind === "part" && t.onWord === "energised")!;
    const il = addInterlock(p, sf.id, "Enable", { ref: coil.ref, on: false });
    const dmp = p.plant.find((x) => x.tag === "AHU-01-DMP-01")!;
    addInterlockCondition(p, sf.id, il.id, { ref: `plant:${dmp.id}:Open`, on: true });
    updateInterlock(p, sf.id, il.id, { join: "or" });
    const made = p.expectations.filter((x) => x.interlock === il.id);
    expect(made).toHaveLength(2);
    expect(made[0]!.when[1]).toEqual({ ref: coil.ref, on: false });
    expect(describeInterlock(p, sf, sf.interlocks!.find((x) => x.id === il.id)!)).toContain(`never on while ${coil.name} de-energised or `);
  });
  test("never itself, and never something that isn't on or off", () => {
    const { project: p } = buildCp01(null);
    const sf = p.plant.find((x) => x.tag === "AHU-01-SF")!;
    expect(() => addInterlock(p, sf.id, "Enable", { ref: `plant:${sf.id}:Enable`, on: true })).toThrow("can't be interlocked against itself");
    expect(() => addInterlock(p, sf.id, "Enable", { ref: "no-such-part", on: true })).toThrow("Pick a point or a part that can be on or off");
  });
});


// Characters and fields (v0.8 E335): each plant's networks worked out once a network, not once a plant (each a trace of
// its wiring). KS-01's network concept (v0.9 E661 to E677) made a plant at a time take over a minute, past CI's limit.
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { fieldChoices, resolveFields } from "./fields";

describe("Characters and fields: a plant's networks", () => {
  const p = buildKs01(null).project;
  test("the words its {plant:…network} field gives, on KS-01 with its network concept", () => {
    const nets = fieldChoices(p).find((g) => g.group === "Plant")!.fields.filter((f) => f.field.endsWith(".network}"));
    expect(nets.length).toBe(p.plant.length);
    // Each a trace of the wiring: a sample, those on one network or more and some on none.
    const on = nets.filter((f) => f.now);
    const sample = [...on.slice(0, 4), ...on.filter((f) => f.now.includes(", ")).slice(0, 2), ...nets.filter((f) => !f.now).slice(0, 2)];
    expect(sample.length).toBeGreaterThan(5);
    for (const f of sample) expect(f.now).toBe(resolveFields(f.field, p));
  });
});

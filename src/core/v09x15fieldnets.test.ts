// Characters and fields (v0.8 E335): each plant's networks worked out once a network, not once a plant (each a trace of
// its wiring). KS-01's network concept (v0.9 E661 to E677) made a plant at a time take over a minute, past CI's limit.
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { withElementIndex } from "./elementindex";
import { codeGroups, resolveFields } from "./fields";
import { networkMembers } from "./addresses";

describe("Characters and fields: a plant's networks", () => {
  const p = buildKs01(null).project;
  test("the words its {plant:…network} field gives, on KS-01 with its network concept: every plant's, in a moment", () => {
    const things = codeGroups(p).find((g) => g.group === "Plant")!.things;
    expect(things.length).toBe(p.plant.length);
    const said = withElementIndex(p, () => new Map(things.map((t) => [t.ref, resolveFields(`{plant:${t.ref}.network}`, p)])));
    // As each network has them.
    const on = withElementIndex(p, () => p.networks!.map((net) => ({ net, its: new Set(networkMembers(p, net).map((m) => m.item.id)) })));
    for (const t of things) expect([t.name, said.get(t.ref)]).toEqual([t.name, on.filter((x) => x.its.has(t.ref)).map((x) => x.net.name).join(", ")]);
    expect([...said.values()].filter(Boolean).length).toBeGreaterThan(5);
    expect([...said.values()].some((v) => v!.includes(", "))).toBe(true);
  });
});

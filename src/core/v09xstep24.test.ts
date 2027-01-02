import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack, fixingsCount } from "./buildpack";
import { FORMAT_VERSION } from "./model";
import { platesToMake } from "./platemake";
import { PLATE_HOLE_MM, plateHoles } from "./plates";

describe("v0.9 E25: push rivets, a label plate's standard fixing", () => {
  const { project: p } = buildKs01(null);
  test("a plate's fixing hole is Ø3.2 to start, on the layout and the plate to make", () => {
    expect(PLATE_HOLE_MM).toBe(3.2);
    const phases = p.pages.flatMap((pg) => pg.gaItems ?? []).find((it) => it.kind === "label" && it.text === "PHASES")!;
    expect(plateHoles(phases).d).toBe(3.2);
    expect(platesToMake(p).find((x) => x.item === phases.id)!.holes.d).toBe(3.2);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(87);
  });
  test("the pack counts the rivets with the fixings, named", () => {
    const line = fixingsCount(p).find((f) => f.piece === "Label plates")!;
    // By its hole alone since v0.9 E342.
    expect(line.one).toBe("push rivet for a Ø3.2 hole");
    expect(line.count).toBeGreaterThan(0);
  });
});

describe("v0.9 E23: a plate fixed by holes says its fixings", () => {
  test("KS-01's PHASES plate's step: its rivets and its two holes", () => {
    const { project: p } = buildKs01(null);
    const page = buildPack(p).find((pg) => pg.title === "Fit" && pg.rows.some((r) => r.note === "PHASES"))!;
    // Once over the door's plates since v0.9 E905, as most of them are so; which rivet is in the inventory.
    expect(page.rows.find((r) => r.note === "PHASES")!.group).toBe("Label plates: each with 2 × push rivet Ø3.2");
  });
});

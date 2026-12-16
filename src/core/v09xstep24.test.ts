import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack, fixingsCount } from "./buildpack";
import { FORMAT_VERSION } from "./model";
import { platesToMake } from "./platemake";
import { PLATE_HOLE_MM, PUSH_RIVET, plateHoles } from "./plates";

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
    expect(line.what).toBe("Push rivet, white nylon, Ø3.1–3.2 hole, 3.0–4.0 mm grip, head Ø6.4");
    expect(line.count).toBeGreaterThan(0);
  });
});

describe("v0.9 E23: a plate fixed by holes says its fixings", () => {
  test("KS-01's PHASES plate's step: its rivets and its two holes", () => {
    const { project: p } = buildKs01(null);
    const rows = buildPack(p).flatMap((pg) => pg.rows ?? []);
    const row = rows.find((r) => r.what.includes("PHASES"))!;
    expect(row.note).toBe(`2 × ${PUSH_RIVET}, in its 2 holes Ø3.2`);
  });
});

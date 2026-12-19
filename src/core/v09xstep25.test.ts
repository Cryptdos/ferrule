import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack } from "./buildpack";

describe("v0.9 E21: equal pitches said plainly", () => {
  test("KS-01's mark-out: n at m mm centres beside a row", () => {
    const { project: p } = buildKs01(null);
    const notes = buildPack(p).flatMap((pg) => (pg.runs ?? []).map((r) => r.note ?? ""));
    expect(notes.some((n) => /^\d+ at \d+ mm centres$|\d+ at \d+ mm centres/.test(n))).toBe(true);
    expect(notes.some((n) => /equal pitches/.test(n))).toBe(false);
  });
});

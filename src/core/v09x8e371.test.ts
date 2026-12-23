import { describe, expect, test } from "bun:test";
import { PAN_START, panParts, panSize } from "./pan";
import { panModel } from "./partmodels";
import { TONE } from "./models3d";
import type { Solid } from "./solids";

const six = { ...PAN_START, ways: 6, nBars: 2 as const, eBars: 1 as const };

describe("v0.9 E371: a pan's neutral bars blue-cased, its earth bar screwed down", () => {
  test("blue cases with an N disc; the earth bar brass with no feet, a yellow disc by its foot", () => {
    const z = panSize(six);
    const p = panParts(six, z.w, z.h);
    const m = panModel({ ...z }, six, p);
    const blue = m.filter((s) => s.t === "box" && s.c === TONE.blue) as Extract<Solid, { t: "box" }>[];
    expect(blue).toHaveLength(2);
    expect(m.filter((s) => s.t === "text" && s.s === "N")).toHaveLength(2);
    expect(m.some((s) => s.t === "box" && s.c === TONE.yellow)).toBe(false);
    expect(m.filter((s) => s.t === "turned" && s.c === TONE.yellow)).toHaveLength(1);
  });
});

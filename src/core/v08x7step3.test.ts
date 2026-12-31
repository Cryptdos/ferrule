/** v0.8.x7 step 3: the break line (E137) and a changeover's pivot (E138). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { localGeometry } from "./symbols";
import { elementTexts } from "./tags";

await AvoidLib.load();
const { project: p, parts } = buildKs01(AvoidLib.getInstance());
const geo = (el: Parameters<typeof elementTexts>[0]) => localGeometry(el, elementTexts(el, p));
const words = (el: Parameters<typeof elementTexts>[0]) => geo(el).prims.filter((x) => x.t === "text" && x.breakWords) as { at: [number, number]; text: string; anchor: string; vertical?: boolean }[];

describe("E137: Power's break on the left, Controls' on the right", () => {
  test("the fan's Power view: CONTROLS ON on the right, left-aligned", () => {
    const g = geo(parts.fanPower!);
    const w = words(parts.fanPower!);
    expect(w[0]!.text).toStartWith("CONTROLS");
    expect(w[0]!.vertical).toBe(true);
    expect(w[0]!.at[0]).toBeGreaterThan(g.body.x + g.body.w);
  });
  test("its Controls view: POWER ON on the left, right-aligned", () => {
    const g = geo(parts.fan!);
    const w = words(parts.fan!);
    expect(w[0]!.text).toStartWith("POWER");
    expect(w[0]!.vertical).toBe(true);
    expect(w[0]!.at[0]).toBeLessThan(g.body.x);
  });
  test("the break line runs past both edges, with one notch", () => {
    const g = geo(parts.fanPower!);
    const ys = (g.prims.filter((x) => x.t === "line") as { pts: [number, number][] }[]).flatMap((l) => l.pts.map((q) => q[1]));
    expect(Math.min(...ys)).toBeLessThan(g.body.y);
    expect(Math.max(...ys)).toBeGreaterThan(g.body.y + g.body.h);
  });
});

describe("E138: a changeover's pivot", () => {
  test("a relay's changeover has a small open circle; a normally open contact none", () => {
    expect(geo(parts.relayCo!).prims.some((x) => x.t === "circle" && x.r < 0.2)).toBe(true);
    expect(geo(parts.relayNo!).prims.some((x) => x.t === "circle" && x.r < 0.2)).toBe(false);
  });
});

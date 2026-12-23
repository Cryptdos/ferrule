/** v0.9.x7 PR 7: the 3D models of a panel's common parts, from the user's pictures (E272), to the approved sketches, generic. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { newProject, type GaItem, type IoPoint, type PlantItem } from "./model";
import { addPlant, addProjectDevice } from "./ops";
import { fittedKind } from "./panel3d";
import { blockModel, breakerModel, relayModel, supplyModel, transformerModel, upsModel } from "./partmodels";
import { selectorModel } from "./models3d";
import { bounds, type Solid } from "./solids";

const flat = (ss: Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? [s, ...flat(s.parts)] : [s]));
const words = (ss: Solid[]) => flat(ss).flatMap((s) => (s.t === "text" ? [s.s] : []));
const glows = (ss: Solid[]) => flat(ss).flatMap((s) => (s.t !== "group" && s.t !== "text" && s.t !== "paths" && s.glow ? [[s.glow, s.on]] : []));
/** A colour-only state (v0.9 E348): no light of its own. */
const shows = (ss: Solid[]) => flat(ss).flatMap((s) => (s.t !== "group" && s.t !== "text" && s.t !== "paths" && s.shows ? [[s.shows, s.on]] : []));
const fit: Parameters<typeof selectorModel>[0] = { w: 30, h: 30, cut: 22.3, d: 45, proud: 18, gap: 2 };

describe("v0.9 E272: the 3D models of a panel's common parts", () => {
  test("a transformer: its foot, its lined core, its wrap; its terminals each end labelled by what it carries, its earth green and yellow", () => {
    const m = transformerModel({ w: 84, h: 104, d: 74 }, { va: "100 VA", lv: "230V", elv: "24V" });
    expect(words(m)).toEqual(expect.arrayContaining(["Control transformer", "100 VA   50/60 Hz", "24V", "0V", "230V", "230 V", "24 V"]));
    const cs = flat(m).flatMap((s) => ("c" in s ? [s.c] : []));
    // Orange terminals, an earth's green and its yellow stripes, the core's lines.
    expect(cs).toEqual(expect.arrayContaining(["#e8732b", "#5cb83c", "#e6d64a", "#6c7175", "#1d1e20"]));
    expect(cs.filter((c) => c === "#6c7175").length).toBeGreaterThan(60);
    // Made its size.
    const b = bounds(transformerModel({ w: 100, h: 120, d: 80 }));
    expect([Math.round(b.x[1]), Math.round(b.y[1])]).toEqual([100, 120]);
  });
  test("a power supply: green plugs top and foot, DC OK lit while it's supplied, what it gives; a UPS its three lights, two unlit", () => {
    const p = supplyModel({ w: 40, h: 125, d: 113 }, "24 V DC");
    expect(words(p)).toEqual(expect.arrayContaining(["DC OK", "DC power supply", "Output 24 V DC", "V ADJ"]));
    expect(glows(p)).toEqual([["power", "#35e06a"]]);
    // Its input's plug, 3 ways, at its top; its output's, 4, at its foot.
    expect(flat(p).filter((s) => s.t === "box" && s.c === "#2fa24a").length).toBe(2);
    const u = upsModel({ w: 40, h: 125, d: 113 }, "24 V DC");
    expect(words(u)).toEqual(expect.arrayContaining(["DC OK", "BAT FAIL", "BAT DISCH.", "DC UPS"]));
    // Simulate knows nothing of its battery: only DC OK lights.
    expect(glows(u)).toEqual([["power", "#35e06a"]]);
  });
  test("what gives a supply: taking AC and giving DC a power supply, marked or not; anything else a UPS, one giving AC no DC one", () => {
    const p = newProject("t");
    const page = p.pages[0]!;
    const kindOf = (takes: Record<string, unknown> | undefined, gives: Record<string, unknown> | undefined, points: IoPoint[], mark?: string) => {
      const pl = addPlant(p, "", "Supply", ["L", "N", "+", "-"], { points });
      if (mark) pl.mark = mark as PlantItem["mark"];
      if (takes || gives) pl.device = addProjectDevice(p, { name: "S", maker: "", part: "", kind: "plant", w: 40, h: 125, ...(takes ? { takes } : {}), ...(gives ? { gives } : {}) } as Parameters<typeof addProjectDevice>[1]).id;
      const it: GaItem = { id: `i${pl.id}`, kind: "device", x: 0, y: 0, w: 40, h: 125, module: pl.id };
      return fittedKind(p, page, it, new Map());
    };
    const inOut: IoPoint[] = [
      { name: "In", form: "supply-in", pins: ["L", "N"], roles: { L: "line", N: "neutral" } },
      { name: "Out", form: "supply-out", pins: ["+", "-"], roles: { "+": "+v", "-": "0v" } },
    ];
    const bus: IoPoint[] = [{ name: "Bus", form: "supply-io", pins: ["+", "-"], roles: { "+": "+v", "-": "0v" } }];
    expect(kindOf({ v: 230, kind: "ac" }, { v: 24, ac: false }, inOut)).toBe("psu");
    expect(kindOf({ v: 100, to: 240, kind: "both" }, { v: 24, ac: false }, inOut)).toBe("psu");
    // With no device, by its points.
    expect(kindOf(undefined, undefined, inOut)).toBe("psu");
    expect(kindOf({ v: 24, kind: "dc" }, { v: 24, ac: false }, bus)).toBe("ups");
    expect(kindOf({ v: 230, kind: "ac" }, { v: 230, ac: true }, inOut)).toBe("ups");
    expect(kindOf({ v: 24, kind: "dc" }, { v: 24, ac: false }, bus, "power-supply")).toBe("psu");
    expect(words(upsModel({ w: 40, h: 125, d: 113 }, "230 V AC", true))).toContain("UPS");
    expect(words(upsModel({ w: 40, h: 125, d: 113 }, "230 V AC", true))).not.toContain("DC UPS");
  });
  test("a relay on its socket: 2 or 4 changeovers, each terminal numbered, its light red with its coil, its flag stays put", () => {
    for (const co of [2, 4] as const) {
      const m = relayModel({ w: co === 4 ? 27 : 16, h: 78, d: 60 }, co);
      const n = (a: number) => Array.from({ length: co }, (_, i) => String((i + 1) * 10 + a));
      expect(words(m)).toEqual(expect.arrayContaining([...n(4), ...n(2), ...n(1), "A1", "A2", `${co} CO`]));
      expect(glows(m)).toEqual([["coil", "#ff3426"]]);
      // Its lever, and nothing else, moves: with its flag (v0.9 E349, turning E272's still flag round).
      expect(flat(m).filter((s) => s.t === "group").map((s) => (s as { key: string }).key)).toEqual(["lever"]);
      // Its release clip orange, its screws silver.
      expect(flat(m).some((s) => "c" in s && s.c === "#ef7d1d")).toBe(true);
    }
    // As wide as its device; made its height and depth.
    const b = bounds(relayModel({ w: 16, h: 90, d: 75 }, 2));
    expect([b.x[1], Math.round(b.y[1]), Math.round(b.z[1])]).toEqual([16, 90, 75]);
  });
  test("an MCB: a thin handle a module, linked; behind it green while it's off, red while it's on; an RCBO's N and L at its foot", () => {
    const m = breakerModel({ w: 18, h: 85, d: 70 }, 1, "breaker", "6 A");
    expect(shows(m)).toEqual([["closed", "#d22a1f"]]);
    const toggle = flat(m).find((s) => s.t === "group" && s.key === "toggle") as Extract<Solid, { t: "group" }>;
    // Up while it's on.
    expect(toggle.to!.dy!).toBeLessThan(toggle.dy!);
    // Thinner than before: 6 mm across its handle, where it was 7 high.
    const hb = bounds(toggle.parts);
    expect(hb.y[1] - hb.y[0]).toBeCloseTo(6, 5);
    const r = breakerModel({ w: 18, h: 85, d: 70 }, 2, "rcd", "16 A", true);
    expect(words(r)).toEqual(expect.arrayContaining(["N", "L", "T", "RCBO 30 mA"]));
    // Its two terminals at its foot, its load end.
    const heads = flat(r).filter((s) => s.t === "turned" && s.c === "#c4c8cc");
    const foot = heads.filter((s) => s.t === "turned" && s.at[1] > 70);
    expect([heads.length, foot.length]).toEqual([3, 2]);
  });
  test("a distribution block: solid in its colour, its name on its front or the earth's mark; more ways at its top", () => {
    const m = blockModel({ w: 22, h: 48, d: 38 }, 5, "#7a4a24", "L1");
    expect(words(m)).toEqual(["L1"]);
    const top = flat(m).filter((s) => s.t === "box" && s.c === "#0b0c0d" && s.y[1] <= 0);
    const foot = flat(m).filter((s) => s.t === "box" && s.c === "#0b0c0d" && s.y[0] >= 48);
    expect([top.length, foot.length]).toEqual([3, 2]);
    const e = blockModel({ w: 22, h: 48, d: 38 }, 5, "#4f9a3c", "PE", true);
    expect(words(e)).toEqual([]);
    expect(flat(e).some((s) => s.t === "turned" && s.c === "#1d5a1a")).toBe(true);
  });
  test("a selector's contact blocks: a column each side for the position that works them, the rest in the middle", () => {
    const m = selectorModel(fit, 0, false, ["no", "no", "no"], ["left", "right", "left"]);
    const blocks = flat(m).filter((s) => s.t === "box" && s.c === "#202326");
    const cx = fit.w / 2;
    const xs = blocks.map((b) => (b.t === "box" ? Math.sign(Math.round((b.x[0] + b.x[1]) / 2 - cx)) : 0));
    expect(xs.sort()).toEqual([-1, -1, 1]);
    // Two on the left, one behind the other: the deepest column reaches the part's depth.
    const left = blocks.filter((b) => b.t === "box" && (b.x[0] + b.x[1]) / 2 < cx);
    const zs = left.map((b) => (b.t === "box" ? b.z[0] : 0)).sort((a, b) => a - b);
    expect(zs[0]).toBeLessThan(zs[1]!);
    // Its back screws' heads a little past it, as a button's are.
    expect(Math.abs(bounds(m).z[0] - (-fit.d - fit.gap))).toBeLessThan(1);
    // Which side by the position that works each: I at the left of a 3 position switch, II at its right.
    const src = readFileSync("src/core/panel3d.ts", "utf8");
    expect(src).toContain('return pos === "3" ? (works[0] === 1 ? "left" : "right") : "right";');
  });
});

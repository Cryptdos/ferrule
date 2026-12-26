/** v0.9.x8 PR 1: only what really gives light glows (E348). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { breakerModel, stripModel, switchModel } from "./partmodels";
import type { Solid } from "./solids";

const flat = (ss: readonly Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? [s, ...flat(s.parts)] : [s]));
const glows = (ss: readonly Solid[]) => flat(ss).filter((s) => s.t !== "group" && s.t !== "text" && s.t !== "paths" && s.glow);
const shows = (ss: readonly Solid[]) => flat(ss).filter((s) => s.t !== "group" && s.t !== "text" && s.t !== "paths" && s.shows);

describe("v0.9 E348: only what really gives light glows", () => {
  test("a breaker's window and a switch disconnector's strip change colour and give no light", () => {
    for (const m of [breakerModel({ w: 18, h: 85, d: 70 }, 1, "breaker", "6 A"), breakerModel({ w: 36, h: 85, d: 70 }, 2, "rcd", "C32"), switchModel({ w: 36, h: 85, d: 70 }, 2)]) {
      expect(glows(m)).toEqual([]);
      expect(shows(m).map((s) => (s as { shows?: string }).shows)).toContain("closed");
    }
  });
  test("a fused terminal's window and a socket RCD's flag change colour; a lamp, a relay's LED and a screen still glow", () => {
    const pm = readFileSync("src/core/partmodels.ts", "utf8");
    // A fused terminal's lamp, from its anatomy since v0.9 E453: red while it's blown, giving no light.
    const fused = stripModel({ w: 8.2, h: 60, d: 45 }, [{ kind: "block", w: 8.2, h: 60, levels: 1, type: "fuse", says: "1", n: 1 }]);
    expect(fused.some((s) => s.t === "box" && s.shows === "blown1" && s.on === "#ff2d20" && !s.glow)).toBe(true);
    expect(pm).toContain('"#15181b", { shows: "power", on: "#e0281e" }');
    expect(pm).toContain('{ m: "lens", glow: "coil", on: "#ff3426" }');
    expect(readFileSync("src/core/models3d.ts", "utf8")).toContain('glow: "lamp"');
  });
  test("the view lights a glow and only colours what shows", () => {
    const s = readFileSync("src/web/scene3d.ts", "utf8");
    expect(s).toContain("g.mat.emissiveIntensity = up && g.light ? GLOW : 0;");
    expect(s).toContain("light: !!s.glow");
  });
});

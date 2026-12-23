/** v0.9.x8 PR 1: a flagged relay moves its lever and leaves its LED dark (E349). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { relayModel } from "./partmodels";
import type { Solid } from "./solids";

const flat = (ss: readonly Solid[]): Solid[] => ss.flatMap((s) => (s.t === "group" ? [s, ...flat(s.parts)] : [s]));
const glows = (ss: readonly Solid[]) => flat(ss).filter((s) => s.t !== "group" && s.t !== "text" && s.t !== "paths" && s.glow);

describe("v0.9 E349: a flagged relay", () => {
  test("its lever is a group of its own, moved by *lever*; its LED is lit by *coil* alone", () => {
    const m = relayModel({ w: 16, h: 78, d: 60 }, 2);
    const lever = m.find((s) => s.t === "group" && s.key === "lever") as Extract<Solid, { t: "group" }>;
    expect(lever).toBeDefined();
    expect(lever.to).toEqual({ dy: -3 });
    expect(glows(lever.parts)).toEqual([]);
    expect(glows(m).map((s) => (s as { glow?: string }).glow)).toEqual(["coil"]);
  });
  test("flagged, its lever's over and its plunger in, its light dark; energised, its light lit", () => {
    const s = readFileSync("src/core/states3d.ts", "utf8");
    expect(s).toContain('if (s.energised[el.id]) on.add("coil").add("plunger");');
    expect(s).toContain('if (s.flags[el.id]) on.add("lever").add("plunger");');
    expect(s).not.toContain("s.energised[el.id] || s.flags[el.id]");
  });
});

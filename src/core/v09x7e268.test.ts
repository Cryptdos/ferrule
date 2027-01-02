/** v0.9 E268: a moulded-case breaker (MCCB). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildDb01 } from "../bench/db01";
import { isMccb, mccbSize, styleOf } from "./devices";
import { gaItemDevice, panelPlates, placedAs, screwedHere } from "./ga";
import { dropGaDevice, updateProjectDevice } from "./ops";
import { fittedKind, panel3d } from "./panel3d";
import { mccbModel } from "./partmodels";
import type { Solid } from "./solids";

/** DB-01 with its first three-pole breaker's device made a moulded-case breaker. */
function db01() {
  const { project: p } = buildDb01(null);
  const plate = panelPlates(p)[0]!;
  const it = plate.gaItems!.find((x) => gaItemDevice(p, x)?.name === "Circuit breaker, 3 pole, 20 A type C")!;
  const dev = gaItemDevice(p, it)!;
  return { p, plate, it, dev };
}
const groups = (ss: Solid[], out: string[] = []): string[] => {
  for (const s of ss) if (s.t === "group") (out.push(s.key), groups(s.parts, out));
  return out;
};

describe("E268: a breaker's Style, Modular or Moulded case", () => {
  test("only a breaker's device takes Moulded case; Modular, to start, is none set", () => {
    expect(styleOf("mcb", "mccb")).toBe("mccb");
    expect(styleOf("isolator", "mccb")).toBeUndefined();
    expect(styleOf("mcb", "block")).toBeUndefined();
    expect(isMccb({ style: "mccb" })).toBe(true);
  });
  test("made one, its usual size, 3 or 4 pole; typed over after, kept", () => {
    expect(mccbSize(3)).toEqual({ w: 76, h: 130, d: 70 });
    expect(mccbSize(4)).toEqual({ w: 102, h: 130, d: 70 });
    const { p, it, dev } = db01();
    updateProjectDevice(p, dev.id, { style: "mccb" });
    expect([dev.style, dev.w, dev.h, dev.d]).toEqual(["mccb", 76, 130, 70]);
    // The part follows its device's size, as any does.
    expect([it.w, it.h]).toEqual([76, 130]);
    updateProjectDevice(p, dev.id, { w: 90 });
    updateProjectDevice(p, dev.id, { style: "mccb" });
    expect(dev.w).toBe(90);
  });
});

describe("E268: screwed down, never on a rail", () => {
  test("over a rail it's still screwed to the backplate, and dropped on one it isn't put on it", () => {
    const { p, plate, it, dev } = db01();
    expect(placedAs(p, plate, it)).toBe("din");
    updateProjectDevice(p, dev.id, { style: "mccb" });
    expect(placedAs(p, plate, it)).toBe("backplate");
    expect(screwedHere(p, plate, it)).toBe(true);
    const y = it.y;
    dropGaDevice(p, plate.id, it.id, { x: it.x, y: y + 3 });
    expect(it.y).not.toBe(y);
  });
});

describe("E268: its own model", () => {
  test("drawn as one in 3D: a moulded case, a toggle in the middle, its trip unit with a test button, its rating", () => {
    const { p, it, dev } = db01();
    updateProjectDevice(p, dev.id, { style: "mccb", ratedA: 32, prints: "36 kA" });
    const els = new Map(p.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
    const plate = panelPlates(p)[0]!;
    expect(fittedKind(p, plate, it, els)).toBe("mccb");
    const block = panel3d(p)!.blocks.find((b) => b.id === it.id)!;
    expect(groups(block.model!)).toEqual(["trip", "toggle"]);
    const words = (block.model as Solid[]).flatMap((s) => (s.t === "text" ? [s.s] : []));
    expect(words).toContain("I ON");
    expect(words).toContain("O OFF");
    expect(words.some((w) => w.includes("32 A") && w.includes("36 kA"))).toBe(true);
  });
  test("its toggle: down at rest, up while on, midway tripped", () => {
    const m = mccbModel({ w: 76, h: 130, d: 70 }, 3, "");
    const trip = m.find((s) => s.t === "group" && s.key === "trip") as Extract<Solid, { t: "group" }>;
    const toggle = trip.parts[0] as Extract<Solid, { t: "group" }>;
    expect(toggle.dy! > 0).toBe(true);
    expect(toggle.to!.dy).toBe(-toggle.dy!);
    expect(trip.to!.dy).toBe(-toggle.dy!);
    expect(readFileSync(new URL("./states3d.ts", import.meta.url), "utf8")).toContain('if (mccb) on.add("trip");');
  });
  test("Devices offers it on a breaker's device", () => {
    expect(readFileSync(new URL("../web/components/DeviceProps.svelte", import.meta.url), "utf8")).toContain('d.kind === "mcb" ? [opt("", "Modular"), opt("mccb", "Moulded case")]');
  });
});

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, PACK_RAIL_MAX, PACK_RUNS_MAX, PACK_STEP_MAX } from "./buildpack";
import { inventory } from "./inventory";
import { cutPieces } from "./schedules";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("E383: a build pack", () => {
  const { project: ks } = buildKs01(null);
  const pack = buildPack(ks);

  test("its pages in the routine's order (v0.9 E10, turning round E383's): inventory, mark out, drill, cut out, then fitting", () => {
    expect(pack.slice(0, 2).map((p) => p.title)).toEqual(["Legend", "Build inventory"]);
    const ops = pack.slice(1).map((p) => p.title.replace(" (continued)", ""));
    const rank = (t: string) =>
      t === "Build inventory" ? 0 : t === "Mark out" ? 2 : t.startsWith("Drill") ? 3 : t === "Cut out" ? 3.5 : t === "Rail and trunking" ? 4 : t === "Screwed down" ? 5 : / (label plates|what's fitted)$/.test(t) ? 6 : t.startsWith("On rail") || t.startsWith("On PAN") ? 7 : t.startsWith("On TRAY") ? 8 : t === "Put together" ? 9 : t === "Finish and sign off" ? 10 : -1;
    expect(ops.every((t) => rank(t) >= 0)).toBe(true);
    expect(ops.map(rank)).toEqual([...ops.map(rank)].sort((a, b) => a - b));
    // Numbered steps after the inventory.
    const steps = pack.filter((x) => !x.inventory && !x.legend && !x.finish);
    let n = 0;
    expect(steps.map((x) => x.step)).toEqual(steps.map((x) => (x.title.endsWith(" (continued)") ? n : ++n)));
    // The door: its label plates, then what goes through them.
    const door = pack.filter((p) => p.of === "Door").map((p) => p.title);
    expect(door.indexOf("The door: label plates")).toBeLessThan(door.indexOf("The door: what's fitted"));
  });

  test("the build inventory: the cut list with each piece's numbers, and the parts to fit, counted by device", () => {
    const inv = inventory(ks);
    const rail = inv.cut.find((x) => x.section === "DIN rail 35 mm")!;
    // 19, 23 and 24 since v0.9 E361's rail for X19 on C2; 19 is 200 mm since v0.9 E401 and E406; 20, X22's 70 mm rail,
    // since v0.9 E402, the rest after it one on; 21, X25's 120 mm, since v0.9 E584, 19 210 mm, the rest one on again.
    expect(rail.rows.find((r) => r.long === 150)).toEqual({ n: 2, long: 150, pieces: [25, 26] });
    expect(rail.rows.find((r) => r.long === 210)).toEqual({ n: 1, long: 210, pieces: [19] });
    expect(rail.rows.find((r) => r.long === 200)).toEqual({ n: 2, long: 200, pieces: [28, 30] });
    expect(rail.rows.find((r) => r.long === 120)!.pieces).toContain(21);
    expect(rail.rows.find((r) => r.long === 70)).toEqual({ n: 1, long: 70, pieces: [20] });
    expect(rail.foot).toBe("2.33 m in all"); // X19's 150 mm rail (v0.9 E361), 200 mm since v0.9 E401 and E406, 210 since E584; X22's 70 mm (E402); X14's and X20's 100 mm on the wall (v0.9 E479); X25's 120 mm (E584).
    expect(inv.parts.length).toBeGreaterThan(5);
  });


  test("each step's things heavy and numbered, what's fitted before it light; rails and trunking by their cut-list numbers", () => {
    const runs = pack.filter((p) => p.title === "Rail and trunking" && p.of.startsWith("Backplate"));
    const nos = new Map(cutPieces(ks).map((x) => [x.id, x.no]));
    const later = runs.at(-1)!;
    const heavy = later.items.filter((i) => i.heavy);
    expect(heavy.every((i) => i.no === nos.get(i.id))).toBe(true);
    expect(later.rows.map((r) => r.no)).toEqual(heavy.map((i) => i.no!));
    expect(later.rows[0]!.size).toMatch(/^\d+ mm$/);
  });

  test("a rail's parts in order along it, a step each or a few alike (E386); a device's tag and name both", () => {
    const on = pack.filter((p) => p.title.startsWith("On rail"));
    expect(on.length).toBeGreaterThan(0);
    const k = on.flatMap((p) => p.rows).find((r) => r.what.startsWith("R8-8"))!;
    expect(k.what).toBe("R8-8 · RELAY");
    expect(k.what).toContain("·");
  });

  test("the door's round holes on its drill pages, a size a page, by their diameter (v0.9 E10)", () => {
    const drills = pack.filter((p) => p.of.startsWith("Door") && !p.of.startsWith("Door: inside") && p.title.startsWith("Drill Ø"));
    expect(drills.map((p) => p.title)).toContain("Drill Ø22.3");
    for (const p of drills) {
      const d = Number(p.title.slice("Drill Ø".length));
      expect(p.marks!.filter((m) => m.heavy).every((m) => m.d === d)).toBe(true);
    }
  });

  test("a step holds a few things at most; what's in the box carries on, on the next page, where it's long", { timeout: 60000 }, () => {
    const { project: cp } = buildCp02(null);
    const p = buildPack(cp);
    expect(p.every((x) => (x.title.startsWith("Drill") || x.title.includes(": terminal strip ") || x.rows.length <= (x.rail ? PACK_RAIL_MAX : x.title.startsWith("Rail and trunking") ? PACK_RUNS_MAX : PACK_STEP_MAX)))).toBe(true);
    // A legend's plant tag filled in (E386: it had read {plant:…}).
    expect(p.flatMap((x) => x.rows).find((r) => r.what.startsWith("P13-17"))!.what).toBe("P13-17 · TH-01 FAULT");
  });

  test("a plate's words as they print, its fields filled in", () => {
    const plates = pack.filter((p) => / label plates$/.test(p.title)).flatMap((p) => p.rows);
    expect(plates.some((r) => r.what.startsWith("LP4 S/N "))).toBe(true);
    expect(plates.every((r) => !r.what.includes("{"))).toBe(true);
  });

  test("it reads the layouts and changes none of them", () => {
    const { project: p } = buildKs01(null);
    const before = JSON.stringify(p);
    buildPack(p);
    expect(JSON.stringify(p)).toBe(before);
  });

  test("Export build pack… on a layout's bar; its print page and PDF route", () => {
    // An item of Panel's *Export* menu since v0.9 E427.
    expect(src("web/components/EditorView.svelte")).toContain('{ key: "pack", label: "Build pack…", hint:');
    const app = src("server/app.ts");
    expect(app).toContain("__FERRULE_PACK__");
    expect(app).toContain(" build pack");
  });
});

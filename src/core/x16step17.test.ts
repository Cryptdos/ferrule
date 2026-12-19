import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, PACK_BOX_LINES, PACK_RAIL_MAX, PACK_RUNS_MAX, PACK_STEP_MAX } from "./buildpack";
import { cutPieces } from "./schedules";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("E383: a build pack", () => {
  const { project: ks } = buildKs01(null);
  const pack = buildPack(ks);

  test("its pages in the routine's order (v0.9 E10, turning round E383's): inventory, checklist, mark out, drill, cut out, then fitting", () => {
    expect(pack.slice(0, 2).map((p) => p.title)).toEqual(["What the marks mean", "Build inventory"]);
    const ops = pack.slice(1).map((p) => p.title.replace(" (continued)", ""));
    const rank = (t: string) =>
      t === "Build inventory" ? 0 : t === "Checklist" ? 1 : t === "Mark out" ? 2 : t.startsWith("Drill") ? 3 : t === "Cut out" ? 3.5 : t === "Rail and trunking" ? 4 : t === "Screwed down" ? 5 : / (label plates|what's fitted)$/.test(t) ? 6 : t.startsWith("On rail") || t.startsWith("On PAN") ? 7 : t.startsWith("On TRAY") ? 8 : -1;
    expect(ops.every((t) => rank(t) >= 0)).toBe(true);
    expect(ops.map(rank)).toEqual([...ops.map(rank)].sort((a, b) => a - b));
    // Numbered steps after the inventory and the checklist.
    const steps = pack.filter((x) => !x.tables && !x.legend);
    expect(steps.map((x) => x.step)).toEqual(steps.map((_, i) => i + 1));
    // The door: its label plates, then what goes through them.
    const door = pack.filter((p) => p.of === "Door").map((p) => p.title);
    expect(door.indexOf("The door: label plates")).toBeLessThan(door.indexOf("The door: what's fitted"));
  });

  test("the build inventory: the cut list with each piece's numbers, and the parts to fit, counted by device", () => {
    const inv = pack.filter((p) => p.title.startsWith("Build inventory")).flatMap((p) => p.tables!);
    const cut = inv.find((x) => x.title === "Cut to length")!;
    expect(cut.head[1]).toBe("Length, mm");
    expect(cut.rows.some((r) => r[0] === "DIN rail 35 mm" && r[1] === "150" && r[2] === "2")).toBe(true);
    expect(cut.rows.some((r) => r[0] === "DIN rail 35 mm" && r[1] === "1727 in all")).toBe(true);
    expect(inv.filter((x) => x.title === "Parts to fit").flatMap((x) => x.rows).length).toBeGreaterThan(5);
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
    const k = on.flatMap((p) => p.rows).find((r) => r.what.startsWith("K8-8"))!;
    expect(k.what).toBe("K8-8 · RELAY");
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
    expect(p.every((x) => (x.title.startsWith("Drill") || x.title.includes(": terminal strip ") || x.rows.length <= (x.rail ? PACK_RAIL_MAX : x.title.startsWith("Rail and trunking") ? PACK_RUNS_MAX : PACK_STEP_MAX)) && (x.tables ?? []).every((q) => q.rows.length <= PACK_BOX_LINES))).toBe(true);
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
    expect(src("web/components/EditorView.svelte")).toContain("Export build pack…");
    const app = src("server/app.ts");
    expect(app).toContain("__FERRULE_PACK__");
    expect(app).toContain(" build pack");
  });
});

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildPack, PACK_BOX_LINES, PACK_STEP_MAX } from "./buildpack";
import { cutPieces } from "./schedules";

const src = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

describe("E383: a build pack", () => {
  const { project: ks } = buildKs01(null);
  const pack = buildPack(ks);

  test("its pages in build order: what's in the box, then each layout's stages, a stage with nothing in it has no page", () => {
    expect(pack[0]!.title).toBe("What's in the box");
    const plate = pack.filter((p) => p.of.startsWith("Backplate")).map((p) => p.title.replace(" (continued)", ""));
    const order = ["Trunking", "DIN rails", "Screwed to the plate", "On rail", "Label plates and legends"];
    const rank = (t: string) => (t.startsWith("On rail") ? 3 : order.indexOf(t));
    expect(plate.map(rank)).toEqual([...plate.map(rank)].sort((a, b) => a - b));
    expect(plate.every((t) => rank(t) >= 0)).toBe(true);
    for (const p of pack.filter((x) => !x.cut)) expect(p.rows.length).toBeGreaterThan(0);
    // Numbered steps after what's in the box (E386).
    expect(pack.filter((x) => !x.cut).map((x) => x.step)).toEqual(pack.filter((x) => !x.cut).map((_, i) => i + 1));
    // The door: its cut-outs and drilling, then what's fitted to it, then its plates.
    const door = pack.filter((p) => p.of.startsWith("Door")).map((p) => p.title);
    expect(door.indexOf("The door: cut-outs and drilling")).toBeLessThan(door.indexOf("The door: what's fitted"));
  });

  test("what's in the box: the cut list with each piece's numbers, and the parts to fit, counted by device", () => {
    const box = pack[0]!;
    expect(box.cut!.some((r) => r[0] === "DIN rail 35 mm" && r[1] === "150" && r[2] === "2")).toBe(true);
    expect(box.cut!.some((r) => r[0]!.startsWith("Total"))).toBe(true);
    expect(box.parts!.length).toBeGreaterThan(5);
  });

  test("each stage's things heavy and numbered, what's fitted before it light; rails and trunking by their cut-list numbers", () => {
    const rails = pack.filter((p) => p.title === "DIN rails" && p.of.startsWith("Backplate"))[1]!;
    const nos = new Map(cutPieces(ks).map((x) => [x.id, x.no]));
    const heavy = rails.items.filter((i) => i.heavy);
    expect(heavy.every((i) => i.no === nos.get(i.id))).toBe(true);
    expect(rails.items.some((i) => !i.heavy && i.kind === "trunking")).toBe(true);
    expect(rails.rows.map((r) => r.no)).toEqual(heavy.map((i) => i.no!));
    expect(rails.items.some((i) => !i.heavy && i.kind === "rail")).toBe(true);
    expect(rails.rows[0]!.size).toMatch(/ long$/);
  });

  test("a rail's parts in order along it, a step each or a few alike (E386); a device's tag and name both", () => {
    const on = pack.filter((p) => p.title.startsWith("On rail"));
    expect(on.length).toBeGreaterThan(0);
    const k = on.flatMap((p) => p.rows).find((r) => r.what.startsWith("K8-8"))!;
    expect(k.what).toBe("K8-8 · RELAY");
    expect(k.what).toContain("·");
  });

  test("the door's cut-outs: a round hole by its diameter, its centre dimensioned from the door's edges (E386)", () => {
    const cuts = pack.filter((p) => p.title === "The door: cut-outs and drilling");
    expect(cuts.flatMap((p) => p.rows).some((r) => /^Ø\d/.test(r.size))).toBe(true);
    for (const p of cuts) {
      expect(p.items.filter((i) => i.heavy).every((i) => i.kind === "cutout")).toBe(true);
      // From the door's left edge to each centre, and its top edge to the row's.
      for (const d of p.dims) expect(d.dir === "h" ? d.a[0] : d.a[1]).toBe(0);
    }
  });

  test("a step holds a few things at most; what's in the box carries on, on the next page, where it's long", { timeout: 60000 }, () => {
    const { project: cp } = buildCp02(null);
    const p = buildPack(cp);
    expect(p.every((x) => x.rows.length <= PACK_STEP_MAX && (x.cut?.length ?? 0) <= PACK_BOX_LINES && (x.parts?.length ?? 0) <= PACK_BOX_LINES)).toBe(true);
    // A legend's plant tag filled in (E386: it had read {plant:…}).
    expect(p.flatMap((x) => x.rows).find((r) => r.what.startsWith("P13-17"))!.what).toBe("P13-17 · TH-01 FAULT");
  });

  test("a plate's words as they print, its fields filled in", () => {
    const plates = pack.filter((p) => p.title === "Label plates and legends").flatMap((p) => p.rows);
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

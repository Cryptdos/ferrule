import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { gaTurn } from "./ga";
import { gridMerged, type GridRow } from "./grid";
import { setRotation } from "./ops";
import { turnsOf } from "./symbols";

// v0.9 E440 (ruled 16:49 and 16:51, on mock-ups 01 and 02): Rotation a drop-down of the turns a thing takes, in Draft and
// Panel, one picked or several ((mixed)); R still turns it a quarter; no row where a thing doesn't turn.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

describe("v0.9 E440: Rotation a drop-down of the turns it takes; none where it doesn't turn", () => {
  test("the turns a part takes: none for a coil, a lamp or a plant view; level or up the page for text; else four", () => {
    for (const s of ["coil", "lamp", "plant-view"]) expect(turnsOf(s)).toEqual([]);
    expect(turnsOf("text")).toEqual([0, 270]);
    expect(turnsOf("link")).toEqual([0, 90, 180, 270]);
  });
  test("a turn picked sets each to the nearest it takes, a link end then staying as turned", () => {
    const { project } = buildKs01(null);
    const pg = project.pages.find((p) => p.elements.some((e) => e.symbol === "link"))!;
    const link = pg.elements.find((e) => e.symbol === "link")!;
    const to = link.rot === 180 ? 90 : 180;
    setRotation(project, pg.id, [link.id], to);
    expect(link.rot).toBe(to);
    expect(link.params.turned).toBe(true);
    const text = project.pages.flatMap((p) => p.elements.map((e) => ({ e, p }))).find((x) => x.e.symbol === "text");
    if (text) {
      setRotation(project, text.p.id, [text.e.id], 90);
      expect([0, 270]).toContain(text.e.rot);
    }
  });
  test("Draft: a drop-down row where every one picked turns, (mixed) where they differ; the Rotate link and its read row gone", () => {
    const props = web("Props.svelte");
    expect(props).toContain('out.push({ id: "rotation", category: c, label: "Rotation", value: alike ? String(first.rot) : ""');
    expect(props).toContain('if (id === "rotation") return editor.apply((p) => setRotation(p, pageId, ids, Number(value) as Rotation));');
    expect(props).not.toContain('label: "Rotation", value: `${first.rot}°`, editor: { kind: "read" }');
    expect(props).not.toContain('"Rotate (R)"');
  });
  test("Panel: 0° or 90°, an item's turn read from its way, its frame or its device's size; turned a quarter where it differs", () => {
    const { project } = buildKs01(null);
    const rail = project.pages.flatMap((p) => p.gaItems ?? []).find((it) => it.kind === "rail" && it.upright);
    if (rail) expect(gaTurn(project, rail)).toBe(90);
    const ga = web("GaProps.svelte");
    expect(ga).toContain('editor: { kind: "select", options: [gopt("0", "0°"), gopt("90", "90°")] }');
    expect(ga).toContain('if (id === "rotation") return void (Number(value) !== gaTurn(p, it) && rotateGaItems(p, pid, [it.id]));');
    expect(ga).not.toContain('value: "Rotate (R)"');
  });
  test("Panel, several picked: Rotation once, among the rows they share, (mixed) where they differ, none where one doesn't turn", () => {
    const row = (v: string): GridRow => ({ id: "rotation", category: "Look", label: "Rotation", value: v, editor: { kind: "select", options: [{ value: "0", label: "0°" }, { value: "90", label: "90°" }] } });
    const own = (v: string): GridRow => ({ id: "x", category: "Place", label: "X", value: v, editor: { kind: "number" } });
    const of = (...pages: GridRow[][]) => gridMerged(pages).filter((r) => r.id === "rotation").map((r) => [r.value, !!r.mixed]);
    expect(of([own("1"), row("0")], [own("2"), row("0")])).toEqual([["0", false]]);
    expect(of([own("1"), row("0")], [own("2"), row("90")])).toEqual([["", true]]);
    expect(of([own("1"), row("0")], [own("2")])).toEqual([]);
    // Each one's page holds its own, so nothing's added to the merged rows: a second made the grid fail to draw.
    const ga = web("GaProps.svelte");
    expect(ga).toContain("if (turns(it)) add(rotationRow(it));");
    expect(ga.split("rotationRow(").length - 1).toBe(2);
  });
});

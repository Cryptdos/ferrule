/**
 * v0.9.x14 PR 6: markers on both sides (v0.9 E556, as drafted): a third choice for a strip's markers, *Both sides*, each
 * level marked at both its ends, drawn and modelled so, counted twice in the marker schedules and the bill. Found with
 * it: the project's markers' side (Panel's *Terminal blocks*) was offered but read by no strip.
 */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { newProject, type Project } from "./model";
import { addElement, addGaItem, ensurePanel, layStrip, setBlocks, setStripSettings, setTermFigure } from "./ops";
import { panelPlates } from "./ga";
import { placedStrips, stripBom, stripSettingsOf } from "./strips";
import { anatomy } from "./termmodels3d";
import { blockShapes, stripPieceShapes } from "./termdraw";
import { stripSteps } from "./buildpack";
import { stripMarkerRow, terminalMarkerCount, terminalMarkerExport, terminalMarkers } from "./schedules";
import { stripRows } from "./termpage";
import { railTakes, railView } from "./termtable";
import { parseProject } from "./validate";

/** A push-in strip X1 of three 2.5 mm² feed-throughs on a backplate's rail, numbered 1 to 3 from Draft. */
function strip(): { p: Project; page: string; rail: string } {
  const p = newProject("t");
  ensurePanel(p);
  const plate = panelPlates(p)[0]!;
  const rail = addGaItem(p, plate.id, { kind: "rail", x: 20, y: 100, w: 200, h: 35 });
  const ts = [0, 1, 2].map((i) => addElement(p, p.pages[0]!.id, "terminal", [20 + 4 * i, 60], { params: { strip: "X1" } }));
  ts.forEach((t, i) => (t.tag = String(i + 1)));
  layStrip(p, plate.id, rail.id, "X1", ts.map((t) => t.id));
  return { p, page: plate.id, rail: rail.id };
}

const markersOf = (a: { feats: { k: string; level: number; side: string }[] }) => a.feats.filter((f) => f.k === "marker").map((f) => `${f.level}:${f.side}`).sort();

describe("v0.9 E556: markers on both sides", () => {
  test("a strip's Markers offers Both sides, and keeps it", () => {
    const { p } = strip();
    const row = stripRows(p, "X1").find((r) => r.id === "s.markers")!;
    expect((row.editor as { options: { value: string; label: string }[] }).options.map((c) => c.label)).toEqual(["Field side", "Panel side", "Both sides"]);
    setStripSettings(p, "X1", { markers: "both" });
    expect(stripSettingsOf(p, "X1").markers).toBe("both");
    // Written and read back: the file keeps it.
    expect(parseProject(JSON.parse(JSON.stringify(p))).strips?.X1?.markers).toBe("both");
  });

  test("the project's side, Panel's Terminal blocks, is each strip's that hasn't its own (offered, and read by none before)", () => {
    const { p } = strip();
    setTermFigure(p, "markers", "both");
    expect(stripSettingsOf(p, "X1").markers).toBe("both");
    setTermFigure(p, "markers", "panel");
    expect(stripSettingsOf(p, "X1").markers).toBe("panel");
    setStripSettings(p, "X1", { markers: "field" });
    expect(stripSettingsOf(p, "X1").markers).toBe("field");
  });

  test("each level marked at both its ends, every family: push-in, screw, one level to three", () => {
    for (const conn of ["push", "screw"] as const)
      for (const n of [1, 2, 3]) {
        const L = conn === "push" ? 49 + 15 * (n - 1) : 42 + 20 * (n - 1);
        expect(markersOf(anatomy(conn, n, L, 5.2, [], "both", false, (l) => `T${l}`))).toEqual(
          Array.from({ length: n }, (_, l) => [`${l}:field`, `${l}:panel`]).flat().sort(),
        );
        // One side alone, as before.
        expect(markersOf(anatomy(conn, n, L, 5.2, [], "panel", false, (l) => `T${l}`))).toEqual(Array.from({ length: n }, (_, l) => `${l}:panel`).sort());
      }
  });

  test("drawn so: a face's markers twice, its number on each", () => {
    const one = blockShapes({ w: 5.2, h: 49, colour: "Gy" }, [{ fn: "feed" }], "push", 2.5, ["7"], "field");
    const both = blockShapes({ w: 5.2, h: 49, colour: "Gy" }, [{ fn: "feed" }], "push", 2.5, ["7"], "both");
    const count = (s: typeof one, role: string) => s.filter((x) => "role" in x && x.role === role).length;
    expect([count(one, "marker"), count(both, "marker")]).toEqual([1, 2]);
    expect(both.filter((x) => x.t === "text" && x.text === "7")).toHaveLength(2);
  });

  test("a push-in block's flash cover goes to its crown, clear of both markers; a fused one's carrier fills its crown", () => {
    const a = anatomy("push", 1, 49, 5.2, [], "both", true, () => "");
    const cover = a.feats.find((f) => f.k === "cover")!;
    expect(cover.side).toBe("mid");
    for (const m of a.feats.filter((f) => f.k === "marker")) expect(cover.y1 <= m.y0 || cover.y0 >= m.y1).toBe(true);
    expect(cover.y1 - cover.y0).toBeGreaterThanOrEqual(3);
    expect(anatomy("push", 1, 56, 5.2, [{ level: 0, kind: "fuse" }], "both", true, () => "").feats.some((f) => f.k === "cover")).toBe(false);
  });

  test("an end bracket's group marker stays one, at the field side", () => {
    const { p } = strip();
    const group = () => {
      const ps = placedStrips(p)[0]!;
      const bracket = ps.pieces.find((q) => q.kind === "bracket")!;
      return stripPieceShapes(p, ps, bracket, {}).filter((x) => "role" in x && x.role === "group");
    };
    setStripSettings(p, "X1", { markers: "field", group: true });
    const field = group();
    setStripSettings(p, "X1", { markers: "both" });
    expect(group().filter((x) => x.t === "rect")).toHaveLength(1);
    expect(group()).toEqual(field);
  });

  test("counted twice on the bill and the pack's pick list; each block's line says at each end", () => {
    const { p } = strip();
    const marks = () => {
      const ps = placedStrips(p)[0]!;
      return stripBom(p, ps.rs, ps.pieces).find((l) => /^Terminal marker,/.test(l.what))!.n;
    };
    expect(marks()).toBe(3);
    setStripSettings(p, "X1", { markers: "both" });
    expect(marks()).toBe(6);
    // The Terminals window's What this rail takes, as the bill.
    const ps = placedStrips(p)[0]!;
    expect(railTakes(p, railView(p, ps.page, ps.rail)).find((l) => l.what === "Number markers")!.n).toBe(6);
    const step = stripSteps(p, placedStrips(p)[0]!)[0]!;
    // A sub-item of its blocks since v0.9 E579, two of each said (*Marker, 5.1 mm, 1 to 3* by its width before).
    expect(step.pick!.find((l) => l.what === "Marker")).toEqual({ n: 6, what: "Marker", details: "two of each: 1 to 3", sub: true });
    // The sides said once over the list since v0.9 E910.
    expect(step.say).toBe("Fit these, left to right, each marker in on both sides");
  });

  test("counted twice in the Terminal markers schedule, each at both ends said; its export lists each channel for each side", () => {
    const { p } = strip();
    setStripSettings(p, "X1", { markers: "both" });
    const s = terminalMarkers(p);
    expect(terminalMarkerCount(s)).toBe(6);
    expect(stripMarkerRow(s[0]!)).toEqual({ strip: "X1", markers: "1, 2, 3, each at both ends", count: 6 });
    const rows = terminalMarkerExport(p);
    expect(rows.map((r) => `${r.channel} ${r.order} ${r.text}`)).toEqual(["Upper, field side 1 1", "Upper, field side 2 2", "Upper, field side 3 3", "Upper, panel side 1 1", "Upper, panel side 2 2", "Upper, panel side 3 3"]);
    // One side: as it was.
    setStripSettings(p, "X1", { markers: "panel" });
    expect(terminalMarkerExport(p).map((r) => r.channel)).toEqual(["Upper", "Upper", "Upper"]);
    expect(stripMarkerRow(terminalMarkers(p)[0]!)).toEqual({ strip: "X1", markers: "1, 2, 3", count: 3 });
  });

  test("two levels: the lower first in each block's line, at each end", () => {
    const { p, page, rail } = strip();
    const ps = placedStrips(p)[0]!;
    const first = ps.rs.pieces.find((q) => q.kind === "block")!;
    setBlocks(p, page, rail, "X1", [first.id], { levels: 2 });
    setStripSettings(p, "X1", { markers: "both" });
    const step = stripSteps(p, placedStrips(p)[0]!)[0]!;
    // Each level's marker by the row that says which level it goes on (v0.9 E910).
    expect([step.say, step.lines.some((l) => l.levels?.length === 2 && l.do.some((d) => / the lower, /.test(d)))]).toEqual(["Fit these, left to right, each marker in on both sides", true]);
  });

  test("KS-01's case: X30 marked on both sides", () => {
    const { project } = buildKs01(null);
    expect(stripSettingsOf(project, "X30").markers).toBe("both");
    // The strips laid after it keep their own (X31 on the panel side since v0.9 E559's case).
    expect(stripSettingsOf(project, "X32").markers).toBe("field");
  });
});

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { AUTO, wireRows, wiresRows } from "./wirepage";
import { fromIncomer } from "./wires";
import { setWireColour } from "./ops";

// v0.9 E439 (ruled 25 Dec 2026, 16:53, on mock-up 04): a wire's Properties as the property grid, one wire or several.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const props = web("Props.svelte");
const { project, wires } = buildKs01(null);
const pageOf = (id: string) => project.pages.find((pg) => pg.segments.some((s) => s.id === id))!;

describe("v0.9 E439: a wire's Properties as the grid", () => {
  test("one wire: its rows in the groups mock-up 04 draws, Number, Cable, Kind and Route, in that order", () => {
    const seg = wires.s1!;
    const rows = wireRows(project, pageOf(seg.id), seg);
    const cats = [...new Set(rows.map((r) => r.category))];
    expect(cats).toEqual(["Number", "Cable", "Kind", "Route"]);
    expect(rows.map((r) => r.id)).toEqual(["number", "locked", "showNumber", "numberWay", "cable", "size", "showSize", "core", "stripe", "showColour", "kind", "route"].filter((id) => rows.some((r) => r.id === id)));
    expect(rows.find((r) => r.id === "number")!.label).toBe("Wire number");
    // Its notes in the pane: each what the old form said under its box.
    expect(rows.every((r) => !!r.why)).toBe(true);
  });
  test("its core colour the grid's colour list: Auto first, with what it gives, then None and every colour with its swatch", () => {
    const seg = wires.s1!;
    const core = wireRows(project, pageOf(seg.id), seg).find((r) => r.id === "core")!;
    expect(core.editor.kind).toBe("colour");
    const opts = core.editor.kind === "colour" ? core.editor.options : [];
    expect(opts[0]!.value).toBe(AUTO);
    expect(opts[0]!.label).toMatch(/^Auto · /);
    expect(opts[1]!.label).toBe("None");
    expect(opts.slice(2).every((o) => !!o.swatch)).toBe(true);
    // On Auto there's nothing to stripe: it reads No stripe, and says why.
    expect(seg.colourSet).toBeUndefined();
    const stripe = wireRows(project, pageOf(seg.id), seg).find((r) => r.id === "stripe")!;
    expect(stripe.editor.kind).toBe("read");
    expect(stripe.shown).toBe("No stripe");
  });
  test("Reset route beside its route, red, where it was adjusted by hand; none where it wasn't", () => {
    const hand = wires.diCut!;
    const route = wireRows(project, pageOf(hand.id), hand).find((r) => r.id === "route")!;
    expect(route.after).toEqual({ label: "Reset route", to: "resetRoute", title: "Throw away the route drawn by hand: it's routed again by itself", danger: true });
    expect(wireRows(project, pageOf(wires.s1!.id), wires.s1!).find((r) => r.id === "route")!.after).toBeUndefined();
  });
  test("an incoming supply's field core: its kind read, never set", () => {
    const seg = wires.incL!;
    expect(fromIncomer(pageOf(seg.id), seg)).toBe(true);
    const kind = wireRows(project, pageOf(seg.id), seg).find((r) => r.id === "kind")!;
    expect(kind.editor.kind).toBe("read");
  });
  test("several wires as several parts: what they share, (mixed) where they differ", () => {
    const pg = pageOf(wires.s1!.id);
    const segs = [wires.s1!, wires.s2!].filter((s) => pg.segments.includes(s));
    const rows = wiresRows(project, pg, segs);
    // In one wire's groups and order (mock-up 04).
    expect(rows.map((r) => r.id)).toEqual(["cable", "size", "core", "kind"]);
    expect([...new Set(rows.map((r) => r.category))]).toEqual(["Cable", "Kind"]);
    expect(segs.length).toBe(2);
    // One given a colour by hand, the other on Auto: (mixed); both on Auto, *Auto*, each giving its own.
    const copy = JSON.parse(JSON.stringify(project)) as typeof project;
    const cpg = copy.pages.find((x) => x.id === pg.id)!;
    setWireColour(copy, pg.id, [wires.s1!.id], "Bu");
    const csegs = segs.map((s) => cpg.segments.find((x) => x.id === s.id)!);
    expect(wiresRows(copy, cpg, csegs).find((r) => r.id === "core")!.mixed).toBe(true);
    const both = wiresRows(project, pg, segs).find((r) => r.id === "core")!;
    expect(both.mixed).toBeUndefined();
    expect(both.value).toBe(AUTO);
  });
  test("Draft's Properties draws a wire on the grid, one or several; the old form and its several boxes are gone", () => {
    expect(props).toContain("<PropGrid rows={withChecks(wireRows(editor.project, page, seg), editor.findings, [seg.id])} onchange={wireChange} onlink={wireLink} label=\"Wire\" />");
    expect(props).toContain("<PropGrid rows={withChecks(wiresRows(editor.project, page, segs), editor.findings, segs.map((x) => x.id))} onchange={wiresChange} onlink={wireLink} label=\"What they have in common\" />");
    expect(props).not.toContain("WiresProps");
    expect(props).not.toContain("Reset wire routes");
    expect(props).toContain('<h3 title="Wire">Wire</h3>');
    for (const c of ['case "number":', 'case "locked":', 'case "released":', 'case "cable":', 'case "size":', 'case "core":', 'case "stripe":', 'case "kind":', 'case "showNumber":', 'case "numberWay":', 'case "showColour":']) expect(props).toContain(c);
    expect(props).toContain("if (value === AUTO) return wireColourToAuto(editor, pageId, [sid]);");
  });
});

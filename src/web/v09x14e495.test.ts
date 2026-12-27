import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "../core/checks";
import { findingsAbout } from "../core/grid";

// v0.9 E495: a part's Check findings shown in its Properties (as drafted). Found on 0.9.153: U1-8's plant view, picked
// from the Table's ↗, showed nothing of Check's warning about it, as a finding about the part as a whole marks no row.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const ks = buildKs01(null).project;
const findings = checkProject(ks);
const all = ks.pages.flatMap((pg) => pg.elements);

describe("v0.9 E495: a part's Check findings in its Properties", () => {
  test("KS-01's U1-8 plant view: its warning found for it, information not counted", () => {
    const views = all.filter((e) => e.symbol === "plant-view" && ks.plant.find((p) => p.id === e.params.plant)?.tag === "U1-8");
    const about = findingsAbout(findings, [views[0]!.id]);
    expect(about.some((f) => f.message.includes("Input Supply fan Run (U1-8) isn't wired to anything"))).toBe(true);
    expect(about.every((f) => f.level !== "info")).toBe(true);
  });
  test("errors first, then warnings", () => {
    const f = (level: "error" | "warning" | "info", id: string) => ({ level, message: level, ids: [id] });
    expect(findingsAbout([f("warning", "a"), f("info", "a"), f("error", "a"), f("error", "b")], ["a"]).map((x) => x.level)).toEqual(["error", "warning"]);
  });
  test("the dot is at Draft's and Panel's heads, one picked or several; its ↗ opens Check on it", () => {
    const props = src("Props.svelte");
    expect(props).toContain("<CheckDot {editor} ids={[one.id]} />");
    expect(props).toContain("<CheckDot {editor} ids={[...sel.map((e) => e.id), ...segs.map((x) => x.id)]} />");
    const ga = src("GaProps.svelte");
    expect(ga).toContain("<CheckDot {editor} ids={[one.id]} />");
    expect(ga).toContain("<CheckDot {editor} ids={items.map((i) => i.id)} />");
    const dot = src("CheckDot.svelte");
    expect(dot).toContain("const about = $derived(findingsAbout(editor.findings, ids));");
    expect(dot).toContain("editor.showInCheck(f)");
    const ed = readFileSync(new URL("./editor.svelte.ts", import.meta.url), "utf8");
    expect(ed).toContain("this.checkFocus = findingKey(f);");
    const ck = src("ChecksDialog.svelte");
    expect(ck).toContain("class:focus={focus === findingKey(f)}");
    // Its level's heading opened since v0.9 E518 (severity first).
    expect(ck).toContain("open.open(`level:${f.level}`);");
  });
  test("its list kept in the window, on the page's body, a click off it or Esc closing it (2 of 2)", () => {
    // Found driving it: drawn in Properties, the panel cut its words off at the left.
    const dot = src("CheckDot.svelte");
    expect(dot).toContain('style={paneAt()} use:portal bind:this={pane}>');
    expect(dot).toContain("const left = Math.max(8, Math.min(r.right - W, window.innerWidth - W - 8));");
    expect(dot).toContain("use:dismiss={{ isOpen: () => open, close: () => (open = false), also: () => [pane] }}");
  });
});

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { paramId, paramRows, setHere } from "./partpage";
import { paramApplies, requireSymbol } from "./symbols";

// v0.9 E441 (ruled 16:49 and 16:51, on mock-ups 01 and 02): a sweep of every grid, taking out each row that can't be set
// and tells nothing about the one picked; a setting kept from before that no longer applies stays, warned (E415).
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const { project } = buildKs01(null);
const all = project.pages.flatMap((pg) => pg.elements);

describe("v0.9 E441: Properties show only what applies", () => {
  test("a setting that doesn't apply as it's set is left out, unless it says where it comes from", () => {
    // A breaker's operator (fixed *none*) isn't shown; an isolator's is.
    const breaker = all.find((e) => e.symbol === "isolator" && e.params.function === "breaker")!;
    expect(paramRows(project, breaker, "").some((r) => r.id === paramId("operator"))).toBe(false);
    const p = requireSymbol("isolator").params.find((x) => x.key === "operator")!;
    expect(paramApplies(p, breaker, project)).toBe(false);
    // Nothing reads *Doesn't apply* where nothing was set.
    expect(all.flatMap((e) => paramRows(project, e, "")).some((r) => /^Doesn't apply/.test(r.why ?? "") && !r.warn)).toBe(false);
  });
  test("one set before that no longer applies stays, warned; set here means held and not its default", () => {
    const breaker = structuredClone(all.find((e) => e.symbol === "isolator" && e.params.function === "breaker")!);
    breaker.params.operator = "key";
    const row = paramRows(project, breaker, "").find((r) => r.id === paramId("operator"))!;
    expect(row.warn).toBe(true);
    expect(row.why).toContain("kept from before");
    const def = requireSymbol("isolator").params.find((x) => x.key === "operator")!;
    expect(setHere({ params: { operator: "turn" } }, def)).toBe(false);
    expect(setHere({ params: { operator: "key" } }, def)).toBe(true);
  });
  test("one Width row on a plant view, Fit to sheet beside it", () => {
    const props = web("Props.svelte");
    expect(props).toContain('after: { label: "Fit to sheet", to: "fitToSheet"');
    expect(props).not.toContain('add({ id: "fitToSheet"');
    expect(web("PropGrid.svelte")).toContain('{#if r.after}<button type="button" class="link after"');
  });
  test("a device's Cut-out only on what can go through a door or a side; one set before on a relay stays, warned", () => {
    const dp = web("DeviceProps.svelte");
    expect(dp).toContain('const through = !d.kind || ["plant", "isolator", "plugSocket", "panelSwitch"].includes(d.kind) || (d.mounting ?? []).includes("door");');
    expect(dp).toContain('if (through || set(d.cutout)) add({ id: "cutout", category: c, label: "Cut-out", ...(through ? {} : { warn: true,');
  });
});

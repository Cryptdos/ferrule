/** v0.9.x13 PR 8: a Panel data row set apart from its tick to show it (v0.9 E489, ruled 26 Dec 2026, 07:36). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { setPanelSet } from "./ops";
import { panelRows } from "./panelrows";
import { elementTexts } from "./tags";

const win = readFileSync(new URL("../web/components/PanelWindow.svelte", import.meta.url), "utf8");

describe("v0.9 E489: a row is set whether it's ticked or not; its tick says only whether it's printed", () => {
  test("every row's value is open to typing, ticked or not; the tick's title says what it does", () => {
    expect(win).not.toContain("disabled={!r.on}");
    expect(win).toContain('<input class="pdvalue" value={r.value} placeholder={r.example} list=');
    expect(win.match(/<input type="checkbox" checked=\{r\.on\} title=\{shownTitle\}/g)!.length).toBe(2);
    expect(win).toContain("{@const shownTitle = `Ticked, a ${which === \"build\" ? \"Build notes\" : \"Panel data\"} table on a sheet shows it; unticked, it keeps what it's set to and isn't printed`}");
    // *n shown* counts the ticked.
    expect(win).toContain('<span class="dim">{rows.filter((r) => r.on).length} shown</span>');
  });
  test("set unticked, a row keeps its value and isn't printed; ticked, KS-01's Panel data table on sheet 13 prints it", () => {
    const { project } = buildKs01(null);
    const set = (on: boolean) => setPanelSet(project, "panel", panelRows(project, "panel").map((r) => (r.key === "weight" ? { ...r, on, value: "85 kg" } : r)));
    const printed = () => {
      const el = project.pages.flatMap((p) => p.elements).find((e) => e.symbol === "paneldata" && (e.params.shows ?? "panel") === "panel")!;
      return (elementTexts(el, project) as { rows?: string[][] }).rows!;
    };
    set(false);
    expect(panelRows(project, "panel").find((r) => r.key === "weight")).toMatchObject({ on: false, value: "85 kg" });
    expect(printed().some((r) => r[0] === "Weight")).toBe(false);
    set(true);
    expect(printed().find((r) => r[0] === "Weight")).toEqual(["Weight", "85 kg"]);
  });
});

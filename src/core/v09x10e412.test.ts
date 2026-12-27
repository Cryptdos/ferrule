// v0.9 E412: marker exports, two ways (V29, ruled 16:07, ruling 28, and 16:59). Export: Ferrule's own tables in one
// download; Export as…: one, its columns picked and put in order, a header row or none, comma, semicolon or tab, set up
// each time and not saved. Rows in fitted order, level by level along each run; a marker's text the number alone; the
// strip's name on a bracket only where the strip shows it, as its own Kind (Group), counted apart. Since v0.9 E482 each
// marker schedule has its own two (v09x13e482.test.ts).
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { TERMINAL_MARKER_COLS, TERMINAL_MARKER_COUNT_COLS, TERMINAL_MARKER_KNOWN, WIRE_MARKER_COLS, WIRE_MARKER_COUNT_COLS, billOfMaterials, terminalMarkerCounts, terminalMarkerExport, toCsv, wireMarkerExport } from "./schedules";
import { placedStrips } from "./strips";

const ks = () => (buildKs01(null) as { project: Project }).project;
const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

describe("v0.9 E412: the terminal markers, in fitted order", () => {
  test("Export's columns, as 16:07 has them", () => {
    expect(TERMINAL_MARKER_COLS.map(([, h]) => h)).toEqual(["Strip", "Run", "Channel", "Order", "Text", "Pitch mm", "Kind"]);
    expect(WIRE_MARKER_COLS.map(([, h]) => h)).toEqual(["Wire", "End", "Text", "Size mm²"]);
    // Each count headed for what it is since v0.9 E482 (*Pitch or size* while one file held both).
    expect(TERMINAL_MARKER_COUNT_COLS.map(([, h]) => h)).toEqual(["Kind", "Pitch mm", "Count"]);
    expect(WIRE_MARKER_COUNT_COLS.map(([, h]) => h)).toEqual(["Kind", "Size mm²", "Count"]);
  });

  test("KS-01's X7, a run of two-level blocks: its group markers apart, each level's channel along the run", () => {
    const p = ks();
    const rows = terminalMarkerExport(p).filter((r) => r.strip === "X7");
    // X7's four on the 24 V supply, each numbered 3 by it since v0.9 E483.
    expect(toCsv(rows, TERMINAL_MARKER_COLS)).toBe(
      ["Strip,Run,Channel,Order,Text,Pitch mm,Kind", "X7,1,Bracket,1,X7,8,Group", "X7,1,Upper,1,3,6.1,Terminal", "X7,1,Upper,2,3,6.1,Terminal", "X7,1,Lower,1,3,6.1,Terminal", "X7,1,Lower,2,3,6.1,Terminal", "X7,1,Bracket,2,X7,8,Group", ""].join("\n"),
    );
  }, 120000);

  test("a block of three levels: upper, middle, lower; a gap starts the next run; a ring one marker (v0.9 E483)", () => {
    const p = ks();
    const x19 = terminalMarkerExport(p).filter((r) => r.strip === "X19");
    // Its feed-through levels on 24 V numbered 3 by it, its disconnects their own (v0.9 E483).
    expect(x19.map((r) => [r.run, r.channel, r.order, r.text])).toEqual([
      [1, "Upper", 1, "3"],
      [1, "Middle", 1, "41-14"],
      [1, "Lower", 1, "3"],
      [2, "Upper", 1, "41-24"],
    ]);
    // No group markers where the strip doesn't show its name.
    expect(x19.some((r) => r.kind === "Group")).toBe(false);
    // A ring one marker since v0.9 E483: X21's four at 24 V all read 3.
    expect(terminalMarkerExport(p).find((r) => r.strip === "X21")!.text).toBe("3");
  }, 120000);

  test("every level has its marker, blank where it has no number (C3), in its place along its channel", () => {
    const p = ks();
    const x7 = placedStrips(p).find((q) => q.rs.strip === "X7")!;
    const b = x7.rs.pieces.find((x) => x.kind === "block")!;
    if (b.kind === "block") delete b.levels[1]!.on;
    const lower = terminalMarkerExport(p).filter((r) => r.strip === "X7" && r.channel === "Lower");
    expect(lower.map((r) => [r.order, r.text])).toEqual([
      [1, ""],
      [2, "3"],
    ]);
  }, 120000);
});

describe("v0.9 E412: wire markers and what to order", () => {
  test("a row a wire end, where it lands named as the Terminals schedule names it", () => {
    const p = ks();
    const w = wireMarkerExport(p);
    expect(w.length).toBeGreaterThan(100);
    expect(w.every((r) => typeof r.end === "string" && r.end.length > 0)).toBe(true);
    expect(w.some((r) => /^X\d+:\d+-\d+$/.test(r.end))).toBe(true);
  }, 120000);

  test("the counts: terminal markers by pitch, group markers apart, as the bill counts them", () => {
    const p = ks();
    const t = terminalMarkerExport(p);
    const c = terminalMarkerCounts(t);
    const bom = billOfMaterials(p);
    // The bill's a line a surface (since v0.9 E479 KS-01 has strips on the wall's right face too): summed.
    const billed = (item: string) => bom.filter((b) => b.item === item).reduce((a, b) => a + b.quantity, 0);
    for (const r of c.filter((x) => x.kind === "Terminal")) expect(billed(`Terminal marker, ${r.pitch} mm`)).toBe(r.count);
    // X7's two, since v0.9 E453 X30 to X33's eight (their names along their brackets), and since v0.9 E552 X34's two
    // (a new strip takes the settings of the one before it, its group marker among them).
    expect(c.find((r) => r.kind === "Group")).toEqual({ kind: "Group", pitch: "8", count: 12 });
    expect(c.map((r) => r.kind)).toEqual([...c.filter((r) => r.kind === "Terminal"), ...c.filter((r) => r.kind === "Group")].map((r) => r.kind));
  }, 120000);
});

describe("v0.9 E412: Export as…", () => {
  test("its columns from what Ferrule knows, a header row or none, comma, semicolon or tab", () => {
    const rows = [{ a: "1", b: "x;y" }];
    expect(toCsv(rows, [["b", "B"], ["a", "A"]], { header: false, sep: ";" })).toBe('"x;y";1\n');
    expect(toCsv(rows, [["a", "A"]], { sep: "\t" })).toBe("A\n1\n");
    expect(toCsv([{ a: "x,y" }], [["a", "A"]])).toBe('A\n"x,y"\n');
    expect(TERMINAL_MARKER_KNOWN.map(([, h]) => h)).toEqual(["Strip", "Run", "Channel", "Order", "Text", "Pitch mm", "Kind", "Block", "Rail"]);
  });
  test("the marker schedules: Export and Export as…; set up each time, not saved", () => {
    const dlg = src("../web/components/SchedulesDialog.svelte");
    expect(dlg).toContain('a.download = `${base} ${which} markers.zip`;');
    expect(dlg).toContain("onclick={() => (exportAs = !exportAs)}>Export as…</button>");
    const as = src("../web/components/MarkerExportAs.svelte");
    expect(as).not.toMatch(/localStorage|settings\./);
    expect(as).toContain('{#each [[",", "Comma"], [";", "Semicolon"], ["\\t", "Tab"]] as [v, label] (v)}');
    expect(as).toContain("<label><input type=\"checkbox\" bind:checked={header} /> A header row</label>");
  });
});

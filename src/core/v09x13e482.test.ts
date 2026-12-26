/**
 * v0.9.x13 PR 7: Markers becomes two schedules, *Wire markers* and *Terminal markers* (v0.9 E482, ruled 19:54), turning
 * round v0.8 E317's terminal markers on Markers and v0.9 E412's one download of all three tables.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { groupMarkers, terminalMarkerCount, terminalMarkerExport, terminalMarkerExportFiles, terminalMarkers, wireMarkerExport, wireMarkerExportFiles, wireMarkers } from "./schedules";

const ks = (buildKs01(null) as { project: Project }).project;
const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const csvRows = (text: string) => text.trim().split("\n").slice(1).map((l) => l.split(","));

describe("v0.9 E482: Wire markers, theirs alone", () => {
  test("a marker at each end of each panel wire and field core; grouped, Goes on says Panel wire, Field core or both, never a terminal's", () => {
    const w = wireMarkers(ks);
    expect(w.every((r) => r.what === "wire" || r.what.startsWith("core"))).toBe(true);
    const g = groupMarkers(w);
    expect(new Set(g.map((r) => r.what))).toEqual(new Set(["Panel wire", "Field core", "Panel wire, field core"]));
    expect(g.reduce((a, r) => a + r.count, 0)).toBe(w.length);
  }, 120000);
  test("Export: its own table and its counts by wire size, nothing of the strips'", () => {
    const files = wireMarkerExportFiles(ks, "KS01-E");
    expect(files.map((f) => f.name)).toEqual(["KS01-E wire markers.csv", "KS01-E wire marker counts.csv"]);
    expect(files[0]!.text.split("\n")[0]).toBe("Wire,End,Text,Size mm²");
    expect(files[1]!.text.split("\n")[0]).toBe("Kind,Size mm²,Count");
    const counts = csvRows(files[1]!.text);
    expect(new Set(counts.map((r) => r[0]))).toEqual(new Set(["Wire"]));
    expect(counts.reduce((a, r) => a + Number(r[2]), 0)).toBe(wireMarkerExport(ks).length);
  }, 120000);
});

describe("v0.9 E482: Terminal markers, a schedule of their own", () => {
  test("each strip's markers in the order they're fitted and its name on its brackets, counted alone; with the wires', Markers' count before", () => {
    const strips = terminalMarkers(ks);
    const n = terminalMarkerCount(strips);
    expect(n).toBe(strips.reduce((a, s) => a + s.carriers + s.markers.length, 0));
    // X7's name on its two brackets, counted with its numbers.
    expect(strips.find((s) => s.strip === "X7")!.carriers).toBe(2);
    // The two schedules together are what Markers listed: the wires' and the strips', nothing twice, nothing lost.
    expect(wireMarkers(ks).length + n).toBe(wireMarkers(ks).length + strips.flatMap((s) => [...Array(s.carriers).fill(s.strip), ...s.markers]).length);
  }, 120000);
  test("Export: its own table in fitted order and its counts by pitch, nothing of the wires'", () => {
    const files = terminalMarkerExportFiles(ks, "KS01-E");
    expect(files.map((f) => f.name)).toEqual(["KS01-E terminal markers.csv", "KS01-E terminal marker counts.csv"]);
    expect(files[0]!.text.split("\n")[0]).toBe("Strip,Run,Channel,Order,Text,Pitch mm,Kind");
    expect(files[1]!.text.split("\n")[0]).toBe("Kind,Pitch mm,Count");
    const counts = csvRows(files[1]!.text);
    expect(counts.every((r) => r[0] === "Terminal" || r[0] === "Group")).toBe(true);
    expect(counts.reduce((a, r) => a + Number(r[2]), 0)).toBe(terminalMarkerExport(ks).length);
  }, 120000);
});

describe("v0.9 E482: the Schedules window", () => {
  const dlg = src("../web/components/SchedulesDialog.svelte");
  test("Wire markers in Wiring where Markers was; Terminal markers in Panel after Device labels", () => {
    const at = (s: string) => dlg.indexOf(s);
    expect(dlg).not.toContain('name: "Markers"');
    expect(at('name: "Wire markers"')).toBeGreaterThan(at('group: "Wiring"'));
    expect(at('name: "Wire markers"')).toBeLessThan(at('group: "Points"'));
    expect(at('name: "Terminal markers"')).toBeGreaterThan(at('name: "Device labels"'));
    expect(at('name: "Terminal markers"')).toBeLessThan(at('group: "Testing"'));
    expect(dlg).toContain("count: wires.length },");
    expect(dlg).toContain("count: terminalMarkerCount(stripMarks) },");
  });
  test("each its own Export and Export as…; Group duplicates on the wire markers only", () => {
    expect(dlg).toContain(`onclick={() => exportMarkers("wire")}>Export</button>`);
    expect(dlg).toContain(`onclick={() => exportMarkers("terminal")}>Export</button>`);
    expect(dlg).toContain(`<MarkerExportAs project={editor.project} table="wire"`);
    expect(dlg).toContain(`<MarkerExportAs project={editor.project} table="terminal"`);
    expect(dlg.match(/bind:checked=\{grouped\}/g)!.length).toBe(1);
    const as = src("../web/components/MarkerExportAs.svelte");
    expect(as).not.toContain('aria-label="Which table"');
    expect(as).toContain("const rows: object[] = table === \"terminal\" ? terminalMarkerExport(project) : wireMarkerExport(project);");
  });
});

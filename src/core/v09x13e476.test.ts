import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { FORMAT_VERSION, type Project } from "./model";
import { panel3d } from "./panel3d";
import { TONE } from "./models3d";
import { stripModel, type StripBit } from "./partmodels";
import { placedStrips, stripBlocks, stripCovers, type PlacedStrip } from "./strips";
import { parseProject } from "./validate";

// v0.9 E476: one cover, the Flash cover, fitted or not; no cover across a group (ruled 16:36, 16:37 and 18:41, turning
// round part of E408's ruling 27). Found on 0.9.145: three forms, a clip-on cover, a flash marker and a cover across a
// group, the last no item that's sold.
const ks = buildKs01(null).project;
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;

describe("v0.9 E476: one cover, the flash cover", () => {
  test("a block's flash cover is ticked or not, kept in the file; the three forms are gone, the format moved on", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(129);
    const raw = JSON.parse(JSON.stringify(ks));
    const b0 = raw.pages.flatMap((pg: { gaItems?: { strips?: { strip: string; pieces: Record<string, unknown>[] }[] }[] }) => pg.gaItems ?? []).flatMap((it: { strips?: { strip: string; pieces: Record<string, unknown>[] }[] }) => it.strips ?? []).find((s: { strip: string }) => s.strip === "X0")!.pieces.find((q: Record<string, unknown>) => q.kind === "block")!;
    expect(b0.flash).toBe(true);
    b0.cover = "group";
    const back = stripBlocks(strip(parseProject(raw), "X0").rs)[0]!;
    expect(back.flash).toBe(true);
    expect("cover" in back).toBe(false);
  });
  test("KS-01: X0's L1 (push-in) and X6's screw block have one; X0's group cover is gone", () => {
    expect(stripBlocks(strip(ks, "X0").rs).filter((b) => b.flash).length).toBe(1);
    expect(stripCovers(ks, strip(ks, "X6").rs)).toEqual([{ what: "Flash cover, for 4 mm² screw terminal blocks", blocks: [stripBlocks(strip(ks, "X6").rs)[4]!] }]);
  });
  test("in 3D its shape follows the block's connection: over a screw block's two screws, in its own place on a push-in block, its marker kept", () => {
    const bit = (conn: "push" | "screw", flash: boolean): StripBit => ({ kind: "block", w: 5.1, h: 60, levels: 1, type: "plain", says: "1", conn, ...(flash ? { flash: true as const } : {}) });
    const yellow = (s: ReturnType<typeof stripModel>) => s.filter((q) => q.t === "box" && q.c === TONE.yellow);
    const size = { w: 5.1, h: 60, d: 45 };
    const screw = yellow(stripModel(size, [bit("screw", true)]));
    const push = yellow(stripModel(size, [bit("push", true)]));
    expect(screw.length).toBe(1);
    expect(push.length).toBe(1);
    const span = (q: (typeof screw)[number]) => (q.t === "box" ? q.y[1] - q.y[0] : 0);
    // The screw block's spans its two screws, near its ends; the push-in block's is a small one in its own place.
    expect(span(screw[0]!)).toBeGreaterThan(span(push[0]!) * 3);
    // Its marker is kept: the same number of the block's own solids but the cover and, since v0.9 E454, its flash.
    expect(stripModel(size, [bit("push", true)]).length - stripModel(size, [bit("push", false)]).length).toBe(2);
    expect(panel3d(ks)).toBeTruthy();
  });
  test("the window's table ticks it, its *Cover* (v0.9 E774); a mains potential says where it's fitted", () => {
    const win = readFileSync(new URL("../web/components/TerminalsWindow.svelte", import.meta.url), "utf8");
    const table = readFileSync(new URL("../web/components/TermTable.svelte", import.meta.url), "utf8");
    expect(table).toContain('{ key: "flash", label: "Cover", w: 70 }');
    expect(table).toContain('out.flash = { text: b.flash ? "Yes" : "No", tick: !!b.flash, title: "A flash cover over it" };');
    expect(table).toContain("Mains: its number reaches a low-voltage supply. A cover's yours to add, in Cover");
    expect(win).not.toContain("COVER_WORDS");
  });
});

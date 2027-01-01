import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import type { Project } from "./model";
import { placedStrips, stripBlocks, blockSetup, stripSettingsOf, type PlacedStrip } from "./strips";
import { applyStripRow, stripRows } from "./termpage";
import { termMarks } from "./termrules";
import { setStripSettings } from "./ops";
import { pushIn } from "./pushin.testkit";

// v0.9 E446: a strip's connection reaches its blocks, as its size does. Found on 0.9.145: a strip's connection changed
// and its blocks set on their own kept theirs, a standard screw block in a push-in strip marked *discouraged*.
const ks = (): Project => pushIn(buildKs01(null).project);
const strip = (p: Project, n: string): PlacedStrip => placedStrips(p).find((q) => q.rs.strip === n)!;
const marks = (p: Project, n: string) =>
  stripBlocks(strip(p, n).rs).flatMap((b) => {
    const s = blockSetup(p, n, b);
    return termMarks(b, s.connection, s.size, stripSettingsOf(p, n).connection).filter((m) => m.mark === "discouraged").map((m) => m.why);
  });

describe("v0.9 E446: a strip's connection reaches its blocks", () => {
  test("changed in the strip's page, every block takes it, those set on their own too; none is then marked", () => {
    const p = ks();
    // X5's earths are screw blocks in a push-in strip (v0.9 E74's case): discouraged, as their device had them.
    expect(marks(p, "X5")).toContain("a screw block in a push-in strip");
    applyStripRow(p, "X5", "s.connection", "screw");
    expect(stripBlocks(strip(p, "X5").rs).every((b) => b.connection === undefined)).toBe(true);
    expect(stripBlocks(strip(p, "X5").rs).every((b) => blockSetup(p, "X5", b).connection === "screw")).toBe(true);
    expect(marks(p, "X5")).toEqual([]);
    applyStripRow(p, "X5", "s.connection", "push");
    expect(stripBlocks(strip(p, "X5").rs).every((b) => blockSetup(p, "X5", b).connection === "push")).toBe(true);
  });
  test("its default block and the blocks it keeps off a rail follow it too", () => {
    const p = ks();
    setStripSettings(p, "X6", { dflt: { levels: [{ fn: "feed" }], connection: "screw" }, off: { pieces: [{ id: "tb-off", kind: "block", levels: [{ fn: "feed" }], connection: "screw" }] } });
    applyStripRow(p, "X6", "s.connection", "push");
    expect(p.strips!.X6!.dflt!.connection).toBeUndefined();
    expect((p.strips!.X6!.off!.pieces[0] as { connection?: string }).connection).toBeUndefined();
  });
  test("its page says so", () => {
    const p = ks();
    expect(stripRows(p, "X5").find((r) => r.id === "s.connection")!.why).toContain("it changes every block's, one set on its own too (v0.9 E446)");
  });
});

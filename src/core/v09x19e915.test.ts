/** v0.9 E915: the *Terminal markers* schedule lists none for a block that has none, as the export, the bill and the pack do. */
import { describe, expect, test } from "bun:test";
import { buildBms01 } from "../bench/bms01";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildDb01 } from "../bench/db01";
import { buildKs01 } from "../bench/ks01";
import { clone, type Project } from "./model";
import { setBlocks } from "./ops";
import { terminalMarkerCount, terminalMarkerExport, terminalMarkers } from "./schedules";
import { placedStrips, stripBlocks, terminalFn } from "./strips";
import { displayTag } from "./tags";

const exported = (p: Project, strip: string) => terminalMarkerExport(p).filter((r) => r.strip === strip && r.kind === "Terminal" && r.text).map((r) => r.text).sort();
const listed = (p: Project, strip: string) => terminalMarkers(p).find((s) => s.strip === strip)!.markers.map((m) => m.text).sort();

describe("v0.9 E915: a marker for each block that has one, and no more", () => {
  test("CP-01's and DB-01's as their exports have them: 154 and 8, where the schedule said 175 and 10", () => {
    const [cp, db] = [buildCp01(null).project, buildDb01(null).project];
    expect([terminalMarkerCount(terminalMarkers(cp)), terminalMarkerCount(terminalMarkers(db))]).toEqual([154, 8]);
  });
  test("strip by strip, on every example: the export's, and its plain numbers on no block yet", () => {
    for (const p of [buildCp01(null).project, buildDb01(null).project, buildCp02(null).project, buildBms01(null).project, buildKs01(null).project]) {
      const on = new Set(placedStrips(p).flatMap((q) => stripBlocks(q.rs).flatMap((b) => b.levels.map((l) => l.on))));
      for (const { strip } of terminalMarkers(p)) {
        const loose = p.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "terminal" && e.zone !== "external" && String(e.params.strip ?? "X1") === strip && !on.has(e.id) && terminalFn(e) !== "earth").map((e) => displayTag(e, p));
        // A strip marked on both sides is exported twice (v0.9 E556); listed once, with how many ends.
        expect(listed(p, strip)).toEqual([...new Set(exported(p, strip)), ...loose].sort());
      }
    }
  }, 200000);
  test("a block's markers taken off or put on, its line follows: an earth's with a marker, a feed-through with none", () => {
    const p = clone(buildDb01(null).project);
    const ps = placedStrips(p)[0]!;
    const [earth, plain] = [(f: boolean) => f, (f: boolean) => !f].map((want) => stripBlocks(ps.rs).find((b) => want(b.levels[0]!.fn === "earth"))!);
    const was = terminalMarkerCount(terminalMarkers(p));
    setBlocks(p, ps.page.id, ps.rail.id, ps.rs.strip, [earth!.id], { marker: true });
    expect(terminalMarkerCount(terminalMarkers(p))).toBe(was + 1);
    setBlocks(p, ps.page.id, ps.rail.id, ps.rs.strip, [plain!.id], { marker: false });
    expect(terminalMarkerCount(terminalMarkers(p))).toBe(was);
  });
});

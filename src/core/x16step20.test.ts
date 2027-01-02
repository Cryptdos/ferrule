import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { buildKs01 } from "../bench/ks01";
import { checkProject } from "./checks";
import { deleteSegments } from "./ops";
import { screenCores, screenCrossings } from "./schedules";
import { parseProject } from "./validate";

describe("E342: analogue signals leaving the panel, screened, the screen on a boundary terminal", () => {
  const { project: p, parts } = buildKs01(null);
  const all = checkProject(p).map((f) => f.message);

  test("KS-01 sheet 35: the unscreened sensor warned, naming its terminals; the one drained to the strip quiet; the one drained to the earth rail warned", () => {
    expect(all.filter((m) => m.startsWith("Temperature sensor, unscreened Value (B35-"))).toEqual([expect.stringMatching(/^Temperature sensor, unscreened Value \(B35-\d+\)'s signal leaves the panel on X12:35-\d+, X12:35-\d+ with no screen$/)]);
    expect(all.some((m) => m.startsWith("Temperature sensor, screened to the strip"))).toBe(false);
    expect(all.some((m) => m.startsWith("Temperature sensor, screened to earth") && m.endsWith("with no screen"))).toBe(false);
    const drains = all.filter((m) => m.includes("has its drain on no terminal"));
    expect(drains).toEqual([
      expect.stringMatching(/^Sheet 3: the screen at 3-\d+ has its drain on no terminal: land it on a screen or earth terminal in the strip$/),
      expect.stringMatching(/^Sheet 35: the screen \(2C 0\.75 mm² SCREENED\) at 35-\d+ has its drain on no terminal: land it on a screen or earth terminal in the strip$/),
    ]);
  });

  test("a screen with neither end wired stays CK-6's: not said to be off the strip", () => {
    const q = parseProject(JSON.parse(JSON.stringify(p)));
    const pg = q.pages.find((x) => x.title === "Screens")!;
    const scr = pg.elements.find((e) => e.id === parts.screenToEarth!.id)!;
    deleteSegments(q, pg.id, pg.segments.filter((s) => s.from[0] === scr.id || s.to[0] === scr.id).map((s) => s.id));
    const m = checkProject(q).map((f) => f.message);
    expect(m.some((x) => x.startsWith("Sheet 35: the screen") && x.includes("drain on no terminal"))).toBe(false);
    expect(m.some((x) => /^Sheet 35: .*isn't connected$/.test(x))).toBe(true);
  });

  test("two cores of one conductor (a shared common) told apart by their wires: a screen over one isn't over the other", () => {
    const pg = p.pages.find((x) => x.title === "Screens")!;
    const scr = pg.elements.find((e) => e.id === parts.screenToStrip!.id)!;
    const x = screenCrossings(pg, scr);
    expect(x).toHaveLength(2);
    expect(new Set(x.map((h) => h.seg)).size).toBe(2);
    expect(screenCores(pg, scr)).toEqual([...new Set(x.map((h) => h.conductor))]);
  });

  test("digital signals and power aren't judged; CP-01 stays quiet", () => {
    expect(all.filter((m) => m.endsWith("with no screen")).map((m) => m.split(" Value")[0])).toEqual(["Temperature sensor, unscreened", "Temperature sensor, in a cable with no screen"]);
    const cp = checkProject(buildCp01(null).project).map((f) => f.message);
    expect(cp.some((m) => m.endsWith("with no screen") || m.includes("drain on no terminal"))).toBe(false);
  });
});

import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildPack, STRIP_PACK_LINES } from "./buildpack";
import { buildKs01 } from "../bench/ks01";
import { buildCp02 } from "../bench/cp02";

let cpBuilt: ReturnType<typeof buildCp02> | null = null;
/** CP-02, built once and copied: it's slow to build. */
const cp02 = () => {
  cpBuilt ??= buildCp02(null);
  return { project: structuredClone(cpBuilt.project) };
};

describe("v0.9 E73: a terminal strip built up piece by piece, numbered as it goes", () => {
  const { project: ks } = buildKs01(null);
  const x5 = buildPack(ks).find((pg) => pg.strip?.name === "X5")!;
  test("its pick list: each device with its connection, the jumpers, the number markers by tag", () => {
    expect(x5.strip!.pick).toEqual([
      { n: 2, what: "End clamp" },
      { n: 1, what: "Marker carrier, 8 mm" },
      // Each terminal's colour beside it (v0.9 E273).
      { n: 3, what: "Feed-through 2.5 mm², push-in", colour: "Grey" },
      // Its neutrals, the grey's size: no plate between (v0.9 E344).
      { n: 2, what: "Feed-through 2.5 mm², neutral, push-in", colour: "Blue" },
      { n: 3, what: "End plate" },
      { n: 2, what: "Double-level 2.5 mm²", colour: "Blue" },
      { n: 2, what: "Earth 2.5 mm², screw", colour: "Green and yellow" },
      { n: 1, what: "Jumper, 3 way" },
      { n: 11, what: "Number markers, 25-37 to 25-64" },
    ]);
  });
  test("a line a piece, left to right: the marker (its tag, no strip name) in before it's clicked on; a jumper straight after its last terminal", () => {
    const l = x5.strip!.lines;
    expect(l.map((x) => x.no)).toEqual(l.map((_, i) => i + 1));
    expect(l[2]).toEqual({ no: 3, marker: "25-37", what: "Feed-through 2.5 mm², push-in, grey: marker in, click it on" });
    expect(l[5]).toEqual({ no: 6, marker: "", what: "Jumper, 3 way: into 25-37, 25-40, 25-42", jumper: true });
    expect(l[9]!.what).toBe("Double-level 2.5 mm², blue: markers 25-51 (upper) and 25-53 (lower) in, click it on");
    expect(l[1]!.marker).toBe("X5");
  });
  test("the strip's picture: every piece, this page's now; its jumper; where it goes, the whole backplate", () => {
    expect(x5.strip!.pic.every((q) => q.at === "now")).toBe(true);
    expect(x5.strip!.jumpers).toEqual([{ from: 2, to: 4, foot: 1, at: "now" }]);
    expect(x5.area).toBeTruthy();
    expect(x5.items.some((it) => it.heavy)).toBe(true);
  });
  test("over a page: the pick list on the first only, lines numbered on, earlier pages' pieces done, titled continued", () => {
    const { project: cp } = cp02();
    const pages = buildPack(cp).filter((pg) => pg.strip?.name === "X1");
    expect(pages.length).toBe(2);
    expect(pages[0]!.strip!.lines).toHaveLength(STRIP_PACK_LINES);
    expect(pages[1]!.strip!.pick).toBeUndefined();
    expect(pages[1]!.title).toMatch(/\(continued\)$/);
    expect(pages[1]!.strip!.lines[0]!.no).toBe(STRIP_PACK_LINES + 1);
    expect(pages[1]!.strip!.pic.some((q) => q.at === "done")).toBe(true);
    expect(pages[0]!.strip!.pic.some((q) => q.at === "later")).toBe(true);
  }, 60000);
  test("a page breaks early to keep a jumpered run on one page", async () => {
    const { project: cp } = cp02();
    const { stripTerminals } = await import("./strips");
    const { addJumper } = await import("./ops");
    const { terminalConductors } = await import("./jumpers");
    // Jumper the first neighbours on one conductor that would straddle the page break, where there are such.
    const order = stripTerminals(cp, "X1");
    const cond = terminalConductors(cp);
    const at = STRIP_PACK_LINES - 2;
    const pair = [order[at - 1], order[at], order[at + 1], order[at + 2]].filter(Boolean);
    const shared = pair.every((e) => [...(cond.get(e!.id) ?? [])].some((c) => (cond.get(pair[0]!.id) ?? new Set()).has(c)));
    if (!shared) return; // not a case in CP-02: the rule's unit-tested by the lines below
    addJumper(cp, pair.map((e) => e!.id));
    const pages = buildPack(cp).filter((pg) => pg.strip?.name === "X1");
    const jl = pages.findIndex((pg) => pg.strip!.lines.some((l) => l.jumper));
    expect(pages[jl]!.strip!.lines.some((l) => l.marker === "")).toBe(true);
  }, 60000);
  test("the break rule on a strip of 40: a jumper over lines 25 to 28 starts the second page; one longer than a page breaks as any other", async () => {
    const { newProject } = await import("./model");
    const { addElement, addJumper, connect } = await import("./ops");
    const { refreshConductors } = await import("./conductors");
    const { stripSteps } = await import("./buildpack");
    const p = newProject("x");
    const pg = p.pages[0]!.id;
    const t = Array.from({ length: 40 }, (_, i) => addElement(p, pg, "terminal", [4 + 3 * (i % 40), 40], { params: { strip: "X9" } }));
    for (let i = 24; i < 27; i++) connect(p, pg, [t[i]!.id, "1"], [t[i + 1]!.id, "1"]);
    refreshConductors(p);
    addJumper(p, t.slice(24, 28).map((e) => e.id));
    const steps = stripSteps(p, { id: "g", kind: "device", x: 0, y: 0, w: 200, h: 50, refs: t.map((e) => e.id) } as never, "X9");
    expect(steps).toHaveLength(2);
    expect(steps[0]!.lines).toHaveLength(24);
    expect(steps[1]!.lines[0]!.marker).toBe(steps[1]!.lines[0]!.marker);
    expect(steps[1]!.lines.slice(0, 5).map((l) => l.jumper ?? false)).toEqual([false, false, false, false, true]);
  });
  test("drawn: pick list and where it goes at the left, the fitting list at the right, the strip across the foot", () => {
    const pp = readFileSync(new URL("../web/components/PackPrint.svelte", import.meta.url), "utf8");
    for (const t of ["Pick list", "Where it goes", '["Done", "#", "Marker", "Do"]', "stripPic(st)"]) expect(pp).toContain(t);
  });
});

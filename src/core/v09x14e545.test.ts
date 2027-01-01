/**
 * v0.9.x14 PR 6: Lay a strip here, a strip that exists, moved or begun (v0.9 E545, ruled 26 Dec 2026, 23:19). Found on
 * 0.9.153: any name was laid, a new one making an empty strip, though strips are Draft's.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { gaFrame } from "./ga";
import type { Page, Project } from "./model";
import { layStripHere, takeStripOff } from "./ops";
import { placedStrips, stripNames, stripTerminals } from "./strips";

const win = readFileSync(new URL("../web/components/TerminalsWindow.svelte", import.meta.url), "utf8");
const surface = (p: Project, title: string) => p.pages.find((x) => x.surface && x.title === title)!;
/** A rail on backplate C2 with room for X33 and no strip of its name. */
const roomy = (p: Project, pg: Page, len: number) => (pg.gaItems ?? []).find((r) => r.kind === "rail" && (r.upright ? r.h : r.w) >= len && !(r.strips ?? []).length)!;

describe("v0.9 E545: Lay a strip here, only a strip that exists", () => {
  test("X33, laid on backplate C1's rail 1, moves here with its blocks: off that rail, on this one where it's put", () => {
    const { project: p } = buildKs01(null);
    const c1 = surface(p, "Backplate C1");
    const c2 = surface(p, "Backplate C2");
    const from = placedStrips(p, c1).find((q) => q.rs.strip === "X33")!;
    const pieces = from.rs.pieces.map((x) => x.id);
    const to = roomy(p, c2, from.w);
    expect(gaFrame(p, c2)).toBeTruthy();
    const went = layStripHere(p, c2.id, to.id, "X33", 5);
    expect(went).toBe(5);
    expect(placedStrips(p).filter((q) => q.rs.strip === "X33").map((q) => [q.page.id, q.rail.id])).toEqual([[c2.id, to.id]]);
    expect(to.strips!.find((s) => s.strip === "X33")!.pieces.map((x) => x.id)).toEqual(pieces);
  });
  // One not laid yet comes with its blocks since v0.9 E918 (v09x19e918.test.ts; empty before).
  test("one not laid yet begins here; one kept off its rail is laid with its blocks back", () => {
    const { project: p } = buildKs01(null);
    const c2 = surface(p, "Backplate C2");
    const unlaid = stripNames(p).find((n) => !placedStrips(p).some((q) => q.rs.strip === n) && !p.strips?.[n]?.off);
    const to = roomy(p, c2, 30);
    if (unlaid) {
      layStripHere(p, c2.id, to.id, unlaid, 0);
      expect(to.strips!.find((s) => s.strip === unlaid)!.pieces.length).toBe(stripTerminals(p, unlaid).length);
    }
    const x5 = placedStrips(p, c2).find((q) => q.rs.strip === "X5")!;
    const pieces = x5.rs.pieces.map((x) => x.id);
    takeStripOff(p, c2.id, x5.rail.id, "X5");
    layStripHere(p, c2.id, to.id, "X5", 0);
    expect(to.strips!.find((s) => s.strip === "X5")!.pieces.map((x) => x.id)).toEqual(pieces);
  });
  test("no new names: a name the project hasn't is refused, as a strip is named by its terminals in Draft", () => {
    const { project: p } = buildKs01(null);
    const c2 = surface(p, "Backplate C2");
    const to = roomy(p, c2, 30);
    expect(() => layStripHere(p, c2.id, to.id, "X999", 0)).toThrow("There's no strip X999: a strip is named by its terminals in Draft");
    expect((to.strips ?? []).some((s) => s.strip === "X999")).toBe(false);
  });
  test("the window offers only the project's strips not on this rail, each saying what laying it does; no name typed", () => {
    expect(win).not.toContain('<input list="strip-names"');
    expect(win).toContain('<label>Strip <select value={laying.name} onchange={(e) => layOf(e.currentTarget.value)} aria-label="The strip to lay here">{#each toLay as t (t.name)}<option value={t.name}>{t.name} · {t.says}</option>{/each}</select></label>');
    expect(win).toContain("Rail ${railNumber(there.page, there.rail)}: moves here`");
    expect(win).toContain('`not laid yet: ${n} terminal${n === 1 ? "" : "s"}, a block each`');
    expect(win).toContain('{toLay.find((t) => t.name === laying?.name)?.moves ? "Move it here" : "Lay it"}');
  });
});

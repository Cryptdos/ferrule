/** v0.8.x9 step 1, third PR: a supply's conductor can mark its wires with its name (E232). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildCp02 } from "../bench/cp02";
import { checkProject } from "./checks";
import { refreshConductors } from "./conductors";
import { FORMAT_VERSION, supplyMark, type Project } from "./model";
import { updateDistribution } from "./ops";
import { renumber } from "./renumber";
import { wireMarkers } from "./schedules";
import { elementTexts } from "./tags";
import { legLabels } from "./wires";
import { localGeometry } from "./symbols";

const dist = (p: Project, name: string) => p.distributions.find((d) => d.name === name)!;

describe("E232: Mark with name", () => {
  test("the file's format moves on", () => {
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(51);
  });
  test("ticked, a conductor's mark is its name; unticked, its number", () => {
    const { project: p } = buildKs01(null);
    const ul = dist(p, "UL");
    expect(ul.markWithName).toBe(true);
    expect(supplyMark(ul)).toBe("UL");
    updateDistribution(p, ul.id, { markWithName: false });
    expect(ul.markWithName).toBeUndefined();
    expect(supplyMark(ul)).toBe(String(ul.tag));
  });
  test("KS-01 sheet 10: the wire past the plain terminal reads UL, in the markers too; its terminal keeps its own (v0.9 E804); unticked, its number", () => {
    const { project: p, wires } = buildKs01(null);
    const page = p.pages.find((pg) => pg.number === 10)!;
    const on = p.conductors.find((c) => c.id === wires.upsOn!.conductor)!;
    expect(on.number).toBe("UL");
    // The terminal on its way out keeps its own number (v0.9 E804), so the wire past it says it's UL.
    const seg = page.segments.find((s) => s.id === wires.upsOn!.id)!;
    const term = page.elements.find((e) => e.symbol === "terminal" && (e.id === seg.from[0] || e.id === seg.to[0]))!;
    expect(elementTexts(term, p).tag ?? term.tag).toBe("10-11");
    expect(legLabels(p, page).get(wires.upsOn!.id)?.number).toBe("UL");
    // The drop onto the rail prints nothing (E152); the rail reads UL.
    expect(legLabels(p, page).get(wires.upsDrop!.id)?.number).toBeUndefined();
    const markers = wireMarkers(p).filter((m) => m.wire === "UL");
    expect(markers.length).toBeGreaterThan(0);
    expect(markers.filter((m) => m.what === "wire").every((m) => m.text === "UL")).toBe(true);
    const ul = dist(p, "UL");
    updateDistribution(p, ul.id, { markWithName: false });
    refreshConductors(p);
    renumber(p);
    expect(p.conductors.find((c) => c.id === wires.upsOn!.conductor)!.number).toBe(String(ul.tag));
  });
  test("its rail reads UL at its end, in the number's place, with no brackets and no number", () => {
    const { project: p } = buildKs01(null);
    const page = p.pages.find((pg) => pg.number === 10)!;
    const ul = dist(p, "UL");
    const rail = page.elements.find((e) => e.symbol === "rail" && e.params.dist === ul.id)!;
    const texts = localGeometry(rail, elementTexts(rail, p)).prims.filter((x) => x.t === "text").map((x) => (x as { text: string }).text);
    expect(texts).toContain("UL");
    expect(texts.some((t) => t.includes("(") || t === String(ul.tag))).toBe(false);
  });
  test("Check: two conductors marking their wires the same is an error", () => {
    const { project: p } = buildKs01(null);
    // A conductor of another supply named UL and ticked: its wires would read UL too.
    const ul = dist(p, "UL");
    expect(ul).toBeDefined();
    const other = p.distributions.find((d) => d.supply !== ul.supply && !d.from)!;
    other.name = "UL";
    other.markWithName = true;
    const f = checkProject(p).filter((m) => /would mark their wires the same/.test(m.message));
    expect(f.length).toBe(1);
    expect(f[0]!.level).toBe("error");
  });
  test("CP-02: UL and UN are a ticked supply; sheet 14's drops print nothing, their rails UL and UN", () => {
    const { project: p } = buildCp02(null);
    const page = p.pages.find((pg) => pg.number === 14)!;
    for (const name of ["UL", "UN"]) {
      const d = dist(p, name);
      expect(d.markWithName).toBe(true);
      const rail = page.elements.find((e) => e.symbol === "rail" && e.params.dist === d.id)!;
      const labels = legLabels(p, page);
      for (const s of page.segments.filter((x) => x.from[0] === rail.id || x.to[0] === rail.id)) {
        expect(labels.get(s.id)?.number).toBeUndefined();
        expect(p.conductors.find((c) => c.id === s.conductor)!.number).toBe(name);
      }
    }
  }, 30_000);
});

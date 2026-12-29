import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { clone, type Project } from "./model";
import { addElement, connect } from "./ops";
import { renumber } from "./renumber";
import { wireMarkers } from "./schedules";
import { testSheets } from "./testsheets";
import { wireRows } from "./wirepage";
import { legLabels, earthConductors } from "./wires";
import { autoColourOfLeg } from "./legcolours";
import { uncolouredWires } from "./checks";

// v0.9 E609 (ruled 28 Dec 2026, 08:25; E605 folded into it, 29 Dec 2026, 01:06): an earth wire is judged by the wire,
// not its conductor. A drawn leg with an earth at either of its own ends (an earth symbol, an earth terminal, an earth
// block, or a block or rail on the Earth) is an earth wire: it prints no number, has no marker, and is green-yellow by
// itself, changed by hand as any leg is; the rest of its conductor keeps its number and colour. Tried on CP-01 in the
// readiness chat: PSU-01's 0 V wired to an earth.
const cp = buildCp01(null).project;

function bonded(): { p: Project; bond: string; zeroV: string[]; sheet: string } {
  const p = clone(cp);
  const page = p.pages.find((pg) => pg.number === 8)!;
  const psu = p.plant.find((x) => x.tag === "PSU-01")!;
  const view = page.elements.find((e) => e.symbol === "plant-view" && e.params.plant === psu.id)!;
  const zeroV = page.segments.filter((s) => (s.from[0] === view.id && s.from[1] === "5") || (s.to[0] === view.id && s.to[1] === "5")).map((s) => s.id);
  const earth = addElement(p, page.id, "earth", [view.pos[0] + 12, view.pos[1] + 14]);
  const bond = connect(p, page.id, [view.id, "5"], [earth.id, "E"]).id;
  renumber(p);
  return { p, bond, zeroV, sheet: page.id };
}

describe("v0.9 E609: an earth wire judged by the wire", () => {
  test("fail first: PSU-01's 0 V bonded to an earth prints 4 on its own legs, nothing on the bond", () => {
    const { p, bond, zeroV, sheet } = bonded();
    const page = p.pages.find((pg) => pg.id === sheet)!;
    // The bond is in 0 V's conductor, which reaches an earth: the whole conductor is an earth conductor still.
    expect(earthConductors(p).has(page.segments.find((s) => s.id === bond)!.conductor)).toBe(true);
    const labels = legLabels(p, page);
    expect(labels.get(bond)?.number).toBeUndefined();
    const numbered = zeroV.filter((id) => labels.get(id)?.number === "4");
    expect(numbered.length).toBeGreaterThan(0);
  });
  test("fail first: the bond has no marker; the 0 V's own legs are marked 4", () => {
    const { p } = bonded();
    // PSU-01's 0 V terminal reads "-": three 0 V legs leave it, each marked 4 there; the bond, a fourth, has none.
    const at = wireMarkers(p).filter((m) => m.end === "PSU-01:-");
    expect(at.length).toBe(3);
    expect(at.every((m) => m.text === "4" && m.colour === "Wh")).toBe(true);
    // Nor has its earth end, or PSU-01's own earth wire to the earth symbol.
    expect(wireMarkers(p).filter((m) => m.end === "PSU-01:E").length).toBe(0);
  });
  test("fail first: the bond's Auto is green-yellow; the 0 V it bonds stays white", () => {
    const { p, bond, zeroV, sheet } = bonded();
    const page = p.pages.find((pg) => pg.id === sheet)!;
    expect(page.segments.find((s) => s.id === bond)!.colour).toBe("GnYe");
    expect(autoColourOfLeg(p, bond)).toBe("GnYe");
    for (const id of zeroV) expect(page.segments.find((s) => s.id === id)!.colour).toBe("Wh");
  });
  test("CP-01's ordinary earth wires have no markers: 48 rows fewer than at 0.9.160", () => {
    // At 0.9.160 the schedule made a marker at each end of each of CP-01's 24 earth wires (48 rows).
    const earthLegs = cp.pages.flatMap((pg) => pg.segments.filter((s) => [s.from, s.to].some(([id]) => {
      const el = pg.elements.find((e) => e.id === id);
      return el?.symbol === "earth" || (el?.symbol === "terminal" && el.params.function === "earth") || (el && (el.symbol === "rail" || el.symbol === "dist-block") && el.params.dist === "earth");
    })));
    expect(earthLegs.length).toBe(24);
    const rows = wireMarkers(cp);
    const earthNumbers = new Set(earthLegs.map((s) => cp.conductors.find((c) => c.id === s.conductor)!.number));
    // None of the markers left is an earth wire's own number at an earth end.
    expect(rows.filter((r) => earthNumbers.has(r.wire) && /(^|:)E$|Earth/.test(r.end)).length).toBe(0);
  });
  test("Wire number, Lock number and Show number greyed on an earth wire, reading An earth wire carries no number", () => {
    const { p, bond, sheet } = bonded();
    const page = p.pages.find((pg) => pg.id === sheet)!;
    const rows = wireRows(p, page, page.segments.find((s) => s.id === bond)!);
    for (const id of ["number", "locked", "showNumber"]) {
      const r = rows.find((x) => x.id === id)!;
      expect(r.off).toBe("An earth wire carries no number");
      expect(r.editor.kind).toBe("read");
    }
    // A 0 V leg of the same conductor keeps them to set.
    const own = page.segments.find((s) => s.id !== bond && s.conductor === page.segments.find((x) => x.id === bond)!.conductor)!;
    expect(wireRows(p, page, own).find((r) => r.id === "number")!.off).toBeUndefined();
  });
  test("Show number ticked on an earth wire still prints nothing", () => {
    const { p, bond, sheet } = bonded();
    const page = p.pages.find((pg) => pg.id === sheet)!;
    page.segments.find((s) => s.id === bond)!.showNumber = true;
    expect(legLabels(p, page).get(bond)?.number).toBeUndefined();
  });
  test("the wire check lists the bond as a green-yellow earth wire, with no marker", () => {
    const { p } = bonded();
    const sheet = testSheets(p).find((t) => t.key === "wires")!;
    const col = (name: string) => sheet.columns.indexOf(name);
    const fromPsu0V = sheet.rows.filter((r) => r[col("From")] === "PSU-01:-" || r[col("To")] === "PSU-01:-");
    const bondRow = fromPsu0V.find((r) => r[col("Colour")] === "Gn/Ye")!;
    expect(bondRow[col("Wire")]).toBe("Earth, no marker");
    // The 0 V's own legs say 4, white.
    expect(fromPsu0V.filter((r) => r[col("Wire")] === "4" && r[col("Colour")] === "Wh").length).toBe(3);
  });
  test("Check's wire with no colour (CK-86) as it was: nothing new on CP-01", () => {
    expect(uncolouredWires(cp).length).toBe(0);
  });
});

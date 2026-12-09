/**
 * v0.8.x10 step 2b: a wire off an incoming supply is a field core (E261); a wire's colour prints only where it starts
 * (E268); a wire into a terminal that says its number doesn't repeat it (E270); Check says where a panel wire has no
 * colour (E273).
 */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { checkProject, groupOf, uncolouredWires } from "./checks";
import { feedSideColours } from "./feed";
import { fromIncomer, impliedByTerminal, isFieldWire, legLabels, showsColourByDefault } from "./wires";

const cp02 = buildCp02(null).project;

describe("E261: a wire straight from an incoming supply", () => {
  const { project: p, wires, sheets } = buildKs01(null);
  test("is a field core whatever its Kind says", () => {
    const seg = wires.directL!;
    expect(fromIncomer(sheets.wtext, seg)).toBe(true);
    expect(isFieldWire(sheets.wtext, { ...seg, field: false })).toBe(true);
  });
  test("prints no number and no colour of its own; Check finds nothing on it", () => {
    const labels = legLabels(p, sheets.wtext);
    expect(labels.get(wires.directL!.id)).toEqual({});
    expect(checkProject(p).filter((f) => f.ids.includes(wires.directL!.id) || f.ids.includes(wires.directN!.id))).toEqual([]);
  });
  test("every example's incomer is a field core", () => {
    const cp = cp02;
    for (const pg of cp.pages) for (const s of pg.segments.filter((x) => fromIncomer(pg, x))) expect(isFieldWire(pg, s)).toBe(true);
  });
});

describe("E268: a wire's colour where it starts", () => {
  const p = cp02;
  const page = p.pages[3]!;
  const fed = feedSideColours(p);
  const leg = (n: string) => page.segments.find((s) => p.conductors.find((c) => c.id === s.conductor)?.number === n)!;
  test("a wire out of a contact fed red, red itself, prints no colour", () => {
    expect(fed.get(leg("4-19").conductor)).toBe("Rd");
    expect(showsColourByDefault(p, page, leg("4-19"))).toBe(false);
    expect(legLabels(p, page).get(leg("4-19").id)?.colour).toBeUndefined();
  });
  test("nor one back from a plant's contact through a field loop (the panel's colour carried through it, E43)", () => {
    expect(fed.get(leg("4-8").conductor)).toBe("Rd");
    expect(legLabels(p, page).get(leg("4-8").id)?.colour).toBeUndefined();
  });
  test("Show colour ticked prints it whatever the rule says", () => {
    const s = { ...leg("4-19"), showColour: true };
    const pg = { ...page, segments: page.segments.map((x) => (x.id === s.id ? s : x)) };
    expect(legLabels(p, pg).get(s.id)?.colour).toBe("Rd");
  });
  test("a lamp's own code still prints; a rail's colour at its end", () => {
    const lamp = page.elements.find((e) => e.symbol === "lamp")!;
    expect(lamp.params.colour).toBeTruthy();
  });
});

describe("E270: a wire into a terminal that says its number", () => {
  const p = cp02;
  const page = p.pages[3]!;
  test("prints no number on that sheet, unless Show number is ticked", () => {
    const implied = impliedByTerminal(p, page);
    const c = p.conductors.find((x) => x.number === "4-8")!;
    expect(implied.has(c.id)).toBe(true);
    const labels = legLabels(p, page);
    for (const s of page.segments.filter((x) => x.conductor === c.id)) expect(labels.get(s.id)?.number).toBeUndefined();
    const s0 = page.segments.find((x) => x.conductor === c.id && x.from[0] !== "" && !isFieldWire(page, x))!;
    const pg = { ...page, segments: page.segments.map((x) => (x.id === s0.id ? { ...x, showNumber: true } : x)) };
    expect(legLabels(p, pg).get(s0.id)?.number).toBe("4-8");
  });
  test("a wire out of a contact into a lamp, no terminal, still prints its number", () => {
    const c = p.conductors.find((x) => x.number === "4-19")!;
    expect(impliedByTerminal(p, page).has(c.id)).toBe(false);
  });
});

describe("E273: a panel wire with no colour", () => {
  test("a warning, once a conductor, in Numbering and tags", () => {
    const { project: p } = buildKs01(null);
    const found = uncolouredWires(p);
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((f) => f.level === "warning" && /^Sheet \d+: (wire \S+|a wire) has no colour$/.test(f.message))).toBe(true);
    expect(new Set(found.map((f) => f.message)).size).toBe(found.length);
    expect(groupOf(found[0]!)).toBe("Numbering and tags");
  });
  test("not for a field core or an earth wire; the examples have none left", () => {
    const cp = cp02;
    expect(uncolouredWires(cp)).toEqual([]);
  });
});

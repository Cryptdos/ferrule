/** v0.8.x8 step 2c: bugs seen failing first (E163, E171, E175). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { autoColourOf, setWireColour, wire } from "./ops";
import { contactKind, localGeometry, type Prim } from "./symbols";
import { elementTexts } from "./tags";
import { nearestPointOnRoute, routeOf } from "./wires";
import type { Project } from "./model";

describe("E163: a wire can be started from any point on a wire", () => {
  test("on a leg off the whole-unit grid (KS-01 sheet 1's supply drops, at a half unit): the wire named is joined, there", () => {
    const { project: p } = buildKs01(null);
    const pg = p.pages[0]!;
    const seg = pg.segments.find((s) => routeOf(pg, s).some((q, i, a) => i < a.length - 1 && q[1] === 9.5 && a[i + 1]![1] === 9.5))!;
    expect(seg).toBeDefined();
    const ends = [seg.from.join(":"), seg.to.join(":")];
    const at = nearestPointOnRoute([110, 9.6], routeOf(pg, seg))!;
    expect(at).toEqual([110, 9.5]);
    const t = pg.elements.find((e) => e.symbol === "terminal")!;
    wire(p, pg.id, { wire: seg.id, at }, { terminal: [t.id, "1"] });
    const j = pg.elements.find((e) => e.symbol === "junction" && e.pos[0] === 110 && e.pos[1] === 9.5)!;
    expect(j).toBeDefined();
    const joined = pg.segments.filter((s) => s.from[0] === j.id || s.to[0] === j.id).map((s) => (s.from[0] === j.id ? s.to : s.from).join(":"));
    // The two halves of the wire named, and the new wire.
    for (const e of ends) expect(joined).toContain(e);
    expect(joined).toContain(`${t.id}:1`);
  });
  test("at a corner of a wire", () => {
    const { project: p } = buildKs01(null);
    for (const pg of p.pages) {
      const seg = pg.segments.find((s) => routeOf(pg, s).length >= 3);
      if (!seg) continue;
      const corner = routeOf(pg, seg)[1]!;
      const t = pg.elements.find((e) => e.symbol === "terminal" || e.symbol === "lamp")!;
      const pin = t.symbol === "lamp" ? "+V" : "1";
      wire(p, pg.id, { wire: seg.id, at: corner }, { terminal: [t.id, pin] });
      expect(pg.elements.some((e) => e.symbol === "junction" && e.pos[0] === corner[0] && e.pos[1] === corner[1])).toBe(true);
      return;
    }
    throw new Error("no wire with a corner");
  });
});

describe("E171: a contact's tag and label stay put when it's operated", () => {
  test("every contact, push button, selector and switch on KS-01: the same text, in the same places, operated or not", () => {
    const { project: p } = buildKs01(null);
    const text = (el: Parameters<typeof localGeometry>[0], t: ReturnType<typeof elementTexts>) =>
      localGeometry(el, t).prims.filter((x): x is Extract<Prim, { t: "text" }> => x.t === "text" && (x.role === "tag" || x.role === "label")).map((x) => [x.text, x.at]);
    let n = 0;
    for (const pg of p.pages)
      for (const el of pg.elements) {
        if (!["contact", "pushbutton", "selector", "isolator"].includes(el.symbol)) continue;
        const t = elementTexts(el, p);
        expect(text({ ...el, params: { ...el.params, __op: true } }, t)).toEqual(text(el, t));
        n++;
      }
    expect(n).toBeGreaterThan(10);
  });
  test("the door switch it was seen on: a position switch, normally open", () => {
    const { project: p } = buildKs01(null);
    const d = p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "contact" && e.params.operatedBy === "position" && contactKind(e) === "no");
    expect(d).toBeDefined();
  });
});

describe("E175: a wire's Auto line says the colour picking it gives", () => {
  const { project: p, wires, sheets } = buildKs01(null);
  test("KS-01 sheet 3's drop set brown by hand, an Auto leg below it brown too: its Auto line reads Rd", () => {
    const pg = sheets.field;
    const top = pg.segments.find((s) => s.id === wires.handTop!.id)!;
    expect(top.colourSet).toBe(true);
    expect(top.colour).toBe("Bn");
    expect(pg.segments.find((s) => s.id === wires.autoBelow!.id)!.colour).toBe("Bn");
    expect(autoColourOf(p, pg.id, top.id)).toBe("Rd");
  });
  test("and picking it gives what it said; the project it was read on is left as it was", () => {
    const copy = JSON.parse(JSON.stringify(p)) as Project;
    const said = autoColourOf(copy, sheets.field.id, wires.handTop!.id);
    expect(copy.pages.find((x) => x.id === sheets.field.id)!.segments.find((s) => s.id === wires.handTop!.id)!.colour).toBe("Bn");
    setWireColour(copy, sheets.field.id, [wires.handTop!.id], null);
    expect(copy.pages.find((x) => x.id === sheets.field.id)!.segments.find((s) => s.id === wires.handTop!.id)!.colour).toBe(said);
  });
});

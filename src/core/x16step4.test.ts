/** v0.8.x16 step 4: a wire locked blank (E354). */
import { describe, expect, test } from "bun:test";
import { newProject } from "./model";
import { addElement, addPage, connect, pairLinkEnds, setConductorNumber, setWireColour } from "./ops";
import { autoColourOfLeg } from "./legcolours";
import { renumber } from "./renumber";
import { wireMarkers } from "./schedules";
import { keepsNumber } from "./locks";

/** An incoming supply's two legs into an isolator, and a panel wire from it on to a lamp, all in one column. */
function board() {
  const p = newProject("E354");
  const pg = p.pages[0]!.id;
  const sup = addElement(p, pg, "supply", [10, 4], { params: { system: "1ph-n" } });
  const q = addElement(p, pg, "isolator", [10, 24], { params: { poles: 2, aux: 0 } });
  const h = addElement(p, pg, "lamp", [10, 60]);
  const legL = connect(p, pg, [sup.id, "L"], [q.id, "1"]);
  const legN = connect(p, pg, [sup.id, "N"], [q.id, "3"]);
  const out = connect(p, pg, [q.id, "2"], [h.id, "+V"]);
  connect(p, pg, [h.id, "-V"], [q.id, "4"]);
  // Read fresh each time: Renumber and refreshes make the conductors anew.
  const segs = p.pages[0]!.segments;
  const cond = (id: string) => () => p.conductors.find((c) => c.id === segs.find((x) => x.id === id)!.conductor)!;
  return { p, leg: [cond(legL.id), cond(legN.id)], out: cond(out.id) };
}

describe("E354: a wire can be locked with no number", () => {
  test("Renumber leaves the legs blank, and they take no place: the panel wire is the column's first", () => {
    const { p, leg, out } = board();
    renumber(p);
    const before = [leg[0]!().number, leg[1]!().number, out().number];
    for (const c of leg) setConductorNumber(p, c().id, "", true);
    expect(leg.every((c) => c().locked === true && c().number === "")).toBe(true);
    renumber(p);
    expect(leg.map((c) => c().number)).toEqual(["", ""]);
    // The panel wire takes the place the legs had: the column's first, with no letter.
    expect(out().number).toBe([...before].sort()[0]!);
    expect(out().number).not.toMatch(/[A-Z]$/);
  });

  test("it has no marker; the project's lock keeps it as it keeps any number; unlocked, Renumber numbers it again", () => {
    const { p, leg } = board();
    renumber(p);
    const markers = wireMarkers(p).length;
    setConductorNumber(p, leg[0]!().id, "", true);
    expect(keepsNumber(p, leg[0]!())).toBe(true);
    // Its two ends' markers go: none is printed blank.
    expect(wireMarkers(p).length).toBe(markers - 2);
    expect(wireMarkers(p).some((m) => m.text === "")).toBe(false);
    setConductorNumber(p, leg[0]!().id, "", false);
    expect(keepsNumber(p, leg[0]!())).toBe(false);
    renumber(p);
    expect(leg[0]!().number).not.toBe("");
  });
});

describe("E358: a wire's colour is carried across a link when it's joined", () => {
  /** Sheet 1: a lamp's feed set brown, on to a link end. Sheet 2: from the other end to a lamp, drawn before they're joined. */
  function sheets() {
    const p = newProject("E358");
    const pg = p.pages[0]!.id;
    const pg2 = addPage(p, "Two").id;
    const h1 = addElement(p, pg, "lamp", [20, 20]);
    const out = addElement(p, pg, "link", [50, 30]);
    const inn = addElement(p, pg2, "link", [20, 20], { rot: 180 });
    const h2 = addElement(p, pg2, "lamp", [20, 40]);
    const brown = connect(p, pg, [h1.id, "-V"], [out.id, "1"]);
    setWireColour(p, pg, [brown.id], "Bn");
    const far = connect(p, pg2, [inn.id, "1"], [h2.id, "+V"]);
    const farLeg = () => p.pages[1]!.segments.find((x) => x.id === far.id)!;
    return { p, out, inn, farLeg };
  }

  test("joined, the far sheet's leg is brown, as Properties says it is", () => {
    const { p, out, inn, farLeg } = sheets();
    expect(farLeg().colour).toBeUndefined();
    pairLinkEnds(p, out.id, inn.id);
    expect(autoColourOfLeg(p, farLeg().id)).toBe("Bn");
    expect(farLeg().colour).toBe("Bn");
    expect(farLeg().colourSet).toBeUndefined();
  });

  test("parted, it loses the colour it had through the link; joined again, it's back; one set by hand never changes", () => {
    const { p, out, inn, farLeg } = sheets();
    pairLinkEnds(p, out.id, inn.id);
    pairLinkEnds(p, out.id, null);
    expect(farLeg().colour).toBeUndefined();
    pairLinkEnds(p, out.id, inn.id);
    expect(farLeg().colour).toBe("Bn");
    setWireColour(p, p.pages[1]!.id, [farLeg().id], "Gy");
    pairLinkEnds(p, out.id, null);
    pairLinkEnds(p, out.id, inn.id);
    expect([farLeg().colour, farLeg().colourSet]).toEqual(["Gy", true]);
  });
});

describe("E358: what Properties says is Auto and what's drawn are the same thing, on every example", () => {
  test("no Auto leg on CP-01, DB-01, CP-02, BMS-01 or KS-01 is drawn in a colour other than Properties gives it", async () => {
    const { AvoidLib } = await import("libavoid-js");
    await AvoidLib.load();
    const avoid = AvoidLib.getInstance();
    const { buildCp01 } = await import("../bench/cp01");
    const { buildDb01 } = await import("../bench/db01");
    const { buildCp02 } = await import("../bench/cp02");
    const { buildBms01 } = await import("../bench/bms01");
    const { buildKs01 } = await import("../bench/ks01");
    const off = (p: ReturnType<typeof buildCp01>["project"]) =>
      p.pages.flatMap((pg) => pg.segments.filter((s) => !s.colourSet && (s.colour ?? "") !== autoColourOfLeg(p, s.id)).map((s) => `sheet ${pg.number}: drawn ${s.colour ?? "none"}, Auto ${autoColourOfLeg(p, s.id) || "none"}`));
    for (const p of [buildCp01(avoid).project, buildDb01(avoid).project, buildCp02(avoid).project, buildBms01(avoid).project]) expect(off(p)).toEqual([]);
    // KS-01's one exception, not a link's (plan §6, step 4): sheet 16's three poles from the 24 V rail into UPPER, and
    // SLIDE's feed, filled red from the rail before the legs past them were set orange by hand; Properties works out
    // none, as two colours reach them. A call for the user.
    expect(off(buildKs01(avoid).project)).toEqual(Array(4).fill("sheet 16: drawn Rd, Auto none"));
  }, 60_000);
});

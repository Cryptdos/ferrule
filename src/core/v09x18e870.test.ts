/** v0.9 E870: the logic as Claude's tools read it, and a *never* asked by name. */
import { describe, expect, test } from "bun:test";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { settleProject } from "./elementindex";
import { askedNamed, readLogic, refNamed } from "./logicread";
import { findThing } from "./points";

describe("v0.9 E870: the logic read", () => {
  const ks = buildKs01(null).project;
  settleProject(ks);
  const cp = buildCp02(null).project;
  settleProject(cp);
  const sheet = readLogic(ks, { sheet: 49 }).lines;
  const thing = (name: string) => sheet.find((l) => l.thing.startsWith(name))!;
  test("a sheet's lines in words: what's worked, when, what goes with it, how it's marked, and what's wrong", () => {
    expect(sheet.map((l) => l.thing.split(",")[0])).toEqual(expect.arrayContaining(["R49-8", "R49-58", "R49-66", "JOINED", "TWO"]));
    expect(thing("R49-8")).toEqual({ thing: "R49-8, Fan", sheet: 49, on: "Stop not pressed and (Start pressed or R49-8 in)", works: ["Fan on"], keepsItselfIn: true, marked: "right" });
    expect(thing("JOINED").wrong).toEqual(["wired straight to the rail it's made from: nothing switches it"]);
    expect(thing("TWO").wrong).toEqual(["another supply feeds it too, from DL with Test pressed"]);
    expect(readLogic(ks, { sheet: 48 }).lines.flatMap((l) => l.wrong ?? [])[0]).toMatch(/^a back-feed: it comes on too with .*; an NC contact of R48-\d+ in the wire after .* stops it$/);
  });
  test("each *never* with whether the wiring holds it, and how it comes about where it doesn't", () => {
    expect(thing("R49-58").nevers).toEqual([{ id: expect.any(String), asked: "R49-58 never on while R49-66 is in", held: true }]);
    expect(thing("R49-66")).toMatchObject({ marked: "changed since it was marked right: with Run B pressed and R49-58 in, it's on now, and was off", nevers: [{ asked: "R49-66 never on while Test is pressed", held: false, how: "nothing in its wiring looks at B49-48, so it can be on with Run B pressed" }] });
  });
  test("a thing's own line by its name, with the lines it goes into; every line, with neither", () => {
    const r = readLogic(cp, { ref: refNamed(cp, "R8-16") });
    expect(r.lines.map((l) => l.thing)).toEqual(["R8-16, for HP-02 Heating"]);
    expect(r.lines[0]!.goesInto).toEqual(expect.arrayContaining(["R8-23, for HP-02 Cooling"]));
    expect(readLogic(cp, { ref: refNamed(cp, "fcct") }).lines[0]!.on).toBe("FAI-01 healthy and Emergency stop not pressed");
    expect(readLogic(cp).lines.length).toBe(162);
  });
  test("a thing's found by its tag, a point by its plant's and its name, a rail by its own", () => {
    const names = ["SEF-01 Running", "S8-19", "HP-02 Heating", "A28-7:DO2", "R8-23"].map((n) => findThing(cp, n)?.name);
    expect(names).toEqual(["Firefighters smoke extract (by others) Running (SEF-01)", "HP-02 HAND-OFF-AUTO (S8-19)", "Air source heat pump 2, heating and cooling (by others) Heating (HP-02)", "A28-7:DO2", "R8-23"]);
    expect([refNamed(cp, "Mains L"), refNamed(cp, "nothing")].map(Boolean)).toEqual([true, false]);
    // A tag two things have is neither of them: it's named whole.
    expect(findThing(ks, "")).toBeUndefined();
  });
  test("what's asked about is what the wiring works; what it's asked against, a switch's position by its name", () => {
    expect(askedNamed(cp, "HP-02 Heating", true).worked?.ref).toBe(refNamed(cp, "HP-02 Heating")!);
    expect(askedNamed(cp, "PU-01 Healthy", false)).toEqual({ asked: { ref: refNamed(cp, "PU-01 Healthy")!, on: false } });
    expect(askedNamed(cp, "S8-19", true, "hand").asked).toEqual({ ref: refNamed(cp, "S8-19")!, on: true, at: [1] });
    expect(askedNamed(cp, "S8-19", true, "sideways")).toEqual({});
  });
});

/** v0.9.x5 step 2: the pack's three faults (E163 a square cut-out cut, E164 every plate fitted, E165 as many rivets as holes). */
import { describe, expect, test } from "bun:test";
import { buildKs01 } from "../bench/ks01";
import { buildPack, fixingsCount, marksOf, outlinesOf, piecesOf, type PackMark } from "./buildpack";
import { gaItemDevice } from "./ga";
import type { GaItem, Project } from "./model";
import { addGaItem } from "./ops";
import { legendPlateOf } from "./platemake";

/** The kitchen sink with a plate on a backplate and a part screwed inside its door (E164, as widened), which it has neither of. */
function sink() {
  const { project: p } = buildKs01(null);
  const plate = p.pages.find((x) => x.surface && x.title === "Backplate C2")!;
  const inside = p.pages.find((x) => x.surface && x.ga?.view === "door-back")!;
  const onPlate = addGaItem(p, plate.id, { kind: "label", x: 200, y: 10, w: 60, h: 20, text: "CONTROL CIRCUITS" });
  const part = addGaItem(p, inside.id, { kind: "device", x: 80, y: 500, w: 90, h: 60, text: "Document holder" });
  return { p, plate, inside, onPlate, part };
}
const { p, plate, inside, onPlate, part } = sink();
const pages = buildPack(p);
const key = (m: PackMark) => [m.kind, m.x, m.y, m.d ?? "", m.w ?? "", m.h ?? "", m.of ?? ""].join(" ");
const made = (title: RegExp, of: string) => new Set(pages.filter((q) => title.test(q.title) && (q.of === of || q.of.startsWith(`${of} (`))).flatMap((q) => q.marks!.filter((m) => m.heavy).map(key)));

describe("v0.9 E163: a square cut-out has a step that cuts it", () => {
  test("every mark that's a hole is drilled, and every square cut-out is cut, on its own piece", () => {
    for (const pc of piecesOf(p)) {
      const marks = marksOf(p, pc);
      const drilled = made(/^Drill /, pc.name);
      const cut = made(/^Cut out$/, pc.name);
      expect(marks.filter((x) => x.kind === "hole" && !drilled.has(key(x))).map((m) => `${pc.name}: ${key(m)}`)).toEqual([]);
      expect(marks.filter((x) => x.kind === "rect" && !cut.has(key(x))).map(key)).toEqual([]);
    }
  });
  test("a step a surface after every drilling and before any fitting: its size, what it's for, its four corners from the datum", () => {
    const at = pages.map((q, i) => (q.title === "Cut out" ? i : -1)).filter((i) => i >= 0);
    // And the wall's cable pass, an oval (v0.9 E279).
    expect(at.map((i) => pages[i]!.of)).toEqual(["Door", "Right side", "Wall C1|C2: left face"]);
    expect(at[0]!).toBeGreaterThan(Math.max(...pages.map((q, i) => (q.title.startsWith("Drill ") ? i : -1))));
    expect(at.at(-1)!).toBeLessThan(pages.findIndex((q) => q.title === "Screwed down"));
    const q = pages[at[0]!]!;
    const m = q.marks!.find((x) => x.heavy)!;
    expect(q.rows).toEqual([{ no: 1, what: `1 cut-out, ${m.w} × ${m.h} mm`, size: m.of! }]);
    expect(q.runs!.filter((r) => r.dir === "h").map((r) => r.at)).toEqual([m.x, m.x + m.w!]);
    expect(q.runs!.filter((r) => r.dir === "v").map((r) => r.at)).toEqual([m.y, m.y + m.h!]);
  });
});

/** Where each thing laid out is fitted: the steps it's heavy in. */
const fittedIn = (q: Project, it: GaItem) => buildPack(q).filter((pg) => pg.items.some((x) => x.id === it.id && x.heavy)).map((pg) => `${pg.title} | ${pg.of}`);

describe("v0.9 E164: every label plate, and a part screwed inside the door, has a step", () => {
  test("every plate laid out is fitted once, inside the door and on a backplate too", () => {
    const steps = new Map<string, number>();
    for (const q of pages) if (q.fit) for (const it of q.items.filter((x) => x.heavy)) steps.set(it.id, (steps.get(it.id) ?? 0) + 1);
    const plates = p.pages.filter((x) => x.surface).flatMap((x) => (x.gaItems ?? []).filter((it) => it.kind === "label"));
    // LP31, E287's split plate, is one more (v0.9 E287).
    expect(plates.length).toBe(32);
    expect(plates.every((it) => steps.get(it.id) === 1)).toBe(true);
    expect(fittedIn(p, onPlate)).toEqual(["Fit | Backplate C2"]);
    const stuck = inside.gaItems!.find((it) => it.kind === "label")!;
    expect(fittedIn(p, stuck)).toEqual(["Fit | Door: inside"]);
    // Stuck down there, said once over the two of them (v0.9 E905); the backplate's are riveted.
    const what = (of: string) => pages.find((q) => q.fit && q.of === of)!.fit!.lines[0]!.line.row.what;
    expect([pages.find((q) => q.fit && q.of === "Door: inside")!.fit!.held, what("Door: inside")]).toEqual(["Each plate adhesive, stuck on", expect.stringMatching(/^Label plate [^,]* mm$/)]);
    expect(what("Backplate C2")).toMatch(/^Label plate .* mm, 2 × push rivet Ø3\.2$/);
  });
  test("a part on no rail inside the door is marked by its outline and screwed down, its figures from the same datum", () => {
    const pc = piecesOf(p).find((x) => x.kind === "inside")!;
    // Its outline in one row since v0.9 E242, the door's width less each figure: from the datum at its right.
    const mine = outlinesOf(p, pc).filter((o) => o.what === "Document holder");
    expect(mine.map((o) => [o.size, o.down, o.across])).toEqual([["90 × 60", [500, 560], [730, 820]]]);
    expect(fittedIn(p, part)).toEqual(["Screwed down | Door: inside"]);
    const q = pages.find((x) => x.title === "Screwed down" && x.of === "Door: inside")!;
    expect(q.datum).toBe("right");
    const across = (pg: typeof q) => pg.runs!.filter((r) => r.dir === "h" && (r.at === 80 || r.at === 170)).map((r) => r.text);
    expect(across(q)).toEqual([String(Math.round(pc.w) - 80), String(Math.round(pc.w) - 170)]);
  });
  test("one on a rail inside the door goes on its rail, not screwed down as well", () => {
    const k = sink();
    const rail = k.inside.gaItems!.find((it) => it.kind === "rail")!;
    const on = addGaItem(k.p, k.inside.id, { kind: "device", x: rail.x + 5, y: rail.y, w: 18, h: 35, text: "Relay" });
    expect(gaItemDevice(k.p, on)).toBeFalsy();
    const where = fittedIn(k.p, on);
    expect(where.length).toBe(1);
    expect(where[0]).toMatch(/^On rail /);
  });
  test("nothing else is missed: every rail, trunking, earth bar and plate is fitted in one step", () => {
    for (const pg of p.pages.filter((x) => x.surface)) for (const it of pg.gaItems ?? []) {
      if (!["rail", "trunking", "earthbar", "assembly", "label"].includes(it.kind)) continue;
      const n = pages.filter((q) => q.items.some((x) => x.id === it.id && x.heavy)).length;
      expect(`${it.kind} ${pg.title} ${n}`).toBe(`${it.kind} ${pg.title} 1`);
    }
  });
});

describe("v0.9 E165: as many rivets as holes", () => {
  test("a lamp's own legend plate fixed by two holes: marked, drilled, counted, and its rivets said where the lamp's fitted", () => {
    const door = piecesOf(p).find((x) => x.kind === "door")!;
    const lamp = door.page.gaItems!.find((it) => it.legendPlate?.fixing === "2")!;
    const plateMade = legendPlateOf(p, door.page, lamp)!;
    const holes = marksOf(p, door).filter((m) => m.of === plateMade.tag);
    expect(holes.map((m) => [m.kind, m.d])).toEqual([["hole", 3.2], ["hole", 3.2]]);
    // As far apart as the holes in the plate that's made, at one height, about the lamp's middle.
    expect(Math.abs(holes[1]!.x - holes[0]!.x - (plateMade.w - 4 * 3.2))).toBeLessThanOrEqual(1);
    expect(holes[0]!.y).toBe(holes[1]!.y);
    expect(Math.abs((holes[0]!.x + holes[1]!.x) / 2 - (lamp.x + lamp.w / 2))).toBeLessThanOrEqual(1);
    const said = pages.flatMap((q) => q.fit?.lines ?? []).map((l) => l.line.row).filter((r) => /its legend plate by/.test(r.what));
    expect(said.map((r) => r.id)).toEqual([lamp.id]);
    expect(said[0]!.what).toEndWith(", its legend plate by 2 × push rivet Ø3.2");
  });
  test("the count is the holes marked for plates, whatever their size", () => {
    const holes = piecesOf(p).flatMap((pc) => marksOf(p, pc)).filter((m) => m.plate);
    const counted = fixingsCount(p).filter((f) => f.piece === "Label plates");
    expect(counted.reduce((a, f) => a + f.count, 0)).toBe(holes.length);
    expect(counted.find((f) => f.one.startsWith("push rivet"))!.count).toBe(holes.filter((m) => m.d === 3.2).length);
    // KS-01 as it is: 56 rivets, 56 holes (52 marked before; LP31, E287's split plate, two more); this copy's plate on
    // the backplate is two more.
    const k = buildKs01(null).project;
    expect(fixingsCount(k).find((f) => f.one.startsWith("push rivet"))!.count).toBe(56);
    expect(piecesOf(k).flatMap((pc) => marksOf(k, pc)).filter((m) => m.d === 3.2).length).toBe(56);
    expect(plate.gaItems!.includes(onPlate)).toBe(true);
  });
  test("with no legend plate made (it sits on a label plate), none of its holes are counted or marked", () => {
    const k = sink();
    const door = k.p.pages.find((x) => x.surface && x.ga?.view === "door-front")!;
    const lamp = door.gaItems!.find((it) => it.legendPlate?.fixing === "2")!;
    const before = fixingsCount(k.p).find((f) => f.one.startsWith("push rivet"))!.count;
    addGaItem(k.p, door.id, { kind: "label", x: lamp.x - 60, y: lamp.y - 60, w: 160, h: 160, fixing: "adhesive" });
    expect(legendPlateOf(k.p, door, lamp)).toBeNull();
    expect(fixingsCount(k.p).find((f) => f.one.startsWith("push rivet"))!.count).toBe(before - 2);
  });
});

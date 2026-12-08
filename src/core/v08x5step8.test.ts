/** v0.8.x5 step 8: an isolator worked through the door, its body and its handle placed and moved together (E115). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { FORMAT_VERSION } from "./model";
import { gaCandidates, handleInLine, handleTie, placedParts } from "./ga";
import { addGaItem, deleteGaItems, moveGaItems, rotateGaItems, setHandleFree, updateGaItem } from "./ops";
import { parseProject } from "./validate";

await AvoidLib.load();
const fresh = () => {
  const k = buildKs01(AvoidLib.getInstance());
  return { ...k, p: parseProject(JSON.parse(JSON.stringify(k.project))) };
};
const q = (k: ReturnType<typeof fresh>) => k.parts.doorIsolator!.id;

describe("v0.8 E115: placing one places the other", () => {
  test("KS-01: the body placed on the backplate, its handle on the door straight in front of it", () => {
    const k = fresh();
    const t = handleTie(k.p, q(k));
    expect(t).not.toBeNull();
    expect(t!.handle.page.title).toBe("Door");
    expect(handleInLine(t!)).toBe(true);
    expect(t!.handle.it.free).toBeUndefined();
  });
  test("the handle placed first, its body is placed on the plate behind; one taken off, Place parts offers it, and placed again it lines up", () => {
    const k = fresh();
    const { body, handle } = placedParts(k.p, q(k));
    deleteGaItems(k.p, body!.page.id, [body!.it.id]);
    expect(placedParts(k.p, q(k)).handle).toBeDefined();
    const c = gaCandidates(k.p, () => "").find((x) => x.refs[0] === q(k) && !x.part)!;
    expect(c).toBeDefined();
    // Placed again anywhere on the plate: it goes in line with its handle.
    addGaItem(k.p, body!.page.id, { kind: "device", x: 10, y: 300, w: c.w, h: c.h, refs: [q(k)] });
    expect(handleInLine(handleTie(k.p, q(k))!)).toBe(true);
    // The handle taken off and placed again on the door: in line with its body.
    deleteGaItems(k.p, handle!.page.id, [handle!.it.id]);
    addGaItem(k.p, handle!.page.id, { kind: "device", x: 300, y: 400, w: handle!.it.w, h: handle!.it.h, refs: [q(k)], part: "handle" });
    expect(handleInLine(handleTie(k.p, q(k))!)).toBe(true);
    // Both off, and the handle placed (clear of sheet 13's row of breakers, v0.8 E195): the body comes on the plate behind it.
    for (const x of Object.values(placedParts(k.p, q(k)))) deleteGaItems(k.p, x!.page.id, [x!.it.id]);
    addGaItem(k.p, handle!.page.id, { kind: "device", x: 300, y: 400, w: handle!.it.w, h: handle!.it.h, refs: [q(k)], part: "handle" });
    expect(placedParts(k.p, q(k)).body?.page.id).toBe(body!.page.id);
    expect(handleInLine(handleTie(k.p, q(k))!)).toBe(true);
  });
});

describe("v0.8 E115: moving one moves the other", () => {
  test("dragged or typed, either way: the other follows; turned, it stays in line", () => {
    const k = fresh();
    const t = handleTie(k.p, q(k))!;
    const hx = t.handle.it.x;
    moveGaItems(k.p, t.body.page.id, [t.body.it.id], [20, 10]);
    expect(t.handle.it.x).toBe(hx + 20);
    expect(handleInLine(t)).toBe(true);
    moveGaItems(k.p, t.handle.page.id, [t.handle.it.id], [-30, 5]);
    expect(handleInLine(t)).toBe(true);
    updateGaItem(k.p, t.body.page.id, t.body.it.id, { x: t.body.it.x + 7.5 });
    expect(handleInLine(t)).toBe(true);
    rotateGaItems(k.p, t.body.page.id, [t.body.it.id]);
    expect(handleInLine(t)).toBe(true);
  });
  test("where the other can't follow (off the door, off the plate), the move is refused, saying why", () => {
    const k = fresh();
    const t = handleTie(k.p, q(k))!;
    expect(() => moveGaItems(k.p, t.body.page.id, [t.body.it.id], [0, -200])).toThrow(/Its handle can't follow: it would go off the door on sheet 12\. Free its handle/);
    expect(() => moveGaItems(k.p, t.handle.page.id, [t.handle.it.id], [-300, 0])).toThrow(/Its body can't follow: it would go off the plate/);
  });
});

describe("v0.8 E115: Free its handle, Line up again", () => {
  test("freed, each moves alone; lined up again, the handle comes back in front of the body", () => {
    const k = fresh();
    setHandleFree(k.p, q(k), true);
    expect(handleTie(k.p, q(k))).toBeNull();
    const { body, handle } = placedParts(k.p, q(k));
    const hx = handle!.it.x;
    moveGaItems(k.p, body!.page.id, [body!.it.id], [40, 0]);
    expect(handle!.it.x).toBe(hx);
    setHandleFree(k.p, q(k), false);
    expect(handleInLine(handleTie(k.p, q(k))!)).toBe(true);
  });
  test("a pair out of line in a file opens as it is, freed: nothing moves by itself", () => {
    const k = fresh();
    const { handle } = placedParts(k.p, q(k));
    handle!.it.x += 33;
    const json = JSON.parse(JSON.stringify(k.p));
    const back = parseProject(json);
    const h = placedParts(back, q(k)).handle!.it;
    expect(h.x).toBe(handle!.it.x);
    expect(h.free).toBe(true);
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(42);
  });
});

/** v0.8.x8 step 12b: placing on a rail and at a pitch (E195, E196, E197). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { nextAtPitch, nextOnRail, railPlacement, railRow, railUnder, rowGap } from "./ga";
import { newProject } from "./model";
import { addGaItem, addGaPage, closeUpGap, deleteGaItems, dropGaDevice, placeGaDevice } from "./ops";

await AvoidLib.load();

function setup() {
  const p = newProject("T");
  const back = addGaPage(p, "Back", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
  const rail = addGaItem(p, back.id, { kind: "rail", x: 0, y: 100, w: 200, h: 35 });
  // A row of three, 20 mm each, touching, from 40.
  const row = [40, 60, 80].map((x) => addGaItem(p, back.id, { kind: "device", x, y: 117.5 - 40, w: 20, h: 80, tag: `K${x}` }));
  return { p, back, rail, row };
}

describe("E195: a device dropped on a rail butts up to its neighbour, and pushes the rest along", () => {
  test("dropped beside the row, it sits against it", () => {
    const { back } = setup();
    const at = railPlacement(back, { x: 105, y: 70, w: 18, h: 80 });
    expect(at).toMatchObject({ x: 100, y: 77.5, pushes: [] });
  });
  test("dropped between two that touch, the ones after it move along by its width", () => {
    const { p, back, row } = setup();
    const it = placeGaDevice(p, back.id, { kind: "device", x: 58, y: 70, w: 18, h: 80, tag: "NEW" });
    expect(it.x).toBe(60);
    expect(row.map((d) => d.x)).toEqual([40, 78, 98]);
  });
  test("where they'd run off the rail's end, it isn't put in", () => {
    const { p, back } = setup();
    addGaItem(p, back.id, { kind: "device", x: 100, y: 77.5, w: 95, h: 80, tag: "WIDE" });
    const before = back.gaItems!.length;
    expect(() => placeGaDevice(p, back.id, { kind: "device", x: 58, y: 70, w: 18, h: 80, tag: "NEW" })).toThrow(/No room on the rail: the 3 parts after it would run off its end/);
    expect(back.gaItems!.length).toBe(before);
  });
  test("with Alt, where it's dropped, touching nothing", () => {
    const { p, back, row } = setup();
    const it = placeGaDevice(p, back.id, { kind: "device", x: 58, y: 70, w: 18, h: 80, tag: "NEW" }, { free: true });
    expect([it.x, it.y]).toEqual([58, 77.5]);
    expect(row.map((d) => d.x)).toEqual([40, 60, 80]);
  });
  test("dragged into the row, the same; out of it, Close up closes the gap it left", () => {
    const { p, back, rail, row } = setup();
    const gap = rowGap(back, row[0]!)!;
    expect(gap).toEqual({ rail: rail.id, x: 40, w: 20 });
    dropGaDevice(p, back.id, row[0]!.id, { x: 110, y: 77.5 });
    expect(row[0]!.x).toBe(100);
    closeUpGap(p, back.id, gap);
    expect(railRow(back, rail).map((d) => d.x)).toEqual([40, 60, 80]);
  });
  test("deleted out of a row: Close up; at a row's end there's no gap to close", () => {
    const { p, back, rail, row } = setup();
    expect(rowGap(back, row[2]!)).toBeNull();
    const gap = rowGap(back, row[1]!)!;
    deleteGaItems(p, back.id, [row[1]!.id]);
    closeUpGap(p, back.id, gap);
    expect(railRow(back, rail).map((d) => d.x)).toEqual([40, 60]);
  });
  test("nothing moves by itself, and Close up refuses once something's in the gap", () => {
    const { p, back, row } = setup();
    const gap = rowGap(back, row[1]!)!;
    deleteGaItems(p, back.id, [row[1]!.id]);
    expect(row[2]!.x).toBe(80);
    addGaItem(p, back.id, { kind: "device", x: 62, y: 77.5, w: 10, h: 80, tag: "IN" });
    expect(() => closeUpGap(p, back.id, gap)).toThrow(/in the gap/);
  });
  test("KS-01: 2A TYPE B dropped between two of the row of four is refused, with no room; Q14-6 off, it pushes the rest along", () => {
    const ks = buildKs01(AvoidLib.getInstance());
    const plate = ks.sheets.doorPlate;
    const rail = railUnder(plate, plate.gaItems!.find((i) => i.refs?.[0] === ks.parts.row1!.id)!)!;
    const second = () => railRow(plate, rail).find((d) => d.refs?.[0] === ks.parts.row2!.id)!;
    const drop = () => placeGaDevice(ks.project, plate.id, { kind: "device", x: second().x - 2, y: second().y, w: 18, h: 90, refs: [ks.parts.mcb!.id] });
    // X0 is longer since v0.9 E397, so the row of four ends 1 mm short of the rail's end.
    expect(drop).toThrow("No room on the rail: the 3 parts after it would run off its end");
    const last = railRow(plate, rail).find((d) => d.refs?.[0] === ks.parts.row4!.id)!;
    deleteGaItems(ks.project, plate.id, [last.id]);
    const before = railRow(plate, rail).map((d) => d.x);
    drop();
    const after = railRow(plate, rail);
    const i = after.findIndex((d) => d.refs?.[0] === ks.parts.mcb!.id);
    expect(after[i - 1]!.refs?.[0]).toBe(ks.parts.row1!.id);
    expect(after.slice(i + 1).map((d) => d.x)).toEqual(before.slice(before.length - 2).map((x) => x + 18));
  });
});

describe("E196: the next part on a rail is offered against the last", () => {
  test("straight after it, on its rail; none where there's no room", () => {
    const { back, row } = setup();
    expect(nextOnRail(back, row[2]!, { w: 20, h: 80 })).toEqual({ x: 100, y: 77.5 });
    expect(nextOnRail(back, row[0]!, { w: 20, h: 80 })).toEqual({ full: true });
    expect(nextOnRail(back, row[2]!, { w: 120, h: 80 })).toEqual({ full: true });
  });
});

describe("E197: door devices placed in a row keep their pitch", () => {
  test("across a row, and down a column, centre to centre", () => {
    expect(nextAtPitch({ x: 39, y: 89, w: 22, h: 22 }, { x: 94, y: 89, w: 22, h: 22 })).toEqual({ cx: 160, cy: 100, pitch: 55, axis: "x" });
    expect(nextAtPitch({ x: 39, y: 89, w: 22, h: 22 }, { x: 39, y: 139, w: 22, h: 22 })).toEqual({ cx: 50, cy: 200, pitch: 50, axis: "y" });
  });
  test("none where the two aren't in a line", () => {
    expect(nextAtPitch({ x: 0, y: 0, w: 22, h: 22 }, { x: 50, y: 30, w: 22, h: 22 })).toBeNull();
  });
});

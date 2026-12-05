/** v0.8.x5 step 5: the Devices view, picking by type (E108); and devices kept apart and synced by hand (E114). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { deviceRows, rowTypes } from "./devicerows";
import { deviceDiff, electricalLine, isSerial, parseProjectDevices, type DeviceEntry } from "./devices";
import { FORMAT_VERSION, newProject } from "./model";
import { addElement, addGaItem, addGaPage, addProjectDevice, bringInAsNew, duplicateProjectDevice, setDevices, syncFromLibrary, updateProjectDevice, useLibraryDevice } from "./ops";

await AvoidLib.load();
const { project: p } = buildKs01(AvoidLib.getInstance());

describe("v0.8 E108: rows picked by type", () => {
  test("every row has a type; the types in the view are listed with their counts, as rows are listed", () => {
    const rows = deviceRows(p);
    const types = rowTypes(rows);
    expect(types.reduce((a, t) => a + t.n, 0)).toBe(rows.length);
    const lamps = types.find((t) => t.type === "Indicator lamp")!;
    expect(lamps.n).toBe(rows.filter((r) => r.key.startsWith("el:") && p.pages.some((pg) => pg.elements.some((e) => `el:${e.id}` === r.key && e.symbol === "lamp"))).length);
    expect(types.some((t) => t.type === "Coil, relay")).toBe(true);
    expect(types.some((t) => t.type === "Motor")).toBe(true);
    expect(types.some((t) => t.type === "Terminal strip")).toBe(true);
  });
});

describe("v0.8 E114: devices kept apart, matched by serial and synced by hand", () => {
  const fresh = () => {
    const q = newProject("E114");
    const pg = q.pages[0]!;
    return { q, pg };
  };
  const entry = (o: Partial<DeviceEntry> = {}): DeviceEntry => ({ id: "lamp-24", serial: "ABCD2345", name: "Lamp 24 V AC", maker: "Maker A", part: "L-24", kind: "lamp", w: 22, h: 40, d: 50, notes: "", files: [], takes: { v: 24, kind: "ac" }, va: 1, ...o });

  test("every device has a serial of eight letters and digits, made new each time, never reused in a project", () => {
    const { q } = fresh();
    const a = addProjectDevice(q, { name: "A", maker: "", part: "", kind: "", w: 10, h: 10, d: 0 });
    const b = addProjectDevice(q, { name: "B", maker: "", part: "", kind: "", w: 10, h: 10, d: 0, serial: a.serial });
    expect(isSerial(a.serial) && isSerial(b.serial)).toBe(true);
    expect(b.serial).not.toBe(a.serial);
    // A file's device without one (or with one it shares) is given one as it's read.
    const read = parseProjectDevices([{ id: "x", name: "X", w: 1, h: 1 }, { id: "y", name: "Y", serial: "ABCD2345", w: 1, h: 1 }, { id: "z", name: "Z", serial: "ABCD2345", w: 1, h: 1 }]);
    expect(read.map((d) => isSerial(d.serial))).toEqual([true, true, true]);
    expect(read[1]!.serial).toBe("ABCD2345");
    expect(read[2]!.serial).not.toBe("ABCD2345");
  });

  test("using a library device brings it in with its serial and an id of the project's own; using it again never overwrites", () => {
    const { q } = fresh();
    const d = useLibraryDevice(q, entry());
    expect(d.serial).toBe("ABCD2345");
    expect(d.id).not.toBe("lamp-24");
    updateProjectDevice(q, d.id, { va: 2 });
    const again = useLibraryDevice(q, entry());
    expect(again).toBe(d);
    expect(q.devices).toHaveLength(1);
    expect(q.devices![0]!.va).toBe(2);
  });

  test("Bring in as new and Duplicate make a new device beside the old, with a new serial and a name of its own", () => {
    const { q } = fresh();
    const d = useLibraryDevice(q, entry());
    const n = bringInAsNew(q, entry({ va: 3 }));
    expect(n.serial).not.toBe(d.serial);
    expect(n.name).toBe("Lamp 24 V AC (2)");
    expect(n.va).toBe(3);
    const dup = duplicateProjectDevice(q, d.id);
    expect(dup.name).toBe("Lamp 24 V AC (3)");
    expect(dup.serial).not.toBe(d.serial);
    expect(q.devices!.map((x) => x.name)).toEqual(["Lamp 24 V AC", "Lamp 24 V AC (3)", "Lamp 24 V AC (2)"]);
  });

  test("the rundown lists every field that differs, from what to what; a field it doesn't name is listed by its key", () => {
    const { q } = fresh();
    const d = useLibraryDevice(q, entry());
    const lib = entry({ va: 3, part: "L-24B", takes: { v: 24, kind: "dc" }, notes: "kept in the library", files: [{ name: "x.png", bytes: 1 }] });
    const diff = deviceDiff(d, lib);
    expect(diff.map((c) => `${c.label}: ${c.from} → ${c.to}`)).toEqual(["Part: L-24 → L-24B", "Takes: 24 V AC → 24 V DC", "Draw (VA): 1 → 3"]);
    // Nothing the library alone keeps (notes, pictures) and nothing of a device's own (id, serial).
    expect(deviceDiff({ ...d, id: "other", serial: "ZZZZ2345" }, { ...d })).toEqual([]);
    expect(deviceDiff(d, { ...d, inrush: 5 } as object)[0]).toMatchObject({ field: "inrush", label: "inrush", from: "–", to: "5" });
    expect(deviceDiff(d, { ...d, va: undefined })[0]).toMatchObject({ label: "Draw (VA)", from: "1", to: "–" });
  });

  test("Sync to this project takes the ticked fields alone, and what has the device follows (a GA's size)", () => {
    const { q, pg } = fresh();
    const d = useLibraryDevice(q, entry());
    const lamp = addElement(q, pg.id, "lamp", [20, 30]);
    setDevices(q, [`el:${lamp.id}`], d.id);
    const ga = addGaPage(q, "", { scale: 5, enclosure: { w: 600, h: 800 }, view: "backplate" });
    const it = addGaItem(q, ga.id, { kind: "device", x: 100, y: 100, w: 22, h: 40, refs: [lamp.id] });
    const lib = entry({ va: 3, w: 30, part: "L-24B" });
    syncFromLibrary(q, lib, ["va", "w"]);
    expect(d.va).toBe(3);
    expect(d.w).toBe(30);
    expect(d.part).toBe("L-24");
    expect(it.w).toBe(30);
    // A field the library hasn't is cleared, if ticked.
    syncFromLibrary(q, entry({ va: undefined }), ["va"]);
    expect(d.va).toBeUndefined();
  });

  test("a project's devices are its own: nothing in one is read from the library", () => {
    const keys = Object.keys(useLibraryDevice(fresh().q, entry()));
    expect(keys).not.toContain("library");
    expect(keys).not.toContain("notes");
    expect(keys).not.toContain("files");
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(39);
  });

  test("the electrical line: what a device takes and draws, gives and rates, or its rated current", () => {
    expect(electricalLine(entry())).toBe("24 V AC · 1 VA");
    expect(electricalLine({ gives: { v: 24, ac: true }, ratingVa: 100 })).toBe("Gives 24 V AC · 100 VA");
    expect(electricalLine({ ratedA: 6, prints: "type B" })).toBe("6 A · type B");
  });

  test("KS-01's devices each have their own serial", () => {
    const serials = (p.devices ?? []).map((d) => d.serial);
    expect(serials.every(isSerial)).toBe(true);
    expect(new Set(serials).size).toBe(serials.length);
  });
});

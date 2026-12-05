/** v0.8.x5 step 5: the Devices view, picking by type (E108); and devices kept apart and synced by hand (E114). */
import { describe, expect, test } from "bun:test";
import { AvoidLib } from "libavoid-js";
import { buildKs01 } from "../bench/ks01";
import { deviceRows, rowTypes } from "./devicerows";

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

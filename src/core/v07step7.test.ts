/** v0.7 step 7: output (design-v0.7.md §4). */
import { describe, expect, test } from "bun:test";
import { DXF_LAYERS, DXF_STYLE, dxfText, writeDxf } from "./dxf";
import { crc32, zipFiles } from "./zip";

/** A DXF's group pairs: code, value. */
const pairs = (dxf: string) => {
  const l = dxf.split("\r\n");
  const out: [number, string][] = [];
  for (let i = 0; i + 1 < l.length; i += 2) out.push([Number(l[i]), l[i + 1]!]);
  return out;
};

describe("v0.7 step 7: E20, Export DXF", () => {
  test("R12, millimetres, the sheet's extents; layers by what a thing is; a text style named for ISO 3098", () => {
    const dxf = writeDxf([], 297, 210);
    const p = pairs(dxf);
    const after = (name: string) => p[p.findIndex(([c, v]) => c === 9 && v === name) + 1]![1];
    expect(after("$ACADVER")).toBe("AC1009");
    expect(after("$INSUNITS")).toBe("4");
    expect(DXF_LAYERS).toEqual(["FRAME", "PARTS", "WIRES", "TEXT", "ANNOTATIONS", "LAYOUT"]);
    for (const l of DXF_LAYERS) expect(dxf).toContain(`\r\n2\r\n${l}\r\n70\r\n0\r\n62\r\n7\r\n`);
    expect(DXF_STYLE).toBe("ISO3098");
    expect(dxf.endsWith("0\r\nEOF\r\n")).toBe(true);
  });

  test("lines, polylines, circles, arcs, filled marks and text, everything black", () => {
    const dxf = writeDxf(
      [
        { t: "line", layer: "WIRES", a: [10, 10], b: [20, 10], dash: true },
        { t: "poly", layer: "PARTS", pts: [[0, 0], [1, 0], [1, 1]], closed: true },
        { t: "circle", layer: "PARTS", c: [5, 5], r: 1 },
        { t: "arc", layer: "ANNOTATIONS", c: [5, 5], r: 2, start: 0, end: 90 },
        { t: "solid", layer: "PARTS", pts: [[0, 0], [1, 0], [0.5, 1]] },
        { t: "disc", layer: "WIRES", c: [3, 3], r: 0.35 },
        { t: "text", layer: "TEXT", at: [50, 60], height: 1.85, text: "K1-16", rotation: 90, align: "center" },
      ],
      297,
      210,
    );
    const types = pairs(dxf).filter(([c, v], i, all) => c === 0 && all[i - 1]?.[1] !== "SECTION" && !["SECTION", "ENDSEC", "TABLE", "ENDTAB", "EOF", "LTYPE", "LAYER", "STYLE", "VERTEX", "SEQEND"].includes(v)).map(([, v]) => v);
    expect(types).toEqual(["LINE", "POLYLINE", "CIRCLE", "ARC", "SOLID", "POLYLINE", "TEXT"]);
    // Every entity is colour 7 (black on paper).
    expect(pairs(dxf).filter(([c]) => c === 62).every(([, v]) => v === "7")).toBe(true);
    // Text stays text: its height, rotation, style and centre alignment.
    const t = dxf.slice(dxf.indexOf("TEXT\r\n8\r\nTEXT"));
    expect(t).toContain("\r\n40\r\n1.85\r\n1\r\nK1-16\r\n50\r\n90\r\n7\r\nISO3098\r\n72\r\n1\r\n11\r\n50\r\n");
    expect(dxf).toContain("6\r\nDASHED");
  });

  test("text outside ASCII is written as \\U+XXXX, which CAD programs read back", () => {
    expect(dxfText("2.5mm² Δp θ")).toBe("2.5mm\\U+00B2 \\U+0394p \\U+03B8");
  });

  test("a zip of the sheets, stored, that any unzip reads: names, sizes and checksums in place", () => {
    const enc = new TextEncoder();
    expect(crc32(enc.encode("123456789"))).toBe(0xcbf43926);
    const files = [
      { name: "CP-01 sheet 01.dxf", data: enc.encode("0\r\nEOF\r\n") },
      { name: "CP-01 sheet 02.dxf", data: enc.encode("hello") },
    ];
    const z = zipFiles(files);
    const v = new DataView(z.buffer);
    // The end record, then the central directory it points at.
    const end = z.length - 22;
    expect(v.getUint32(end, true)).toBe(0x06054b50);
    expect(v.getUint16(end + 10, true)).toBe(2);
    let at = v.getUint32(end + 16, true);
    for (const f of files) {
      expect(v.getUint32(at, true)).toBe(0x02014b50);
      expect(v.getUint32(at + 16, true)).toBe(crc32(f.data));
      const len = v.getUint16(at + 28, true);
      expect(new TextDecoder().decode(z.slice(at + 46, at + 46 + len))).toBe(f.name);
      const local = v.getUint32(at + 42, true);
      expect(v.getUint32(local, true)).toBe(0x04034b50);
      const nameLen = v.getUint16(local + 26, true);
      expect(new TextDecoder().decode(z.slice(local + 30 + nameLen, local + 30 + nameLen + f.data.length))).toBe(new TextDecoder().decode(f.data));
      at += 46 + len;
    }
  });
});

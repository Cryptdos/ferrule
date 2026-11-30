/**
 * DXF out (v0.7 E20): a sheet as a DXF file, written with no library. AutoCAD
 * R12 ASCII (AC1009), the version every CAD program opens and can save as
 * DWG: lines, polylines, circles, arcs, solids and text, in millimetres at
 * real size, y up. Text is text, in a style named for ISO 3098 lettering, so
 * it stays editable. Everything is black (colour 7); a wire's colour isn't
 * carried. One way only: nothing is read from DXF.
 */

/** The layers, by what a thing is. */
export const DXF_LAYERS = ["FRAME", "PARTS", "WIRES", "TEXT", "ANNOTATIONS", "LAYOUT"] as const;
export type DxfLayer = (typeof DXF_LAYERS)[number];

/** The text style: ISO 3098 lettering. A CAD program without the font substitutes one. */
export const DXF_STYLE = "ISO3098";
/** The dashed line type, as the sheet's dashes print (0.6 and 0.4 grid units, in mm). */
export const DXF_DASH = "DASHED";

export type DxfEntity =
  | { t: "line"; layer: DxfLayer; a: [number, number]; b: [number, number]; dash?: boolean }
  | { t: "poly"; layer: DxfLayer; pts: [number, number][]; closed?: boolean; dash?: boolean }
  | { t: "circle"; layer: DxfLayer; c: [number, number]; r: number; dash?: boolean }
  /** Angles in degrees, counter-clockwise from start to end. */
  | { t: "arc"; layer: DxfLayer; c: [number, number]; r: number; start: number; end: number; dash?: boolean }
  /** A filled triangle or quadrilateral. */
  | { t: "solid"; layer: DxfLayer; pts: [number, number][] }
  /** A filled disc (a dot): a closed polyline of two half circles as wide as the radius. */
  | { t: "disc"; layer: DxfLayer; c: [number, number]; r: number }
  | { t: "text"; layer: DxfLayer; at: [number, number]; height: number; text: string; rotation: number; align: "left" | "center" | "right"; valign?: "baseline" | "middle" };

const n = (v: number) => (Math.abs(v) < 1e-9 ? "0" : String(Math.round(v * 10000) / 10000));

/** Text as R12 holds it: plain ASCII, anything else written \U+XXXX, which CAD programs read back as the character. */
export function dxfText(s: string): string {
  let out = "";
  for (const ch of s.replace(/[\r\n]+/g, " ")) {
    const c = ch.codePointAt(0)!;
    out += c >= 32 && c < 127 ? ch : `\\U+${c.toString(16).toUpperCase().padStart(4, "0")}`;
  }
  return out;
}

/** One sheet as a DXF file's text, `w` × `h` millimetres. */
export function writeDxf(entities: DxfEntity[], w: number, h: number): string {
  const out: string[] = [];
  const g = (code: number, v: string | number) => out.push(String(code), typeof v === "number" ? n(v) : v);
  // Header: R12, millimetres, the sheet's extents.
  g(0, "SECTION");
  g(2, "HEADER");
  g(9, "$ACADVER");
  g(1, "AC1009");
  g(9, "$INSUNITS");
  g(70, 4);
  g(9, "$MEASUREMENT");
  g(70, 1);
  g(9, "$EXTMIN");
  g(10, 0);
  g(20, 0);
  g(9, "$EXTMAX");
  g(10, w);
  g(20, h);
  g(9, "$LIMMIN");
  g(10, 0);
  g(20, 0);
  g(9, "$LIMMAX");
  g(10, w);
  g(20, h);
  g(9, "$LTSCALE");
  g(40, 1);
  g(0, "ENDSEC");
  // Tables: line types, layers, the text style.
  g(0, "SECTION");
  g(2, "TABLES");
  g(0, "TABLE");
  g(2, "LTYPE");
  g(70, 2);
  g(0, "LTYPE");
  g(2, "CONTINUOUS");
  g(70, 0);
  g(3, "Solid line");
  g(72, 65);
  g(73, 0);
  g(40, 0);
  g(0, "LTYPE");
  g(2, DXF_DASH);
  g(70, 0);
  g(3, "Dashed __ __ __");
  g(72, 65);
  g(73, 2);
  g(40, 1.85);
  g(49, 1.11);
  g(49, -0.74);
  g(0, "ENDTAB");
  g(0, "TABLE");
  g(2, "LAYER");
  g(70, DXF_LAYERS.length);
  for (const l of DXF_LAYERS) {
    g(0, "LAYER");
    g(2, l);
    g(70, 0);
    g(62, 7);
    g(6, "CONTINUOUS");
  }
  g(0, "ENDTAB");
  g(0, "TABLE");
  g(2, "STYLE");
  g(70, 1);
  g(0, "STYLE");
  g(2, DXF_STYLE);
  g(70, 0);
  g(40, 0);
  g(41, 1);
  g(50, 0);
  g(71, 0);
  g(42, 2.5);
  g(3, "isocp.shx");
  g(4, "");
  g(0, "ENDTAB");
  g(0, "ENDSEC");
  // The drawing.
  g(0, "SECTION");
  g(2, "ENTITIES");
  const head = (type: string, e: { layer: DxfLayer; dash?: boolean }) => {
    g(0, type);
    g(8, e.layer);
    if (e.dash) g(6, DXF_DASH);
    g(62, 7);
  };
  const vertex = (p: [number, number], layer: DxfLayer, bulge?: number) => {
    g(0, "VERTEX");
    g(8, layer);
    g(10, p[0]);
    g(20, p[1]);
    g(30, 0);
    if (bulge) g(42, bulge);
  };
  for (const e of entities) {
    switch (e.t) {
      case "line":
        head("LINE", e);
        g(10, e.a[0]);
        g(20, e.a[1]);
        g(30, 0);
        g(11, e.b[0]);
        g(21, e.b[1]);
        g(31, 0);
        break;
      case "poly":
        if (e.pts.length < 2) break;
        head("POLYLINE", e);
        g(66, 1);
        g(10, 0);
        g(20, 0);
        g(30, 0);
        g(70, e.closed ? 1 : 0);
        for (const p of e.pts) vertex(p, e.layer);
        g(0, "SEQEND");
        g(8, e.layer);
        break;
      case "circle":
        head("CIRCLE", e);
        g(10, e.c[0]);
        g(20, e.c[1]);
        g(30, 0);
        g(40, e.r);
        break;
      case "arc":
        head("ARC", e);
        g(10, e.c[0]);
        g(20, e.c[1]);
        g(30, 0);
        g(40, e.r);
        g(50, e.start);
        g(51, e.end);
        break;
      case "solid": {
        if (e.pts.length < 3) break;
        // SOLID's corners go 1, 2, 4, 3: a quadrilateral's last two are swapped; a triangle repeats its last.
        const [a, b, c, d] = e.pts.length === 3 ? [e.pts[0]!, e.pts[1]!, e.pts[2]!, e.pts[2]!] : [e.pts[0]!, e.pts[1]!, e.pts[3]!, e.pts[2]!];
        head("SOLID", e);
        [a, b, c, d].forEach((p, i) => {
          g(10 + i, p[0]);
          g(20 + i, p[1]);
          g(30 + i, 0);
        });
        break;
      }
      case "disc": {
        // A donut with no hole: two half-circle vertices, each as wide as the radius.
        head("POLYLINE", e);
        g(66, 1);
        g(10, 0);
        g(20, 0);
        g(30, 0);
        g(70, 1);
        g(40, e.r);
        g(41, e.r);
        vertex([e.c[0] - e.r / 2, e.c[1]], e.layer, 1);
        vertex([e.c[0] + e.r / 2, e.c[1]], e.layer, 1);
        g(0, "SEQEND");
        g(8, e.layer);
        break;
      }
      case "text": {
        if (!e.text.trim()) break;
        head("TEXT", e);
        g(10, e.at[0]);
        g(20, e.at[1]);
        g(30, 0);
        g(40, e.height);
        g(1, dxfText(e.text));
        if (e.rotation) g(50, e.rotation);
        g(7, DXF_STYLE);
        const h = e.align === "center" ? 1 : e.align === "right" ? 2 : 0;
        const v = e.valign === "middle" ? 2 : 0;
        if (h) g(72, h);
        if (h || v) {
          // A justified text's place is its alignment point.
          g(11, e.at[0]);
          g(21, e.at[1]);
          g(31, 0);
        }
        if (v) g(73, v);
        break;
      }
    }
  }
  g(0, "ENDSEC");
  g(0, "EOF");
  return out.join("\r\n") + "\r\n";
}

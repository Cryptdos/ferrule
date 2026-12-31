/**
 * Export DXF (v0.7 E20): each sheet drawn as Print draws it (SC-12), then
 * read back from its SVG into DXF entities at real size in millimetres. What
 * prints is what's exported, as it's the same drawing: lines, polylines,
 * circles, arcs, filled marks and text. Pictures (a logo, a photo) aren't
 * carried: DXF R12 holds none.
 */
import { sheetCount, sheetsOf } from "../core/panel";
import { mount, tick, unmount } from "svelte";
import { SHEET_MM } from "../core/geometry";
import type { Project } from "../core/model";
import { writeDxf, type DxfEntity, type DxfLayer } from "../core/dxf";
import { zipFiles } from "../core/zip";
import { CAP_HEIGHT } from "../core/textwidth";
import Sheet from "./components/Sheet.svelte";

type Pt = [number, number];

/** Which layer an element is on, by what it's inside: the frame and title block, a part, a wire, an annotation, a layout. */
function layerOf(el: Element): DxfLayer {
  for (let e: Element | null = el; e && e.tagName !== "svg"; e = e.parentElement) {
    const l = e.getAttribute("data-dxf");
    if (l) return l as DxfLayer;
    if (e.classList.contains("frame") || e.classList.contains("tb")) return "FRAME";
  }
  return "PARTS";
}

/** Is it drawn at all: not hidden, and stroked or filled with something other than the paper. */
function drawn(el: SVGGraphicsElement): { stroke: boolean; fill: boolean; dash: boolean } | null {
  const cs = getComputedStyle(el);
  if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return null;
  if (el.closest(".missing, .missing-text, .paper, .grid")) return null;
  // Definitions (markers, patterns, clips) aren't drawn where they stand.
  if (el.closest("defs, marker, pattern, symbol, clipPath, mask")) return null;
  const paint = (v: string): boolean => !!v && v !== "none" && !/rgba\(.*,\s*0\)$/.test(v) && !/^rgb\(255, 255, 255\)$/.test(v) && !/^url\(/.test(v);
  const stroke = paint(cs.stroke) && parseFloat(cs.strokeWidth || "1") > 0;
  const fill = paint(cs.fill) && !el.classList.contains("tint");
  if (!stroke && !fill) return null;
  return { stroke, fill, dash: !!cs.strokeDasharray && cs.strokeDasharray !== "none" };
}

/** A point through an element's transform to the sheet, then y up. */
const toSheet = (m: DOMMatrix, x: number, y: number): Pt => {
  const p = new DOMPoint(x, y).matrixTransform(m);
  return [p.x, SHEET_MM.h - p.y];
};

/** An SVG arc (endpoint form) as a centre and angles in its own user space (SVG's arc conversion). */
function arcCentre(x1: number, y1: number, rx: number, ry: number, large: boolean, sweep: boolean, x2: number, y2: number): { cx: number; cy: number; r: number } | null {
  if (rx !== ry || rx <= 0) return null;
  let r = rx;
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const d2 = dx * dx + dy * dy;
  if (d2 === 0) return null;
  if (d2 > r * r) r = Math.sqrt(d2);
  const f = Math.sqrt(Math.max(0, (r * r - d2) / d2)) * (large === sweep ? -1 : 1);
  return { cx: (x1 + x2) / 2 + f * -dy, cy: (y1 + y2) / 2 + f * dx, r };
}

/** A path as lines and arcs: M, L, H, V, A and Z, absolute or relative; any curve is followed along its length. */
function pathEntities(el: SVGPathElement, m: DOMMatrix, layer: DxfLayer, dash: boolean, out: DxfEntity[]): void {
  const d = el.getAttribute("d") ?? "";
  if (/[CcSsQqTt]/.test(d)) {
    const len = el.getTotalLength();
    const steps = Math.max(8, Math.ceil(len / 0.5));
    const pts: Pt[] = [];
    for (let i = 0; i <= steps; i++) {
      const p = el.getPointAtLength((len * i) / steps);
      pts.push(toSheet(m, p.x, p.y));
    }
    out.push({ t: "poly", layer, pts, dash });
    return;
  }
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? [];
  const det = m.a * m.d - m.b * m.c;
  const scale = Math.sqrt(Math.abs(det));
  let i = 0;
  let cmd = "";
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let run: Pt[] = [];
  const flush = (closed = false) => {
    if (run.length > 1) out.push({ t: "poly", layer, pts: run, closed, dash });
    run = [];
  };
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i]!)) cmd = tokens[i++]!;
    const rel = cmd === cmd.toLowerCase();
    switch (cmd.toUpperCase()) {
      case "M": {
        flush();
        const nx = num() + (rel ? x : 0);
        const ny = num() + (rel ? y : 0);
        x = sx = nx;
        y = sy = ny;
        run = [toSheet(m, x, y)];
        cmd = rel ? "l" : "L";
        break;
      }
      case "L":
        x = num() + (rel ? x : 0);
        y = num() + (rel ? y : 0);
        run.push(toSheet(m, x, y));
        break;
      case "H":
        x = num() + (rel ? x : 0);
        run.push(toSheet(m, x, y));
        break;
      case "V":
        y = num() + (rel ? y : 0);
        run.push(toSheet(m, x, y));
        break;
      case "A": {
        const rx = num();
        const ry = num();
        num();
        const large = num() === 1;
        const sweep = num() === 1;
        const nx = num() + (rel ? x : 0);
        const ny = num() + (rel ? y : 0);
        const c = arcCentre(x, y, rx, ry, large, sweep, nx, ny);
        if (c) {
          flush();
          const centre = toSheet(m, c.cx, c.cy);
          const a = toSheet(m, x, y);
          const b = toSheet(m, nx, ny);
          const ang = (p: Pt) => (Math.atan2(p[1] - centre[1], p[0] - centre[0]) * 180) / Math.PI;
          // Sweep 1 turns the way angles grow on the page (y down); the transform may mirror it, and y up turns it back.
          const ccw = !(sweep === det > 0);
          out.push({ t: "arc", layer, c: centre, r: c.r * scale, start: ccw ? ang(a) : ang(b), end: ccw ? ang(b) : ang(a), dash });
          run = [b];
        } else run.push(toSheet(m, nx, ny));
        x = nx;
        y = ny;
        break;
      }
      case "Z":
        run.push(toSheet(m, sx, sy));
        x = sx;
        y = sy;
        flush(true);
        break;
      default:
        i++;
    }
  }
  flush();
}

/** A filled shape: a dot as a disc, a triangle or quadrilateral as a solid, anything bigger fanned into triangles from its first corner. */
function fills(pts: Pt[], layer: DxfLayer, out: DxfEntity[]): void {
  if (pts.length < 3) return;
  if (pts.length <= 4) return void out.push({ t: "solid", layer, pts });
  for (let k = 1; k < pts.length - 1; k++) out.push({ t: "solid", layer, pts: [pts[0]!, pts[k]!, pts[k + 1]!] });
}

/** One printed sheet's SVG (viewBox in millimetres, drawn at one unit a millimetre) as DXF entities. */
function sheetEntities(svg: SVGSVGElement): DxfEntity[] {
  const out: DxfEntity[] = [];
  for (const el of svg.querySelectorAll<SVGGraphicsElement>("line, polyline, polygon, rect, circle, ellipse, path, text")) {
    const how = drawn(el);
    if (!how) continue;
    const m = el.getCTM();
    if (!m) continue;
    const layer: DxfLayer = el.tagName === "text" ? "TEXT" : layerOf(el);
    const dash = how.dash;
    const det = m.a * m.d - m.b * m.c;
    const scale = Math.sqrt(Math.abs(det));
    switch (el.tagName) {
      case "line": {
        const l = el as SVGLineElement;
        out.push({ t: "line", layer, a: toSheet(m, l.x1.baseVal.value, l.y1.baseVal.value), b: toSheet(m, l.x2.baseVal.value, l.y2.baseVal.value), dash });
        break;
      }
      case "polyline":
      case "polygon": {
        const pl = el as SVGPolylineElement;
        const pts = [...pl.points].map((p): Pt => toSheet(m, p.x, p.y));
        const closed = el.tagName === "polygon";
        if (how.fill) fills(pts, layer, out);
        if (how.stroke || !how.fill) out.push({ t: "poly", layer, pts, closed, dash });
        break;
      }
      case "rect": {
        const r = el as SVGRectElement;
        const x = r.x.baseVal.value;
        const y = r.y.baseVal.value;
        const w = r.width.baseVal.value;
        const h = r.height.baseVal.value;
        if (!(w > 0 && h > 0)) break;
        const pts = [toSheet(m, x, y), toSheet(m, x + w, y), toSheet(m, x + w, y + h), toSheet(m, x, y + h)];
        if (how.fill) out.push({ t: "solid", layer, pts });
        if (how.stroke) out.push({ t: "poly", layer, pts, closed: true, dash });
        break;
      }
      case "circle": {
        const c = el as SVGCircleElement;
        const centre = toSheet(m, c.cx.baseVal.value, c.cy.baseVal.value);
        const r = c.r.baseVal.value * scale;
        if (how.fill) out.push({ t: "disc", layer, c: centre, r });
        else out.push({ t: "circle", layer, c: centre, r, dash });
        break;
      }
      case "ellipse": {
        // R12 has no ellipse: followed round as a closed polyline.
        const e = el as SVGEllipseElement;
        const cx = e.cx.baseVal.value;
        const cy = e.cy.baseVal.value;
        const rx = e.rx.baseVal.value;
        const ry = e.ry.baseVal.value;
        const pts: Pt[] = Array.from({ length: 72 }, (_, k) => toSheet(m, cx + rx * Math.cos((k * Math.PI) / 36), cy + ry * Math.sin((k * Math.PI) / 36)));
        out.push({ t: "poly", layer, pts, closed: true, dash });
        break;
      }
      case "path": {
        // An earth wire's dashes are shapes on the sheet (v0.9 E681): here it's its route, on the one dashed line type, as a
        // field wire is.
        const route = el.getAttribute("data-route");
        if (route)
          out.push({
            t: "poly",
            layer,
            pts: route.trim().split(/\s+/).map((p) => { const [x, y] = p.split(",").map(Number); return toSheet(m, x!, y!); }),
            dash: true,
          });
        else pathEntities(el as SVGPathElement, m, layer, dash, out);
        break;
      }
      case "text": {
        const t = el as SVGTextElement;
        const text = t.textContent ?? "";
        if (!text.trim()) break;
        const cs = getComputedStyle(t);
        const size = parseFloat(cs.fontSize) || 1;
        const x = t.x.baseVal.numberOfItems ? t.x.baseVal.getItem(0).value : 0;
        const y = t.y.baseVal.numberOfItems ? t.y.baseVal.getItem(0).value : 0;
        const anchor = t.getAttribute("text-anchor") ?? cs.textAnchor;
        const middle = (t.getAttribute("dominant-baseline") ?? cs.dominantBaseline) === "central";
        // Upright: its angle on the sheet, y up.
        const rotation = (-Math.atan2(m.b, m.a) * 180) / Math.PI;
        out.push({
          t: "text",
          layer,
          at: toSheet(m, x, y),
          // The lettering's height is its capitals', as ISO 3098 gives it.
          height: size * scale * CAP_HEIGHT,
          text,
          rotation: Math.abs(rotation) < 1e-6 ? 0 : rotation,
          align: anchor === "middle" ? "center" : anchor === "end" ? "right" : "left",
          ...(middle ? { valign: "middle" as const } : {}),
        });
        break;
      }
    }
  }
  return out;
}

/** A file name as the PDF's is made. */
const fileName = (s: string) => s.replace(/[^A-Za-z0-9._ -]+/g, "-").trim() || "drawing";

/**
 * Every sheet of a project as DXF, in a zip: each drawn off-screen as Print
 * draws it, read back, written. Named as the PDF is, with the sheet's number.
 */
export async function exportDxf(project: Project, fallbackName: string): Promise<{ name: string; zip: Uint8Array }> {
  const base = fileName(project.project.drawingNo || project.project.title || fallbackName);
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;width:297px;height:210px;overflow:hidden;";
  document.body.appendChild(host);
  const files: { name: string; data: Uint8Array }[] = [];
  const enc = new TextEncoder();
  // The drawing set's sheets (v0.9 E1): a surface is drawn only as a view on a sheet.
  const width = String(sheetCount(project)).length;
  try {
    for (const page of sheetsOf(project)) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", `0 0 ${SHEET_MM.w} ${SHEET_MM.h}`);
      // One unit a millimetre: every transform read back is in millimetres.
      svg.setAttribute("width", String(SHEET_MM.w));
      svg.setAttribute("height", String(SHEET_MM.h));
      svg.classList.add("sheet");
      host.appendChild(svg);
      const app = mount(Sheet, { target: svg, props: { project, page } });
      await tick();
      const dxf = writeDxf(sheetEntities(svg), SHEET_MM.w, SHEET_MM.h);
      unmount(app);
      svg.remove();
      files.push({ name: `${base} sheet ${String(page.number).padStart(width, "0")}.dxf`, data: enc.encode(dxf) });
    }
  } finally {
    host.remove();
  }
  return { name: `${base} DXF.zip`, zip: zipFiles(files) };
}

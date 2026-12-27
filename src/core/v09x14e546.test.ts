/**
 * v0.9.x14 PR 5: a strip dragged onto another rail goes to it (v0.9 E546, as drafted). Found on 0.9.153: X5 dragged onto
 * another rail came off instead (*X5 is off its rail, its blocks kept…*): the rail under it was read from the pointer,
 * not the strip, so a strip grabbed off its middle, its body over another rail, came off; and the rails of the other
 * surfaces on Panel's canvas weren't offered, so a strip on a backplate with one rail could go to no other.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { gaFrame, railNumber } from "./ga";
import type { GaItem, Page, Project } from "./model";
import { moveStripToRail } from "./ops";
import { dropRails, panelPicture } from "./panelview";
import { builtExtent, placedStrips, stripDrop, type DropRail } from "./strips";

const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");
const surface = (p: Project, title: string) => p.pages.find((x) => x.surface && x.title === title)!;
const rail = (pg: Page, at: (r: GaItem) => boolean) => (pg.gaItems ?? []).find((r) => r.kind === "rail" && at(r))!;
/** A strip as Panel's canvas drags it: grabbed at `grabAt` on its surface, let go at `at`. */
function drag(p: Project, pg: Page, strip: string, grabAt: [number, number], at: [number, number]) {
  const ps = placedStrips(p, pg).find((q) => q.rs.strip === strip)!;
  const own = ps.rail;
  const start = (ps.rs.at ?? 0) + (own.upright ? own.y : own.x);
  const grab = { along: own.upright ? grabAt[1] - start : grabAt[0] - start, across: own.upright ? grabAt[0] - (own.x + own.w / 2) : grabAt[1] - (own.y + own.h / 2) };
  const rails = dropRails(p, pg, panelPicture(p, pg), own.id);
  return stripDrop(rails, own, grab, builtExtent(ps.pieces).w, at);
}

describe("v0.9 E546: a strip dragged onto another rail goes to it", () => {
  test("X5 grabbed near its top, let go with its body over another rail: onto that rail, not off (the user's case)", () => {
    const { project: p } = buildKs01(null);
    const c2 = surface(p, "Backplate C2");
    const from = rail(c2, (r) => !!r.strips?.some((s) => s.strip === "X5"));
    const to = rail(c2, (r) => r.x === 20 && r.y === 590);
    // X5's blocks stand 45 mm either side of its rail's middle: grabbed 42.5 mm above it, 20 mm in from its start.
    const mid = from.y + from.h / 2;
    const grabAt: [number, number] = [from.x + 10 + 20, mid - 42.5];
    // Its body over the other rail: the pointer as far above that rail's middle as it was grabbed above its own.
    const d = drag(p, c2, "X5", grabAt, [to.x + 40, to.y + to.h / 2 - 42.5]);
    expect(d && "onto" in d ? [d.onto.rail.id, d.at, d.fits] : d).toEqual([to.id, 20, true]);
  });
  test("X33, on backplate C1's one rail, let go over a rail of backplate C2 on the canvas: onto it there", () => {
    const { project: p } = buildKs01(null);
    const c1 = surface(p, "Backplate C1");
    const c2 = surface(p, "Backplate C2");
    const target = rail(c2, (r) => r.x === 10 && r.y === 250);
    const pic = panelPicture(p, c1)!;
    const [h, s] = [pic.find((x) => x.page.id === c1.id)!, pic.find((x) => x.page.id === c2.id)!];
    const [fh, fs] = [gaFrame(p, c1), gaFrame(p, c2)];
    // The target rail's middle, 210 mm along it, in C1's mm.
    const at: [number, number] = [target.x + 210 - (h.x - fh.x0) + (s.x - fs.x0), target.y + target.h / 2 - (h.y - (fh.y0 ?? 0)) + (s.y - (fs.y0 ?? 0))];
    const own = rail(c1, (r) => !!r.strips?.some((x) => x.strip === "X33"));
    const ps = placedStrips(p, c1).find((q) => q.rs.strip === "X33")!;
    const grabAt: [number, number] = [own.x + (ps.rs.at ?? 0) + 10, own.y + own.h / 2];
    const d = drag(p, c1, "X33", grabAt, at);
    expect(d && "onto" in d ? [d.onto.page, d.onto.rail.id, d.onto.name, d.at, d.fits] : d).toEqual([c2.id, target.id, `rail ${railNumber(c2, target)} on Backplate C2`, 200, true]);
    // Moved there with its blocks, one edit: off C1's rail, on C2's.
    const pieces = ps.rs.pieces.map((x) => x.id);
    moveStripToRail(p, c1.id, own.id, "X33", target.id, 200, c2.id);
    expect((own.strips ?? []).some((x) => x.strip === "X33")).toBe(false);
    expect(target.strips!.find((x) => x.strip === "X33")!.pieces.map((x) => x.id)).toEqual(pieces);
    expect(placedStrips(p, c2).some((q) => q.rs.strip === "X33" && q.rs.at === 200)).toBe(true);
  });
  test("onto a rail it doesn't fit: said, and let go there it stays where it was", () => {
    const { project: p } = buildKs01(null);
    const c2 = surface(p, "Backplate C2");
    const from = rail(c2, (r) => !!r.strips?.some((s) => s.strip === "X0"));
    const short = rail(c2, (r) => r.x === 10 && r.y === 395);
    const ps = placedStrips(p, c2).find((q) => q.rs.strip === "X0")!;
    const d = drag(p, c2, "X0", [from.x + 20, from.y + from.h / 2], [short.x + 10, short.y + short.h / 2]);
    expect(d && "onto" in d ? [d.onto.rail.id, d.fits] : d).toEqual([short.id, false]);
    expect(() => moveStripToRail(p, c2.id, from.id, "X0", short.id, 0)).toThrow(`X0 doesn't fit on that rail: it's ${Math.round(builtExtent(ps.pieces).w)} mm long, the rail 28 mm`);
    expect(from.strips!.some((s) => s.strip === "X0")).toBe(true);
  });
  test("let go clear of any rail it comes off, as before; near its own rail it slides along it", () => {
    const { project: p } = buildKs01(null);
    const c2 = surface(p, "Backplate C2");
    const from = rail(c2, (r) => !!r.strips?.some((s) => s.strip === "X5"));
    const mid = from.y + from.h / 2;
    const grabAt: [number, number] = [from.x + 30, mid + 30];
    expect(drag(p, c2, "X5", grabAt, [from.x + 30, mid + 30 + 120])).toEqual({ off: true });
    expect(drag(p, c2, "X5", grabAt, [from.x + 45, mid + 30 + 10])).toBeNull();
  });
  test("on the canvas: the strip's own line read, the other surfaces' rails offered, a move to another surface one edit", () => {
    const c = web("Canvas.svelte");
    expect(c).toContain("const across = sp.upright ? mm[0] - (sp.rail.x + sp.rail.w / 2) : mm[1] - (sp.rail.y + sp.rail.h / 2);");
    expect(c).toContain("rails: dropRails(editor.project, page, picture, sp.rail.id)");
    expect(c).toContain("const d = own ? stripDrop(g.rails, own, { along: g.grab, across: g.across }, g.w, mm, (v) => snapMm(v, fine)) : null;");
    expect(c).toContain("moveStripToRail(p, editor.pageId, g.rail, g.strip, to.rail, to.at, to.page)");
    expect(c).toContain("`${g.strip} doesn't fit on ${g.to.name}: let go and it stays`");
  });
});

describe("v0.9 E546: the rails offered", () => {
  test("its own surface's other rails, then the other surfaces' on the canvas, each named and placed", () => {
    const { project: p } = buildKs01(null);
    const c2 = surface(p, "Backplate C2");
    const own = rail(c2, (r) => !!r.strips?.some((s) => s.strip === "X5"));
    const rails: DropRail[] = dropRails(p, c2, panelPicture(p, c2), own.id);
    expect(rails.some((d) => d.rail.id === own.id)).toBe(false);
    const mine = rails.filter((d) => d.page === c2.id);
    expect(mine.length).toBe((c2.gaItems ?? []).filter((r) => r.kind === "rail").length - 1);
    expect(mine.every((d) => d.off[0] === 0 && d.off[1] === 0 && /^rail \d+$/.test(d.name))).toBe(true);
    const c1 = surface(p, "Backplate C1");
    expect(rails.find((d) => d.page === c1.id)?.name).toBe("rail 1 on Backplate C1");
  });
});

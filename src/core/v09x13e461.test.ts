import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import type { GaItem, Page, Project } from "./model";
import { moveStripToRail, newStripOnRail, takeStripOff } from "./ops";
import { placedStrips, stripNames, stripOnto } from "./strips";
import { parseProject } from "./validate";

// v0.9 E461: a strip dragged off its rail. A strip dropped on another rail moves to it with its blocks; dropped off any
// rail, it comes off, unplaced, its blocks kept. One undo. Found on 0.9.145: a strip slid along its rail only.
const web = (f: string) => readFileSync(new URL(`../web/components/${f}`, import.meta.url), "utf8");

/** A surface with a strip on one rail and another rail with none of its name, long enough for it (v0.9 E546). */
function twoRails(project: Project): { page: Page; from: GaItem; to: GaItem; strip: string } {
  for (const page of project.pages) {
    const rails = (page.gaItems ?? []).filter((i) => i.kind === "rail");
    const from = rails.find((r) => r.strips?.length);
    const strip = from?.strips?.[0]?.strip;
    const ps = strip ? placedStrips(project, page).find((q) => q.rail === from && q.rs.strip === strip) : undefined;
    const fits = (r: GaItem) => !!ps && (r.upright ? r.h : r.w) >= ps.w;
    const to = rails.find((r) => r !== from && fits(r) && !(r.strips ?? []).some((s) => s.strip === strip));
    if (from && to && strip) return { page, from, to, strip };
  }
  throw new Error("KS-01 has no surface with two rails");
}

describe("v0.9 E461: a strip dragged off its rail", () => {
  test("dropped on another rail: moved there with its blocks and jumpers, from where it's dropped, kept on that rail", () => {
    const { project } = buildKs01(null);
    const { page, from, to, strip } = twoRails(project);
    const before = from.strips!.find((s) => s.strip === strip)!;
    const pieces = before.pieces.map((p) => p.id);
    const went = moveStripToRail(project, page.id, from.id, strip, to.id, 20);
    expect((from.strips ?? []).some((s) => s.strip === strip)).toBe(false);
    const now = to.strips!.find((s) => s.strip === strip)!;
    expect(now.pieces.map((p) => p.id)).toEqual(pieces);
    expect(now.at).toBe(went);
    expect(went).toBeLessThanOrEqual(20);
    expect(placedStrips(project, page).some((ps) => ps.rail.id === to.id && ps.rs.strip === strip)).toBe(true);
  });
  test("refused where that rail has a strip of its name already", () => {
    const { project } = buildKs01(null);
    const { page, from, to, strip } = twoRails(project);
    newStripOnRail(project, page.id, to.id, strip, 0);
    expect(() => moveStripToRail(project, page.id, from.id, strip, to.id, 0)).toThrow(`${strip} is on that rail already`);
  });
  test("dropped clear of any rail: off, unplaced, its blocks kept with its settings; laid again, it has them back", () => {
    const { project } = buildKs01(null);
    const { page, from, to, strip } = twoRails(project);
    const pieces = from.strips!.find((s) => s.strip === strip)!.pieces.map((p) => p.id);
    takeStripOff(project, page.id, from.id, strip);
    expect(placedStrips(project).some((ps) => ps.rail.id === from.id && ps.rs.strip === strip)).toBe(false);
    expect(project.strips![strip]!.off!.pieces.map((p) => p.id)).toEqual(pieces);
    // Kept through a save and an open.
    const opened = parseProject(JSON.parse(JSON.stringify(project)));
    expect(opened.strips![strip]!.off!.pieces.map((p) => p.id)).toEqual(pieces);
    // Laid on a rail again (the Terminals window's way): its blocks back, nothing kept off any more.
    newStripOnRail(project, page.id, to.id, strip, 0);
    expect(to.strips!.find((s) => s.strip === strip)!.pieces.map((p) => p.id)).toEqual(pieces);
    expect(project.strips?.[strip]?.off).toBeUndefined();
  });
  test("one kept off its rail is offered to lay again from the Terminals window, whether Draft names it or not", () => {
    const { project } = buildKs01(null);
    const { page, from, to } = twoRails(project);
    // A strip no terminal in Draft is on: laid, given a gap, then dropped clear of its rail.
    newStripOnRail(project, page.id, to.id, "X97", 0);
    to.strips!.find((s) => s.strip === "X97")!.pieces.push({ id: "tg-e461", kind: "gap", len: 10 });
    takeStripOff(project, page.id, to.id, "X97");
    expect(stripNames(project)).toContain("X97");
    // Offered with what laying it does since v0.9 E545 (`toLay`): one kept off its rail is laid with its blocks.
    expect(web("TerminalsWindow.svelte")).toContain(".filter((n) => !view?.strips.some((s) => s.rs.strip === n))");
    expect(web("TerminalsWindow.svelte")).toContain('project.strips?.[name]?.off ? "off its rail: laid here with its blocks"');
    newStripOnRail(project, page.id, from.id, "X97", 0);
    expect(from.strips!.find((s) => s.strip === "X97")!.pieces.map((p) => p.id)).toEqual(["tg-e461"]);
  });
  test("a new strip copies the last one's settings, never the blocks another keeps off its rail", () => {
    const { project } = buildKs01(null);
    const { page, from, to, strip } = twoRails(project);
    takeStripOff(project, page.id, from.id, strip);
    const names = Object.keys(project.strips ?? {});
    const last = names.at(-1)!;
    project.strips![last] = { ...project.strips![last], off: project.strips![strip]!.off };
    newStripOnRail(project, page.id, to.id, "X98", 0);
    expect(project.strips!.X98?.off).toBeUndefined();
    expect(to.strips!.find((s) => s.strip === "X98")!.pieces).toEqual([]);
  });
  test("drawn where it's going: as it would be on that rail, or on a rail moved with the pointer", () => {
    const { project } = buildKs01(null);
    const { page, from, to, strip } = twoRails(project);
    const ps = placedStrips(project, page).find((q) => q.rail.id === from.id && q.rs.strip === strip)!;
    const there = stripOnto(ps, to, 10);
    expect(there.rail).toBe(to);
    expect(there.upright).toBe(to.upright === true);
    expect(there.pieces[0]!.at - ps.pieces[0]!.at).toBeCloseTo(10 - (ps.rs.at ?? 0), 5);
  });
  // Moved on by v0.9 E546: the strip's own line read (`stripDrop`), the other surfaces' rails offered, and only where it fits.
  test("on the canvas: over another rail it goes onto it, well clear of any it comes off; one edit each", () => {
    const c = web("Canvas.svelte");
    expect(c).toContain("const d = own ? stripDrop(g.rails, own, { along: g.grab, across: g.across }, g.w, mm, (v) => snapMm(v, fine)) : null;");
    expect(c).toContain("editor.apply((p) => void moveStripToRail(p, editor.pageId, g.rail, g.strip, to.rail, to.at, to.page))");
    expect(c).toContain("editor.apply((p) => takeStripOff(p, editor.pageId, g.rail, strip))");
    expect(c).toContain('if (g?.kind === "stripslide") return g.to ? (g.to.fits ? `Onto ${g.to.name}` : `${g.strip} doesn\'t fit on ${g.to.name}: let go and it stays`) : g.off ? "Off its rail: let go to take it off" : "Sliding it along its rail";');
    expect(web("GaLayer.svelte")).toContain("const moved = placedStripOf(p);\n      if (moved) return { it: stripItem(moved), own: false, back: false };");
    // Its hints say so: the key's and its Properties'.
    expect(readFileSync(new URL("../web/keys.ts", import.meta.url), "utf8")).toContain('key: "Drag", does: "slide it along its rail, or onto another, or off" }');
    expect(web("GaProps.svelte")).toContain("Drag it along its rail, onto another or off it, or double-click it for the Terminals window.");
  });
});

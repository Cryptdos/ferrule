import { describe, expect, test } from "bun:test";
import { buildCp01 } from "../bench/cp01";
import { checkProject } from "./checks";
import type { Element, Project } from "./model";
import { addImage, addAsset, addPage, deletePage, duplicatePage } from "./ops";

// E829: a sheet deleted with a coil on it left the coil's contacts on other sheets tied to it, and a link end to its other
// (found 31 Dec 2026, clicking about): no tag could be typed on the contact, and the link end drew as one still linked and
// couldn't be joined again.

const text = JSON.stringify(buildCp01(null).project);
const made = () => JSON.parse(text) as Project;
const parts = (p: Project): Element[] => p.pages.flatMap((pg) => pg.elements);
const tiedToNothing = (p: Project) => {
  const ids = new Set(parts(p).map((e) => e.id));
  return parts(p).filter((e) => e.links.some((l) => !ids.has(l)));
};

describe("a sheet deleted", () => {
  test("nothing's left tied to a part that was on it, whichever sheet it is", () => {
    let cut = 0;
    for (const pg of made().pages.filter((x) => !x.surface)) {
      const p = made();
      const on = new Set(p.pages.find((x) => x.id === pg.id)!.elements.map((e) => e.id));
      cut += parts(p).filter((e) => !on.has(e.id) && e.links.some((l) => on.has(l))).length;
      deletePage(p, pg.id);
      expect(tiedToNothing(p)).toEqual([]);
    }
    expect(cut).toBeGreaterThan(10);
  });
  test("a contact whose coil went is tagged by hand again, and Check says it isn't driven", () => {
    const p = made();
    const coil = parts(p).find((e) => e.symbol === "coil" && e.links.some((l) => { const pg = p.pages.find((x) => x.elements.some((y) => y.id === l)); return pg && !pg.elements.includes(e); }))!;
    const home = p.pages.find((x) => x.elements.includes(coil))!;
    const away = parts(p).find((e) => coil.links.includes(e.id) && !home.elements.includes(e))!;
    deletePage(p, home.id);
    const now = parts(p).find((e) => e.id === away.id)!;
    expect(now.links).toEqual([]);
    expect(checkProject(p).some((f) => f.ids?.includes(now.id) && /isn't driven by a coil/.test(f.message))).toBe(true);
  });
  test("a picture on it goes from the file, one on another sheet stays", () => {
    const p = made();
    const [a, b] = [addPage(p), addPage(p)];
    const one = addAsset(p, { name: "one", data: "data:image/png;base64,AAAA", w: 10, h: 10 } as never);
    const two = addAsset(p, { name: "two", data: "data:image/png;base64,BBBB", w: 10, h: 10 } as never);
    addImage(p, a.id, one, [40, 40]);
    addImage(p, b.id, two, [40, 40]);
    deletePage(p, a.id);
    expect(Object.keys(p.assets ?? {})).toContain(two);
    expect(Object.keys(p.assets ?? {})).not.toContain(one);
  });
  test("a sheet's copy deleted leaves the first's as they were", () => {
    const p = made();
    const pg = p.pages.find((x) => !x.surface && x.elements.some((e) => e.symbol === "coil"))!;
    const was = JSON.stringify(parts(p).map((e) => [e.id, e.links]));
    const copy = duplicatePage(p, pg.id, []);
    deletePage(p, copy.id);
    expect(JSON.stringify(parts(p).map((e) => [e.id, e.links]))).toBe(was);
  });
});

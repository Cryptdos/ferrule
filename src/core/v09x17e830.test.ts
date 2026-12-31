import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildCp01 } from "../bench/cp01";
import type { Project } from "./model";
import { viewsOf } from "./modules";
import { addSpareSlot, updateController } from "./controllers";
import { addPage, deletePage, moveElements, movePage, syncPlantViews, titleModuleViews, updateProjectDevice } from "./ops";

// E830: a module's views print what's kept elsewhere: where its others are, its place on the rail, its controller and its
// device's part, *A16-7 (17-7) · Module 3 · UIO-16 · part of A15-21, …*. A sheet put in, a view moved, a spare slot added or a
// part number typed left them as they'd been, so the drawing sent you to the wrong sheet until its plant was next edited
// (found 31 Dec 2026, clicking about).

const text = JSON.stringify(buildCp01(null).project);
const made = () => JSON.parse(text) as Project;
const titles = (p: Project) => p.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "plant-view" && e.params.ptitle).map((e) => [e.id, e.params.ptitle]));
/** Every module view's title as it would be worked out now. */
const right = (p: Project) => {
  const q = JSON.parse(JSON.stringify(p)) as Project;
  syncPlantViews(q);
  return titles(q);
};

describe("a module view's title, the sheets numbered again", () => {
  test("a sheet put in before them", () => {
    const p = made();
    const was = titles(p);
    addPage(p, "New", p.pages[1]!.id);
    expect(titles(p)).toEqual(right(p));
    expect(titles(p)).not.toEqual(was);
    // The places it names are its module's other views', by the sheets' numbers now.
    const it = p.plant.find((x) => x.module && viewsOf(p, x.id).length > 1)!;
    const [a, b] = viewsOf(p, it.id);
    expect(String(a!.el.params.ptitle)).toContain(b!.address);
  });
  test("one taken out, and one moved", () => {
    const p = made();
    deletePage(p, p.pages[1]!.id);
    expect(titles(p)).toEqual(right(p));
    const at = p.pages.findIndex((pg) => pg.elements.some((e) => e.symbol === "plant-view" && e.params.ptitle));
    movePage(p, p.pages[at]!.id, 1);
    expect(titles(p)).toEqual(right(p));
  });
  test("a view moved, a spare slot put in before it, its controller described, its device's part typed", () => {
    const acts: ((p: Project) => void)[] = [
      (p) => {
        const it = p.plant.find((x) => x.module && viewsOf(p, x.id).length > 1)!;
        const v = viewsOf(p, it.id)[1]!;
        moveElements(p, v.page.id, [v.el.id], [9, 0]);
      },
      (p) => void addSpareSlot(p, p.controllers![0]!.id, 0),
      (p) => updateController(p, p.controllers![0]!.id, { description: "Roof plant" }),
      (p) => updateProjectDevice(p, p.plant.find((x) => x.module && x.device && viewsOf(p, x.id).length)!.device!, { maker: "Maker", part: "XX-9" }),
    ];
    for (const act of acts) {
      const p = made();
      const was = titles(p);
      act(p);
      titleModuleViews(p);
      expect(titles(p)).toEqual(right(p));
      expect(titles(p)).not.toEqual(was);
    }
  });
  test("done after every change, the editor's and a tool's", () => {
    const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
    expect(src("../web/editor.svelte.ts")).toContain("titleModuleViews(draft);");
    expect(src("../server/mcp-tools.ts")).toContain("op.titleModuleViews(p);");
  });
  test("a sheet added at the end changes none", () => {
    const p = made();
    const was = titles(p);
    addPage(p, "New");
    expect(titles(p)).toEqual(was);
  });
});

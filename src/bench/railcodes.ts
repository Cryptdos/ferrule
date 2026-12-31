/**
 * The examples' rails under a section's title, their colours slid clear of it (v0.9 E854), as they'd be by hand: the top
 * rail's, and those of the rails under it that start where it does, so they stay in a column.
 */
import { codeOverlaps } from "../core/checks";
import { resolveFields } from "../core/fields";
import type { Element, Project } from "../core/model";
import { updateElement } from "../core/ops";
import { codeRects, isBar, localGeometry, sectionTitle } from "../core/symbols";
import { elementTexts } from "../core/tags";

export function slideCodesClear(p: Project): void {
  const left = (e: Element) => codeRects(e, localGeometry(e, elementTexts(e, p))).find((c) => c.end === "left")?.r;
  for (const page of p.pages) {
    const under = codeOverlaps(p, [page]).filter((f) => f.message.includes("its section's title"));
    for (const { ids } of under) {
      const top = page.elements.find((e) => e.id === ids![0])!;
      const bars = page.elements.filter((e) => isBar(e) && e.pos[0] === top.pos[0] && left(e)).sort((a, b) => a.pos[1] - b.pos[1]);
      const stack: Element[] = [];
      for (const e of bars) if (e.pos[1] >= top.pos[1] && (!stack.length || e.pos[1] - stack.at(-1)!.pos[1] <= 3)) stack.push(e);
      const x = left(top)!.x;
      const title = page.sections.map((s) => sectionTitle(s.rect, resolveFields(s.label, p, { page })).r).find((r) => x < r.x + r.w && x >= r.x)!;
      const put = (rails: Element[], at: number | null) => rails.forEach((e) => updateElement(p, page.id, e.id, { codeAt: { end: "left", at } }));
      const from = Math.ceil((title.x + title.w + 0.6 - x) * 2) / 2;
      // Together, past the title and between what drops off them; the top one alone where there's nowhere they all can.
      const clear = (rails: Element[]) => {
        for (let at = from; at < from + 40; at += 0.5) {
          put(rails, at);
          if (!codeOverlaps(p, [page]).some((f) => rails.some((e) => e.id === f.ids![0]))) return true;
        }
        put(rails, null);
        return false;
      };
      if (!clear(stack)) clear([top]);
    }
  }
}

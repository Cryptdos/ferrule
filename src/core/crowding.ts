/**
 * A part's own words where the sheet leaves them no room (v0.9 E244): a loose terminal's number where the next
 * terminal is too near for it across, and a rating with a wire or a part in its way. Worked out from where things are
 * as they're drawn, never kept in the file, and never for what was put by hand.
 */
import { benchOf, localGeometry, textBounds, type GeometryText } from "./symbols";
import type { Element, Page } from "./model";
import { textUnits, type Rect, type Vec } from "./geometry";
import { textWidth } from "./textwidth";

type Texts = (el: Element) => GeometryText;

/** Loose terminals this far apart or nearer across are a row, turned together; a step of this much up or down is the same row. */
const ROW_GAP = 6;
const ROW_STEP = 4;
/** White kept between a number and what's beside it. */
const CLEAR = 0.15;

const moved = (v: Vec | undefined): boolean => !!v && !!(v[0] || v[1]);
const loose = (el: Element): boolean => el.symbol === "terminal" && el.params.onBlock !== true && !moved(el.labelAt);

/** Is a loose terminal's number written up the page? Where it, or any in its row, would run into the next across. */
export function numberUp(page: Page, el: Element, texts: Texts): boolean {
  if (!loose(el)) return false;
  const all = page.elements.filter(loose);
  const beside = (a: Element, b: Element) => Math.abs(a.pos[0] - b.pos[0]) <= ROW_GAP && Math.abs(a.pos[1] - b.pos[1]) <= ROW_STEP;
  // Its row: those beside it, and beside them.
  const row = new Set([el]);
  for (const a of row) for (const b of all) if (!row.has(b) && beside(a, b)) row.add(b);
  if (row.size < 2) return false;
  for (const a of row) {
    const ends = a.pos[0] + 0.6 + textWidth(texts(a).tag, textUnits("tag")) + CLEAR;
    for (const b of row) {
      if (b.pos[0] <= a.pos[0] || !beside(a, b)) continue;
      // The next one's circle and its wire, or its strip's name on its left.
      const strip = b.params.showStrip === true ? String(b.params.strip ?? "").trim() : "";
      if (ends > b.pos[0] - (strip ? 0.6 + textWidth(strip, textUnits("detail")) : 0.45)) return true;
    }
  }
  return false;
}

/**
 * Parts whose rating goes under their label where it has no room: those with both at their left and right. An
 * isolator's and a fuse's start under their tag since v0.9 E607, so a transformer's alone is moved here.
 */
const RATED = new Set(["transformer"]);

const over = (a: Rect, b: Rect): boolean => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const at = (r: Rect, el: Element): Rect => ({ x: el.pos[0] + r.x, y: el.pos[1] + r.y, w: r.w, h: r.h });

/** Does anything on a sheet sit in this box: another part's body or words, or a wire? */
function inTheWay(page: Page, el: Element, r: Rect, texts: Texts): boolean {
  for (const s of page.segments)
    for (let i = 1; i < s.points.length; i++) {
      const [a, b] = [s.points[i - 1]!, s.points[i]!];
      if (over(r, { x: Math.min(a[0], b[0]) - 0.05, y: Math.min(a[1], b[1]) - 0.05, w: Math.abs(a[0] - b[0]) + 0.1, h: Math.abs(a[1] - b[1]) + 0.1 })) return true;
    }
  for (const e of page.elements) {
    if (e === el || benchOf(e) !== "draft" || Math.abs(e.pos[0] - el.pos[0]) > 80 || Math.abs(e.pos[1] - el.pos[1]) > 60) continue;
    const g = localGeometry(e, texts(e));
    if (!g.terminals.length) continue;
    if (over(r, at(g.body, e))) return true;
    // Its tag and label; its own rating goes by what's round it, so it's left out.
    for (const p of g.prims) if (p.t === "text" && p.text && !p.rating && over(r, at(textBounds(p), e))) return true;
  }
  return false;
}

/** Does a rating go under its part's label on the left? Where it's in the way of something, and there it isn't. */
export function ratingAside(page: Page, el: Element, texts: Texts): boolean {
  if (!RATED.has(el.symbol) || moved(el.ratingAt)) return false;
  const own = texts(el);
  const box = (t: GeometryText): Rect | null => {
    const p = localGeometry(el, t).prims.find((q) => q.t === "text" && q.rating && q.text);
    return p?.t === "text" ? at(textBounds(p), el) : null;
  };
  const home = box(own);
  if (!home || !inTheWay(page, el, home, texts)) return false;
  const there = box({ ...own, aside: true });
  return !!there && !inTheWay(page, el, there, texts);
}

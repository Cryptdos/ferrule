/**
 * Which workbench a sheet opens in (v0.8 E322). The workbench changes by itself only when the kind of sheet does:
 * moving to a sheet of the same kind leaves it alone (Annotate included), and coming to a kind goes back to the
 * workbench last used on that kind in this session, else the one the kind opens in. Nothing here is kept in the file.
 * Simulate isn't one of them (v0.9 E204): it's on or off over whichever is open.
 */
export type Bench = "design" | "draft" | "annotate" | "ga";
/**
 * `layout`: a Layout sheet, annotated, with views and details of the panel (v0.9 E119). `surface`: one of the panel's,
 * on its canvas, where Panel works (*ga*, as it's held) and Annotate doesn't (v0.9 E100).
 */
export type SheetKind = "schematic" | "layout" | "surface";

export const sheetKind = (page: { ga?: unknown; surface?: unknown }): SheetKind => (page.surface ? "surface" : page.ga ? "layout" : "schematic");

const OPENS_IN: Record<SheetKind, Bench> = { schematic: "draft", layout: "annotate", surface: "ga" };
const WORKS_ON: Record<SheetKind, Bench[]> = {
  schematic: ["draft", "annotate"],
  layout: ["annotate"],
  surface: ["ga"],
};

/** Whether a workbench can be used on a kind of sheet. */
export const worksOn = (bench: Bench, kind: SheetKind): boolean => WORKS_ON[kind].includes(bench);

/**
 * The workbench to change to on arriving at a sheet, or null to leave it as it is. `from` is the kind of the sheet
 * left (null on first opening), `last` the workbench last used on each kind. While Simulate's on (`live`, v0.9 E204)
 * each kind has the one it opens in: a schematic sheet is never in Annotate.
 */
export function benchOnArrival(kind: SheetKind, from: SheetKind | null, bench: Bench, last: Partial<Record<SheetKind, Bench>>, live = false): Bench | null {
  if (bench === "design") return null;
  if (live) return OPENS_IN[kind] === bench ? null : OPENS_IN[kind];
  if (from === kind && worksOn(bench, kind)) return null;
  const back = last[kind];
  const to = back && worksOn(back, kind) ? back : worksOn(bench, kind) && from === null ? bench : OPENS_IN[kind];
  return to === bench ? null : to;
}

/** The workbenches in the bar's order, for Alt and 1 to 4 (v0.9 E77). Alt and 5 turns Simulate on and off (v0.9 E204); the sixth is Verify's, to come. */
export const BENCH_KEYS: Bench[] = ["design", "draft", "annotate", "ga"];
export const SIMULATE_KEY = 5;

/**
 * The sheet a workbench goes to when it's picked (v0.9 E77): no workbench is greyed (but Annotate while Simulate's on,
 * v0.9 E204), so one that doesn't work on the open sheet takes you to the last sheet worked on in it this session, else the nearest of a kind it works on by
 * number (the lower where two are as near). Null: stay on the open sheet. False: no sheet of a kind it works on.
 */
export function sheetForBench(
  bench: Bench,
  pages: { id: string; ga?: unknown; surface?: unknown }[],
  open: string,
  last: Partial<Record<Bench, string>>,
): string | null | false {
  if (bench === "design") return null;
  const at = pages.findIndex((p) => p.id === open);
  const here = pages[at];
  if (!here || worksOn(bench, sheetKind(here))) return null;
  const back = last[bench] ? pages.find((p) => p.id === last[bench]) : undefined;
  if (back && worksOn(bench, sheetKind(back))) return back.id;
  let best: { id: string; d: number } | null = null;
  pages.forEach((p, i) => {
    if (!worksOn(bench, sheetKind(p))) return;
    const d = Math.abs(i - at);
    if (!best || d < best.d || (d === best.d && i < at)) best = { id: p.id, d };
  });
  return best ? (best as { id: string }).id : false;
}

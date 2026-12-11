/**
 * Which workbench a sheet opens in (v0.8 E322). The workbench changes by itself only when the kind of sheet does:
 * moving to a sheet of the same kind leaves it alone (Annotate included), and coming to a kind goes back to the
 * workbench last used on that kind in this session, else the one the kind opens in. Simulate is a session over the
 * whole panel, so it stays wherever it's going. Nothing here is kept in the file.
 */
export type Bench = "design" | "draft" | "annotate" | "ga" | "simulate";
export type SheetKind = "schematic" | "ga" | "spare";

export const sheetKind = (page: { ga?: unknown; spare?: unknown }): SheetKind => (page.ga ? "ga" : page.spare ? "spare" : "schematic");

const OPENS_IN: Record<SheetKind, Bench> = { schematic: "draft", ga: "ga", spare: "annotate" };
const WORKS_ON: Record<SheetKind, Bench[]> = {
  schematic: ["draft", "annotate", "simulate"],
  ga: ["ga", "annotate", "simulate"],
  spare: ["annotate", "simulate"],
};

/** Whether a workbench can be used on a kind of sheet. */
export const worksOn = (bench: Bench, kind: SheetKind): boolean => WORKS_ON[kind].includes(bench);

/**
 * The workbench to change to on arriving at a sheet, or null to leave it as it is. `from` is the kind of the sheet
 * left (null on first opening), `last` the workbench last used on each kind.
 */
export function benchOnArrival(kind: SheetKind, from: SheetKind | null, bench: Bench, last: Partial<Record<SheetKind, Bench>>): Bench | null {
  if (bench === "design" || bench === "simulate") return null;
  if (from === kind && worksOn(bench, kind)) return null;
  const back = last[kind];
  const to = back && worksOn(back, kind) ? back : worksOn(bench, kind) && from === null ? bench : OPENS_IN[kind];
  return to === bench ? null : to;
}

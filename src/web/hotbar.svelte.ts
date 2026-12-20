/**
 * A part or tool being dragged (v0.9 E76): from its workbench's list onto the hotbar or, for Draft's and Annotate's
 * parts, onto the sheet; or from a square of the bar, to another square or off the bar to clear it. Held here, as a
 * drag's own data can't be read until it's dropped.
 */
import type { KeyBench } from "./partkeys";

export interface HotDrag {
  bench: KeyBench;
  key: string;
  from: "list" | "bar";
  /** One use of it, where it was found by one (v0.9 E229): dropped on the sheet, it's placed as that. */
  params?: Record<string, string>;
  /** The square it's dragged from. */
  slot?: number;
}

export const hot: { drag: HotDrag | null } = $state({ drag: null });

/** Start dragging a part: what's dragged, for the bar and the sheet to read. */
export function startDrag(e: DragEvent, d: HotDrag): void {
  hot.drag = d;
  if (!e.dataTransfer) return;
  e.dataTransfer.setData("text/plain", d.key);
  e.dataTransfer.effectAllowed = d.from === "list" ? "copy" : "move";
}

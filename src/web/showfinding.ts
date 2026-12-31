/** Going to what a finding of Check's is about (v0.9 E519): the same from Check's own ↗ and from a dot's (30 Dec 2026, 13:27). */
import type { Finding } from "../core/checks";
import type { Editor } from "./editor.svelte";

/** Whether there's anywhere to go. */
export const canShow = (f: Finding): boolean => !!(f.expectation || f.devices || f.strip || f.design || f.ids.length);

export function showFinding(editor: Editor, f: Finding): void {
  const design = editor.mode === "design";
  if (f.expectation) return void ((editor.expectationPick = f.expectation), (editor.open.expectations = true));
  if (f.devices) return void editor.showDevice(f.devices);
  if (f.strip) return void editor.openStrips(f.strip.page, f.strip.rail, f.strip.strip);
  // In Design it's the plant's row, but one that's put right on the drawing is gone to there (30 Dec 2026, 13:47).
  if (f.design && ((design && !f.onSheet) || !f.ids.length)) {
    const { plant, point } = f.design;
    const it = editor.project.plant.find((p) => p.id === plant);
    editor.mode = "design";
    // A point on a channel is shown where it's looked at from: Controller's panel has its set-up too.
    const on = !!it?.points?.find((q) => q.name === point)?.channel;
    if (it?.module || (on && editor.designView === "controller")) editor.designView = "controller";
    else ((editor.designView = "equipment"), (editor.equipList = "plant"));
    return void (editor.designPick = { plant: [plant], ...(point ? { point } : {}) });
  }
  if (f.ids.length) editor.goToAll(f.step ? [f.ids[0]!] : f.ids);
}

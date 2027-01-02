/** Going to what a finding of Check's is about (v0.9 E519): the same from Check's own ↗ and from a dot's (30 Dec 2026, 13:27). */
import type { Finding } from "../core/checks";
import type { Editor } from "./editor.svelte";

export function showFinding(editor: Editor, f: Finding): void {
  const design = editor.mode === "design";
  // The logic's (v0.9 E864): its line, in *Logic* beside its sheet.
  if (f.logic !== undefined) {
    if (f.pageId && (design || f.pageId !== editor.pageId)) editor.goToSheet(f.pageId);
    return editor.openLogic(f.logic);
  }
  if (f.devices) return void editor.showDevice(f.devices);
  if (f.inDevices) return editor.openDevices(f.inDevices);
  // One that counts what's still open is shown where it's put right (v0.9 E929).
  if (f.opens === "place") return editor.placeParts();
  if (f.opens === "controller") return void ((editor.mode = "design"), (editor.designView = "controller"));
  if (f.opens) return editor.openWindow(f.opens);
  if (f.strip) return void editor.openStrips(f.strip.page, f.strip.rail, f.strip.strip);
  // In Design it's the plant's row, but one that's put right on the drawing is gone to there (30 Dec 2026, 13:47).
  if (f.design && ((design && !f.onSheet) || !f.ids.length)) {
    const { plant, point } = f.design;
    const it = editor.project.plant.find((p) => p.id === plant);
    // A point on a channel is shown where it's looked at from: Controller's panel has its set-up too.
    if (it?.points?.find((q) => q.name === point)?.channel && editor.designView === "controller") return void ((editor.mode = "design"), (editor.designPick = { plant: [plant], point: point! }));
    return editor.goToPlant(plant, point);
  }
  if (f.ids.length) editor.goToAll(f.step ? [f.ids[0]!] : f.ids);
}

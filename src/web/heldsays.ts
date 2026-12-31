/**
 * What a plant's device has the say of, tried on the plant (ruled 30 Dec 2026, 12:37): whose it is, on how many, and the two
 * ways on. Said the same by the grid's cells, the panel's lines and the terminals' grids.
 */
import type { PlantItem } from "../core/model";
import type { ProjectDevice } from "../core/devices";
import { setDevices } from "../core/ops";
import type { Editor } from "./editor.svelte";

export const onHowMany = (editor: Editor, dev: ProjectDevice): number => editor.project.plant.filter((p) => p.device === dev.id).length;
export function dropDevice(editor: Editor, ids: string[], name: string): void {
  if (editor.apply((p) => void setDevices(p, ids.map((id) => `plant:${id}`), null))) editor.flash(`${name} dropped: ${ids.length === 1 ? "its points and terminals are its own" : `the points and terminals of these ${ids.length} are their own`} to change now`, { label: "Undo", run: () => editor.undo() }, { timed: true });
}
export function heldSays(editor: Editor, plant: PlantItem, dev: ProjectDevice): { says: string; acts: { label: string; title: string; run: () => void }[] } {
  const n = onHowMany(editor, dev);
  return {
    says: `${dev.name}'s, ${n === 1 ? "this one's device" : `the device of ${n} plant`}.`,
    acts: [
      { label: "Change it on the device", title: n === 1 ? "In the Devices window" : `In the Devices window: all ${n} follow`, run: () => editor.goToDevice(dev.id) },
      { label: "Drop the device here", title: "This one keeps what it has, its own to change", run: () => dropDevice(editor, [plant.id], dev.name) },
    ],
  };
}
/** A point more asked for, and which there are is its device's say. */
export function noMore(editor: Editor, dev: ProjectDevice): void {
  editor.flash(`Its points are ${dev.name}'s, those it doesn't use dashed beside them: add one on the device, or drop the device here`, { label: "Go to the device", run: () => editor.goToDevice(dev.id) }, { timed: true });
}

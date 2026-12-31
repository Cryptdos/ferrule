/**
 * *New…*, wherever it's pressed (v0.9 E225): a device made from the part as it's drawn, given to it (or to all those
 * picked), and opened in the Devices window with its name ready to type over. And what a part is offered, read alike by
 * its *Device* box in Draft and Design's *Device* step: the project's devices and the library's of its kind.
 */
import { makeDeviceFor } from "../core/devicefrom";
import { suitsKind, type DeviceEntry, type ProjectDevice } from "../core/devices";
import type { Element, Project } from "../core/model";
import { deviceKeySuits, setDevices, tookAllText, useLibraryDevice, type TookTerminals } from "../core/ops";
import type { Editor } from "./editor.svelte";

/** A device offered: the project's, or the library's, which comes into the project as it's given. */
export interface Offer {
  id: string;
  d: Partial<ProjectDevice> & { name: string };
  lib: boolean;
}

/** The devices of a kind, the project's then the library's it hasn't got. */
export function offersOf(project: Project, library: readonly DeviceEntry[], kind: string): Offer[] {
  const mine = project.devices ?? [];
  return [
    ...mine.filter((d) => !kind || suitsKind(d, kind)).map((d) => ({ id: d.id, d, lib: false })),
    ...library.filter((e) => (!kind || e.kind === kind) && !mine.some((d) => d.serial && d.serial === e.serial)).map((e) => ({ id: e.id, d: e as Partial<ProjectDevice> & { name: string }, lib: true })),
  ];
}

/** What a part on the sheet is to the devices (`el:`, or its plant's or module's `plant:`), or none where it takes none of its own. */
export function deviceKeyOf(project: Project, el: Element): string | null {
  if (el.symbol === "plant-view") return project.plant.some((p) => p.id === el.params.plant) ? `plant:${String(el.params.plant)}` : null;
  // A strip's terminals are given theirs in its window (v0.8 E316).
  return el.symbol !== "terminal" && deviceKeySuits(project, `el:${el.id}`) ? `el:${el.id}` : null;
}

/** Give some parts a device offered, or none. */
export const giveOffer = (editor: Editor, keys: string[], offer: Offer | null, library: (id: string) => DeviceEntry | undefined): void => giveOffers(editor, [{ keys, offer }], library);
/** Several given at once, each its own parts, with what else goes with them (`also`): one undo (E815). */
export function giveOffers(editor: Editor, gives: { keys: string[]; offer: Offer | null }[], library: (id: string) => DeviceEntry | undefined, also?: (p: Project) => void): void {
  const took: TookTerminals[] = [];
  editor.apply((p) => {
    also?.(p);
    for (const { keys, offer } of gives) took.push(...setDevices(p, keys, offer && (offer.lib ? useLibraryDevice(p, library(offer.id)!).id : offer.id)));
  });
  if (took.length) editor.flash(tookAllText(took));
}

/**
 * *New…* for some parts: made from the first, given to them all, and open to be named. Plant given it take its
 * terminals (v0.8 E267), said as What they share's *Device* says it (v0.9 E389).
 */
export function newDevice(editor: Editor, keys: string[]): string {
  let id = "";
  let took: TookTerminals[] = [];
  if (editor.apply((p) => void ({ id, took } = makeDeviceFor(p, keys))) && id) {
    editor.nameDevice(id);
    if (took.length) editor.flash(tookAllText(took));
  }
  return id;
}

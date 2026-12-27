/**
 * Ctrl+C and Ctrl+V (v0.9 E230), on the page's own copy and paste events, so whichever was copied last is what's
 * pasted, parts or a picture, and it works over plain http. What's copied is held here as it stood; the clipboard
 * says only which that is, so a copy from another project, or before the page was loaded again, isn't taken for it.
 */
import { clipOf, leftOutText, pasteClip, type Clip } from "../core/copy";
import { duplicable } from "../core/ga";
import { clone, type Element, type GaItem, type Page, type PlantItem, type Project } from "../core/model";
import { pasteGaItems } from "../core/ops";
import { benchOf } from "../core/symbols";

const CLIP_TYPE = "application/x-ferrule-parts";

interface Held {
  key: string;
  project: string;
  clip?: Clip;
  items?: GaItem[];
  /** How many of it are on each sheet, the ones copied among them: a paste beside those steps on from them. */
  on: Map<string, number>;
}
let held: Held | null = null;

/** What of the editor copying reads and does. */
interface CopyEditor {
  mode: string;
  simulating: boolean;
  onLayout: boolean;
  project: Project;
  page: Page;
  pageId: string;
  gaSelectionPage: Page;
  selection: string[];
  selectedElements: Element[];
  selectedSegments: { id: string }[];
  apply(fn: (p: Project) => void): boolean;
  flash(text: string): void;
}

interface ClipData {
  setData(type: string, v: string): void;
  getData(type: string): string;
}

/** Ctrl+C: what's picked, in Draft, Annotate or Panel. False where there's nothing of the drawing's to copy. */
export function copyPicked(editor: CopyEditor, data: ClipData): boolean {
  if (editor.mode === "design") return false;
  const take = (h: Omit<Held, "key" | "project" | "on">, page: string, text: string): true => {
    const key = crypto.randomUUID?.() ?? String(Math.random());
    held = { ...h, key, project: editor.project.id, on: new Map([[page, 1]]) };
    data.setData(CLIP_TYPE, key);
    data.setData("text/plain", text);
    return true;
  };
  if (editor.onLayout) {
    const page = editor.gaSelectionPage;
    const picked = (page.gaItems ?? []).filter((i) => editor.selection.includes(i.id));
    const items = picked.filter(duplicable);
    if (picked.length && !items.length) editor.flash(notCopied(picked));
    return items.length ? take({ items: clone(items) }, page.id, `${items.length} on ${page.title}`) : false;
  }
  const ids = editor.selectedElements.map((e) => e.id);
  if (!ids.length) {
    if (editor.selectedSegments.length) editor.flash("A wire's copied with the parts at its ends: pick them too");
    return false;
  }
  const clip = clipOf(editor.project, editor.page, ids);
  return take({ clip }, editor.pageId, editor.selectedElements.flatMap((e) => e.tag || []).join(", ") || `${ids.length} part${ids.length === 1 ? "" : "s"}`);
}

/** Why an item of a layout's isn't copied (v0.8 E191). */
export const notCopied = (left: readonly GaItem[]): string =>
  left.some((i) => i.kind === "device")
    ? `${left.length === 1 ? "A device is" : "Devices are"} placed once: rails, trunking, label plates, dimensions and earth bars are copied`
    : "A detail and its frame aren't copied: draw another with the Detail tool";

/** Is what's on the clipboard something copied from a drawing here? */
export const hasParts = (data: ClipData): boolean => !!data.getData(CLIP_TYPE);

/**
 * The sheet menu's *Paste* (v0.9 E497): what was copied on a drawing here last, as Ctrl+V pastes it; a menu can't read the
 * clipboard, so it's the copy held here, nothing from outside the page.
 */
export function pasteHeld(editor: CopyEditor): void {
  if (!held || held.project !== editor.project.id) return editor.flash("Nothing's been copied here yet: pick something and copy it (Ctrl+C)");
  const key = held.key;
  pasteParts(editor, { setData: () => {}, getData: (t) => (t === CLIP_TYPE ? key : "") });
}

/** Ctrl+V of it: on the open sheet, where it stood; beside what's there already, a step on. What can't be pasted says why. */
export function pasteParts(editor: CopyEditor, data: ClipData): void {
  const key = data.getData(CLIP_TYPE);
  const h = held;
  if (editor.mode === "design") return;
  if (!h || h.key !== key || h.project !== editor.project.id) return editor.flash("It was copied in another project, or before this page was opened: copy it again here. A template carries a drawing between projects");
  if (editor.simulating) return editor.flash("Nothing's pasted while Simulate's on: turn it off first");
  const pageId = editor.pageId;
  const n = h.on.get(pageId) ?? 0;
  let ids: string[] = [];
  const left: PlantItem[] = [];
  const ok = editor.apply((p) => {
    if (h.items) ids = pasteGaItems(p, pageId, h.items, [5 * n, 5 * n]);
    else {
      const r = pasteClip(p, pageId, h.clip!, [4 * n, 0]);
      ids = r.ids;
      left.push(...r.left);
    }
  });
  if (!ok) return;
  if (left.length) editor.flash(leftOutText(editor.project, left, ids.length > 0));
  if (!ids.length) return;
  h.on.set(pageId, n + 1);
  // Picked where they can be moved: parts in Draft, annotations in Annotate.
  if (h.clip) {
    const benches = new Set(h.clip.elements.map(benchOf));
    if (editor.mode === "annotate" && benches.has("draft")) editor.mode = "draft";
    else if (editor.mode === "draft" && !benches.has("draft")) editor.mode = "annotate";
  }
  editor.selection = ids;
}

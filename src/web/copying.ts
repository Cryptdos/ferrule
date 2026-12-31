/**
 * Ctrl+C and Ctrl+V (v0.9 E230), on the page's own copy and paste events, so whichever was copied last is what's
 * pasted, parts or a picture, and it works over plain http. What's copied is held here as it stood; the clipboard
 * says only which that is, so a copy from another project, or before the page was loaded again, isn't taken for it.
 *
 * Ctrl+X (v0.9 E756) holds the parts themselves: drawn faint where they stand till they're pasted on another sheet, which
 * moves them there with their wiring as it was. Nothing's taken off a sheet by the cut, so Esc, or copying something else,
 * lets go of it with nothing changed.
 */
import { clipOf, leftOutText, movedText, moveParts, pasteClip, type Clip, type Moved } from "../core/copy";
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
  /** Cut, not copied: where from, and which parts. */
  cut?: { page: string; ids: string[] };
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
  cut: { page: string; ids: ReadonlySet<string> } | null;
  apply(fn: (p: Project) => void): boolean;
  undo(): void;
  flash(text: string, action?: { label: string; run: () => void }): void;
}

interface ClipData {
  setData(type: string, v: string): void;
  getData(type: string): string;
}

/** The menu's *Cut*: the page's own copy, which a page may always make, taken as a cut. */
let asCut = false;
export function cutBy(copy: () => void): void {
  asCut = true;
  try {
    copy();
  } finally {
    asCut = false;
  }
}
/** Ctrl+C, or Ctrl+X: what's picked, in Draft, Annotate or Panel. False where there's nothing of the drawing's to take. */
export function copyPicked(editor: CopyEditor, data: ClipData, cut = asCut): boolean {
  if (editor.mode === "design") return false;
  const take = (h: Omit<Held, "key" | "project" | "on">, page: string, text: string): true => {
    const key = crypto.randomUUID?.() ?? String(Math.random());
    held = { ...h, key, project: editor.project.id, on: new Map([[page, 1]]) };
    editor.cut = h.cut ? { page: h.cut.page, ids: new Set(h.cut.ids) } : null;
    data.setData(CLIP_TYPE, key);
    data.setData("text/plain", text);
    return true;
  };
  if (cut && editor.simulating) return editor.flash("Nothing's cut while Simulate's on: turn it off first"), true;
  if (cut && editor.onLayout) return editor.flash("Cut is for a sheet's parts: on a layout, copy it (Ctrl+C) and delete the one it's from"), true;
  if (editor.onLayout) {
    const page = editor.gaSelectionPage;
    const picked = (page.gaItems ?? []).filter((i) => editor.selection.includes(i.id));
    const items = picked.filter(duplicable);
    if (picked.length && !items.length) editor.flash(notCopied(picked));
    return items.length ? take({ items: clone(items) }, page.id, `${items.length} on ${page.title}`) : false;
  }
  const ids = editor.selectedElements.map((e) => e.id);
  if (!ids.length) {
    if (editor.selectedSegments.length) editor.flash(`A wire's ${cut ? "cut" : "copied"} with the parts at its ends: pick them too`);
    return false;
  }
  const clip = clipOf(editor.project, editor.page, ids);
  const many = `${ids.length} part${ids.length === 1 ? "" : "s"}`;
  // Its tees too, so they and the wires between are faint with it.
  if (cut) editor.flash(`${many} cut: open the sheet ${ids.length === 1 ? "it's" : "they're"} to go on and paste (Ctrl+V). Esc leaves ${ids.length === 1 ? "it" : "them"} where ${ids.length === 1 ? "it is" : "they are"}`);
  return take({ clip, ...(cut ? { cut: { page: editor.pageId, ids: clip.elements.map((e) => e.id) } } : {}) }, editor.pageId, editor.selectedElements.flatMap((e) => e.tag || []).join(", ") || many);
}

/** Esc after a cut: let go of, nothing moved. False where there's none. */
export function letGoOfCut(editor: Pick<CopyEditor, "cut">): boolean {
  if (!editor.cut) return false;
  editor.cut = null;
  if (held?.cut) held = null;
  return true;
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
  if (!held || held.project !== editor.project.id) return editor.flash("Nothing's been cut or copied here yet: pick something and copy it (Ctrl+C) or cut it (Ctrl+X)");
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
  if (h.cut) {
    let m: Moved | null = null;
    const from = editor.project.pages.find((p) => p.id === h.cut!.page);
    if (!editor.apply((p) => void (m = moveParts(p, h.cut!.page, pageId, h.cut!.ids))) || !m) return;
    const { ids } = m as Moved;
    editor.cut = null;
    // Pasted once, it's moved: pasted again, it's a copy, as Ctrl+C's is.
    held = { ...h, clip: clipOf(editor.project, editor.page, ids), cut: undefined, on: new Map([[pageId, 1]]) };
    toBench(editor, h.clip!);
    editor.selection = ids;
    return editor.flash(movedText(m, from!), { label: "Undo", run: () => editor.undo() });
  }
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
  if (h.clip) toBench(editor, h.clip);
  editor.selection = ids;
}
/** Picked where they can be moved: parts in Draft, annotations in Annotate. */
function toBench(editor: CopyEditor, clip: Clip): void {
  const benches = new Set(clip.elements.map(benchOf));
  if (editor.mode === "annotate" && benches.has("draft")) editor.mode = "draft";
  else if (editor.mode === "draft" && !benches.has("draft")) editor.mode = "annotate";
}

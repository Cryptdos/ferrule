/**
 * A field whose edit is refused goes back to what the project holds (v0.8
 * E32). A refused edit leaves the project as it was (`Editor.apply`), so
 * nothing tells the field to redraw, and it went on showing what was typed.
 * One listener for every field in the application: the value a field had
 * when it was entered is what the project holds, so a change that's refused
 * puts it back, as the message is shown.
 */
import type { Editor } from "./editor.svelte";

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const isField = (t: EventTarget | null): t is Field => t instanceof HTMLInputElement || t instanceof HTMLSelectElement || t instanceof HTMLTextAreaElement;

export function putBackRefused(editor: Editor, root: Document = document): () => void {
  const held = new WeakMap<Field, string>();
  const enter = (e: Event) => {
    if (isField(e.target)) held.set(e.target, e.target.value);
  };
  const change = (e: Event) => {
    const el = e.target;
    if (!isField(el)) return;
    const before = editor.refusals;
    const was = held.get(el);
    // The change handlers run after this (capture phase, at the document); look once they have.
    setTimeout(() => {
      if (editor.refusals === before) {
        held.set(el, el.value);
        return;
      }
      if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio")) el.checked = !el.checked;
      else if (was !== undefined) el.value = was;
    });
  };
  root.addEventListener("focusin", enter, true);
  root.addEventListener("change", change, true);
  return () => {
    root.removeEventListener("focusin", enter, true);
    root.removeEventListener("change", change, true);
  };
}

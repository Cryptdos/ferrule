/** The mouse and the keys taken while *Opening…* is up (v0.9 E210, `opening.svelte.ts`). */

/** What's taken while it's up. */
const TAKEN = ["keydown", "keypress", "keyup", "pointerdown", "pointerup", "pointermove", "mousedown", "mouseup", "click", "dblclick", "auxclick", "contextmenu", "wheel", "beforeinput", "paste", "cut", "copy", "dragenter", "dragover", "drop", "submit"];

/** Put on the window as the page starts (main.ts), so ahead of every other listener there. */
export function takeInput(on: Pick<Window, "addEventListener">, up: () => boolean): void {
  for (const type of TAKEN)
    on.addEventListener(
      type,
      (e: Event) => {
        if (!up()) return;
        e.stopImmediatePropagation();
        // The browser's own function keys (reload) are still its own.
        if (!/^F\d+$/.test((e as KeyboardEvent).key ?? "")) e.preventDefault();
      },
      { capture: true, passive: false },
    );
}

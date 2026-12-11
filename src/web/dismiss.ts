/**
 * A menu Ferrule draws itself closes the three ways people expect of a drop-down (v0.8 E304): a pointer
 * pressed anywhere outside it (its own button included in `node`), Escape, and a pick (each item closes it).
 * Put `use:dismiss={close}` on the element that holds both the button and the menu; `close` is called only
 * while `isOpen()` says it's open, so a closed menu never takes the key or the click.
 */
export function dismiss(node: HTMLElement, opts: { isOpen: () => boolean; close: () => void }) {
  let o = opts;
  const down = (e: PointerEvent) => {
    if (o.isOpen() && !node.contains(e.target as Node)) o.close();
  };
  const key = (e: KeyboardEvent) => {
    if (o.isOpen() && e.key === "Escape") o.close();
  };
  window.addEventListener("pointerdown", down, true);
  window.addEventListener("keydown", key);
  return {
    update(next: typeof opts) {
      o = next;
    },
    destroy() {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("keydown", key);
    },
  };
}

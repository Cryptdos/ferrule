/**
 * A menu Ferrule draws itself closes the three ways people expect of a drop-down (v0.8 E304): a pointer
 * pressed anywhere outside it (its own button included in `node`), Escape, and a pick (each item closes it).
 * Put `use:dismiss={close}` on the element that holds both the button and the menu; `close` is called only
 * while `isOpen()` says it's open, so a closed menu never takes the key or the click.
 */
export function dismiss(node: HTMLElement, opts: { isOpen: () => boolean; close: () => void; also?: () => (HTMLElement | undefined)[] }) {
  let o = opts;
  const down = (e: PointerEvent) => {
    // `also`: a list drawn elsewhere in the page (v0.8 E348's colour lists, put on the body) counts as inside.
    const t = e.target as Node;
    if (o.isOpen() && !node.contains(t) && !(o.also?.() ?? []).some((x) => x?.contains(t))) o.close();
  };
  const key = (e: KeyboardEvent) => {
    if (!o.isOpen() || e.key !== "Escape") return;
    // Taken by the menu alone (v0.9 E225): what's picked on the sheet, or the window it's in, stays as it was.
    e.stopPropagation();
    o.close();
  };
  window.addEventListener("pointerdown", down, true);
  window.addEventListener("keydown", key, true);
  return {
    update(next: typeof opts) {
      o = next;
    },
    destroy() {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("keydown", key, true);
    },
  };
}

/**
 * A picture zoomed with the wheel and moved with a drag, as a sheet is: the one way, for every window that has one (v0.9
 * E624 and E648, the network's concept and draft; E903, the Terminals window's rail, held once for both since). The
 * picture's in a box that scrolls; a zoom is its owner's, and what moves the picture is the box's scroll.
 */
import { tick } from "svelte";

/** One turn of the wheel: in by this, or out. */
const STEP = 1.1;

/**
 * To a zoom, what's at `x`, `y` on screen kept there. Measured on `body`, what's drawn in `box`, the room round it being the
 * same at any zoom; `set` is its owner's, and the picture's drawn again before it's moved.
 */
export function keepAbout(box: HTMLElement | null, body: Element | null | undefined, old: number, next: number, set: () => void, x: number, y: number): void {
  if (!box || !body || Math.abs(next - old) < 1e-9) return void set();
  const was = body.getBoundingClientRect();
  set();
  void tick().then(() => {
    const q = body.getBoundingClientRect();
    box.scrollLeft += q.left + ((x - was.left) * next) / old - x;
    box.scrollTop += q.top + ((y - was.top) * next) / old - y;
  });
}

/** The wheel zooms about the pointer: `by` is given how much, in or out, and where; over what's in `leave` it's that's. */
export function wheelZoom(node: HTMLElement, o: { by: (times: number, x: number, y: number) => void; leave?: string }) {
  const on = (e: WheelEvent) => {
    if (o.leave && (e.target as HTMLElement).closest(o.leave)) return;
    if (!e.deltaY) return;
    e.preventDefault();
    o.by(e.deltaY < 0 ? STEP : 1 / STEP, e.clientX, e.clientY);
  };
  node.addEventListener("wheel", on, { passive: false });
  return { destroy: () => node.removeEventListener("wheel", on) };
}

/**
 * The picture moved with a drag: the left button held and moved, or the middle, or Space with the left, its scroll
 * following the pointer. A press that moves under 4 px still picks; a drag picks nothing as it's let go. `leave` is never
 * dragged by; what's in `own` has the left button to itself, till Space is held. A grab cursor (`canmove`) only where
 * there's somewhere to move it to, and `panning` as it's moved.
 */
export function dragPan(node: HTMLElement, o: { space: () => boolean; leave?: string; own?: string }) {
  let start: { x: number; y: number; l: number; t: number; id: number } | null = null;
  let moved = false;
  const down = (e: PointerEvent) => {
    if (e.button !== 0 && e.button !== 1) return;
    const t = e.target as HTMLElement;
    if (o.leave && t.closest(o.leave)) return;
    if (!o.space() && e.button === 0 && o.own && t.closest(o.own)) return;
    if (e.button === 1 || o.space()) e.preventDefault();
    start = { x: e.clientX, y: e.clientY, l: node.scrollLeft, t: node.scrollTop, id: e.pointerId };
    moved = false;
  };
  const move = (e: PointerEvent) => {
    if (!start) return void node.classList.toggle("canmove", node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1);
    if (e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    if (!moved) {
      moved = true;
      node.setPointerCapture(e.pointerId);
      node.classList.add("panning");
    }
    node.scrollLeft = start.l - dx;
    node.scrollTop = start.t - dy;
  };
  const up = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return;
    if (moved) {
      node.classList.remove("panning");
      try {
        node.releasePointerCapture(e.pointerId);
      } catch {
        /* already let go */
      }
      // A drag picks nothing as it's let go.
      const stop = (c: Event) => (c.stopPropagation(), c.preventDefault());
      node.addEventListener("click", stop, { capture: true, once: true });
      setTimeout(() => node.removeEventListener("click", stop, { capture: true }), 0);
    }
    start = null;
  };
  // With Space held what can be dragged by itself isn't: the picture is.
  const noDrag = (e: DragEvent) => {
    if (o.space()) e.preventDefault();
  };
  node.addEventListener("pointerdown", down);
  node.addEventListener("pointermove", move);
  node.addEventListener("pointerup", up);
  node.addEventListener("pointercancel", up);
  node.addEventListener("dragstart", noDrag, { capture: true });
  return {
    destroy() {
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", up);
      node.removeEventListener("pointercancel", up);
      node.removeEventListener("dragstart", noDrag, { capture: true });
    },
  };
}

/** Space, to move a picture by: not one typed in a box, or pressing a button. */
export function spaceHeld(e: KeyboardEvent): boolean {
  if (e.key !== " " && e.code !== "Space") return false;
  const t = e.target as HTMLElement | null;
  return !(t?.closest?.("input, textarea, select, [contenteditable='plaintext-only'], button") || t?.isContentEditable);
}

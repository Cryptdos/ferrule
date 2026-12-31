/**
 * A box being typed in isn't finished by going to another window (v0.9 E694, ruled 30 Dec 2026, 08:38: *alt + tab out to
 * another app mid setting up this tag keeps jumping automatically*): Enter, Tab or a press elsewhere in Ferrule finishes
 * it. The browser says a box is changed and left as its window goes, and entered as it's back; none of the three is
 * passed on, so what's typed stays with the cursor in it. A change it said then is said once the box is really left.
 */
const TYPED = new Set(["", "text", "search", "number", "email", "url", "tel"]);
interface Box {
  tagName?: string;
  type?: string;
  isContentEditable?: boolean;
  value?: string;
}
/** A box that's typed in: not a tick, a list or a slider, which are set as they're pressed. */
export const typedIn = (t: unknown): boolean => {
  const b = t as Box | null;
  return !!b && (b.tagName === "TEXTAREA" || !!b.isContentEditable || (b.tagName === "INPUT" && TYPED.has(b.type ?? "")));
};

type Said = Pick<Event, "type" | "target" | "stopImmediatePropagation"> & { key?: string };
/** What's heard ahead of every box, and what's done with it: `here`, whether Ferrule's window has the focus; `say`, a box's change said. */
export function awayRule(here: () => boolean, say: (box: EventTarget) => void): (e: Said) => void {
  /** The box Ferrule was left in, and what was in it when its change was kept back. */
  let box: EventTarget | null = null;
  let kept: { value?: string } | null = null;
  const finish = () => {
    const [b, k] = [box, kept];
    box = kept = null;
    if (b && k) say(b);
  };
  /** Typed in again since: the browser says its change itself, as Enter or Tab takes it. */
  const typedOn = () => !!kept && (box as Box | null)?.value !== kept.value;
  return (e) => {
    if (!typedIn(e.target)) return;
    if (e.type === "focus" || e.type === "focusin") {
      // Back in the box it was left in: it never was.
      if (e.target === box && here()) e.stopImmediatePropagation();
      return;
    }
    if (!here()) {
      if (e.type === "keydown") return;
      e.stopImmediatePropagation();
      box = e.target;
      if (e.type === "change") kept = { value: (e.target as Box).value };
      return;
    }
    if (e.target !== box) return;
    if (e.type === "change") kept = null;
    else if (e.type === "keydown" ? e.key === "Enter" && (box as Box).tagName === "INPUT" && !typedOn() : e.type === "blur") finish();
  };
}

/** Put on the window as the page starts, so ahead of every box's own listeners. */
export function installAway(on: Window = window): void {
  let saying = false;
  const rule = awayRule(
    () => on.document.hasFocus(),
    (b) => {
      saying = true;
      b.dispatchEvent(new Event("change", { bubbles: true }));
      saying = false;
    },
  );
  for (const type of ["change", "blur", "focusout", "focus", "focusin", "keydown"]) on.addEventListener(type, (e) => saying || rule(e), { capture: true });
}

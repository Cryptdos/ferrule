/**
 * Where the keyboard goes as a fly-out opens (v0.9 E338): onto its open step's first box or button, else the first step
 * still to set, else its name or description box, else the first thing in it that takes the keyboard.
 */
const TAKES = 'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** What in `root` takes the keyboard, in order, seen and not disabled. */
export function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(TAKES)].filter((e) => e.offsetParent !== null || e === document.activeElement);
}

export function flyoutFocus(fly: HTMLElement): HTMLElement | null {
  const body = fly.querySelector<HTMLElement>(".fbody") ?? fly;
  const open = body.querySelector<HTMLElement>(".step.open .sbody");
  const inOpen = open ? focusables(open)[0] : undefined;
  if (inOpen) return inOpen;
  const toSet = body.querySelector<HTMLElement>(".step:not(.done):not(.open) button.line");
  if (toSet) return toSet;
  const box = body.querySelector<HTMLElement>('label input:not([disabled]):not([type="checkbox"]), label textarea');
  if (box) return box;
  return focusables(body)[0] ?? null;
}

/**
 * Where a list of Ferrule's own opens (v0.8 E348's colour lists): fixed to the window under its box, or over it where
 * there's more room above, so a window's or a panel's edge never cuts it off.
 */
export function popAt(box: HTMLElement | undefined, max = 320): string {
  if (!box) return "";
  const r = box.getBoundingClientRect();
  const below = window.innerHeight - r.bottom - 8;
  const above = r.top - 8;
  const up = below < Math.min(max, 200) && above > below;
  const h = Math.min(max, up ? above : below);
  return `position: fixed; left: ${Math.round(r.left)}px; min-width: ${Math.round(r.width)}px; max-height: ${Math.round(h)}px; ${up ? `bottom: ${Math.round(window.innerHeight - r.top + 2)}px` : `top: ${Math.round(r.bottom + 2)}px`}`;
}

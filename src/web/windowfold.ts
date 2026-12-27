import { getContext } from "svelte";

/** The key a window (`Modal`) gives what's drawn in it: its fold (v0.9 E527). */
export const FOLD = "ferrule.fold";

/**
 * The window a component is drawn in, folded to its bar (v0.9 E527): called when it's gone to a part on the drawing, so the
 * part is seen, ringed, on the sheet behind it; a click on its bar opens it again as it was. Nothing outside a window or in
 * a tile, where it covers nothing. Taken while the component starts, as Svelte's context is.
 */
export function foldsItsWindow(): () => void {
  const fold = getContext<(() => void) | undefined>(FOLD);
  return () => fold?.();
}

/**
 * The interface's fonts (v0.9 E149), for a screen that smooths text poorly: the one Ferrule has always used first, then
 * faces Windows carries that were drawn for the screen. Nothing is downloaded: one this computer doesn't have isn't offered.
 */
export const FONTS = ["Segoe UI", "Verdana", "Tahoma", "Calibri", "Arial"] as const;
export const OWN_FONT = 'system-ui, "Segoe UI", Arial, sans-serif';
export function fontFamily(name: string): string {
  return (FONTS as readonly string[]).includes(name) ? `"${name}", ${OWN_FONT}` : OWN_FONT;
}

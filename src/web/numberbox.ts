/**
 * A number setting's box (v0.9 E223): what's typed is taken as it's typed, and corrected only once the box is left.
 * While it's typed, a number the setting can't hold (under its least, over its most, or not whole) changes nothing, so
 * 135 isn't 150 by way of a 1 made a 2; left, or on Enter, it's put to the nearest the setting holds.
 */
export interface NumberRange {
  min?: number;
  max?: number;
}

/** What to set as a key is pressed or the wheel turns: the number in the box where the setting can hold it, else nothing yet. */
export function asTyped(raw: string, { min, max }: NumberRange): number | null {
  const n = raw.trim() === "" ? NaN : Number(raw);
  return Number.isInteger(n) && n >= (min ?? n) && n <= (max ?? n) ? n : null;
}

/** What to set as the box is left: what's in it, put to the setting's least or its most; nothing where it's empty. */
export function asLeft(raw: string, { min, max }: NumberRange): number | null {
  const n = raw.trim() === "" ? NaN : Number(raw);
  return Number.isFinite(n) ? Math.min(max ?? Infinity, Math.max(min ?? -Infinity, Math.round(n))) : null;
}

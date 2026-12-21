/**
 * Which step of a set-up opens next (v0.8 E348, v0.9 E289). Answering the open step opens the next one still to
 * answer; so does any pick made by hand on it (v0.9 E289), a default picked again included, which did nothing before
 * where the step counted as answered already. The steps are drawn by `Steps.svelte`; this is the rule it follows.
 */

/** Every step folded: none open, and none opened again by itself (v0.9 E65). */
export const FOLDED = "~folded";

/** The event a pick made by hand sends up to its step (v0.9 E289). */
export const STEP_PICK = "steppick";

/**
 * After a pick made by hand on step `key`: the next step still to answer, after it and then from the top, never the one
 * picked; none left, every step folds (v0.9 E289).
 */
export function afterPick<S extends { key: string }>(steps: S[], key: string, answered: (s: S) => boolean): string {
  const i = steps.findIndex((s) => s.key === key);
  if (i < 0) return FOLDED;
  const next = [...steps.slice(i + 1), ...steps.slice(0, i)].find((s) => !answered(s));
  return next?.key ?? FOLDED;
}

/**
 * A pick made by hand in a step's body (v0.9 E289): its step folds and the next opens. Called by the choice that answers
 * the step (a chip, a tile, a list, *Use it*, *Nothing to add*), never by a choice that asks for more first (*Other* on a
 * mark, until its letters are typed) or by a box typed into alongside the answer.
 */
export function picked(e: Event): void {
  const at = (e.currentTarget ?? e.target) as EventTarget | null;
  at?.dispatchEvent?.(new CustomEvent(STEP_PICK, { bubbles: true }));
}

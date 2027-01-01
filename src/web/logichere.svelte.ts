/**
 * What the *Logic* window has on the sheet it's beside, and on what's round that (v0.9 E863): what's lit there, what it's
 * working towards, the lines kept at its top, and what's folded away for it. For this session, by project; nothing of it's in
 * the file.
 */
import type { Lit } from "../core/logicwires";

export class LogicHere {
  /** Lit on whichever sheets it runs over: the parts ringed, the wires between them banded; `at`, the one of them the sheet's `highlight` is on. */
  lit: (Lit & { at: string }) | null = $state.raw(null);
  /** What the line you're on works: ringed for as long as you're on it (ruled 31 Dec 2026, 19:36). */
  aim: readonly string[] = $state.raw([]);
  /** Lines kept at the top whichever sheet's open (20:08), till they're let go. */
  kept: string[] = $state([]);
  /** It's beside the sheet: the browser opened or folded then is so for there, its own setting left as it is (19:27); null, as it's set. */
  beside = $state(false);
  browser: boolean | null = $state(null);
  /** The sheet's overview folded for it, its own setting left as it is: opened by hand, it stays (18:23). */
  overviewAway = $state(false);
  /** The line it's to open at: Check's *Show* (v0.9 E864). Taken as it's read. */
  ask = $state("");

  /** It's shut: nothing of it's left on the sheet. */
  clear(): void {
    this.lit = null;
    this.aim = [];
  }
}

/**
 * A list's groups opened by hand (v0.9 E469, ruled 25 Dec 2026, 15:27 and 16:56, P24): every list grouped under headings
 * opens with its groups folded, their counts showing, and what's opened stays so while it's open. Kept as the groups
 * opened, so one that comes later (a kind new to the list) starts folded too.
 */
export class Opened {
  keys: string[] = $state([]);
  /** Folded: not opened by hand. */
  folded = (k: string): boolean => !this.keys.includes(k);
  /** A heading clicked: opened, or folded again. */
  toggle = (k: string): void => {
    this.keys = this.keys.includes(k) ? this.keys.filter((x) => x !== k) : [...this.keys, k];
  };
  /** Opened, to show a row picked from outside it. */
  open = (k: string): void => {
    if (!this.keys.includes(k)) this.keys = [...this.keys, k];
  };
  /** *Collapse all* (`fold`) or *Expand all*, of the groups listed. */
  all = (ks: string[], fold: boolean): void => {
    this.keys = fold ? this.keys.filter((k) => !ks.includes(k)) : [...new Set([...this.keys, ...ks])];
  };
  /** Whether every group listed is folded: the head's button then says *Expand all*. */
  allFolded = (ks: string[]): boolean => ks.length > 0 && ks.every((k) => !this.keys.includes(k));
}

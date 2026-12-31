/** Which of a page's columns are out of sight, kept on this machine (E705's, shared since E792). */
export class HiddenCols {
  keys: string[] = $state([]);
  constructor(private store: string, all: readonly string[], always: string, to: readonly string[] = []) {
    this.keys = [...to];
    try {
      const v = JSON.parse(localStorage.getItem(store) ?? "null");
      if (Array.isArray(v)) this.keys = all.filter((c) => c !== always && v.includes(c));
    } catch {
      /* storage may be unavailable */
    }
  }
  set = (key: string, on: boolean): void => {
    this.keys = on ? [...this.keys, key] : this.keys.filter((k) => k !== key);
    try {
      localStorage.setItem(this.store, JSON.stringify(this.keys));
    } catch {
      /* storage may be unavailable */
    }
  };
}

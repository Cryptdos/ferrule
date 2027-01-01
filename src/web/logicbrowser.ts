/** Whether the browser was open or folded when the logic was last beside the sheet (v0.9 E863, ruled 31 Dec 2026, 19:27), kept in this browser; null, never set there. */
const KEY = "ferrule.logic.browser";
export const logicBrowser = {
  was(): boolean | null {
    try {
      const v = localStorage.getItem(KEY);
      return v === null ? null : v === "open";
    } catch {
      return null;
    }
  },
  keep(open: boolean): void {
    try {
      localStorage.setItem(KEY, open ? "open" : "folded");
    } catch {
      /* storage may be unavailable */
    }
  },
};

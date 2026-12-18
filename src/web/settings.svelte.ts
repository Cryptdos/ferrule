import { fontFamily } from "./uifont";

/**
 * Preferences for this browser (not saved in projects): how placing works,
 * the interface theme (design-v0.2 §10) and how buttons show (design-v0.3 §8).
 */
export interface Settings {
  /** Keep placing the same part until Esc, rather than one and back to Select (note 72). */
  keepPlacing: boolean;
  /** The interface's theme (v0.8 E260): one set of the palette's colours. The sheet stays a paper colour with black drawing. */
  theme: ThemeName;
  /** Workbench and menu buttons: their names (the default), names with icons, or icons only (design-v0.3 §8). */
  buttons: "labels" | "both" | "icons";
  /** The paper's colour on screen (v0.6 E42), one for both interfaces; print and PDF stay white. */
  paper: PaperName;
  /** The colour for *Custom*, as typed (`#rrggbb`). */
  paperCustom: string;
  /**
   * The hotbar's six squares on each workbench with a list (v0.9 E76), what keys 1 to 6 pick (v0.6 E20): empty to
   * start, set by dragging. It was *Part keys* in Settings, read as the first six in the list; that's not read now.
   */
  bar: Partial<Record<"draft" | "annotate" | "layout", string[]>>;
  /** The hotbar shown at the sheet's foot (v0.9 E76): on to start with. */
  hotbar: boolean;
  /** Check's window shows errors and warnings only (v0.8 E49). */
  hideInfo: boolean;
  /** Snap guides in Annotate and Layout (v0.8 E178): on to start with. */
  guides: boolean;
  /** The interface's font (v0.9 E149), one of `FONTS` by name: "" is Ferrule's own. Drawings and prints keep theirs. */
  font: string;
  /** A pre-release counts as an update (v0.9 E80): on to start with, as every release is one before 1.0. */
  betas: boolean;
}

/** The interface's themes (v0.8 E260), each a set of values for the palette's names (`palette.css`). */
export const THEMES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "solarized-light", label: "Solarized Light" },
  { value: "solarized-dark", label: "Solarized Dark" },
] as const;
export type ThemeName = (typeof THEMES)[number]["value"];

/**
 * The paper's presets (v0.6 E42), lightest first: chosen so black lines and
 * dark cores stay easy to read on each. *Warm* is the default.
 */
export const PAPERS = [
  { value: "white", label: "White", colour: "#ffffff" },
  { value: "warm", label: "Warm", colour: "#faf8f3" },
  { value: "soft", label: "Soft", colour: "#efece4" },
  { value: "grey", label: "Grey", colour: "#dededd" },
  { value: "dim", label: "Dim", colour: "#bcbcb7" },
] as const;
export type PaperName = (typeof PAPERS)[number]["value"] | "custom";

/** The paper's colour on screen: a preset's, or the custom one as typed (nothing refuses it); a custom colour that isn't one is Warm's. */
export function paperColour(s: Pick<Settings, "paper" | "paperCustom">): string {
  if (s.paper === "custom") return /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(s.paperCustom.trim()) ? s.paperCustom.trim() : PAPERS[1].colour;
  return PAPERS.find((p) => p.value === s.paper)?.colour ?? PAPERS[1].colour;
}

const KEY = "ferrule.settings";

function load(): Settings {
  const base: Settings = { keepPlacing: false, theme: "light", buttons: "labels", paper: "warm", paperCustom: "", bar: {}, hotbar: true, hideInfo: false, guides: true, font: "", betas: true };
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Settings> & { dark?: boolean };
    // The dark tick before v0.8 E260 is the Dark theme.
    const theme = THEMES.some((t) => t.value === kept.theme) ? kept.theme! : kept.dark ? "dark" : "light";
    delete kept.dark;
    delete (kept as { partKeys?: unknown }).partKeys;
    return { ...base, ...kept, theme };
  } catch {
    return base;
  }
}

export const settings: Settings = $state(load());

/** Save the settings and apply the theme and the font. */
export function saveSettings(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* storage may be unavailable */
  }
  applyTheme();
}

export function applyTheme(): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = settings.theme;
  document.documentElement.style.setProperty("--ui-font", fontFamily(settings.font));
}

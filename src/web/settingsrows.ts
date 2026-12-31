/**
 * *Settings* as a property list (v0.9 E855): this browser's own, then what's running where and how Claude's connected to it.
 * The rows as data, and what a change to one does; the window draws what's copied into Claude's settings itself.
 */
import type { GridRow } from "../core/grid";
import type { Status } from "./api";

/** The rows' own reading of the settings (`settings.svelte.ts`), so they're tested without a browser. */
export interface SettingsNow {
  keepPlacing: boolean;
  hotbar: boolean;
  theme: string;
  font: string;
  buttons: string;
  paper: string;
  paperCustom: string;
  betas: boolean;
}
export interface SettingsRowsOf {
  settings: SettingsNow;
  themes: readonly { value: string; label: string }[];
  papers: readonly { value: string; label: string; colour: string }[];
  /** The colour the sheet has now: the preset's, or the one typed where it is one. */
  paperNow: string;
  /** The faces this computer has. */
  fonts: readonly string[];
  /** What Ferrule says of itself, once it's answered. */
  status: Status | null;
  /** The address this page is at, where that's another computer's. */
  remote: string | null;
  /** A newer release, where one's out. */
  release?: string;
  /** How long ago a time was, in words. */
  ago: (ms?: number) => string;
}

export function settingsRows(o: SettingsRowsOf): GridRow[] {
  const { settings: s, status } = o;
  const tick = (on: boolean) => (on ? "1" : "0");
  const claude = status?.mcp;
  return [
    { id: "theme", category: "Look", label: "Theme", value: s.theme, editor: { kind: "select", options: o.themes.map((t) => ({ value: t.value, label: t.label })) }, why: "The interface's colours. The sheet stays paper-coloured and the drawing black; print and PDF are untouched" },
    { id: "font", category: "Look", label: "Font", value: s.font, editor: { kind: "select", options: [{ value: "", label: "Ferrule's own" }, ...o.fonts.map((f) => ({ value: f, label: f }))] }, why: "The interface's font, of those this computer has, for a screen it's hard to read on. Drawings, print and PDF keep theirs" },
    { id: "buttons", category: "Look", label: "Buttons", value: s.buttons, editor: { kind: "select", options: [{ value: "labels", label: "Labels" }, { value: "both", label: "Labels and icons" }, { value: "icons", label: "Icons" }] }, why: "What the bars' buttons show. As icons, a button's name shows on hover" },
    { id: "paper", category: "Look", label: "Paper", value: s.paper, editor: { kind: "colour", options: [...o.papers.map((p) => ({ value: p.value, label: p.label, swatch: p.colour, ...(p.value === "warm" ? { says: "to start" } : {}) })), { value: "custom", label: "Custom", ...(s.paper === "custom" ? { swatch: o.paperNow } : {}) }] }, why: "The sheet's colour on screen, in either interface. Print and PDF stay white" },
    ...(s.paper === "custom" ? [{ id: "paperCustom", category: "Look", label: "Its colour", value: s.paperCustom, editor: { kind: "text" as const, placeholder: "#e8e4da" }, indent: true, why: "Typed as #rrggbb. Anything else, and the sheet's Warm" }] : []),
    { id: "keepPlacing", category: "Drawing", label: "Keep placing until Esc", value: tick(s.keepPlacing), editor: { kind: "tick" }, why: "On, a part stays on the pointer to be placed again, until Esc. Off, one's placed and it's back to Select" },
    { id: "hotbar", category: "Drawing", label: "Show the hotbar", value: tick(s.hotbar), editor: { kind: "tick" }, why: "Six squares at the foot of the sheet, one bar for each of Draft, Annotate and Panel. Drag a part from the list onto a square, then press its number to pick it" },
    { id: "betas", category: "Updates", label: "Tell me about beta releases", value: tick(s.betas), editor: { kind: "tick" }, why: "Every release is a beta before 1.0. Off, only a full release is told of" },
    ...(status
      ? ([
          { id: "version", category: "This Ferrule", label: "Version", value: status.version, editor: { kind: "read" }, why: o.release ? `Version ${o.release} is out: its page on GitHub has what's in it, and the download` : "Nothing newer is out that it knows of", ...(o.release ? { after: { label: "Update available", to: "update", title: `Opens v${o.release}'s page on GitHub` } } : {}) },
          { id: "folder", category: "This Ferrule", label: "Projects folder", value: status.projects, editor: { kind: "read" }, why: `Where your projects are kept, on the computer Ferrule runs on: ${status.projects}` },
          { id: "address", category: "This Ferrule", label: "Address", value: o.remote ?? status.address, editor: { kind: "read" }, why: "Where it's served from: open it here in any browser that can reach that computer" },
          {
            id: "claude",
            category: "Claude",
            label: "Connected",
            value: claude?.connectedAt ? `${claude.client} said hello ${o.ago(claude.connectedAt)}` : "Not since Ferrule started",
            editor: { kind: "read" },
            swatch: claude?.connectedAt ? "var(--good)" : "var(--text-3)",
            why: claude?.connectedAt ? (claude.lastTool ? `The last tool it used: ${claude.lastTool}, ${o.ago(claude.lastAt)}` : "It's used none of Ferrule's tools yet") : "Claude Desktop or Claude Code, once either's set up as below and has Ferrule open",
          },
          { id: "desktop", category: "Claude", label: "Claude Desktop", value: "", editor: { kind: "held", wide: true }, why: "What goes in Claude Desktop's own settings to connect it to this Ferrule: copied here, pasted there" },
          { id: "code", category: "Claude", label: "Claude Code", value: "", editor: { kind: "held", wide: true }, why: "What's typed in a terminal, to connect Claude Code to this Ferrule" },
        ] satisfies GridRow[])
      : []),
  ];
}

/** One of them set, as the window's editors say it. */
export function setSetting(s: SettingsNow, id: string, value: string): void {
  if (id === "keepPlacing" || id === "hotbar" || id === "betas") s[id] = value === "1";
  else if (id === "theme" || id === "font" || id === "buttons" || id === "paper" || id === "paperCustom") s[id] = value;
}

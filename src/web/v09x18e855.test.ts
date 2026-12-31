/** v0.9 E855: *Settings* as a property list, every row it had. */
import { describe, expect, test } from "bun:test";
import type { Status } from "./api";
import { setSetting, settingsRows, type SettingsNow, type SettingsRowsOf } from "./settingsrows";

const now = (): SettingsNow => ({ keepPlacing: false, hotbar: true, theme: "dark", font: "", buttons: "labels", paper: "warm", paperCustom: "", betas: true });
const status: Status = { version: "0.9.184", projects: "C:\\Ferrule", address: "http://127.0.0.1:4810", mcpUrl: "http://127.0.0.1:4810/mcp", mcp: null, command: null, canQuit: true };
const of = (over: Partial<SettingsRowsOf> = {}) => settingsRows({ settings: now(), themes: THEMES, papers: PAPERS, paperNow: "#faf8f3", fonts: ["Verdana"], status, remote: null, ago: () => "5 s ago", ...over });
const THEMES = [{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }];
const PAPERS = [{ value: "white", label: "White", colour: "#ffffff" }, { value: "warm", label: "Warm", colour: "#faf8f3" }];

describe("Settings as a property list (v0.9 E855)", () => {
  test("every row it had, in groups, each saying what it's for; its own before Ferrule's answered", () => {
    expect(of().map((r) => r.id)).toEqual(["theme", "font", "buttons", "paper", "keepPlacing", "hotbar", "betas", "version", "folder", "address", "claude", "desktop", "code"]);
    for (const r of of()) expect([r.id, !!r.why?.trim()]).toEqual([r.id, true]);
    expect(of({ status: null }).map((r) => r.category)).not.toContain("Claude");
  });
  test("a custom paper has its colour on a line of its own, and its swatch beside it", () => {
    const s = { ...now(), paper: "custom", paperCustom: "#e8e4da" };
    const rows = of({ settings: s, paperNow: "#e8e4da" });
    expect(rows.find((r) => r.id === "paperCustom")).toMatchObject({ value: "#e8e4da", indent: true });
    const e = rows.find((r) => r.id === "paper")!.editor;
    expect(e.kind === "colour" && e.options.at(-1)).toEqual({ value: "custom", label: "Custom", swatch: "#e8e4da" });
    expect(of().some((r) => r.id === "paperCustom")).toBe(false);
  });
  test("a newer release is an action beside the version; Claude's said hello, or hasn't", () => {
    expect(of({ release: "0.9.190" }).find((r) => r.id === "version")!.after).toMatchObject({ label: "Update available", to: "update" });
    expect(of().find((r) => r.id === "claude")!.value).toBe("Not since Ferrule started");
    expect(of({ status: { ...status, mcp: { client: "Claude Desktop", connectedAt: 1, lastTool: "get_sheet", lastAt: 2 } } }).find((r) => r.id === "claude")).toMatchObject({ value: "Claude Desktop said hello 5 s ago", why: "The last tool it used: get_sheet, 5 s ago" });
  });
  test("a change to one is kept as the setting it was", () => {
    const s = now();
    setSetting(s, "hotbar", "0");
    setSetting(s, "theme", "light");
    setSetting(s, "version", "9");
    expect(s).toEqual({ ...now(), hotbar: false, theme: "light" });
  });
});

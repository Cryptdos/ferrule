import { afterEach, describe, expect, test } from "bun:test";
import { newProject } from "../core/model";
import { api, ConflictError, NotRunningError } from "./api";

// E831: a save that failed, Ferrule's own program closed for a moment or its file held, stood at *Save failed* until something
// else was edited, and a change from another tab in the meantime took the place of what hadn't been saved without a word
// (found 31 Dec 2026, stopping it under an open tab). The editor's part is driven in the app (serverdown.mjs); here, what it
// goes by.

const real = globalThis.fetch;
afterEach(() => void (globalThis.fetch = real));
const answers = (fn: () => Promise<Response>) => void (globalThis.fetch = fn as unknown as typeof fetch);
const p = newProject("T");

describe("a save that fails", () => {
  test("Ferrule not answering is told apart from its saying no", async () => {
    answers(() => Promise.reject(new TypeError("Failed to fetch")));
    await expect(api.save(p, "1")).rejects.toBeInstanceOf(NotRunningError);
    answers(() => Promise.resolve(Response.json({ error: "The file is open somewhere else" }, { status: 500 })));
    await expect(api.save(p, "1")).rejects.toThrow("The file is open somewhere else");
    answers(() => Promise.resolve(Response.json({ error: "Changed elsewhere" }, { status: 409 })));
    await expect(api.save(p, "1")).rejects.toBeInstanceOf(ConflictError);
    answers(() => Promise.resolve(Response.json({ version: "2" })));
    expect(await api.save(p, "1")).toBe("2");
  });
  test("the editor tries it again by itself, says so once, and keeps what's unsaved when the file changes under it", async () => {
    const src = await Bun.file(new URL("./editor.svelte.ts", import.meta.url)).text();
    expect(src).toContain("this.saveTimer = setTimeout(() => void this.saveNow(), SAVE_AGAIN_MS);");
    expect(src).toContain("Not saved: Ferrule isn't running. Start it again, with this left open, and it's saved");
    expect(src).toContain('if (this.saveState === "pending" || this.saveState === "error") return;');
    expect(src).not.toContain("Save failed: ${e.message}`);");
  });
});

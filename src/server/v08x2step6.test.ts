/** v0.8 E69: Export PDF uses the browser Ferrule is open in, then the others in turn. */
import { describe, expect, test } from "bun:test";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { candidates, familyOf, headlessBrowserRenderer, programOf } from "./pdf";

const WIN = { ProgramFiles: "C:\\Program Files", "ProgramFiles(x86)": "C:\\Program Files (x86)", LOCALAPPDATA: "C:\\Users\\u\\AppData\\Local" };
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const HELIUM = "C:\\Users\\u\\AppData\\Local\\imput\\Helium\\Application\\chrome.exe";

describe("v0.8 E69: the order browsers are tried in", () => {
  test("the page names Edge or Chrome by its user agent; Helium and the rest say Chrome", () => {
    expect(familyOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0")).toBe("edge");
    expect(familyOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")).toBe("chrome");
    expect(familyOf("Mozilla/5.0 (Windows NT 10.0; rv:133.0) Gecko/20100101 Firefox/133.0")).toBeUndefined();
    expect(familyOf(undefined)).toBeUndefined();
  });
  test("FERRULE_BROWSER first, then the default browser, then the page's family, then the rest, each once", () => {
    const list = candidates({ platform: "win32", env: { ...WIN, FERRULE_BROWSER: "D:\\b\\x.exe" }, defaultBrowser: HELIUM, family: "chrome" });
    expect(list.slice(0, 3)).toEqual(["D:\\b\\x.exe", HELIUM, CHROME]);
    expect(list).toContain(EDGE);
    expect(new Set(list).size).toBe(list.length);
  });
  test("with nothing set: the default browser, then what the page is, then the rest; Edge leads with no page to go by", () => {
    expect(candidates({ platform: "win32", env: WIN, defaultBrowser: HELIUM })[0]).toBe(HELIUM);
    expect(candidates({ platform: "win32", env: WIN, family: "chrome" })[0]).toBe(CHROME);
    expect(candidates({ platform: "win32", env: WIN, family: "edge" })[0]).toBe(EDGE);
    expect(candidates({ platform: "win32", env: WIN })[0]).toBe(EDGE);
  });
  test("a default browser that isn't Chromium-based is passed over", () => {
    const list = candidates({ platform: "win32", env: WIN, defaultBrowser: "C:\\Program Files\\Mozilla Firefox\\firefox.exe", family: "edge" });
    expect(list[0]).toBe(EDGE);
    expect(list.some((x) => /firefox/i.test(x))).toBe(false);
  });
  test("the program in a registry command line", () => {
    expect(programOf('"C:\\Users\\u\\AppData\\Local\\imput\\Helium\\Application\\chrome.exe" --single-argument %1')).toBe(HELIUM);
    expect(programOf("C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe -- %1")).toBe(CHROME);
    expect(programOf("/usr/bin/chromium %U")).toBe("/usr/bin/chromium");
  });
});

describe("v0.8 E69: each in turn until one writes the file", () => {
  test("a browser that writes nothing is passed over for the next; when none does, the message names each one tried", async () => {
    if (process.platform === "win32") return;
    const dir = mkdtempSync(join(tmpdir(), "e69-"));
    const script = (name: string, body: string) => {
      const f = join(dir, name);
      writeFileSync(f, `#!/bin/sh\n${body}\n`);
      chmodSync(f, 0o755);
      return f;
    };
    const fail = script("fail-browser", "echo 'it went wrong' >&2; exit 0");
    const fail2 = script("other-browser", "exit 3");
    const good = script("good-browser", 'for a in "$@"; do case "$a" in --print-to-pdf=*) printf PDF > "${a#--print-to-pdf=}";; esac; done');
    const url = "http://127.0.0.1:9/print/x";
    const ok = await headlessBrowserRenderer(5000, () => [fail, good]).render(url);
    expect(new TextDecoder().decode(ok)).toBe("PDF");
    const err = await headlessBrowserRenderer(5000, () => [fail, fail2]).render(url).catch((e: Error) => e.message);
    expect(err).toContain("Tried 2");
    expect(err).toContain("fail-browser");
    expect(err).toContain("it went wrong");
    expect(err).toContain("other-browser");
    expect(err).toContain("code 3");
    // One alone reads as before.
    const one = await headlessBrowserRenderer(5000, () => [fail2]).render(url).catch((e: Error) => e.message);
    expect(one).toMatch(/^other-browser \(.+\) couldn't make the PDF: it stopped with code 3 without writing a file\.$/);
  });
});

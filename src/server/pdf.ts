/**
 * A4 PDF export (DESIGN.md §3). The server prints its own print page with
 * a Chromium-based browser in headless mode: the one the app is open in, where
 * it can be found (v0.8 E69), then the others in turn until one writes the
 * file. Set FERRULE_BROWSER to put a particular browser executable first.
 */
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, win32 } from "node:path";

export interface PdfRenderer {
  /** Print a page to PDF; `userAgent` is the browser asking, to print with the same one. */
  render(url: string, opts?: { userAgent?: string }): Promise<Uint8Array>;
  /** Screenshot a page as PNG. */
  screenshot?(url: string, width: number, height: number): Promise<Uint8Array>;
}

export class PdfError extends Error {}

/** A browser family the page can name from its user agent: Edge says `Edg/`; Chrome, and Helium, Brave and the rest built on it, say `Chrome/`. */
export type BrowserFamily = "edge" | "chrome";

export function familyOf(userAgent: string | undefined): BrowserFamily | undefined {
  if (!userAgent) return undefined;
  if (/\bEdg(e|A|iOS)?\//.test(userAgent)) return "edge";
  if (/\b(Chrome|Chromium)\//.test(userAgent)) return "chrome";
  return undefined;
}

/** Browsers that can't print headless this way (not Chromium-based): a default one of these is passed over. */
const NOT_CHROMIUM = /^(firefox|librewolf|waterfox|floorp|zen|iexplore|safari|seamonkey|palemoon|tor)(-bin|-esr)?(\.exe)?$/i;

/** Where each family's program usually is, by platform. */
function knownPaths(platform: NodeJS.Platform, env: Record<string, string | undefined>): Record<BrowserFamily | "chromium", string[]> {
  if (platform === "win32") {
    const join = win32.join;
    const pf = env["ProgramFiles"] ?? "C:\\Program Files";
    const pf86 = env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)";
    const local = env["LOCALAPPDATA"] ?? "";
    return {
      edge: [join(pf86, "Microsoft\\Edge\\Application\\msedge.exe"), join(pf, "Microsoft\\Edge\\Application\\msedge.exe")],
      chrome: [
        join(pf, "Google\\Chrome\\Application\\chrome.exe"),
        join(pf86, "Google\\Chrome\\Application\\chrome.exe"),
        ...(local ? [join(local, "Google\\Chrome\\Application\\chrome.exe")] : []),
      ],
      chromium: local ? [join(local, "Chromium\\Application\\chrome.exe")] : [],
    };
  }
  if (platform === "darwin") {
    return {
      edge: ["/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"],
      chrome: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"],
      chromium: ["/Applications/Chromium.app/Contents/MacOS/Chromium"],
    };
  }
  const dirs = ["/usr/bin", "/usr/local/bin", "/snap/bin"];
  const at = (names: string[]) => dirs.flatMap((d) => names.map((n) => join(d, n)));
  return { edge: at(["microsoft-edge"]), chrome: at(["google-chrome", "google-chrome-stable"]), chromium: at(["chromium", "chromium-browser"]) };
}

/**
 * The browsers to try, in order (v0.8 E69): FERRULE_BROWSER if it's set; the
 * PC's default browser, which the app is opened in, if it's Chromium-based;
 * the family the page names (Edge or Chrome); then the rest. Each once.
 */
export function candidates(opts: {
  platform?: NodeJS.Platform;
  env?: Record<string, string | undefined>;
  defaultBrowser?: string | null;
  family?: BrowserFamily;
} = {}): string[] {
  const platform = opts.platform ?? process.platform;
  const env = opts.env ?? process.env;
  const known = knownPaths(platform, env);
  const list: string[] = [];
  if (env.FERRULE_BROWSER) list.push(env.FERRULE_BROWSER);
  if (opts.defaultBrowser && !NOT_CHROMIUM.test(opts.defaultBrowser.split(/[\\/]/).pop()!)) list.push(opts.defaultBrowser);
  if (opts.family) list.push(...known[opts.family]);
  list.push(...known.edge, ...known.chrome, ...known.chromium);
  return [...new Set(list)];
}

/** The program in a command line: `"C:\\…\\helium.exe" --single-argument %1` → `C:\\…\\helium.exe`. */
export function programOf(command: string): string | null {
  const t = command.trim();
  if (!t) return null;
  if (t.startsWith('"')) {
    const end = t.indexOf('"', 1);
    return end > 1 ? t.slice(1, end) : null;
  }
  const exe = /^(.+?\.exe)\b/i.exec(t);
  return exe ? exe[1]! : t.split(/\s+/)[0]!;
}

/** What `reg query` prints for one value, or null. */
function regValue(key: string, value: string | null): string | null {
  try {
    const r = Bun.spawnSync(["reg", "query", key, ...(value ? ["/v", value] : ["/ve"])], { stdout: "pipe", stderr: "ignore" });
    if (r.exitCode !== 0) return null;
    const line = r.stdout.toString().split(/\r?\n/).find((l) => /\sREG_(EXPAND_)?SZ\s/.test(l));
    return line ? line.replace(/^.*?\sREG_(EXPAND_)?SZ\s+/, "").trim() : null;
  } catch {
    return null;
  }
}

/**
 * The PC's default browser, the program it opens web links with: on Windows,
 * the https `UserChoice` ProgId and its `shell\open\command`; on Linux,
 * `xdg-settings`' desktop entry and its Exec. Null where it can't be told.
 */
export function defaultBrowser(): string | null {
  if (process.platform === "win32") {
    const progId = regValue("HKCU\\Software\\Microsoft\\Windows\\Shell\\Associations\\UrlAssociations\\https\\UserChoice", "ProgId");
    if (!progId) return null;
    const command = regValue(`HKCR\\${progId}\\shell\\open\\command`, null) ?? regValue(`HKCU\\Software\\Classes\\${progId}\\shell\\open\\command`, null);
    const exe = command ? programOf(command.replace(/%([^%]+)%/g, (m, v: string) => process.env[v] ?? m)) : null;
    return exe && existsSync(exe) ? exe : null;
  }
  if (process.platform === "linux") {
    try {
      const r = Bun.spawnSync(["xdg-settings", "get", "default-web-browser"], { stdout: "pipe", stderr: "ignore" });
      const desktop = r.exitCode === 0 ? r.stdout.toString().trim() : "";
      if (!desktop) return null;
      const home = process.env.HOME ?? "";
      for (const dir of [join(home, ".local/share/applications"), "/usr/local/share/applications", "/usr/share/applications"]) {
        const f = join(dir, desktop);
        if (!existsSync(f)) continue;
        const exec = /^Exec=(.+)$/m.exec(readFileSync(f, "utf8"))?.[1];
        const prog = exec ? programOf(exec) : null;
        if (!prog) return null;
        if (prog.startsWith("/")) return existsSync(prog) ? prog : null;
        return Bun.which(prog);
      }
    } catch {
      return null;
    }
  }
  return null;
}

/** The browsers found to try for a request, in order (`candidates`, those on disk). */
function browsersFor(userAgent?: string): string[] {
  return candidates({ defaultBrowser: defaultBrowser(), family: familyOf(userAgent) }).filter((p) => existsSync(p));
}

export function headlessBrowserRenderer(timeoutMs = 90_000, pick: (userAgent?: string) => string[] = browsersFor): PdfRenderer {
  /** One browser's go: the file, or why it didn't write one. */
  async function once(browser: string, url: string, ext: "pdf" | "png", outputArgs: (out: string) => string[]): Promise<Uint8Array | string> {
    const dir = await mkdtemp(join(tmpdir(), "ferrule-pdf-"));
    const out = join(dir, `out.${ext}`);
    try {
      const proc = Bun.spawn(
        [
          browser,
          "--headless",
          "--disable-gpu",
          "--no-first-run",
          "--no-default-browser-check",
          "--disable-extensions",
          "--disable-background-networking",
          "--disable-sync",
          // Needed when running as root in a Linux container; not used elsewhere.
          ...(process.platform === "linux" ? ["--no-sandbox"] : []),
          `--user-data-dir=${join(dir, "profile")}`,
          "--virtual-time-budget=15000",
          ...outputArgs(out),
          url,
        ],
        { stdout: "ignore", stderr: "pipe" },
      );
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        proc.kill();
      }, timeoutMs);
      const code = await proc.exited;
      clearTimeout(timer);
      if (existsSync(out)) return new Uint8Array(await readFile(out));
      // Name the cause as well as we can (design-v0.2 §11): which browser, and what it said.
      const said = (await new Response(proc.stderr).text())
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l && !/^\[\d+:\d+:/.test(l) && !/DevTools listening/.test(l))
        .slice(-2)
        .join(" ");
      return timedOut
        ? `it was still running after ${Math.round(timeoutMs / 1000)} s and was stopped`
        : `it stopped with code ${code} without writing a file${said ? `: ${said}` : ""}`;
    } catch (e) {
      return `it couldn't be started: ${(e as Error).message}`;
    } finally {
      await rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  }
  /** Each browser in turn until one writes the file (v0.8 E69); the message names each one tried. */
  async function run(url: string, ext: "pdf" | "png", outputArgs: (out: string) => string[], userAgent?: string): Promise<Uint8Array> {
    const browsers = pick(userAgent);
    if (!browsers.length) {
      throw new PdfError(
        "No Edge or Chrome found to make the PDF. Use Print in the browser instead, or set FERRULE_BROWSER to a Chromium-based browser.",
      );
    }
    const tried: string[] = [];
    for (const browser of browsers) {
      const got = await once(browser, url, ext, outputArgs);
      if (typeof got !== "string") return got;
      tried.push(`${basename(browser)} (${browser}): ${got}`);
    }
    throw new PdfError(
      tried.length === 1
        ? `${tried[0]!.replace(/\): /, `) couldn't make the ${ext.toUpperCase()}: `)}.`
        : `No browser could make the ${ext.toUpperCase()}. Tried ${tried.length}: ${tried.join("; ")}.`,
    );
  }
  return {
    render: (url, opts) =>
      run(url, "pdf", (out) => ["--no-pdf-header-footer", "--print-to-pdf-no-header", `--print-to-pdf=${out}`], opts?.userAgent),
    screenshot: (url, width, height) =>
      run(url, "png", (out) => ["--hide-scrollbars", `--window-size=${width},${height}`, `--screenshot=${out}`]),
  };
}

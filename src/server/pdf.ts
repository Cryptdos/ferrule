/**
 * A4 PDF export (DESIGN.md §3). The server prints its own print page with
 * a Chromium-based browser in headless mode. On Windows that's Microsoft
 * Edge, which every Windows PC already has, so nothing needs installing.
 * Set FERRULE_BROWSER to use a particular browser executable.
 */
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

export interface PdfRenderer {
  /** Print a page to PDF; `what` is what's being made, for the message if it fails (*the label plates*). */
  render(url: string, what?: string): Promise<Uint8Array>;
  /** Screenshot a page as PNG. */
  screenshot?(url: string, width: number, height: number): Promise<Uint8Array>;
}

export class PdfError extends Error {
  /** The command Ferrule ran, written out in full so it can be run by hand (v0.8 E371). */
  command?: string;
  constructor(message: string, command?: string) {
    super(message);
    this.command = command;
  }
}

/** A command line as it would be typed: an argument with a space or a quote in it is quoted. */
export function commandLine(args: string[]): string {
  return args.map((a) => (/[\s"&|<>^]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a)).join(" ");
}

/**
 * Waits for a file the browser writes (v0.8 E371): a browser's first process can hand on to
 * another and end before the file is there. True once it's there and has stopped growing.
 */
export async function waitForFile(path: string, until: number, pollMs = 250): Promise<boolean> {
  let last = -1;
  for (;;) {
    const size = await stat(path).then((s) => s.size, () => -1);
    if (size > 0 && size === last) return true;
    last = size;
    if (Date.now() >= until) return size > 0;
    await Bun.sleep(pollMs);
  }
}

function candidates(): string[] {
  const env = process.env;
  const list: string[] = [];
  if (env.FERRULE_BROWSER) list.push(env.FERRULE_BROWSER);
  if (process.platform === "win32") {
    const pf = env["ProgramFiles"] ?? "C:\\Program Files";
    const pf86 = env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)";
    const local = env["LOCALAPPDATA"] ?? "";
    list.push(
      join(pf86, "Microsoft\\Edge\\Application\\msedge.exe"),
      join(pf, "Microsoft\\Edge\\Application\\msedge.exe"),
      join(pf, "Google\\Chrome\\Application\\chrome.exe"),
      join(pf86, "Google\\Chrome\\Application\\chrome.exe"),
    );
    if (local)
      list.push(
        join(local, "Google\\Chrome\\Application\\chrome.exe"),
        join(local, "Chromium\\Application\\chrome.exe"),
      );
  } else if (process.platform === "darwin") {
    list.push(
      "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
    );
  } else {
    for (const dir of ["/usr/bin", "/usr/local/bin", "/snap/bin"]) {
      for (const name of ["microsoft-edge", "google-chrome", "google-chrome-stable", "chromium", "chromium-browser"]) {
        list.push(join(dir, name));
      }
    }
  }
  return list;
}

export function findBrowser(): string | null {
  return candidates().find((p) => existsSync(p)) ?? null;
}

export function headlessBrowserRenderer(timeoutMs = 90_000): PdfRenderer {
  async function run(url: string, ext: "pdf" | "png", outputArgs: (out: string) => string[], what?: string): Promise<Uint8Array> {
    const browser = findBrowser();
    if (!browser) {
      throw new PdfError(
        "No Edge or Chrome found to make the PDF. Use Print in the browser instead, or set FERRULE_BROWSER to a Chromium-based browser.",
      );
    }
    const dir = await mkdtemp(join(tmpdir(), "ferrule-pdf-"));
    const out = join(dir, `out.${ext}`);
    const started = Date.now();
    const args = [
      browser,
      "--headless",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-extensions",
      "--disable-background-networking",
      "--disable-sync",
      // The page is Ferrule's own, on this computer: never through a proxy (v0.8 E371).
      "--no-proxy-server",
      // Needed when running as root in a Linux container; not used elsewhere.
      ...(process.platform === "linux" ? ["--no-sandbox"] : []),
      `--user-data-dir=${join(dir, "profile")}`,
      "--virtual-time-budget=15000",
      ...outputArgs(out),
      url,
    ];
    // The command as shown is one that can be run by hand afterwards: the folder Ferrule used is
    // gone by then, so it writes to the temporary folder itself (v0.8 E371).
    const handDir = join(tmpdir(), "ferrule-pdf-test");
    const handOut = join(tmpdir(), `ferrule-test.${ext}`);
    const command = commandLine(args.map((a) => a.split(out).join(handOut).split(dir).join(handDir)));
    try {
      const proc = Bun.spawn(args, { stdout: "ignore", stderr: "pipe" });
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        proc.kill();
      }, timeoutMs);
      const code = await proc.exited;
      clearTimeout(timer);
      // Its first process may have ended before the file is written: wait for it, in the time
      // left, and no more than half a minute after it ended.
      const ended = Date.now();
      const written = !timedOut && (await waitForFile(out, Math.min(started + timeoutMs, ended + 30_000)));
      const waited = Math.round((Date.now() - ended) / 1000);
      if (!written) {
        // Name the cause as well as we can (design-v0.2 §11): which browser, and what it said.
        const said = (await new Response(proc.stderr).text())
          .split("\n")
          .map((l) => l.trim())
          .filter((l) => l && !/^\[\d+:\d+:/.test(l) && !/DevTools listening/.test(l))
          .slice(-2)
          .join(" ");
        const cause = timedOut
          ? `it was still running after ${Math.round(timeoutMs / 1000)} s and was stopped`
          : `it stopped with code ${code} without writing a file, waited for ${waited} s after${said ? `: ${said}` : ""}`;
        const made = what ? `${what} as a ${ext.toUpperCase()}` : `the ${ext.toUpperCase()}`;
        throw new PdfError(`${basename(browser)} (${browser}) couldn't make ${made}: ${cause}.`, command);
      }
      return new Uint8Array(await readFile(out));
    } finally {
      await rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  }
  return {
    render: (url, what) =>
      run(url, "pdf", (out) => ["--no-pdf-header-footer", "--print-to-pdf-no-header", `--print-to-pdf=${out}`], what),
    screenshot: (url, width, height) =>
      run(url, "png", (out) => ["--hide-scrollbars", `--window-size=${width},${height}`, `--screenshot=${out}`]),
  };
}

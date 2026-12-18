/**
 * Ferrule server entry point.
 *
 *   ferrule [--port 4810] [--host 127.0.0.1] [--projects <folder>] [--no-open]
 *   ferrule --mcp [address]   MCP over stdio, for Claude Desktop and similar
 *                             clients, relayed to the Ferrule at that address
 *
 * Started while a Ferrule is running, it opens the browser at that one and
 * exits (v0.5 A5).
 *
 * MCP over HTTP is always available at http://127.0.0.1:4810/mcp.
 * By default projects live in a "projects" folder next to the program, so
 * the whole thing can be carried around on a USB stick or a shared drive.
 */
import { dirname, join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { createApp } from "./app";
import { type AssetSource, directoryAssets } from "./assets";
import { DesignLibrary, Library, Storage } from "./storage";
import { DeviceLibrary } from "./devices";
import { headlessBrowserRenderer, type PdfRenderer } from "./pdf";
import { mkdir, writeFile } from "node:fs/promises";
import { McpServer, serveStdio } from "./mcp";
import { loadServerAvoid } from "./avoid";
import { slugify } from "./storage";
import { buildCp01 } from "../bench/cp01";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { buildDb01 } from "../bench/db01";
import { VERSION } from "../core/version";
import { RELEASES, UpdateCheck } from "./updates";
import { askToQuit, onRunning, questionText, readAnswer, runningInfo } from "./handover";

export { VERSION };

export interface StartOptions {
  assets?: AssetSource;
  /** True when running as the compiled .exe. */
  compiled?: boolean;
  argv?: string[];
}

export interface Args {
  port: number;
  host: string;
  projects: string | null;
  open: boolean;
  help: boolean;
  mcp: boolean;
  /** With `--mcp`, the address of the Ferrule to relay to (v0.5 A10). */
  mcpTo: string | null;
}

export function parseArgs(argv: string[]): Args {
  const args: Args = { port: 4810, host: "127.0.0.1", projects: null, open: true, help: false, mcp: false, mcpTo: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    const next = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`${a} needs a value`);
      return v;
    };
    if (a === "--port" || a === "-p") args.port = Number(next());
    else if (a === "--host") args.host = next();
    else if (a === "--projects") args.projects = next();
    else if (a === "--no-open") args.open = false;
    else if (a === "--help" || a === "-h") args.help = true;
    else if (a === "--mcp") {
      args.mcp = true;
      args.open = false;
      // An address after it is the Ferrule to relay to.
      const v = argv[i + 1];
      if (v !== undefined && !v.startsWith("-")) args.mcpTo = argv[++i]!;
    }
    else throw new Error(`Unknown option ${a}`);
  }
  if (!Number.isInteger(args.port) || args.port < 1 || args.port > 65535) throw new Error("Invalid --port");
  if (args.mcpTo !== null) args.mcpTo = ferruleAddress(args.mcpTo, args.port);
  return args;
}

/**
 * A Ferrule's address as typed after `--mcp` (v0.5 A10): `server`,
 * `server:4810`, `192.168.1.20` or a full `http://…` address. Without a
 * scheme it's `http://` and, without a port, the Ferrule port.
 */
export function ferruleAddress(typed: string, port = 4810): string {
  const t = typed.trim().replace(/\/+$/, "").replace(/\/mcp$/, "");
  const schemed = /^https?:\/\//i.test(t);
  let url: URL;
  try {
    url = new URL(schemed ? t : `http://${t}`);
  } catch {
    throw new Error(`--mcp: "${typed}" isn't an address`);
  }
  if (!schemed && !url.port) url.port = String(port);
  return url.origin;
}

function openBrowser(url: string): void {
  const cmd =
    process.platform === "win32"
      ? ["cmd", ["/c", "start", "", url]]
      : process.platform === "darwin"
        ? ["open", [url]]
        : ["xdg-open", [url]];
  try {
    const child = spawn(cmd[0] as string, cmd[1] as string[], { detached: true, stdio: "ignore" });
    child.on("error", () => {});
    child.unref();
  } catch {
    // No browser to open; the URL is printed anyway.
  }
}

/** A file shown in its folder (v0.8 E188): Explorer with it selected, Finder, or the folder in the file manager. */
function revealFile(path: string): void {
  const cmd: [string, string[]] =
    process.platform === "win32" ? ["explorer", [`/select,${path}`]] : process.platform === "darwin" ? ["open", ["-R", path]] : ["xdg-open", [dirname(path)]];
  try {
    const child = spawn(cmd[0], cmd[1], { detached: true, stdio: "ignore" });
    child.on("error", () => {});
    child.unref();
  } catch {
    // Nothing to show it with.
  }
}

export async function start(opts: StartOptions = {}): Promise<void> {
  let args: Args;
  try {
    args = parseArgs(opts.argv ?? process.argv.slice(2));
  } catch (e) {
    console.error(String((e as Error).message));
    process.exit(2);
  }
  if (args.help) {
    console.log("ferrule [--port 4810] [--host 127.0.0.1] [--projects <folder>] [--no-open] [--mcp [address]]");
    return;
  }

  if (args.mcp) {
    // stdout carries the protocol; everything else goes to stderr.
    console.log = console.error;
    // Given an address, relay to that Ferrule, on this machine or another (A10).
    if (args.mcpTo) {
      const v = await ferruleAt(args.mcpTo);
      console.error(v ? `Ferrule MCP: relaying to Ferrule ${v} at ${args.mcpTo}` : `Ferrule MCP: relaying to ${args.mcpTo}, which isn't answering yet`);
      await relayStdio(`${args.mcpTo}/mcp`);
      return;
    }
    // If Ferrule is already running, relay to it so the browser and Claude share one server.
    const base = `http://127.0.0.1:${args.port}`;
    if (await ferruleAt(base)) {
      console.error(`Ferrule MCP: relaying to the running Ferrule at ${base}`);
      await relayStdio(`${base}/mcp`);
      return;
    }
  }

  const baseDir = opts.compiled ? dirname(process.execPath) : process.cwd();
  const storage = new Storage(resolve(args.projects ?? join(baseDir, "projects")));
  await storage.init();
  // The template library sits beside the projects folder.
  const library = new Library(resolve(join(storage.dir, "..", "library")));
  // The GA device table lives in the library too, with its pictures.
  const devices = new DeviceLibrary(join(library.dir, "devices"));
  // Design templates there too, a folder of their own.
  const designs = new DesignLibrary(join(library.dir, "design"));
  const assets = opts.assets ?? directoryAssets(resolve(import.meta.dir, "../../dist/web"));
  // Use the requested port, or the next free one.
  let server: ReturnType<typeof Bun.serve> | null = null;
  const local = args.host === "0.0.0.0" || args.host === "::" ? "127.0.0.1" : args.host;
  const pdf = headlessBrowserRenderer();
  const selfUrl = () => `http://${local.includes(":") ? `[${local}]` : local}:${server?.port}`;
  const mcp = new McpServer(
    {
      storage,
      library,
      avoid: loadServerAvoid,
      exportPdf: (id) => exportPdf(storage, pdf, selfUrl(), id),
      viewPage: (id, n) => pdf.screenshot!(`${selfUrl()}/print/${encodeURIComponent(id)}?page=${n}`, 1684, 1191),
    },
    VERSION,
  );
  // Every example on the project list (v0.8 E17), in the order the line gives them; a new version's joins them.
  const examples = {
    "cp-01": async () => buildCp01(await loadServerAvoid()).project,
    "db-01": async () => buildDb01(await loadServerAvoid()).project,
    "cp-02": async () => buildCp02(await loadServerAvoid()).project,
    "ks-01": async () => buildKs01(await loadServerAvoid()).project,
  };
  // How Claude Desktop would start this Ferrule: the exe, or bun with this script.
  const command = opts.compiled
    ? { command: process.execPath, args: ["--mcp"] }
    : { command: process.execPath, args: [resolve(import.meta.dir, "main.ts"), "--mcp"] };
  const quit = () => {
    console.log("Ferrule stopped (Quit Ferrule on the Status page).");
    server?.stop(true);
    process.exit(0);
  };
  // Where the releases are asked of (v0.9 E80); FERRULE_RELEASES points a test elsewhere, or at nothing.
  const updates = new UpdateCheck(VERSION, process.env.FERRULE_RELEASES ?? RELEASES);
  const app = createApp({ storage, library, designs, devices, assets, version: VERSION, pdf, selfUrl, mcp, examples, command, quit, reveal: revealFile, updates: () => updates.updates });
  for (let port = args.port; port < args.port + 20 && !server; port++) {
    try {
      server = Bun.serve({ port, hostname: args.host, fetch: app.fetch, idleTimeout: 120 });
    } catch (e) {
      if ((e as { code?: string }).code !== "EADDRINUSE") throw e;
      // A Ferrule already here: use that one, not a second on the next port (A5). Anything else, move on.
      const there = `http://${local.includes(":") ? `[${local}]` : local}:${port}`;
      const v = await ferruleAt(there);
      if (v === null) continue;
      if (args.mcp) {
        console.error(`Ferrule MCP: relaying to the running Ferrule at ${there}`);
        await relayStdio(`${there}/mcp`);
        return;
      }
      // A different version running asks first (v0.8 E298); the same one, or no one to answer, as before.
      const what = onRunning({ running: v, self: VERSION, open: args.open, mcp: false, terminal: !!process.stdin.isTTY });
      if (what === "ask") {
        const info = await runningInfo(there, v);
        console.log(questionText(info, VERSION));
        const answer = await readAnswer(process.stdin);
        if (answer === "open") {
          openBrowser(`${there}/`);
          setTimeout(() => process.exit(0), 1500);
          return;
        }
        if (answer === "leave") process.exit(0);
        if (info.canQuit && (await askToQuit(there))) console.log(`Closing Ferrule ${info.version}…`);
        else console.log(`Ferrule ${info.version} can't be told to close: close its console window. Waiting for its port…`);
        // Its port comes free as it stops: take it, trying for a while (longer where it's closed by hand).
        const until = Date.now() + (info.canQuit ? 5000 : 120000);
        while (!server && Date.now() < until) {
          await Bun.sleep(250);
          try {
            server = Bun.serve({ port, hostname: args.host, fetch: app.fetch, idleTimeout: 120 });
          } catch (e2) {
            if ((e2 as { code?: string }).code !== "EADDRINUSE") throw e2;
          }
        }
        if (server) break;
        console.error(`Ferrule ${info.version} is still running at ${there}/: close it, then start this one again.`);
        setTimeout(() => process.exit(1), 4000);
        return;
      }
      console.log(`Ferrule ${v} is already running at ${there}/${v === VERSION ? "" : ` (this is ${VERSION})`}.`);
      console.log(args.open ? "Opening it in your browser. This window closes by itself." : "Use that one; this one stops.");
      if (args.open) openBrowser(`${there}/`);
      // Long enough to read before the console window closes.
      setTimeout(() => process.exit(0), args.open ? 4000 : 0);
      return;
    }
  }
  if (!server) {
    console.error(`No free port from ${args.port} to ${args.port + 19}`);
    process.exit(1);
  }

  updates.start();
  const shownHost = args.host === "0.0.0.0" || args.host === "::" ? "localhost" : args.host;
  const url = `http://${shownHost}:${server.port}/`;
  console.log(`Ferrule ${VERSION}`);
  console.log(`Projects: ${storage.dir}`);
  console.log(`Open ${url} in your browser. Close this window to stop Ferrule.`);
  console.log(`MCP for Claude: ${url}mcp`);
  if (args.open) openBrowser(url);
  if (args.mcp) {
    await serveStdio(mcp);
    process.exit(0);
  }
}

/** The version of the Ferrule answering at an address, or null if none does. */
export async function ferruleAt(base: string): Promise<string | null> {
  try {
    const res = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(1500) });
    const body = res.ok ? await res.json() : null;
    return body?.ok === true ? String(body.version ?? "of an earlier build") : null;
  } catch {
    return null;
  }
}

/** Pass stdio MCP messages to a running Ferrule's HTTP endpoint. */
async function relayStdio(url: string): Promise<void> {
  const decoder = new TextDecoder();
  const reader = Bun.stdin.stream().getReader();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      try {
        const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: line });
        if (res.status !== 202) process.stdout.write((await res.text()).trim() + "\n");
      } catch (e) {
        const id = (() => {
          try {
            return JSON.parse(line).id ?? null;
          } catch {
            return null;
          }
        })();
        if (id !== null) {
          process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, error: { code: -32603, message: `Ferrule isn't reachable: ${(e as Error).message}` } }) + "\n");
        }
      }
    }
  }
  process.exit(0);
}

/** Save a project's PDF into an "exports" folder beside the projects folder. */
async function exportPdf(storage: Storage, pdf: PdfRenderer, base: string, id: string): Promise<string> {
  const project = await storage.load(id);
  const bytes = await pdf.render(`${base}/print/${encodeURIComponent(id)}`);
  const dir = resolve(join(storage.dir, "..", "exports"));
  await mkdir(dir, { recursive: true });
  const file = join(dir, `${slugify(project.project.drawingNo || project.project.title || storage.fileName(id))}.pdf`);
  await writeFile(file, bytes);
  return file;
}

if (import.meta.main) await start();

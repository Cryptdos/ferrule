import { networkSheetOnly } from "../core/network";
import { platesToMake } from "../core/platemake";
import { Hono } from "hono";
import { ProjectFormatError } from "../core/validate";
import { type DesignLibrary, type Library, type Storage, StorageError, stampSaved } from "./storage";
import type { DeviceLibrary } from "./devices";
import { routePage } from "../core/routing";
import { routesStale } from "../core/wires";
import type { AssetSource } from "./assets";
import { PdfError, type PdfRenderer } from "./pdf";
import type { McpServer } from "./mcp";
import type { Updates } from "./updates";

export interface AppOptions {
  storage: Storage;
  library?: Library;
  /** Design templates (design-v0.4 §3), in the library's design folder. */
  designs?: DesignLibrary;
  devices?: DeviceLibrary;
  assets?: AssetSource;
  version?: string;
  pdf?: PdfRenderer;
  /** Where the PDF renderer can reach this server, e.g. http://127.0.0.1:4810 */
  selfUrl?: () => string;
  mcp?: McpServer;
  /** Example projects that can be added to the projects folder, by name. */
  examples?: Record<string, () => Promise<import("../core/model").Project>>;
  /** The command that starts Ferrule, for the Claude Desktop settings on the Status page. */
  command?: { command: string; args: string[] };
  /** Stop the server (the Status page's Quit Ferrule). */
  quit?: () => void;
  /** Show a file in its folder, on the machine Ferrule runs on (v0.8 E188); unset where there's none to show it on. */
  reveal?: (path: string) => void;
  /** A newer release, if one is out (v0.9 E80); unset where nothing asks. */
  updates?: () => Updates;
}

/** Only pages served from this machine may call /mcp from a browser (DNS-rebinding guard). */
function localOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  try {
    const h = new URL(origin).hostname;
    return h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h === "::1";
  } catch {
    return false;
  }
}

/** Safe file name for a download. */
function fileName(s: string): string {
  return s.replace(/[^A-Za-z0-9._ -]+/g, "-").trim() || "drawing";
}

/** The pictures sent with a build pack (v0.9 E160): two at most, each a PNG of a sensible size; anything else is left out. */
export function packShotsOf(sent: unknown): string[] {
  const list = (sent as { shots?: unknown } | null)?.shots;
  return (Array.isArray(list) ? list : []).filter((s): s is string => typeof s === "string" && s.length < 16_000_000 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(s)).slice(0, 2);
}

export function createApp({ storage, library, designs, devices, assets, version = "dev", pdf, selfUrl, mcp, examples, command, quit, reveal, updates }: AppOptions): Hono {
  const app = new Hono();

  app.onError((err, c) => {
    if (err instanceof StorageError) return c.json({ error: err.message }, err.status);
    if (err instanceof ProjectFormatError || err instanceof SyntaxError) return c.json({ error: err.message }, 400);
    // A failed export says what Ferrule ran, so it can be run by hand (v0.8 E371).
    if (err instanceof PdfError) return c.json({ error: err.message, ...(err.command ? { command: err.command } : {}) }, 503);
    console.error(err);
    return c.json({ error: "Internal error" }, 500);
  });

  app.get("/api/health", (c) => c.json({ ok: true, version }));
  // A newer release (v0.9 E80): what the last check heard, never waited on.
  app.get("/api/updates", (c) => c.json(updates?.() ?? { any: null, full: null }));

  // The Status page (design-v0.2 §11): what's running where, and whether Claude is connected.
  app.get("/api/status", (c) => {
    const address = selfUrl?.() ?? new URL(c.req.url).origin;
    return c.json({
      version,
      projects: storage.dir,
      address,
      mcpUrl: `${address}/mcp`,
      mcp: mcp?.activity ?? null,
      command: command ?? null,
      canQuit: !!quit,
    });
  });
  app.post("/api/quit", (c) => {
    if (!localOrigin(c.req.header("origin"))) return c.json({ error: "Forbidden origin" }, 403);
    if (!quit) return c.json({ error: "Quit isn't available here" }, 404);
    // Answer first, then stop.
    setTimeout(quit, 200);
    return c.json({ ok: true });
  });

  app.get("/api/projects", async (c) => c.json(await storage.list()));

  // A new project is made from a file name, and nothing else (v0.5 A17).
  app.post("/api/projects", async (c) => {
    const body = await c.req.json().catch(() => ({}));
    const name = typeof body?.name === "string" ? body.name : "";
    return c.json(await storage.create(name, { useDeviceLibrary: body?.useDeviceLibrary !== false }), 201);
  });

  // Files anywhere: open, save as, duplicate, delete, and a folder browser for picking them.
  app.post("/api/projects/open", async (c) => {
    const body = await c.req.json().catch(() => ({}));
    if (typeof body?.path !== "string") return c.json({ error: "No path given" }, 400);
    return c.json({ id: await storage.open(body.path) });
  });
  // A .ferrule file from the user's own machine (v0.5 A9): the body is the file, its name in `?name=`.
  app.post("/api/projects/upload", async (c) => {
    const name = c.req.query("name") ?? "";
    return c.json({ id: await storage.upload(name, await c.req.text()) }, 201);
  });
  app.post("/api/projects/:id/save-as", async (c) => {
    const body = await c.req.json().catch(() => ({}));
    if (typeof body?.path !== "string") return c.json({ error: "No path given" }, 400);
    return c.json({ id: await storage.saveAs(c.req.param("id"), body.path, body.overwrite === true) });
  });
  // A copy asks for its name (v0.5 A8).
  app.post("/api/projects/:id/duplicate", async (c) => {
    const body = await c.req.json().catch(() => ({}));
    return c.json({ id: await storage.duplicate(c.req.param("id"), typeof body?.name === "string" ? body.name : "") }, 201);
  });
  // Rename a project's file where it is (v0.5 A21).
  app.post("/api/projects/:id/rename", async (c) => {
    const body = await c.req.json().catch(() => ({}));
    return c.json({ id: await storage.renameProject(c.req.param("id"), typeof body?.name === "string" ? body.name : "") });
  });
  // A project's backups (v0.5 A12): the copies by date, and one restored into a new project under a name.
  app.get("/api/projects/:id/backups", async (c) => c.json(await storage.backups(c.req.param("id"))));
  app.post("/api/projects/:id/backups/restore", async (c) => {
    const body = await c.req.json().catch(() => ({}));
    if (typeof body?.file !== "string") return c.json({ error: "No backup given" }, 400);
    return c.json({ id: await storage.restoreBackup(c.req.param("id"), body.file, typeof body?.name === "string" ? body.name : "") }, 201);
  });
  // The Deleted folder (v0.5 A16): its projects, Restore under a name, and Delete permanently.
  app.get("/api/deleted", async (c) => c.json(await storage.deleted()));
  app.post("/api/deleted/restore", async (c) => {
    const body = await c.req.json().catch(() => ({}));
    if (typeof body?.file !== "string") return c.json({ error: "No file given" }, 400);
    return c.json({ id: await storage.restore(body.file, typeof body?.name === "string" ? body.name : "") }, 201);
  });
  app.post("/api/deleted/purge", async (c) => {
    const body = await c.req.json().catch(() => ({}));
    if (typeof body?.file !== "string") return c.json({ error: "No file given" }, 400);
    await storage.purge(body.file);
    return c.json({ ok: true });
  });
  app.delete("/api/projects/:id", async (c) => {
    await storage.remove(c.req.param("id"), c.req.query("file") === "1");
    return c.json({ ok: true });
  });
  app.get("/api/projects/:id/file", async (c) => {
    const id = c.req.param("id");
    const project = await storage.load(id);
    // Downloaded under its own file name (v0.5 A17).
    const name = storage.fileName(id) + ".ferrule";
    return new Response(JSON.stringify(stampSaved(project), null, 1), {
      headers: { "content-type": "application/json", "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" },
    });
  });
  // The project with its first sheet only: the picture on its row in the project list (v0.6 E23).
  app.get("/api/projects/:id/first-sheet", async (c) => {
    const project = await storage.load(c.req.param("id"));
    return c.json({ ...project, pages: project.pages.slice(0, 1) });
  });
  app.get("/api/browse", async (c) => c.json(await storage.browse(c.req.query("path") || undefined)));

  app.get("/api/projects/:id", async (c) => {
    const id = c.req.param("id");
    const project = await storage.load(id);
    c.header("x-ferrule-version", storage.version(id));
    c.header("x-ferrule-file", encodeURIComponent(storage.fileName(id)));
    // Where its file is (v0.8 E188): said in the Project window and on hovering its name. Nothing is kept for it.
    c.header("x-ferrule-path", encodeURIComponent(storage.path(id)));
    return c.json(project);
  });

  // *Show in folder* (v0.8 E188): the project's file shown in its folder, on the machine Ferrule runs on.
  app.post("/api/projects/:id/reveal", (c) => {
    const id = c.req.param("id");
    if (!reveal) return c.json({ error: "There's no folder to show it in on this server" }, 501);
    reveal(storage.path(id));
    return c.json({ ok: true });
  });

  app.put("/api/projects/:id", async (c) => {
    const id = c.req.param("id");
    const saved = await storage.save(id, await c.req.json(), c.req.header("if-match") || undefined);
    return c.json({ ok: true, id: saved.id, version: storage.version(id) });
  });

  // Server-sent events: tells an open editor when its project's file changes.
  app.get("/api/projects/:id/events", (c) => {
    const id = c.req.param("id");
    storage.version(id);
    let unsubscribe = () => {};
    let ping: ReturnType<typeof setInterval>;
    const enc = new TextEncoder();
    // The editor's gone when its connection closes: stop listening at once, so the project no longer counts as open (A21).
    c.req.raw.signal?.addEventListener("abort", () => {
      unsubscribe();
      clearInterval(ping);
    });
    const stream = new ReadableStream({
      start(controller) {
        const send = (s: string) => {
          try {
            controller.enqueue(enc.encode(s));
          } catch {
            unsubscribe();
            clearInterval(ping);
          }
        };
        send(`event: hello\ndata: ${storage.version(id)}\n\n`);
        unsubscribe = storage.subscribe(id, (v) => send(`event: changed\ndata: ${v}\n\n`));
        ping = setInterval(() => send(`: ping\n\n`), 25_000);
      },
      cancel() {
        unsubscribe();
        clearInterval(ping);
      },
    });
    return new Response(stream, {
      headers: { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" },
    });
  });

  /** Pictures sent with a build pack for its front page (v0.9 E160), held while that one PDF is made. */
  const packShots = new Map<string, string[]>();
  app.on(["GET", "POST"], "/api/projects/:id/pdf", async (c) => {
    const id = c.req.param("id");
    const sent: unknown = c.req.method === "POST" ? await c.req.json().catch(() => null) : null;
    const project = await storage.load(id);
    if (!pdf || !selfUrl) throw new PdfError("PDF export isn't available on this server");
    // One drawing, in black and white (v0.8 E140, E152): nothing is asked.
    // `?network=1` (v0.8 E294): the network diagram alone, named for the set with *network* after it.
    // `?plates=1` (v0.8 E4): every plate for the engraver, named with *label plates* after it; none, and nothing's made.
    const network = c.req.query("network") === "1";
    const plates = !network && c.req.query("plates") === "1";
    // `?pack=1` (v0.8 E383): the build pack, a stage a page, named with *build pack* after it.
    const pack = !network && !plates && c.req.query("pack") === "1";
    // `?layouts=notes|plain` (v0.9 E1): the panel's surfaces a page each, apart from the set, named with *layouts* after it.
    const lq = c.req.query("layouts");
    const layouts = !network && !plates && !pack && (lq === "notes" || lq === "plain") ? lq : null;
    if (layouts && !project.pages.some((pg) => pg.surface)) return c.json({ error: "There are no surfaces under Panel to export" }, 400);
    if (plates && !platesToMake(project).length) return c.json({ error: "There are no label plates in this project to export" }, 400);
    if (pack && !project.pages.some((pg) => pg.ga && pg.ga.view !== "detail")) return c.json({ error: "There's no layout in this project to build from" }, 400);
    const what = network ? "the network diagram" : plates ? "the label plates" : pack ? "the build pack" : layouts ? "the layouts" : "the sheets";
    const shots = pack ? packShotsOf(sent) : [];
    const held = shots.length ? crypto.randomUUID() : "";
    if (held) packShots.set(held, shots);
    const bytes = await pdf.render(`${selfUrl()}/print/${encodeURIComponent(id)}${network ? "?network=1" : plates ? "?plates=1" : pack ? `?pack=1${held ? `&shots=${held}` : ""}` : layouts ? `?layouts=${layouts}` : ""}`, what).finally(() => void packShots.delete(held));
    const name = fileName(project.project.drawingNo || project.project.title || storage.fileName(id)) + (network ? " network" : plates ? " label plates" : pack ? " build pack" : layouts ? " layouts" : "") + ".pdf";
    return new Response(new Blob([bytes as Uint8Array<ArrayBuffer>]), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="${name}"`,
        "cache-control": "no-store",
      },
    });
  });

  if (examples) {
    app.get("/api/examples", (c) => c.json(Object.keys(examples)));
    // Adds a fresh copy of an example to the projects folder.
    app.post("/api/examples/:name", async (c) => {
      const make = examples[c.req.param("name")];
      if (!make) return c.json({ error: "No such example" }, 404);
      const project = await make();
      // Under its own name, so adding it a second time is refused as any taken name is (v0.5 A8).
      // A copy of the example, so a serial of its own (v0.8 E7).
      return c.json({ id: await storage.add(c.req.param("name").toUpperCase(), project, { copy: true }) }, 201);
    });
  }

  if (library) {
    app.get("/api/library", async (c) => c.json(await library.list()));
    app.get("/api/library/:file", async (c) => c.json(await library.load(c.req.param("file"))));
    app.post("/api/library", async (c) => c.json({ file: await library.save(await c.req.json()) }, 201));
  }

  if (designs) {
    // Design templates: the engineer's own rows, a list apart from Draft's templates.
    app.get("/api/design-templates", async (c) => c.json(await designs.list()));
    app.get("/api/design-templates/:file", async (c) => c.json(await designs.load(c.req.param("file"))));
    app.post("/api/design-templates", async (c) => c.json({ file: await designs.save(await c.req.json()) }, 201));
    app.delete("/api/design-templates/:file", async (c) => {
      await designs.remove(c.req.param("file"));
      return c.json({ ok: true });
    });
  }

  if (devices) {
    // The shared device table for GA sheets.
    app.get("/api/devices", async (c) => c.json(await devices.list()));
    app.post("/api/devices", async (c) => c.json(await devices.add(await c.req.json()), 201));
    app.put("/api/devices/:id", async (c) => c.json(await devices.update(c.req.param("id"), await c.req.json())));
    app.delete("/api/devices/:id", async (c) => {
      await devices.remove(c.req.param("id"));
      return c.json({ ok: true });
    });
    app.post("/api/devices/:id/files", async (c) => {
      const name = c.req.query("name") ?? "file";
      const data = new Uint8Array(await c.req.arrayBuffer());
      return c.json(await devices.addFile(c.req.param("id"), name, data), 201);
    });
    app.delete("/api/devices/:id/files/:name", async (c) => c.json(await devices.removeFile(c.req.param("id"), c.req.param("name"))));
    app.get("/api/devices/:id/files/:name", async (c) => {
      const { data, type } = await devices.readFile(c.req.param("id"), c.req.param("name"));
      return c.body(data as unknown as ArrayBuffer, 200, { "content-type": type, "content-disposition": `inline; filename="${c.req.param("name").replace(/[^\x20-\x7e]|"/g, "_")}"` });
    });
  }

  app.all("/api/*", (c) => c.json({ error: "Not found" }, 404));

  if (mcp) {
    app.post("/mcp", async (c) => {
      if (!localOrigin(c.req.header("origin"))) return c.json({ error: "Forbidden origin" }, 403);
      let body: unknown;
      try {
        body = await c.req.json();
      } catch {
        return c.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
      }
      const reply = await mcp.handle(body);
      return reply ? c.json(reply) : c.body(null, 202);
    });
    // No server-to-client stream: everything is request/response.
    app.on(["GET", "DELETE"], "/mcp", (c) => c.body(null, 405));
  }

  // Print view: the UI page with the project embedded, so a headless
  // browser can render it without waiting on further requests.
  app.get("/print/:id", async (c) => {
    const loaded = await storage.load(c.req.param("id"));
    // The network diagram by itself (v0.8 E294): one sheet that isn't in the set, printed alone.
    const alone = c.req.query("network") === "1" ? networkSheetOnly(loaded) : null;
    const project = alone?.project ?? loaded;
    // Wires whose parts changed shape since they were routed are routed again for the print.
    const stale = project.pages.filter(routesStale);
    if (stale.length) {
      const avoid = await (await import("./avoid")).loadServerAvoid();
      for (const page of stale) routePage(avoid, page);
    }
    const index = await assets?.get("/index.html");
    if (!index) return c.text("UI not built", 500);
    const html = await index.text();
    const data = JSON.stringify(project).replace(/</g, "\\u003c");
    const auto = c.req.query("autoprint") === "1";
    const solo = Number(c.req.query("page")) || 0;
    const only = alone ? `window.__FERRULE_ONLY__=${JSON.stringify(alone.pages)};` : c.req.query("plates") === "1" ? "window.__FERRULE_PLATES__=true;" : c.req.query("pack") === "1" ? `window.__FERRULE_PACK__=true;window.__FERRULE_SHOTS__=${JSON.stringify(packShots.get(c.req.query("shots") ?? "") ?? [])};` : c.req.query("layouts") === "notes" || c.req.query("layouts") === "plain" ? `window.__FERRULE_LAYOUTS__=${JSON.stringify(c.req.query("layouts"))};` : "";
    const inject = `<script>window.__FERRULE_PRINT__=${data};window.__FERRULE_AUTOPRINT__=${auto};window.__FERRULE_SOLO__=${solo};${only}</script>`;
    return c.html(html.replace("</head>", `${inject}</head>`));
  });

  if (assets) {
    app.get("*", async (c) => {
      const res = (await assets.get(c.req.path)) ?? (await assets.get("/index.html"));
      return res ?? c.text("Not found", 404);
    });
  }

  return app;
}

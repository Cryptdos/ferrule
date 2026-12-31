import { afterAll, beforeAll, describe, expect, test } from "bun:test";
/** Building CP-02 takes longer than bun\'s 5 s default on a slow machine (v0.8.x3 step 0). */
const CP02_TIMEOUT = 30_000;
import { mkdtemp, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PdfError } from "./pdf";
import { createApp } from "./app";
import { Storage } from "./storage";

let dir: string;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "ferrule-test-"));
  const storage = new Storage(dir);
  await storage.init();
  app = createApp({ storage });
});
afterAll(() => rm(dir, { recursive: true, force: true }));

const json = (body: unknown) => ({ method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });

describe("project API", () => {
  test("create, list, load, save", async () => {
    const created = await (await app.request("/api/projects", json({ name: "Fan Panel" }))).json();
    expect(created.id).toBe("fan-panel");

    // A name already taken is refused, compared as file names (v0.5 A8).
    const again = await app.request("/api/projects", json({ name: "fan-panel" }));
    expect(again.status).toBe(409);
    expect((await again.json()).error).toMatch(/A file by that name already exists/);
    expect((await app.request("/api/projects", json({ name: "Fan: Panel" }))).status).toBe(400);
    await app.request("/api/projects", json({ name: "Fan Panel 2" }));

    const list = await (await app.request("/api/projects")).json();
    expect(list.map((p: { id: string }) => p.id).sort()).toEqual(["fan-panel", "fan-panel-2"]);
    expect(list.map((p: { name: string }) => p.name).sort()).toEqual(["Fan Panel", "Fan Panel 2"]);
    expect(await readdir(dir)).toContain("Fan Panel.ferrule");

    created.project.client = "ACME";
    const put = await app.request("/api/projects/fan-panel", { method: "PUT", body: JSON.stringify(created) });
    expect(put.status).toBe(200);
    const loaded = await (await app.request("/api/projects/fan-panel")).json();
    expect(loaded.project.client).toBe("ACME");
    expect(await readdir(dir)).toContain("Fan Panel.ferrule.bak");
  });

  test("rejects bad ids, bad data and mismatched ids", async () => {
    expect((await app.request("/api/projects/..%2Fetc")).status).toBe(400);
    expect((await app.request("/api/projects/missing")).status).toBe(404);
    const bad = await app.request("/api/projects/fan-panel", { method: "PUT", body: JSON.stringify({ hello: 1 }) });
    expect(bad.status).toBe(400);
    const p = await (await app.request("/api/projects/fan-panel")).json();
    const wrong = await app.request("/api/projects/fan-panel-2", { method: "PUT", body: JSON.stringify(p) });
    expect(wrong.status).toBe(400);
  });
});

describe("PDF export", () => {
  test("prints the project's print page and names the file after the drawing", async () => {
    const storage = new Storage(dir);
    const urls: string[] = [];
    const pdfApp = createApp({
      storage,
      selfUrl: () => "http://127.0.0.1:9999",
      pdf: {
        async render(url) {
          urls.push(url);
          return new TextEncoder().encode("%PDF-1.4 fake");
        },
      },
    });
    const p = await storage.load("fan-panel");
    p.project.drawingNo = "CP-01/E/001";
    await storage.save("fan-panel", p);
    const res = await pdfApp.request("/api/projects/fan-panel/pdf");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toContain('filename="CP-01-E-001.pdf"');
    expect(urls).toEqual(["http://127.0.0.1:9999/print/fan-panel"]);
  });

  test("the network diagram by itself (E294): its own print page, one sheet; named for the set with network after it", async () => {
    const storage = new Storage(dir);
    const urls: string[] = [];
    const pdfApp = createApp({
      storage,
      selfUrl: () => "http://127.0.0.1:9999",
      pdf: {
        async render(url) {
          urls.push(url);
          return new TextEncoder().encode("%PDF-1.4 fake");
        },
      },
    });
    const res = await pdfApp.request("/api/projects/fan-panel/pdf?network=1");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toContain('filename="CP-01-E-001 network.pdf"');
    expect(urls).toEqual(["http://127.0.0.1:9999/print/fan-panel?network=1"]);
    const html = "<html><head></head><body></body></html>";
    const a = createApp({ storage, assets: { get: async (path) => (path === "/index.html" ? new Response(html) : null) } });
    const text = await (await a.request("/print/fan-panel?network=1")).text();
    const data = JSON.parse(/__FERRULE_PRINT__=(.*?);window\.__FERRULE_AUTOPRINT__/.exec(text)![1]!);
    // A page a part (v0.8 E325): this one fits one.
    const only = JSON.parse(/__FERRULE_ONLY__=(\[.*?\]);/.exec(text)![1]!) as string[];
    expect(only).toHaveLength(1);
    const sheet = data.pages.find((p: { id: string }) => p.id === only[0]);
    expect([sheet.title, sheet.alone, sheet.elements[0].symbol]).toEqual(["Network diagram", true, "netmap"]);
    // Nothing is added to the project.
    expect((await storage.load("fan-panel")).pages.some((p) => p.title === "Network diagram")).toBe(false);
  });

  test("E371: a failed export says what it was making and the command it ran; the plates' print view opens by itself", async () => {
    const storage = new Storage(dir);
    const asked: (string | undefined)[] = [];
    const pdfApp = createApp({
      storage,
      selfUrl: () => "http://127.0.0.1:9999",
      pdf: {
        async render(_url, what) {
          asked.push(what);
          throw new PdfError(`msedge.exe couldn't make ${what} as a PDF: it stopped with code 0 without writing a file.`, "msedge.exe --headless --no-proxy-server");
        },
      },
    });
    const res = await pdfApp.request("/api/projects/fan-panel/pdf?network=1");
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({
      error: "msedge.exe couldn't make the network diagram as a PDF: it stopped with code 0 without writing a file.",
      command: "msedge.exe --headless --no-proxy-server",
    });
    await pdfApp.request("/api/projects/fan-panel/pdf");
    expect(asked).toEqual(["the network diagram", "the sheets"]);
    // The way round asks the print page for what was asked for, as Print → Save as PDF does.
    const html = "<html><head></head><body></body></html>";
    const a = createApp({ storage, assets: { get: async (path) => (path === "/index.html" ? new Response(html) : null) } });
    const plates = await (await a.request("/print/fan-panel?autoprint=1&plates=1")).text();
    expect(plates).toContain("window.__FERRULE_PLATES__=true;");
    expect(plates).toContain("window.__FERRULE_AUTOPRINT__=true");
  });

  test("print page embeds the project", async () => {
    const storage = new Storage(dir);
    const html = "<html><head></head><body></body></html>";
    const a = createApp({ storage, assets: { get: async (path) => (path === "/index.html" ? new Response(html) : null) } });
    const res = await a.request("/print/fan-panel");
    const text = await res.text();
    expect(text).toContain("window.__FERRULE_PRINT__=");
    expect(text).toContain('"id":"fan-panel"');
  });

  test("without a renderer the API says so", async () => {
    const res = await app.request("/api/projects/fan-panel/pdf");
    expect(res.status).toBe(503);
  });
});

describe("template library", () => {
  test("save, list, load", async () => {
    const { Library } = await import("./storage");
    const { saveSheetTemplate } = await import("../core/templates");
    const { addPlant, placePlantView } = await import("../core/ops");
    const lib = new Library(join(dir, "library"));
    const a = createApp({ storage: new Storage(dir), library: lib });
    const p = await new Storage(dir).load("fan-panel");
    const sf = addPlant(p, "SF-01", "Fan", ["U", "V", "W"]);
    placePlantView(p, p.pages[0]!.id, sf.id, [20, 100]);
    const t = saveSheetTemplate(p, p.pages[0]!.id, "Fan starter");
    const res = await a.request("/api/library", { method: "POST", body: JSON.stringify(t) });
    expect(res.status).toBe(201);
    expect((await res.json()).file).toBe("fan-starter");
    const list = await (await a.request("/api/library")).json();
    expect(list).toEqual([{ file: "fan-starter", name: "Fan starter", kind: "sheet", plant: ["SF-01"] }]);
    const back = await (await a.request("/api/library/fan-starter")).json();
    expect(back.elements).toHaveLength(1);
    expect((await a.request("/api/library/nope")).status).toBe(404);
  });
});

describe("examples", () => {
  test("adds a copy of an example project", async () => {
    const { buildCp01 } = await import("../bench/cp01");
    const a = createApp({ storage: new Storage(dir), examples: { "cp-01": async () => buildCp01(null).project } });
    const res = await a.request("/api/examples/cp-01", { method: "POST" });
    expect(res.status).toBe(201);
    const { id } = await res.json();
    const p = await (await a.request(`/api/projects/${id}`)).json();
    expect(p.pages.filter((x: { surface?: true }) => !x.surface)).toHaveLength(37);
    expect((await a.request("/api/examples/nope", { method: "POST" })).status).toBe(404);
  });

  test("every example is on the list and adds under its name (v0.8 E17); a second time is refused", async () => {
    const { buildDb01 } = await import("../bench/db01");
    const { buildCp02 } = await import("../bench/cp02");
    const a = createApp({ storage: new Storage(dir), examples: { "db-01": async () => buildDb01(null).project, "cp-02": async () => buildCp02(null).project } });
    expect(await (await a.request("/api/examples")).json()).toEqual(["db-01", "cp-02"]);
    for (const [name, sheets] of [["db-01", 14], ["cp-02", 34]] as const) {
      const res = await a.request(`/api/examples/${name}`, { method: "POST" });
      expect(res.status).toBe(201);
      const { id } = await res.json();
      const p = await (await a.request(`/api/projects/${id}`)).json();
      expect(p.pages.filter((x: { surface?: true }) => !x.surface)).toHaveLength(sheets);
      expect((await a.request(`/api/examples/${name}`, { method: "POST" })).status).toBe(409);
    }
  }, CP02_TIMEOUT);
});

describe("project files anywhere", () => {
  test("save as, open, list, duplicate, delete, browse", async () => {
    const elsewhere = await mkdtemp(join(tmpdir(), "ferrule-elsewhere-"));
    try {
      const created = await (await app.request("/api/projects", json({ name: "Kitchen Panel" }))).json();
      // Save As puts a copy somewhere else and gives it its own id.
      const saved = await (await app.request(`/api/projects/${created.id}/save-as`, json({ path: join(elsewhere, "Kitchen") }))).json();
      expect(saved.id).toMatch(/^kitchen-[0-9a-f]{6}$/);
      expect(await readdir(elsewhere)).toContain("Kitchen.ferrule");
      // A second Save As to the same name is refused unless asked to overwrite.
      expect((await app.request(`/api/projects/${created.id}/save-as`, json({ path: join(elsewhere, "Kitchen.ferrule") }))).status).toBe(409);
      // It's on the list, from elsewhere, and opens again by its path to the same id.
      const list = await (await app.request("/api/projects")).json();
      expect(list.find((p: { id: string }) => p.id === saved.id).where).toBe("elsewhere");
      const opened = await (await app.request("/api/projects/open", json({ path: join(elsewhere, "Kitchen.ferrule") }))).json();
      expect(opened.id).toBe(saved.id);
      const loaded = await (await app.request(`/api/projects/${saved.id}`)).json();
      expect(loaded.id).toBe(saved.id);
      // The folder browser lists it.
      const listing = await (await app.request(`/api/browse?path=${encodeURIComponent(elsewhere)}`)).json();
      expect(listing.files.map((f: { name: string }) => f.name)).toEqual(["Kitchen.ferrule"]);
      // Duplicate, then delete: the file moves to Deleted, not destroyed.
      // Duplicate asks for the copy's name (v0.5 A8): none, or one taken, is refused.
      expect((await app.request(`/api/projects/${created.id}/duplicate`, { method: "POST" })).status).toBe(400);
      expect((await app.request(`/api/projects/${created.id}/duplicate`, json({ name: "kitchen panel" }))).status).toBe(409);
      const dup = await (await app.request(`/api/projects/${created.id}/duplicate`, json({ name: "Kitchen Panel, rev B" }))).json();
      expect(dup.id).toBe("kitchen-panel-rev-b");
      expect(await readdir(dir)).toContain("Kitchen Panel, rev B.ferrule");
      expect((await app.request(`/api/projects/${dup.id}?file=1`, { method: "DELETE" })).status).toBe(200);
      expect((await readdir(join(dir, "Deleted"))).filter((f) => f.endsWith(".ferrule"))).toHaveLength(1);
      // Removing one from elsewhere from the list leaves its file alone.
      expect((await app.request(`/api/projects/${saved.id}`, { method: "DELETE" })).status).toBe(200);
      expect(await readdir(elsewhere)).toContain("Kitchen.ferrule");
    } finally {
      await rm(elsewhere, { recursive: true, force: true });
    }
  });
});

describe("device library", () => {
  test("add, edit, attach a picture (a datasheet is refused), read it back, delete", async () => {
    const { DeviceLibrary } = await import("./devices");
    const devices = new DeviceLibrary(join(dir, "library", "devices"));
    const a = createApp({ storage: new Storage(dir), devices });
    const res = await a.request("/api/devices", json({ name: "Relay 4CO", maker: "Maker", part: "1234567", kind: "relay", w: 30.6, h: 101.8, d: 82.3 }));
    expect(res.status).toBe(201);
    const dev = await res.json();
    expect(dev.id).toBe("relay-4co-1234567");
    expect((await a.request("/api/devices", json({ name: "" }))).status).toBe(400);

    const put = await a.request(`/api/devices/${dev.id}`, { method: "PUT", body: JSON.stringify({ h: 100 }), headers: { "content-type": "application/json" } });
    expect((await put.json()).h).toBe(100);

    // v0.8 E14: pictures only. A PDF is refused with the reason.
    const pdf = new TextEncoder().encode("%PDF-1.4 fake");
    const up = await a.request(`/api/devices/${dev.id}/files?name=${encodeURIComponent("Relay datasheet.pdf")}`, { method: "POST", body: pdf });
    expect(up.status).toBe(400);
    expect((await up.json()).error).toMatch(/^Pictures only/);
    const pic = await a.request(`/api/devices/${dev.id}/files?name=photo.webp`, { method: "POST", body: new Uint8Array([82, 73, 70, 70]) });
    expect(pic.status).toBe(201);
    const withFiles = await pic.json();
    expect(withFiles.files).toEqual([{ name: "photo.webp", bytes: 4 }]);
    expect((await a.request(`/api/devices/${dev.id}/files?name=evil.exe`, { method: "POST", body: pdf })).status).toBe(400);

    const got = await a.request(`/api/devices/${dev.id}/files/photo.webp`);
    expect(got.headers.get("content-type")).toBe("image/webp");

    // A fresh library object reads the same file back.
    const again = await new DeviceLibrary(join(dir, "library", "devices")).list();
    expect(again[0]!.files).toHaveLength(1);

    await a.request(`/api/devices/${dev.id}/files/photo.webp`, { method: "DELETE" });
    expect((await (await a.request("/api/devices")).json())[0].files).toHaveLength(0);
    await a.request(`/api/devices/${dev.id}`, { method: "DELETE" });
    expect(await (await a.request("/api/devices")).json()).toEqual([]);
  });

  test("v0.8 E114: every library device has a serial, kept on an edit, kept from a project when it's free", async () => {
    const { DeviceLibrary } = await import("./devices");
    const { writeFile, mkdir } = await import("node:fs/promises");
    const at = join(dir, "lib-e114");
    await mkdir(at, { recursive: true });
    // A library written before serials: each is given one as it's read, and keeps it.
    await writeFile(join(at, "devices.json"), JSON.stringify({ devices: [{ id: "a", name: "A" }, { id: "b", name: "B" }] }));
    const lib = new DeviceLibrary(at);
    const [a, b] = await lib.list();
    expect(a!.serial).toMatch(/^[A-Z0-9]{8}$/);
    expect(b!.serial).not.toBe(a!.serial);
    expect((await new DeviceLibrary(at).list())[0]!.serial).toBe(a!.serial);
    // An edit never changes it, even if one's sent.
    expect((await lib.update("a", { serial: "ZZZZ2345", va: 2 })).serial).toBe(a!.serial);
    // A device sent from a project keeps its serial; one the library has already is given a new one.
    expect((await lib.add({ name: "C", serial: "QQQQ2345" })).serial).toBe("QQQQ2345");
    const d = await lib.add({ name: "D", serial: "QQQQ2345" });
    expect(d.serial).not.toBe("QQQQ2345");
    expect(d.serial).toMatch(/^[A-Z0-9]{8}$/);
  });

  test("a library entry kept with a datasheet is read without it, and the file is left alone", async () => {
    const { parseDeviceFile } = await import("../core/devices");
    expect(parseDeviceFile({ name: "Relay datasheet.pdf", type: "datasheet", bytes: 10 })).toBeNull();
    expect(parseDeviceFile({ name: "photo.jpg", type: "picture", bytes: 10 })).toEqual({ name: "photo.jpg", bytes: 10 });
  });

  test("a new project can leave the library out", async () => {
    const created = await (await app.request("/api/projects", json({ name: "No lib", useDeviceLibrary: false }))).json();
    expect(created.useDeviceLibrary).toBe(false);
  });
});

describe("save as", () => {
  test("refuses to replace a file unless asked, and keeps the old one as .bak", async () => {
    const { existsSync } = await import("node:fs");
    const p = await (await app.request("/api/projects", json({ name: "Save as test" }))).json();
    const target = join(dir, "elsewhere", "copy.ferrule");
    const post = (overwrite?: boolean) => app.request(`/api/projects/${p.id}/save-as`, json({ path: target, ...(overwrite ? { overwrite } : {}) }));
    expect((await post()).status).toBe(200);
    expect((await post()).status).toBe(409);
    expect((await post(true)).status).toBe(200);
    expect(existsSync(target + ".bak")).toBe(true);
  });
});

describe("v0.5 step 1: the project list", () => {
  test("A45: Delete takes the previous save with it", async () => {
    const d = await mkdtemp(join(tmpdir(), "ferrule-del-"));
    try {
      const storage = new Storage(d);
      await storage.init();
      const p = await storage.create("Pump room");
      await storage.save(p.id, p);
      expect(await readdir(d)).toContain("Pump room.ferrule.bak");
      await storage.remove(p.id, true);
      expect((await readdir(d)).filter((f) => f.startsWith("Pump room"))).toEqual([]);
      const bin = await readdir(join(d, "Deleted"));
      expect(bin.filter((f) => f.endsWith(".ferrule"))).toHaveLength(1);
      expect(bin.filter((f) => f.endsWith(".ferrule.bak"))).toEqual([`${bin.find((f) => f.endsWith(".ferrule"))}.bak`]);
    } finally {
      await rm(d, { recursive: true, force: true });
    }
  });

  test("A49: a new project is dated the day it's made", async () => {
    const d = await mkdtemp(join(tmpdir(), "ferrule-date-"));
    try {
      const storage = new Storage(d);
      await storage.init();
      const p = await storage.create("Plant room");
      const today = new Date().toLocaleDateString("en-GB");
      expect(p.project.drawnDate).toBe(today);
      expect(p.revisions).toEqual([expect.objectContaining({ rev: "A", date: today, description: "First issue" })]);
    } finally {
      await rm(d, { recursive: true, force: true });
    }
  });
});

describe("projects of another format (v0.5 A30)", () => {
  test("are listed with the Ferrule they need, and refused plainly", async () => {
    const d = await mkdtemp(join(tmpdir(), "ferrule-old-"));
    try {
      await Bun.write(join(d, "old-panel.ferrule"), JSON.stringify({ format: "ferrule", version: 3, savedBy: "0.4.5", id: "old-panel", pages: [] }));
      const storage = new Storage(d);
      await storage.init();
      const a = createApp({ storage });
      const list = await (await a.request("/api/projects")).json();
      expect(list).toHaveLength(1);
      expect(list[0].id).toBe("old-panel");
      expect(list[0].error).toMatch(/^Not opened\. This file needs Ferrule 0\.4\.5\./);
      const res = await a.request("/api/projects/old-panel");
      expect(res.status).toBe(400);
      expect((await res.json()).error).toMatch(/needs Ferrule 0\.4\.5/);
    } finally {
      await rm(d, { recursive: true, force: true });
    }
  });
});

describe("status page", () => {
  test("says what's running, whether Claude is connected, and can quit", async () => {
    const { McpServer } = await import("./mcp");
    const storage = new Storage(dir);
    const mcp = new McpServer({ storage } as never, "9.9.9");
    let quit = 0;
    const a = createApp({ storage, mcp, version: "9.9.9", selfUrl: () => "http://127.0.0.1:4810", command: { command: "ferrule.exe", args: ["--mcp"] }, quit: () => quit++ });
    let s = await (await a.request("/api/status")).json();
    expect(s.version).toBe("9.9.9");
    expect(s.projects).toBe(dir);
    expect(s.mcpUrl).toBe("http://127.0.0.1:4810/mcp");
    expect(s.mcp.connectedAt).toBeUndefined();
    await a.request("/mcp", json({ jsonrpc: "2.0", id: 1, method: "initialize", params: { clientInfo: { name: "claude-ai" } } }));
    await a.request("/mcp", json({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "list_projects", arguments: {} } }));
    s = await (await a.request("/api/status")).json();
    expect(s.mcp.client).toBe("claude-ai");
    expect(s.mcp.lastTool).toBe("list_projects");
    expect(s.command.args).toEqual(["--mcp"]);
    expect((await a.request("/api/quit", { method: "POST", headers: { origin: "http://evil.example" } })).status).toBe(403);
    expect((await a.request("/api/quit", { method: "POST" })).status).toBe(200);
    await new Promise((r) => setTimeout(r, 300));
    expect(quit).toBe(1);
  });
});

describe("Design templates (design-v0.4 §3)", () => {
  test("start empty; saved, listed with their counts, loaded and deleted, in a folder of their own", async () => {
    const { DesignLibrary } = await import("./storage");
    const lib = new DesignLibrary(join(dir, "library", "design"));
    const a = createApp({ storage: new Storage(dir), designs: lib });
    expect(await (await a.request("/api/design-templates")).json()).toEqual([]);
    const t = {
      name: "Pump, flow proved",
      plant: [{ id: "p1", tag: "P1", prefix: "P", description: "Pump", terminals: [], system: "X", points: [{ name: "fault", form: "contact", pins: [], channel: { module: "m", point: "DI1" } }] }],
    };
    const res = await a.request("/api/design-templates", { method: "POST", body: JSON.stringify(t) });
    expect(res.status).toBe(201);
    const { file } = await res.json();
    const list = await (await a.request("/api/design-templates")).json();
    expect(list).toEqual([{ file, name: "Pump, flow proved", plant: ["P1"], total: { DI: 1, DO: 0, AI: 0, AO: 0, UI: 0, UIO: 0 }, what: ["Pump"], points: 1 }]);
    const back = await (await a.request(`/api/design-templates/${file}`)).json();
    expect(back.plant[0].system).toBeUndefined();
    expect(back.plant[0].points[0].channel).toBeUndefined();
    expect((await readdir(join(dir, "library", "design"))).length).toBe(1);
    await a.request(`/api/design-templates/${file}`, { method: "DELETE" });
    expect(await (await a.request("/api/design-templates")).json()).toEqual([]);
    expect((await a.request("/api/design-templates/nope")).status).toBe(404);
  });
});

describe("v0.8 E188: the project says which file it is", () => {
  test("loading a project gives its file's full path; Show in folder shows it where there's a way to", async () => {
    await app.request("/api/projects", json({ name: "Which File" }));
    const got = await app.request("/api/projects/which-file");
    expect(decodeURIComponent(got.headers.get("x-ferrule-path") ?? "")).toBe(join(dir, "Which File.ferrule"));
    // No way to show a folder on this server: it says so.
    expect((await app.request("/api/projects/which-file/reveal", { method: "POST" })).status).toBe(501);
    // With one, it's given the file's path.
    let shown = "";
    const storage = new Storage(dir);
    await storage.init();
    const withReveal = createApp({ storage, reveal: (p) => (shown = p) });
    expect((await withReveal.request("/api/projects/which-file/reveal", { method: "POST" })).status).toBe(200);
    expect(shown).toBe(join(dir, "Which File.ferrule"));
  });
});

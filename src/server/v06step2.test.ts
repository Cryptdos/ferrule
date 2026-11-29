/** v0.6 step 2: a project's row on the list (E23). */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
const json = (body: unknown, method = "POST") => ({ method, body: JSON.stringify(body), headers: { "content-type": "application/json" } });

describe("v0.6 step 2: the project list's rows (E23)", () => {
  test("the list gives each project's panel name, client and latest revision; its first sheet comes on its own", async () => {
    const { id } = await (await app.request("/api/projects", json({ name: "Pump Panel" }))).json();
    const p = await (await app.request(`/api/projects/${id}`)).json();
    p.project.panelName = "PP-01 PUMP CONTROL PANEL";
    p.project.client = "Example Client";
    p.revisions.push({ rev: "B", date: "", drawnBy: "", description: "Second issue", clouds: [] });
    p.pages.push({ ...p.pages[0], id: "second" });
    expect((await app.request(`/api/projects/${id}`, json(p, "PUT"))).status).toBe(200);
    const row = (await (await app.request("/api/projects")).json()).find((r: { id: string }) => r.id === id);
    expect(row).toMatchObject({ name: "Pump Panel", panelName: "PP-01 PUMP CONTROL PANEL", client: "Example Client", revision: "B", pages: 2 });
    const first = await (await app.request(`/api/projects/${id}/first-sheet`)).json();
    expect(first.pages.map((x: { id: string }) => x.id)).toEqual([p.pages[0].id]);
    expect(first.project.panelName).toBe("PP-01 PUMP CONTROL PANEL");
  });
});

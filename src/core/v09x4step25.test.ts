/** v0.9.x4 step 25: E160, the finished panel on the build pack's front page. */
import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp, packShotsOf } from "../server/app";
import { Storage } from "../server/storage";
import { buildKs01 } from "../bench/ks01";
import { ensurePanel } from "./ops";
import { panel3d } from "./panel3d";
import { PACK_SHOTS, fitLook } from "../web/scene3d";

const PNG = `data:image/png;base64,${"iVBORw0KGgo".padEnd(40, "A")}=`;
const dir = mkdtempSync(join(tmpdir(), "ferrule-pack-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("E160: the pictures sent with the pack", () => {
  test("two PNGs at most, and nothing that isn't one", () => {
    expect(packShotsOf({ shots: [PNG, PNG, PNG] })).toEqual([PNG, PNG]);
    for (const bad of [null, {}, { shots: "x" }, { shots: ["</script><script>alert(1)"] }, { shots: ["https://example.com/a.png"] }, { shots: [PNG + '";x="'] }, { shots: [7] }]) expect(packShotsOf(bad)).toEqual([]);
  });
  test("on that one print alone: asked for again, or with none sent, the pack has no front page", async () => {
    let printed = "";
    const urls: string[] = [];
    const storage = new Storage(dir);
    await storage.init();
    const app = createApp({
      storage,
      assets: { get: async () => new Response("<html><head></head><body></body></html>", { headers: { "content-type": "text/html" } }) } as never,
      pdf: {
        render: async (url: string) => {
          urls.push(url);
          printed = await (await app.request(url.replace(/^https?:\/\/[^/]+/, ""))).text();
          return new Uint8Array([1]);
        },
      },
      selfUrl: () => "http://x",
    } as never);
    const made = await app.request("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Pack" }) });
    const id = (await made.json()).id;
    const p = await storage.load(id);
    ensurePanel(p);
    await storage.save(id, p);
    const at = `/api/projects/${encodeURIComponent(id)}/pdf?pack=1`;
    expect((await app.request(at, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ shots: [PNG, PNG] }) })).status).toBe(200);
    expect(printed).toContain("__FERRULE_PACK__=true");
    expect(printed).toContain(`__FERRULE_SHOTS__=${JSON.stringify([PNG, PNG])}`);
    // Held only while it's made.
    expect(await (await app.request(urls[0]!.replace("http://x", ""))).text()).toContain("__FERRULE_SHOTS__=[]");
    await app.request(at);
    expect(printed).toContain("__FERRULE_SHOTS__=[]");
  });
});

describe("E160: where it's seen from", () => {
  const m = panel3d(buildKs01(null).project)!;
  test("all of it in the picture, its door open or shut", () => {
    for (const q of PACK_SHOTS) {
      const look = fitLook(m, [q.open ? 0.16 : 0.42, 0.22, 1], q.w / q.h, q.open);
      const far = Math.hypot(...look.from.map((v, i) => v - look.at[i]!));
      expect(far).toBeGreaterThan(Math.max(m.w, m.h));
      expect(look.from[2]).toBeGreaterThan(m.d / 2);
    }
  });
  test("open, it stands further off and is aimed at the panel and its door together", () => {
    const shut = fitLook(m, [0.16, 0.2, 1], 1);
    const open = fitLook(m, [0.16, 0.2, 1], 1, true);
    expect(shut.at).toEqual([0, 0, 0]);
    expect(open.at[2]).toBeGreaterThan(0);
    expect(Math.hypot(...open.from)).toBeGreaterThan(Math.hypot(...shut.from));
  });
});

test("the export takes them and sends them; the page is first, counted and no step", () => {
  expect(readFileSync("src/web/components/EditorView.svelte", "utf8")).toContain("pack ? await packPictures(editor.project) : []");
  const s = readFileSync("src/web/components/PackPrint.svelte", "utf8");
  // Titled with the panel's name since v0.9 E958, or *The finished panel* where it has none.
  expect(s).toContain('title={panel || "The finished panel"}');
  expect(s.indexOf("The finished panel")).toBeLessThan(s.indexOf("{#each pages as pg, n (n)}"));
  expect(s).toContain("page {n + 1 + front} of {pages.length + front}");
});

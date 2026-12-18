/** v0.9 E80 (a newer release said quietly) and E81 (the development notice). No test reaches GitHub. */
import { describe, expect, test } from "bun:test";
import { inDevelopment } from "../core/version";
import { createApp } from "./app";
import { Storage } from "./storage";
import { newer, newest, UpdateCheck } from "./updates";

const rel = (tag: string, prerelease = true, more = {}) => ({ tag_name: tag, html_url: `https://github.com/Cryptdos/ferrule/releases/tag/${tag}`, prerelease, draft: false, ...more });
const answers = (map: Record<string, unknown>, seen: string[] = []) => async (url: string) => {
  seen.push(url);
  const key = url.endsWith("/latest") ? "latest" : "list";
  return key in map ? new Response(JSON.stringify(map[key])) : new Response("{}", { status: 404 });
};

describe("v0.9 E80: a newer release is out", () => {
  test("versions compare by their numbers, and one with none is never out of date", () => {
    expect(newer("0.9.63", "0.9.62")).toBe(true);
    expect(newer("v0.10.0", "0.9.88")).toBe(true);
    expect(newer("0.9.62", "0.9.62")).toBe(false);
    expect(newer("0.9.9", "0.9.10")).toBe(false);
    expect(newer("1.0", "1.0.0")).toBe(false);
    expect(newer("0.9.63", "dev")).toBe(false);
  });
  test("the newest by number, not by GitHub's order; a draft, an odd tag or another site's page is passed over", () => {
    const rows = [rel("v0.9.9"), rel("v0.9.63"), rel("v0.9.70", true, { draft: true }), rel("nightly"), rel("v0.9.99", true, { html_url: "https://example.com/x" }), rel("v0.9.5", false)];
    expect(newest(rows, false)?.version).toBe("0.9.63");
    expect(newest(rows, true)?.version).toBe("0.9.5");
    expect(newest({ message: "rate limited" }, false)).toBeNull();
  });
  test("a pre-release counts as any, not as full; a full one further back is asked for by itself", async () => {
    const seen: string[] = [];
    const u = new UpdateCheck("0.9.62", "http://releases", answers({ list: [rel("v0.9.63")], latest: rel("v0.9.50", false) }, seen));
    expect(u.updates).toEqual({ any: null, full: null });
    await u.check();
    expect(u.updates.any).toEqual({ version: "0.9.63", url: "https://github.com/Cryptdos/ferrule/releases/tag/v0.9.63" });
    expect(u.updates.full).toBeNull();
    expect(seen).toEqual(["http://releases?per_page=30", "http://releases/latest"]);
    const full = new UpdateCheck("0.9.62", "http://releases", answers({ list: [rel("v1.0.0", false), rel("v0.9.63")] }));
    await full.check();
    expect(full.updates.full?.version).toBe("1.0.0");
  });
  test("a refusal, no network or nonsense says nothing, and keeps what was known", async () => {
    let up = true;
    const u = new UpdateCheck("0.9.62", "http://releases", async () => {
      if (up) return new Response(JSON.stringify([rel("v0.9.63")]));
      throw new Error("offline");
    });
    await u.check();
    up = false;
    await u.check();
    expect(u.updates.any?.version).toBe("0.9.63");
    const refused = new UpdateCheck("0.9.62", "http://releases", async () => new Response("no", { status: 403 }));
    await refused.check();
    expect(refused.updates).toEqual({ any: null, full: null });
  });
  test("it asks at start and again each hour; an empty address asks nothing", async () => {
    const seen: string[] = [];
    const u = new UpdateCheck("0.9.62", "http://releases", answers({ list: [rel("v0.9.62", false)] }, seen));
    u.start(20);
    await Bun.sleep(70);
    u.stop();
    expect(seen.length).toBeGreaterThanOrEqual(3);
    const quiet: string[] = [];
    const none = new UpdateCheck("0.9.62", "", answers({ list: [] }, quiet));
    none.start(5);
    await Bun.sleep(20);
    expect(quiet).toEqual([]);
  });
  test("the page reads it from Ferrule, which waits on nothing", async () => {
    const bare = createApp({ storage: new Storage("/tmp/ferrule-none") });
    expect(await (await bare.request("/api/updates")).json()).toEqual({ any: null, full: null });
    const any = { version: "0.9.63", url: "https://github.com/x" };
    const told = createApp({ storage: new Storage("/tmp/ferrule-none"), updates: () => ({ any, full: null }) });
    expect(await (await told.request("/api/updates")).json()).toEqual({ any, full: null });
  });
});

test("v0.9 E81: the development notice shows under 1.0, and goes by itself", () => {
  expect(inDevelopment("0.9.64")).toBe(true);
  expect(inDevelopment("1.0.0")).toBe(false);
  expect(inDevelopment("")).toBe(false);
});

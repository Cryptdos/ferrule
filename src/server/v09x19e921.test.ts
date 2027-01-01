import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadServerAvoid } from "./avoid";
import { McpServer } from "./mcp";
import { Library, Storage } from "./storage";

let dir: string;
let storage: Storage;
let mcp: McpServer;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "ferrule-e921-"));
  storage = new Storage(join(dir, "projects"));
  await storage.init();
  mcp = new McpServer({ storage, library: new Library(join(dir, "library")), avoid: loadServerAvoid }, "test");
});
afterAll(async () => {
  storage.close();
  await rm(dir, { recursive: true, force: true });
});
const call = async (name: string, args: Record<string, unknown>): Promise<any> => {
  const r = (await mcp.handle({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } })) as { result: { isError?: boolean; content: { text: string }[] } };
  const text = r.result.content[0]!.text;
  if (r.result.isError) throw new Error(text);
  return JSON.parse(text);
};

describe("v0.9 E921: Claude's tools", () => {
  test("a size set on one wire carries on past it, and is said where it's read back; Signals and External voltages are set by name", async () => {
    const { id } = await call("create_project", { name: "Sizes" });
    await call("add_supply", { project: id, name: "Mains", voltage: 230, system: "1ph", conductors: [{ name: "L", colour: "Bn" }, { name: "N", colour: "Bu" }] });
    for (const c of ["Mains: L", "Mains: N"]) await call("update_conductor", { project: id, conductor: c, size: "2.5" });
    const lines = (await storage.load(id)).distributions.filter((d) => d.supply);
    const put = async (symbol: string, x: number, y: number, params: Record<string, unknown> = {}) => (await call("add_element", { project: id, sheet: 1, symbol, x, y, params })).id as string;
    const [top, foot] = [await put("rail", 4, 6, { dist: lines[0]!.id, length: 60 }), await put("rail", 4, 80, { dist: lines[1]!.id, length: 60 })];
    const [q, lamp] = [await put("isolator", 20, 20, { function: "breaker", poles: 1 }), await put("lamp", 20, 50)];
    const wire = async (a: [string, string], b: [string, string]) => (await call("connect", { project: id, sheet: 1, from: { element: a[0], terminal: a[1] }, to: { element: b[0], terminal: b[1] } })).wire as string;
    await wire([top, "16"], [q, "1"]);
    const past = await wire([q, "2"], [lamp, "+V"]);
    const back = await wire([lamp, "-V"], [foot, "16"]);
    expect(await call("label_wire", { project: id, wire: past, size: "1.0" })).toMatchObject({ size: "1.0" });
    expect(await call("label_wire", { project: id, wire: back })).toMatchObject({ size: "1.0" });
    const p = await storage.load(id);
    expect(p.pages[0]!.segments.map((s) => s.ownSize ?? "")).toEqual(["", "1.0", ""]);
    expect(await call("update_conductor", { project: id, conductor: "Signals", colour: "Pk", size: "0.75" })).toEqual({ Signals: { colour: "Pk", size: "0.75" } });
    expect(await call("update_conductor", { project: id, conductor: "External voltages", colour: "Vt" })).toEqual({ "External voltages": { colour: "Vt" } });
    expect((await storage.load(id)).wireRows).toEqual({ signals: { colour: "Pk", size: "0.75" }, external: { colour: "Vt" } });
  });
});

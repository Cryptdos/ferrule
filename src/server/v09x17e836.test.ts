/** v0.9 E836: a project's read quickly, and the project list reads a file again only once it's been written. */
import { afterAll, beforeAll, expect, spyOn, test } from "bun:test";
import { mkdtemp, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildKs01 } from "../bench/ks01";
import * as symbols from "../core/symbols";
import * as validate from "../core/validate";
import { wiresOffPart } from "../core/wires";
import { AvoidLib } from "libavoid-js";
import { Storage } from "./storage";

let dir: string;
beforeAll(async () => void (dir = await mkdtemp(join(tmpdir(), "ferrule-list-"))));
afterAll(() => rm(dir, { recursive: true, force: true }));

test("a part's drawn once to find its wires' terminals, however many are on it", async () => {
  await AvoidLib.load();
  const p = buildKs01(AvoidLib.getInstance()).project;
  const view = p.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "plant-view").map((e) => ({ pg, e, n: pg.segments.filter((s) => s.from[0] === e.id || s.to[0] === e.id).length }))).sort((a, b) => b.n - a.n)[0]!;
  expect(view.n).toBeGreaterThan(8);
  const sym = symbols.requireSymbol("plant-view");
  const draw = spyOn(sym, "draw");
  expect(wiresOffPart(view.pg, view.e)).toEqual([]);
  expect(draw).toHaveBeenCalledTimes(1);
  // One on a terminal it hasn't is still found.
  const s = view.pg.segments.find((x) => x.from[0] === view.e.id || x.to[0] === view.e.id)!;
  const end = s.from[0] === view.e.id ? s.from : s.to;
  const was = end[1];
  end[1] = "no-such";
  expect(wiresOffPart(view.pg, view.e).map((x) => x.id)).toEqual([s.id]);
  end[1] = was;
  draw.mockRestore();
});

test("the project list, backups and Deleted read a file once, and again when it's written", async () => {
  const st = new Storage(dir);
  await st.init();
  for (const n of ["One", "Two", "Three"]) await st.create(n);
  await writeFile(join(dir, "Broken.ferrule"), "{ not a project");
  await writeFile(join(dir, "Old.ferrule"), JSON.stringify({ format: "ferrule", version: 3 }));
  const parse = spyOn(validate, "parseProject");
  const reads = async <T,>(fn: () => Promise<T>) => { parse.mockClear(); const got = await fn(); return { got, n: parse.mock.calls.length }; };
  const first = await reads(() => st.list());
  expect(first.got.map((x) => x.name).sort()).toEqual(["Old", "One", "Three", "Two"]);
  expect(first.got.find((x) => x.name === "Old")!.error).toBeTruthy();
  expect((await reads(() => st.list())).n).toBe(0);
  // Written again: it's read again, and says what it says now.
  await st.edit("two", (p) => void (p.project.title = "Changed"));
  const again = await reads(() => st.list());
  expect(again.n).toBe(1);
  expect(again.got.find((x) => x.id === "two")!.title).toBe("Changed");
  // By another program too.
  await utimes(join(dir, "One.ferrule"), new Date(), new Date(Date.now() + 5000));
  expect((await reads(() => st.list())).n).toBe(1);
  const b = await reads(() => st.backups("two"));
  expect(b.got.copies.length).toBe(1);
  expect((await reads(() => st.backups("two"))).got).toEqual(b.got);
  await st.remove("three", true);
  const d = await reads(() => st.deleted());
  expect(d.got.map((x) => [x.name, x.pages])).toEqual([["Three", 1]]);
  expect((await reads(() => st.deleted())).n).toBe(0);
  parse.mockRestore();
  st.close();
});

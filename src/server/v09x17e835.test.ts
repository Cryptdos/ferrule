/** v0.9 E835: what's done to one file at the same moment is done in turn, and none of it's lost. */
import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addElement } from "../core/ops";
import { parseProject } from "../core/validate";
import { DeviceLibrary } from "./devices";
import { Storage, StorageError } from "./storage";

let dir: string;
beforeAll(async () => void (dir = await mkdtemp(join(tmpdir(), "ferrule-turns-"))));
afterAll(() => rm(dir, { recursive: true, force: true }));

const read = async (name: string) => parseProject(JSON.parse(await readFile(join(dir, name), "utf8")));

test("the app's save and a tool's edit at the same moment are both there, or the save's told it's behind", async () => {
  const st = new Storage(dir);
  await st.init();
  const { id } = await st.create("Turns");
  // Long enough to take a while to write.
  await st.edit(id, (p) => { for (let i = 0; i < 400; i++) addElement(p, p.pages[0]!.id, "text", [2 + (i % 70), 2 + (i % 80)], { label: `note ${i}` }); });
  for (let i = 0; i < 6; i++) {
    const v = st.version(id);
    const mine = structuredClone(await st.load(id));
    mine.project.title = `title ${i}`;
    const save = () => st.save(id, mine, v).then(() => "saved", (e: unknown) => (e instanceof StorageError && e.status === 409 ? "behind" : String(e)));
    const edit = () => st.edit(id, (p) => void (p.project.client = `client ${i}`)).then(() => "done", String);
    // Whichever's asked first.
    const [a, b] = i % 2 ? await Promise.all([edit(), save()]) : [...(await Promise.all([save(), edit()]))].reverse();
    expect([a, b]).toEqual(["done", i % 2 ? "behind" : "saved"]);
    const p = await read("Turns.ferrule");
    expect(p.project.client).toBe(`client ${i}`);
    if (b === "saved") expect(p.project.title).toBe(`title ${i}`);
  }
  st.close();
});

test("a rename waits for an edit that's being made, and takes it along", async () => {
  const st = new Storage(dir);
  await st.init();
  const { id } = await st.create("Before");
  const [, to] = await Promise.all([st.edit(id, (p) => void (p.project.title = "Edited")), st.renameProject(id, "After")]);
  expect(to).toBe("after");
  expect((await read("After.ferrule")).project.title).toBe("Edited");
  expect(await readFile(join(dir, "Before.ferrule"), "utf8").catch(() => "gone")).toBe("gone");
  st.close();
});

test("devices added, changed and pictured in the library at once are all there", async () => {
  const at = join(dir, "devices");
  const lib = new DeviceLibrary(at);
  const made = await Promise.all(Array.from({ length: 8 }, (_, i) => lib.add({ name: `Relay ${i}`, kind: "relay" })));
  await Promise.all([lib.update(made[0]!.id, { maker: "One" }), lib.update(made[1]!.id, { maker: "Two" }), lib.addFile(made[0]!.id, "front.png", new Uint8Array([1, 2, 3])), lib.remove(made[7]!.id)]);
  const list = await new DeviceLibrary(at).list();
  expect(list.map((d) => d.name)).toEqual([0, 1, 2, 3, 4, 5, 6].map((i) => `Relay ${i}`));
  expect(new Set(list.map((d) => d.serial)).size).toBe(7);
  expect(list.slice(0, 2).map((d) => [d.maker, d.files.map((f) => f.name)])).toEqual([["One", ["front.png"]], ["Two", []]]);
});

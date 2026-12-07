/** v0.8.x7 step 2: the panel's serial number (E7). */
import { describe, expect, test } from "bun:test";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolveFields } from "./fields";
import { FORMAT_VERSION, newProject, newSerialNo } from "./model";
import { updateProjectInfo } from "./ops";
import { parseProject } from "./validate";
import { Storage } from "../server/storage";

describe("E7: a serial number for the panel", () => {
  test("ten digits, written 3-4-3", () => {
    for (let i = 0; i < 50; i++) expect(newSerialNo()).toMatch(/^\d{3}-\d{4}-\d{3}$/);
  });
  test("a new project has one of its own", () => {
    const a = newProject("a"), b = newProject("b");
    expect(a.project.serialNo).toMatch(/^\d{3}-\d{4}-\d{3}$/);
    expect(a.project.serialNo).not.toBe(b.project.serialNo);
  });
  test("it's never typed", () => {
    const p = newProject("a");
    const sn = p.project.serialNo;
    updateProjectInfo(p, { serialNo: "000-0000-000", title: "T" });
    expect(p.project.serialNo).toBe(sn);
    expect(p.project.title).toBe("T");
  });
  test("kept in the file: read back the same (format 43 on, 44 with E136)", () => {
    const p = newProject("a");
    expect(FORMAT_VERSION).toBeGreaterThanOrEqual(43);
    expect(parseProject(JSON.parse(JSON.stringify(p))).project.serialNo).toBe(p.project.serialNo);
  });
  test("a field in any text: {project:serialNo}", () => {
    const p = newProject("a");
    expect(resolveFields("S/N {project:serialNo}", p)).toBe(`S/N ${p.project.serialNo}`);
  });
});

describe("E7: a copy gets a new one; a rename keeps it", () => {
  test("Duplicate, Save as and an example added: new; Rename: kept", async () => {
    const dir = await mkdtemp(join(tmpdir(), "ferrule-e7-"));
    const s = new Storage(join(dir, "projects"));
    await s.init();
    const p = await s.create("ORIGINAL");
    const sn = p.project.serialNo;
    const dup = await s.duplicate(p.id, "COPY");
    expect((await s.load(dup)).project.serialNo).not.toBe(sn);
    const saved = await s.saveAs(p.id, join(dir, "projects", "SAVED"));
    expect((await s.load(saved)).project.serialNo).not.toBe(sn);
    const ex = await s.add("EXAMPLE", await s.load(p.id), { copy: true });
    expect((await s.load(ex)).project.serialNo).not.toBe(sn);
    const renamed = await s.renameProject(p.id, "RENAMED");
    expect((await s.load(renamed)).project.serialNo).toBe(sn);
  });
});

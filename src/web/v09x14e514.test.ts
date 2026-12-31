import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { gridMerged, type GridRow } from "../core/grid";

// v0.9 E514: several ticked in Devices, the right side shows them (ruled 21:25, on mock-ups 01 and 02: B, with A's *What
// uses each*). Found on 0.9.153: five MCBs ticked, the page went on showing the one picked, so Delete (5) acted unseen.
const src = (f: string) => readFileSync(new URL(`./components/${f}`, import.meta.url), "utf8");
const win = src("DevicesWindow.svelte");
const many = src("DevicesMany.svelte");

describe("v0.9 E514: their shared page in place of one device's", () => {
  test("two or more picked show their page (ticked till v0.9 E811); one or none, the picked device's", () => {
    expect(win).toContain("<DevicesMany {editor} rows={deviceRows(editor.project)} picked={several} {tab} actions={pageActions} users={usersOf} drop={(id) => gridOf?.pickRows(picks.filter((x) => x !== id))} {goTo} fold={() => win?.fold()} />");
    // The buttons are one snippet, the picked device's page's and the shared page's.
    expect(win).toContain("{#snippet pageActions()}");
    expect(win).toContain("<DeviceProps {editor} rows={deviceRows(editor.project)} pick={editor.devicePick} where={whereText} usedCount={usedRows.length} actions={pageActions}>");
  });
  test("its head: how many picked and of what kind, each a chip with ✕ to leave it out", () => {
    expect(many).toContain('<div class="dname">{picked.length} devices</div>');
    expect(many).toContain('<div class="quiet">{kinds.length === 1 ? kindLabel(kinds[0]!) : "Of several kinds"} · a change here');
    expect(many).toMatch(/onclick=\{\(\) => drop\(t\.id\)\}[^\n]*>✕<\/button>/);
  });
  test("their settings as one page, (mixed) where they differ, each device's rows its own page's", () => {
    expect(many).toContain('<DeviceProps headless bind:this={pages[i]} {editor} {rows} pick={tab === "project" ? { device: t.id } : { libDevice: t.id }} />');
    expect(many).toContain("return gridMerged(each.map((pg) => pg!.map(readKind)));");
    const props = src("DeviceProps.svelte");
    expect(props).toContain("export function rowsNow(): GridRow[] {");
    expect(props).toContain("{#if headless}");
  });
  test("a change set on them all, one undo: each as its own page makes it, under one merge", () => {
    expect(many).toContain("for (const p of pages) p?.changeIt(id, value, merge);");
    expect(src("DeviceProps.svelte")).toContain("editor.apply((p) => followed(updateProjectDevice(p, d.id, rest as Partial<ProjectDevice>)), mergeKey ? { merge: mergeKey } : {});");
  });
  test("what uses each, by name, every part a link that goes to it, the window folding (E527)", () => {
    expect(many).toContain("{@const list = users(t.id)}");
    // The one component since v0.9 E873: plant to its row in Design, with where it's drawn beside it.
    expect(many).toContain("<UsedBy {editor} rows={list}");
    expect(src("UsedBy.svelte")).toContain("onclick={() => at && goTo(at.id)}");
    expect(win).toContain("const goTo = (id: string) => (editor.goTo(id), win?.fold());");
  });
  test("what it suits is read on the shared page; a choice several differ on says (mixed)", () => {
    const row = (value: string): GridRow => ({ id: "poles", category: "Electrical", label: "Poles", value, editor: { kind: "choices", options: ["1", "2", "3"].map((v) => ({ value: v, label: v })) } });
    expect(gridMerged([[row("1")], [row("2")]])[0]).toMatchObject({ mixed: true });
    expect(src("PropGrid.svelte")).toContain('{#if r.mixed}<span class="stepv">(mixed)</span>{/if}');
    expect(many).toContain('const readKind = (r: GridRow): GridRow => (r.id === "kind" ? { ...r, editor: { kind: "read" }, from: undefined } : r);');
  });
});

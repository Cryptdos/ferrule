/** v0.8.x11 step 6b: the Devices window, a row a name and chips, a page a heading and blocks (E290). */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { deviceChips } from "./drives";

const win = readFileSync(new URL("../web/components/DevicesWindow.svelte", import.meta.url), "utf8");
const page = readFileSync(new URL("../web/components/DeviceProps.svelte", import.meta.url), "utf8");
const markup = (s: string) => s.slice(s.indexOf("</script>"), s.indexOf("<style>"));

describe("E290: a row is a name and chips", () => {
  test("its kind's figures, amber where one Simulate reads isn't set", () => {
    const { project } = buildKs01(null);
    const dev = (part: string) => project.devices!.find((d) => d.part === part)!;
    expect(deviceChips(dev("KM-24"), "contactor").map((c) => `${c.label} ${c.text}`)).toEqual(["Takes 24 V AC", "Draw 8 VA", "Poles 4", "Rated 9 A"]);
    const relay = deviceChips(dev("TMR-OFF"), "timer");
    expect(relay.find((c) => c.key === "va")).toMatchObject({ text: "not set", unset: true });
  });
  test("each setting it gives its part that's set (E291), once", () => {
    const { project } = buildKs01(null);
    const timer = project.devices!.find((d) => d.part === "TMR-OFF")!;
    expect(deviceChips(timer, "timer").filter((c) => !c.unset).map((c) => `${c.label} ${c.text}`)).toEqual(["Takes –", "Poles 1", "Timing TOF", "Code B"]);
    const mcb = project.devices!.find((d) => d.part === "MCB-6B2")!;
    const keys = deviceChips(mcb, "mcb").map((c) => c.key);
    expect(keys.filter((k) => k === "poles").length).toBe(1);
    expect(keys).toContain("aux");
  });
  test("the row: name, maker and part beside it, how many use it; no size and no *Not in the library*", () => {
    // The row is drawn by the list Place parts shares (v0.8 E315); the window says what goes in it.
    const list = markup(require("node:fs").readFileSync(require("node:path").join(import.meta.dir, "../web/components/GroupedList.svelte"), "utf8"));
    expect(list).toContain('<span class="name">{r.title}</span> {#if r.sub}<span class="m">');
    expect(list).toContain('<span class="chip" class:unset={c.unset}>');
    const row = win.slice(win.indexOf("const listGroups"), win.indexOf("const kindsHere"));
    expect(row).toContain("title: l.name");
    expect(row).toContain("`${l.used} used`");
    expect(row).not.toContain("l.size");
    expect(row).toContain('(l.status === "same" || l.status === "differs")');
  });
});

describe("E290: a page is a heading and four blocks", () => {
  test("the heading: its kind, its name, one quiet line with where it's kept and its serial, the chips with its size", () => {
    const m = markup(page);
    for (const s of ['<div class="dkind">', '<div class="dname">{dev.name}</div>', '<div class="quiet">', "serial {dev.serial}", '<span class="chip">Size <b>{dev.w} × {dev.h} × {dev.d} mm</b></span>', "{@render actions()}"]) expect(m).toContain(s);
  });
  test("Duplicate, To library… and Delete at the heading's right; New device by the tabs", () => {
    const acts = win.slice(win.indexOf("{#snippet actions()}"), win.indexOf("{/snippet}"));
    for (const b of [">Duplicate{count(targets.length)}</button>", ">To library…{count(alone.length)}</button>", ">Delete{count(targets.length)}</button>"]) expect(acts).toContain(b);
    expect(win.slice(win.indexOf('<div class="tabrow">'), win.indexOf('<div class="body">'))).toContain(">New device</button>");
  });
  test("What it is, Electrical, Size and print, Used by; labels to the left of their boxes", () => {
    const m = markup(page);
    const order = ["<h4>What it is</h4>", "<h4>Electrical</h4>", "<h4>Size and print</h4>", "{@render usedBlock()}"].map((s) => m.indexOf(s));
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(page).toContain("grid-template-columns: 96px minmax(0, 1fr);");
    expect(win).toContain('<h4 class="uhead">Used by · {usedRows.length}</h4>');
  });
  test("E291's settings: electrical ones in Electrical, the rest in a block named for the kind", () => {
    expect(page).toContain('const ELECTRICAL = new Set(["aux", "auxNc", "testPin", "safety", "rating"]);');
    expect(markup(page)).toContain("{#each electrical as d (d.field)}{@render drive(d)}{/each}");
    expect(markup(page)).toContain("{#each kindBlock as d (d.field)}{@render drive(d)}{/each}");
  });
});

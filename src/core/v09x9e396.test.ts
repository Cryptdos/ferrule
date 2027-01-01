import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { buildKs01 } from "../bench/ks01";
import { feedLines, throughs } from "./feeds";
import { clone, newProject, type Element, type Project } from "./model";
import { addElement, addSupply, conductorsOf, connect } from "./ops";
import { refreshConductors } from "./conductors";
import { renumber } from "./renumber";
import { compile } from "./sim";
import { fedThrough } from "./supplygrid";
import { panBusbars, panName } from "./pan";
import { displayTag, elementTexts } from "./tags";
import { localGeometry } from "./symbols";

/** v0.9 E396: what each switch or breaker feeds, in Simulate. */
const ks = buildKs01(null).project;
const c = compile(ks);
const feeds = feedLines(ks, c);
const els = ks.pages.flatMap((pg) => pg.elements);
const byTag = (tag: string): Element => els.find((e) => displayTag(e, ks) === tag)!;
const line = (tag: string) => feeds.get(byTag(tag).id)?.map((f) => f.text);

describe("v0.9 E396: what each switch or breaker feeds, in Simulate", () => {
  test("KS-01, as its findings had it: a breaker or isolator feeds its lines with their numbers, the wires on none counted", () => {
    // Sheet 49's rails among them since v0.9 E862: JOINED is 24V by another name, TWO is off L through its own fuse.
    expect(line("Q1-5")![0]).toMatch(/^Feeds L 1, N 2, 24V 3, 0V 4, B24 12, B0V 13, JOINED 26, TWO 27 · \d+ wires$/);
    expect(line("F1-16")![0]).toMatch(/^Feeds 24V 3, 0V 4, JOINED 26 · \d+ wires$/);
    expect(line("Q36-10")).toEqual(["Feeds PAN_L1 16, PAN_L2 17, PAN_L3 18, PAN_N 19 · 10 wires"]);
    expect(line("Q14-6")).toEqual(["Feeds B24 12, B0V 13 · 4 wires"]);
    // Q1-5 is upstream of F1-16, so it takes off all F1-16 does and more.
    const count = (tag: string) => Number(/· (\d+) wires$/.exec(line(tag)![0])![1]);
    expect(count("Q1-5")).toBeGreaterThan(count("F1-16"));
  });
  test("a push button closed puts its switched line on: it switches it, from its line", () => {
    expect(line("B1-43")).toEqual(["Switches LT 11, from 24V"]);
  });
  test("a breaker that feeds no line of its own names its circuit's wire numbers", () => {
    expect(line("F9-61")).toEqual(["Feeds 9-61, 9-62"]);
    expect(line("F7-7")).toEqual(["Feeds 7-7"]);
  });
  test("hovering the line lists every wire: its lines' numbers, then the rest", () => {
    const f = feeds.get(byTag("F1-16").id)![0]!;
    const every = f.title.replace(/^Feeds /, "").split(", ");
    const n = Number(/· (\d+) wires$/.exec(f.text)![1]);
    expect(every.slice(0, 3)).toEqual(["3", "4", "26"]);
    expect(every).toHaveLength(n + 3);
    expect(feeds.get(byTag("F9-61").id)![0]!.title).toBe("Feeds 9-61, 9-62");
  });
  test("a selector says what each position it turns to switches, in the order they're on its face", () => {
    expect(line("S4-20")).toEqual(["At I: switches 4-20", "At II: switches 4-21"]);
  });
  test("a part whose working changes nothing, as things start, has no line", () => {
    expect(feeds.has(byTag("Q10-16").id)).toBe(false);
  });
  test("worked out from the drawing with everything as it starts: the circuit alone, never what's been worked since", () => {
    // Its only inputs are the project and its circuit; the same circuit gives the same lines.
    expect([...feedLines(ks, c)]).toEqual([...feeds]);
    expect(feedLines.length).toBe(1);
  });
  test("a breaker feeding no line and more wires than it names: the first six, the rest counted", () => {
    // A breaker, then seven fuses in series to a lamp: eight wires after it, on no line.
    const p = newProject("e396");
    const s = addSupply(p, { name: "Controls", voltage: 24, system: "1ph", conductors: [{ name: "CCT", colour: "Rd", tag: 5 }, { name: "0V", colour: "Wh", tag: 6 }] });
    const [cct, ov] = conductorsOf(p, s.id);
    const pg = p.pages[0]!;
    const inc = addElement(p, pg.id, "supply", [10, 4], { params: { supply: s.id } });
    const rc = addElement(p, pg.id, "rail", [6, 10], { params: { dist: cct!.id, length: 100 } });
    const r0 = addElement(p, pg.id, "rail", [6, 80], { params: { dist: ov!.id, length: 100 } });
    connect(p, pg.id, [inc.id, "L"], [rc.id, "4"]);
    connect(p, pg.id, [inc.id, "N"], [r0.id, "7"]);
    const brk = addElement(p, pg.id, "isolator", [20, 20], { params: { function: "breaker", poles: 1 }, label: "FEED" });
    connect(p, pg.id, [rc.id, "14"], [brk.id, "1"]);
    let at: [string, string] = [brk.id, "2"];
    for (let i = 0; i < 7; i++) {
      const f = addElement(p, pg.id, "fuse", [30 + i * 8, 30]);
      connect(p, pg.id, at, [f.id, "1"]);
      at = [f.id, "2"];
    }
    const lamp = addElement(p, pg.id, "lamp", [90, 50]);
    connect(p, pg.id, at, [lamp.id, "+V"]);
    connect(p, pg.id, [lamp.id, "-V"], [r0.id, "84"]);
    refreshConductors(p);
    renumber(p);
    const f = feedLines(p).get(brk.id)!;
    expect(f[0]!.text).toMatch(/^Feeds (\S+, ){5}\S+ and 2 more$/);
    expect(f[0]!.title.replace(/^Feeds /, "").split(", ")).toHaveLength(8);
  });
});

describe("v0.9 E396: Supplies says each line the other way round, Through …", () => {
  const th = throughs(ks, c);
  const dist = (name: string, supply?: string) => ks.distributions.find((d) => d.name === name && (!supply || ks.supplies.find((s) => s.id === d.supply)?.name === supply))!;
  const parts = (name: string) => th.get(dist(name).id)?.parts.map((id) => displayTag(els.find((e) => e.id === id)!, ks));
  test("a line fed through a breaker or isolator names it, from its source", () => {
    expect(parts("24V")).toEqual(["F1-16"]);
    expect(parts("0V")).toEqual(["F1-16"]);
    expect(parts("L")).toEqual(["Q1-5"]);
    expect(th.get(dist("24V").id)!.from).toBe(byTag("TX-1-16").id);
  });
  test("one wired straight from its source has nothing between, and says where from", () => {
    const l1 = th.get(dist("L1").id)!;
    expect(l1.parts).toEqual([]);
    expect(els.find((e) => e.id === l1.from)?.symbol).toBe("supply");
  });
  test("a switched line isn't here: what switches it is (DR-97)", () => {
    expect(th.has(dist("LT").id)).toBe(false);
    expect(th.has(dist("PAN_L1").id)).toBe(false);
  });
});

describe("v0.9 E396: the pan's busbar named, read from its incomer's Pan incomer", () => {
  const pans = panBusbars(ks);
  const named = (n: string) => ks.distributions.find((d) => d.name === n)!.id;
  test("PAN_L1 to PAN_L3 are PAN1's busbar, PAN_N its neutral", () => {
    expect(["PAN_L1", "PAN_L2", "PAN_L3", "PAN_N"].map((n) => pans.get(named(n))?.line)).toEqual([0, 1, 2, -1]);
    expect(panName(pans.get(named("PAN_L1"))!.asm)).toBe("PAN1");
    // The supply's own lines aren't the pan's.
    expect(pans.has(named("L1"))).toBe(false);
  });
  const rail = (p: Project) => p.pages.flatMap((pg) => pg.elements).find((e) => e.symbol === "rail" && e.params.dist === named("PAN_L1"))!;
  test("with Show pan ways a rail on one carries the pan's name at its end, outermost; without, it doesn't", () => {
    expect(ks.showPanWays).toBe(true);
    expect(elementTexts(rail(ks), ks).barName).toEqual({ number: "16", conductor: "PAN_L1", pan: "PAN1" });
    const off = clone(ks);
    delete off.showPanWays;
    expect(elementTexts(rail(off), off).barName).toEqual({ number: "16", conductor: "PAN_L1" });
  });
  test("drawn small after the conductor's name at the right end, before it at the left, as the number mirrors", () => {
    const r = { ...rail(ks), params: { ...rail(ks).params, bothEnds: true } };
    const g = localGeometry(r, elementTexts(r, ks));
    const texts = (end: string) => g.prims.filter((x) => x.t === "text" && (x as { endName?: string }).endName === end).map((x) => (x as { text: string }).text);
    expect(texts("right")).toEqual(["16", "(PAN_L1)", "· PAN1"]);
    expect(texts("left")).toEqual(["PAN1 ·", "(PAN_L1)", "16"]);
  });
});

describe("v0.9 E396: where it's shown", () => {
  const src = (f: string) => readFileSync(new URL(`../web/${f}`, import.meta.url), "utf8");
  test("Simulate's rows in Pinned and Operate: a line under the name of each part worked by hand, every wire on hovering it", () => {
    const panel = src("components/SimPanel.svelte");
    expect(panel).toContain('const feedsOf = (r: PanelRow) => (operable(r) && r.kind !== "flag" ? (sim.feeds?.get(r.ref) ?? []) : []);');
    expect(panel).toContain('{#each feedsOf(r) as f, i (i)}<span class="sub feeds" title={f.title}>{f.text}</span>{/each}');
  });
  test("worked out once a circuit, off the drawing's thread, the newest answer winning", () => {
    const sim = src("sim.svelte.ts");
    expect(sim).toContain('new Worker(new URL("./feedworker.ts", import.meta.url), { type: "module" })');
    expect(sim.match(/this\.requestFeeds\(\);/g)).toHaveLength(2);
    expect(src("feedworker.ts")).toContain("postMessage({ id, feeds: [...feedLines(project)] });");
  });
  test("Supplies: what a supply's own line comes through, and a pan's line named for its pan, in *Fed through* (v0.9 E812)", () => {
    const { project } = buildKs01(null);
    const fed = fedThrough(project);
    const said = project.distributions.map((d) => fed.get(d.id)?.text ?? "").filter(Boolean);
    expect(said.some((t) => /'s (busbar|neutral)\)$/.test(t))).toBe(true);
    expect(said.some((t) => /, then /.test(t) || /^[A-Z]+\d+-\d+/.test(t))).toBe(true);
  });
});

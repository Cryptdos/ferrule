/** v0.9 E863: the *Logic* window's lines, what each block lights and where it goes, and what the blocks say. */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildCp02 } from "../bench/cp02";
import { buildKs01 } from "../bench/ks01";
import { asks, type Logic, type Term } from "../core/logic";
import { askNever, markRight } from "../core/logicops";
import { placed, viewsFor } from "../core/logicwires";
import { clone, type Element, type Project } from "../core/model";
import { addElement, connect, deleteElements, linkContact } from "../core/ops";
import { logicPanel, topToFoot } from "../core/testing";
import { chainOf } from "./logicchain";
import { cardOf, cardOfNode, contactSaid, nodeChip, nodeContact, nodeSmall } from "./logiccards";
import { CHIP_H, layBlocks, pieceAt } from "./logiclayout";
import { canOpen, counts, goesInto, litOf, listLogic, listsOf, outSite, ownLine, pictureOf, placeOf, refsOf, sinceRight, siteOf, standing, stepTo, type Listed } from "./logicrows";

const web = (f: string) => readFileSync(join(import.meta.dir, f), "utf8");
const cp = buildCp02(null).project;
const ks = buildKs01(null);
const tagged = (v: Listed, tag: string) => [...v.at].find(([id]) => v.speak.thing(id)?.tag === tag)![0];
const byTag = (v: Listed, tag: string) => v.rows.find((r) => v.speak.out(r.l.out).main === tag)!;
const pageOf = (p: Project, n: number) => p.pages.find((pg) => pg.number === n)!;
const lineTags = (v: Listed, ids: readonly string[]) => ids.map((i) => v.speak.thing(i)?.tag ?? v.at.get(i)?.e.symbol);

describe("v0.9 E863: each line, on the sheet what it works is on", () => {
  const v = listLogic(cp);
  test("every line there's a sheet for, in the drawing's order, a rail's where it's made", () => {
    expect(v.rows.filter((r) => !r.sheet)).toEqual([]);
    expect(v.rows.map((r) => r.sheet)).toEqual([...v.rows.map((r) => r.sheet)].sort((a, b) => a - b));
    for (const name of ["FCCT", "PCCT", "LT"]) expect(byTag(v, name).sheet).toBe(2);
    const on8 = v.rows.filter((r) => r.sheet === 8 && !r.one).map((r) => v.speak.out(r.l.out).main);
    expect(on8).toEqual(["R8-16", "R8-23", "HP-02 Heating", "HP-02 Cooling"]);
  });
  test("a module's channel is on the view that has its terminals, not its module's first part (ruled 21:24)", () => {
    const channels = v.rows.filter((r) => r.l.out.kind === "bms");
    expect(channels.length).toBeGreaterThan(20);
    for (const r of channels) {
      const view = viewsFor(cp, r.l.out.ref)[0]!;
      const pins = cp.plant.flatMap((p) => p.points ?? []).find((q) => r.l.out.ref.endsWith(`:${q.name}`) && q.pins.some((x) => view.pins?.has(x)))!.pins;
      const show = String(v.at.get(view.id)!.e.params.show ?? "").split(",").filter(Boolean);
      expect(!show.length || pins.some((x) => show.includes(x))).toBe(true);
      expect(r.sheet).toBe(v.at.get(view.id)!.page.number);
    }
  });
  test("four tabs, each with its count: this sheet's its lines and its chains', rails those made from others", () => {
    const n = counts(v, 8);
    expect([n.issues, n.rails, n.all]).toEqual([0, 3, v.rows.length]);
    const l = listsOf(v, "sheet", 8, []);
    const shown = l.sheets.flatMap((s) => [...s.rs, ...s.chains.flatMap((c) => c.rs.filter((r) => r.sheet === 8))]);
    expect(new Set(shown).size).toBe(n.sheet);
    expect(l.sheets.map((s) => s.n)).toEqual([8]);
    expect(listsOf(v, "rails", 8, []).shown.map((r) => v.speak.out(r.l.out).main)).toEqual(["FCCT", "PCCT", "LT"]);
  });
  test("in All, a sheet at a time: its own lines, then its chains, each whole and there once", () => {
    const l = listsOf(v, "all", 8, []);
    expect(l.sheets.map((s) => s.n)).toEqual([...l.sheets.map((s) => s.n)].sort((a, b) => a - b));
    const chains = l.sheets.flatMap((s) => s.chains);
    expect([chains.length, new Set(chains).size]).toEqual([v.chains.length, v.chains.length]);
    expect(l.sheets.flatMap((s) => s.rs)).toEqual(v.rows.filter((r) => !r.one));
    for (const s of l.sheets) for (const c of s.chains) expect(s.n).toBe(Math.min(...c.rs.map((r) => r.sheet)));
  });
  test("kept at the top, a line or a chain whole, and nowhere else (ruled 20:08, 21:19)", () => {
    const [r, c] = [byTag(v, "HP-02 Heating"), v.chains.find((x) => x.rs.length > 1)!];
    const l = listsOf(v, "all", 8, [c.id, r.l.id, "gone"]);
    expect(l.held.map((h) => h.c?.id ?? h.r!.l.id)).toEqual([c.id, r.l.id]);
    expect(l.shown.some((x) => x === r || c.rs.includes(x))).toBe(false);
    expect(l.sheets.some((s) => s.rs.includes(r) || s.chains.includes(c))).toBe(false);
  });
  test("with what's picked on the sheet in it, on others: the line that works it, then those that ask about it", () => {
    const relay = tagged(v, "R8-16");
    const refs = refsOf(cp, pageOf(cp, 8), [relay])!;
    expect(refs.has(relay)).toBe(true);
    const l = listsOf(v, "sheet", 29, [], refs);
    expect(l.elsewhere[0]).toBe(byTag(v, "R8-16"));
    expect(l.elsewhere.slice(1).every((r) => asks(r.l.when).some((t) => t.ref === relay || t.via?.includes(relay)))).toBe(true);
    expect(l.elsewhere.length).toBeGreaterThan(1);
    // A contact picked is its coil, a rail its conductor; nothing of it is nothing.
    const contact = pageOf(cp, 8).elements.find((e) => e.symbol === "contact" && v.speak.thing(relay)?.tag && contactSaid(v, { op: "is", kind: "relay", ref: relay, on: true, by: [e.id] }).startsWith("R8-16/"))!;
    expect(refsOf(cp, pageOf(cp, 8), [contact.id])!.has(relay)).toBe(true);
    const rail = pageOf(cp, 8).elements.find((e) => e.symbol === "rail")!;
    expect(refsOf(cp, pageOf(cp, 8), [rail.id])!.has(String(rail.params.dist))).toBe(true);
    expect(refsOf(cp, pageOf(cp, 8), ["gone"])).toBeUndefined();
  });
  test("Next: the next sheet with any logic on it, ◂ the one before, round from the last to the first", () => {
    const sheets = [...new Set(v.rows.map((r) => r.sheet))];
    let at = sheets[0]!;
    const seen = [at];
    for (let i = 1; i < sheets.length; i++) seen.push((at = stepTo(v, "sheet", at, "", [], 1)!.sheet));
    expect(seen).toEqual(sheets);
    expect(stepTo(v, "sheet", at, "", [], 1)!.sheet).toBe(sheets[0]!);
    expect(stepTo(v, "sheet", sheets[0]!, "", [], -1)!.sheet).toBe(at);
    // A sheet with none on it still has a next and a before.
    expect(stepTo(v, "all", 1, "", [], 1)!.sheet).toBe(sheets[0]!);
    const rails = listsOf(v, "rails", 8, []).shown;
    expect(stepTo(v, "rails", 8, "", rails, 1)!.line).toBe(rails[0]!.l.id);
    expect(stepTo(v, "rails", 8, rails[2]!.l.id, rails, 1)!.line).toBe(rails[0]!.l.id);
    expect(stepTo(v, "rails", 8, rails[0]!.l.id, rails, -1)!.line).toBe(rails[2]!.l.id);
    expect(stepTo(v, "issues", 8, "", [], 1)).toBeUndefined();
  });
});

describe("v0.9 E863: *Issues*", () => {
  const v = listLogic(ks.project);
  const of = (sheet: number) => v.issues.filter((r) => r.sheet === sheet).map((r) => v.speak.out(r.l.out).main);
  test("the kitchen sink's: a rail joined straight, a second supply, a never not held and a line that's changed; a back-feed; what nothing brings on", () => {
    const pumpB = v.speak.thing(ks.parts.logicB!.id)!.tag!;
    expect(of(49)).toEqual(["JOINED", "TWO", pumpB]);
    expect(of(48)).toEqual([ks.parts.relayHeat!, ks.parts.relayCool!].map((e) => v.speak.thing(e.id)!.tag!));
    expect(of(2)).toEqual(["Never lit"]);
    expect(standing(v, ks.parts.logicHeld!.id).is).toBe("right");
  });
  test("what's asked of a thing worked by one thing alone, or how it's changed, is on a line of its own", () => {
    const r = v.rows.find((x) => x.l.id === ks.parts.logicB!.id)!;
    expect([r.one, ownLine(v, r)]).toEqual([true, true]);
    const l = listsOf(v, "sheet", 49, []);
    expect(l.sheets[0]!.rs).toContain(r);
    expect(l.sheets[0]!.chains).toEqual([]);
    // Its own line has what's missing in it, dashed, where it would go.
    const x = pictureOf(v, r.l, false);
    expect(x.op).toBe("and");
    expect(asks(x).map((t) => [t.ref, t.on, !!t.missing])).toEqual([[ks.parts.logicRunB!.id, true, false], [ks.parts.logicTest!.id, false, true]]);
    expect(pictureOf(v, r.l, false, true)).toEqual(r.l.when);
  });
  test("what's there and shouldn't be is in the line's own picture: a rail's straight wire, another supply's way in", () => {
    const two = byTag(v, "TWO").l;
    const x = pictureOf(v, two, false);
    expect(x.op).toBe("or");
    expect(asks(x).map((t) => !!t.stray)).toEqual([false, true, true]);
    expect(asks(pictureOf(v, byTag(v, "JOINED").l, false)).map((t) => !!t.stray)).toEqual([true]);
  });
  test("since it was marked right: what's come into it, and what's gone", () => {
    const r = v.rows.find((x) => x.l.id === ks.parts.logicB!.id)!;
    const s = standing(v, r.l.id);
    if (s.is !== "changed") throw new Error("it hasn't changed");
    const d = sinceRight(s.was, r.l.when);
    expect(d.gone.map((t) => t.ref)).toEqual([ks.parts.logicA!.id]);
    expect(asks(r.l.when).some(d.came)).toBe(false);
  });
  test("marking a line reads nothing again, and the rest of it's the same", () => {
    const p = clone(ks.project);
    const first = listLogic(p);
    markRight(p, [byTag(first, "TWO").l]);
    const then = listLogic(p, first);
    expect(then.logic).toBe(first.logic);
    expect([then.took, standing(first, byTag(first, "TWO").l.id).is, standing(then, byTag(then, "TWO").l.id).is]).toEqual([first.took, "none", "right"]);
  });
});

describe("v0.9 E863: what a press lights, and where ↗ goes", () => {
  const v = listLogic(cp);
  const open = pageOf(cp, 8).id;
  const heat = byTag(v, "R8-16").l;
  const at = (l: typeof heat, f: (t: Term) => boolean) => placed(l.when).find((x) => f(x.term))!;
  test("a block: its contact, and the wire either side as far as what's next to it in the line, by the arrows to another sheet (ruled 19:16)", () => {
    const cool = tagged(v, "R8-23");
    const k = at(heat, (t) => t.ref === cool);
    const x = litOf(v, heat, [k.path]);
    expect(x.parts).toEqual([k.term.by[0]!]);
    // To the controller's output on its own sheet, and to the coil on this.
    expect(x.arrows.length).toBeGreaterThan(0);
    const pages = new Set(cp.pages.filter((p) => p.segments.some((s) => x.segs.includes(s.id))).map((p) => p.number));
    expect(pages.has(8)).toBe(true);
    const coil = pageOf(cp, 8).segments.filter((s) => x.segs.includes(s.id)).some((s) => [s.from[0], s.to[0]].includes(heat.id));
    expect(coil).toBe(true);
  });
  test("a gate lights everything into it, each block its own (ruled 19:17)", () => {
    const all = placed(heat.when).map((p) => p.path);
    const x = litOf(v, heat, all);
    for (const p of all) for (const s of litOf(v, heat, [p]).segs) expect(x.segs).toContain(s);
  });
  test("↗ goes to the contact in the line, never its coil (ruled 19:47), on the sheet that's open where it has one there", () => {
    const l = byTag(v, "HP-02 Heating").l;
    const k = at(l, (t) => t.ref === heat.id);
    const site = siteOf(v, l, k.path, open)!;
    expect([v.at.get(site)!.e.symbol, site]).toEqual(["contact", k.term.by[0]!]);
    expect(placeOf(v, site, open)).toEqual({ page: 8, away: false });
    expect(placeOf(v, site, pageOf(cp, 29).id)).toEqual({ page: 8, away: true });
    // A rail, where its wire into the line leaves it.
    const rail = at(heat, (t) => t.kind === "rail");
    const r = siteOf(v, heat, rail.path, open)!;
    expect([v.at.get(r)!.e.symbol, v.at.get(r)!.page.number]).toEqual(["rail", 8]);
    expect(outSite(v, heat, open)).toBe(heat.id);
  });
  test("through a tee, a terminal, a fuse and a pair of arrows, and no further than what's next to it", () => {
    const x = logicPanel();
    const [a, b] = [x.put("pushbutton", 20, 20, { label: "A" }), x.put("pushbutton", 20, 50, { label: "B" })];
    const k = x.put("coil", 20, 66);
    const [t, f] = [x.put("terminal", 20, 30), x.put("fuse", 20, 38, { params: { rating: "2A" } })];
    x.chain([x.cct.id, "20"], [a, t, f, b], [k.id, "A1"]);
    x.w([k.id, "A2"], [x.ov.id, "20"]);
    const lamp = x.put("lamp", 40, 60);
    x.w([b.id, topToFoot(b)[0]], [lamp.id, topToFoot(lamp)[0]]);
    const w = listLogic(x.p);
    const l = w.rows.find((r) => r.l.id === k.id)!.l;
    const lit = litOf(w, l, [placed(l.when).find((q) => q.term.ref === a.id)!.path]);
    expect(lit.parts).toEqual([a.id]);
    const wires = (e: Element) => x.pg.segments.filter((s) => s.from[0] === e.id || s.to[0] === e.id).map((s) => s.id);
    // Down to B, through the terminal and the fuse; up to the rail; not on to the coil, nor along to the lamp.
    expect(wires(t).every((s) => lit.segs.includes(s)) && wires(f).every((s) => lit.segs.includes(s))).toBe(true);
    expect(wires(k).some((s) => lit.segs.includes(s))).toBe(false);
    expect(wires(lamp).some((s) => lit.segs.includes(s))).toBe(false);
  });
  test("In full opens each relay that's to be in out in its place, till there's none left to (ruled 20:21)", () => {
    const l = byTag(v, "HP-02 Heating").l;
    expect([canOpen(v, l), canOpen(v, heat)]).toEqual([true, false]);
    const x = pictureOf(v, l, true);
    const refs = asks(x).map((t) => t.ref);
    expect(refs).not.toContain(heat.id);
    for (const t of asks(heat.when)) expect(refs).toContain(t.ref);
    // What's lit for a block of it is that block's, whichever way it's drawn.
    const in_ = placed(x).find((p) => p.term.kind === "switch")!;
    expect(litOf(v, l, [in_.path], true).parts.length).toBeGreaterThan(0);
  });
  test("a relay's line says what its contacts go into, and what they keep out (ruled 20:26)", () => {
    const g = goesInto(v, heat);
    expect(g.into.map((r) => v.speak.out(r.l.out).main)[0]).toBe("HP-02 Heating");
    expect(g.out.map((r) => v.speak.out(r.l.out).main)).toEqual(["R8-23"]);
    expect(goesInto(v, byTag(v, "HP-02 Heating").l)).toEqual({ into: [], out: [] });
  });
});

describe("v0.9 E863: what a block says", () => {
  const v = listLogic(cp);
  const open = pageOf(cp, 8).id;
  test("beside its name, the contact it's by, NO or NC (ruled 18:52)", () => {
    const heat = byTag(v, "R8-16").l;
    const cool = asks(heat.when).find((t) => t.ref === tagged(v, "R8-23"))!;
    expect(contactSaid(v, cool)).toBe("R8-23/4 NC");
    const fault = v.chains.find((c) => v.speak.chip(c.t.cause).main === "HP-02" || v.speak.out(c.rs[0]!.l.out).main.startsWith("R8-51"))!;
    expect(contactSaid(v, fault.t.cause)).toMatch(/^NO|NC$/);
    // FCCT's by two relays, each by a contact in the field: the fire alarm's and the emergency stop's (plant since v0.9 E913).
    for (const t of asks(byTag(v, "FCCT").l.when)) expect(contactSaid(v, t)).toMatch(/^R2-\d+\/\d+ NO$/);
  });
  test("its card: what it is, where, the contact it's in by, a timer's function and time; never the same twice", () => {
    const heat = byTag(v, "R8-16").l;
    const k = placed(heat.when).find((x) => x.term.ref === tagged(v, "R8-23"))!;
    const c = cardOf(v, k.term, open, { l: heat, path: k.path });
    expect(c).toEqual({ name: "R8-23", not: "not", lines: ["for HP-02 Cooling", "sheet 8"], by: "R8-23/4 NC · sheet 8" });
    for (const r of v.rows) for (const p of placed(r.l.when)) { const q = cardOf(v, p.term, open, { l: r.l, path: p.path }); expect(new Set(q.lines).size).toBe(q.lines.length); expect(q.name).toBeTruthy(); }
    expect(cardOf(v, k.term, open, undefined, false).now).toBe("it isn't");
  });
  test("a timer says what it does and for how long, and that's never judged", () => {
    const w = listLogic(ks.project);
    const timers = w.rows.filter((r) => r.l.out.kind === "timer" || asks(r.l.when).some((t) => t.kind === "timer"));
    expect(timers.length).toBeGreaterThan(0);
    const ids = new Set(timers.flatMap((r) => [...(r.l.out.kind === "timer" ? [r.l.id] : []), ...asks(r.l.when).filter((t) => t.kind === "timer").map((t) => t.ref)]));
    for (const id of ids) expect(w.speak.timing(id)).toMatch(/^(on-delay|off-delay|on- and off-delay|pulse|flasher, (ON|OFF) first)(, .+)?$/);
    expect(w.speak.timing(ks.parts.logicHeld!.id)).toBe("");
  });
  test("a chain: the cause, the relay in, its contact named with what it does, what that works, said the way that has the relay in", () => {
    const c = v.chains.find((x) => x.nodes.some((n) => n.contact && !n.on))!;
    const relay = c.nodes.find((n) => n.out?.kind === "relay")!;
    expect([relay.on, nodeChip(v, c.t.cause, relay).main, nodeSmall(v, c.t.cause, relay)]).toEqual([true, v.speak.out(relay.out!).main, ""]);
    const turned = c.nodes.find((n) => n.contact && !n.on)!;
    expect(nodeContact(v, turned.contact!)).toEqual({ name: expect.stringMatching(/^\/\d+$/), nc: true });
    expect([nodeChip(v, c.t.cause, turned).not, cardOfNode(v, c.t.cause, turned, open).not]).toEqual([true, "not"]);
    expect(cardOfNode(v, c.t.cause, turned, open).by).toMatch(/ NC: it opens as the relay goes in$/);
  });
});

describe("v0.9 E863: laid out", () => {
  const is = (ref: string, on = true): Logic => ({ op: "is", kind: "input", ref, on, by: [] });
  test("a row a block in order, one line high; every wire level; a gate as tall as what goes into it", () => {
    const x: Logic = { op: "and", of: [is("a"), { op: "or", of: [is("b"), is("c", false)], back: 1 }, is("d")] };
    const b = layBlocks(x, 130);
    expect(b.chips.map((c) => c.term.ref)).toEqual(["a", "b", "c", "d"]);
    expect(b.chips.every((c, i) => c.h === CHIP_H && c.w === 130 && (!i || c.y > b.chips[i - 1]!.y))).toBe(true);
    for (const g of b.gates) {
      const into = b.wires.filter((w) => w.x2 === g.x && w.path.startsWith(`${g.path}.`));
      expect(into.length).toBe((pieceAt(x, g.path) as { of: Logic[] }).of.length);
      expect(into.every((w) => w.y > g.y && w.y < g.y + g.h)).toBe(true);
    }
    expect(b.wires.find((w) => w.path === "0.1.1")).toMatchObject({ not: true, back: true });
    expect(b.wires.find((w) => w.path === "0")!.y).toBe(b.out);
    expect([pieceAt(x, "0.1.0"), pieceAt(x, "0.9")]).toEqual([is("b"), undefined]);
  });
  test("a chain's rows: one under another where one thing works several, and a relay's own after it", () => {
    const t = { cause: is("x") as Term, effects: [{ out: { ref: "k", kind: "relay" as const }, on: false, by: ["c0"] }, { out: { ref: "l1", kind: "lamp" as const }, on: false, by: ["c1"], via: ["k"] }, { out: { ref: "l2", kind: "lamp" as const }, on: true, by: ["c2"], via: ["k"] }] };
    expect(chainOf(t).map((n) => [n.id, n.depth, n.row, n.on, n.contact ?? ""])).toEqual([["", 0, 0, false, ""], ["k", 1, 0, true, ""], ["l1", 2, 0, true, "c1"], ["l2", 2, 1, false, "c2"]]);
  });
});

describe("v0.9 E863: in place of *Expectations*", () => {
  const view = web("components/EditorView.svelte");
  test("*Logic…* on Design's, Draft's and Simulate's bars, and nothing of the old window, its tabs or a channel's", () => {
    expect(view.match(/<LabelButton icon="logic" label="Logic…"/g)?.length).toBe(3);
    for (const f of ["components/EditorView.svelte", "components/RowPanel.svelte", "components/ControllerSheet.svelte", "docking.svelte.ts", "editor.svelte.ts"]) expect(web(f)).not.toMatch(/ExpectationsDialog|RuleSection|expectationPick|goToExpectations|"expectations"|>Interlocks/);
  });
  test("it opens beside the sheet, where it's read with it; a press lights and never turns the sheet; what it put away is put back", () => {
    const editor = web("editor.svelte.ts");
    expect(editor).toMatch(/openLogic\(ref = ""\): void \{[\s\S]*?this\.mode === "design" \|\| window\.innerWidth <= 1000\) return;\s*this\.dockBeside\("logic"\);/);
    const lit = /showLit\(x: Lit, go = false\): boolean \{([\s\S]*?)\n  \}/.exec(editor)![1]!;
    expect(lit).not.toMatch(/setPage|goToSheet/);
    expect(lit).toContain("this.selection = [];");
    expect(lit).toContain("if (go) this.focusRequest++;");
    expect(view).toContain("if (was && then && was.page === editor.pageId && then.seen().whole) then.see(was.seen);");
  });
  test("Check's *Show* opens its line, its sheet turned to", () => {
    expect(web("showfinding.ts")).toMatch(/if \(f\.logic !== undefined\) \{[\s\S]*?editor\.goToSheet\(f\.pageId\);[\s\S]*?return editor\.openLogic\(f\.logic\);/);
  });
  test("a long drawing's read again once the edits pause, what was last read in sight till then (E862)", () => {
    expect(web("components/LogicWindow.svelte")).toMatch(/if \(untrack\(\(\) => v\.took < 40\)\) return void \(v = listLogic\(p\)\);\s*const later = setTimeout\(\(\) => \(v = listLogic\(p\)\), 300\);/);
  });
  test("one asked before its coil's drawn, then drawn: it's judged as it's wired", () => {
    const x = logicPanel();
    const [a, b] = [x.put("coil", 20, 66), x.put("coil", 50, 66)];
    askNever(x.p, a.id, [{ ref: b.id, on: true }]);
    const before = listLogic(x.p);
    expect(before.asked.map((q) => [!!q.l, q.stand])).toEqual([[false, undefined]]);
    x.chain([x.cct.id, "20"], [x.put("pushbutton", 20, 30, { label: "RUN A" })], [a.id, "A1"]);
    x.w([a.id, "A2"], [x.ov.id, "20"]);
    const v = listLogic(x.p);
    expect([v.asked[0]!.stand!.ok, v.issues.map((r) => r.l.id)]).toEqual([false, [a.id]]);
    const c = addElement(x.p, x.pg.id, "contact", [30, 40], { params: { contact: "nc" } });
    linkContact(x.p, c.id, b.id);
    const seg = x.pg.segments.find((s) => [s.from[0], s.to[0]].includes(a.id) && [s.from[1], s.to[1]].includes("A1"))!;
    const up = seg.from[0] === a.id ? seg.to : seg.from;
    x.pg.segments = x.pg.segments.filter((s) => s !== seg);
    connect(x.p, x.pg.id, up, [c.id, topToFoot(c)[0]]);
    connect(x.p, x.pg.id, [c.id, topToFoot(c)[1]], [a.id, "A1"]);
    expect(listLogic(x.p).asked[0]!.stand!.ok).toBe(true);
    deleteElements(x.p, x.pg.id, [b.id]);
    expect(listLogic(x.p).asked[0]!.during).toBeUndefined();
  });
});

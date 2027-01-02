/**
 * What Ferrule says of a point on each channel in turn, held against which are its own (v0.9 E927). Of a panel that's all there,
 * every answer has to be right: nothing said where it's its own, and where it isn't, that it isn't, naming one that is. Of one
 * that's part done, nothing it says may be false.
 */
import { withElementIndex } from "../../core/elementindex";
import type { Segment } from "../../core/model";
import { connect, deleteElements, deleteSegments } from "../../core/ops";
import { pointRef } from "../../core/points";
import { advance, compile, settle, type Circuit, type SimState } from "../../core/sim";
import { takeChannel, wiredTo, wrongChannel } from "../../core/wiredchannels";
import { wiringOf, type Wired } from "../../core/wiring";
import { allOut } from "./judges";
import type { Dice, Drawn } from "./random";

/** One answer, and what's wrong with it, if anything is. */
export interface Answer {
  channel: string;
  said: Wired;
  wrong?: string;
}

/**
 * Whether its own could still be to come, as there's a relay or a contact that could be any line's yet: for an output that only
 * holds it off, with none that brings it on, and an input that only watches a rail. It isn't told, and that one isn't offered.
 */
const waits = (d: Drawn): boolean => d.panel.spare && (isWorked(d) ? ![...d.own].some((c) => d.on.has(c)) : !!d.byRail);
/** What's wrong with an answer of a panel that's all there. */
function wholeWrong(d: Drawn, channel: string, said: Wired): string | undefined {
  const its = d.own.has(channel);
  if (said.kind === "direct" || said.kind === "via") return its ? undefined : "a wrong channel isn't told";
  if (its) return "a right one is told";
  // With a relay or a contact that could be any line's yet, or one that this channel works, or the contact that's asked of, working nothing, it isn't all there: that's said of itself.
  const by = isWorked(d) ? new RegExp(`^D[ON]:${channel.slice(2)}$`) : /^[FGP]:src$/;
  if (said.kind === "part" && (waits(d) || d.panel.idle().some((k) => d.panel.has(`K:${k}`, by)))) return undefined;
  if (said.kind !== "not" && said.kind !== "held") return `all of it's wired, and it says ${said.kind}`;
  if (said.by ? !d.own.has(said.by.channel) : d.own.size > 0) return said.by ? "it names a wrong one" : "it names none, where there's one";
  // Held off by one that only ever does that, where another brings it on.
  const holds = d.off.has(channel) && !d.on.has(channel) && [...d.own].some((c) => d.on.has(c));
  if (holds === (said.kind === "held")) return undefined;
  if (holds) return "it isn't said to be held off by it";
  // Of two that lock each other out, asked for at once, which is in is down to which is the quicker: held off by it's true where it can be.
  return d.quicker?.(channel) ? undefined : "it's said to be held off, and isn't";
}
/** And of one that's part done, its own channels being those it has once it's all there. */
function partWrong(d: Drawn, channel: string, said: Wired): string | undefined {
  if (said.kind === "unsaid") return d.panel.project.plant.every((it) => (it.points ?? []).every((q) => q.roles)) ? "every terminal says what it does" : undefined;
  if (said.kind !== "not" && said.kind !== "held") return undefined;
  if (said.by && !d.own.has(said.by.channel)) return "it names a wrong one";
  // That it isn't worked by its channel yet is true as it's drawn; that it's another's, or only held off by it, isn't, but where its own has nothing wired to it.
  if (!d.own.has(channel) || (said.kind === "not" && (!said.by || said.bare))) return undefined;
  return "a right one is told wrong";
}

/** A point asked of on each of its channels, and off them all: what's said, which channel it's offered first, and whether the press that puts it right does. */
export function ask(d: Drawn, whole = true): { answers: Answer[]; offered?: string; offer?: string } {
  const { project } = d.panel;
  const was = d.point.channel;
  const answers = d.channels.map((channel): Answer => {
    d.point.channel = { module: d.module.id, point: channel };
    const said = withElementIndex(project, () => wiringOf(project, d.plant, d.point));
    let wrong = (whole ? wholeWrong : partWrong)(d, channel, said);
    const put = said.kind === "not" || said.kind === "held" ? withElementIndex(project, () => wrongChannel(project, d.plant, d.point, said)).put : undefined;
    if (!wrong && whole && put) {
      // The press: on the one it names, and right there.
      const keep = structuredClone(project.plant);
      takeChannel(project, put.plant, put.point, put);
      const now = withElementIndex(project, () => wiringOf(project, d.plant, d.point));
      if (d.point.channel?.point !== put.channel || (now.kind !== "direct" && now.kind !== "via")) wrong = `the press leaves it ${now.kind}`;
      project.plant.forEach((it, i) => it.points?.forEach((q, j) => { const had = keep[i]!.points![j]!; if (had.channel) q.channel = had.channel; else delete q.channel; if (had.goesTo) q.goesTo = had.goesTo; else delete q.goesTo; }));
    }
    return { channel, said, ...(wrong ? { wrong } : {}) };
  });
  delete d.point.channel;
  // Its own first; or one its wire comes straight to, which makes no odds to it: Check says that once it's there.
  const offered = withElementIndex(project, () => wiredTo(project, d.plant, d.point))?.channel;
  if (was) d.point.channel = was;
  const free = [...d.own].filter((c) => d.channels.includes(c));
  const offer = !whole ? undefined : offered ? (d.own.size && !d.own.has(offered) && !d.inIt?.has(offered) ? "a wrong channel's offered" : undefined) : free.length && !waits(d) ? "none of its own is offered" : undefined;
  return { answers, ...(offered ? { offered } : {}), ...(offer ? { offer } : {}) };
}

/** Every way what's worked by hand on a panel can be, as it's drawn, as Simulate has it; as many as there are, or the first four thousand. */
function* handled(d: Drawn, c: Circuit): Generator<Record<string, number>> {
  const els = new Map(d.panel.project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  // A fuse, a breaker and a terminal stay as they are; an overload's tripped by hand.
  const hands = c.inputs.filter((i) => { const e = els.get(i.el); return !e || !["fuse", "terminal", "isolator"].includes(e.symbol) || e.params.function === "overload"; });
  const sizes = hands.map((i) => i.positions?.length ?? 2);
  const ways = Math.min(4096, sizes.reduce((x, y) => x * y, 1));
  for (let i = 0; i < ways; i++) {
    let r = i;
    yield Object.fromEntries(hands.map((h, j): [string, number] => { const v = r % sizes[j]!; r = Math.floor(r / sizes[j]!); return [h.el, v]; }));
  }
}
/** The relays that are ever in as a panel's drawn, by Simulate, each way it's worked by hand going on from the last. */
export function everIn(d: Drawn): Set<string> {
  const c = compile(d.panel.project);
  const start = allOut(c);
  const out = new Set<string>();
  let was = start;
  for (const inputs of handled(d, c)) {
    was = advance(c, settle(c, { ...was, inputs: { ...start.inputs, ...inputs } }), 30);
    for (const [name, k] of d.panel.coils) if (was.energised[k.id]) out.add(name);
  }
  return out;
}
/** What one of a panel's channels does to its point, or the point to it, as it's drawn, by Simulate, from what its relays were left in. */
function asDrawn(d: Drawn): (channel: string) => { on: boolean; off: boolean } {
  const mine = pointRef(d.plant.id, d.point.name);
  return (name) => {
    // With its point on it, as a universal one is what the point on it makes it (E746).
    const its = d.point.channel;
    d.point.channel = { module: d.module.id, point: name };
    const c = compile(d.panel.project);
    if (its) d.point.channel = its;
    else delete d.point.channel;
    const start = allOut(c);
    const ref = pointRef(d.module.id, name);
    const [turn, seen] = isWorked(d) ? [ref, mine] : [mine, ref];
    const out = { on: false, off: false };
    let was = start;
    let i = 0;
    for (const inputs of handled(d, c)) {
      const run = (v: number): SimState => advance(c, settle(c, { ...was, inputs: { ...start.inputs, ...inputs, [turn]: v } }), 30);
      const [x, y] = [run(0), run(1)];
      if (!x.energised[seen] && y.energised[seen]) out.on = true;
      if (x.energised[seen] && !y.energised[seen]) out.off = true;
      if (i++ % 3 === 0) was = y;
    }
    return out;
  };
}
/** Whether it's a point that's worked by its channel, and not one that works it. */
const isWorked = (d: Drawn): boolean => ["dry-in", "powered-in", "analogue-in"].includes(d.point.form);
/**
 * Whether what's said of a part-done panel is so as it's drawn: that its channel only holds it off, and the one that's named
 * works it. What isn't there yet can't be known, where nothing that's there shows it's to come.
 */
export function soAsDrawn(d: Drawn, channel: string, said: Wired): boolean {
  if (said.kind !== "not" && said.kind !== "held") return true;
  const does = asDrawn(d);
  const its = does(channel);
  if (said.by && !(({ on, off }) => on || off)(does(said.by.channel))) return false;
  return said.kind === "held" ? !its.on && does(said.by.channel).on : said.by ? !its.on : !its.on && !its.off;
}
/** Whether an output's offered an interlock's first: one that only ever holds it off as it's drawn, where another brings it on. */
export function offeredInterlock(d: Drawn, offered: string): boolean {
  if (!isWorked(d) || d.own.has(offered) || d.on.has(offered)) return false;
  const does = asDrawn(d);
  const { on, off } = does(offered);
  return !on && off && d.channels.some((c) => c !== offered && does(c).on);
}

/** A panel with some of it still to do: wires off at random, a contact or a coil not placed yet, a contact on no relay, or a plant whose terminals don't say what they do. What was done. `fed`: the same, its supply's own cable put back. */
export function unfinish(d: Drawn, dice: Dice, fed = false): string[] {
  const { project } = d.panel;
  const done: string[] = [];
  const cables: [string, Segment["from"], Segment["to"]][] = [];
  for (let n = 1 + dice.upTo(4); n > 0; n--) {
    const page = dice.pick(project.pages);
    const how = dice.next();
    const contacts = page.elements.filter((e) => e.symbol === "contact" && e.links.length);
    const parts = page.elements.filter((e) => ["contact", "coil", "fuse", "pushbutton", "terminal"].includes(e.symbol));
    if (how < 0.1 && contacts.length) {
      const e = dice.pick(contacts);
      e.links = [];
      done.push("a contact on no relay");
    } else if (how < 0.2 && parts.length) {
      const e = dice.pick(parts);
      deleteElements(project, page.id, [e.id]);
      done.push(`no ${e.symbol}`);
    } else if (how < 0.27) {
      const it = dice.pick(project.plant.filter((x) => !x.module && x.points?.length));
      for (const q of it.points!) delete q.roles;
      done.push(`${it.description} says nothing`);
    } else if (page.segments.length) {
      const s = dice.pick(page.segments);
      const end = (ref: [string, string]) => { const e = page.elements.find((x) => x.id === ref[0]); return `${e?.symbol === "plant-view" ? (project.plant.find((p) => p.id === e.params.plant)?.description ?? "") : (e?.symbol ?? "")} ${ref[1]}`; };
      const cable = [s.from, s.to].some((ref) => page.elements.find((e) => e.id === ref[0])?.symbol === "supply");
      done.push(`no wire ${end(s.from)} to ${end(s.to)}`);
      if (cable) cables.push([page.id, s.from, s.to]);
      deleteSegments(project, page.id, [s.id]);
    }
  }
  if (fed) for (const [page, from, to] of cables) connect(project, page, from, to);
  return done;
}

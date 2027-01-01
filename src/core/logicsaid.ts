/**
 * The logic in words (v0.9 E862): each thing it asks about by what it's for, its tag under it, and a line of
 * it as a sentence. *Hand · S8-19 HP-02 Hand-off-auto*; *EF-01 Enable · BMS output A30-7:DO3*; *R8-16 · HP-02 heating*.
 */
import { projectMemo } from "./elementindex";
import { asks, isNow, logicOf, type DrawnLogic, type Line, type Logic, type Out, type Term } from "./logic";
import type { Project } from "./model";
import { channelSaid, things, type Thing } from "./points";
import { resolveFields } from "./fields";
import { circuitOf, initialState } from "./sim";
import { contactKind, isTimerCoil, timerFunction } from "./symbols";

export interface Chip {
  main: string;
  sub: string;
  /** What it's asked to be, said after its name where it reads so: *live*, *running*, *pressed*. */
  state?: string;
  /** Its state's a thing it has, not what it is: *a critical fault*, so *no critical fault* and never *not*. */
  has?: true;
  /** It's asked to be off, open, not so. */
  not: boolean;
}
export interface Speaker {
  chip(t: Term): Chip;
  out(o: Out): { main: string; sub: string };
  say(x: Logic): string;
  /** Several at once, a switch's positions said together: *HP-02 in Hand and Cooling, BMS DO2 on*. */
  words(ts: readonly Term[]): string;
  /** The same as a sentence has it: *SEF-01 is running*, *R8-16 is in*, *HP-02 isn't in Hand*. */
  whole(ts: readonly Term[]): string;
  /** How something comes about: as `words`, the rails it needs live anyway left out. */
  how(ts: readonly Term[]): string;
  /** By their names alone: *LIFT-1*, *R8-16 and S8-19*. */
  names(ts: readonly Term[]): string;
  /** Those a way needs that aren't as the panel stands with nothing wrong and nothing pressed; a switch's position always. */
  odd(ts: readonly Term[]): Term[];
  /** Where it's drawn: its sheet's number. */
  page(ref: string): number | undefined;
  /** What a timer does, and for how long, as its coil has it: *on-delay, 5s*. Said, and never judged. */
  timing(ref: string): string;
  thing(ref: string): Thing | undefined;
}

const KEEP = /^(BMS|UPS|VAV|FCU|AHU|MVHR|LTHW|CHW|HWS|CWS|DHW|PSU|VSD|HMI|PLC|MCB|MCC|RCD|LED)$/;
const SMALL = /^(ON|IN|TO|OF|BY|UP|OR|AT|NO)$/;
/** *HAND-OFF-AUTO* as it reads in a line of words: *Hand-off-auto*, a tag in it (*HP-02*) as it is; one with small letters already left alone. */
const calm = (s: string): string =>
  s !== s.toUpperCase() ? s : s.split(" ").map((w, i) => (/\d/.test(w) || KEEP.test(w) || (!/[A-Z]{3}/.test(w) && !SMALL.test(w)) ? w : i ? w.toLowerCase() : w[0] + w.slice(1).toLowerCase())).join(" ");
/** A point named for a state: *SEF-01 running*, *not running*, where another's *EF-01 Enable on*. */
const STATE = /^(running|healthy|proven|open|opened|closed|shut|tripped|fault|faulted|alarm|failed|ready|available|frozen|full|empty|occupied|isolated|energised|made|broken|critical fault|non-critical fault|general fault|common fault|on( .+)?|off)$/i;
/** One that's what's wrong. */
const WRONG = /(fault|faulted|alarm|tripped|failed|frozen)$/i;
/** A state that's a thing it has: *LIFT-1 has a critical fault*, where PU-01 is healthy. */
const HAS = /(fault|alarm)$/i;
const bare = (s: string) => s.replace(/\s*\(by others\)/i, "").trim();
/** What a switch is of, by its label: *HP-02* of *HP-02 Hand-off-auto*, *Heat pump* of *Heat pump heat-cool*, *Mode* as it is; none for one that says no more than its positions. */
const switchOf = (label: string): string => {
  const words = label.split(" ").filter((w) => !/^(selector|switch)$/i.test(w));
  const at = words.findIndex((w) => /[a-z]-[a-z]/i.test(w) && !/\d/.test(w));
  return (at < 0 ? words : words.slice(0, at)).join(" ");
};

/** The drawing's, once for a project that won't change. */
export const speakerOf = (project: Project): Speaker => projectMemo(project, project, "logicSpeaker", () => speaker(project, logicOf(project)));
export function speaker(project: Project, logic: DrawnLogic): Speaker {
  const list = new Map(things(project).map((t) => [t.ref, t]));
  const c = circuitOf(project);
  const dist = new Map(project.distributions.map((d) => [d.id, d]));
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, { e, page: pg.number }] as const)));
  /** A conductor by its name, its supply before it where that says nothing alone: *Mains L*, *PCCT*. */
  const conductor = (id: string): string => {
    const d = dist.get(id);
    if (!d) return "Rail";
    const alone = d.name.length > 1 && !project.distributions.some((x) => x.id !== d.id && x.name === d.name);
    return alone ? d.name : `${project.supplies.find((s) => s.id === d.supply)?.name ?? ""} ${d.name}`.trim();
  };
  const point = (ref: string) => {
    const m = /^plant:([^:]+):(.+)$/.exec(ref);
    const item = m && project.plant.find((p) => p.id === m[1]);
    const q = item ? item.points?.find((x) => x.name === m![2]) : undefined;
    return item && q ? { item, q } : undefined;
  };
  /**
   * What a relay's for: its coil's own label; with none, what its contacts work, read off the wiring (ruled 31 Dec 2026, 20:26: "this
   * is not fully descriptive if there was no lamp, or the lamp had no label"): a plant's point it's in the line of, on its own
   * sheet first, then what it works by itself; its lamp's name last, saying that's what it is. One that only passes a signal
   * on works nothing a name can be read off: what works it, *SEF-01 running* (v0.9 E907).
   */
  const line = new Map(logic.lines.map((l) => [l.id, l]));
  const label = (raw: string) => calm(resolveFields(raw, project).replace(/\s+/g, " ").trim());
  const known = new Map<string, string>();
  const forWhat = (ref: string): string => {
    const had = known.get(ref);
    if (had !== undefined) return had;
    const own = els.get(ref)?.e.label;
    const works = line.get(ref)?.works ?? logic.through.flatMap((t) => (t.effects.some((e) => e.out.ref === ref) ? t.effects.filter((e) => e.out.ref !== ref) : []));
    const here = els.get(ref)?.page;
    const into = logic.lines.filter((l) => l.out.kind === "plant" && asks(l.when).some((t) => t.kind === "relay" && t.on && t.ref === ref)).map((l) => l.out.ref);
    const plant = [...works.filter((w) => w.on).map((w) => w.out.ref), ...into].flatMap((r) => { const p = point(r); return p && !p.item.module ? [{ ...p, page: list.get(r)?.page }] : []; });
    const at = plant.find((p) => p.page === here) ?? plant[0];
    const lamp = works.find((w) => w.out.kind === "lamp" && list.get(w.out.ref)?.desc);
    // Said as nothing while it's worked out, as what works it may be a relay named for this one.
    known.set(ref, "");
    const passes = () => { const t = logic.through.find((q) => q.effects.some((e) => e.out.ref === ref)); return t ? words([t.cause]) : ""; };
    const said = own ? label(own) : at ? `for ${at.item.tag || bare(at.item.description)} ${at.q.name}` : lamp ? `lights ${calm(list.get(lamp.out.ref)!.desc!)}` : passes();
    known.set(ref, said);
    return said;
  };
  const posWords = (ref: string, at: readonly number[]): string => {
    const e = els.get(ref)?.e;
    const names = c.inputs.find((i) => i.el === ref)?.positions ?? [];
    return at.map((v) => (typeof e?.params[`pos${v}`] === "string" && e.params[`pos${v}`] ? calm(String(e.params[`pos${v}`])) : (names[v] ?? String(v)))).join(" or ");
  };
  const ofPoint = (ref: string): { main: string; sub: string; state?: string } | undefined => {
    const at = point(ref);
    if (!at) return undefined;
    if (at.item.module) {
      const name = `${list.get(ref)?.name ?? at.q.name}`.replace(/ \([^)]*\)$/, "");
      const on = project.plant.flatMap((p) => (p.module ? [] : (p.points ?? []).filter((q) => q.channel?.module === at.item.id && q.channel.point === at.q.name).map((q) => `${p.tag} ${q.name}`)))[0];
      const what = on ?? calm(channelSaid(project, at.item, at.q));
      const io = /^DI|^AI|^UI/i.test(at.q.name) ? "input" : /^DO|^AO/i.test(at.q.name) ? "output" : "channel";
      return { main: what || `BMS ${at.q.name}`, sub: `BMS ${io} ${name}` };
    }
    const who = at.item.tag || bare(at.item.description);
    return STATE.test(at.q.name) ? { main: who, state: at.q.name.toLowerCase(), sub: bare(at.item.description) } : { main: `${who} ${at.q.name}`.trim(), sub: bare(at.item.description) };
  };
  /** A contact named for what's wrong that opens on it: *Fault*, normally closed, is closed while there's none. */
  const opens = (t: Term): boolean => { const e = els.get(t.ref)?.e; return t.kind === "input" && !!e && contactKind(e) === "nc" && WRONG.test(list.get(t.ref)?.desc ?? ""); };
  const chip = (t: Term): Chip => {
    const th = list.get(t.ref);
    switch (t.kind) {
      case "rail": {
        const d = dist.get(t.ref);
        return { main: conductor(t.ref), state: "live", sub: d?.tag !== undefined ? `Rail ${d.tag}` : "Rail", not: !t.on };
      }
      case "relay":
        return { main: th?.tag || "Relay", sub: forWhat(t.ref), not: !t.on };
      case "timer":
        return { main: th?.tag || "Timer", state: "timed out", sub: forWhat(t.ref), not: !t.on };
      case "switch":
        return { main: posWords(t.ref, t.at ?? []), sub: `${th?.tag ?? ""} ${calm(th?.desc ?? "")}`.trim(), not: false };
      case "input":
        return { main: calm(th?.desc || th?.tag || "Contact"), ...(th?.onWord === "closed" && STATE.test((th.desc ?? "").split(" ").pop() ?? "") && t.on && !opens(t) ? {} : { state: th?.onWord ?? "on" }), sub: th?.desc ? (th.tag ?? "") : "", not: !t.on };
      case "point":
      case "supply":
      {
        const k: Omit<Chip, "not"> = ofPoint(t.ref) ?? { main: th?.name ?? c.names.get(t.ref) ?? "Point", sub: "" };
        return { ...k, ...(k.state && HAS.test(k.state) ? { has: true as const } : {}), not: !t.on };
      }
    }
  };
  const out = (o: Out): { main: string; sub: string } => {
    const th = list.get(o.ref);
    if (o.kind === "rail") {
      const d = dist.get(o.ref);
      return { main: conductor(o.ref), sub: d?.tag !== undefined ? `Rail ${d.tag}` : "Rail" };
    }
    if (o.kind === "relay" || o.kind === "timer") {
      const what = forWhat(o.ref);
      return { main: th?.tag || "Relay", sub: what };
    }
    if (o.kind === "lamp") return { main: calm(th?.desc || th?.tag || "Lamp"), sub: th?.desc ? `Lamp ${th.tag ?? ""}`.trim() : "Lamp" };
    const at = ofPoint(o.ref);
    return at ? { main: at.state ? `${at.main} ${at.state}` : at.main, sub: at.sub } : { main: th?.name ?? c.names.get(o.ref) ?? "Output", sub: "" };
  };
  /** A switch by what it's of, else by its tag. */
  const switchName = (t: Term): string => { const th = list.get(t.ref); return switchOf(calm(th?.desc ?? "")) || th?.tag || "Switch"; };
  const word = (t: Term): string => {
    const k = chip(t);
    if (t.kind === "switch") return `${switchName(t)} in ${k.main}`;
    if (k.state) return `${k.main} ${k.not ? (k.has ? "no " : "not ") : ""}${k.state}`;
    if (t.kind === "input") return `${k.not ? "not " : ""}${k.main}`;
    return `${k.main} ${t.kind === "relay" ? (k.not ? "out" : "in") : k.not ? "off" : "on"}`;
  };
  const together = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}` : (l[0] ?? ""));
  const words = (ts: readonly Term[]): string => {
    const at = new Map<string, string[]>();
    const more: string[] = [];
    for (const t of ts) {
      if (t.kind !== "switch") more.push(word(t));
      else at.get(switchName(t))?.push(chip(t).main) ?? at.set(switchName(t), [chip(t).main]);
    }
    return together([...[...at].map(([k, v]) => `${k} in ${together(v)}`), ...more]);
  };
  const whole = (ts: readonly Term[]): string =>
    together(ts.map((t) => {
      const k = chip(t);
      if (t.kind === "switch") return `${switchName(t)} is in ${k.main}`;
      if (k.has) return `${k.main} has ${k.not ? "no" : /^[aeiou]/i.test(k.state!) ? "an" : "a"} ${k.state}`;
      return `${k.main} ${k.not ? "isn't" : "is"} ${k.state ?? (t.kind === "relay" ? "in" : "on")}`;
    }));
  const railsAsk = new Set(logic.lines.filter((l) => l.out.kind === "rail").flatMap((l) => asks(l.when).map((t) => t.ref)));
  const how = (ts: readonly Term[]): string => {
    const own = ts.filter((t) => t.kind !== "rail" && !railsAsk.has(t.ref));
    return words(own.length ? own : ts);
  };
  const say = (x: Logic, deep = 0): string => {
    switch (x.op) {
      case "is":
        return word(x);
      case "always":
        return "always";
      case "never":
        return "never";
      default: {
        const s = x.of.map((q) => say(q, deep + 1)).join(x.op === "and" ? " and " : " or ");
        return deep ? `(${s})` : s;
      }
    }
  };
  const names = (ts: readonly Term[]): string => together([...new Set(ts.map((t) => (t.kind === "rail" ? chip(t).main : (list.get(t.ref)?.tag ?? chip(t).main))))]);
  const rest = initialState(c);
  /** As it is on a panel with nothing wrong: healthy, no fault, a button not pressed. */
  const usual = (t: Term): boolean => {
    if (t.kind === "switch") return false;
    // Its supply's there.
    if (t.kind === "rail") return t.on;
    const k = chip(t);
    const said = [k.state ?? "", k.main, list.get(t.ref)?.desc ?? ""];
    if (said.some((w) => /(healthy|proven|ready|available)$/i.test(w))) return t.on;
    if (said.some((w) => WRONG.test(w))) return opens(t) ? t.on : !t.on;
    return isNow(c, rest, t);
  };
  const odd = (ts: readonly Term[]): Term[] => ts.filter((t) => !usual(t));
  const timing = (ref: string): string => {
    const e = els.get(ref)?.e;
    if (!e || !isTimerCoil(e)) return "";
    const f = timerFunction(e);
    const does = f.value === "interval" ? "pulse" : f.label.replace(/^[A-Z+]+: /, "").replace(/ \([^)]*\)$/, "");
    return [does[0]!.toLowerCase() + does.slice(1), String(e.params.time ?? "").trim()].filter(Boolean).join(", ");
  };
  return { chip, out, say, words, whole, how, names, odd, timing, page: (ref) => els.get(ref)?.page ?? list.get(ref)?.page, thing: (ref) => list.get(ref) };
}

/** What a line's asked about in Check or a message, by its name alone. */
export const lineName = (s: Speaker, l: Line): string => { const o = s.out(l.out); return o.sub ? `${o.main}, ${o.sub}` : o.main; };

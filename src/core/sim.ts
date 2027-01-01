/**
 * Simulation workbench (DESIGN.md §9, §10): basic digital relay logic.
 *
 * Every conductor is a node. Contacts, push buttons, selectors, isolators
 * and field plant contacts are switched links between nodes; coils, timer
 * coils, lamps, transformer primaries and plant inputs are loads.
 *
 * Power comes from supplies: an Incoming supply part (its phases against
 * its neutral, or + against -), and a transformer's secondary once its
 * primary is energised, and a plant's power output: only a drawn source
 * (v0.8 E55; nothing stands in for one). A load is
 * energised when its ends reach a phase and the return of the same supply
 * (or two different phases) through closed links. Contacts follow their
 * coils, so the circuit is solved again until nothing changes. Timers run
 * on a simulation clock.
 *
 * Plant is simulated by its IO points (controller.md §6): outputs are
 * clicked or follow up to two conditions; inputs sense their pins, and
 * expectations say whether they see what they should.
 *
 * No analogue values or power flow: a socket outlet is a load (v0.8 E111), and so is a motor, which is plant (v0.9 E216).
 */
import { withDevice } from "./drives";
import type { Condition, Element, Expectation, PlantItem, Project } from "./model";
import { roleFeeds, plantLabel } from "./model";
import { contactPins, linePins, throughPins, plantCommons, pointName, pointRef, signalPins } from "./points";
import { outputLimit, pointsAsUsed, viewsOf } from "./modules";
import { projectMemo } from "./elementindex";
import { requireSymbol, changeoverTerms, contactKind, contactName, contactOperator, isolatorAux, mainPoles, isTimerCoil, pushPoles, roleTerminal, selectorPoles, selectorPositions, supplyRoles } from "./symbols";
import { hasIsolator, socketBuilt, socketLines, socketNeutral } from "./sockets";
import { contactMade, masterOf } from "./xref";
import { joinGroups, netJoins } from "./conductors";
import { displayTag } from "./tags";
import { isGone, terminalLabel } from "./terminals";
import { UnionFind } from "./unionfind";

// ---------------------------------------------------------------------------
// Compiled circuit

type Kind = "coil" | "timer" | "lamp" | "transformer" | "plant" | "socket" | "dry";

export interface Link {
  a: string;
  b: string;
  /** Element this link belongs to. */
  el: string;
  /** What decides it: the coil or timer driving it, or the element itself if it's operated by hand. */
  src: string;
  closed: (s: SimState) => boolean;
  /** Always closed: a plain join (a plant view to its device's pin, a busbar, a distribution), not a switch. */
  fixed?: true;
  /** Commons joined inside a module or a plant: one point, whichever of their terminals it's got to by. */
  inside?: true;
}

interface Load {
  el: string;
  kind: Kind;
  a: string;
  b: string;
  /** A lamp's test terminal: lights it too, against the same return. */
  test?: string;
  /** A Power input's further Lines (v0.8 E81): drawn carrying current against the same return while it's on. */
  more?: string[];
  /**
   * A three-line load's lines (v0.8 E124): a plant's three-line Power input.
   * It's on only while all three are live, each from a different line of one supply.
   */
  lines?: string[];
  /** Its three lines' terminal names, as Check words them (v0.8 E124): U, V, W. */
  lineNames?: string[];
  /** A power in/out's load (v0.8 E174): off while its point backs its wires up, by its supply's `when`. */
  backup?: string;
  /** A dry input's own loop (E801): the power inputs what reads it runs from, any of them live; none known, it's taken as powered. */
  wetBy?: string[];
}

/** Timer functions the simulator knows (symbols.ts TIMER_FUNCTIONS). */
export type TimerMode = "on" | "off" | "on-off" | "interval" | "flash-on" | "flash-off";
const TIMER_MODES: TimerMode[] = ["on", "off", "on-off", "interval", "flash-on", "flash-off"];

export interface Input {
  el: string;
  /** "toggle": a switch you leave; "press": a momentary push button; "select": 2 positions. */
  kind: "toggle" | "press" | "select";
  label: string;
  /** A selector's positions, by its setting's value (0, 1, 2…). */
  positions?: string[];
  /** A selector's positions in the order they're on its face (v0.8 E365): three are I, 0, II; it steps along them. */
  face?: number[];
  /** Setting at the start: isolators and breakers start on (1), everything else off (0). */
  initial: 0 | 1;
}

/** A source of power: phases (or +) against a return (N or -). */
export interface Supply {
  /** The element it comes from: an Incoming supply, a transformer, or a plant output's ref. */
  el: string;
  phases: string[];
  ret: string[];
  /** Only a source while this is on: a transformer's primary, a plant output. */
  when?: string;
  /** The distribution it feeds, if any: two sources on the same distribution aren't a short. */
  dist?: string;
  /**
   * A transformer's primary ends (P1, P2). The secondary's live side follows
   * the primary's: P1 on the phase makes S1 live, P2 on the phase makes S2 live.
   */
  primary?: [string, string];
  /**
   * A power in/out (v0.8 E174): a backup source. It comes on, by itself, where nothing else feeds its wires and
   * one of these, its item's power inputs (load ids), is live; `when` then reads on.
   */
  backup?: { inputs: string[] };
}

/** A plant output that follows up to two conditions, after a delay: "proven 5 s after SF-01 runs". */
export interface Follower {
  /** The output point's ref; its timer is `${id}:f`. */
  id: string;
  when: Condition[];
  join: "and" | "or";
}

export interface Circuit {
  links: Link[];
  supplies: Supply[];
  followers: Follower[];
  /** Conductors on rails and busbars: where the rule search cuts the circuit into independent parts. */
  railNodes: Set<string>;
  /** For drawing: is each switching element operated (contact closed/opened, button pressed)? */
  ops: Map<string, (s: SimState) => boolean>;
  loads: Load[];
  inputs: Input[];
  /** Timer settings by element id: delay in seconds and mode. */
  timers: Map<string, { delay: number; mode: TimerMode }>;
  names: Map<string, string>;
  /** Output points (contacts, powered outputs, supply out) by ref: what's on decides them. */
  outputs: Map<string, (s: SimState) => boolean>;
  /** Every point by ref: its form, for the panel and expectations. */
  points: Map<string, { form: string; plant: string; name: string }>;
  /** A plant view's pins joined inside it, a *Through* point's In and Out (v0.7 E26): each pin's group, by `view\u0000pin`. */
  viewGroups: Map<string, string>;
  /**
   * Each protective or switching part's poles (v0.8 E107): an isolator's, breaker's, RCD's, motor
   * protection breaker's or contactor's main poles, a fuse's, a fused terminal's,
   * each its two nodes and its link, for the load through it. Its kind says whether its rating is read.
   */
  poles?: Map<string, { kind: "rated" | "fusedTerminal" | "output"; poles: Link[] }>;
  /** Contactors with a coil, pushed in at their poles (v0.8 E119): each one's coil. */
  pushable?: Map<string, string>;
  /** Whether each thing a condition can name is on, by ref. */
  states: Map<string, (s: SimState) => boolean>;
  /** Coils and timer coils, which can be flagged by hand (v0.8 E22). */
  flaggable: Set<string>;
  /**
   * Each wire's node, by its id (v0.8 E80): its conductor, or the piece of it on its side of an
   * openable terminal. What reads a wire's conductor as its node in Simulate reads this.
   */
  wireNode: Map<string, string>;
  /** Each wired terminal's node, by `element:terminal`. */
  nodes: Map<string, string>;
  /** The openable terminals (v0.8 E80): closed, each is one conductor again for drawing. */
  openable: Set<string>;
}

/** A terminal that can be opened in Simulate (v0.8 E80): a fused or knife terminal. */
export function isOpenableTerminal(el: Element): boolean {
  return el.symbol === "terminal" && ["fuse", "disconnect"].includes(String(el.params.function ?? "plain"));
}

export interface SimState {
  t: number;
  /** Toggle and selector settings (0/1), and push buttons held down (1). */
  inputs: Record<string, number>;
  /** Which way each selector last stepped along its face (v0.8 E365): 1 on, -1 back; unset, on. */
  steps?: Record<string, 1 | -1>;
  /** Coils and timer coils energised. */
  energised: Record<string, boolean>;
  /**
   * Coils and timers flagged by hand (v0.8 E22), kept apart from energised: a flag moves the
   * contacts and puts no voltage on the coil. "run": as if energised (a timer runs its time);
   * "now": a timer's contacts over at once, its time skipped.
   */
  flags: Record<string, "run" | "now">;
  /** Timer contacts operated. */
  timed: Record<string, boolean>;
  /** When each timer started timing (simulation seconds). */
  since: Record<string, number>;
  lamps: Record<string, boolean>;
  /** Conductor ids connected to a supply's phase (or +). */
  live: string[];
  /** Conductor ids connected to a live supply's return (N, 0 V), so the current's path reads both ways. */
  returns: string[];
  /** Supply shorted straight to return through closed contacts. */
  short: boolean;
  /** The circuit didn't settle (it oscillates). */
  unstable: boolean;
}

/** Delay in seconds from text like "10s", "500ms", "2m", "10". */
function parseDelay(text: unknown): number {
  const m = /^\s*([\d.]+)\s*(ms|s|m|min)?\s*$/i.exec(String(text ?? ""));
  if (!m) return 0;
  const n = Number(m[1]);
  const unit = (m[2] ?? "s").toLowerCase();
  return unit === "ms" ? n / 1000 : unit === "m" || unit === "min" ? n * 60 : n;
}

/**
 * The circuit to read things from, never to run or change: worked out once while the project can't change (v0.9 E825), as
 * Check, the schedules and the strips each read it several times over.
 */
export const circuitOf = (project: Project): Circuit => projectMemo(project, project, "circuit", () => compile(project));

export function compile(project: Project): Circuit {
  const node = new Map<string, string>();
  /** Each part's terminals that are on a conductor. */
  const joinedAt = new Map<string, { t: string; c: string }[]>();
  for (const c of project.conductors)
    for (const [id, t] of c.terminals) {
      node.set(`${id}:${t}`, c.id);
      joinedAt.get(id)?.push({ t, c: c.id }) ?? joinedAt.set(id, [{ t, c: c.id }]);
    }
  // An openable terminal's two sides are parted (v0.8 E80): each piece its wires make with the terminal's
  // bridge left out is a node of its own, joined by a link that opens. A conductor that isn't parted keeps
  // its id as its node, so a project without one compiles as it always has; the drawing, its numbers and
  // Check don't change.
  const parted = project.pages.some((pg) => pg.elements.some(isOpenableTerminal));
  const joined = parted ? joinGroups(project, isOpenableTerminal) : undefined;
  if (parted && joined) {
    const pieces = new Map<string, number>();
    for (const g of joined.groups) {
      const keys = g.map((k) => k.replace("\u0000", ":"));
      const cond = keys.map((k) => node.get(k)).find((x) => x !== undefined);
      if (!cond) continue;
      const n = pieces.get(cond) ?? 0;
      pieces.set(cond, n + 1);
      if (n) for (const k of keys) node.set(k, `${cond}~${n + 1}`);
    }
  }
  const wireNode = new Map<string, string>();
  for (const pg of project.pages) for (const x of pg.segments) wireNode.set(x.id, node.get(`${x.from[0]}:${x.from[1]}`) ?? x.conductor);
  const n = (el: Element, t: string) => node.get(`${el.id}:${t}`) ?? `${el.id}:${t}`;
  /**
   * A power input's load (v0.8 E81, E111): its first Line against its return, each
   * further Line drawn against the same return; with no return, its first two Lines are the
   * load and the rest drawn against the second, so current is drawn in on each line and
   * nothing back. One piece of code for a plant's Power input and a socket outlet.
   */
  const powerLoad = (el: string, kind: Kind, lines: string[], back: string | undefined, names?: string[]): Load | undefined => {
    const three = lines.length === 3 ? { lines, ...(names ? { lineNames: names } : {}) } : {};
    if (back && lines.length) return { el, kind, a: lines[0]!, b: back, ...(lines.length > 1 ? { more: lines.slice(1) } : {}), ...three };
    if (!back && lines.length >= 2) return { el, kind, a: lines[0]!, b: lines[1]!, ...(lines.length > 2 ? { more: lines.slice(2) } : {}), ...three };
    return undefined;
  };

  const links: Link[] = [];
  const loads: Load[] = [];
  const inputs: Input[] = [];
  const timers = new Map<string, { delay: number; mode: TimerMode }>();
  const names = new Map<string, string>();
  const viewGroups = new Map<string, string>();
  const poles = new Map<string, { kind: "rated" | "fusedTerminal" | "output"; poles: Link[] }>();
  /** A contactor with a coil, pushed in at its poles (v0.8 E119): its coil, whose flag pushing it gives. */
  const pushable = new Map<string, string>();
  /** A protective or switching part's pole (v0.8 E107): the link just made. */
  const pole = (el: Element, kind: "rated" | "fusedTerminal") => {
    const at = poles.get(el.id) ?? { kind, poles: [] };
    at.poles.push(links[links.length - 1]!);
    poles.set(el.id, at);
  };
  const supplies: Supply[] = [];
  const followers: Follower[] = [];
  const ops = new Map<string, (s: SimState) => boolean>();
  const railNodes = new Set<string>();
  const outputs = new Map<string, (s: SimState) => boolean>();
  const points = new Map<string, { form: string; plant: string; name: string }>();
  const states = new Map<string, (s: SimState) => boolean>();
  /** A node of each distribution's blocks and rails, the first found: what a plant supply out reaches. */
  const barNode = new Map<string, string>();
  /** Plant supply outs: their supply's index, and the pin each feeds from (v0.5 A57: wired like anything else). */
  const plantOuts: { i: number; sig: string; com?: string }[] = [];

  const byId = new Map<string, Element>();
  for (const pg of project.pages) for (const el of pg.elements) byId.set(el.id, el);

  const link = (el: Element, a: string, b: string, closed: (s: SimState) => boolean) =>
    links.push({ a: n(el, a), b: n(el, b), el: el.id, src: masterOf(project, el)?.el.id ?? el.id, closed });

  for (const pg of project.pages) {
    for (const el of pg.elements) {
      names.set(el.id, displayTag(el, project) || el.symbol);
      const master = masterOf(project, el)?.el;
      /** Is this contact operated? Coil-driven, or a manual input. */
      const operated = (s: SimState): boolean => {
        if (master?.symbol === "pushbutton") return (s.inputs[master.id] ?? 0) === 1;
        // A contact apart from its selector is made in its positions (v0.8 E363): operated where it differs from rest.
        if (master?.symbol === "selector") {
          const made = contactMade(project, el).includes(s.inputs[master.id] ?? 0);
          return contactKind(el) === "nc" ? !made : made;
        }
        if (master) {
          // A contact on a timer coil follows the timer's function, unless it's one of its plain contacts.
          // A flagged coil's contacts go over as if it had pulled in (v0.8 E22).
          const flag = s.flags[master.id];
          if (isTimerCoil(master) && el.params.instant !== true) return !!s.timed[master.id] || flag === "now";
          return !!s.energised[master.id] || !!flag;
        }
        return (s.inputs[el.id] ?? 0) === 1;
      };
      const manual = !master;
      const press = (s: SimState) => (s.inputs[el.id] ?? 0) === 1;
      if (el.symbol === "contact") ops.set(el.id, operated);
      if (el.symbol === "pushbutton") ops.set(el.id, press);
      // A selector is drawn turned whenever it's out of position 0.
      if (el.symbol === "selector") ops.set(el.id, (s) => (s.inputs[el.id] ?? 0) !== 0);
      // One Contact part (v0.5 A36): its kind picks how it switches.
      switch (el.symbol === "contact" ? `contact-${contactKind(el)}` : el.symbol === "coil" && isTimerCoil(el) ? "timer-coil" : el.symbol) {
        case "busbar":
        case "rail": {
          const conds = [...new Set((joinedAt.get(el.id) ?? []).map(({ t, c }) => node.get(`${el.id}:${t}`) ?? c))];
          conds.forEach((c) => railNodes.add(c));
          // One node per distribution is enough: the rest are joined to it.
          const d = project.distributions.find((x) => x.id === el.params.dist);
          const first = conds[0];
          if (d && first && !barNode.has(d.id)) barNode.set(d.id, first);
          break;
        }
        case "supply": {
          const sys = supplySystem(el);
          supplies.push({ el: el.id, phases: sys.phases.map((t) => n(el, t)), ret: sys.ret ? [n(el, sys.ret)] : [] });
          names.set(el.id, el.label || "Supply");
          break;
        }
        case "socket": {
          // A socket outlet draws what it allows for (v0.8 E111, v0.9 E219): on while there's a voltage across it. What's
          // built in opens its Lines and its Neutral ahead of it: tripped, by a click, it's dead.
          const closed = (s: SimState) => (s.inputs[el.id] ?? 1) === 1;
          const built = socketBuilt(el) !== "none";
          const past = (t: string) => (built ? `${el.id}:${t}~` : n(el, t));
          const neutral = socketNeutral(el);
          const lines = socketLines(el);
          if (built) {
            for (const t of [...lines, ...(neutral ? [neutral] : [])]) links.push({ a: n(el, t), b: past(t), el: el.id, src: el.id, closed });
            ops.set(el.id, closed);
            inputs.push({ el: el.id, kind: "toggle", label: el.label || (hasIsolator(socketBuilt(el)) ? "Socket outlet's isolator" : "Socket outlet's RCD (click to trip)"), initial: 1 });
          }
          const l = powerLoad(el.id, "socket", lines.map(past), neutral && past(neutral), lines);
          if (l) loads.push(l);
          names.set(el.id, displayTag(el, project) || el.label || "Socket outlet");
          break;
        }
        case "transformer":
          // The primary is a load; the secondary a supply while the primary is on.
          loads.push({ el: el.id, kind: "transformer", a: n(el, "P1"), b: n(el, "P2") });
          supplies.push({ el: el.id, phases: [n(el, "S1")], ret: [n(el, "S2")], when: el.id, primary: [n(el, "P1"), n(el, "P2")] });
          break;
        case "contact-no":
          link(el, "13", "14", operated);
          if (manual) inputs.push({ el: el.id, kind: "toggle", label: manualContactLabel(el), initial: 0 });
          break;
        case "contact-nc":
          link(el, "21", "22", (s) => !operated(s));
          if (manual) inputs.push({ el: el.id, kind: "toggle", label: manualContactLabel(el), initial: 0 });
          break;
        case "contact-co":
          link(el, "11", "14", operated);
          link(el, "11", "12", (s) => !operated(s));
          if (manual) inputs.push({ el: el.id, kind: "toggle", label: manualContactLabel(el), initial: 0 });
          break;
        case "pushbutton": {
          pushPoles(el).forEach((nc, i) => {
            const k = i + 1;
            if (nc) link(el, `${k}1`, `${k}2`, (s) => !press(s));
            else link(el, `${k}3`, `${k}4`, press);
          });
          // An emergency stop or a key latches (v0.7 E24): a click puts it in, a click lets it out.
          const latches = el.params.head === "estop" || el.params.head === "key";
          inputs.push({ el: el.id, kind: latches ? "toggle" : "press", label: el.label || (el.params.head === "estop" ? "Emergency stop" : "Push button"), initial: 0 });
          break;
        }
        case "selector": {
          // Position 0, I (1) or II (2); each pole closed in the positions it's set to.
          const at = (s: SimState) => s.inputs[el.id] ?? 0;
          selectorPoles(el).forEach((p, i) => {
            const k = i + 1;
            if (p.kind === "co") {
              const t = changeoverTerms(k, selectorPositions(el) === "3");
              link(el, t.com, t.second, (s) => p.closed.includes(at(s)));
              link(el, t.com, t.first, (s) => (p.closed12 ?? []).includes(at(s)));
            } else if (p.kind === "nc") {
              link(el, `${k}1`, `${k}2`, (s) => p.closed.includes(at(s)));
            } else {
              link(el, `${k}3`, `${k}4`, (s) => p.closed.includes(at(s)));
            }
          });
          const pos = selectorPositions(el);
          inputs.push({ el: el.id, kind: "select", label: el.label || "Selector", initial: 0, positions: pos === "4" ? ["1", "2", "3", "4"] : pos === "3" ? ["0", "I", "II"] : ["0", "I"], ...(pos === "3" ? { face: [1, 0, 2] } : {}) });
          break;
        }
        case "isolator": {
          const poles = typeof el.params.poles === "number" ? el.params.poles : 3;
          // An overload relay (v0.7 E23) is clicked to trip and clicked to reset, as a fuse is
          // clicked to blow: tripped, its poles open, 95-96 opens and 97-98 closes.
          if (el.params.function === "overload") {
            const intact = (s: SimState) => (s.inputs[el.id] ?? 1) === 1;
            for (let i = 0; i < poles; i++) link(el, String(2 * i + 1), String(2 * i + 2), intact);
            for (const a of isolatorAux(el)) link(el, a.a, a.b, a.nc ? intact : (s) => !intact(s));
            ops.set(el.id, (s) => !intact(s));
            inputs.push({ el: el.id, kind: "toggle", label: el.label || "Overload relay (click to trip)", initial: 1 });
            break;
          }
          const coilDriven = el.params.function === "contactor" && !!master;
          // Pushed in by hand at its poles (v0.8 E119): its coil's flag, given from here.
          if (coilDriven) pushable.set(el.id, master!.id);
          // Isolators and breakers start closed (on); toggling opens them.
          const closed = coilDriven ? operated : (s: SimState) => (s.inputs[el.id] ?? 1) === 1;
          // A contactor's normally closed main poles (v0.8 E369) are made with its coil off and open as the others close.
          for (const m of mainPoles(el)) {
            link(el, m.a, m.b, m.nc ? (s) => !closed(s) : closed);
            pole(el, "rated");
          }
          ops.set(el.id, closed);
          for (const a of isolatorAux(el)) link(el, a.a, a.b, a.nc ? (s) => !closed(s) : closed);
          if (!coilDriven) inputs.push({ el: el.id, kind: "toggle", label: el.label || "Isolator / breaker", initial: 1 });
          break;
        }
        case "terminal": {
          // A fused or knife terminal opens in Simulate (v0.8 E80), as a fuse is blown:
          // clicked open, clicked closed, drawn open while open. Nothing is kept in the file.
          if (!isOpenableTerminal(el)) break;
          const closed = (s: SimState) => (s.inputs[el.id] ?? 1) === 1;
          link(el, "1", "2", closed);
          // A fused terminal shows the load through it, read against its rating (v0.8 E167).
          if (el.params.function === "fuse") pole(el, "fusedTerminal");
          ops.set(el.id, (s) => !closed(s));
          inputs.push({ el: el.id, kind: "toggle", label: el.label || "Terminal (click to open)", initial: 1 });
          break;
        }
        case "fuse": {
          // Click to blow it, again to replace it (note 49). Drawn broken while blown.
          const poles = typeof el.params.poles === "number" ? el.params.poles : 1;
          const intact = (s: SimState) => (s.inputs[el.id] ?? 1) === 1;
          for (let i = 0; i < poles; i++) {
            link(el, String(2 * i + 1), String(2 * i + 2), intact);
            pole(el, "rated");
          }
          ops.set(el.id, (s) => !intact(s));
          inputs.push({ el: el.id, kind: "toggle", label: el.label || "Fuse (click to blow)", initial: 1 });
          break;
        }
        case "plant-view": {
          // Each shown pin is the device's own pin, the same on every view of it (simulated once, below).
          const item = project.plant.find((p) => p.id === el.params.plant);
          names.set(el.id, item ? plantLabel(item) : "plant");
          if (!item) break;
          for (const t of String(el.params.show ?? "").split(",").filter((x) => x && !isGone(x))) {
            links.push({ a: n(el, t), b: pinNode(item.id, t), el: el.id, src: el.id, closed: () => true, fixed: true });
          }
          for (const g of requireSymbol(el.symbol).bridged?.(el, project) ?? []) for (const t of g) viewGroups.set(`${el.id}\u0000${t}`, `${el.id}\u0000${g.join(",")}`);
          break;
        }
        case "coil":
          loads.push({ el: el.id, kind: "coil", a: n(el, "A1"), b: n(el, "A2") });
          break;
        case "timer-coil":
          loads.push({ el: el.id, kind: "timer", a: n(el, "A1"), b: n(el, "A2") });
          timers.set(el.id, {
            delay: parseDelay(el.params.time),
            // Its timing from its device where that sets one (v0.8 E291); its time stays the drawing's.
            mode: ((m) => (TIMER_MODES.includes(m as TimerMode) ? (m as TimerMode) : "on"))(withDevice(project, el).params.mode),
          });
          break;
        case "lamp":
          loads.push({
            el: el.id,
            kind: "lamp",
            a: n(el, "+V"),
            b: n(el, "-V"),
            ...(el.params.testPin === true ? { test: n(el, "LT") } : {}),
          });
          break;
      }
    }
  }
  // What an item runs from: its own power inputs, or for a module with none, those of the controller it's in.
  const supplied = (p: PlantItem) => (p.points ?? []).filter((q) => q.form === "supply-in").map((q) => pointRef(p.id, q.name));
  const powersOf = (item: PlantItem): string[] => {
    const own = supplied(item);
    if (own.length || !item.module) return own;
    const mates = new Set((project.controllers ?? []).find((x) => x.slots.some((q) => q.module === item.id))?.slots.map((q) => q.module));
    return project.plant.filter((p) => mates.has(p.id)).flatMap(supplied);
  };
  // Plant points (controller.md §6), once per device, on its own pins.
  for (const item of project.plant) {
    const pn = (t: string) => pinNode(item.id, t);
    const views = viewsOf(project, item.id);
    // Its plant commons (v0.6 E14): the return of its digital points that have no Return of their own.
    const commons = plantCommons(item);
    const common = commons[0] ? pn(commons[0]) : undefined;
    // A universal channel is what the point on it makes it (E746): a sensor's is read as an analogue one, not a contact.
    for (const pt of pointsAsUsed(project, item)) {
      const key = pointRef(item.id, pt.name);
      const said = pointName(project, item, pt, views);
      names.set(key, said);
      points.set(key, { form: pt.form, plant: item.id, name: pt.name });
      if (pt.form === "comms" || pt.form === "none") continue;
      // A *Through* point (v0.7 E26): In and Out are one conductor, on every view of it.
      if (pt.form === "through") {
        const pair = throughPins(pt);
        if (pair) links.push({ a: pn(pair[0]), b: pn(pair[1]), el: key, src: key, closed: () => true, fixed: true });
        continue;
      }
      // A power in/out (v0.8 E174): a load while anything else feeds its wires; a source, from its item's live power
      // input, when nothing does. Nothing is clicked or followed: it changes over by itself (settle, `pass`).
      if (pt.form === "supply-io") {
        const { sig, ret } = signalPins(pt);
        const when = `${key}:backup`;
        if (sig && ret) {
          loads.push({ el: key, kind: "plant", a: pn(sig), b: pn(ret), backup: when });
          const inputs = (item.points ?? []).filter((q) => q.form === "supply-in").map((q) => pointRef(item.id, q.name));
          supplies.push({ el: key, phases: [pn(sig)], ret: [pn(ret)], when, backup: { inputs } });
        }
        // On while it gives: its wires backed up.
        states.set(key, (s) => !!s.energised[when]);
        continue;
      }
      // An analogue point has no Supply of its own (v0.9 E61): an active sensor's power, and that of a plant an AO
      // drives, is its plant's power input; with one, its signal is there (or taken) only while that's powered.
      const powered = pt.form === "analogue-in" || (pt.form === "analogue-out" && (pt.sensor === "active-v" || pt.sensor === "active-i"));
      const powerIns = powered ? (item.points ?? []).filter((q) => q.form === "supply-in").map((q) => pointRef(item.id, q.name)) : [];
      if (pt.form === "dry-in" || pt.form === "powered-in" || pt.form === "supply-in" || pt.form === "analogue-in") {
        // Sensed, by the roles set on its pins (v0.6 E27): a dry input when its Input and Common are
        // joined, the others when there's a voltage across Signal and Return, or Line and Neutral.
        // A digital or analogue input with no Return is measured against the plant common (E14).
        // An analogue signal is there or it isn't (E11): no values.
        const { sig, ret } = signalPins(pt);
        const back = ret ? pn(ret) : pt.form === "powered-in" || pt.form === "analogue-in" ? common : undefined;
        // A *Power input* (v0.8 E81): each further Line is drawn against the same return, so current
        // shows on every phase; whether it's powered is read from its first Line. With no Neutral, its
        // first two Lines are the load. The same code as a socket's (v0.8 E111).
        if (pt.form === "supply-in") {
          const lines = pt.pins.filter((t) => pt.roles?.[t] === "line");
          const l = powerLoad(key, "plant", (lines.length ? lines : sig ? [sig] : []).map(pn), back, lines.map((t) => terminalLabel(item, t)));
          if (l) loads.push(l);
        } else if (sig && back) loads.push({ el: key, kind: pt.form === "dry-in" ? "dry" : "plant", a: pn(sig), b: back, ...(pt.form === "dry-in" ? { wetBy: powersOf(item) } : {}) });
        states.set(key, powerIns.length ? (s) => !!s.energised[key] && powerIns.some((r) => !!s.energised[r]) : (s) => !!s.energised[key]);
        continue;
      }
      // Outputs: clicked, or following their conditions (through a timer for the delay).
      const asked: (s: SimState) => boolean = pt.follows?.length ? (s) => !!s.timed[`${key}:f`] : (s) => (s.inputs[key] ?? 0) === 1;
      // An active sensor puts out its signal only while its plant's power input is powered (v0.9 E61; E11's Supply gone).
      const on: (s: SimState) => boolean = powerIns.length ? (s) => asked(s) && powerIns.some((r) => !!s.energised[r]) : asked;
      outputs.set(key, on);
      states.set(key, on);
      if (pt.follows?.length) {
        followers.push({ id: key, when: pt.follows, join: pt.join ?? "and" });
        // Its delay holds back coming on, going off, or both (v0.6 E18).
        timers.set(`${key}:f`, { delay: pt.delay ?? 0, mode: pt.delayFor === "off" ? "off" : pt.delayFor === "both" ? "on-off" : "on" });
      } else {
        inputs.push({ el: key, kind: "toggle", label: said, initial: 0 });
      }
      if (pt.form === "contact") {
        const { c, no, nc } = contactPins(pt);
        if (c && no) links.push({ a: pn(c), b: pn(no), el: key, src: key, closed: on });
        if (c && nc) links.push({ a: pn(c), b: pn(nc), el: key, src: key, closed: (s) => !on(s) });
        // A controller's digital output with a kind or a most set (v0.8 E338): its contact's load is worked out as a
        // protective device's is (E107), and read against its most. Unset, nothing is judged, and nothing is added.
        const lim = item.module ? outputLimit(project, item, pt) : undefined;
        if (lim && (lim.maxA || lim.type) && c && (no || nc)) {
          const mine = links.slice(-(no && nc ? 2 : 1));
          poles.set(key, { kind: "output", poles: mine });
        }
      } else {
        // A digital, analogue or power output is a source while it's on: Signal against Return, or Line
        // against Neutral, +V against 0V (v0.6 E27); a digital or analogue output with no Return, against
        // the plant common.
        const { sig, ret } = signalPins(pt);
        const back = ret ? pn(ret) : pt.form === "powered-out" || pt.form === "analogue-out" ? common : undefined;
        // Each Line a power output gives, a phase of the one source while it's on (v0.9 E216).
        const lines = pt.form === "supply-out" ? linePins(pt) : [];
        if (sig && (back || pt.form === "powered-out" || pt.form === "analogue-out")) {
          // An analogue signal never feeds a block or rail, though its return is often on 0 V (E11).
          if (pt.form !== "analogue-out") plantOuts.push({ i: supplies.length, sig: pn(sig), ...(back ? { com: back } : {}) });
          supplies.push({ el: key, phases: lines.length > 1 ? lines.map(pn) : [pn(sig)], ret: back ? [back] : [], when: key });
        } else if (lines.length > 1) {
          // A drive's U, V and W (v0.9 E216): no Neutral, so each is a phase of one source, against the others.
          supplies.push({ el: key, phases: lines.map(pn), ret: [], when: key });
        }
      }
    }
  }
  // A module's commons linked inside it (v0.4.x M6) are one node, as are a device's plant commons (v0.6 E14).
  for (const item of project.plant) {
    const commons = plantCommons(item);
    for (let i = 1; i < commons.length; i++) links.push({ a: pinNode(item.id, commons[0]!), b: pinNode(item.id, commons[i]!), el: item.id, src: item.id, closed: () => true, fixed: true, inside: true });
    for (const list of item.module?.commons ?? []) {
      for (let i = 1; i < list.length; i++) links.push({ a: pinNode(item.id, list[0]!), b: pinNode(item.id, list[i]!), el: item.id, src: item.id, closed: () => true, fixed: true, inside: true });
    }
  }
  // Busbars and distributions join their wires electrically (each wire still has its own number).
  for (const j of netJoins(project)) links.push({ a: node.get(`${j.a[0]}:${j.a[1]}`) ?? `${j.a[0]}:${j.a[1]}`, b: node.get(`${j.b[0]}:${j.b[1]}`) ?? `${j.b[0]}:${j.b[1]}`, el: j.el, src: j.el, closed: () => true, fixed: true });
  // A plant supply out feeds the distributions its wiring reaches, through switches and
  // fuses whatever their state (v0.5 A57). Two sources reaching one distribution feed it
  // together, which isn't a short.
  const wiring = new UnionFind();
  for (const l of links) wiring.union(l.a, l.b);
  for (const o of plantOuts) {
    const reach = [...barNode].filter(([, at]) => wiring.find(at) === wiring.find(o.sig)).map(([d]) => d);
    if (reach[0]) supplies[o.i]!.dist = reach[0];
  }
  // What each part's "on" is, for conditions: energised, lit, closed, operated.
  for (const [id, fn] of ops) {
    const el = byId.get(id);
    if (!el) continue;
    // A socket outlet is on while it's live, not while what's built into it is in (v0.9 E219).
    if (el.symbol === "socket") states.set(id, (s) => !!s.energised[id]);
    else if (el.symbol === "contact" && contactKind(el) === "nc") states.set(id, (s) => !fn(s));
    else states.set(id, fn);
  }
  for (const l of loads) {
    if (l.kind === "lamp") states.set(l.el, (s) => !!s.lamps[l.el]);
    else if (!states.has(l.el)) states.set(l.el, (s) => !!s.energised[l.el]);
  }
  for (const i of inputs) if (!states.has(i.el)) states.set(i.el, (s) => (s.inputs[i.el] ?? i.initial) !== 0);
  const flaggable = new Set(loads.filter((l) => l.kind === "coil" || l.kind === "timer").map((l) => l.el));
  const openable = new Set(project.pages.flatMap((pg) => pg.elements.filter(isOpenableTerminal).map((e) => e.id)));
  return { links, loads, supplies, followers, railNodes, ops, inputs, timers, names, outputs, points, states, viewGroups, flaggable, wireNode, nodes: node, openable, poles, pushable };
}

/** A device's own pin, whichever views show it. */
export function pinNode(plantId: string, pin: string): string {
  return `pin:${plantId}:${pin}`;
}

/** Is a condition met? */
export function conditionMet(c: Circuit, s: SimState, cond: Condition): boolean {
  const fn = c.states.get(cond.ref);
  return (fn ? fn(s) : false) === cond.on;
}

/** One or two conditions, joined. */
function conditionsMet(c: Circuit, s: SimState, when: Condition[], join: "and" | "or" = "and"): boolean {
  if (!when.length) return false;
  return join === "or" ? when.some((x) => conditionMet(c, s, x)) : when.every((x) => conditionMet(c, s, x));
}

// ---------------------------------------------------------------------------
// Solving


/** Everything off (isolators and breakers on), at time zero, solved. */
export function initialState(c: Circuit): SimState {
  return settle(c, { t: 0, inputs: {}, energised: {}, flags: {}, timed: {}, since: {}, lamps: {}, live: [], returns: [], short: false, unstable: false });
}

/**
 * A running simulation carried on to the circuit as it's since become (v0.9 E204), after a change to the project: every
 * switch's position, flag and timer, and the time, kept by what each is of; what's gone dropped; what's new at rest. A
 * selector given fewer positions goes to one it has.
 */
export function carryState(c: Circuit, s: SimState): SimState {
  const inputs = new Map(c.inputs.map((i) => [i.el, i] as const));
  const coils = new Set<string>([...c.loads.filter((l) => l.kind !== "lamp").map((l) => l.el), ...c.followers.map((f) => `${f.id}:f`), ...c.outputs.keys(), ...c.timers.keys(), ...c.supplies.flatMap((x) => (x.when ? [x.when] : []))]);
  const only = <V>(o: Record<string, V> | undefined, has: (id: string) => boolean): Record<string, V> => Object.fromEntries(Object.entries(o ?? {}).filter(([id]) => has(id)));
  const set = Object.fromEntries(
    Object.entries(only(s.inputs, (id) => inputs.has(id))).map(([id, v]) => {
      const at = inputs.get(id)!;
      return [id, at.positions && !(at.face ?? at.positions.map((_, i) => i)).includes(v) ? at.initial : v];
    }),
  );
  return settle(c, {
    ...s,
    inputs: set,
    ...(s.steps ? { steps: only(s.steps, (id) => inputs.has(id)) } : {}),
    energised: only(s.energised, (id) => coils.has(id)),
    flags: only(s.flags, (id) => c.flaggable.has(id)),
    timed: only(s.timed, (id) => c.timers.has(id)),
    since: only(s.since, (id) => c.timers.has(id)),
  });
}

/** One pass: which loads are energised with the contacts as they are. */
function pass(c: Circuit, s: SimState) {
  const uf = new UnionFind();
  for (const l of c.links) if (l.closed(s)) uf.union(l.a, l.b);
  const domsOf = (list: Supply[]) =>
    list.map((x) => ({
      phases: new Set(x.phases.map((p) => uf.find(p))),
      ret: new Set(x.ret.map((r) => uf.find(r))),
    }));
  // Backup points (v0.8 E174), with no timers: what's live with every one left out; then each whose wires are dead and
  // one of whose item's power inputs is live comes on. The pass repeats until nothing more comes on (v0.8 E214), so a
  // backup fed from another backup's bus comes on after it; backups that only feed each other, with nothing behind
  // them, never start. Nothing blinks: a backup on stays on until the next change, when it's all worked out afresh.
  const backups = new Set<string>();
  if (c.supplies.some((x) => x.backup)) {
    for (let more = true, round = 0; more && round < 32; round++) {
      more = false;
      const doms0 = domsOf(liveSupplies(c, s, uf, backups));
      const roots0 = new Set(doms0.flatMap((d) => [...d.phases]));
      const live0 = (a: string, b: string) => {
        const [x, y] = [uf.find(a), uf.find(b)];
        return x !== y && doms0.some((d) => (d.phases.has(x) && d.ret.has(y)) || (d.phases.has(y) && d.ret.has(x)) || (d.phases.has(x) && d.phases.has(y)));
      };
      for (const x of c.supplies) {
        if (!x.backup || !x.when || backups.has(x.when)) continue;
        if (x.phases.some((p) => roots0.has(uf.find(p)))) continue;
        if (x.backup.inputs.some((id) => c.loads.some((l) => l.el === id && live0(l.a, l.b)))) {
          backups.add(x.when);
          more = true;
        }
      }
    }
  }
  // Each live supply: its phases (kept apart) and its return.
  const live = liveSupplies(c, s, uf, backups);
  const doms = domsOf(live);
  const phaseRoots = new Set(doms.flatMap((d) => [...d.phases]));
  const retRoots = new Set(doms.flatMap((d) => [...d.ret]));
  const across = (x: string, y: string) => {
    const a = uf.find(x);
    const b = uf.find(y);
    if (a === b) return false;
    return doms.some(
      (d) => (d.phases.has(a) && d.ret.has(b)) || (d.phases.has(b) && d.ret.has(a)) || (d.phases.has(a) && d.phases.has(b)),
    );
  };
  // A three-line load (v0.8 E124) runs only while all three are live, each from a different line of one supply:
  // with a line missing (a fuse opened on one phase, a pole not made) or two on one, it doesn't run.
  const threeLive = (lines: string[]) => {
    const roots = lines.map((x) => uf.find(x));
    return new Set(roots).size === roots.length && doms.some((d) => roots.every((r) => d.phases.has(r)));
  };
  const on = (l: Load) =>
    l.backup && backups.has(l.backup) ? false : l.kind === "dry" ? uf.find(l.a) === uf.find(l.b) : l.lines ? threeLive(l.lines) : across(l.a, l.b) || (!!l.test && across(l.test, l.b));
  // A short: a phase joined straight to its return, two phases of one supply
  // joined, or two different supplies feeding one conductor.
  const fedBy = new Map<string, number>();
  const short =
    live.some((x) => {
      const ph = x.phases.map((p) => uf.find(p));
      return ph.some((p) => x.ret.some((r) => uf.find(r) === p)) || new Set(ph).size < ph.length;
    }) ||
    live.some((x, i) =>
      x.phases.some((p) => {
        const r = uf.find(p);
        const other = fedBy.get(r);
        fedBy.set(r, i);
        // Two sources on the same distribution (a battery and the UPS output it backs) feed it together, as do two
        // backup points on one bus (v0.8 E174).
        return other !== undefined && other !== i && !(x.dist && live[other]!.dist === x.dist) && !(x.backup && live[other]!.backup);
      }),
    );
  return { uf, phaseRoots, retRoots, short, on, live, backups };
}

/**
 * The supplies that are live: every Incoming supply, and each transformer
 * whose primary is energised, with its secondary turned the way its primary
 * is fed. (A transformer fed from another transformer is worked out after it.)
 */
function liveSupplies(c: Circuit, s: SimState, uf: UnionFind, backups?: Set<string>): Supply[] {
  const out: Supply[] = c.supplies.filter((x) => !x.when);
  // A backup point (v0.8 E174) is live as `pass` decides it, or as settled.
  const pending = c.supplies.filter((x) => x.when && (x.backup && backups ? backups.has(x.when) : s.energised[x.when]));
  for (let round = 0; pending.length && round < 8; round++) {
    for (let i = 0; i < pending.length; i++) {
      const x = pending[i]!;
      if (!x.primary) {
        out.push(x);
        pending.splice(i--, 1);
        continue;
      }
      const p1 = uf.find(x.primary[0]);
      const p2 = uf.find(x.primary[1]);
      const fed = out.find((d) => d.phases.some((p) => uf.find(p) === p2) && d.ret.some((r) => uf.find(r) === p1));
      const straight = out.some((d) => d.phases.some((p) => uf.find(p) === p1));
      if (!fed && !straight && round < 7) continue;
      // P2 on the phase and P1 on the return: the secondary's live side is S2.
      out.push(fed && !straight ? { ...x, phases: x.ret, ret: x.phases } : x);
      pending.splice(i--, 1);
    }
  }
  return out;
}

/** A part or link on the way current takes (v0.6 E17): between two nodes, its element; a live supply's own, `virtual`. */
interface FlowEdge {
  a: string;
  b: string;
  el: string;
  virtual?: true;
  /** A load (a lamp, a coil, a plant point that takes power), as against a closed link (v0.7 E17). */
  load?: true;
  /** A closed openable terminal (v0.8 E80): its two sides one conductor, no hop between them. */
  zero?: true;
  /** Commons joined inside a module or a plant (v0.9 E889): no hop between them either, each a terminal still. */
  inside?: true;
}

/**
 * What carries current now (v0.6 E17): the closed links and the parts that
 * are on, where they lie on a loop through a live supply, from its phase
 * round to its return. A live wire that goes nowhere carries none. Found as
 * the blocks (biconnected parts) of the circuit that hold a supply, each
 * supply joined to its return by an edge of its own; `dist` counts each
 * node's hops from the supply's phase along the flow, so current runs from a
 * lower count to a higher.
 */
/** Where counts on the return side start, back from the return (v0.7 E17): above any count from a phase. */
export const RETURN_COUNT = 1_000_000;

/**
 * Nothing could ever feed the project (v0.8 E55): it has something to power
 * but no source of its own, an Incoming supply or a plant's power output (a
 * transformer only passes on what its primary is given).
 */
export function unsupplied(c: Circuit): boolean {
  return c.loads.length > 0 && !c.supplies.some((x) => !x.primary);
}

/**
 * The dry inputs' own loops (E801, his question of 30 Dec 2026, 20:19): what reads a volt-free contact puts a small voltage
 * out of its Input and takes it back at its Common. Each as a source of its own while what it's in is powered: drawn, and
 * never one of the panel's supplies, so it's no short where the contact joins the two, no load, and no wire's feed.
 */
function ownLoops(c: Circuit, s: SimState): { on: boolean; loop: Supply }[] {
  return c.loads.flatMap((l) => (l.kind === "dry" && (!l.wetBy?.length || l.wetBy.some((id) => !!s.energised[id])) ? [{ on: !!s.energised[l.el], loop: { el: l.el, phases: [l.a], ret: [l.b] } }] : []));
}

/** What the dry inputs' own loops make live, both sides of each, its contact made or not (E801). */
export function ownLive(c: Circuit, s: SimState): Set<string> {
  const out = new Set<string>();
  const loops = ownLoops(c, s);
  if (!loops.length) return out;
  const uf = new UnionFind();
  for (const l of c.links) if (l.closed(s)) uf.union(l.a, l.b);
  const roots = new Set(loops.flatMap((x) => [...x.loop.phases, ...x.loop.ret]).map((v) => uf.find(v)));
  for (const l of [...c.links, ...c.loads]) for (const v of [l.a, l.b]) if (roots.has(uf.find(v))) out.add(v);
  return out;
}

/**
 * What carries current, from the panel's supplies; or `own`, the dry inputs' own loops, their contacts made, by themselves,
 * for drawing it (E801). Apart, as each is a source of its own: counted with the panel's, a loop whose Common is on the
 * panel's 0 V was drawn running out of its Common, towards the panel's return (v0.9 E889).
 */
export function currentFlow(c: Circuit, s: SimState, own = false): { edges: FlowEdge[]; dist: Map<string, number>; lines: { el: string; phases: string[] }[] } {
  const loops = own ? ownLoops(c, s).flatMap((x) => (x.on ? [x.loop] : [])) : [];
  if (own && !loops.length) return { edges: [], dist: new Map(), lines: [] };
  const uf = new UnionFind();
  const closed = c.links.filter((l) => l.closed(s));
  for (const l of closed) uf.union(l.a, l.b);
  const all: FlowEdge[] = closed.map((l) => ({ a: l.a, b: l.b, el: l.el, ...(c.openable?.has(l.el) ? { zero: true as const } : {}), ...(l.inside ? { inside: true as const } : {}) }));
  const liveNow = new Set(s.live);
  for (const l of own ? [] : c.loads) {
    // A dry input's loop is its own voltage, not one of the panel's supplies' (`ownLoops`).
    if (l.kind === "dry") continue;
    if (l.kind === "lamp") {
      if (!s.lamps[l.el]) continue;
      // A lamp carries current only on the side that lights it (v0.8 E77): +V while +V is
      // live, its test terminal while LT is, both when both are.
      const viaTest = !!l.test && liveNow.has(l.test);
      // Lit with neither side live (wired the other way round, across a return): its +V as before.
      if (liveNow.has(l.a) || !viaTest) all.push({ a: l.a, b: l.b, el: l.el, load: true });
      if (viaTest) all.push({ a: l.test!, b: l.b, el: l.el, load: true });
      continue;
    }
    if (!s.energised[l.el]) continue;
    all.push({ a: l.a, b: l.b, el: l.el, load: true });
    for (const m of l.more ?? []) if (liveNow.has(m)) all.push({ a: m, b: l.b, el: l.el, load: true });
  }
  const live = own ? loops : liveSupplies(c, s, uf);
  for (const x of live) for (const p of x.phases) for (const r of x.ret) all.push({ a: p, b: r, el: x.el, virtual: true });
  // A supply with no return (three phases, no Neutral): its phases against each other (v0.8 E81).
  for (const x of live) if (!x.ret.length) for (let i = 1; i < x.phases.length; i++) all.push({ a: x.phases[i - 1]!, b: x.phases[i]!, el: x.el, virtual: true });
  // Blocks by Tarjan's method, kept on a stack of edges, without recursion.
  const adj = new Map<string, number[]>();
  all.forEach((e, i) => {
    if (e.a === e.b) return;
    for (const v of [e.a, e.b]) {
      const list = adj.get(v);
      if (list) list.push(i);
      else adj.set(v, [i]);
    }
  });
  const disc = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: number[] = [];
  const flowing = new Set<number>();
  let time = 0;
  const block = (until: number) => {
    const got: number[] = [];
    while (stack.length) {
      const e = stack.pop()!;
      got.push(e);
      if (e === until) break;
    }
    // A loop, not a supply's own edge standing alone (a bridge): its secondary isolated, nothing flows.
    if (got.length > 1 && got.some((e) => all[e]!.virtual)) for (const e of got) flowing.add(e);
  };
  for (const root of adj.keys()) {
    if (disc.has(root)) continue;
    disc.set(root, time);
    low.set(root, time++);
    const frames: { v: string; via: number; i: number }[] = [{ v: root, via: -1, i: 0 }];
    while (frames.length) {
      const f = frames[frames.length - 1]!;
      const list = adj.get(f.v)!;
      if (f.i < list.length) {
        const e = list[f.i++]!;
        if (e === f.via) continue;
        const w = all[e]!.a === f.v ? all[e]!.b : all[e]!.a;
        if (!disc.has(w)) {
          stack.push(e);
          disc.set(w, time);
          low.set(w, time++);
          frames.push({ v: w, via: e, i: 0 });
        } else if (disc.get(w)! < disc.get(f.v)!) {
          stack.push(e);
          low.set(f.v, Math.min(low.get(f.v)!, disc.get(w)!));
        }
      } else {
        frames.pop();
        const parent = frames[frames.length - 1];
        if (!parent) continue;
        low.set(parent.v, Math.min(low.get(parent.v)!, low.get(f.v)!));
        if (low.get(f.v)! >= disc.get(parent.v)!) block(f.via);
      }
    }
  }
  const edges = [...flowing].map((i) => all[i]!);
  // Hops from the phases, along what carries current.
  // A closed openable terminal's two sides are no hop apart (v0.8 E80): counted as the one conductor they
  // are on the drawing, so the counts are as they'd be without it.
  const dist = new Map<string, number>();
  const near = new Map<string, [string, number][]>();
  for (const e of edges) {
    if (e.virtual) continue;
    for (const [v, w] of [[e.a, e.b], [e.b, e.a]] as const) {
      const list = near.get(v);
      if (list) list.push([w, e.zero || e.inside ? 0 : 1]);
      else near.set(v, [[w, e.zero || e.inside ? 0 : 1]]);
    }
  }
  const spread = (from: Map<string, number>, adj: Map<string, [string, number][]>, stop?: Set<string>) => {
    // Breadth first, a no-hop step taken before the others (a 0-1 search); without one, the plain count.
    const queue = [...from.keys()];
    for (let i = 0; i < queue.length; ) {
      const v = queue[i++]!;
      const d = from.get(v)!;
      for (const [w, step] of adj.get(v) ?? []) {
        if (stop?.has(w)) continue;
        const was = from.get(w);
        if (was !== undefined && was <= d + step) continue;
        from.set(w, d + step);
        if (step) queue.push(w);
        else queue.splice(i, 0, w);
      }
    }
  };
  // On the return side of the loads, current runs towards the return (v0.7 E17): what's
  // reached from a supply's return without passing through a load is counted back from
  // the return, so its direction never depends on how many parts another load has on its
  // line side. The counts there sit above every count from the phases.
  const back = new Map<string, [string, number][]>();
  for (const e of edges) {
    if (e.virtual || e.load) continue;
    for (const [v, w] of [[e.a, e.b], [e.b, e.a]] as const) {
      const list = back.get(v);
      if (list) list.push([w, e.zero || e.inside ? 0 : 1]);
      else back.set(v, [[w, e.zero || e.inside ? 0 : 1]]);
    }
  }
  const phases = new Set(live.flatMap((x) => x.phases));
  // On the line side too no load is passed through (v0.9 E882): round by another load and the return, a feed with more
  // contacts in it than that way has was counted from its own far end, and drawn running back up from its load.
  for (const p of phases) if (near.has(p)) dist.set(p, 0);
  spread(dist, back);
  const fromReturn = new Map<string, number>();
  for (const x of live) for (const r of x.ret) if (!fromReturn.has(r) && near.has(r) && !phases.has(r)) fromReturn.set(r, 0);
  spread(fromReturn, back, phases);
  // What's between loads in series is counted on from the line side, through them.
  spread(dist, near, new Set([...dist.keys(), ...fromReturn.keys()]));
  for (const [v, n] of fromReturn) dist.set(v, RETURN_COUNT - n);
  return { edges, dist, lines: live.map((x) => ({ el: x.el, phases: x.phases })) };
}

/** Solve until stable at the current time. */
export function settle(c: Circuit, s: SimState): SimState {
  const next: SimState = { ...s, inputs: { ...s.inputs }, energised: { ...s.energised }, flags: { ...s.flags }, timed: { ...s.timed }, since: { ...s.since } };
  next.unstable = false;
  for (let i = 0; i < 64; i++) {
    const r = pass(c, next);
    let changed = false;
    for (const l of c.loads) {
      if (l.kind === "lamp") continue;
      const v = r.on(l);
      if (!!next.energised[l.el] !== v) {
        next.energised[l.el] = v;
        changed = true;
      }
    }
    // Plant outputs that follow conditions: the conditions drive a timer (for the delay), and the timer the output.
    for (const f of c.followers) {
      const v = conditionsMet(c, next, f.when, f.join);
      if (!!next.energised[`${f.id}:f`] !== v) {
        next.energised[`${f.id}:f`] = v;
        changed = true;
      }
    }
    // Backup points' state (v0.8 E174), as this pass found it.
    for (const x of c.supplies) {
      if (!x.backup || !x.when) continue;
      const v = r.backups.has(x.when);
      if (!!next.energised[x.when] !== v) {
        next.energised[x.when] = v;
        changed = true;
      }
    }
    // Outputs' own state, so sources (a powered output, a supply out) switch with them.
    for (const [id, fn] of c.outputs) {
      const v = fn(next);
      if (!!next.energised[id] !== v) {
        next.energised[id] = v;
        changed = true;
      }
    }
    // Timers.
    for (const [id, t] of c.timers) {
      // A timer flagged to run its time runs as if it were energised (v0.8 E22).
      const r = stepTimer(t.mode, t.delay, !!next.energised[id] || next.flags[id] === "run", !!next.timed[id], next.since[id], next.t);
      const done = r.done;
      if (r.since === undefined) delete next.since[id];
      else next.since[id] = r.since;
      if (done !== !!next.timed[id]) {
        next.timed[id] = done;
        changed = true;
      }
    }
    if (!changed) {
      for (const l of c.loads) if (l.kind !== "lamp") next.energised[l.el] = !!next.energised[l.el];
      for (const f of c.followers) next.energised[`${f.id}:f`] = !!next.energised[`${f.id}:f`];
      for (const x of c.supplies) if (x.backup && x.when) next.energised[x.when] = !!next.energised[x.when];
      next.lamps = Object.fromEntries(c.loads.filter((l) => l.kind === "lamp").map((l) => [l.el, r.on(l)]));
      next.short = r.short;
      const live = new Set<string>();
      for (const l of [...c.links, ...c.loads]) {
        for (const x of [l.a, l.b]) if (r.phaseRoots.has(r.uf.find(x))) live.add(x);
      }
      for (const sup of r.live) for (const x of sup.phases) live.add(x);
      next.live = [...live];
      const returns = new Set<string>();
      for (const l of [...c.links, ...c.loads]) {
        for (const x of [l.a, l.b]) if (!live.has(x) && r.retRoots.has(r.uf.find(x))) returns.add(x);
      }
      for (const sup of r.live) for (const x of sup.ret) if (!live.has(x)) returns.add(x);
      next.returns = [...returns];
      return next;
    }
  }
  next.unstable = true;
  return next;
}

// ---------------------------------------------------------------------------
// Timers

const EPS = 1e-9;

/**
 * One timer at time t. `since` is when its current timing phase started
 * (undefined when it isn't timing). Returns whether its contacts are
 * operated and the new `since`.
 */
export function stepTimer(
  mode: TimerMode,
  delay: number,
  energised: boolean,
  done: boolean,
  since: number | undefined,
  t: number,
): { done: boolean; since: number | undefined } {
  const el = (from: number) => t - from + EPS;
  switch (mode) {
    case "on":
      if (!energised) return { done: false, since: undefined };
      since ??= t;
      return { done: el(since) >= delay, since };
    case "off":
      if (energised) return { done: true, since: undefined };
      if (!done) return { done: false, since: undefined };
      since ??= t;
      return el(since) < delay ? { done: true, since } : { done: false, since: undefined };
    case "on-off":
      if (energised) {
        if (done) return { done: true, since: undefined };
        since ??= t;
        return el(since) >= delay ? { done: true, since: undefined } : { done: false, since };
      }
      if (!done) return { done: false, since: undefined };
      since ??= t;
      return el(since) < delay ? { done: true, since } : { done: false, since: undefined };
    case "interval":
      // On as soon as it's energised, off again after the time (or when de-energised).
      if (!energised) return { done: false, since: undefined };
      since ??= t;
      return { done: el(since) < delay, since };
    case "flash-on":
    case "flash-off": {
      if (!energised) return { done: false, since: undefined };
      since ??= t;
      if (delay <= 0) return { done: mode === "flash-on", since };
      const phase = Math.floor(el(since) / delay) % 2 === 0;
      return { done: mode === "flash-on" ? phase : !phase, since };
    }
  }
}

/** When a timer will next change, or null if it won't by itself. */
export function timerEvent(mode: TimerMode, delay: number, since: number | undefined, t: number): number | null {
  if (since === undefined) return null;
  if (mode === "flash-on" || mode === "flash-off") {
    if (delay <= 0) return null;
    return since + (Math.floor((t - since + EPS) / delay) + 1) * delay;
  }
  // Already past (an on-delay that has timed out stays timed out).
  return since + delay > t + EPS ? since + delay : null;
}

/**
 * Flip a switch, isolator or field contact; or step a selector one position along (v0.8 E365): in the order its
 * positions are on its face (I, 0, II), turning back at either end, so a three position never goes from I to II
 * without passing 0. `back` (Shift+click) steps it the other way.
 */
export function toggle(c: Circuit, s: SimState, el: string, back = false): SimState {
  const input = c.inputs.find((i) => i.el === el);
  if (!input) return s;
  const cur = s.inputs[el] ?? input.initial;
  if (!input.positions) return settle(c, { ...s, inputs: { ...s.inputs, [el]: cur === 1 ? 0 : 1 } });
  const face = input.face ?? input.positions.map((_, i) => i);
  const at = Math.max(0, face.indexOf(cur));
  // Not stepped yet: from a middle position (a three position's 0) it goes to I first, as it always has.
  let dir: 1 | -1 = s.steps?.[el] ?? (at > 0 ? -1 : 1);
  if (back) dir = dir === 1 ? -1 : 1;
  if (at + dir < 0 || at + dir >= face.length) dir = dir === 1 ? -1 : 1;
  const next = face[at + dir] ?? cur;
  return settle(c, { ...s, inputs: { ...s.inputs, [el]: next }, ...(back ? {} : { steps: { ...s.steps, [el]: dir } }) });
}

/**
 * Flag a coil or timer by hand, or clear its flag (v0.8 E22). A coil's flag
 * moves its contacts as if it had pulled in; a timer's runs its function and
 * time, or with `now` (Shift+click) puts its contacts over at once. A click on
 * a flagged one clears it, whichever way it was flagged.
 */
export function flag(c: Circuit, s: SimState, el: string, now = false): SimState {
  if (!c.flaggable.has(el)) return s;
  const flags = { ...s.flags };
  if (flags[el]) delete flags[el];
  else flags[el] = now && c.timers.has(el) ? "now" : "run";
  return settle(c, { ...s, flags });
}

/**
 * A contactor pushed in by hand at its poles (v0.8 E119), as on a bench: its coil's flag (E22), one state, given
 * from here. Down, it's pushed in for as long as the mouse is (the flag set); up, let out (the flag cleared). One
 * that's pulled in already, or flagged, isn't pushed any further. A relay's contacts aren't pushed.
 */
export function push(c: Circuit, s: SimState, el: string, down: boolean): SimState {
  const coil = c.pushable?.get(el);
  if (!coil) return s;
  if (down && (s.energised[coil] || s.flags[coil])) return s;
  if (!down && !s.flags[coil]) return s;
  const flags = { ...s.flags };
  if (down) flags[coil] = "run";
  else delete flags[coil];
  return settle(c, { ...s, flags });
}

/** An input's current setting. */
export function inputValue(c: Circuit, s: SimState, el: string): number {
  return s.inputs[el] ?? c.inputs.find((i) => i.el === el)?.initial ?? 0;
}

/** Press and release a push button. */
export function press(c: Circuit, s: SimState, el: string): SimState {
  const down = settle(c, { ...s, inputs: { ...s.inputs, [el]: 1 } });
  return settle(c, { ...down, inputs: { ...down.inputs, [el]: 0 } });
}

/** Let time pass, stopping at each timer as it completes. */
export function advance(c: Circuit, s: SimState, seconds: number): SimState {
  let cur = settle(c, s);
  const end = cur.t + seconds;
  for (let guard = 0; guard < 5000; guard++) {
    let nextEvent = end;
    for (const [id, t] of c.timers) {
      const at = timerEvent(t.mode, t.delay, cur.since[id], cur.t);
      if (at !== null) nextEvent = Math.min(nextEvent, Math.max(cur.t, at));
    }
    cur = settle(c, { ...cur, t: nextEvent });
    if (nextEvent >= end) break;
  }
  return cur;
}

/** Seconds until the next running timer completes, or null if none is running. */
export function nextTimer(c: Circuit, s: SimState): number | null {
  let best: number | null = null;
  for (const [id, t] of c.timers) {
    const at = timerEvent(t.mode, t.delay, s.since[id], s.t);
    if (at === null) continue;
    const left = Math.max(0, at - s.t);
    best = best === null ? left : Math.min(best, left);
  }
  return best;
}

// ---------------------------------------------------------------------------
// Expectations (controller.md §6), judged live as the panel is operated. Check logic went in v0.6 (E19).

/** Something done by hand in Simulate, for Claude's simulate tool to report step by step. */
export type Action = { do: "toggle"; el: string; back?: true } | { do: "press"; el: string } | { do: "flag"; el: string; now?: true } | { do: "wait"; seconds: number };

/**
 * Nothing is part-way through timing (a flasher doesn't count: it never
 * stops). "Should be … when …" is only judged at rest, so an input that
 * follows a few seconds behind isn't red while it catches up.
 */
export function atRest(c: Circuit, s: SimState, only?: Set<string>): boolean {
  for (const [id, t] of c.timers) {
    if (t.mode === "flash-on" || t.mode === "flash-off") continue;
    if (only && !only.has(id)) continue;
    if (timerEvent(t.mode, t.delay, s.since[id], s.t) !== null) return false;
  }
  return true;
}

/**
 * How an expectation stands now: "ok" (green), "bad" (red, or a never
 * statement come true), or "wait" while something is still timing.
 */
export function judge(c: Circuit, s: SimState, e: Expectation): "ok" | "bad" | "wait" {
  const met = conditionsMet(c, s, e.when, e.join);
  if (e.kind === "never") return met ? "bad" : "ok";
  // Only timers this expectation depends on hold it: a fail timer elsewhere doesn't.
  if (!atRest(c, s, timersFor(c, e))) return "wait";
  const want = met ? e.on !== false : e.on === false;
  const is = c.states.get(e.point ?? "")?.(s) ?? false;
  return is === want ? "ok" : "bad";
}

/**
 * How long an expectation that's *Waiting* can still take (v0.8 E203): the longest any timer it depends on has left,
 * in seconds, or null where it isn't waiting on one.
 */
export function waitLeft(c: Circuit, s: SimState, e: Expectation): number | null {
  if (e.kind === "never") return null;
  let left: number | null = null;
  for (const id of timersFor(c, e)) {
    const r = timerRemaining(c, s, id);
    if (r !== null && (left === null || r > left)) left = r;
  }
  return left;
}

const timerCache = new WeakMap<Circuit, Map<string, Set<string>>>();

/**
 * The timers between an input and its conditions: those one side depends on
 * and the other doesn't (a plant output's delay, a timer relay in the path).
 * A timer upstream of both moves them together, so it doesn't hold the
 * expectation.
 */
export function timersFor(c: Circuit, e: Expectation): Set<string> {
  let cache = timerCache.get(c);
  if (!cache) timerCache.set(c, (cache = new Map()));
  const k = [e.point ?? "", ...e.when.map((w) => w.ref)].join("|");
  let out = cache.get(k);
  if (!out) {
    const timersOf = (refs: string[]) => {
      const seen = trace(c, refs).seen;
      return new Set([...c.timers.keys()].filter((id) => seen.has(id) || (id.endsWith(":f") && seen.has(id.slice(0, -2)))));
    };
    const a = timersOf(e.point ? [e.point] : []);
    const b = timersOf(e.when.map((w) => w.ref));
    out = new Set([...a, ...b].filter((id) => a.has(id) !== b.has(id)));
    cache.set(k, out);
  }
  return out;
}

/** What the given things depend on: the inputs that can change them, and every load, output and part passed on the way. */
function trace(c: Circuit, refs: string[]): { inputs: Set<string>; seen: Set<string> } {
  const uf = new UnionFind();
  const rails = new Set([...c.supplies.flatMap((x) => [...x.phases, ...x.ret]), ...c.railNodes]);
  for (const l of c.links) if (!rails.has(l.a) && !rails.has(l.b)) uf.union(l.a, l.b);
  const linksByComp = new Map<string, Link[]>();
  for (const l of c.links) {
    for (const x of [l.a, l.b]) {
      if (rails.has(x)) continue;
      const k = uf.find(x);
      if (!linksByComp.has(k)) linksByComp.set(k, []);
      linksByComp.get(k)!.push(l);
    }
  }
  const loadById = new Map(c.loads.map((l) => [l.el, l]));
  const inputIds = new Set(c.inputs.map((i) => i.el));
  const followerOf = new Map(c.followers.map((f) => [f.id, f]));
  const out = new Set<string>();
  for (const x of c.supplies) if (x.when && inputIds.has(x.when)) out.add(x.when);
  // A switched source's nodes (a plant's powered or analogue output, v0.8 E203): what's fed from one depends on it,
  // so its own conditions, and its delay, are followed back too. A distribution or an incoming supply isn't switched.
  const sourceAt = new Map<string, string[]>();
  for (const x of c.supplies) {
    if (!x.when || inputIds.has(x.when)) continue;
    for (const n of [...x.phases, ...x.ret]) sourceAt.set(n, [...(sourceAt.get(n) ?? []), x.when]);
  }
  const seen = new Set<string>();
  const queue = [...refs];
  while (queue.length) {
    const id = queue.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    if (inputIds.has(id)) out.add(id);
    const f = followerOf.get(id);
    if (f) queue.push(...f.when.map((w) => w.ref));
    // A contact (or other switched part) named directly: what drives it.
    for (const l of c.links) if (l.el === id && l.src !== id) queue.push(l.src);
    const load = loadById.get(id);
    if (!load) continue;
    for (const x of [load.a, load.b]) {
      queue.push(...(sourceAt.get(x) ?? []));
      if (rails.has(x)) continue;
      for (const l of linksByComp.get(uf.find(x)) ?? []) {
        if (inputIds.has(l.src)) out.add(l.src);
        else queue.push(l.src);
        for (const n of [l.a, l.b]) queue.push(...(sourceAt.get(n) ?? []));
      }
    }
  }
  return { inputs: out, seen };
}

/** Describe an action for people. */
export function describeAction(c: Circuit, a: Action, inputLabel = true): string {
  if (a.do === "wait") return `wait ${a.seconds} s`;
  const name = c.names.get(a.el) ?? a.el;
  const input = c.inputs.find((i) => i.el === a.el);
  const what = inputLabel && input?.label ? ` (${input.label})` : "";
  if (a.do === "flag") return `flag ${name}${a.now ? " at once" : ""}`;
  return a.do === "press" ? `press ${name}${what}` : `operate ${name}${what}`;
}

// ---------------------------------------------------------------------------
// Helpers for supplies and plant

/** Terminals of an Incoming supply part, by its system. */
/**
 * An Incoming supply's feeds and return, from the supply it picks (v0.6 E29):
 * its arrows by role, Line, L1 to L3, +V and -V feeding, and Neutral, 0V or M
 * the return.
 */
function supplySystem(el: Element): { phases: string[]; ret: string | null } {
  const roles = supplyRoles(el);
  const ret = roles.find((r) => !roleFeeds(r));
  return { phases: roles.filter(roleFeeds).map(roleTerminal), ret: ret ? roleTerminal(ret) : null };
}

/** Kept for callers of the old name: a point's ref. */
export const plantInputId = pointRef;

/** For drawing: which elements are operated just now (contacts in their operated position). */
export function operatedNow(c: Circuit, s: SimState): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const [id, fn] of c.ops) out[id] = fn(s);
  return out;
}

/** Hold a push button down (true) or let it go (false). */
export function hold(c: Circuit, s: SimState, el: string, down: boolean): SimState {
  if (!c.inputs.some((i) => i.el === el)) return s;
  return settle(c, { ...s, inputs: { ...s.inputs, [el]: down ? 1 : 0 } });
}

/** Seconds left before a timer next changes, while it's timing. */
export function timerRemaining(c: Circuit, s: SimState, id: string): number | null {
  const t = c.timers.get(id);
  if (!t) return null;
  const at = timerEvent(t.mode, t.delay, s.since[id], s.t);
  return at === null ? null : Math.max(0, at - s.t);
}

/** An unlinked contact's input: what works it, when a quantity does (v0.7 E25). */
function manualContactLabel(el: Element): string {
  return contactOperator(el) ? contactName(el) : "Contact (no coil)";
}

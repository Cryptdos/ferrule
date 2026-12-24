/**
 * Simulate (DESIGN.md §9), a layer over the workbenches since v0.9 E204: the same sheets and the same panel, but
 * clicking a switch operates it, coils pull in, lamps light and timers run. One runs while it's on, whichever
 * workbench is open.
 */
import type { Expectation, Project } from "../core/model";
import { supplyLoads, usesLoads } from "../core/supplyload";
import { feedLines, type FeedLine } from "../core/feeds";
import {
  advance,
  carryState,
  compile,
  describeAction,
  flag,
  initialState,
  inputValue,
  nextTimer,
  operatedNow,
  hold,
  judge,
  timerRemaining,
  waitLeft,
  press,
  push,
  toggle,
  type Action,
  type Circuit,
  type SimState,
} from "../core/sim";

export class Simulator {
  circuit: Circuit = $state.raw()!;
  state: SimState = $state()!;
  running = $state(true);
  speed = $state(1);
  /** What was done since reset, for replaying and reporting. */
  log: Action[] = $state([]);
  private timer: ReturnType<typeof setInterval> | null = null;

  /**
   * Every supply's and protective or switching device's load (v0.8 E107), worked out off the
   * drawing's thread, kept until the simulation changes. Null until worked out, and in a project
   * that says no draws or ratings at all.
   */
  loads: ReturnType<typeof supplyLoads> | null = $state(null);
  /**
   * What each switch, breaker and isolator feeds (v0.9 E396), as things start: worked out off the drawing's thread
   * once its circuit is, so it doesn't change as things are worked. Null until worked out.
   */
  feeds: Map<string, FeedLine[]> | null = $state.raw(null);
  private feeder: Worker | null = null;
  private feedId = 0;
  private project: Project;
  private loader: Worker | null = null;
  private loadId = 0;
  private loaderReady = false;
  private stopEffect: (() => void) | null = null;

  constructor(project: Project) {
    this.project = project;
    this.circuit = compile(project);
    this.state = initialState(this.circuit);
    this.timer = setInterval(() => this.tick(0.1), 100);
    this.followLoads();
    this.requestFeeds();
  }

  /** What each part feeds, asked for again with each circuit (v0.9 E396): the newest answer wins. */
  private requestFeeds(): void {
    if (typeof Worker === "undefined") {
      this.feeds = feedLines(this.project, this.circuit);
      return;
    }
    if (!this.feeder) {
      this.feeder = new Worker(new URL("./feedworker.ts", import.meta.url), { type: "module" });
      this.feeder.onmessage = (e: MessageEvent<{ id: number; feeds?: [string, FeedLine[]][]; error?: string }>) => {
        if (e.data.id !== this.feedId) return;
        // A worker that fails gives way to working them out here.
        this.feeds = e.data.feeds ? new Map(e.data.feeds) : feedLines(this.project, this.circuit);
      };
    }
    this.feeder.postMessage({ id: ++this.feedId, project: this.project });
  }

  /** Loads follow the state: each change asks again, the newest answer wins. Only where a device says a draw or a rating. */
  private followLoads(): void {
    if (this.stopEffect || !usesLoads(this.project)) return;
    this.stopEffect = $effect.root(() => {
      $effect(() => {
        this.requestLoads(this.state);
      });
    });
  }

  /**
   * The project changed while Simulate runs (v0.9 E204; v0.8 E158 followed its devices' figures alone): the circuit is
   * worked out again from it as it now is, and the simulation carried on to it (`carryState`), with its figures, at
   * once, off the drawing's thread as before.
   */
  projectChanged(project: Project): void {
    this.project = project;
    const circuit = compile(project);
    const state = carryState(circuit, $state.snapshot(this.state) as SimState);
    this.circuit = circuit;
    this.state = state;
    this.loaderReady = false;
    if (this.stopEffect) this.requestLoads(this.state);
    else this.followLoads();
    if (!usesLoads(project)) this.loads = null;
    this.requestFeeds();
  }

  private requestLoads(state: SimState): void {
    const snap = $state.snapshot(state) as SimState;
    if (typeof Worker === "undefined") {
      this.loads = supplyLoads(this.project, this.circuit, snap);
      return;
    }
    if (!this.loader) {
      this.loader = new Worker(new URL("./loadworker.ts", import.meta.url), { type: "module" });
      this.loader.onmessage = (e: MessageEvent<{ id: number; loads?: Simulator["loads"]; error?: string }>) => {
        if (e.data.id !== this.loadId) return;
        // A worker that fails gives way to working them out here.
        this.loads = e.data.loads ?? supplyLoads(this.project, this.circuit, $state.snapshot(this.state) as SimState);
      };
    }
    this.loader.postMessage({ id: ++this.loadId, state: snap, ...(this.loaderReady ? {} : { project: this.project }) });
    this.loaderReady = true;
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.stopEffect?.();
    this.stopEffect = null;
    this.loader?.terminate();
    this.loader = null;
    this.feeder?.terminate();
    this.feeder = null;
  }

  private tick(dt: number) {
    if (!this.running || nextTimer(this.circuit, this.state) === null) return;
    this.state = advance(this.circuit, this.state, dt * this.speed);
  }

  /** Elements to draw operated just now. */
  get ops(): Record<string, boolean> {
    return operatedNow(this.circuit, this.state);
  }

  /** Seconds left on a timer that's timing, or null. */
  remaining(id: string): number | null {
    return timerRemaining(this.circuit, this.state, id);
  }

  /** Is this input a push button (held while the mouse is down)? */
  isPress(id: string): boolean {
    return this.circuit.inputs.find((i) => i.el === id)?.kind === "press";
  }

  /** Hold a push button down, or let it go. */
  hold(id: string, down: boolean): void {
    this.state = hold(this.circuit, this.state, id, down);
    if (down) this.log = [...this.log, { do: "press", el: id }];
  }

  isInput(id: string): boolean {
    return this.circuit.inputs.some((i) => i.el === id);
  }

  value(id: string): number {
    return inputValue(this.circuit, this.state, id);
  }

  /** Click on an input: flip it, or press and release a push button; `back` (Shift+click) steps a selector back (v0.8 E365). */
  operate(id: string, back = false): void {
    const input = this.circuit.inputs.find((i) => i.el === id);
    if (!input) return;
    if (input.kind === "press") {
      this.state = press(this.circuit, this.state, id);
      this.log = [...this.log, { do: "press", el: id }];
    } else {
      this.state = toggle(this.circuit, this.state, id, back);
      this.log = [...this.log, { do: "toggle", el: id, ...(back ? { back: true as const } : {}) }];
    }
  }

  /** Is this a selector, stepped through its positions (v0.8 E365)? */
  isSelector(id: string): boolean {
    return !!this.circuit.inputs.find((i) => i.el === id)?.positions;
  }

  /** Can this be flagged by hand (a coil or timer, v0.8 E22)? */
  isFlaggable(id: string): boolean {
    return this.circuit.flaggable.has(id);
  }

  /** A contactor with a coil, pushed in at its poles (v0.8 E119): its coil, or undefined. */
  pushCoil(id: string): string | undefined {
    return this.circuit.pushable?.get(id);
  }

  /**
   * A contactor pushed in by hand at its poles (v0.8 E119), or let out: its coil's flag, given from its poles.
   * Logged as the flag it is, so a replay does the same.
   */
  push(id: string, down: boolean): void {
    const coil = this.pushCoil(id);
    if (!coil) return;
    const was = !!this.state.flags[coil];
    this.state = push(this.circuit, this.state, id, down);
    if (!!this.state.flags[coil] !== was) this.log = [...this.log, { do: "flag", el: coil }];
  }

  /** How a coil or timer is flagged: "run", "now", or undefined. */
  flagOf(id: string): "run" | "now" | undefined {
    return this.state.flags[id];
  }

  /** Click on a coil or timer: flag it, or clear its flag; `now` (Shift+click) puts a timer over at once. */
  flag(id: string, now = false): void {
    this.state = flag(this.circuit, this.state, id, now);
    this.log = [...this.log, { do: "flag", el: id, ...(now ? { now: true as const } : {}) }];
  }

  wait(seconds: number): void {
    this.state = advance(this.circuit, this.state, seconds);
    this.log = [...this.log, { do: "wait", seconds }];
  }

  /** Jump to when the next timer finishes. */
  waitForTimer(): void {
    const t = nextTimer(this.circuit, this.state);
    if (t !== null) this.wait(Math.max(0.1, Math.ceil(t * 10) / 10));
  }

  reset(): void {
    this.state = initialState(this.circuit);
    this.log = [];
  }

  /** Is a part or point on just now (energised, lit, closed; a point sensed or switched on)? */
  isOn(ref: string): boolean {
    return this.circuit.states.get(ref)?.(this.state) ?? false;
  }

  /** How each expectation stands now: ok (green), bad (red), or wait while something is timing. */
  judged(list: Expectation[]): Map<string, "ok" | "bad" | "wait"> {
    return new Map(list.map((e) => [e.id, judge(this.circuit, this.state, e)]));
  }

  /** Seconds an expectation that's *Waiting* can still take (v0.8 E203), or null. */
  waitLeft(e: Expectation): number | null {
    return waitLeft(this.circuit, this.state, e);
  }

  /** An input point's colour: green or red by its expectations (red wins), grey with none. */
  inputColour(ref: string, list: Expectation[], judged = this.judged(list)): "ok" | "bad" | "wait" | null {
    const mine = list.filter((e) => e.kind === "should" && e.point === ref).map((e) => judged.get(e.id));
    if (!mine.length) return null;
    if (mine.includes("bad")) return "bad";
    if (mine.includes("wait")) return "wait";
    return "ok";
  }

  describe(a: Action): string {
    return describeAction(this.circuit, a);
  }
}

/**
 * What each part of the 3D view shows while Simulate runs (v0.9 E154): which of its model's states are on, and how far
 * round its knob or handle is, read from the simulation as the sheets and the panel's canvas read it. Nothing here
 * works anything, and nothing knows how it's drawn (`scene3d.ts`).
 *
 * The states, as the models name them: *lamp* lit; *press* pushed in; *turn* turned; *closed* and *toggle* a switch on;
 * *coil* energised or flagged and *plunger* pulled in; *timed* a timer's contacts over; *blown* a fuse open (a strip's by
 * its terminal: *blown3*); *power* supplied, *pulse* and *screen* with it; *link1*… a port with a lead in it; *io1*… a
 * module's channel on.
 */
import type { Element, PlantItem, Project } from "./model";
import { deviceById, handlePoints, selectorAngle } from "./ga";
import { BLOCK_TURN } from "./partmodels";
import { modulesOf } from "./modules";
import type { Block3d } from "./panel3d";
import { pointRef } from "./points";
import { inputValue, type Circuit, type SimState } from "./sim";
import { portKeys } from "./terminals";
import { contactOperator } from "./symbols";
import { lampIn } from "./xref";

export interface PartState {
  on: ReadonlySet<string>;
  /** Degrees from straight up, clockwise, for a part that turns. */
  turn?: number;
}
/** A key head's turn when it's on, degrees. */
const KEY_TURN = 45;

/** What's the same however the simulation stands, worked out once for a panel: each block's way of reading its state. */
export function stateReader(project: Project, circuit: Circuit, blocks: readonly Block3d[]): (s: SimState) => Map<string, PartState> {
  const els = new Map(project.pages.flatMap((pg) => pg.elements.map((e) => [e.id, e] as const)));
  const plants = new Map(project.plant.map((p) => [p.id, p] as const));
  const conductorAt = new Map(project.conductors.flatMap((c) => c.terminals.map(([id, t]) => [`${id}:${t}`, c.id] as const)));
  const is = (ref: string) => {
    const f = circuit.states.get(ref);
    return (s: SimState) => f?.(s) ?? false;
  };
  const viewsOf = (item: PlantItem) => project.pages.flatMap((pg) => pg.elements).filter((e) => e.symbol === "plant-view" && e.params.plant === item.id);
  const inputsOf = (item: PlantItem) => (item.points ?? []).filter((q) => q.form === "supply-in" || q.form === "supply-io").map((q) => is(pointRef(item.id, q.name)));
  /** Whether a plant has its supply: its power input's on; a module's from any of its controller's that has one; with none said, a live wire on it. */
  const powered = (item: PlantItem): ((s: SimState) => boolean) => {
    const mine = inputsOf(item);
    const ctrl = item.module ? project.controllers?.find((c) => c.slots.some((q) => q.module === item.id)) : undefined;
    const from = mine.length ? mine : ctrl ? modulesOf(project, ctrl).flatMap(inputsOf) : [];
    if (from.length) return (s) => from.some((f) => f(s));
    const on = [...new Set(viewsOf(item).flatMap((v) => item.terminals.map((t) => conductorAt.get(`${v.id}:${t}`)).filter((c): c is string => !!c)))];
    return (s) => on.some((c) => s.live.includes(c));
  };
  type Read = (s: SimState, on: Set<string>) => number | void;

  const ofElement = (b: Block3d, el: Element): Read | null => {
    const at = is(el.id);
    switch (el.symbol) {
      case "lamp":
        return (s, on) => void (s.lamps[el.id] && on.add("lamp"));
      case "pushbutton": {
        const lamp = lampIn(project, el)?.el.id;
        const key = el.params.head === "key";
        return (s, on) => {
          const down = inputValue(circuit, s, el.id) !== 0;
          if (lamp && s.lamps[lamp]) on.add("lamp");
          if (down && !key) on.add("press");
          if (key) return down ? KEY_TURN : 0;
        };
      }
      case "selector":
        return (s) => selectorAngle(el, inputValue(circuit, s, el.id), project);
      case "isolator": {
        if (b.kind === "handle") {
          const [off, i] = handlePoints(project, el);
          return (s) => (at(s) ? i : off);
        }
        const contactor = el.params.function === "contactor";
        // A block's lever lies across when it's off and tilts up to the left when it's on, the short way round (v0.9 E271);
        // anything else's handle turns a quarter.
        const block = deviceById(project, el.device)?.style === "block";
        const [off, onTurn] = block ? [BLOCK_TURN.off, BLOCK_TURN.on] : [0, 90];
        // A moulded-case breaker (v0.9 E268) opened in Simulate has tripped: its toggle stands midway.
        const mccb = deviceById(project, el.device)?.style === "mccb";
        return (s, on) => {
          if (!at(s)) {
            if (mccb) on.add("trip");
            return off;
          }
          for (const k of contactor ? ["coil", "plunger"] : ["closed", "toggle"]) on.add(k);
          return onTurn;
        };
      }
      case "coil":
        return (s, on) => {
          // Lit only while its coil's energised (v0.9 E349); flagged by hand, its lever's over and its plunger in, its light dark.
          if (s.energised[el.id]) on.add("coil").add("plunger");
          if (s.flags[el.id]) on.add("lever").add("plunger");
          if (s.timed[el.id]) on.add("timed");
        };
      case "fuse":
        // Its setting, as it's *operated* when it's open.
        return (s, on) => void (inputValue(circuit, s, el.id) === 0 && on.add("blown"));
      case "terminal": {
        // A strip: each fused terminal's window, by its place on it.
        const fused = (b.els ?? []).map((id, i) => [id, i] as const).filter(([id]) => els.get(id)?.params.function === "fuse" && circuit.inputs.some((x) => x.el === id));
        return fused.length ? (s, on) => fused.forEach(([id, i]) => void (inputValue(circuit, s, id) === 0 && on.add(`blown${i + 1}`))) : null;
      }
      case "contact":
        // A door's switch (v0.9 E209): worked, its door's shut on it.
        return contactOperator(el) === "position" ? (s, on) => void (inputValue(circuit, s, el.id) !== 0 && on.add("plunger")) : null;
      case "socket":
        return (s, on) => void (at(s) && on.add("power"));
      default:
        return null;
    }
  };
  const ofPlant = (item: PlantItem): Read => {
    const up = powered(item);
    // A lead in each port it has drawn: its light's lit while it's supplied.
    const wired = viewsOf(item).flatMap((v) => item.terminals.filter((t) => conductorAt.has(`${v.id}:${t}`)));
    const ports = portKeys(item.terminals);
    const links = ports.map((t, i) => [t, i] as const).filter(([t]) => wired.includes(t)).map(([, i]) => i);
    const channels = item.module ? (item.points ?? []).map((q) => is(pointRef(item.id, q.name))) : [];
    return (s, on) => {
      if (!up(s)) return;
      on.add("power").add("pulse").add("screen");
      for (const i of links) on.add(`link${i + 1}`);
      channels.forEach((f, i) => void (f(s) && on.add(`io${i + 1}`)));
    };
  };
  const reads = blocks.flatMap((b): [string, Read[]][] => {
    if (!b.model) return [];
    const item = b.plant ? plants.get(b.plant) : undefined;
    if (item) return [[b.id, [ofPlant(item)]]];
    const mine = (b.els ?? []).map((id) => els.get(id)).filter((e): e is Element => !!e);
    // A strip is read once, as a whole; anything else by each part it is (a contactor's coil and its poles).
    const list = (mine[0]?.symbol === "terminal" ? mine.slice(0, 1) : mine).map((e) => ofElement(b, e)).filter((r): r is Read => !!r);
    return list.length ? [[b.id, list]] : [];
  });
  return (s) =>
    new Map(
      reads.map(([id, list]) => {
        const on = new Set<string>();
        let turn: number | undefined;
        for (const r of list) turn = r(s, on) ?? turn;
        return [id, { on, ...(turn === undefined ? {} : { turn }) }];
      }),
    );
}

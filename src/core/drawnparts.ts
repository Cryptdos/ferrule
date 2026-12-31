/**
 * Components drawn alone (v0.9 E781, ruled 31 Dec 2026, 14:20 to 14:44): the *Symbols* in *Characters and fields*, for what
 * meets a panel without being in its remit: a bus's terminating resistor, an end of line one at a contact, a diode over a
 * coil. Pictures, as Annotate's *Box* and *Arrow* are: no tag, no terminals, no device, and no wire broken, so Check,
 * Simulate, the schedules and the bill of materials never see one. What's to be ordered is a device.
 *
 * Each is drawn as the standard has it (IEC 60617), level, from the end of one lead to the end of the other, the component
 * midway on paper of its own, so a wire it's put on doesn't run through it. *Length* takes the leads further apart, to
 * reach two cores that are; *Legs* turns their ends down, to stand on two terminals.
 */
import { rotate, textUnits, type Rect, type Rotation, type Vec } from "./geometry";
import type { Element } from "./model";
import type { Prim } from "./symbols";
import { CAP_HEIGHT } from "./textwidth";

interface DrawnPart {
  id: string;
  name: string;
  /** What else it's looked for as. */
  finds: string;
  /** Where its leads stop short of its middle, each side. */
  leads: [number, number];
  /** How far it stands over its line, and under. */
  over: number;
  under: number;
  /** It, about its middle. */
  draw(at: (x: number, y: number) => Vec, rot: Rotation): Prim[];
}

type At = (x: number, y: number) => Vec;
const line = (...pts: Vec[]): Prim => ({ t: "line", pts });
const box = (at: At, x0: number, y0: number, x1: number, y1: number): Vec[] => [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)];
/** Paper, so what's under it doesn't show. */
const paper = (pts: Vec[]): Prim => ({ t: "poly", pts, fill: false, bg: true });
const shape = (pts: Vec[]): Prim[] => [paper(pts), { t: "poly", pts, fill: false }];
const plate = (at: At, x: number): Prim => line(at(x, -0.55), at(x, 0.55));
const DETAIL = textUnits("detail");

/** A ferrite's sleeve, across the core and tilted. */
const SLEEVE = ((): [number, number][] => {
  const [c, s] = [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
  return ([[-0.28, -0.75], [0.28, -0.75], [0.28, 0.75], [-0.28, 0.75]] as [number, number][]).map(([x, y]) => [x * c - y * s, x * s + y * c]);
})();
const SLEEVE_AT = 0.28 / Math.cos(Math.PI / 6);

export const DRAWN_PARTS: DrawnPart[] = [
  {
    id: "drawn-resistor",
    name: "Resistor",
    finds: "terminating termination end of line eol 120",
    leads: [-0.8, 0.8],
    over: 0.3,
    under: 0.3,
    draw: (at) => shape(box(at, -0.8, -0.3, 0.8, 0.3)),
  },
  {
    id: "drawn-capacitor",
    name: "Capacitor",
    finds: "suppression",
    leads: [-0.18, 0.18],
    over: 0.55,
    under: 0.55,
    draw: (at) => [paper(box(at, -0.18, -0.55, 0.18, 0.55)), plate(at, -0.18), plate(at, 0.18)],
  },
  {
    // One symbol, as an end of line for some buses is, and what's put over a coil (a snubber).
    id: "drawn-rc",
    name: "Resistor and capacitor",
    finds: "rc series snubber suppressor terminating termination end of line eol",
    leads: [-1, 1],
    over: 0.55,
    under: 0.55,
    draw: (at) => [...shape(box(at, -1, -0.3, 0.3, 0.3)), paper(box(at, 0.64, -0.55, 1, 0.55)), line(at(0.3, 0), at(0.64, 0)), plate(at, 0.64), plate(at, 1)],
  },
  {
    id: "drawn-diode",
    name: "Diode",
    finds: "flywheel freewheel suppression",
    // Its line runs through it.
    leads: [0, 0],
    over: 0.5,
    under: 0.5,
    draw: (at) => [{ t: "poly", pts: [at(-0.42, -0.5), at(0.42, 0), at(-0.42, 0.5)], fill: false }, line(at(0.42, -0.5), at(0.42, 0.5))],
  },
  {
    id: "drawn-varistor",
    name: "Varistor",
    finds: "vdr mov voltage dependent resistor surge suppressor",
    leads: [-0.8, 0.8],
    over: 0.65,
    under: 1.45,
    draw: (at, rot) => {
      const u = at(-0.95, 1.05);
      // Its U reads level whichever way it's turned.
      return [...shape(box(at, -0.8, -0.3, 0.8, 0.3)), line(at(-1.05, 0.65), at(-0.6, 0.65), at(0.6, -0.65)), { t: "text", at: level(u, rot), text: "U", size: DETAIL, anchor: "middle", role: "note", placed: true }];
    },
  },
  {
    id: "drawn-arrester",
    name: "Surge arrester",
    finds: "spd surge protection device lightning",
    leads: [-0.1, 0.8],
    over: 0.4,
    under: 0.4,
    draw: (at) => [...shape(box(at, -0.8, -0.4, 0.8, 0.4)), { t: "poly", pts: [at(0.4, 0), at(-0.1, -0.25), at(-0.1, 0.25)], fill: true }],
  },
  {
    id: "drawn-ferrite",
    name: "Ferrite",
    finds: "bead core ring clamp suppression",
    leads: [-SLEEVE_AT, SLEEVE_AT],
    over: 0.8,
    under: 0.8,
    draw: (at) => shape(SLEEVE.map(([x, y]) => at(x, y))),
  },
  {
    id: "drawn-inductor",
    name: "Inductor",
    finds: "choke coil reactor",
    leads: [-1, 1],
    over: 0.3,
    under: 0.1,
    draw: (at) => [paper(box(at, -1, -0.27, 1, 0.09)), ...[-1, -0.5, 0, 0.5].map((x): Prim => ({ t: "arc", from: at(x, 0), to: at(x + 0.5, 0), r: 0.25, sweep: 1 }))],
  },
];

/** Words centred on a spot, level once the part's turned: placed for its turn, as the drawing leaves them where they're put. */
const level = (at: Vec, rot: Rotation): Vec => {
  const [x, y] = rotate(at, rot);
  return [x, y + (DETAIL * CAP_HEIGHT) / 2];
};

const IDS = new Set(DRAWN_PARTS.map((p) => p.id));
/** A picture of a component, not one: nothing reads it. */
export const isDrawnPart = (el: Pick<Element, "symbol">): boolean => IDS.has(el.symbol);

/** Those a search finds, by name first, then by what else they're called; all of them where nothing's typed. */
export function findDrawn(typed: string): DrawnPart[] {
  const words = typed.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const said = (text: string) => words.every((w) => text.toLowerCase().split(" ").some((x) => x.startsWith(w)));
  const named = DRAWN_PARTS.filter((p) => said(p.name));
  return [...named, ...DRAWN_PARTS.filter((p) => !named.includes(p) && said(`${p.name} ${p.finds}`))];
}

/** Its leads as short as they go: two cores side by side are this far apart, as a part's poles and terminals are. */
export const DRAWN_LENGTH = 3;

/** Drawn from the end of its left lead, where it's put. */
export function drawPart(part: DrawnPart, length: number, legs: number, rot: Rotation = 0): { prims: Prim[]; terminals: []; body: Rect } {
  const m = length / 2;
  const at = (x: number, y: number): Vec => [m + x, y - legs];
  const up = (x: number): Vec[] => (legs ? [[x, 0], [x, -legs]] : [[x, 0]]);
  const leads = part.leads[0] === part.leads[1] ? [line(...up(0), ...up(length).reverse())] : [line(...up(0), at(part.leads[0], 0)), line(...up(length), at(part.leads[1], 0))];
  // The leads after it: the arrester's goes in over its box's paper.
  return { prims: [...part.draw(at, rot), ...leads], terminals: [], body: { x: 0, y: -legs - part.over, w: length, h: Math.max(part.over + part.under, legs + part.over) } };
}

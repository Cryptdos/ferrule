/**
 * *Find a part…* (v0.9 E229): a part found by its name, by what it can be set to that says what it is (its function, its
 * type, its head, what works it: never a colour, a size or a way round), or by an everyday word for it. Found by a use,
 * it's listed with it, *Isolator / MCB / contactor: RCD / RCBO*, and placed as that. What isn't a part to place here
 * says where it is.
 */
import { findDrawn } from "../core/drawnparts";
import { listSymbols } from "../core/symbols";
import { paletteItems, type PaletteItem } from "./partkeys";

export interface Found {
  item: PaletteItem;
  /** What it's found as, where that's a use of it, and the settings that make it one. */
  use?: string;
  params?: Record<string, string>;
}

/** The settings of a part that say what it is, and what else goes with one of them. */
const USES: Record<string, { key: string; not?: string[]; with?: Record<string, string> }[]> = {
  contact: [{ key: "contact" }, { key: "operatedBy", not: ["none"] }],
  pushbutton: [{ key: "head", not: ["push"] }],
  selector: [{ key: "positions" }, { key: "head", not: ["knob"] }],
  isolator: [{ key: "function" }, { key: "operator" }],
  coil: [{ key: "type" }, { key: "mode", with: { type: "timer" } }],
  terminal: [{ key: "function", not: ["plain"] }],
  socket: [{ key: "type" }, { key: "built", not: ["none"] }],
  earth: [{ key: "type" }],
  supply: [{ key: "system" }],
  "connector-block": [{ key: "strip" }],
  paneldata: [{ key: "which" }],
};

/** Everyday words for a part, and the use of it one means. */
const WORDS: { words: string[]; symbol: string; params?: Record<string, string> }[] = [
  { words: ["light", "beacon", "sounder"], symbol: "lamp" },
  { words: ["switch"], symbol: "isolator" },
  { words: ["switch"], symbol: "selector" },
  { words: ["switch"], symbol: "contact" },
  { words: ["relay"], symbol: "coil", params: { type: "relay" } },
  { words: ["thermostat"], symbol: "contact", params: { operatedBy: "temperature" } },
  { words: ["float"], symbol: "contact", params: { operatedBy: "level" } },
  { words: ["e-stop", "estop", "e stop"], symbol: "pushbutton", params: { head: "estop" } },
  { words: ["ground"], symbol: "earth" },
  { words: ["note"], symbol: "text" },
];

/** What's looked for that isn't a part: plant, set up in Design, or something placed in Panel. */
const PLANT = ["motor", "fan", "pump", "heater", "valve", "damper", "actuator", "power supply", "psu", "sensor", "transmitter", "meter", "compressor", "boiler", "chiller", "inverter", "drive"];
const PANEL = ["pan", "pan assembly", "din rail", "trunking", "label plate", "earth bar"];

/** A setting's value as it's said of a part: *RCD / RCBO*, not all its line says. */
const short = (label: string) => label.replace(/ \([^)]*\)(?=$|[:,]).*$/, "").trim();

const said = (q: string, words: readonly string[]) => words.find((w) => w === q || w === `${q}s` || `${w}s` === q) ?? (q.length > 2 ? words.find((w) => w.startsWith(q)) : undefined);

type Where = { text: string; go?: "plant" | "panel" | "draft" | "annotate" | "symbols" };

/** What *Find a part…* lists: the parts by group, a part whose own name matches first, and where else to look. */
export function findParts(bench: "draft" | "annotate", typed: string, again = true): { groups: [string, Found[]][]; first: Found | null; where: Where | null } {
  const all = paletteItems(bench);
  const q = typed.trim().toLowerCase().replace(/\s+/g, " ");
  const found: (Found & { rank: number })[] = [];
  if (!q) for (const item of all) found.push({ item, rank: 0 });
  else {
    const parts = q.split(" ");
    // One or two letters are the start of a word; more are found anywhere in one.
    const within = (text: string, w: string) => (w.length > 2 ? text.includes(w) : text.split(/[ /():-]+/).some((x) => x.startsWith(w)));
    const has = (text: string) => within(text, q) || parts.every((w) => within(text, w));
    const everyday = (symbol?: string) => WORDS.filter((w) => w.symbol === symbol && !w.params).flatMap((w) => w.words).join(" ");
    const defs = new Map(listSymbols().map((s) => [s.id, s]));
    for (const item of all) {
      const name = item.name.toLowerCase();
      if (has(name)) {
        found.push({ item, rank: name === q ? -1 : name.split(/[ /()]+/).some((w) => w.startsWith(q)) || name.startsWith(q) ? 0 : 1 });
      }
      const uses: (Found & { rank: number })[] = [];
      for (const use of USES[item.symbol ?? ""] ?? []) {
        for (const o of defs.get(item.symbol!)?.params.find((p) => p.key === use.key)?.options ?? []) {
          if (use.not?.includes(o.value)) continue;
          const label = short(o.label);
          const text = label.toLowerCase();
          if (!has(text) && !has(`${text} ${name} ${everyday(item.symbol)}`)) continue;
          // A word that's only the part's own name is the part, not one use of it.
          if (!has(text) && (has(name) || said(q, everyday(item.symbol).split(" ")))) continue;
          uses.push({ item, use: label, params: { ...use.with, [use.key]: o.value }, rank: text === q || text.startsWith(q) || text.split(/[ /:-]+/).some((w) => w === q) ? 2 : 3 });
        }
      }
      for (const w of WORDS) {
        if (w.symbol !== item.symbol || !said(q, w.words)) continue;
        const use = w.params ? uses.find((u) => Object.entries(w.params!).every(([k, v]) => u.params?.[k] === v)) : undefined;
        if (use) use.rank = 1;
        else if (w.params) {
          const [k, v] = Object.entries(w.params)[0]!;
          const o = defs.get(item.symbol)?.params.find((p) => p.key === k)?.options?.find((x) => x.value === v);
          uses.push({ item, use: o ? short(o.label) : "", params: w.params, rank: 1 });
        } else if (!has(name)) found.push({ item, rank: 1 + WORDS.indexOf(w) / 100 });
      }
      found.push(...uses);
      if (!has(name) && !uses.length && !found.some((f) => f.item === item) && has(`${item.group} ${item.key}`.toLowerCase())) found.push({ item, rank: 4 });
    }
  }
  const first = [...found].sort((a, b) => a.rank - b.rank)[0] ?? null;
  const groups = new Map<string, Found[]>();
  // The group with the best match on top, its best first; with nothing typed, the list as it's drawn.
  for (const f of q ? [...found].sort((a, b) => a.rank - b.rank) : found) groups.set(f.item.group, [...(groups.get(f.item.group) ?? []), f]);
  return { groups: [...groups], first, where: q ? whereElse(bench, q, !found.length, again) : null };
}

/** Where to look for what isn't on this list. */
function whereElse(bench: "draft" | "annotate", q: string, none: boolean, again = true): Where | null {
  // A whole word for it is always said; the start of one, only where nothing here matches.
  const is = (words: readonly string[]) => (none ? !!said(q, words) : words.some((w) => w === q || w === `${q}s` || `${w}s` === q));
  if (is(PLANT)) return { text: "It's plant:", go: "plant" };
  if (is(PANEL)) return { text: "It's placed in", go: "panel" };
  if (!none || !again) return null;
  const other = bench === "draft" ? "annotate" : "draft";
  const there = findParts(other, q, false);
  if (there.first && there.first.item.group) return { text: `${there.first.use ?? there.first.item.name} is in`, go: other };
  // On neither list (v0.9 E781): a component drawn alone is in *Characters and fields*, as he'd have the lists kept short.
  const drawn = q.length > 2 ? findDrawn(q)[0] : undefined;
  return drawn ? { text: `${drawn.name}, drawing only, is in`, go: "symbols" } : null;
}

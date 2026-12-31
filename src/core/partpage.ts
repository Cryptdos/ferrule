/**
 * A part's settings as the property grid's rows (v0.9 E414, N11: ruled 23 Dec 2026, 18:05 and 18:17; 25 Dec, 05:58,
 * 06:01, 06:26 and 06:46). Each of its kind's settings (its symbol's `params`) is a row, its editor by 05:58's rule: a few
 * short choices a selection row, a longer list a drop-down, on or off a tick, a free figure a number, words a text; a
 * value from a list grown from the project (a rating, a strip, a cable) a combo, typed or picked. What its device sets is
 * read only, □ from its device, and where it changes its terminals and the part's drawn otherwise, said in amber (R46,
 * R48); what doesn't apply as it's set isn't shown, but warned where set before (v0.9 E441). Several picked: `gridMerged` over each one's rows,
 * *(mixed)* where they differ (P18). The grid knows nothing of parts: this is where a part's rows are made.
 */
import { partDriven } from "./drives";
import { keptByDevices, sentences, type GridOption, type GridRow } from "./grid";
import { WIRE_SIZES, type Element, type ParamValue, type Project } from "./model";
import { paramWhy } from "./paramwords";
import { HIGHLIGHT_COLOURS, OPERATOR_NAMES, contactOperator, contactPole, isBar, paramApplies, requireSymbol, type ParamDef } from "./symbols";
import { displayTag } from "./tags";
import { swatchCss } from "./wirecolours";
import { drivenText } from "./drives";
import { isTimed, masterOf } from "./xref";

/** A row's id for a setting of its kind's. */
export const paramId = (key: string) => `param:${key}`;
/** A setting's key from its row's id, or undefined where it isn't one. */
export const paramKeyOf = (id: string) => (id.startsWith("param:") ? id.slice(6) : undefined);

/**
 * A few short choices are a selection row (05:58: *Levels 1 · 2 · 3*) only where they fit one line of a narrow panel's
 * value, about 125 px, each a box with its padding (ruled 25 Dec 2026, 08:24: selections that wrap take too much room, so
 * they're drop-downs): five at most. More, or longer, a drop-down.
 */
export function chooserFor(options: GridOption[]): GridRow["editor"] {
  const fits = options.length <= 5 && options.reduce((n, o) => n + o.label.length * 7 + 16, 0) <= 125;
  return fits ? { kind: "choices", options } : { kind: "select", options };
}

/**
 * The setting that decides a part's letters (v0.9 E430, E288): a coil's *Type* (R, C, T), a push button's head (B, ES),
 * an isolator's function (Q, F, C) and what works a contact (TS, PS…). In Properties it heads *Tag and text*, as the
 * tag follows it (mock-up 01); undefined where nothing does.
 */
const LETTER_KEYS: Record<string, string> = { coil: "type", pushbutton: "head", isolator: "function", contact: "operatedBy" };
export const letterKey = (el: Pick<Element, "symbol">): string | undefined => LETTER_KEYS[el.symbol];

/** The settings shown for a part, as its Properties have always shown them: not hidden, and not where they say they aren't. */
export function shownParams(el: Element, project: Project): ParamDef[] {
  const def = requireSymbol(el.symbol);
  return def.params.filter((x) => !x.hidden && (typeof x.hideOff === "function" ? !x.hideOff(el) : !x.hideOff || paramApplies(x, el, project)));
}

/** The usual typed ratings a part of its kind takes (generic, R45), offered with those the project's parts have. */
const RATINGS: Record<string, string[]> = {
  fuse: ["1A", "2A", "4A", "6A", "10A", "16A"],
  terminal: ["1A", "2A", "4A", "6A", "10A"],
  breaker: ["B6A", "B10A", "B16A", "C6A", "C10A", "C16A", "C20A", "C32A"],
};

/**
 * A list grown from the project for a setting typed as words (v0.9 E414, ruled 06:26): what the project's other parts of
 * its kind hold for it (a rating, a strip, a cable), with the usual ones first for a rating; undefined where it has none.
 */
export function paramList(project: Project, el: Element, p: ParamDef): GridOption[] | undefined {
  if (p.type !== "text") return undefined;
  const fn = el.symbol === "isolator" ? String(el.params.function ?? "isolator") : "";
  const like = (e: Element) => e.id !== el.id && e.symbol === el.symbol && (el.symbol !== "isolator" || String(e.params.function ?? "isolator") === fn);
  const held = (key: string) => project.pages.flatMap((pg) => pg.elements.filter(like).map((e) => e.params[key])).filter((v): v is string => typeof v === "string" && !!v.trim());
  const words = (first: string[], more: string[]) => {
    const seen = new Set<string>();
    const out: GridOption[] = [];
    for (const w of [...first, ...[...more].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))]) {
      const k = w.trim().toLowerCase();
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push({ value: w.trim(), label: w.trim() });
    }
    return out;
  };
  if (p.key === "rating") return words(RATINGS[el.symbol === "isolator" ? (fn === "breaker" || fn === "rcd" ? "breaker" : "") : el.symbol] ?? [], held("rating"));
  if (p.key === "strip") {
    // Every strip the drawing has, a terminal's whatever its kind.
    const strips = project.pages.flatMap((pg) => pg.elements.filter((e) => e.symbol === "terminal" && e.id !== el.id).map((e) => String(e.params.strip ?? "X1")));
    return words([], strips);
  }
  if (p.key === "cable") return words([], [...held("cable"), ...project.conductors.map((c) => c.cable ?? "")]);
  // A cable's cores in the sizes a wire's are picked from (ruled 30 Dec 2026, 13:46): typed, or one of them.
  if (p.key === "size" && el.symbol === "screen") return words([...WIRE_SIZES], held("size"));
  return undefined;
}

/**
 * A small range of whole numbers (poles 1 to 4, auxiliaries 0 to 3) is a selection row, as a device's poles are (ruled 25 Dec
 * 2026, 07:20: *poles can be boxed options*; 05:58: a small fixed set a selection row): each figure in it, and one held
 * outside it kept beside them. A wider range is a number.
 */
export function smallRange(p: ParamDef, el: Element, held?: ParamValue): GridOption[] | undefined {
  if (p.type !== "number" || p.min === undefined || p.max === undefined || !Number.isInteger(p.min) || !Number.isInteger(p.max) || p.max - p.min > 4 || (p.step?.(el) ?? 1) !== 1) return undefined;
  const figs = Array.from({ length: p.max - p.min + 1 }, (_, i) => p.min! + i);
  const h = Number(held);
  if (held !== undefined && Number.isInteger(h) && !figs.includes(h)) figs.push(h);
  return figs.sort((a, b) => a - b).map((n) => ({ value: String(n), label: String(n) }));
}

/**
 * A colour setting's swatch (v0.9 E435): a lamp's or a rail's core colour as its code draws, a highlight's as it's
 * drawn; undefined where a setting isn't a colour or the choice has none (*None*).
 */
export function paramSwatch(el: Pick<Element, "symbol">, p: Pick<ParamDef, "key">, value: string): string | undefined {
  if (p.key !== "colour") return undefined;
  if (el.symbol === "highlight") return HIGHLIGHT_COLOURS.find((c) => c.value === value)?.css;
  return swatchCss(value);
}
/** A colour setting is the grid's colour editor (v0.9 E435): its list shows each choice's swatch, as a supply's does. */
/** A choice as the grid lists it, with what it's for where it says (a lamp's colours, v0.9 E608). */
const gridOption = (o: { value: string; label: string; says?: string }): GridOption => ({ value: o.value, label: o.label, ...(o.says ? { says: o.says } : {}) });
const colourEditor = (el: Pick<Element, "symbol">, p: ParamDef, options: GridOption[]): GridRow["editor"] => ({ kind: "colour", options: options.map((o) => ({ ...o, ...(paramSwatch(el, p, o.value) ? { swatch: paramSwatch(el, p, o.value) } : {}) })) });

/**
 * Whether a part's setting is set here (v0.9 E437, E441): held, and not its kind's default, as a part's settings start at
 * their defaults (so one at its default isn't *set here*, and has nothing for *Reset* to put back).
 */
export const setHere = (el: Pick<Element, "params">, p: Pick<ParamDef, "key" | "default">): boolean => el.params[p.key] !== undefined && String(el.params[p.key]) !== String(p.default ?? "");

/** A setting's value as the grid holds it: a tick's *1* or *0*, the rest as written. */
const asGrid = (p: ParamDef, v: ParamValue) => (p.type === "bool" ? (v === true ? "1" : "0") : String(v ?? ""));

/** A row's value back as the setting holds it. */
export function paramValue(p: ParamDef, v: string): ParamValue {
  if (p.type === "bool") return v === "1";
  if (p.type === "number") return Number(v);
  return v;
}

/**
 * A part's settings as rows, in `category` (v0.9 E414): each as it reads now, its editor by 05:58's rule. What its device
 * sets reads its device's (□ *its device*); one that changes its terminals and is drawn otherwise says so, amber.
 */
export function paramRows(project: Project, el: Element, category: string): GridRow[] {
  const def = requireSymbol(el.symbol);
  const driven = new Map(partDriven(project, el).map((x) => [x.drive.param, x]));
  const dev = el.device ? project.devices?.find((d) => d.id === el.device) : undefined;
  /** What each is for (v0.9 E821). */
  const what = (p: ParamDef) => paramWhy(el.symbol, p);
  const out: GridRow[] = [];
  for (const p of shownParams(el, project)) {
    const label = p.labelFor?.(el) ?? p.label;
    const v = el.params[p.key] ?? p.default;
    const base = { id: paramId(p.key), category, label, ...(what(p) ? { why: what(p)! } : {}) };
    const optionLabel = (x: ParamValue) => p.options?.find((o) => o.value === String(x))?.label;
    if (!paramApplies(p, el, project)) {
      // What can't be set and tells nothing isn't shown (v0.9 E441, ruled 16:49 and 16:51). One that says where it comes from
      // (*From its device*) still tells that; one set before that no longer applies stays, warned, as a device's does (E415).
      if (p.fixed !== undefined && /^from /i.test(String(p.fixed))) out.push({ ...base, value: "", shown: String(p.fixed), editor: { kind: "read" }, why: sentences(what(p), `${p.fixed}, as it's set`) });
      else if (setHere(el, p) && String(el.params[p.key]) !== String(p.fixed ?? "")) out.push({ ...base, value: "", shown: optionLabel(p.fixed ?? "") ?? p.fixed ?? "–", editor: { kind: "read" }, warn: true, hint: `Set before, it doesn't apply to this ${def.name.toLowerCase()} as it's set now`, why: `Doesn't apply to this ${def.name.toLowerCase()} as it's set: kept from before` });
      continue;
    }
    if (el.symbol === "lamp" && p.key === "colour" && dev?.colour) {
      // A lamp's device sets its colour (v0.8 E264, R46): its own is kept under it.
      out.push({ ...base, value: dev.colour, shown: `${optionLabel(dev.colour) ?? dev.colour} (its device's)`, editor: { kind: "read" }, ...(paramSwatch(el, p, dev.colour) ? { swatch: paramSwatch(el, p, dev.colour) } : {}), from: "its device", why: `Its device's colour, set in Devices; its own (${String(v)}) is kept, and back if the device's is cleared or the device changed` });
      continue;
    }
    const dv = driven.get(p.key);
    if (dv) {
      const said = (x: ParamValue) => optionLabel(x) ?? drivenText(x);
      const differs = dv.drive.terminals && String(dv.value) !== String(dv.own);
      out.push({
        ...base,
        value: String(dv.value),
        shown: `${said(dv.value)} (its device's)`,
        editor: { kind: "read" },
        from: "its device",
        why: sentences(what(p), dv.drive.terminals ? "Its device's, set in Devices: Take the device's draws the part to it" : `Its device's, set in Devices; its own (${said(dv.own)}) is kept, and back if the device's is cleared or the device changed`),
        ...(differs ? { hint: `Drawn with ${said(dv.own)}: not as its device has it.`, warn: true } : {}),
      });
      continue;
    }
    const from = setHere(el, p) ? { from: "here" } : {};
    if (p.type === "bool") {
      out.push({ ...base, value: asGrid(p, v), editor: { kind: "tick" }, ...from });
    } else if (p.type === "select") {
      const options = (p.optionsFor?.(el) ?? p.options ?? []).map(gridOption);
      out.push({ ...base, value: String(v), editor: p.key === "colour" ? colourEditor(el, p, options) : chooserFor(options), ...from });
    } else if (p.type === "number") {
      const figs = smallRange(p, el, v);
      out.push({ ...base, value: String(Number(v)), editor: figs ? { kind: "choices", options: figs } : { kind: "number", min: p.min, max: p.max, step: p.step?.(el) ?? 1, live: true }, ...from });
    } else {
      const list = paramList(project, el, p);
      const placeholder = p.placeholderFor?.(el) ?? p.placeholder;
      out.push({ ...base, value: String(v ?? ""), editor: list ? { kind: "combo", options: list, ...(p.unit ? { unit: p.unit } : {}), ...(placeholder ? { placeholder } : {}) } : { kind: "text", ...(placeholder ? { placeholder } : {}) }, ...from });
    }
  }
  return out;
}

/**
 * What works a contact, or a contactor's main contacts: the coil or the switch it's driven by, a link to it, its positions
 * and its pole. **A contact's come first of all** (v0.9 E878, asked for 31 Dec 2026, 19:25: "my first click every time when
 * going to setup a contact"), *Operated by* after them, for a switch of its own. A contact has one or the other, so either
 * greys the other, saying why.
 */
export function workedRows(project: Project, el: Element, coils: GridOption[], category: string): GridRow[] {
  const contact = el.symbol === "contact";
  const m = masterOf(project, el);
  const itself = contact ? contactOperator(el) : null;
  const driven: GridRow = {
    id: "drivenBy",
    category,
    label: contact ? "Driven by" : "Driven by coil",
    value: m?.el.id ?? "",
    editor: { kind: "select", options: [{ value: "", label: "Not linked" }, ...coils] },
    why: contact ? "What works it: a coil, a selector or a push button, listed by its tag" : "The coil that works it, listed by its tag",
    ...(m ? { from: "here" } : {}),
  };
  if (itself) return [{ ...driven, shown: "Not linked", off: `It's a ${OPERATOR_NAMES[itself].toLowerCase()} switch, which works by itself: a contact has one or the other. Set Operated by to Nothing first` }];
  if (!m) return [driven];
  const tag = displayTag(m.el, project);
  const out: GridRow[] = [driven, { id: "gotoMaster", category, label: m.el.symbol === "coil" ? "Its coil" : "Its switch", value: tag, editor: { kind: "link", to: `goto:${m.el.id}` }, why: "Go to it on the drawing" }];
  if (!contact) return out;
  // Its own row of its switch's positions table (v0.8 E363): a click makes or breaks it there.
  if (m.el.symbol === "selector") out.push({ id: "madeIn", category, label: "Made in", value: "", editor: { kind: "held", wide: true }, why: "Its row of its switch's positions table: a click makes or breaks it in that position" });
  // Its pole, as its tag says it (v0.8 E151): the next one free as it's linked (v0.9 E880), or here by hand, and then kept.
  out.push({ id: "pole", category, label: "Pole", value: String(contactPole(el, isTimed(project, el))), editor: { kind: "number", min: 1, max: 9, step: 1 }, why: "The pole of its coil's device it's on, the next one free as it's linked: its tag says it after a slash, and its terminals are numbered from it", from: el.params.poleByHand === true ? "here" : "its coil" });
  out.push({ id: paramId("operatedBy"), category, label: "Operated by", value: "none", shown: "Nothing", editor: { kind: "read" }, why: paramWhy("contact", { key: "operatedBy" }), off: `It's driven by ${tag}: a contact has one or the other. Set Driven by to Not linked first` });
  return out;
}

/**
 * What a part's device sets a setting to (R46): a drive's value (v0.8 E291) or a lamp's colour (v0.8 E264), as the part
 * takes it; undefined where the setting is the part's own.
 */
export function deviceSets(project: Project, el: Element, key: string): ParamValue | undefined {
  if (key === "colour" && el.symbol === "lamp") {
    const c = el.device ? project.devices?.find((d) => d.id === el.device)?.colour : undefined;
    if (c) return c;
  }
  return partDriven(project, el).find((d) => d.drive.param === key)?.value;
}

/**
 * What several picked parts of one kind share (v0.9 E311, E414): every setting that applies to them all, whatever sets
 * it (v0.9 E493: one a device sets on any of them was dropped for them all), but never a rail's or a block's supply or
 * core colour (each asks whether its wires follow, a bar at a time).
 */
export function sharedParamDefs(project: Project, sel: Element[]): ParamDef[] {
  const def = requireSymbol(sel[0]!.symbol);
  return def.params.filter(
    (p) =>
      !p.hidden &&
      !(isBar(sel[0]) && (p.key === "colour" || p.key === "dist")) &&
      sel.every((el) => paramApplies(p, el, project) && (typeof p.hideOff !== "function" || !p.hideOff(el))),
  );
}

/**
 * Several picked parts of one kind as one page (v0.9 E311, E414, P18): each setting they share a row, *(mixed)* where they
 * differ (an empty box's placeholder, a drop-down's first line, a half-ticked box, a selection row with none picked), the
 * choices those valid for every one of them. A change sets it on them all, as one undo (the caller's).
 */
export function sharedRows(project: Project, sel: Element[], category = ""): GridRow[] {
  if (!sel.length) return [];
  const first = sel[0]!;
  return sharedParamDefs(project, sel).map((p) => {
    // A setting one of them takes from its device counts as its device's value (v0.9 E493, R46): *(mixed)* where theirs
    // differ; a change sets it on each whose own it is, the rest keeping their device's, and the pane says how many.
    const devs = sel.map((el) => deviceSets(project, el, p.key));
    const vs = sel.map((el, i) => devs[i] ?? el.params[p.key] ?? p.default);
    const alike = vs.every((v) => String(v) === String(vs[0]));
    const own = devs.filter((d) => d === undefined).length;
    const said = keptByDevices(own, sel.length);
    const why = sentences(paramWhy(first.symbol, p), said);
    const base = { id: paramId(p.key), category, label: p.labelFor?.(first) ?? p.label, value: alike ? asGrid(p, vs[0]!) : "", ...(alike ? {} : { mixed: true }), ...(why ? { why } : {}), ...(sel.some((el) => setHere(el, p)) ? { from: "here" } : !own ? { from: "its device" } : {}) };
    if (!own) {
      // Every one of them takes it from its device: read here, as one part's is.
      const label = alike ? (p.options?.find((o) => o.value === String(vs[0]))?.label ?? drivenText(vs[0]!)) : "";
      return { ...base, from: "its device", shown: alike ? `${label} (their devices')` : "", editor: { kind: "read" as const }, why: sentences(paramWhy(first.symbol, p), "Their devices', set in Devices") };
    }
    if (p.type === "bool") return { ...base, editor: { kind: "tick" as const } };
    if (p.type === "select") {
      const each = p.optionsFor ? sel.map((el) => new Set(p.optionsFor!(el).map((o) => o.value))) : [];
      const options = (p.optionsFor?.(first) ?? p.options ?? []).filter((o) => each.every((x) => x.has(o.value))).map(gridOption);
      return { ...base, editor: p.key === "colour" ? colourEditor(first, p, options) : chooserFor(options) };
    }
    if (p.type === "number") {
      const figs = smallRange(p, first, vs.find((v) => !smallRange(p, first)?.some((o) => o.value === String(v))));
      return { ...base, editor: figs ? { kind: "choices" as const, options: figs } : { kind: "number" as const, min: p.min, max: p.max, step: p.step?.(first) ?? 1 } };
    }
    const list = paramList(project, first, p);
    const placeholder = p.placeholderFor?.(first) ?? p.placeholder;
    return { ...base, editor: list ? { kind: "combo" as const, options: list, ...(p.unit ? { unit: p.unit } : {}), ...(placeholder ? { placeholder } : {}) } : { kind: "text" as const, ...(placeholder ? { placeholder } : {}) } };
  });
}

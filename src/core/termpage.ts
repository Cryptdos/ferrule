/**
 * A block's page and a strip's, as the property grid's rows (v0.9 E404, E405, ruled 23 Dec 2026). A block's page goes
 * down its hierarchy (11:50), each category narrowing it: *Family*, *Size*, *Levels*, *Level* (a stacked block's
 * *Lower level* and the rest, the lower first: 09:45), *Finish*, *The block it comes to*, *Place*, unnumbered since v0.9
 * E555 (*1 · Family* to *5 · Finish* before). What's its strip's is marked so (□); a block's own overrides ■.
 * Suggestions are never applied or checked (V3); marks are offered, never refusals (V24, V26). The grid itself knows
 * nothing of terminals (`grid.ts`): these are its rows, and `applyRow` is what a change to one does.
 */
import type { GridMark, GridOption, GridRow } from "./grid";
import type { Project, StripSettings, TermBlock, TermConn, TermConnection, TermFn } from "./model";
import { TERMINAL_COLOURS } from "./devices";
import { TERMINAL_CSS } from "./models3d";
import { FN_WORDS, TERM_SIZES, blockName, fnColour, grownLevels, impossible, sizeKey, stackOf, termFigures, termMarks, termSize } from "./termrules";
import { blockBuilderNotes, blockMarked, blockSetup, blockTerminals, builtExtent, levelConns, levelName, levelNumbers, levelsLowerFirst, stripBlocks, stripSettingsOf, terminalFn, type PlacedStrip } from "./strips";
import { CONN_LABELS, clearSaid, potentials, stripClear } from "./termtable";
import { railFill, railNumber } from "./ga";
import { displayTag } from "./tags";
import { jumperLabel } from "./jumpers";
import { blockCode, blockWords } from "./termnames";
import { wireSize } from "./conductors";
import { OpError, placeNumbers, setBlockBuilderNote, setBlockLevel, setBlocks, setStripConnection, setStripSettings, setStripTurned, slideStrip, takeNumberOff } from "./ops";
import { cellOffers, stripNumbers, type StripNumber } from "./termnums";
import { chooserFor } from "./partpage";

const CONNECTION: GridOption[] = [
  { value: "push", label: "Push-in" },
  { value: "screw", label: "Screw" },
];
const SIZES: GridOption[] = TERM_SIZES.map((s) => ({ value: sizeKey(s), label: `${sizeKey(s)} mm²` }));
const FUNCTIONS: GridOption[] = (["feed", "fuse", "disconnect", "earth"] as TermFn[]).map((f) => ({ value: f, label: FN_WORDS[f] }));
const COLOURS: GridOption[] = TERMINAL_COLOURS.map((c) => ({ value: c.code, label: c.label, swatch: TERMINAL_CSS[c.code] }));
const cap = (s: string) => (s ? s[0]!.toUpperCase() + s.slice(1) : s);
/** An option greyed where taking it would make a block that can't exist (ruled 24 Dec 2026, 09:14, 09:25), with why. */
const offWhere = (o: GridOption, why: string): GridOption => (why ? { ...o, off: `Impossible: ${why}` } : o);

/** Push-in's hint (V25, 14:45): twin ferrules fit far smaller wires than the block's size. */
export const PUSH_HINT = "Push-in: twin ferrules fit far smaller wires than the block's size; a 2.5 may take only 2 × 0.5 mm².";

/** The largest wire landing on a block's numbers, mm², where any has a size (V23). */
export function largestWire(project: Project, b: Pick<TermBlock, "levels">): number | undefined {
  const ids = new Set(b.levels.flatMap((l) => levelNumbers(l)));
  let most: number | undefined;
  for (const c of project.conductors) {
    if (!c.terminals.some(([e]) => ids.has(e))) continue;
    const s = parseFloat(wireSize(project, c).size);
    if (Number.isFinite(s) && s > 0) most = Math.max(most ?? 0, s);
  }
  return most;
}

/** A block's marks at its page's head (V26), in order: *exotic*, then *discouraged*, each with why. */
export function blockMarks(project: Project, strip: string, b: TermBlock): GridMark[] {
  const st = stripSettingsOf(project, strip);
  const conn = b.connection ?? st.connection;
  // A block impossible already, an old file's (09:14, 09:30, 09:33), is kept and said so, alone: what it would be in
  // the catalogue doesn't arise.
  const imp = impossible(b);
  if (imp) return [{ mark: "impossible", why: `Impossible: ${imp}` }];
  // A mark once, with every reason for it: *speculative* first (09:14, 09:19).
  const out: GridMark[] = [];
  for (const m of termMarks(b, conn, b.size ?? st.size, st.connection, largestWire(project, b))) {
    const was = out.find((x) => x.mark === m.mark);
    if (was) was.why = `${was.why}; ${m.why}`;
    else out.push({ mark: m.mark, why: cap(m.why) });
  }
  return out;
}

/** Where a block sits (*block 6 of 10 · X1 on rail 5*). */
function placeOf(ps: PlacedStrip, b: TermBlock, railNo: number): string {
  const bs = stripBlocks(ps.rs);
  return `block ${bs.indexOf(b) + 1} of ${bs.length} · ${ps.rs.strip} on rail ${railNo}`;
}

/** A level's connections, as the grid's choices: 2, 3 or 4 (V30). */
const CONNS_CHOICES: GridOption[] = [
  { value: "2", label: "2" },
  { value: "3", label: "3" },
  { value: "4", label: "4" },
];

/**
 * A block's page (v0.9 E404): its rows, down its hierarchy. A level's connections show the numbers on them, each with
 * what its terminal's wire is; they're placed by dropping numbers (v0.9 E401), so here they read.
 */
export function blockRows(project: Project, ps: PlacedStrip, b: TermBlock, railNo: number): GridRow[] {
  const st = stripSettingsOf(project, ps.rs.strip);
  const conn = b.connection ?? st.connection;
  const size = b.size ?? st.size;
  // As built (v0.9 E490): its colour by its function where it has one, its strip's not reaching it (v0.9 E481).
  const setup = blockSetup(project, ps.rs.strip, b);
  const els = new Map(project.pages.flatMap((pg) => (pg.ga ? [] : pg.elements.map((e) => [e.id, e] as const))));
  const pot = potentials(project);
  const nums = stripNumbers(project, ps.rs.strip);
  const wire = largestWire(project, b);
  const suggest = wire ? termSize(wire) : undefined;
  // What each choice would make (09:14, 09:25): an impossible block is greyed, the current one never.
  const fns = b.levels.map((l) => l.fn);
  const asIs = (o: GridOption, cur: string, why: () => string) => (o.value === cur ? o : offWhere(o, why()));
  const levelsIf = (k: number, patch: Partial<TermBlock["levels"][number]>) => b.levels.map((l, i) => (i === k ? { ...l, ...patch } : l));
  const rows: GridRow[] = [
    {
      id: "connection",
      category: "Family",
      label: "Connection",
      value: conn,
      editor: { kind: "select", options: CONNECTION },
      from: b.connection ? "here" : "the strip's",
      why: "Push-in or screw: the strip's, set on the strip, or this block's alone.",
      ...(conn === "push" ? { hint: PUSH_HINT } : {}),
    },
    {
      id: "size",
      category: "Size",
      label: "Size",
      value: sizeKey(size),
      editor: { kind: "steps", options: SIZES, unit: "mm²" },
      from: b.size ? "here" : "the strip's",
      why: "The largest wire the block takes, ferruled; bare, usually a size up. A bigger block always fits: set by the strip, changed here for this block alone.",
      ...(suggest && suggest !== termSize(size) ? { suggested: { value: sizeKey(suggest), why: `the smallest block that takes its largest wire, ${sizeKey(wire!)} mm², ferruled` } } : {}),
    },
    {
      id: "levels",
      category: "Levels",
      label: "Levels",
      value: String(b.levels.length),
      editor: chooserFor(["1", "2", "3"].map((v) => asIs({ value: v, label: v }, String(b.levels.length), () => impossible({ levels: grownLevels(fns, Number(v), conn, size).map((fn) => ({ fn })) })))),
      from: "here",
      why: "One to three levels, each its own function and connections, listed the lower first: a block's lower level takes the lower number (ruled 24 Dec 2026). A level added takes the function that makes a catalogued stack where one does.",
    },
  ];
  for (const n of levelsLowerFirst(b.levels.length)) {
    const l = b.levels[n]!;
    const cat = levelCategory(b.levels.length, n);
    const term = els.get(levelNumbers(l)[0] ?? "");
    const drawn = term && term.symbol === "terminal" ? terminalFn(term) : undefined;
    rows.push({
      id: `L${n}.fn`,
      category: cat,
      label: "Function",
      value: l.fn,
      editor: { kind: "select", options: FUNCTIONS.map((o) => asIs(o, l.fn, () => impossible({ levels: levelsIf(n, { fn: o.value as TermFn }) }))) },
      from: "here",
      why: "A level's function is its terminal's (V1): set on the terminal in Draft. Where the level as built differs, both are shown. A function that would make the block impossible isn't offered.",
      ...(drawn && drawn !== l.fn ? { hint: `Drawn as ${FN_WORDS[drawn].toLowerCase()} in Draft` } : {}),
    });
    rows.push({
      id: `L${n}.conns`,
      category: cat,
      label: "Connections",
      value: String(l.conns ?? 2),
      editor: chooserFor(CONNS_CHOICES),
      from: "here",
      why: "2, 3 or 4 connections (V30): 3 has two on one side, 4 two each side.",
    });
    if (l.conns === 3)
      rows.push({ id: `L${n}.twoOn`, category: cat, label: "Two on", value: l.twoOn ?? "field", editor: chooserFor([{ value: "field", label: "Field" }, { value: "panel", label: "Panel" }]), from: "here", why: "The side with two connections, on a level of three." });
    const has = new Set(levelConns(l));
    for (const c of ["f1", "f2", "p1", "p2"] as TermConn[]) {
      if (!has.has(c)) continue;
      const id = l.on?.[c];
      const el = id ? els.get(id) : undefined;
      const p = pot(id);
      // What a number does (v0.9 E101), as `property-grid.png` and `v2-loose-b3.png` show it: *1-53 · Door 0V Ring*.
      const said = (x: Pick<StripNumber, "tag" | "does" | "potential">) => [x.tag, x.does ?? x.potential?.name].filter(Boolean).join(" · ");
      const mine = id ? nums.find((x) => x.id === id) : undefined;
      // Typed or picked here as in its cell (16:33): the numbers at its potential, unplaced first, and *free* to take it off.
      const offers = cellOffers(project, ps.rs, { block: b.id, level: n, conn: c }).filter((x) => x.id !== id);
      rows.push({
        id: `L${n}.${c}`,
        category: cat,
        label: CONN_LABELS[c],
        value: id ?? "",
        shown: el ? (mine ? said(mine) : [...new Set([displayTag(el, project), p?.name].filter(Boolean))].join(" · ")) : "free",
        editor: { kind: "select", options: [{ value: "", label: "free" }, ...(id ? [{ value: id, label: mine ? said(mine) : el ? displayTag(el, project) : "?" }] : []), ...offers.map((x) => ({ value: x.id, label: `${said(x)}${x.at ? ` · ${x.at.said}` : ""}` }))] },
        from: "here",
        why: `The block's ${c.startsWith("f") ? "field" : "panel"} side, ${c.endsWith("1") ? "first" : "second"} connection: a number dropped on it from the numbers list, or picked here from those at its potential, unplaced first; *free* takes it off (v0.9 E401). Each says what it does: its far ends.`,
      });
    }
    rows.push({ id: `L${n}.jumpers`, category: cat, label: "Jumpers", value: "", shown: jumpersOn(project, ps, b, n), editor: { kind: "read" }, why: "Jumpers are made in the table: J on picked rows, each drawn as a lane beside them; a dot clicked takes its tooth out, an end dragged stretches it, Del takes it off (v0.9 E402)." });
  }
  rows.push(
    { id: "colour", category: "Finish", label: "Colour", value: b.colour ?? (fnColour(b.levels) === "Bk" ? "Bk" : st.colour), editor: { kind: "colour", options: COLOURS }, from: b.colour ? "here" : fnColour(b.levels) === "Bk" ? "its function" : "the strip's", why: "Beige is the standard; any other is usually to order (C7). Green and yellow is an earth block's and black a single-level fused block's, by their function (v0.9 E481): neither is to order. A single-level fused block's own colour, set here, is kept; its strip's doesn't reach it. A block of levels with a fused level is its strip's colour, its fuse a black add-on on its top (v0.9 E561)." },
    { id: "flash", category: "Finish", label: "Flash cover", value: b.flash ? "1" : "0", editor: { kind: "tick" }, from: "here", why: conn === "screw" ? "A flash cover, the designer's (v0.9 E476): one cover, fitted or not, over a screw block's two screws, clipped into them; its marker kept. On the bill by its connection and size." : "A flash cover, the designer's (v0.9 E476): one cover, fitted or not, in its own place on a push-in block, apart from its marker, which it keeps. On the bill by its connection and size." },
    {
      id: "marker",
      category: "Finish",
      label: "Marker",
      value: blockMarked(b) ? "on" : "off",
      editor: chooserFor([{ value: "on", label: "On" }, { value: "off", label: "Off" }]),
      from: b.marker !== undefined ? "here" : "as it starts",
      why: "Its number markers, one a level (C3): an earth block has none to start, its green and yellow saying what it is; any other has them. Off, it's counted on no bill or pick list and the pack fits it with none (v0.9 E449).",
    },
    // Typed here (v0.9 E553, as drafted: read only, from Draft, before; and a *Note* of its own, printed nowhere, went).
    {
      id: "builderNote",
      category: "Finish",
      label: "Note for the builder",
      value: blockBuilderNotes(project, b).join("; "),
      editor: { kind: "text", placeholder: "none" },
      from: blockTerminals(project, b).length ? "its terminals in Draft" : "here",
      why: blockTerminals(project, b).length
        ? "What its terminals' Note for the builder says (v0.9 E484): typed here, it's on each of its terminals in Draft, one value shown and edited in both. On this block's line in the build pack, after what to do."
        : "This block has no terminal in Draft (a spare): its note is its own, saying what it's provision for (C5). On its line in the build pack, after what to do.",
    },
  );
  const stack = stackOf(b.levels.map((l) => l.fn), conn, size);
  if (b.levels.length > 1 && (stack?.linked || b.linked))
    rows.push({ id: "linked", category: "Finish", label: "Levels linked", value: b.linked ? "1" : "0", editor: { kind: "tick" }, from: "here", why: "Its levels joined inside (V18): one potential across them. Placed by the designer, never generated." });
  rows.push(
    { id: "code", category: "The block it comes to", label: "Code", value: blockCode(b, setup), editor: { kind: "read" }, why: "Its short code (v0.9 E490), worked out from its setup: connection (P push-in, S screw), levels, connections a level, size, its levels' functions upper first (FT feed-through, FU fused, DI disconnect, PE earth) and colour. The pack, the bill and the table name it by it." },
    { id: "words", category: "The block it comes to", label: "In full", value: blockWords(b, setup), editor: { kind: "read" }, why: "Everything that sets it apart, as the build pack names it for the builder to pick (v0.9 E478)." },
    { id: "name", category: "The block it comes to", label: "Name", value: blockName(b, conn, size), editor: { kind: "read" }, why: "Its generic name (V19): what it is, its connection, size and levels." },
    { id: "part", category: "The block it comes to", label: "Part number", value: b.part ?? "", editor: { kind: "text", placeholder: "the project's own" }, from: "here", why: "The project's own part number, beside the generic name, typed once for all alike." },
    { id: "place", category: "Place", label: "Place", value: placeOf(ps, b, railNo), editor: { kind: "read" }, why: "Where it is: its number along the strip, and the rail." },
  );
  return rows;
}

/**
 * A level's category on a block's page: *Level*, or a stacked block's by its place (*Lower level*); unnumbered since v0.9
 * E555, as drafted (*4 · Level*, its page's categories numbered 1 to 5, before).
 */
export const levelCategory = (levels: number, n: number): string => (levels === 1 ? "Level" : `${levelName(levels, n)} level`);

/** The jumpers on a block's level, as its lanes name them (*J1 · ch 1*), a tooth out said; *none · J on picked rows*. */
function jumpersOn(project: Project, ps: PlacedStrip, b: TermBlock, level: number): string {
  const bs = stripBlocks(ps.rs);
  const i = bs.indexOf(b);
  const on = (ps.rs.jumpers ?? []).filter((j) => {
    if (j.level !== level) return false;
    const a = bs.findIndex((x) => x.id === j.from);
    const z = bs.findIndex((x) => x.id === j.to);
    return i >= Math.min(a, z) && i <= Math.max(a, z);
  });
  return on.length ? on.map((j) => `${jumperLabel(project, ps.rs, j)}${(j.out ?? []).includes(b.id) ? ", its tooth out here" : ""}`).join("; ") : "none · J on picked rows";
}

/** A category's note at its right (*the strip's*, a level's potential). */
export function blockNotes(project: Project, b: TermBlock): Record<string, string> {
  const pot = potentials(project);
  const out: Record<string, string> = { "Family": b.connection ? "" : "the strip's", "Size": b.size ? "" : "the strip's", "The block it comes to": "read only" };
  b.levels.forEach((l, n) => {
    const p = pot(levelNumbers(l)[0]);
    if (p) out[levelCategory(b.levels.length, n)] = p.name;
  });
  return out;
}

/**
 * A strip's page (v0.9 E405), *Strip Settings* (v0.9 E548: *The strip* before): its connection, size and colour, its
 * markers' side, whether its name shows on its end brackets as a group marker, *Put in number order* (v0.9 E547), and
 * its default block. Each is changed on the strip, and on a block by exception (■).
 */
export function stripRows(project: Project, strip: string): GridRow[] {
  const st = stripSettingsOf(project, strip);
  const own = project.strips?.[strip] ?? {};
  const projGroup = project.groupMarkers === true;
  const dflt = stripDefault(project, strip);
  return [
    {
      id: "s.connection",
      category: "Strip Settings",
      label: "Connection",
      value: st.connection,
      editor: { kind: "select", options: CONNECTION },
      from: own.connection ? "here" : "Ferrule's start",
      why: "Every block's: changed here, it changes every block's, one set on its own too (v0.9 E446), as its size does.",
      ...(st.connection === "push" ? { hint: PUSH_HINT } : {}),
    },
    {
      id: "s.size",
      category: "Strip Settings",
      label: "Size",
      value: sizeKey(st.size),
      editor: { kind: "steps", options: SIZES, unit: "mm²" },
      from: own.size ? "here" : "Ferrule's start",
      why: "Every block's size, but one set on its own.",
    },
    { id: "s.colour", category: "Strip Settings", label: "Colour", value: st.colour, editor: { kind: "colour", options: COLOURS }, from: own.colour ? "here" : "Ferrule's start", why: "Beige is the standard; any other marks its blocks exotic (C7)." },
    // *Both sides* (v0.9 E556, as drafted): each level marked at both its ends, drawn, modelled and counted so.
    { id: "s.markers", category: "Strip Settings", label: "Markers", value: st.markers, editor: chooserFor([{ value: "field", label: "Field side" }, { value: "panel", label: "Panel side" }, { value: "both", label: "Both sides" }]), from: own.markers ? "here" : project.layoutRules?.terminals?.markers ? "the project's" : "Ferrule's start", why: "Which side its number markers go (10:19), or both, each level marked at both its ends (v0.9 E556), counted twice on the bill and the marker schedules: the project's, Terminal blocks' Markers, to start." },
    {
      id: "s.group",
      category: "Strip Settings",
      label: "Group marker",
      value: own.group === undefined ? "project" : own.group ? "1" : "0",
      editor: { kind: "select", options: [{ value: "project", label: `As the project (${projGroup ? "on" : "off"})` }, { value: "1", label: "On its end brackets" }, { value: "0", label: "None" }] },
      from: own.group === undefined ? "the project's" : "here",
      why: "Its name on its end brackets as a group marker: the project's setting, or this strip's where it differs.",
    },
    // An action of the strip's (v0.9 E547, as drafted: under ··· on the window's bar before), its blocks into number order.
    { id: "s.order", category: "Strip Settings", label: "Number order", value: "Put in number order", editor: { kind: "link", to: "numberOrder", act: true }, why: "Its blocks moved with their numbers into number order, each by its lower level's first number (R56): empty ones after them, gaps where they are. One undo." },
    { id: "s.dflt", category: "Its default block", label: "Default block", value: "", shown: `${dflt.levels.map((l) => FN_WORDS[l.fn]).join(" / ")}${dflt.colour && dflt.colour !== "Be" ? `, ${TERMINAL_COLOURS.find((c) => c.code === dflt.colour)?.label ?? dflt.colour}` : ""}${dflt.size ? `, ${sizeKey(dflt.size)} mm²` : ""}${dflt.connection ? `, ${dflt.connection === "screw" ? "screw" : "push-in"}` : ""}`, editor: { kind: "read" }, from: own.dflt ? "here" : "Ferrule's start", why: "What the + menu's D puts in: a plain feed-through in its connection and size, beige, until it's changed (17:26)." },
  ];
}

/**
 * A strip picked on Panel (v0.9 E410, ruled 10:11): the property grid, as the window's (E404), of the strip, its ends and
 * it on its rail. Where it starts is set here or by sliding it; the rest is the window's, or read from the rail.
 */
export function placedStripRows(project: Project, ps: PlacedStrip): GridRow[] {
  const st = stripSettingsOf(project, ps.rs.strip);
  const ext = builtExtent(ps.pieces);
  const blocks = ps.rs.pieces.filter((p) => p.kind === "block").length;
  const length = ps.upright ? ps.rail.h : ps.rail.w;
  const f = railFill(ps.page, project).find((x) => x.rail.id === ps.rail.id);
  const clear = stripClear(project, ps);
  const said = clearSaid(clear);
  const mm = (x: number) => `${Math.round(x * 10) / 10} mm`;
  const group = stripRows(project, ps.rs.strip).find((r) => r.id === "s.group")!;
  return [
    { id: "p.strip", category: "The strip", label: "Strip", value: ps.rs.strip, editor: { kind: "read" }, why: "Its name: Draft's, where its terminals are drawn." },
    { id: "p.at", category: "The strip", label: "Starts at", value: String(Math.round((ps.rs.at ?? 0) * 10) / 10), editor: { kind: "number", unit: "mm", min: 0, step: 0.5 }, from: "here", why: "Where it starts along its rail, from the rail's start: typed here, or the strip dragged along its rail. It's kept on the rail." },
    {
      id: "p.field",
      category: "The strip",
      label: "Field side",
      value: ps.upright ? (ps.rs.turned ? "Left" : "Right") : ps.rs.turned ? "Bottom" : "Top",
      editor: { kind: "select", options: (ps.upright ? ["Right", "Left"] : ["Top", "Bottom"]).map((v) => ({ value: v, label: v })) },
      from: "here",
      why: ps.upright
        ? "Which side of the rail its field wiring comes in on: its blocks turn end for end with it, their markers too, and its tag points to it; its first block stays at the rail's top. Two upright strips back to back read F P | P F."
        : "Which side of the rail its field wiring comes in on: its blocks turn end for end with it, their markers too, and its tag points to it; its first block stays at the rail's start.",
    },
    { id: "p.length", category: "The strip", label: "Length", value: mm(ext.w), editor: { kind: "read" }, why: "Its blocks, ends and plates as built, end to end." },
    { id: "p.blocks", category: "The strip", label: "Blocks", value: `${blocks} · ${sizeKey(st.size)} mm² ${st.connection === "screw" ? "screw" : "push-in"}`, editor: { kind: "read" }, why: "How many blocks it has, in the strip's size and connection (a block set on its own may differ): the Terminals window's." },
    { ...group, category: "Its ends" },
    { id: "p.rail", category: "On its rail", label: "Rail", value: `Rail ${railNumber(ps.page, ps.rail)} · ${mm(length)}`, editor: { kind: "read" }, why: "The rail it's on, and the rail's length." },
    ...(f ? [{ id: "p.used", category: "On its rail", label: "Used", value: `${mm(f.used)} · ${f.length > 0 ? Math.round((f.used / f.length) * 100) : 0} %`, editor: { kind: "read" as const }, why: "How much of the rail its parts and strips take, as Check counts it." }] : []),
    { id: "p.clear", category: "On its rail", label: "Clear of others", value: said || "yes", editor: { kind: "read" }, ...(said ? { alert: true } : {}), why: "Whether it's clear of the parts and strips on its rail, and of the rail's ends. One over another is hatched on the layout and said by Check (v0.9 E411)." },
  ];
}

/** What a change to a picked strip's row on Panel does (v0.9 E410): where it starts, or the strip's own setting. */
export function applyPlacedStripRow(project: Project, pageId: string, railId: string, strip: string, row: string, value: string): void {
  if (row === "p.at") {
    const at = Number(value);
    if (!value.trim() || !Number.isFinite(at)) throw new OpError("Where it starts is a number of millimetres along its rail");
    slideStrip(project, pageId, railId, strip, at);
    return;
  }
  if (row === "p.field") {
    // Its field side (v0.9 E479): the other way round from its up (Bottom on a level rail, Left on an upright one).
    if (!["Top", "Bottom", "Left", "Right"].includes(value)) throw new OpError("Its field side is Top or Bottom on a level rail, Left or Right on an upright one");
    setStripTurned(project, pageId, railId, strip, value === "Bottom" || value === "Left");
    return;
  }
  if (row.startsWith("s.")) return applyStripRow(project, strip, row, value);
  throw new OpError("That can't be changed here");
}

/** A strip's default block (17:26): its own, or a plain feed-through in its connection and size, beige. */
export function stripDefault(project: Project, strip: string): NonNullable<StripSettings["dflt"]> {
  return project.strips?.[strip]?.dflt ?? { levels: [{ fn: "feed" }] };
}

/** What a change to a block page's row does (v0.9 E404): on every block picked, one change, one undo (the caller's). */
/** What *Reset* puts back on a block (v0.9 E437): its size, connection or colour, set here, back to its strip's. */
export const BLOCK_RESETS = new Set(["size", "connection", "colour"]);
export function resetBlockRow(project: Project, pageId: string, railId: string, strip: string, ids: string[], row: string): void {
  if (!BLOCK_RESETS.has(row)) throw new OpError("That can't be put back here");
  setBlocks(project, pageId, railId, strip, ids, { [row]: null });
}

export function applyBlockRow(project: Project, pageId: string, railId: string, strip: string, ids: string[], row: string, value: string): void {
  // A number placed on a connection, or taken off (v0.9 E401, 16:33): one block's, as its cell's.
  const on = /^L(\d)\.(f1|f2|p1|p2)$/.exec(row);
  if (on) {
    if (ids.length !== 1) throw new OpError("Pick one block to place a number on it");
    const at = { block: ids[0]!, level: Number(on[1]), conn: on[2] as TermConn };
    if (!value) return takeNumberOff(project, pageId, railId, strip, at);
    return void placeNumbers(project, pageId, railId, strip, at, [value]);
  }
  const lv = /^L(\d)\.(fn|conns|twoOn)$/.exec(row);
  if (lv) {
    const n = Number(lv[1]);
    if (lv[2] === "fn") return setBlockLevel(project, pageId, railId, strip, ids, n, { fn: value as TermFn });
    if (lv[2] === "conns") return setBlockLevel(project, pageId, railId, strip, ids, n, { conns: Number(value) as 2 | 3 | 4 });
    return setBlockLevel(project, pageId, railId, strip, ids, n, { twoOn: value as "field" | "panel" });
  }
  switch (row) {
    case "connection":
      return setBlocks(project, pageId, railId, strip, ids, { connection: value as TermConnection });
    case "size":
      return setBlocks(project, pageId, railId, strip, ids, { size: Number(value) });
    case "levels":
      return setBlocks(project, pageId, railId, strip, ids, { levels: Number(value) });
    case "colour":
      return setBlocks(project, pageId, railId, strip, ids, { colour: value });
    case "flash":
      // Its flash cover, fitted or not (v0.9 E476).
      return setBlocks(project, pageId, railId, strip, ids, { flash: value === "1" });
    case "marker":
      // Its markers on or off (v0.9 E449).
      return setBlocks(project, pageId, railId, strip, ids, { marker: value === "on" });
    case "builderNote":
      return setBlockBuilderNote(project, pageId, railId, strip, ids, value);
    case "linked":
      return setBlocks(project, pageId, railId, strip, ids, { linked: value === "1" });
    case "part":
      return setBlocks(project, pageId, railId, strip, ids, { part: value.trim() || null });
  }
  throw new OpError("That can't be changed here");
}

/** What a change to a strip page's row does (v0.9 E405). */
export function applyStripRow(project: Project, strip: string, row: string, value: string): void {
  switch (row) {
    case "s.connection":
      // Reaching its blocks, as its size does (v0.9 E446).
      return setStripConnection(project, strip, value as TermConnection);
    case "s.size":
      return setStripSettings(project, strip, { size: Number(value) });
    case "s.colour":
      return setStripSettings(project, strip, { colour: value === "Be" ? null : value });
    case "s.markers":
      // Its own where it differs from the project's (v0.9 E556), else the project's again.
      return setStripSettings(project, strip, { markers: (value === "panel" || value === "both" || value === "field") && value !== termFigures(project).markers ? value : null });
    case "s.group":
      return setStripSettings(project, strip, { group: value === "project" ? null : value === "1" });
  }
  throw new OpError("That can't be changed here");
}

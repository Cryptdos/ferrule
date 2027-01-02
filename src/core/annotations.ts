/**
 * Drawn annotations built from text or from the project: formatted notes
 * (a small Markdown), the revision list and the symbol legend.
 */
import { withDevice } from "./drives";
import { TEXT_MM, lineUnits, type Vec } from "./geometry";
import { WIRE_ROWS, cleanSize, sizeText, type Element, type Project, type WireRow } from "./model";
import { lineSize } from "./wiresizes";
import { colourText } from "./wirecolours";
import { resolveFields } from "./fields";
import { sheetsOf } from "./panel";
import { COIL_NAMES, coilType, contactName, contactKind, getSymbol, isBar, listSymbols, localGeometry, partName, timerFunction, type Prim } from "./symbols";
import { CAP_HEIGHT, textWidth } from "./textwidth";

const THIN = lineUnits("thin");
const RULE = lineUnits("thick");

/** A prim moved by (dx, dy). */
function movePrim(p: Prim, dx: number, dy: number): Prim {
  const m = (v: Vec): Vec => [v[0] + dx, v[1] + dy];
  switch (p.t) {
    case "line":
    case "poly":
      return { ...p, pts: p.pts.map(m) };
    case "circle":
    case "ellipse":
      return { ...p, c: m(p.c) };
    case "arc":
      return { ...p, from: m(p.from), to: m(p.to) };
    case "text":
      return { ...p, at: m(p.at) };
  }
}

/** A primitive scaled about the origin; text keeps its size (nothing under 1.8 mm), only its place moves. */
function scalePrim(p: Prim, k: number): Prim {
  const m = (v: Vec): Vec => [v[0] * k, v[1] * k];
  switch (p.t) {
    case "line":
    case "poly":
      return { ...p, pts: p.pts.map(m) };
    case "circle":
      return { ...p, c: m(p.c), r: p.r * k };
    case "ellipse":
      return { ...p, c: m(p.c), rx: p.rx * k, ry: p.ry * k };
    case "arc":
      return { ...p, from: m(p.from), to: m(p.to), r: p.r * k };
    case "text":
      return { ...p, at: m(p.at) };
  }
}

/**
 * The most a symbol takes in the legend (A55): the height of a contact or a
 * coil, and a four-pole isolator's width. A bigger one (a motor, a
 * transformer) is drawn smaller to fit.
 */
const LEGEND_MAX = { w: 14, h: 6 };

const txt = (x: number, y: number, s: string, size: number, bold = false, anchor: "start" | "middle" | "end" = "start"): Prim => ({
  t: "text",
  at: [x, y],
  text: s,
  size,
  anchor,
  role: "label",
  ...(bold ? { bold: true } : {}),
});
const hline = (x0: number, x1: number, y: number, w = THIN): Prim => ({ t: "line", pts: [[x0, y], [x1, y]], w });
const vline = (x: number, y0: number, y1: number, w = THIN): Prim => ({ t: "line", pts: [[x, y0], [x, y1]], w });

// ---------------------------------------------------------------------------
// Notes: a small Markdown

type Run = { text: string; bold: boolean; italic?: boolean; strike?: boolean };

const sameStyle = (a: Run, b: Omit<Run, "text">) => a.bold === b.bold && !!a.italic === !!b.italic && !!a.strike === !!b.strike;

/**
 * Inline Markdown in a line (v0.2.1 note 8): `***bold italic***`, `**bold**`
 * or `__bold__`, `*italic*` or `_italic_`, `~~struck~~`, `` `code` `` (as
 * written), links `[text](url)` and images `![alt](file)` as their text, and
 * `\*` for a character that would otherwise be a mark.
 */
function runsOf(s: string, bold = false): Run[] {
  const out: Run[] = [];
  const st = { bold, italic: false, strike: false };
  let buf = "";
  const flush = () => {
    if (!buf) return;
    const last = out[out.length - 1];
    if (last && sameStyle(last, st)) last.text += buf;
    else out.push({ text: buf, bold: st.bold, ...(st.italic ? { italic: true } : {}), ...(st.strike ? { strike: true } : {}) });
    buf = "";
  };
  // Links and images read as their text.
  const src = s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1");
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    const next = src[i + 1];
    if (c === "\\" && next && /[\\`*_{}[\]()#+\-.!|~>]/.test(next)) {
      buf += next;
      i++;
      continue;
    }
    if (c === "`") {
      const end = src.indexOf("`", i + 1);
      if (end > i) {
        buf += src.slice(i + 1, end);
        i = end;
        continue;
      }
    }
    if (c === "~" && next === "~") {
      flush();
      st.strike = !st.strike;
      i++;
      continue;
    }
    if (c === "*" || c === "_") {
      // An underscore inside a word (a_b) is just a character.
      if (c === "_" && /\w/.test(src[i - 1] ?? "") && /\w/.test(next ?? "")) {
        buf += c;
        continue;
      }
      let n = 1;
      while (src[i + n] === c && n < 3) n++;
      flush();
      if (n >= 2) st.bold = !st.bold;
      if (n !== 2) st.italic = !st.italic;
      i += n - 1;
      continue;
    }
    buf += c;
  }
  flush();
  return out;
}

/** Runs broken into lines no wider than `width`, word by word. */
function wrap(runs: Run[], size: number, width: number): Run[][] {
  const words: (Run & { space: boolean })[] = [];
  for (const r of runs) {
    const bits = r.text.split(/(\s+)/);
    for (const b of bits) {
      if (!b) continue;
      if (/^\s+$/.test(b)) {
        if (words.length) words[words.length - 1]!.space = true;
      } else words.push({ ...r, text: b, space: false });
    }
  }
  const lines: Run[][] = [];
  let cur: Run[] = [];
  let w = 0;
  const space = textWidth(" ", size);
  for (const word of words) {
    const ww = textWidth(word.text, size);
    if (cur.length && w + ww > width) {
      lines.push(cur);
      cur = [];
      w = 0;
    }
    const { space: sp, ...style } = word;
    const last = cur[cur.length - 1];
    if (last && sameStyle(last, style)) last.text += word.text;
    else cur.push({ ...style });
    w += ww;
    if (sp) {
      cur[cur.length - 1]!.text += " ";
      w += space;
    }
  }
  if (cur.length) lines.push(cur);
  return lines.length ? lines : [[]];
}

/** Text prims for one line of runs, starting at x on a baseline. Struck runs get a line through them. */
function runPrims(line: Run[], x: number, baseline: number, size: number): Prim[] {
  const out: Prim[] = [];
  for (const r of line) {
    const t = r.text.replace(/\s+$/, "");
    if (t) {
      const p = txt(x, baseline, t, size, r.bold);
      out.push(r.italic && p.t === "text" ? { ...p, italic: true } : p);
      if (r.strike) out.push(hline(x, x + textWidth(t, size), baseline - size * CAP_HEIGHT * 0.45));
    }
    x += textWidth(r.text, size);
  }
  return out;
}

const isTableRow = (s: string) => /^\s*\|.*\|\s*$/.test(s);
const cellsOf = (s: string) =>
  s
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
const isDivider = (cells: string[]) => cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
const plainWidth = (s: string, size: number) => runsOf(s).reduce((a, r) => a + textWidth(r.text, size), 0);

/**
 * Formatted notes, top-left at (0, 0), in Markdown (v0.2.1 note 8): all of
 * its basic syntax and some extended. Headings `#` (Title), `##` (Heading),
 * `###` and below (headings at the body's size, bold, as Markdown has them:
 * v0.9 E391); bold, italic, struck and code spans; links and images as their
 * text; `>` quotes; `-`, `*` or `+` bullets, `1.` numbered lists and `- [ ]`
 * / `- [x]` task lists (two spaces indent a level); fenced code blocks, their
 * box as wide as their lines, as code doesn't wrap (v0.9 E392); `|` tables (a
 * `|---|` line under the first row makes it a heading row); `---` rules. Not
 * Markdown: a line that starts `-# ` is small text, at the labels' size
 * (`TEXT_MM.tag`, v0.9 E391). Each line of the source is a line on the
 * drawing; long lines wrap to `width`. `size` is the body text size (Note).
 *
 * `k` is where the origin is along each line: 0 its left, a half its middle, 1 its right (*Align*). A line, a list's item,
 * a quote, a table and a code block's box each move as one, their marks and rules with them (E770, 30 Dec 2026, 16:32: a
 * centred code block's words had moved out of its box); a code block's lines are aligned the same way inside it.
 * `wide` is the widest of them.
 */
export function notesLayout(md: string, size: number, width: number, k: 0 | 0.5 | 1 = 0): { prims: Prim[]; w: number; h: number; wide: number } {
  const prims: Prim[] = [];
  let wide = 0;
  const put = (ps: Prim[], w: number) => {
    wide = Math.max(wide, w);
    prims.push(...(k ? ps.map((p) => movePrim(p, -w * k, 0)) : ps));
  };
  const runsWide = (l: Run[]) => textWidth(l.map((r) => r.text).join("").replace(/\s+$/, ""), size);
  const rules: number[] = [];
  const lh = size * 1.45;
  const base = size * (0.5 + CAP_HEIGHT / 2) + size * 0.25;
  let y = 0;
  let maxW = width;
  const lines = md.replace(/\r/g, "").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]!;
    const line = raw.trimEnd();
    if (!line.trim()) {
      y += lh * 0.5;
      continue;
    }
    // Fenced code: its lines as written, in a thin box.
    if (/^\s*(```|~~~)/.test(line)) {
      const fence = line.trim().slice(0, 3);
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.trim().startsWith(fence)) code.push(lines[i++]!.replace(/\t/g, "  "));
      const pad = size * 0.5;
      const top = y + size * 0.2;
      // As wide as its lines (v0.9 E392): code doesn't wrap, so *Wrap at* doesn't narrow its box.
      const w = Math.max(size * 4, ...code.map((c) => textWidth(c, size) + pad * 2));
      maxW = Math.max(maxW, w);
      const h = code.length * lh + pad * 2;
      put(
        [
          ...code.flatMap((c, n) => (c.trim() ? [txt(pad + (w - pad * 2 - textWidth(c.trimEnd(), size)) * k, top + pad + n * lh + base - size * 0.25, c, size)] : [])),
          { t: "line", pts: [[0, top], [w, top], [w, top + h], [0, top + h], [0, top]], w: THIN },
        ],
        w,
      );
      y = top + h + size * 0.4;
      continue;
    }
    // Table: this row and the ones after it.
    if (isTableRow(line)) {
      const rows: string[][] = [];
      let header = 0;
      while (i < lines.length && isTableRow(lines[i]!)) {
        const cells = cellsOf(lines[i]!);
        if (isDivider(cells)) header = rows.length;
        else rows.push(cells);
        i++;
      }
      i--;
      const cols = Math.max(...rows.map((r) => r.length));
      const pad = size * 0.5;
      const colW = Array.from({ length: cols }, (_, c) => Math.max(size * 2, ...rows.map((r) => plainWidth(r[c] ?? "", size) + pad * 2)));
      const rowH = size * 1.7;
      const total = colW.reduce((a, b) => a + b, 0);
      maxW = Math.max(maxW, total);
      const top = y + size * 0.2;
      const tp: Prim[] = [];
      rows.forEach((r, ri) => {
        const ry = top + ri * rowH;
        let x = 0;
        r.forEach((cell, ci) => {
          const bold = ri < header;
          tp.push(...runPrims(runsOf(cell, bold), x + pad, ry + rowH / 2 + (size * CAP_HEIGHT) / 2, size));
          x += colW[ci]!;
        });
        tp.push(hline(0, total, ry, ri === 0 || ri === header ? RULE : THIN));
      });
      const bottom = top + rows.length * rowH;
      tp.push(hline(0, total, bottom, RULE));
      let x = 0;
      tp.push(vline(0, top, bottom, RULE));
      for (const cw of colW) {
        x += cw;
        tp.push(vline(x, top, bottom, x >= total - 0.01 ? RULE : THIN));
      }
      put(tp, total);
      y = bottom + size * 0.6;
      continue;
    }
    if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) {
      rules.push(y + lh * 0.45);
      y += lh;
      continue;
    }
    // Small text (v0.9 E391), not Markdown: a line that starts `-# `, at the labels' size, as body text otherwise.
    const small = /^\s*-#\s+(.*)$/.exec(line);
    if (small) {
      const s = (size * TEXT_MM.tag) / TEXT_MM.note;
      for (const l of wrap(runsOf(small[1]!), s, Math.max(size * 4, width))) {
        put(runPrims(l, 0, y + s * (0.5 + CAP_HEIGHT / 2) + s * 0.25, s), (runsWide(l) * s) / size);
        y += s * 1.45;
      }
      continue;
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      const k = h[1]!.length;
      // # Title (5 mm), ## Heading (3.5 mm), ### and below the body size in bold, with body text at Note (2.5 mm).
      const s = size * (k === 1 ? 2 : k === 2 ? 1.4 : 1);
      if (y > 0) y += s * 0.3;
      for (const l of wrap(runsOf(h[2]!.replace(/\s+#+\s*$/, ""), true), s, width)) {
        put(runPrims(l, 0, y + s * (0.5 + CAP_HEIGHT / 2) + s * 0.25, s), (runsWide(l) * s) / size);
        y += s * 1.45;
      }
      continue;
    }
    // A quote: indented, with a rule down its left side.
    const quote = /^\s*>\s?(.*)$/.exec(line);
    if (quote) {
      const ind = size * 1.2;
      const top = y;
      const said = wrap(runsOf(quote[1]!), size, Math.max(size * 4, width - ind));
      const qp = said.flatMap((l, n) => runPrims(l, ind, y + n * lh + base, size));
      y += said.length * lh;
      put([...qp, vline(size * 0.35, top + size * 0.15, y - size * 0.15, RULE)], ind + Math.max(...said.map(runsWide)));
      continue;
    }
    const indent = Math.floor((raw.length - raw.trimStart().length) / 2) * size * 1.3;
    const task = /^\s*[-*+]\s+\[( |x|X)\]\s+(.*)$/.exec(raw);
    const bullet = task ? null : /^\s*[-*+]\s+(.*)$/.exec(raw);
    const numbered = /^\s*(\d+|[a-z])[.)]\s+(.*)$/i.exec(raw);
    if (task || bullet || numbered) {
      const hang = indent + size * (numbered ? 1.8 : task ? 1.6 : 1.3);
      const body = task ? task[2]! : bullet ? bullet[1]! : numbered![2]!;
      const wrapped = wrap(runsOf(body), size, Math.max(size * 4, width - hang));
      const mid = y + base - size * CAP_HEIGHT * 0.45;
      const item: Prim[] = [];
      if (task) {
        // A box, crossed when it's done.
        const b = size * 0.7;
        const x0 = indent + size * 0.15;
        item.push({ t: "line", pts: [[x0, mid - b / 2], [x0 + b, mid - b / 2], [x0 + b, mid + b / 2], [x0, mid + b / 2], [x0, mid - b / 2]], w: THIN });
        if (task[1] !== " ") item.push({ t: "line", pts: [[x0 + b * 0.2, mid], [x0 + b * 0.42, mid + b * 0.28], [x0 + b * 0.85, mid - b * 0.32]], w: RULE });
      } else if (bullet) item.push({ t: "circle", c: [indent + size * 0.45, mid], r: size * 0.13, fill: true });
      else item.push(txt(indent, y + base, `${numbered![1]}.`, size));
      for (const l of wrapped) {
        item.push(...runPrims(l, hang, y + base, size));
        y += lh;
      }
      put(item, hang + Math.max(...wrapped.map(runsWide)));
      continue;
    }
    for (const l of wrap(runsOf(line.trim()), size, Math.max(size * 4, width - indent))) {
      put(runPrims(l, indent, y + base, size), indent + runsWide(l));
      y += lh;
    }
  }
  // A rule is as wide as the text wraps at, or, where it doesn't wrap, as wide as the rest of it.
  const across = width < 1000 ? width : Math.max(wide, size * 10);
  for (const at of rules) put([hline(0, across, at, RULE)], across);
  return { prims, w: maxW, h: Math.max(y, lh), wide };
}

// ---------------------------------------------------------------------------
// Revision list

/** Column widths, in multiples of the text size, so the table keeps its shape at any size. */
const REV_COLUMNS = [
  { key: "rev", title: "REV", w: 3.5 },
  { key: "date", title: "DATE", w: 7 },
  { key: "description", title: "DESCRIPTION", w: 26 },
  { key: "drawnBy", title: "BY", w: 7 },
  // What the issue is for (v0.7 E31).
  { key: "status", title: "STATUS", w: 13 },
] as const;

/** The project's revisions as table rows, oldest first. */
export function revisionRows(project: Project): string[][] {
  return project.revisions.map((r) => [r.rev, r.date, r.description, r.drawnBy, r.status]);
}

/** A revision list: heading row and one row per revision, with blank rows to make up `min` rows. */
export function revisionTable(rows: string[][], min: number, size: number): { prims: Prim[]; w: number; h: number } {
  const all = [...rows];
  while (all.length < min) all.push(REV_COLUMNS.map(() => ""));
  return columnsTable(REV_COLUMNS, all, size);
}

/**
 * A table of columns under a bold head row (v0.9 E382: written once for the revisions and the bill of materials):
 * each column its width in multiples of the text size, text cut to its column with …, ruled heavy round the head and
 * the outside.
 */
function columnsTable(columns: readonly { title: string; w: number }[], all: string[][], size: number): { prims: Prim[]; w: number; h: number } {
  const rowH = size * 1.8;
  const cols = columns.map((c) => ({ ...c, w: c.w * size }));
  const total = cols.reduce((a, c) => a + c.w, 0);
  const prims: Prim[] = [];
  const n = all.length + 1;
  const mid = (r: number) => r * rowH + rowH / 2 + (size * CAP_HEIGHT) / 2;
  let x = 0;
  cols.forEach((c, ci) => {
    prims.push(txt(x + size * 0.5, mid(0), c.title, size, true));
    all.forEach((r, ri) => {
      let s = r[ci] ?? "";
      // Long text is cut to the column.
      while (s && textWidth(s, size) > c.w - size) s = s.slice(0, -2) + "…";
      if (s) prims.push(txt(x + size * 0.5, mid(ri + 1), s, size));
    });
    x += c.w;
    prims.push(vline(x, 0, n * rowH, ci === cols.length - 1 ? RULE : THIN));
  });
  prims.push(vline(0, 0, n * rowH, RULE));
  for (let r = 0; r <= n; r++) prims.push(hline(0, total, r * rowH, r === 0 || r === 1 || r === n ? RULE : THIN));
  return { prims, w: total, h: n * rowH };
}

// ---------------------------------------------------------------------------
// Panel data (v0.7 E34)

/**
 * The Panel data table's rows: the assembly's ratings as a rating plate and
 * its documents give them, each with an example and whether it starts ticked
 * for a Panel data table (`on`; the build rows start ticked for a Build notes
 * table, v0.8 E150). Listed from knowledge of IEC 61439-1 (6.1, 6.2), not from
 * a copy. Ferrule fills in none of it and checks none of it.
 */
export const PANEL_DATA_ROWS: { key: string; name: string; example: string; on: boolean }[] = [
  { key: "maker", name: "Manufacturer", example: "", on: true },
  { key: "type", name: "Type or identification number", example: "", on: true },
  { key: "date", name: "Date of manufacture", example: "", on: false },
  { key: "builtTo", name: "Built to", example: "BS EN 61439-2", on: true },
  { key: "un", name: "Rated voltage (Un)", example: "400 V 3PH+N", on: true },
  { key: "freq", name: "Rated frequency", example: "50 Hz", on: true },
  { key: "ue", name: "Rated operational voltage of circuits (Ue)", example: "230 V AC, 24 V AC, 24 V DC", on: true },
  { key: "ui", name: "Rated insulation voltage (Ui)", example: "", on: false },
  { key: "uimp", name: "Rated impulse withstand voltage (Uimp)", example: "", on: false },
  { key: "ina", name: "Rated current of the assembly (InA)", example: "63 A", on: true },
  { key: "icw", name: "Rated short-time withstand current (Icw)", example: "10 kA 1 s", on: true },
  { key: "ipk", name: "Rated peak withstand current (Ipk)", example: "", on: false },
  { key: "icc", name: "Rated conditional short-circuit current (Icc)", example: "", on: false },
  { key: "scpd", name: "Short-circuit protective device", example: "63 A gG fuses upstream", on: true },
  { key: "rdf", name: "Rated diversity factor (RDF)", example: "", on: false },
  { key: "earthing", name: "Earthing system", example: "TN-S", on: false },
  { key: "ip", name: "Degree of protection", example: "IP54", on: true },
  { key: "ik", name: "Resistance to impact (IK)", example: "", on: false },
  { key: "form", name: "Form of internal separation", example: "Form 1", on: false },
  { key: "pollution", name: "Pollution degree", example: "", on: false },
  { key: "location", name: "Location", example: "Indoor", on: false },
  { key: "emc", name: "EMC environment", example: "A", on: false },
  // Its size alone, set in its Values window (v0.9 E568).
  { key: "enclosure", name: "Enclosure", example: "800 × 1000 × 300 mm", on: true },
  { key: "weight", name: "Weight", example: "", on: false },
  // What the enclosure is and how it's built and fitted (v0.8 E150): for whoever orders and builds it. None ticked.
  { key: "encMaterial", name: "Enclosure material", example: "Mild steel", on: false },
  { key: "encFinish", name: "Enclosure finish", example: "RAL 7035", on: false },
  { key: "mountPlate", name: "Mounting plate", example: "Galvanised steel", on: false },
  // The panel's own (v0.9 E457, ruled 25 Dec 2026, 16:56, on mock-up 07): a row of its own in place of Enclosure's tick.
  { key: "frame", name: "Mounting frame", example: "", on: false },
  // The panel's own too (v0.9 E488, ruled 26 Dec 2026, 07:20): its backplates' stand-off, unticked to start in both sets.
  { key: "standoff", name: "Backplate stands off", example: "", on: false },
  { key: "glandPlate", name: "Gland plate", example: "Top, aluminium", on: false },
  { key: "mainsEntry", name: "Mains cable entry", example: "Top", on: false },
  { key: "controlsEntry", name: "Controls cable entry", example: "Top", on: false },
  { key: "outgoing", name: "Outgoing cables", example: "Top", on: false },
  { key: "mounting", name: "Mounting", example: "Wall", on: false },
  { key: "plinth", name: "Plinth", example: "100 mm", on: false },
  { key: "doorType", name: "Door type", example: "Single, plain", on: false },
  { key: "doorHinge", name: "Door hinge", example: "Left", on: false },
  { key: "lock", name: "Lock", example: "Key type, padlockable", on: false },
  { key: "weather", name: "Weather protection", example: "Rain canopy", on: false },
  { key: "cooling", name: "Ventilation and cooling", example: "Fan and filter", on: false },
  { key: "heater", name: "Anti-condensation heater", example: "", on: false },
  { key: "liftingEyes", name: "Lifting eyes", example: "", on: false },
  // What the build pack and the bill of materials add to the fuses it takes (v0.9 E943), unticked to start in both sets.
  { key: "spareFuses", name: "Spare fuses", example: "20%, or 5 of each", on: false },
  // Which of a block's levels is numbered first (v0.9 E947), and whether each device has a label on itself too (v0.9 E950):
  // one way or the other (`panelsays.ts`), unticked to start in both sets.
  { key: "termLevels", name: "Terminal levels", example: "", on: false },
  { key: "deviceLabels", name: "Device labels", example: "", on: false },
];

/**
 * A row of the panel's data and build notes (v0.9 E537): one of `PANEL_DATA_ROWS`, or a row of the drafter's own (v0.8
 * E150). One value a row, and two ticks, one for each table on a sheet that can show it, so the two never say different
 * things (each set held its own values, v0.9 E14).
 */
export interface PanelDataRow {
  /** A built-in row's key, or `own:<id>`. */
  key: string;
  name: string;
  example: string;
  /** Ticked, a Panel data table on a sheet shows it. */
  panel: boolean;
  /** Ticked, a Build notes table on a sheet shows it. */
  build: boolean;
  value: string;
  /** A row of the drafter's own: its name typed, and deleted as it was added. */
  own?: true;
  /**
   * A row that's one of the panel's own settings (v0.9 E457: `panelrows.ts`): `value` is what it prints, read from the
   * panel; `rest`, what's kept in the row itself (what the Enclosure row says after its size), is what's written back.
   */
  setting?: "enclosure" | "frame" | "glandPlate" | "weather" | "standoff";
  rest?: string;
}

/** Which of the two tables a Panel data table on a sheet is (v0.9 E14): its rows are those ticked for it (v0.9 E537). */
export type PanelSet = "panel" | "build";
export const PANEL_SET_HEADINGS: Record<PanelSet, string> = { panel: "PANEL DATA", build: "BUILD NOTES" };
/** Where the build rows start among the panel data's (v0.8 E150): the build notes tick these to start. */
const BUILD_FROM = PANEL_DATA_ROWS.findIndex((r) => r.key === "encMaterial");
/** The build rows that start unticked: the stand-off (v0.9 E488), the spare fuses (v0.9 E943), and the two with a way each (v0.9 E947, E950). */
const BUILD_OFF: ReadonlySet<string> = new Set(["standoff", "spareFuses", "termLevels", "deviceLabels"]);
/** Whether a built-in row starts ticked for a table: the panel data's usual rows; the build rows, but those. */
const startsOn = (r: (typeof PANEL_DATA_ROWS)[number], i: number, which: PanelSet): boolean => (which === "panel" ? r.on : i >= BUILD_FROM && !BUILD_OFF.has(r.key));

/**
 * The panel's data and build notes (v0.9 E537, one grid; v0.9 E14, held once on the project): its rows from their JSON (as
 * `panelDataJson` writes it), as set, or as they start: the panel data's usual rows ticked for a Panel data table, the
 * build rows, from the enclosure's material on, for a Build notes table.
 */
export function panelData(project: Pick<Project, "panelData">): PanelDataRow[] {
  let set: Record<string, unknown> = {};
  try {
    const raw = JSON.parse(project.panelData || "{}") as unknown;
    if (raw && typeof raw === "object" && !Array.isArray(raw)) set = raw as typeof set;
  } catch {
    /* none set */
  }
  const tick = (s: { panel?: unknown; build?: unknown }, which: PanelSet, start: boolean) => (typeof s[which] === "boolean" ? (s[which] as boolean) : start);
  const built: PanelDataRow[] = PANEL_DATA_ROWS.map((r, i) => {
    const s = (set[r.key] ?? {}) as { panel?: unknown; build?: unknown; value?: unknown };
    return { key: r.key, name: r.name, example: r.example, panel: tick(s, "panel", startsOn(r, i, "panel")), build: tick(s, "build", startsOn(r, i, "build")), value: typeof s.value === "string" ? s.value : "" };
  });
  const own: PanelDataRow[] = (Array.isArray(set._own) ? set._own : [])
    .filter((o): o is { id: string; name?: unknown; value?: unknown; panel?: unknown; build?: unknown } => !!o && typeof o === "object" && typeof (o as { id?: unknown }).id === "string")
    .map((o) => ({ key: `own:${o.id}`, name: typeof o.name === "string" ? o.name : "", example: "", panel: tick(o, "panel", true), build: tick(o, "build", true), value: typeof o.value === "string" ? o.value : "", own: true as const }));
  const all = [...built, ...own];
  const order = Array.isArray(set._order) ? (set._order as unknown[]).filter((k): k is string => typeof k === "string" && all.some((r) => r.key === k)) : [];
  if (!order.length) return all;
  // In the order kept; the rest after the row before them in the list, or at the end.
  const out = order.map((k) => all.find((r) => r.key === k)!);
  all.forEach((r, i) => {
    if (out.includes(r)) return;
    const before = all.slice(0, i).reverse().find((x) => out.includes(x));
    out.splice(before ? out.indexOf(before) + 1 : 0, 0, r);
  });
  return out;
}

/** The rows written back (v0.8 E150; v0.9 E537): each built-in row's value and its two ticks, its own rows, the order. */
export function panelDataJson(rows: PanelDataRow[]): string {
  const out: Record<string, unknown> = {};
  // A row that's a panel setting keeps only what's its own (v0.9 E457): its ticks, and what follows the Enclosure's size.
  for (const r of rows) if (!r.own) out[r.key] = { panel: r.panel, build: r.build, value: r.setting ? (r.rest ?? "") : r.value };
  const own = rows.filter((r) => r.own).map((r) => ({ id: r.key.slice(4), name: r.name, value: r.value, panel: r.panel, build: r.build }));
  if (own.length) out._own = own;
  out._order = rows.map((r) => r.key);
  return JSON.stringify(out);
}

/**
 * A row of the drafter's own added at the end (v0.8 E150), ticked as a row added was (v0.9 E537: for both tables, each
 * unticked in its column where it isn't wanted).
 */
export function addPanelDataRow(rows: PanelDataRow[], name = ""): PanelDataRow[] {
  let n = 1;
  while (rows.some((r) => r.key === `own:r${n}`)) n++;
  return [...rows, { key: `own:r${n}`, name, example: "", panel: true, build: true, value: "", own: true }];
}

/** A row moved up (-1) or down (1) among the rows (v0.8 E150), both tables printing in that order. */
export function movePanelDataRow(rows: PanelDataRow[], key: string, by: -1 | 1): PanelDataRow[] {
  const i = rows.findIndex((r) => r.key === key);
  const j = i + by;
  if (i < 0 || j < 0 || j >= rows.length) return rows;
  const out = [...rows];
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}

/** The Panel data table: a heading across, then a name and its value for each ticked row. */
export function panelDataTable(rows: { name: string; value: string }[], size: number, heading = "PANEL DATA"): { prims: Prim[]; w: number; h: number } {
  const rowH = size * 1.8;
  const pad = size * 0.5;
  const nameW = Math.max(size * 12, ...rows.map((r) => textWidth(r.name, size))) + 2 * pad;
  const valueW = Math.max(size * 16, ...rows.map((r) => textWidth(r.value, size))) + 2 * pad;
  // A typed heading wider than the rows widens the table (v0.8 E150).
  const w = Math.max(nameW + valueW, textWidth(heading, size) + 2 * pad);
  const n = rows.length + 1;
  const mid = (r: number) => r * rowH + rowH / 2 + (size * CAP_HEIGHT) / 2;
  const prims: Prim[] = [txt(w / 2, mid(0), heading, size, true, "middle")];
  rows.forEach((r, i) => {
    prims.push(txt(pad, mid(i + 1), r.name, size));
    if (r.value) prims.push(txt(nameW + pad, mid(i + 1), r.value, size));
  });
  prims.push(vline(0, 0, n * rowH, RULE), vline(w, 0, n * rowH, RULE));
  if (rows.length) prims.push(vline(nameW, rowH, n * rowH));
  for (let r = 0; r <= n; r++) prims.push(hline(0, w, r * rowH, r === 0 || r === 1 || r === n ? RULE : THIN));
  return { prims, w, h: n * rowH };
}

// ---------------------------------------------------------------------------
// Wire sizes (v0.7 E33)

/**
 * The Wire sizes table's rows: each supply's conductor, as its tag, supply and
 * name, its colour and size (its own, or the one's it's switched from); *Supplies*'
 * *Signals*, *External ELV* and *External LV*, each where it's filled (v0.9 E921, E952); then the
 * rows added by hand, in their order (v0.8 E38), each its name, colour (as a wire's
 * label prints it) and size, empty if it has none.
 */
export function wireSizeRows(project: Project, el: Element): string[][] {
  const mm = sizeText;
  const rows = project.supplies.flatMap((s) =>
    project.distributions
      .filter((d) => d.supply === s.id)
      // A conductor marked with its name (v0.8 E232) prints no number.
      .map((d) => [[d.markWithName ? undefined : d.tag, s.name, d.name].filter((x) => x !== undefined && x !== "").join(" "), colourText(d.colour), mm(lineSize(project, d).size)]),
  );
  const set = (Object.entries(WIRE_ROWS) as [WireRow, string][]).filter(([k]) => project.wireRows?.[k]);
  for (const [k, name] of set) rows.push([name, colourText(project.wireRows![k]!.colour), mm(project.wireRows![k]!.size ?? "")]);
  // One typed here under either's name gives way to it.
  for (const r of el.sizeRows ?? []) if (!set.some(([, name]) => name.toLowerCase() === r.name.trim().toLowerCase())) rows.push([r.name, colourText(r.colour), mm(cleanSize(r.size))]);
  return rows;
}

/** The Wire sizes table (E33): a heading across, SUPPLY, COLOUR and SIZE, its rows, and *Unless marked on the wire* under it. */
export function wireSizesTable(rows: string[][], size: number): { prims: Prim[]; w: number; h: number } {
  const rowH = size * 1.8;
  const pad = size * 0.5;
  const heads = ["SUPPLY", "COLOUR", "SIZE"];
  const widths = heads.map((h, i) => Math.max(textWidth(h, size), ...rows.map((r) => textWidth(r[i] ?? "", size)), size * (i ? 4 : 10)) + 2 * pad);
  const w = widths.reduce((a, b) => a + b, 0);
  const n = rows.length + 2;
  const mid = (r: number) => r * rowH + rowH / 2 + (size * CAP_HEIGHT) / 2;
  const prims: Prim[] = [txt(w / 2, mid(0), "WIRE SIZES", size, true, "middle")];
  let x = 0;
  heads.forEach((h, ci) => {
    prims.push(txt(x + pad, mid(1), h, size, true));
    rows.forEach((r, ri) => {
      if (r[ci]) prims.push(txt(x + pad, mid(ri + 2), r[ci]!, size));
    });
    if (ci) prims.push(vline(x, rowH, n * rowH));
    x += widths[ci]!;
  });
  prims.push(vline(0, 0, n * rowH, RULE), vline(w, 0, n * rowH, RULE));
  for (let r = 0; r <= n; r++) prims.push(hline(0, w, r * rowH, r <= 2 || r === n ? RULE : THIN));
  prims.push(txt(0, n * rowH + rowH * 0.9, "UNLESS MARKED ON THE WIRE", size));
  return { prims, w, h: n * rowH + rowH };
}

// ---------------------------------------------------------------------------
// Contents (v0.9 E858, ruled 31 Dec 2026, 17:13)

/** The set's sheets as they are now, each its number and title, a layout's among them: added, moved, renamed or deleted, the table follows. */
export const contentsRows = (project: Project): string[][] => sheetsOf(project).map((p) => [String(p.number), resolveFields(p.title, project, { page: p }) || "Untitled sheet"]);

/** Rows under one another before *Auto* starts another column: what stands on a cover beside its notes. */
const CONTENTS_ROWS = 25;
/** How it's set out: its columns, the rows in each, and where each starts. */
function contentsLayout(rows: string[][], size: number, cols: number) {
  const n = Math.max(1, Math.min(cols || Math.ceil(rows.length / CONTENTS_ROWS), rows.length || 1));
  const per = Math.max(1, Math.ceil(rows.length / n));
  const rowH = size * 1.8;
  const pad = size * 0.5;
  const no = Math.max(textWidth("SHEET", size), ...rows.map((r) => textWidth(r[0]!, size))) + 2 * pad;
  let x = 0;
  const runs = Array.from({ length: n }, (_, i) => {
    const mine = rows.slice(i * per, (i + 1) * per);
    const title = Math.max(size * 10, ...mine.map((r) => textWidth(r[1]!, size))) + 2 * pad;
    const at = x;
    x += no + title;
    return { rows: mine, x: at, title: at + no, end: x };
  });
  return { runs, per, rowH, pad, w: x, h: (per + 2) * rowH };
}
/** The row under a point from its corner, as its place in the set, or -1. */
export function contentsRowAt(rows: string[][], size: number, cols: number, [x, y]: Vec): number {
  const l = contentsLayout(rows, size, cols);
  const run = l.runs.findIndex((r) => x >= r.x && x < r.end);
  const row = Math.floor(y / l.rowH) - 2;
  return run >= 0 && row >= 0 && row < l.runs[run]!.rows.length ? run * l.per + row : -1;
}
/** The Contents table: a heading across, SHEET and TITLE over each of its columns, and a row a sheet. */
export function contentsTable(rows: string[][], size: number, cols: number): { prims: Prim[]; w: number; h: number } {
  const { runs, per, rowH, pad, w, h } = contentsLayout(rows, size, cols);
  const mid = (r: number) => r * rowH + rowH / 2 + (size * CAP_HEIGHT) / 2;
  const prims: Prim[] = [txt(w / 2, mid(0), "CONTENTS", size, true, "middle")];
  runs.forEach((run, i) => {
    prims.push(txt(run.x + pad, mid(1), "SHEET", size, true), txt(run.title + pad, mid(1), "TITLE", size, true), vline(run.title, rowH, h));
    if (i) prims.push(vline(run.x, rowH, h, RULE));
    run.rows.forEach((r, k) => prims.push(txt(run.x + pad, mid(k + 2), r[0]!, size), txt(run.title + pad, mid(k + 2), r[1]!, size)));
  });
  prims.push(vline(0, 0, h, RULE), vline(w, 0, h, RULE));
  for (let r = 0; r <= per + 2; r++) prims.push(hline(0, w, r * rowH, r <= 2 || r === per + 2 ? RULE : THIN));
  return { prims, w, h };
}

// ---------------------------------------------------------------------------
// Bill of materials (v0.5 A71)

/** The bill of materials table's columns: widths in multiples of the text size. */
const BOM_COLUMNS = [
  { title: "SHEET", w: 4.5 },
  { title: "ITEM", w: 30 },
  { title: "MAKER", w: 12 },
  { title: "PART NO.", w: 13 },
  { title: "QTY", w: 4.5 },
  { title: "UNIT", w: 5 },
  { title: "TAGS", w: 22 },
] as const;

/**
 * The bill of materials as a table on a sheet (v0.5 A71): the rows of the
 * Schedules tab, everything placed on the GA sheets. Long text is cut to its
 * column; the table grows with its rows.
 */
export function bomTable(rows: string[][], size: number): { prims: Prim[]; w: number; h: number } {
  return columnsTable(BOM_COLUMNS, rows.length ? rows : [["", "Nothing placed on the panel yet", "", "", "", "", ""]], size);
}

// ---------------------------------------------------------------------------
// The cut list (v0.8 E382)

const CUT_COLUMNS = [
  { title: "SECTION", w: 22 },
  { title: "LENGTH, MM", w: 9 },
  { title: "QTY", w: 4.5 },
  { title: "PIECES", w: 14 },
] as const;

/**
 * The cut list as a table on a sheet (v0.8 E382): a row a section at a length, then each section's total length. It
 * grows with its rows, as the bill of materials does.
 */
export function cutTable(rows: string[][], size: number): { prims: Prim[]; w: number; h: number } {
  const rowH = size * 1.8;
  const cols = CUT_COLUMNS.map((c) => ({ ...c, w: c.w * size }));
  const total = cols.reduce((a, c) => a + c.w, 0);
  const all = rows.length ? rows : [["Nothing cut to length on a layout yet", "", "", ""]];
  const prims: Prim[] = [txt(total / 2, rowH / 2 + (size * CAP_HEIGHT) / 2, "CUT LIST", size, true, "middle")];
  const n = all.length + 2;
  const mid = (r: number) => r * rowH + rowH / 2 + (size * CAP_HEIGHT) / 2;
  let x = 0;
  cols.forEach((c, ci) => {
    prims.push(txt(x + size * 0.5, mid(1), c.title, size, true));
    all.forEach((r, ri) => {
      let s = r[ci] ?? "";
      while (s && textWidth(s, size) > c.w - size) s = s.slice(0, -2) + "…";
      if (s) prims.push(txt(x + size * 0.5, mid(ri + 2), s, size, r[0]?.startsWith("TOTAL") ?? false));
    });
    x += c.w;
    prims.push(vline(x, rowH, n * rowH, ci === cols.length - 1 ? RULE : THIN));
  });
  prims.push(vline(0, 0, n * rowH, RULE), vline(total, 0, rowH, RULE));
  for (let r = 0; r <= n; r++) prims.push(hline(0, total, r * rowH, r <= 2 || r === n ? RULE : THIN));
  return { prims, w: total, h: n * rowH };
}

/** The cut list's rows for its table (v0.8 E382): a row a section at a length, then a total a section. */
export function cutTableRows(list: { rows: { section: string; length: number; count: number; pieces: number[] }[]; totals: { section: string; length: number }[] }, numbers: (ns: number[]) => string): string[][] {
  if (!list.rows.length) return [];
  return [
    ...list.rows.map((r) => [r.section, String(r.length), String(r.count), numbers(r.pieces)]),
    ...list.totals.map((t) => [`TOTAL ${t.section}`, String(t.length), "", ""]),
  ];
}

// ---------------------------------------------------------------------------
// Symbol legend

/** The params that make a part look different (and mean something different). */
const VARIANT_KEYS = ["function", "type", "system", "operator", "kind", "contact", "mode", "style"];

export interface LegendEntry {
  name: string;
  /** A stand-in element to draw: one of the project's own, without its tag or label. */
  el: Element;
}

function variantName(el: Element): string {
  const def = getSymbol(el.symbol);
  if (!def) return el.symbol;
  for (const key of VARIANT_KEYS) {
    const p = def.params.find((x) => x.key === key);
    if (!p || p.type !== "select") continue;
    const v = el.params[key] ?? p.default;
    const opt = p.options?.find((o) => o.value === v);
    if (!opt || /^(none|default|plain)$/i.test(String(opt.value))) continue;
    const variant = opt.label.split(/[(,]/)[0]!.trim();
    if (el.symbol === "contact") return contactName(el);
    // A part whose type is its name: a motor set to Pump is a Pump (A56).
    if (def.nameFor) return partName(el);
    // A timer's function changes its mark: one entry for each in use, as the timer coil part had.
    if (el.symbol === "coil" && coilType(el) === "timer") return `${COIL_NAMES.timer}: ${timerFunction(el).label}`;
    // "Isolator / MCB / contactor: Circuit breaker" reads better as just "Circuit breaker".
    if (["isolator", "coil", "earth"].includes(el.symbol)) {
      const n = /coil/i.test(def.name) && !/coil/i.test(variant) ? `${variant} coil` : variant;
      return n.charAt(0).toUpperCase() + n.slice(1);
    }
    return `${def.name}: ${variant}`;
  }
  return def.name;
}

/** One of each kind of part used on the drawing (not annotations, junctions or plant views), by name. */
export function legendEntries(project: Project): LegendEntry[] {
  const order = new Map(listSymbols().map((d, i) => [d.id, i]));
  const seen = new Map<string, LegendEntry>();
  for (const page of project.pages) {
    if (page.ga) continue;
    for (const el of page.elements) {
      const def = getSymbol(el.symbol);
      if (!def || def.bench === "annotate" || el.symbol === "junction" || el.symbol === "plant-view") continue;
      // A link end in each of its two shapes, drawn linked (A27).
      const name = el.symbol === "link" ? `Link end: ${el.params.source !== false ? "source" : "destination"}` : variantName(withDevice(project, el));
      if (seen.has(name)) continue;
      const params = { ...withDevice(project, el).params };
      delete params.xrefDx;
      delete params.xrefDy;
      delete params.onBlock;
      // Parts that stretch are drawn at a set length, about 10 units, whatever is drawn (A55).
      if (isBar(el)) {
        params.length = 10;
        delete params.name;
        delete params.dist;
      }
      if (el.symbol === "strip-line") params.length = 10;
      if (el.symbol === "screen") params.span = 10;
      seen.set(name, { name, el: { ...el, tag: "", label: "", rot: 0, links: el.symbol === "link" ? [el.id] : [], params } });
    }
  }
  // In the palette's order (contacts, operators, coils, protection…), as an engineer reads them.
  // One part's kinds in their own order: a contact NO, NC, changeover; a coil relay, contactor, timer.
  const rank = (el: Element) => (el.symbol === "contact" ? ["no", "nc", "co"].indexOf(contactKind(el)) : el.symbol === "coil" ? ["relay", "contactor", "timer"].indexOf(coilType(el)) : 0);
  return [...seen.values()].sort((a, b) => (order.get(a.el.symbol) ?? 999) - (order.get(b.el.symbol) ?? 999) || rank(a.el) - rank(b.el) || a.name.localeCompare(b.name));
}

/** The legend: name on the left, the symbol on the right, in `cols` columns. */
export function legendTable(entries: LegendEntry[], cols: number, size: number): { prims: Prim[]; w: number; h: number } {
  const prims: Prim[] = [];
  const nameW = Math.max(size * 8, ...entries.map((e) => textWidth(e.name.toUpperCase(), size))) + size;
  const drawn = entries.map((e) => {
    const full = localGeometry(e.el, { tag: "", xref: "", label: "" });
    // Nothing connects to a symbol in the legend, so a large one is scaled down to fit its cell (A55).
    const k = Math.min(1, LEGEND_MAX.w / Math.max(full.bbox.w, 0.01), LEGEND_MAX.h / Math.max(full.bbox.h, 0.01));
    const b = full.bbox;
    const g = { ...full, bbox: { x: b.x * k, y: b.y * k, w: b.w * k, h: b.h * k } };
    // Just the symbol and its terminal numbers: no tag, label or cross-reference text.
    const ps = full.prims.filter((p) => p.t !== "text" || p.role === "term").map((p) => (k < 1 ? scalePrim(p, k) : p));
    return { e, g, ps };
  });
  const symW = Math.max(6, ...drawn.map((d) => d.g.bbox.w)) + 2;
  const colW = nameW + symW + 4;
  const perCol = Math.ceil(drawn.length / Math.max(1, cols));
  let maxH = 0;
  for (let c = 0; c < cols; c++) {
    let y = 0;
    for (const d of drawn.slice(c * perCol, (c + 1) * perCol)) {
      const h = Math.max(size * 1.6, d.g.bbox.h) + size * 0.7;
      const x0 = c * colW;
      const cy = y + h / 2;
      prims.push(txt(x0 + nameW, cy + (size * CAP_HEIGHT) / 2, d.e.name.toUpperCase(), size, false, "end"));
      const sx = x0 + nameW + size + 1 - d.g.bbox.x;
      const sy = cy - (d.g.bbox.y + d.g.bbox.h / 2);
      for (const p of d.ps) prims.push(movePrim(p, sx, sy));
      y += h;
    }
    maxH = Math.max(maxH, y);
  }
  return { prims, w: cols * colW - 4, h: maxH };
}

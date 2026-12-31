/**
 * An Excel workbook read and written, with no library (E767, from 30 Dec 2026, 15:36 and 16:11): the rows of its first
 * sheet with anything in it, each cell as it reads, and a sheet written with every cell as text. A workbook is a zip of
 * small XML files: read stored or deflated, written stored.
 *
 * What Excel makes of words that look like something else is read back as they were: a formula it couldn't work out
 * (*+V=Input Enable=Common*, *#NAME?*) as what was typed, and a month and year or a day and month it made of *1-31* as that.
 */
const LE = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);

// --- Deflate, read only (RFC 1951) ---------------------------------------------------------------------------------

const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LEN_MORE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DIST_MORE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
interface Huff { counts: Uint16Array; symbols: Uint16Array }
function huff(lengths: ArrayLike<number>): Huff {
  const counts = new Uint16Array(16);
  for (let i = 0; i < lengths.length; i++) counts[lengths[i]!]!++;
  counts[0] = 0;
  const at = new Uint16Array(16);
  for (let i = 1; i < 16; i++) at[i] = at[i - 1]! + counts[i - 1]!;
  const symbols = new Uint16Array(lengths.length);
  for (let i = 0; i < lengths.length; i++) if (lengths[i]) symbols[at[lengths[i]!]!++] = i;
  return { counts, symbols };
}
/** What's deflated, made whole again; `size` is how big it says it is. */
export function inflate(src: Uint8Array, size: number): Uint8Array {
  let out = new Uint8Array(Math.max(64, size));
  let n = 0;
  let pos = 0;
  let bit = 0;
  let held = 0;
  const bits = (k: number): number => {
    while (held < k) {
      if (pos >= src.length) throw new Error("It ends too soon");
      bit |= src[pos++]! << held;
      held += 8;
    }
    const v = bit & ((1 << k) - 1);
    bit >>>= k;
    held -= k;
    return v;
  };
  const code = (h: Huff): number => {
    let c = 0;
    let first = 0;
    let index = 0;
    for (let len = 1; len < 16; len++) {
      c |= bits(1);
      const count = h.counts[len]!;
      if (c - count < first) return h.symbols[index + (c - first)]!;
      index += count;
      first = (first + count) << 1;
      c <<= 1;
    }
    throw new Error("It can't be read");
  };
  const put = (b: number) => {
    if (n === out.length) { const more = new Uint8Array(out.length * 2); more.set(out); out = more; }
    out[n++] = b;
  };
  const fixedLen = huff(Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)));
  const fixedDist = huff(new Array(30).fill(5));
  for (let last = false; !last; ) {
    last = bits(1) === 1;
    const type = bits(2);
    if (type === 0) {
      bit = 0;
      held = 0;
      const len = src[pos]! | (src[pos + 1]! << 8);
      pos += 4;
      for (let i = 0; i < len; i++) put(src[pos++]!);
      continue;
    }
    if (type === 3) throw new Error("It can't be read");
    let [lens, dists] = [fixedLen, fixedDist];
    if (type === 2) {
      const [nl, nd, nc] = [bits(5) + 257, bits(5) + 1, bits(4) + 4];
      const cl = new Uint8Array(19);
      const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
      for (let i = 0; i < nc; i++) cl[ORDER[i]!] = bits(3);
      const h = huff(cl);
      const all = new Uint8Array(nl + nd);
      for (let i = 0; i < nl + nd; ) {
        const s = code(h);
        if (s < 16) all[i++] = s;
        else {
          const v = s === 16 ? all[i - 1]! : 0;
          for (let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k > 0; k--) all[i++] = v;
        }
      }
      [lens, dists] = [huff(all.subarray(0, nl)), huff(all.subarray(nl))];
    }
    for (;;) {
      const s = code(lens);
      if (s === 256) break;
      if (s < 256) { put(s); continue; }
      const len = LEN_BASE[s - 257]! + bits(LEN_MORE[s - 257]!);
      const d = code(dists);
      const back = DIST_BASE[d]! + bits(DIST_MORE[d]!);
      for (let i = 0; i < len; i++) put(out[n - back]!);
    }
  }
  return out.subarray(0, n);
}

// --- The zip -------------------------------------------------------------------------------------------------------

/** The files in a zip, by name, read as they're asked for. */
function unzip(b: Uint8Array): Map<string, () => string> {
  const v = LE(b);
  let end = b.length - 22;
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("That isn't an Excel workbook");
  const out = new Map<string, () => string>();
  let at = v.getUint32(end + 16, true);
  for (let i = v.getUint16(end + 10, true); i > 0; i--) {
    const [how, packed, size, nameLen, moreLen, noteLen, from] = [v.getUint16(at + 10, true), v.getUint32(at + 20, true), v.getUint32(at + 24, true), v.getUint16(at + 28, true), v.getUint16(at + 30, true), v.getUint16(at + 32, true), v.getUint32(at + 42, true)];
    const name = new TextDecoder().decode(b.subarray(at + 46, at + 46 + nameLen));
    out.set(name.replace(/^\//, ""), () => {
      const start = from + 30 + v.getUint16(from + 26, true) + v.getUint16(from + 28, true);
      const data = b.subarray(start, start + packed);
      return new TextDecoder().decode(how === 0 ? data : inflate(data, size));
    });
    at += 46 + nameLen + moreLen + noteLen;
  }
  return out;
}
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b: Uint8Array): number => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** Files put in a zip as they are. */
function zip(files: [string, string][]): Uint8Array {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const list: Uint8Array[] = [];
  let at = 0;
  for (const [name, text] of files) {
    const [n, d] = [enc.encode(name), enc.encode(text)];
    const head = new Uint8Array(30 + n.length);
    const h = LE(head);
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x5c21, true);
    h.setUint32(14, crc(d), true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    head.set(n, 30);
    const dir = new Uint8Array(46 + n.length);
    const r = LE(dir);
    r.setUint32(0, 0x02014b50, true); r.setUint16(4, 20, true); r.setUint16(6, 20, true); r.setUint16(8, 0x800, true); r.setUint16(14, 0x5c21, true);
    r.setUint32(16, crc(d), true); r.setUint32(20, d.length, true); r.setUint32(24, d.length, true); r.setUint16(28, n.length, true); r.setUint32(42, at, true);
    dir.set(n, 46);
    parts.push(head, d);
    list.push(dir);
    at += head.length + d.length;
  }
  const end = new Uint8Array(22);
  const e = LE(end);
  const size = list.reduce((a, x) => a + x.length, 0);
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  const all = [...parts, ...list, end];
  const out = new Uint8Array(all.reduce((a, x) => a + x.length, 0));
  let o = 0;
  for (const x of all) { out.set(x, o); o += x.length; }
  return out;
}

// --- The sheet -----------------------------------------------------------------------------------------------------

const plain = (t: string) => t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d))).replace(/_x([0-9A-F]{4})_/g, (_, h: string) => String.fromCharCode(parseInt(h, 16))).replace(/&amp;/g, "&");
/** The words in a cell or a shared string: its runs together, never the reading over them. */
const wordsIn = (xml: string) => [...xml.replace(/<rPh[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => plain(m[1]!)).join("");
const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
const colOf = (ref: string) => [...ref.replace(/\d+$/, "")].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
/** Whether a number's format is a date's, and which way it was typed: *mmm-yy* (17), *d-mmm* (16), any other. */
function dateFormats(styles: string): (string | undefined)[] {
  const own = new Map([...styles.matchAll(/<numFmt\s[^>]*>/g)].map((m) => [attr(m[0], "numFmtId")!, plain(attr(m[0], "formatCode") ?? "").replace(/\[[^\]]*\]|"[^"]*"|\\./g, "")]));
  const xfs = /<cellXfs[\s\S]*?<\/cellXfs>/.exec(styles)?.[0] ?? "";
  return [...xfs.matchAll(/<xf\s[^>]*>/g)].map((m) => {
    const id = attr(m[0], "numFmtId") ?? "0";
    const code = own.get(id) ?? "";
    if (id === "17" || /^m+-y+$/i.test(code)) return "m-y";
    if (id === "16" || /^d+-m+$/i.test(code)) return "d-m";
    return (Number(id) >= 14 && Number(id) <= 22) || /[dy]/i.test(code) ? "date" : undefined;
  });
}
/** A day as Excel counts them, as it was typed: *1-31*, or *2031-01-31* where it was a date. */
function dayAs(serial: number, how: string): string {
  const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86400000);
  const [y, m, day] = [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()];
  const two = (n: number) => String(n).padStart(2, "0");
  return how === "m-y" ? `${m}-${String(y).slice(-2)}` : how === "d-m" ? `${day}-${m}` : `${y}-${two(m)}-${two(day)}`;
}

export const isXlsx = (b: Uint8Array): boolean => b.length > 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4;

/** A workbook's rows: its first sheet with anything on it, each row as long as the longest, each cell as it reads. */
export function readXlsx(b: Uint8Array): string[][] {
  const files = unzip(b);
  const get = (n: string) => files.get(n)?.() ?? "";
  const book = get("xl/workbook.xml");
  if (!book) throw new Error("That isn't an Excel workbook");
  const rels = new Map([...get("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\s[^>]*>/g)].map((m) => [attr(m[0], "Id")!, attr(m[0], "Target")!]));
  const shared = [...get("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>|<si\/>/g)].map((m) => wordsIn(m[1] ?? ""));
  const dates = dateFormats(get("xl/styles.xml"));
  const old = /<workbookPr[^>]*date1904="(1|true)"/.test(book) ? 1462 : 0;
  for (const s of book.matchAll(/<sheet\s[^>]*>/g)) {
    if (/state="(hidden|veryHidden)"/.test(s[0])) continue;
    const target = rels.get(attr(s[0], "r:id") ?? "") ?? "";
    const xml = get(target.startsWith("/") ? target.slice(1) : `xl/${target}`);
    const rows: string[][] = [];
    let next = 0;
    for (const r of xml.matchAll(/<row(\s[^>]*)?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const at = Number(attr(r[1] ?? "", "r") ?? next + 1) - 1;
      next = at + 1;
      const row: string[] = [];
      let c = 0;
      for (const m of (r[2] ?? "").matchAll(/<c(\s[^>]*)?(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = attr(m[1] ?? "", "r");
        if (ref) c = colOf(ref);
        const [type, inner] = [attr(m[1] ?? "", "t") ?? "n", m[2] ?? ""];
        const value = plain(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/.exec(inner)?.[1] ?? "");
        const formula = plain(/<f(?:\s[^>]*)?>([\s\S]*?)<\/f>/.exec(inner)?.[1] ?? "");
        const how = dates[Number(attr(m[1] ?? "", "s") ?? 0)];
        row[c++] = type === "s" ? (shared[Number(value)] ?? "") : type === "inlineStr" ? wordsIn(inner) : type === "b" ? (value === "1" ? "Yes" : "No") : type === "e" ? formula.replace(/_xlfn\.(_xlws\.)?/g, "") : type === "n" && value && how ? dayAs(Number(value) + old, how) : value;
      }
      while (rows.length < at) rows.push([]);
      rows[at] = Array.from(row, (x) => (x ?? "").replace(/\r?\n/g, " ").trim());
    }
    if (!rows.some((r) => r.some(Boolean))) continue;
    const wide = Math.max(...rows.map((r) => r.length));
    return rows.map((r) => Array.from({ length: wide }, (_, i) => r[i] ?? ""));
  }
  return [];
}

/** A sheet to write: its name, its rows, the first its headings, and what a column's cells can be picked from. */
export interface XSheet {
  name: string;
  /** Words go in as they're written, so *+24V* is no formula and *1-31* no date; a number goes in as one, to be added up. */
  rows: (string | number)[][];
  /** Its headings' row, counted from 0, where they aren't the first (a test sheet's, under its own head); -1, none. */
  heads?: number;
  /** Each column's width, in characters; its choices, a drop-down in Excel. */
  cols?: { w?: number; list?: string[] }[];
}
/** One whose every cell is words, as Equipment's and Network's are: what's read back. */
export type WordSheet = XSheet & { rows: string[][] };
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
const colName = (i: number): string => (i >= 26 ? colName(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));
/** A workbook of sheets, their headings bold and kept in sight, with a filter on each. */
export function writeXlsx(sheets: XSheet[]): Uint8Array {
  const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const sheet = (s: XSheet) => {
    const wide = Math.max(1, ...s.rows.map((r) => r.length));
    const width = (i: number) => s.cols?.[i]?.w ?? Math.min(60, Math.max(8, ...s.rows.map((r) => String(r[i] ?? "").length)) + 3);
    const heads = s.heads ?? 0;
    const cell = (t: string | number, x: number, y: number) =>
      typeof t === "number" ? `<c r="${colName(x)}${y + 1}" s="0"><v>${t}</v></c>` : t ? `<c r="${colName(x)}${y + 1}" s="${y === heads ? 2 : 1}" t="inlineStr"><is><t xml:space="preserve">${esc(t)}</t></is></c>` : "";
    const cells = s.rows.map((r, y) => `<row r="${y + 1}">${r.map((t, x) => cell(t, x, y)).join("")}</row>`).join("");
    const held = heads < 0 ? "" : `<pane ySplit="${heads + 1}" topLeftCell="A${heads + 2}" activePane="bottomLeft" state="frozen"/>`;
    const filter = heads < 0 ? "" : `<autoFilter ref="A${heads + 1}:${colName(wide - 1)}${Math.max(heads + 1, s.rows.length)}"/>`;
    const lists = (s.cols ?? []).flatMap((c, i) => {
      const list = `"${(c.list ?? []).join(",")}"`;
      return c.list?.length && list.length <= 257 && !c.list.some((x) => x.includes(",")) ? [`<dataValidation type="list" allowBlank="1" errorStyle="information" sqref="${colName(i)}2:${colName(i)}5000"><formula1>${esc(list)}</formula1></dataValidation>`] : [];
    });
    return `${HEAD}<worksheet ${NS}><sheetViews><sheetView workbookViewId="0">${held}</sheetView></sheetViews><cols>${Array.from({ length: wide }, (_, i) => `<col min="${i + 1}" max="${i + 1}" width="${width(i)}" style="1" customWidth="1"/>`).join("")}</cols><sheetData>${cells}</sheetData>${filter}${lists.length ? `<dataValidations count="${lists.length}">${lists.join("")}</dataValidations>` : ""}</worksheet>`;
  };
  const styles = `${HEAD}<styleSheet ${NS}><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="49" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  return zip([
    ["[Content_Types].xml", `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${HEAD}<workbook ${NS} xmlns:r="${REL}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name.replace(/[\\/?*[\]:]/g, " ").slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", styles],
    ...sheets.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheet(s)]),
  ]);
}

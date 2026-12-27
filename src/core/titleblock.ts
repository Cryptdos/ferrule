/**
 * Title block (DESIGN.md §4a). A simple block along the bottom of the
 * sheet, filled from project data; only the sheet title and number come
 * from the page. Laid out in millimetres, relative to the block's top-left.
 */
import { sheetCount } from "./panel";
import { TITLE_BLOCK_MM } from "./geometry";
import { REVISION_STATUSES, type Page, type Project, type RevisionStatus } from "./model";
import { resolveFields } from "./fields";
import { textWidth } from "./textwidth";

interface TitleCell {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  value: string;
  /** Larger text for the main fields. */
  big?: boolean;
}

interface TitleBlock {
  w: number;
  h: number;
  logo: { x: number; y: number; w: number; h: number };
  cells: TitleCell[];
  /**
   * The drawing's status as dots (v0.9 E377, mock-up n12-status-dots, in place of v0.7 E31's band): a column of the five
   * statuses, a dot each, the latest revision's filled, and at each one's right the issues that went out at it.
   */
  status: { x: number; w: number; dots: { status: RevisionStatus; filled: boolean; issues: string }[] };
  revisions: {
    x: number;
    y: number;
    w: number;
    /** The row of its columns' names along its top. */
    headH: number;
    rowH: number;
    cols: { label: string; w: number }[];
    rows: string[][];
    /** Each row's description as printed: at 1.8 mm, squeezed by a fifth at most (`squeeze`), else cut at a word with *…*. */
    desc: { text: string; squeeze?: number; cut: boolean }[];
  };
}

/** How many revisions fit in the table; older ones drop off the top (five since v0.9 E377). */
export const REVISION_ROWS = 5;
/** A description's text size in the title block (v0.9 E377): the block's label size, always. */
export const DESC_MM = 1.8;
/** The *Description* column's width, and the room its text has, mm. */
const DESC_W = 28;
const DESC_ROOM = DESC_W - 1.6;

/**
 * Issues as a status's dot lists them (v0.9 E377): issues next to each other in the list at that status a run, *C–F*,
 * by the list's order, not the alphabet; one that comes back to it later after a comma.
 */
export function issueRuns(revs: readonly { rev: string; status: string }[], status: string): string {
  const out: string[] = [];
  let run: string[] = [];
  const flush = () => {
    // Two side by side read as two (*A, B*, as the mock-up has them); three or more a run (*C–F*).
    if (run.length) out.push(run.length < 3 ? run.join(", ") : `${run[0]}–${run[run.length - 1]}`);
    run = [];
  };
  for (const r of revs) {
    if (r.status === status) run.push(r.rev);
    else flush();
  }
  flush();
  return out.join(", ");
}

/** A description as the title block prints it (v0.9 E377): squeezed by a fifth at most, else cut at a word with *…*. */
export function fitDescription(text: string, room = DESC_ROOM, size = DESC_MM): { text: string; squeeze?: number; cut: boolean } {
  const t = text.trim();
  const w = textWidth(t, size);
  if (w <= room) return { text: t, cut: false };
  if (w <= room * 1.25) return { text: t, squeeze: room, cut: false };
  const words = t.split(/\s+/);
  for (let n = words.length - 1; n > 0; n--) {
    const s = `${words.slice(0, n).join(" ")}…`;
    if (textWidth(s, size) <= room * 1.25) return { text: s, ...(textWidth(s, size) > room ? { squeeze: room } : {}), cut: true };
  }
  return { text: `${words[0]!.slice(0, Math.max(1, Math.floor((room * 1.25) / (size * 0.5)) - 1))}…`, squeeze: room, cut: true };
}

/** The revisions whose description the title block cuts (v0.9 E377, Check's CK-144): those in its table. */
export const cutDescriptions = (project: Project): string[] =>
  project.revisions.slice(-REVISION_ROWS).filter((r) => fitDescription(r.description).cut).map((r) => r.rev);

/**
 * `opts` for a page that isn't a sheet of the set (v0.8 E311: the label plates export's foot): its *Sheet* figure as
 * given, and words after the drawing ref. (*label plates*).
 */
export function titleBlock(project: Project, page: Page, opts: { sheet?: string; refSuffix?: string } = {}): TitleBlock {
  const { w, h } = TITLE_BLOCK_MM;
  const info = project.project;
  const logoW = 40;
  // *Project* 80 mm, its 30 to the Status column (v0.9 E377).
  const projW = 80;
  const sheetW = 72;
  const statusW = 30;
  const revW = w - logoW - projW - sheetW - statusW;
  const third = h / 3;
  const sx = logoW + projW;
  const half = sheetW / 2;
  // A sheet printed alone (the network diagram's own PDF, v0.8 E294) is numbered among those printed with it: a page a
  // part since v0.8 E325, *2 of 2*.
  const alone = page.alone ? project.pages.filter((p) => p.alone) : [];
  const sheetNo = opts.sheet ?? (page.alone ? `${alone.indexOf(page) + 1} of ${alone.length}` : `${page.number} of ${sheetCount(project)}`);
  const drawn = [info.drawnBy, info.drawnDate].filter(Boolean).join("  ");
  const checked = [info.checkedBy, info.checkedDate].filter(Boolean).join("  ");

  const cells: TitleCell[] = [
    { x: logoW, y: 0, w: projW, h: third, label: "Project", value: info.title, big: true },
    { x: logoW, y: third, w: projW, h: third, label: "Panel", value: info.panelName, big: true },
    { x: logoW, y: 2 * third, w: projW, h: third, label: "Sheet title", value: resolveFields(page.title, project, { page }), big: true },
    // Sheet, Job no. and Checked in three equal cells; Drawing ref. and Drawn in two; Client
    // across the whole width (v0.5 A1, ruled 27 Nov 2026).
    { x: sx, y: 0, w: sheetW / 3, h: third, label: "Sheet", value: sheetNo },
    { x: sx + sheetW / 3, y: 0, w: sheetW / 3, h: third, label: "Job no.", value: info.jobNo },
    { x: sx + (2 * sheetW) / 3, y: 0, w: sheetW / 3, h: third, label: "Checked", value: checked },
    { x: sx, y: third, w: half, h: third, label: "Drawing ref.", value: opts.refSuffix ? [info.drawingNo, opts.refSuffix].filter(Boolean).join(" ") : info.drawingNo },
    { x: sx + half, y: third, w: half, h: third, label: "Drawn", value: drawn },
    { x: sx, y: 2 * third, w: sheetW, h: third, label: "Client", value: info.client },
  ];

  // Each row: issue, date, drawn and its description (v0.9 E377); its status is its dot's.
  const shown = project.revisions.slice(-REVISION_ROWS);
  const rows = shown.map((r) => [r.rev, r.date, r.drawnBy, r.description]);
  const rowH = 3.6;
  const latest = project.revisions[project.revisions.length - 1]?.status;
  return {
    w,
    h,
    logo: { x: 0, y: 0, w: logoW, h },
    cells,
    status: {
      x: logoW + projW + sheetW,
      w: statusW,
      dots: REVISION_STATUSES.map((s) => ({ status: s, filled: s === latest, issues: issueRuns(project.revisions, s) })),
    },
    revisions: {
      x: logoW + projW + sheetW + statusW,
      y: 0,
      w: revW,
      headH: h - REVISION_ROWS * rowH,
      rowH,
      cols: [
        { label: "Issue", w: 6 },
        { label: "Date", w: 14 },
        { label: "Drawn", w: 7 },
        { label: "Description", w: revW - 27 },
      ],
      rows,
      desc: shown.map((r) => fitDescription(r.description)),
    },
  };
}

/** SVG path of a revision cloud round a rectangle (grid units): a run of outward arcs. */
export function cloudPath([x, y, w, h]: [number, number, number, number], bump = 1.6): string {
  const nx = Math.max(1, Math.round(w / bump));
  const ny = Math.max(1, Math.round(h / bump));
  const sx = w / nx;
  const sy = h / ny;
  const r = (s: number) => (s / 2) * 1.15;
  let d = `M ${x} ${y}`;
  for (let i = 1; i <= nx; i++) d += ` A ${r(sx)} ${r(sx)} 0 0 1 ${x + i * sx} ${y}`;
  for (let i = 1; i <= ny; i++) d += ` A ${r(sy)} ${r(sy)} 0 0 1 ${x + w} ${y + i * sy}`;
  for (let i = nx - 1; i >= 0; i--) d += ` A ${r(sx)} ${r(sx)} 0 0 1 ${x + i * sx} ${y + h}`;
  for (let i = ny - 1; i >= 0; i--) d += ` A ${r(sy)} ${r(sy)} 0 0 1 ${x} ${y + i * sy}`;
  return d + " Z";
}

/** Where an export's head ends, its rule (v0.8 E385): its content starts under it. */
export const EXPORT_HEAD_H = 24;

/**
 * *Initial when done* in a build pack page's head (v0.9 E578, ruled 27 Dec 2026, 08:43, turning round v0.9 E252's
 * *Tick when done* at a step's foot and v0.9 E346's *Initials* beside it): its top right corner, right of the set's
 * details, its words, its box and under it *All steps completed as stated*; no tick box. Its width and its box, mm.
 */
export const EXPORT_INITIAL = { w: 36, box: { w: 30, h: 8 } } as const;
/** The head's logo where the project has one (v0.9 E174), mm. */
export const EXPORT_LOGO = { w: 40, h: 14 } as const;
/** The head's text sizes: its title's most and least (it shrinks to stay clear of the details, v0.9 E578), its details' labels. */
export const EXPORT_HEAD_T = { title: 5, least: 3.6, label: 2.2 } as const;

/**
 * Where an export head's parts go (v0.8 E385, v0.9 E107, E174, E578), mm: its details in two columns, `rows` deep, at the
 * right (each column `col` wide, its values `valueW`, from `right`), its logo right of them, the *Initial when done* box
 * right of all (`initial`); `labelsAt` where its first column's labels end; `title` its title's size, as large as 5 mm
 * where it clears the details, smaller down to 3.6 where it's long.
 */
export function exportHeadPlace(width: number, opts: { logo: boolean; initial: boolean; title: string; labels: readonly string[]; rows: number }): { col: number; valueW: number; right: number; logoX: number; initialX: number; labelsAt: number; title: number } {
  const initial = opts.initial ? EXPORT_INITIAL.w + 3 : 0;
  // Narrower columns where the initial box takes the corner, so a long title still clears them.
  const col = opts.initial ? 52 : opts.logo ? 54 : 62;
  const valueW = opts.initial ? 31 : opts.logo ? 33 : 40;
  const right = width - 10 - initial - (opts.logo ? EXPORT_LOGO.w + 4 : 0);
  const labelsAt = right - 2 * col + (col - valueW) - 2;
  const widest = Math.max(0, ...opts.labels.slice(0, opts.rows).map((l) => textWidth(l, EXPORT_HEAD_T.label)));
  const room = labelsAt - widest - 4 - 10;
  const title = Math.max(EXPORT_HEAD_T.least, Math.min(EXPORT_HEAD_T.title, room / Math.max(0.1, textWidth(opts.title, 1))));
  return { col, valueW, right, logoX: width - 10 - initial - EXPORT_LOGO.w, initialX: width - 10 - EXPORT_INITIAL.w, labelsAt, title };
}

/** A date as the set's are written: day, month, year (*14/12/2026*). */
export const exportDate = (d: Date): string => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;

/**
 * The set's details in the head of an export that isn't the drawing set (v0.8 E385, in place of E311's title block
 * at its foot): *Project*, *Date exported*, *Panel*, *Client*, *Revision* (the latest issue), a line each, an empty
 * one left out.
 */
export function exportDetails(project: Project, date: Date): { label: string; value: string }[] {
  const info = project.project;
  const rev = project.revisions[project.revisions.length - 1]?.rev ?? "";
  return [
    { label: "Project", value: info.title },
    { label: "Date exported", value: exportDate(date) },
    { label: "Panel", value: info.panelName },
    { label: "Client", value: info.client },
    { label: "Revision", value: rev },
    // The project's serial number on every print-out (v0.9 E38, the answer to v0.8 E385's call).
    { label: "Serial no.", value: info.serialNo },
  ]
    .map((l) => ({ ...l, value: (l.value ?? "").trim() }))
    .filter((l) => l.value);
}

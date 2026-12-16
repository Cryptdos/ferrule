/**
 * Title block (DESIGN.md §4a). A simple block along the bottom of the
 * sheet, filled from project data; only the sheet title and number come
 * from the page. Laid out in millimetres, relative to the block's top-left.
 */
import { sheetCount } from "./panel";
import { TITLE_BLOCK_MM } from "./geometry";
import type { Page, Project } from "./model";
import { resolveFields } from "./fields";

export interface TitleCell {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  value: string;
  /** Larger text for the main fields. */
  big?: boolean;
}

export interface TitleBlock {
  w: number;
  h: number;
  logo: { x: number; y: number; w: number; h: number };
  cells: TitleCell[];
  revisions: {
    x: number;
    y: number;
    w: number;
    /** The band along its top with the latest revision's status (v0.7 E31), and the rows under it. */
    statusH: number;
    status: string;
    rowH: number;
    cols: { label: string; w: number }[];
    rows: string[][];
  };
}

/** How many revisions fit in the table; older ones drop off the top. */
export const REVISION_ROWS = 4;

/**
 * `opts` for a page that isn't a sheet of the set (v0.8 E311: the label plates export's foot): its *Sheet* figure as
 * given, and words after the drawing ref. (*label plates*).
 */
export function titleBlock(project: Project, page: Page, opts: { sheet?: string; refSuffix?: string } = {}): TitleBlock {
  const { w, h } = TITLE_BLOCK_MM;
  const info = project.project;
  const logoW = 40;
  const projW = 110;
  const sheetW = 72;
  const revW = w - logoW - projW - sheetW;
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

  // Each row: issue, date, drawn and its own status (v0.7 E31). The latest's status is
  // printed large in a band along the top, in place of a row of column labels.
  const rows = project.revisions.slice(-REVISION_ROWS).map((r) => [r.rev, r.date, r.drawnBy, r.status]);
  const statusH = 5;
  return {
    w,
    h,
    logo: { x: 0, y: 0, w: logoW, h },
    cells,
    revisions: {
      x: logoW + projW + sheetW,
      y: 0,
      w: revW,
      statusH,
      status: project.revisions[project.revisions.length - 1]?.status ?? "",
      rowH: (h - statusH) / REVISION_ROWS,
      cols: [
        { label: "Issue", w: 7 },
        { label: "Date", w: 15 },
        { label: "Drawn", w: 10 },
        { label: "Status", w: revW - 32 },
      ],
      rows,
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

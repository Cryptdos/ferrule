/**
 * Test sheets (v0.7 E35): the inspection and test of a built panel, made from
 * what the project already holds, printed and filled in by hand. Each sheet
 * has the same head and the same last three columns, left empty: Pass / Fail,
 * Value, Remarks. Nothing a tester writes is kept: recording results is the
 * Test workbench's (v0.8). Rows are in the order they'd be worked through.
 */
import type { Project } from "./model";
import { ROLE_NAMES, SUPPLY_SYSTEMS } from "./model";
import { billOfMaterials, endName, pointsSchedule } from "./schedules";
import { railFedTests } from "./conductors";
import { colourText } from "./wirecolours";
import { address } from "./xref";
import { conductorsOf } from "./ops";
import { columnOf } from "./geometry";
import { isBar } from "./symbols";
import { isEarthWire, legWire } from "./wires";
import { lineSize } from "./wiresizes";
import { displayTag } from "./tags";
import { functionRows } from "./logicsheet";
import type { XSheet } from "./xlsx";

/** The columns every sheet ends with, left empty to fill in. */
export const RESULT_COLUMNS = ["Pass / Fail", "Value", "Remarks"];

interface TestSheet {
  key: "inspection" | "wires" | "insulation" | "supplies" | "io" | "functions" | "signoff";
  title: string;
  /** What each row is for, in a line. */
  about: string;
  /** Its own columns; the result columns follow (not on Sign-off). */
  columns: string[];
  rows: string[][];
  /** Sign-off has no result columns. */
  results: boolean;
}

/** The head every sheet has: project, panel, drawing reference, and the issue and status tested against (E31). */
export function testHead(project: Project): { label: string; value: string }[] {
  const rev = project.revisions[project.revisions.length - 1];
  return [
    { label: "Project", value: project.project.title },
    { label: "Panel", value: project.project.panelName },
    { label: "Drawing ref.", value: project.project.drawingNo },
    { label: "Issue tested", value: rev ? [rev.rev, rev.status].filter(Boolean).join(", ") : "" },
  ];
}

/** Sheet numbers as runs: 9 to 20, 23, 25 to 36. */
const runs = (ns: number[]) => {
  const out: string[] = [];
  for (let i = 0; i < ns.length; ) {
    let j = i;
    while (j + 1 < ns.length && ns[j + 1] === ns[j]! + 1) j++;
    out.push(j - i >= 2 ? `${ns[i]} to ${ns[j]}` : ns.slice(i, j + 1).join(", "));
    i = j + 1;
  }
  return out.join(", ");
};

const numbered = (rows: string[][]) => rows.map((r, i) => [String(i + 1), ...r]);

function inspection(project: Project): TestSheet {
  const general = project.inspectionChecks.map((c) => [c, "General"]);
  // Each device on the layout: present, in place, labelled.
  const devices = billOfMaterials(project)
    .filter((r) => !/rail|trunking/i.test(r.unit) && r.unit !== "m")
    .map((r) => [`${r.item}${r.tags ? ` (${r.tags})` : ""}${r.quantity > 1 ? ` × ${r.quantity}` : ""}: present, in place, labelled`, r.sheet ? r.sheet : ""]);
  return { key: "inspection", title: "Inspection", about: "Each general check, then each device on the layout", columns: ["No.", "Check", "Where"], rows: numbered([...general, ...devices]), results: true };
}

/** An earth wire's *Wire* on the wire check (v0.9 E609, E605): it has no number, and so no marker. */
export const EARTH_WIRE = "Earth, no marker";

function wires(project: Project): TestSheet {
  const rows: { sheet: number; y: number; x: number; row: string[] }[] = [];
  for (const page of project.pages) {
    if (page.ga) continue;
    const byId = new Map(page.elements.map((e) => [e.id, e]));
    for (const seg of page.segments) {
      const c = project.conductors.find((x) => x.id === seg.conductor);
      const a = byId.get(seg.from[0]);
      const b = byId.get(seg.to[0]);
      const end = (el: typeof a, t: string) => (el?.symbol === "link" ? `link end ${displayTag(el, project) || ""}`.trim() : endName(project, el, t));
      const p = seg.points[0] ?? [0, 0];
      rows.push({
        sheet: page.number,
        y: p[1],
        x: p[0],
        // An earth wire (v0.9 E609, E605's kept): green-yellow, by itself, with no number and no marker to look for.
        row: [isEarthWire(project, page, seg) ? EARTH_WIRE : (c?.number ?? ""), end(a, seg.from[1]), end(b, seg.to[1]), colourText(seg.colour), c ? legWire(project, page, seg).size : "", `${page.number}-${columnOf(p[0])}`],
      });
    }
  }
  // A lamp's test terminal fed from a rail by name (v0.8 E142): its wire, from the lamp to the rail's conductor.
  for (const f of railFedTests(project)) {
    const rail = [f.dist.name, f.dist.tag].filter((x) => x !== undefined && x !== "").join(" ");
    rows.push({
      sheet: f.page.number,
      y: f.el.pos[1],
      x: f.el.pos[0],
      row: [f.dist.tag === undefined ? "" : String(f.dist.tag), endName(project, f.el, "LT"), rail, colourText(f.dist.colour), lineSize(project, f.dist).size, `${f.page.number}-${columnOf(f.el.pos[0])}`],
    });
  }
  rows.sort((p, q) => p.sheet - q.sheet || p.y - q.y || p.x - q.x);
  return { key: "wires", title: "Wire check", about: "Each wire, end to end", columns: ["No.", "Wire", "From", "To", "Colour", "Size (mm²)", "Sheet-col"], rows: numbered(rows.map((r) => r.row)), results: true };
}

function insulation(project: Project): TestSheet {
  const rows: string[][] = [];
  // Each supply's lines to earth, at a test voltage written on the sheet.
  for (const s of project.supplies) {
    const sys = s.system;
    const feeds = conductorsOf(project, s.id).filter((d) => !["neutral", "dc0", "m", "dc-"].includes(d.role));
    for (const d of feeds) rows.push([`Insulation resistance: ${s.name} ${d.name} to earth`, "____ V"]);
    if (sys === "1ph" || sys === "3ph-n") {
      const n = conductorsOf(project, s.id).find((d) => d.role === "neutral");
      if (n) rows.push([`Insulation resistance: ${s.name} ${n.name} to earth`, "____ V"]);
    }
  }
  // Protective conductor continuity from the main earth to each door, gland plate and the backplate.
  const doors = project.pages.filter((p) => p.ga && /door/i.test(p.title)).length || 1;
  for (let i = 1; i <= doors; i++) rows.push([`Protective conductor continuity: main earth to door${doors > 1 ? ` ${i}` : ""}`, ""]);
  rows.push(["Protective conductor continuity: main earth to gland plate", ""], ["Protective conductor continuity: main earth to backplate", ""]);
  // Each cable screen.
  for (const page of project.pages)
    for (const el of page.elements.filter((e) => e.symbol === "screen").sort((a, b) => a.pos[0] - b.pos[0]))
      rows.push([`Screen continuity: ${el.label || "cable screen"} at ${address(page, el.pos)}`, ""]);
  return { key: "insulation", title: "Insulation and earth", about: "Each reading, with the test voltage, instrument and its calibration", columns: ["No.", "Test", "Test voltage", "Instrument", "Calibration ref."], rows: numbered(rows.map((r) => [...r, "", ""])), results: true };
}

function supplies(project: Project): TestSheet {
  const rows: string[][] = [];
  for (const s of project.supplies) {
    const sys = SUPPLY_SYSTEMS.find((x) => x.value === s.system)!;
    const ds = conductorsOf(project, s.id);
    const name = (role: string) => ds.find((d) => d.role === role)?.name ?? ROLE_NAMES[role as keyof typeof ROLE_NAMES];
    const gives = s.voltage ? `${s.voltage} V ${sys.ac ? "AC" : "DC"}` : "";
    const pairs: [string, string, string][] =
      sys.value === "1ph"
        ? [[name("line"), name("neutral"), gives]]
        : sys.value === "3ph" || sys.value === "3ph-n"
          ? [
              [name("l1"), name("l2"), gives],
              [name("l2"), name("l3"), gives],
              [name("l3"), name("l1"), gives],
              ...(sys.value === "3ph-n" && s.voltage ? (["l1", "l2", "l3"] as const).map((l): [string, string, string] => [name(l), name("neutral"), `${Math.round(s.voltage / Math.sqrt(3))} V AC`]) : []),
            ]
          : sys.value === "dc-split"
            ? [
                [name("dc+"), name("m"), gives],
                [name("m"), name("dc-"), gives],
              ]
            : [[name("dc+"), name("dc0"), gives]];
    // Where it's measured: the sheets its blocks and rails are on.
    const ids = new Set(ds.map((d) => d.id));
    const sheets = project.pages.filter((p) => p.elements.some((e) => isBar(e) && ids.has(String(e.params.dist)))).map((p) => p.number);
    for (const [a, b, v] of pairs) rows.push([s.name, v, `${a} to ${b}`, sheets.length ? `${sheets.length === 1 ? "sheet" : "sheets"} ${runs(sheets)}` : ""]);
  }
  return { key: "supplies", title: "Supplies", about: "Each supply: what it should give, and where it's measured", columns: ["No.", "Supply", "Should give", "Measure", "Where"], rows: numbered(rows), results: true };
}

function io(project: Project): TestSheet {
  const rows = pointsSchedule(project)
    // Points to the controller's channels; a panel-only point is tested by what it does (Functions).
    .filter((r) => r.point && r.type && r.goesTo !== "panel only")
    .map((r) => {
      const what = `${r.tag} ${r.point}`;
      // Power and a network have no channel, and aren't driven across a range (v0.9 E886).
      if (r.type === "PWR") return [r.tag, r.point, r.type, r.signal, "", `With its supply on, measure ${what} at its terminals`, `${/\d/.test(r.signal) ? r.signal.replace(/ (in|out|in\/out)$/, "") : "Its voltage"}; dead with it off`];
      if (r.type === "COMMS") return [r.tag, r.point, r.type, r.signal, "", `Ask for ${what} on its network`, "It answers"];
      const [ch, its, Its] = r.channel ? [`${r.module} ${r.channel}`, `${r.module} ${r.channel}`, `${r.module} ${r.channel}`] : ["not allocated yet", "its channel", "Its channel"];
      const [doIt, see] =
        r.type === "DI"
          ? [`Operate ${what} at the plant (or close its terminals)`, `${Its} on; off when released`]
          : r.type === "AI"
            ? [`Vary ${what}'s signal${r.signal ? ` (${r.signal})` : ""} at the plant`, `${Its} reads it across its range`]
            : r.type === "DO"
              ? [`Switch ${its} on`, `${what} operates; off when switched off`]
              : [`Drive ${its} across its range`, `${what} follows`];
      return [r.tag, r.point, r.type, r.signal, ch, doIt, see];
    });
  return { key: "io", title: "IO check", about: "Each point: what to do at the plant's terminals, what to see at its channel", columns: ["No.", "Tag", "Point", "IO type", "Signal", "Channel", "Do", "See"], rows: numbered(rows), results: true };
}

/** Read off the drawing's wiring (v0.9 E867): what's tested is what's drawn, and nobody writes it out. */
function functions(project: Project): TestSheet {
  return { key: "functions", title: "Functions", about: "A box for each test. True takes all it lists at once. False takes any one: try each on its own, the rest left as it was. One that changes nothing is linked out or wired round. Read off the drawing's wiring", columns: ["No.", "Sheet", "Check", "True when", "False when"], rows: numbered(functionRows(project)), results: true };
}

function signoff(project: Project, counts: { title: string; rows: number }[]): TestSheet {
  const rev = project.revisions[project.revisions.length - 1];
  const rows: string[][] = [
    ["Issue and status tested", rev ? [rev.rev, rev.status].filter(Boolean).join(", ") : "", "", ""],
    ...counts.map((c) => [`${c.title}: rows`, String(c.rows), "Rows failed:", ""]),
    ["Open snags and their numbers", "", "", ""],
    ["Instruments used and their calibration certificates", "", "", ""],
    ["Tested by", "Name:", "Signature:", "Date:"],
    ["Checked by (QC)", "Name:", "Signature:", "Date:"],
    ["Witnessed by", "Name:", "Signature:", "Date:"],
  ];
  return { key: "signoff", title: "Sign-off", about: "For quality control: what was tested, the open snags, the instruments, and three signatures", columns: ["", "", "", ""], rows, results: false };
}

/** The set, in the order it's worked through: Inspection, Wire check, Insulation and earth, Supplies, IO check, Functions, Sign-off. */
export function testSheets(project: Project): TestSheet[] {
  const sheets = [inspection(project), wires(project), insulation(project), supplies(project), io(project), functions(project)];
  return [...sheets, signoff(project, sheets.map((s) => ({ title: s.title, rows: s.rows.length })))];
}

/** A sheet as a CSV: the head, then its columns and rows, the result columns empty. */
export function testSheetCsv(project: Project, sheet: TestSheet): string {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return testSheetRows(project, sheet).rows.map((r) => r.map(esc).join(",")).join("\n") + "\n";
}
/** The same as an Excel workbook's sheet (v0.9 E845), its columns' headings kept in sight under its head. */
export const testSheetXlsx = (project: Project, sheet: TestSheet): XSheet => ({ name: sheet.title, ...testSheetRows(project, sheet) });
function testSheetRows(project: Project, sheet: TestSheet): { rows: string[][]; heads: number } {
  const head = testHead(project).map((h) => [h.label, h.value]);
  const cols = sheet.results ? [...sheet.columns, ...RESULT_COLUMNS] : sheet.columns;
  const body = sheet.rows.map((r) => (sheet.results ? [...r, ...RESULT_COLUMNS.map(() => "")] : r));
  return { rows: [[sheet.title], ...head, [], ...(sheet.results ? [cols] : []), ...body], heads: sheet.results ? head.length + 2 : -1 };
}

/** The printed set (E35): one HTML document, A4 landscape, a sheet a section, each with the head and its table. */
export function testSheetsHtml(project: Project): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const head = testHead(project);
  const sheets = testSheets(project);
  // Several things in one cell of Functions break between them and never in one: a box stays with its words (v0.9 E867).
  const cell = (s: TestSheet, c: string) => {
    if (s.key !== "functions") return esc(c);
    const many = c.startsWith("☐") ? c.split(/ (?=AND |OR ☐)/) : c.split(", ").map((x, i, l) => (i < l.length - 1 ? `${x},` : x));
    return many.map((x) => `<span class="one">${esc(x)}</span>`).join(" ");
  };
  const section = (s: TestSheet, i: number) => `
<section>
  <header>
    <h1>Test sheet ${i + 1} of ${sheets.length}: ${esc(s.title)}</h1>
    <table class="head"><tr>${head.map((h) => `<th>${esc(h.label)}</th><td>${esc(h.value)}</td>`).join("")}</tr></table>
    <p>${esc(s.about)}.</p>
  </header>
  <table class="rows${s.results ? "" : " signoff"}">
    ${s.results ? `<thead><tr>${[...s.columns, ...RESULT_COLUMNS].map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>` : ""}
    <tbody>${s.rows.map((r) => `<tr>${[...r, ...(s.results ? RESULT_COLUMNS.map(() => "") : [])].map((c) => `<td>${cell(s, c)}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${s.columns.length + RESULT_COLUMNS.length}">Nothing on this sheet for this project.</td></tr>`}</tbody>
  </table>
</section>`;
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${esc(project.project.drawingNo || project.project.title)} test sheets</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 9pt; color: #000; margin: 0; }
  section { break-after: page; }
  section:last-child { break-after: auto; }
  h1 { font-size: 13pt; margin: 0 0 3mm; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 0.3mm solid #000; padding: 1.2mm 1.5mm; text-align: left; vertical-align: top; }
  thead { display: table-header-group; }
  thead th { background: #eee; }
  table.head { margin-bottom: 2mm; }
  table.head th { width: 1%; white-space: nowrap; background: #eee; }
  table.rows tr { break-inside: avoid; }
  table.rows td:nth-last-child(-n+3) { min-width: 18mm; }
  table.signoff td { height: 10mm; }
  table.signoff td:first-child { width: 30%; font-weight: bold; }
  .one { display: inline-block; margin-right: 1.5mm; }
  p { margin: 0 0 3mm; }
</style></head>
<body>${sheets.map(section).join("")}
<script>window.addEventListener("load", () => setTimeout(() => window.print(), 300));</script>
</body></html>`;
}

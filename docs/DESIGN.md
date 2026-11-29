# Ferrule — Design Document

A lightweight, browser-based tool for drafting control panel schematics. It is a focused alternative to QElectroTech, not a replacement for all of it.

Status: draft for discussion. Nothing here is fixed until we've agreed it.

---

## 1. Ethos

- **Functionality first.** The UI can be plain. The UX must be readable and quick. Effort goes into what saves drafting time, not decoration.
- **Beautiful drawings without fuss.** The output is a clean, well laid-out, easy-to-follow control drawing. The style target is a clean relay-logic layout: rails across the top and bottom, coils in a row, contacts hanging above them, terminals on a rail, field plant below.
- **Generate, don't type.** Tags, wire numbers, terminal numbers, cross-references and labels come from the data. Copy-paste tag mismatches should be impossible.
- **Keep it small.** No font pickers, no styling options, no feature creep. If a feature doesn't make drawings faster or more correct, it waits.

## 2. Scope

### In scope (v1)

- About 20 symbols (see §5).
- Placing, moving and connecting symbols. Wires that stay attached, route at right angles and can be dragged by hand.
- 75-column page grid, and position-based references (sheet-column).
- Automatic wire numbering and terminal numbering.
- Element linking and cross-references (coil ↔ contacts), including contact tables under coils.
- Plant items split across pages (see §6).
- Panel boundary: a real internal/external split on each page (see §7).
- Section boxes (named zones such as "Main incoming section").
- Section templates: draw once, stamp out with new tags.
- Title block templates filled from project data.
- Revision table and revision clouds.
- Element list sidebar + properties panel, and a project-wide table view.
- A4 PDF export.
- MCP server so Claude can create and edit drawings.

### Later

- Simulation workbench (see §9) — planned early, but after drafting works.
- Rule checks (see §10).
- Live collaboration.

### Out of scope

- Motor, analogue or power-flow simulation.
- PLC code.
- 3D panel layout.
- Custom fonts and styling.
- Importing QElectroTech projects (maybe later, not a goal).

## 3. Architecture

```
┌────────────── Browser ──────────────┐
│  Svelte UI  ·  SVG canvas           │
│  Page list · Element list · Props   │
└──────────────┬──────────────────────┘
               │ HTTP / WebSocket
┌──────────────┴──────────────────────┐
│  Headless local server (Node/Bun)   │
│  · Project storage (JSON files)     │
│  · Core logic (shared TS module)    │
│  · PDF export (Playwright)          │
│  · MCP server                       │
└─────────────────────────────────────┘
```

- **Language:** TypeScript everywhere.
- **Server:** Bun, with a small HTTP framework (Hono or Fastify). Headless, accessed through a browser, so it can run on another machine. Bun can compile it to a single portable .exe.
- **Front end:** Svelte, rendering in SVG. What's on screen is what gets printed.
- **Wire routing:** libavoid-js (orthogonal routing around symbols), with manual segment override.
- **PDF export:** the server renders pages in headless Chromium via Playwright and prints them to a flat A4 PDF (no clickable links needed).
- **Core module:** data model, numbering, cross-referencing, checks and the simulator live in one shared module, used by the UI, the PDF export and the MCP tools.
- **Collaboration (later):** every edit is a small operation on the model, so Yjs can be added without a rewrite.

## 4. Data model

Store the **meaning**, not the drawing. Graphics are rebuilt from the data.

One JSON file per project. A 54-page set (our largest so far) should be a few thousand objects and a file of a megabyte or two.

Draft shape:

```jsonc
{
  "project": { "title": "", "client": "", "drawingNo": "", "revision": "A" },
  "titleBlock": "default-a3",
  "plant": [
    { "id": "p1", "tag": "SF-01", "description": "Supply fan 1",
      "terminals": ["U", "V", "W", "PE", "1", "2"] }
  ],
  "pages": [
    {
      "id": "pg3", "number": 3, "title": "Fan starter",
      "sections": [ { "id": "s1", "label": "{plant:p1.tag} section", "rect": [0, 0, 100, 60] } ],
      "boundaryY": 160,
      "elements": [
        { "id": "e1", "symbol": "coil", "tag": "K1", "pos": [42, 120], "zone": "internal",
          "links": ["e7", "e9"] },
        { "id": "e2", "symbol": "plant-view", "plant": "p1",
          "showTerminals": ["U", "V", "W", "PE"], "pos": [20, 180], "zone": "external" }
      ],
      "segments": [
        { "id": "w1", "conductor": "c1", "from": ["e1", "A1"], "to": ["e4", "2"], "route": "auto" }
      ]
    }
  ],
  "conductors": [
    { "id": "c1", "number": "7-12", "terminals": [["e9", "L"], ["e1", "A1"], ["e4", "2"]] }
  ],
  "revisions": [ { "rev": "A", "date": "", "description": "First issue", "clouds": [] } ]
}
```

Decisions:

- **Units:** grid units throughout. Millimetres only appear when fitting a page to paper for printing. Control drawings have no scale.
- **Conductors (potentials):** a conductor is every terminal joined by wire without passing through a component. It has one ID/number and a 1-to-many set of terminals: a start, and any number of mid and end points. Example: 102 starts at L, loops into R1 and on to S1; the R1–S1 link is still 102. The number only changes once the circuit passes through a contact, coil or other component. The drawn wire segments belong to a conductor, and numbering is a trace of the circuit.
- **Templates and symbols:** live in a shared library. Using one copies it into the project, so library changes never alter existing projects.

## 4a. Page format

- **A4 landscape** is the primary target. Technicians on site work from these prints, and A3 is cumbersome in the field. A3 can come later as an option.
- **75 columns** across the drawing area. Column numbers are printed below the drawing frame every 10 columns (10, 20 … 70), with tick marks on the frame every 5 columns.
- **No rows.** The left and right edges of the frame carry evenly spaced, unlabelled tick marks, so you can judge where you are vertically on a printout.
- The panel boundary is a thin dash-dot line across the lower part of the drawing area, with terminals sitting on it.
- The drawing area is 150 × 90 grid units (one unit ≈ 1.847 mm); the title block is kept to three 7 mm rows so the drawing gets the room.
- **Text styles** are set in millimetres (ISO 3098 type B), never in grid units: `title` 5, `heading` 3.5, `tag` 2.5, `detail` 1.8, `note` 2.5. Nothing is drawn under 1.8 mm. Line weights: `thin` 0.25, `thick` 0.5, `frame` 0.7 mm. All in `core/geometry.ts`.

### Title block (v1)

A simple title block along the bottom, with the same fields as the reference set. No logos or company data yet; we're building the framework.

| Area | Fields |
|---|---|
| Logo box | Empty placeholder |
| Project | Project, Panel name, Sheet title |
| Sheet | Sheet x of y, Job no., Drawn by + date, Checked by + date, Drawing ref. |
| Revisions | Table of Issue no., Date, Drawn by (latest at the bottom) |

All fields are filled from project data, except the sheet title and sheet number, which come from the page.

## 5. Symbols

Keep to around 20. Protective devices are drawn as plain switches and the tag gives their purpose (F1, Q1, MCB1).

Draft list:

1. Contact: normally open, normally closed or changeover (one part since v0.5)
2. (Contact, normally closed: now a kind of 1)
3. (Changeover contact: now a kind of 1)
4. Push button, NO
5. Push button, NC
6. Selector / keyswitch (2 and 3 position)
7. Multi-pole switch: isolator (hand operated), contactor main contacts (coil operated) or circuit breaker, with NO and NC auxiliary poles numbered 13/14, 21/22…
8. Fuse
9. Coil: relay, contactor or timer (one part since v0.5)
10. (Timer coil: now a type of 9) on-delay, off-delay, on- and off-delay, interval, cyclic ON-first and OFF-first, with the maker's function code (e.g. "C") printed beside it
11. Timer contact
12. Indicator lamp: +V / -V terminals (they're often 24 V DC), optional lamp-test terminal LT beside +V, two-letter IEC 60757 colour code written Rd, Ye, Am, Gn, Bu, Wh, Cl
13. Terminal
14. Socket outlet
15. Transformer
16. Motor (3-phase)
17. Distribution block / busbar
18. Earth
19. Plant view (box with break line, see §6)
20. Off-page / continuation arrow: open arrow pointing away for "going to", filled arrow pointing in for "coming from". Pairing two arrows makes one of each.
21. Cable screen: an ellipse across the cores with the drain taken to a terminal

Multi-terminal symbols keep the switch pole pitch (3 units) between terminals, so a transformer or motor wires straight down from the MCB or contactor above it.

Symbols are defined in code or simple SVG + terminal positions, not in a symbol editor.

## 6. Plant

A plant item (a fan, a pump, a BMS module) is defined once, with all its terminals.

Each time it's placed on a page you place a **view** of it:

- Each terminal has a checkbox. Only the ticked terminals are shown.
- If any terminals are hidden, a squiggly break line is drawn automatically to show there's more.
- Typical use: 230 V power terminals on one page, digital controls on another, network on a third.
- The box is as wide as its shown terminals need. Terminals can be grouped by function (written `L N E | ENABLE: 1 2 | 0-10V: 3 4`); each group's name is printed in bold inside the box under its terminals. The tag, description and any information lines (model, rating) are printed left-aligned under the box.

Checks:

- A terminal not shown on any page → warning.
- A terminal shown on two pages → warning (unless allowed).

## 7. Panel boundary

Each page has a real boundary between panel internals and field equipment, not just a drawn line.

- Every element knows whether it's internal or external.
- A wire crossing the boundary must land on a terminal, or it's flagged.
- Terminal schedules and cable schedules are generated from this.

## 8. Numbering and cross-references

### Component designations

- Each project picks a **designation standard** from a list, e.g. IEC 81346 or BS 3939. This sets the letter prefixes for every component type (relay, contactor, fuse, lamp, switch, terminal, transformer, motor, sensor).
- The standard is applied project-wide. Changing it relabels the whole project.
- Custom overrides (e.g. R for relays) are allowed per component type, but discouraged: they sit behind an "advanced" option and the project shows that it deviates from its standard.
- Prefix tables: see [`designations.md`](designations.md). IEC 81346-2:2019 single-letter table is done; BS 3939 needs a copy of the standard.

### Position-based numbering (default)

The 75-column grid gives every point on a page an address: `page-column`, e.g. `10-16`. With a printout on site, a reference tells you exactly which page and column to go to.

- **Component tags:** prefix + position, e.g. relay coil `K10-16` (sheet 10, column 16). The position is the coil, or the main part of a component.
- **Conductor numbers:** position of the conductor's start point, e.g. `11-22`.
- **Terminals:** position of the terminal on the terminal rail, e.g. `10-12`, grouped by terminal strip.
- **Collisions:** the item highest on the page keeps the plain address. Each further item in the same column, working down the page, gets a letter: `11-22`, `11-22A`, `11-22B`, `11-22C`… This is common for conductors in vertical rungs. Dots are avoided because they read like decimals on a ferrule.
- **Stability:** numbers are recalculated on demand ("renumber"), not on every move, so a drawing doesn't change under you while you're working. Items can be locked to keep their number.
- Numbering is by position only (v0.5 A50): the Sequential scheme (100, 101…, K1, K2…) is gone. Terminal strips follow on (A51): each terminal takes the strip of the one before it, by sheet then left to right, until one is typed.

### Cross-references

- Linked elements (coil ↔ contacts) show each other's position references.
- Contact tables under coils are generated: which contacts exist, NO/NC, and where they are.
- Labels can contain fields, e.g. `{plant:p1.tag} RUNNING`, so section titles, motor labels and door labels always match the plant tag.

## 9. Simulation workbench (later)

FreeCAD-style workbench switch: same pages, different mode.

- Basic digital relay logic only: switches, push buttons, keyswitches, coils, contacts, timers, lamps.
- Clicking a switch toggles it. Coils energise when there's a path from supply to return through closed contacts. Linked contacts change state. Repeat until stable.
- Latching and interlocks work automatically. Timers are a small add-on.
- Purpose: verify a design for free before building it, especially where live testing is risky (e.g. an ATS changeover at 230 V).
- No motors, analogue or power flow.

## 10. Rule checks (later)

- Unconnected terminals and dangling wires.
- Coils with no contacts, contacts with no coil.
- Boundary crossings without terminals.
- Plant terminals not shown, or shown twice.
- Logic rules checked by the simulator, e.g. "these two contactors must never both be closed" — for an ATS, it searches for any input combination that parallels the supplies.

## 11. UI

- **Left sidebar:** page list, with titles and maybe thumbnails. No tabs along the top — they duplicate the page list.
- **Split view:** two pages side by side. Clicking a cross-reference can open the linked page in the other half.
- **Right sidebar:** list of elements on the current page, synced with selection on the canvas. Below it, the properties of the selected element, with dropdowns for links and plant. No double-click pop-ups.
- **Table view:** every element in the project as a row. Filter by type or plant, edit tags in bulk.
- **Workbench switch:** Draft, Annotate, Layout, Simulate. Layout was called GA until v0.4 (the sheets it makes are still general arrangements, `ga` in files and code); v0.4 puts **Design** in front of Draft.

## 12. MCP

The local server exposes MCP tools so Claude can draft and edit drawings directly. Draft list:

- `project_info`, `list_pages`, `get_page`
- `add_page`, `add_element`, `move_element`, `delete_element`
- `connect` (terminal to terminal), `disconnect`
- `add_plant`, `place_plant_view`
- `apply_template`
- `renumber`, `check`
- `export_pdf`
- `simulate` (later)

All tools call the same core module as the UI.

## 13. Benchmark

The gold-standard test is reproducing a real 12-sheet life safety panel set, fully tool-assisted. See [`benchmark-lsp01.md`](benchmark-lsp01.md).

Reference drawings from other companies are proprietary. They are never committed to the repo, and anything derived from them must be anonymised.

## 14. Milestones (draft)

1. **Skeleton:** server, project JSON load/save, one page, place and move symbols on the grid.
2. **Wires:** connect terminals, auto-routing, manual drag.
3. **Pages and title block:** page list, title block template, A4 PDF export.
4. **Numbering and cross-references.**
5. **Plant views, panel boundary, section boxes.**
6. **Element list, properties panel, table view.**
7. **Templates and revisions.**
8. **MCP server.**
9. **Benchmark:** rebuild LSP-01.
10. **Simulation workbench.**

## 15. Decisions log

| Topic | Decision |
|---|---|
| Name | Ferrule. Repo: github.com/Cryptdos/ferrule |
| Front end | Svelte |
| Server runtime | Bun |
| Units | Grid units; mm only for print scaling |
| Wire IDs | Per conductor/potential, 1-to-many terminals |
| Templates | Shared library, imported into projects |
| Designations | Selectable standard (IEC, BS 3939…), custom overrides discouraged |
| Numbering | Position-based (page-column) by default |
| PDF | Flat, no clickable links |
| Page size | A4 landscape primary; A3 later |
| Page grid | 75 columns, numbered every 10; unlabelled tick marks down the sides, no rows |
| Title block | Simple v1: project, panel, title, sheet, job no., drawn/checked, drawing ref., revision table |
| Designation default | IEC 81346-2:2019, single-letter prefixes |
| Collisions | Topmost keeps plain address; then A, B, C… down the column |
| CI | GitHub Actions: install, type-check, test on every push and PR |
| Routing results | Routed in the browser (libavoid wasm) and stored in the project as points, so printing, PDF and MCP draw stored routes and don't need the router |
| PDF engine | Headless Edge/Chrome `--print-to-pdf` of the print view, not Playwright: Edge is on every Windows PC, so the portable .exe needs nothing installed. Browser *Print* as fallback |
| Font | osifont (ISO 3098 lettering), LGPL-3 + font exception variant, bundled. The only font on drawings, screen and PDF; single weight, no bold |
| Grid unit | 1 unit ≈ 1.847 mm on A4 (2 units per column); symbols and terminals snap to whole units. Text and line weights are named styles in mm |
| MCP transport | Streamable HTTP at /mcp (JSON replies, no SSE stream needed) plus `--mcp` stdio, which relays to a running Ferrule or starts one, so editor and Claude share one server |
| Concurrent edits | Project files carry a version (file mtime). Saves send If-Match and are refused if someone else saved since; open editors get change events (file watch → SSE) and reload |
| Simulation | Conductors are nodes; contacts, buttons, selectors, isolators and field plant views are switched links; coils and lamps are loads between a CCT… rail and the 0V rail. Settle until stable; on/off-delay timers on a simulation clock. Plant views act as volt-free field contacts |
| Logic rules | Breadth-first search over operator actions (operate, press, wait for timers) for the shortest sequence that breaks a rule; also reports shorts and chatter. Only inputs that can influence the rule's coils are searched; isolators and breakers stay closed unless asked. (From v0.2 step 8a the rules are **expectations**, controller.md §6.) |
| Wires to rails | Rail taps slide to sit directly above/below the other end, so rung wires stay straight when symbols move |
| Review 1 (2026-11-21) | Palette lists parts by name with a small icon and a search box. Coil contact tables sit to the right of the coil and can be dragged; double-click jumps contact ↔ coil and arrow ↔ arrow, and the part you land on is ringed until you select something else. Section boxes resize from any edge. Text boxes commit when you click away. Wires carry a core colour (printed at the source end, the number just after it) and a function (printed at each terminal end). Colour codes are written with a capital first letter: Bu, Rd, GnYe. Smaller symbol text (tag ≈ 1.9 mm). Format version 2: lamp terminals L/N become V+/V-, colour letters become IEC codes, on load |
| Review 2 (2026-11-21) | **Workbenches** are strict: Draft (electro-mechanical only), Annotate (text, boxes, plates, pictures, sections, clouds), GA, Simulate; each shows and selects only its own things. **Files:** one `.ferrule` JSON file anywhere, pictures embedded as data URLs (≤2400 px), recent list for files outside `projects`; delete moves to `projects/Deleted`. **Plant tags** follow the position scheme: prefix + sheet-column of the first view (`SEF-3-13`, default `U`); layout as the LIFT 2 example (terminal boxes along the top, group names in capitals over them), optional *power by others* break; duplicate terminal names allowed in different groups. **Link arrows**: one source, partner is the destination; 1-to-1 only (a 1-to-many fan-out is better drawn as a rail with the same name). **Rails/busbars with the same name** are one conductor across sheets. **Field wires** dashed, numbers hidden by default; a wire keeps its number through a terminal. **Renumber** previews a table of changes before applying. **Timers** use IEC 61131-3 names (TON, TOF, TP; flashers have no IEC name). Amber lamps migrate to yellow. **Simulation**: Incoming supply part (3ph+N/3ph/1ph+N/DC) with separate phases, transformers supply their secondary when energised, legacy CCT/0V rails if no supply part; plant groups are inputs (C/NO/NC move together) or outputs and may follow a coil with delay/invert; symbols draw their operated state. **GA**: separate sheets at a true scale (1:5…1:20 to fit A4), items stored in mm, devices linked to schematic parts by id (each part on one GA at most), generic sizes per kind editable per project. **Routing**: 1-unit stub out of every terminal, tag and note text are obstacles, rail taps slide only when the far end faces the rail |
| Review 3 (2026-11-21) | **Layout:** two-row top bar (file and workbenches, then the workbench's tools); common actions are icons. The drawing fills the window, with floating see-through panels: the browser (sheets folding open to their items, then parts), a draggable properties box that remembers its place (shown only when something is picked), and a sheet overview with a draggable view outline. Fit centres the sheet in the part the browser doesn't cover. **Spare sheets**: annotations only, enforced in the model (adding a drafting part to one is refused). **Annotations** (notes, revision list, legend) are drawn from data: `draw(el, t)` gets project-derived content through `GeometryText`, so canvas, print and PDF draw them alike. Text is measured with osifont's own advance widths (generated table) for wrapping and fitting. Annotations are never routing obstacles. **GA labels**: centred, along the longer side, shrunk to fit down to 0.75 units (≈1 mm), then knocked out of the lines instead. **Device table**: shared library at `library/devices/devices.json` with each device's files in its own folder; projects copy the entries they use (`devices`), GA items reference one (`device`) and keep hand-set sizes; `useDeviceLibrary: false` per project |
| Panel boundary as a terminal block (2026-11-21) | Replaces the dashed line, following common panel-builder practice: a block 3 units tall (≈4.2 mm) centred on the boundary, inset 2 units from each side. Upright terminals exactly on it are drawn as cells (`params.onBlock`, kept up to date by `updateZones` and on load) with connection points at ±1.5. The number goes up the cell at 1.05 units (≈1.5 mm), centred, shrunk only if it won't fit (3-13A). Strip names sit in the block at the left end and where the strip changes, so cells carry just the sheet-column number; schedules write `X1:3-13`. Moving the boundary moves its terminals; terminals dropped within 1 unit snap in. Terminals get a type: plain, fused (IEC fuse above the cell), disconnect (open knife above it) or switched fuse (knife with the fuse on the blade), moving the panel-side connection 2 units further up; wires whose ends no longer meet are re-routed when the project is opened, edited or printed (`routesStale`). GA strips size each terminal by its type |
| Grid and text, v0.2 (2026-11-23) | 75 columns, 150 × 90 units (1.847 mm each). Five text styles in mm (title 5, heading 3.5, tag 2.5, detail 1.8, note 2.5) and three line weights; a test fails if any symbol draws text under 1.8 mm. Terminal block cells keep their number at 1.8 mm; a number too long for the cell makes every cell in that block taller (`params.cellHalf`, set by `fitBlock` on routing). Plant terminal boxes are 1 unit apart and their names run up the box, like block cells. Labels can be written on two lines. File format 3; older files are refused ("made with Ferrule 0.1") and the upgrade code is gone. The LSP-01 example is redrawn for the new grid |
| Busbars and distributions, v0.2 (2026-11-23) | The control rail is gone: one **Busbar** part, styled distribution (0.5 mm, tagged W) or control (0.35 mm, no tag). Project **distributions** (name, kind: AC line / AC neutral / DC + / DC 0 V / earth, voltage, colour, function) start empty; busbars, link arrows and incoming supply terminals pick one by id (`params.dist`, `params.dist_<terminal>`). Busbars on the same distribution are one net on every sheet; a busbar on none is local. **Numbering stops at busbars**: each wire leaving one is its own conductor with its own number; `netJoins` gives the electrical joins (busbar taps, distributions) to simulation. Without an Incoming supply, line/DC + distributions supply and neutral/DC 0 V return. Two supplies on one conductor is a short. Templates carry the distributions they use (matched by name when stamped elsewhere). Simulation draws live busbars and wires in their core colour (red when unset) and lights returns too |
| Parts audit, v0.2 (2026-11-23) | 31 parts to 26. **Timer contact** gone: a contact linked to a timer coil is timed by it (switches on the timer's output, draws the delay mark, prints 17-18 / 15-16 / 15-16/18), unless ticked *Instantaneous*. **Push button** NO, NC or both. **Selector** 2 or 3 positions, 1–4 poles, each NO/NC with the positions that close it, or a changeover (terminals k3/k4, k1/k2, k1/k2/k4 by pole); legend under the head; Simulate steps through the positions. **Isolator** operators: rotary, door handle, key, none. **Text** takes over Notes (Markdown, alignment, optional wrap); empty text is removed on deselect. GA Note tool gone. **Flip** (`F`, `Element.flip`, applied before rotation); fit is a tap of Space. Lamp terminals +V, -V, LT; DC supply +V, -V. Cable screen a rounded rectangle with its drain out to the side. 0.2 test-build drawings (format 3) are mapped on load (to be removed at release) |
| Wires, labels and terminals, v0.2 (2026-11-23) | A wire's colour, function and number print together at its source end, 2 units in, along the wire; on a wire too short for them, centred (but not across a busbar). A number prints once per conductor per sheet, on its longest run, and not on earth wires; *Show number* overrides. Wires from a cable screen are dashed. Busbar colour is a dropdown; a new wire takes the colour of a busbar, or of the wire on the other side of an in-line part's pole, once. **Earth** terminal type (earth sign, green-yellow on the GA); **Terminal strip line** groups the terminals it crosses. Labels can have a width and wrap. Link arrows: label at the tip then the reference; a destination shows its source's label; *Link…* and *Link to a new arrow*. References always in full; a contact table carries its coil's tag. |
| Windows and interface, v0.2 (2026-11-23) | Every dialog is a floating window (title bar with minimise and close, draggable, remembers its place) that doesn't block the drawing; several can be open. The second row of the top bar is in one order on every workbench: tools, undo/redo, view, menus. Annotate's section, cloud, picture and logo are in its parts list. Placing places one part, then back to Select (*Keep placing until Esc* in Settings). What the workbench can't pick is grey on screen. The sheet is off-white (#FAF8F3) on screen, white in print; optional dark chrome. Overview shows `3 / 14`. Split resizes, zooms and pans with its own overview. Shift+scroll steps number boxes by 10. Save as asks *Replace it?*. Settings has a Status page: version, folders, address, Claude's MCP connection and last tool, settings to paste, Quit Ferrule. Export PDF names its failure and offers Print. |
| GA and simulation, v0.2 step 7a (2026-11-23) | Clicking a fuse in Simulate blows it (drawn broken), again replaces it. Sheet settings have a *Sheet type* (Schematic / Spare / GA); an empty sheet can become a GA. GA notes are gone (Text annotations instead). A GA's scale is any number, Fit giving the largest that fits to a half step. A placed terminal strip follows its strip in the schematic (terminals and length), and Check reports the change until its GA is opened. The device table's *Suits* lists schematic parts. |
| Annotate and GA, v0.2 step 7b (2026-11-23) | Annotate gains **Arrow** (tip by its handle, one or both heads), **Highlight** (translucent marker band, multiplied over the drawing, prints), **Call-out** (numbered 1, 2, 3… per sheet) and **Polygon** (drawn corner by corner; corners by their handles). Arrows and polygons keep their corners in `params.pts`; turning or flipping turns the points. A GA sheet's view is **backplate**, **door front** or **door back**. A door front has one or two leaves (`ga.leaves`: width, hinge); other door sheets are `of` it: the back mirrors its devices (dashed, with cut-outs), and a front `of` it shows one leaf at its own scale (`ga.leaf`), taking dimensions only. Door devices (lamps, push buttons, selectors, an isolator's door handle as `part: "handle"`) are drawn from their schematic parts. GA items add **label plates** (true size, engraved text height) and **dimensions** (`kind: "dim"`, chain or baseline, points attached to items' edges or middles or the enclosure, so they follow). The GA tools (DIN rail, trunking, dimension, label plate) are in the browser; *Place parts…* is a window. **Bill of materials** (Schedules, CSV): by GA sheet, devices by device-table entry or generic size, terminals each, plates, rail and trunking in metres. **Rail fill** in Check and a rail's properties: devices across the rail's line, mm and %, overlaps and overhangs warned. Door cut-outs (`cutout`: "22.3" or "92 x 92") on door devices, shown on the back. |
| Field IO for plant and expectations, v0.2 step 8a (2026-11-23) | Plant groups are replaced by **IO points** ([controller.md](controller.md) §3): `PlantItem.terminals` are pin numbers, `pins` holds each pin's optional id and group, and `points` its signals, each with a **form** (contact, powered output, dry/powered input, analogue in/out, supply in/out, comms). Quick entry (`Mains: L N E \| R1: C NO NC`) guesses forms; *Pins and points…* is the table. A plant view prints a pin's id in a row under its number and labels each run by its group, else its point. In simulation each pin is the device's own node (`pin:<plant>:<pin>`), shared by every view. Outputs are clicked or **follow** up to two conditions (and/or) after a delay; inputs sense their pins (dry: loop closed; powered and supply in: voltage across). **Supply out** points are sources on their distributions (two sources on one distribution aren't a short). **Expectations** (`Project.expectations`) replace logic rules: *should be on/off when …* for inputs (iff; held as "wait" only while a timer between the input and its conditions runs), *never …* for anything. Check logic searches each expectation over only the inputs that can affect it. Check adds the field IO checks (controller.md §10). Test-build files: groups become points and rules become *never* statements on load |
| Controllers, v0.2 step 8b1 (2026-11-23) | A **controller** (`Project.controllers`: description, prefix, `slots` in rail order) is its modules and spare slots. A **module** is a plant item with `module` set (controller, type psu/host/di/do/uio/ai/ao, channels, maker, model, bus address), so it's wired, scheduled, checked and simulated like plant, and tagged by its first view: prefix A, `A3-23`. The **generator** (`modules.ts generatePins`) fills its pins and points from a pattern; a shared common is one pin in several points. A module view is a plant view drawn the other way up (`params.pmod`): title row, heading, channel names, ids and numbers, terminals along the bottom edge leaving downwards, each point's `label` along its wire, a break at a cut edge. Points are named `A3-23:DI2`, adding `(4-10)` when drawn on a continuation. Plant addresses are taken per prefix in Renumber, so `SF-3-23` and `A3-23` share a column. Templates leave module views out |
| Controllers, v0.2 step 8b2 (2026-11-23) | **Controller map** (`ctrlmap`, Annotate Tables, `params.ctrl`, wraps to `params.width`): a box per slot in rail order with tag, circled bus address, maker, model, type and where it's drawn; spares dashed. **IO schedule** and **plant points** schedule (`schedules.ts`), with what each point is wired to along its conductors (points, link arrows to where they go, terminals, parts). **GA:** a GA device item can be a module (`GaItem.module`); a controller is one *Place parts* item placing its modules side by side onto a rail, sized by their model or generically (`ctrlPsu`, `ctrlHost`, `ctrlIo` per 2 channels, changeable like the other sizes). **Library models:** a device can carry a module's pins table (`module`: type, channels, terminals, pins, points); *Save model* and *Add a saved model…*; `ModuleInfo.device` sizes it on the GA and names it in the bill of materials. Check adds the controller checks. MCP `place_controller`, `schedules` io/plant/bom, `update_page` type |
| Windows and top bar, v0.2.1 step 1 (2026-11-23) | A menu button toggles its window (open, and closed when clicked again). `Esc` on the drawing cancels what's being drawn or placed, then closes the topmost window (`Modal.svelte closeTopmost`), then clears the selection. **Table** is a window from a labelled button among the menus. The second row reads undo, redo · Fit, Split · Select, Wire · menus on every workbench. The dark interface is toned down to dark greys. Parts that are only text (Text, Symbol legend, Controller map) get drawn icons; long or large ones (Box, Terminal strip line) are drawn small for theirs. *Label width* is always shown in properties |
| Parts and Annotate, v0.2.1 step 2a (2026-11-23) | Lamp colours are Rd, Ye, Gn, Bu, Wh (none and clear become white). Call-outs have *Auto* (`params.auto`, default on): numbered by placing order on the sheet, skipping hand-set numbers. The Annotate *Logo* entry and **label plate** (`plate`) part are gone: label plates are GA items; files' plates become boxes. **Labels are one line** (`labelWidth` wraps them); line breaks in labels become spaces, with a width set from the widest line. `R`/`F` turn and flip a part before it's placed (`placeRot`, `placeFlip`). Plant terminal boxes are at least tall enough for a 5-character name. Strip lines draw over terminals. The **cable screen** has no tag and no tail: points `E` (right) and `E2` (left), bridged. PE earth redrawn centred. The incoming supply places its names and label for the way its arrows point after turning and flipping. The logo loses its cable |
| Parts and Annotate, v0.2.1 step 2b (2026-11-23) | **Text** is Markdown with no Size: body Note, `#` Title, `##` Heading, `###`+ bold; bold, italic (`italic` on the text prim), strikethrough (a line), code spans, links and images as text, quotes, task lists, fenced code (boxed), tables, rules. Files' Title/Heading texts get `#`/`##`. **Push button**: `poles` and `pole1`–`pole4` (no/nc), numbered by pole (NO k3/k4, NC k1/k2); `contact` in files maps across (an NC alone was 21/22, now 11/12). **Selector**: position names `pos0`–`pos2` drawn as the legend, the current one boxed in Simulate (`__pos`); a 3-position changeover is numbered common 4k-2, I side 4k-1, II side 4k-3 (`changeoverTerms`), drawn with the common between its two contacts. **Colour check** (Draft, `editor.colourCheck`): wires and busbars in their core colours (`CORE_CSS`), grey dashes for none |
| Logo, v0.2 step 8c (2026-11-23) | A crimp ferrule on a cut cable, on the diagonal: the red collar of a 1 mm² ferrule (straight walls, a shoulder down to the sleeve), the crimped grey sleeve, a copper tip, and a black cable cut at a slant showing its copper core. Red is the only colour, as red is the app's one colour (live in Simulate); copper marks the conductor at both ends. Drawn three times for its sizes (`src/web/logo`: full detail from 48 px, simplified at 24–32 px, flat shapes at 16 px), on an off-white tile the colour of the sheet. It's the browser tab icon, the project list's heading and the exe's icon (`ferrule.ico`, every size drawn for itself; set only when the exe is built on Windows, so CI's exe job runs there) |
| Distribution colour, v0.3 step 1 (2026-11-23) | A distribution's **colour** is a select of the core colours (`WIRE_COLOURS`) plus *None*, the same select as a wire's colour (`ColourSelect.svelte`); a colour from a file that isn't on the list is kept and shown *(as typed: …)* until changed. **Function** stays free text with suggestions: it's notation, printed along a wire with its colour and number, and a distribution's is what wires from its busbars get by default; simulation, Check and schedules don't use it |
| Busbars split, v0.3 step 2 (2026-11-23) | Two parts again, now for different things: the **distribution block** (`busbar`, the physical busbar or block, IEC class W: heavy, tagged, a GA part, in the bill of materials) and the **control rail** (`rail`, a drawing convention for CCT and 0V: control weight, no tag, not a GA part). Their `style` param is gone; files' `style: control` busbars become rails. Both join everything on their distribution, stop numbering, give their colour to wires drawn from them, feed simulation and show live; `isBar()` (`symbols.ts`) is the test for either. Only distribution blocks are offered in *Place parts…* |
| Terminals, v0.3 step 3 (2026-11-23) | **A column each:** terminal block cells are 2 units wide (`CELL_HALF_W`), and terminals in the block at least 2 apart (`CELL_PITCH`): a terminal dropped closer moves to the nearest free place (`freeCellX`), and files' terminals 1 unit apart spread along the block keeping their order (`spreadBlock`, also after setting a boundary or stamping a template). No two terminals share a column, so there are no `A` suffixes in the block. Plant and module view pins are 2 apart too (`PLANT.pitch`); views get wider. **Text:** terminal numbers, pin numbers and wire numbers are the `tag` style (2.5 mm); pin ids, contact tables, cross-references and a wire's colour and function stay 1.8 mm. Plant boxes fit a 5-character name at 2.5 mm. **Earth terminals** in the block print no number (their tag is kept for schedules and the GA); the sign is centred in the cell. **GA strips** list terminals by sheet, then left to right (`syncGaStrips` no longer keeps an old order; `gaCandidates` goes across each sheet) |
| Wire numbers from terminals, v0.3 step 4 (2026-11-23) | One rule: a conductor that reaches a terminal is numbered by it (`numberingTerminal`: the first it reaches by sheet, then left to right, then top to bottom); any other is numbered from its highest end, as before, stepping aside (A, B…) for numbers terminals have taken. No option to change the source (33). Locked numbers stay as typed; **Check** warns when one disagrees with its terminal, and when one number ends up on two wires (terminals of two strips in the same column). Under the sequential scheme it's the same rule: the wire takes the terminal's sequence number |
| Link arrows, v0.3 step 5 (2026-11-23) | An arrow prints the **number of the wire it carries** (`GeometryText.wire`, from its conductor) at 2.5 mm, always horizontal: on a vertical arrow left of the head, on the label's line (number, arrow, label); on a horizontal arrow beyond its free end. The **partner reference** is in brackets, `(4-24)` (`xrefText`; a typed reference gets them too, never twice), as Ferrule writes every place. An arrow whose terminal sits on another part's pin with no wire is joined to that pin's conductor (`refreshConductors`), so it numbers, simulates and checks as connected. Arrows have no tag (17). The example's CCT/0V arrows are 8 units apart and its second enable loop moved down to make room |
| Tiles, v0.3 step 6a (2026-11-23) | The main area is a **tile tree** (`src/web/tiles.ts`: splits of two, `row` or `col`, with a ratio; leaves hold a sheet, or a window from 6b), kept in the editor (`Editor.tiles`, `activeTile`) and never saved. `Tiles.svelte` draws it recursively: dividers to drag (10–90 %), and a bar on each tile (name, split right, split down, close; the last sheet tile can't close). Each sheet tile is a full `Canvas` with its own sheet, zoom and pan (`tile` prop); the active tile's sheet is `editor.pageId`, so everything that worked on the sheet works on it unchanged. Clicking a tile activates it first (`activateTile`: the tile left keeps its sheet, the selection is cleared), then the click acts. Only the active tile shows the selection, the highlight and the overview; Fit, `Esc` and pasting reach its canvas through `canvases.ts`. Simulate runs in every tile, sharing one simulation. Replaces `SplitPane.svelte` and `Editor.splitPageId` |
| Windows in tiles, v0.3 step 6b (2026-11-23) | Plant, Templates, Schedules, Table, Controllers, Distribution, Expectations and Check (`DOCKABLE`) can be a tile's content. Dragging a window's title bar over a tile shows where it would go (`docking.hint`: the outer quarter of each side is that edge, the rest the middle); dropping calls `Editor.dockWindow` (an edge splits the tile, the middle replaces it, never the last sheet tile). `Dockable.svelte` tells the window (`Modal`, by context) its name and tile; in a tile it fills it with no title bar of its own, and `Esc` doesn't close it. Its tile's bar dragged outside the tile floats it again where it's dropped (`floatNextAt`). Open windows are `Editor.open`; closing a window's tile closes the window. Prompts opened from a window always float |
| Icons on buttons, v0.3 step 7 (2026-11-23) | Every workbench and menu button has an icon (`icons.ts`, 24 × 24 line drawings in the house style, no icon library): Draft, Annotate, GA, Simulate, Project…, Renumber, Templates, Plant, Controllers, Distribution, Table, Check, Expectations…, Schedules, Place parts…, Device table…. `LabelButton.svelte` draws one as the **Buttons** setting says (`settings.buttons`: `labels`, the default; `both`; `icons`, where the hover text starts with the name). Saved per browser, like the theme, not in the project |
| Alignment tools, v0.3 step 8 (2026-11-23) | `src/core/align.ts`: align left/centre/right/top/middle/bottom and distribute across/down, eight icon-only buttons in the Draft, Annotate and GA top bar. One item aligns to `USABLE` (the 150 × 90 drawing area: inside the border, above the title block; on a GA the same area in panel mm); two or more to the first picked; a box selection (`Editor.boxPicked`, while unchanged) to their outline. Distribute keeps the outer two and equalises the gaps between bodies. Edges are the element's `body`; the highlight is drawn round the body too, so the two agree. Moves go through `moveElements` / `moveGaItems` rounded to whole units or whole mm, so wires follow and each is one undo step. GA dimensions aren't aligned: they follow what they measure |
| Door lamps in Simulate, v0.3 step 9 (2026-11-23) | The canvas passes the lamps lit in the simulation (`sim.state.lamps`) to `Sheet` and `GaLayer` (`lit`). On a door front a lit lamp's lens is drawn in its glow colour with a soft halo (`lampGlow`, shared with the schematic, `src/web/lamps.ts`); unlit lamps are drawn dim while simulating. On a door back the glow shows in the lamp's cut-out. Nothing on the door is clickable: the panel is worked through the circuit, in one place. Print and PDF never show it |
| GA detail sheets, v0.3 step 10a (2026-11-23) | Two GA item kinds and a view. A **detail** (`kind: "detail"`, any GA view but a detail sheet) is a dashed box in the sheet's mm with a `letter` (A, B… then AA, unique, `nextDetailLetter`) and a title (`text`), labelled with where it's shown (`detailLabel`). A **detail sheet** (`view: "detail"`, scale 1, so its mm are paper mm; made as one and stays one) holds only **frames** (`kind: "frame"`: `detail` id, `zoom` of 2, 1, 0.5 or 0.2, `DETAIL_ZOOMS`; w and h are the detail's × zoom, kept by `syncDetailFrames`). A frame draws its detail's sheet with `GaLayer` at scale 1/zoom (`zoomScale`), translated so the box lands on the frame and clipped to it, without that sheet's title, size, dimensions or detail boxes; its caption is `frameCaption`. Default zoom: the largest that fits the sheet's usable space with its caption (`fitZoom`). One frame per detail; deleting a detail deletes its frame; Check warns about a detail with no frame and a frame whose detail has gone. *Place detail…* (Place parts on a detail sheet) lists the details not shown |
| Editing through a frame, v0.3 step 10b (2026-11-23) | `frameView` (`ga.ts`) gives a frame's view of its source sheet: the sheet at 1/zoom, the shift to the frame, and `toSourceMm` / `toFrameMm` between the two sheets' mm. On a detail sheet the canvas picks what's inside a frame from the source sheet (`hitThrough`), and drags, sizes, the rail, trunking and label plate tools and Properties act on that sheet (`gesture.pageId`, `Editor.gaSelectionPage`); its preview is drawn in the frame too. A **dimension in a frame** (`GaItem.frame`) is kept on the detail sheet but measures the source sheet in its mm (points on its items), drawn only inside its frame by the nested `GaLayer` (`frameDims`); a dimension on a detail sheet must be in a frame, and goes when its frame does. Placing schematic parts goes on their own GA sheet, not through a frame |
| Layout, v0.4 step 1 (2026-11-24) | The **GA** workbench is called **Layout** (`docs/design-v0.4.md` §1): the tab, its tools and the messages that point to it. The sheets it makes are still general arrangements: `ga` in files, code and MCP, *GA sheet*, the *GA* badge and sheet type are unchanged, so files open as before. Version `0.4.0-pre`. The double-click mark on a part jumped to is called the **highlight** in the docs. |
| Design model, v0.4 step 2 (2026-11-24) | `src/core/design.ts`. **Plant** gains `system` (a name, ordered in `Project.systems`), `connects` (`comms`, `both`; unset hardwired), `protocol`, `network` (a `Network` id), `enabledBy`, `source` and `interlocks` (`{ id, point, when, join }`). **Points** gain `signal`, `goesTo` (`relay`, `panel`; unset a channel) and `channel` (`{ module, point }`, a module plant item and its point), and may have no pins. `Project.networks`: `{ id, name, protocol, kind: lan \| bus }`. An expectation an interlock makes carries `interlock`. `pointType` works out DI/DO/AI/AO from the form (plant's side); `channelTypes` what a channel takes (UIO: all four); `needsLine` the Needs line; `allocate` puts a point on a channel by hand, refusing a wrong type, a taken channel or a panel-only point. `tidyDesign` (on opening and after plant, module and controller edits) lets go of references to what's gone; `renamePointDesign` follows renames. All optional: format 3, old files unchanged |
| Design table, v0.4 step 3 (2026-11-24) | **Design** is the first workbench (`editor.mode === "design"`): `DesignView.svelte` takes the main area in place of the tiles and browser, with `DesignTable` (system → plant → point, a row per point, systems folding, `editor.designFolded`), `DesignProps` (the picked plant and its points, or a system) and `NeedsLine` along the bottom. What's picked is `editor.designPick` (plant ids, a point, or a system). Ops in `design.ts`: `addSystem`, `renameSystem`, `deleteSystem` (plant stays, unnamed), `moveSystem`, `addDesignPlant` / `insertPlant` / `movePlant` (table order is `project.plant`'s within each system), `setPlantDesign`, `addDesignPoint` (no pins), `updateDesignPoint` (rename follows refs via `renamePointRefs`, now exported and covering interlocks; a channel that can't take the new form or goes-to is let go), `deleteDesignPoint`, `channelText`. Keys in Design: undo, redo, save, Esc |
| Duplicate and Design templates, v0.4 step 4 (2026-11-24) | `design.ts`: `stepTag` (last number + step, zeros kept; none, no tag), `tagPlan` (each copy's tags, taken ones marked), `duplicatePlant` and `insertDesignTemplate` share `copyRows` (new ids, group-internal `plant:` refs in follows and interlocks remapped, interlock ids new, channels dropped, taken tags left empty, inserted after the last row), `designTemplateOf`, `templateCounts`. `DesignTemplate` is `{ name, plant }` with no module, channel or system. Stored by `DesignLibrary` (`storage.ts`) in `library/design/*.ferrule-design.json` (`format: ferrule-design-template`), served at `/api/design-templates`; parsed by `parseDesignTemplate`. Windows: `DuplicateDialog`, `DesignTemplatesDialog` |
| Controller view, v0.4 step 5a (2026-11-24) | `ControllerView.svelte` (Design → Controller): *Unallocated* (`unallocated`: points that need a channel and have none) beside the controller's modules as cards, each channel with its point (`pointOnChannel`) or *spare*. HTML drag and drop: a dragged point lights the channels `channelTypes` says can take it; dropping calls `allocate`; dropping on *Unallocated* takes it off. `ChannelSelect.svelte` in the table and Properties offers `channelsFor` (free channels of the right type, rail order via `channelsOfInRailOrder`). `noChannelReason` says why nothing can take a point. *Controller…* opens the Controllers window, which now offers *Add controller* only while there's none (one per panel) |
| Labels follow points, v0.4 step 5b (2026-11-24) | `channelLabel` (`design.ts`): a module channel's label is the allocated point's plant tag and name, else the typed `label`. `plantPinsParam(item, project)` uses it for module views; `ioSchedule` too. `allocate`, `updateDesignPoint`, `deleteDesignPoint`, `deletePlant`, `generateModule` and `renumber` end with `syncPlantViews`, so drawn labels follow at once. The Controllers button leaves Draft's menus; `ControllersDialog.place` switches to Draft |
| To draw, v0.4 step 6 (2026-11-24) | `toDraw` (`design.ts`): field plant in table order and modules in rail order, each with `drawnOn` sheets. `ToDrawView.svelte`: what's left, red, with *Place on sheet*; what's drawn, ticked, with *Place another view*. `src/web/placing.ts` `startPlacing` is the one way to place a plant or module view: Draft, the open (or nearest schematic) sheet, params from the data. `needsPins`, `suggestPins` (a quick-entry line: pins it has, then numbered pins per pinless point, by form) and `setQuickEntry` give pins first. `mergePoints` keeps pinless points a quick-entry line doesn't mention. Draft's Plant window is placing and pins only; Design's Properties gains prefix, information, *power by others* and pins |
| Checks, v0.4 step 7a (2026-11-24) | `src/core/wiring.ts`: `Nets` (conductors plus plant views to `pin` nodes; busbars and distributions left out), `ownPins` (pins not shared with another point), `wiringOf` (no channel, not drawn, direct, via one relay, confirmed, review), `wiringSignature` (FNV-1a of the terminals on both ends' nets and the channel), `confirmWiring`. `IoPoint.confirmed` holds the signature; `allocate` and `tidyDesign` drop it with the channel. `designChecks` (`checks.ts`, run by `checkProject` when `usesDesign`): no channel (with a controller), not drawn, field equipment not in the table (`NOT_EQUIPMENT` aside), to review (`Finding.confirm`). `Finding.design` lets Check's *Show* open the row in Design |
| One hop, v0.4 step 7b (2026-11-24) | `wiringOf` and `designChecks` trace one hop by default (`viaOneRelay`): a `coil` or `timer-coil` with a terminal on one side's nets and a contact of the same relay (`slavesOf`) with a terminal on the other side's, either way round. Tested on LSP-01 with a DI module added (DPS-SF-01 → K8-37 → DI1), with the wrong relay, two relays and a switch all to review |
| Interlocks, v0.4 step 8 (2026-11-24) | `src/core/interlocks.ts`: `interlockExpectations` (one `never` per condition, id `x_<interlock>_<i>`, `interlock` set), `syncInterlocks` (run by `tidyDesign`: made, rewritten, removed; hand-written untouched), `describeInterlock`, `proveInterlocks` (search over each, limit 20 000) and `proofsFromSearch` (from Simulate's Check logic), both keyed by `circuitKey` (FNV-1a of the drawing), `interlockStatus` (not drawn, proved, fails, unknown, unchecked), `mergeProofs`. Ops in `design.ts`: `addInterlock`, `updateInterlock`, `deleteInterlock`; `setExpectation` and `deleteExpectation` refuse generated ones. `editor.proofs` holds the latest (not saved); `checkProject(project, { proofs })` reports what isn't proved |
| Networks, v0.4 step 9a (2026-11-24) | `src/core/network.ts`: `addNetwork` (*LAN n* / *Bus n*, a default protocol), `updateNetwork`, `deleteNetwork` (devices left on none), `putOnNetwork` (comms, the network's protocol), `devicesOn` (row order), `moveOnNetwork` (swaps rows), `networkData` and `networkDiagram` (prims in sheet units: controller, a switch when there's a LAN, LAN trunks of four-a-row devices, bus chains from the controller down the left; runs past 16 or 8 counted). `NetworkView.svelte` draws it with `Prims` beside the networks list |
| Network sheet, v0.4 step 9b (2026-11-24) | `netmap` (Annotate, Tables): draws `networkDiagram` (`networkdraw.ts`, pure) from `GeometryText.network`, which `elementTexts` fills from `networkData`, so it follows Design's networks. `placeNetworkSheet` (`network.ts`) adds a spare sheet *Network diagram* at the end with one, width 146 |
| Points schedule, v0.4 step 10 (2026-11-24) | `pointsSchedule` (`schedules.ts`) with `POINTS_COLS`: by `systemGroups`, a row per point (or per plant with none), type from `pointType`, goes to, controller (`controllerName`), module tag, channel, via and wired from `wiringOf`. *Export points schedule* in Design's top bar downloads it with `toCsv`; MCP `schedules` kind `points` |
| Suggest, v0.4 step 11 (2026-11-24) | `suggestAllocation` (`design.ts`): unallocated points in table order onto the first free channel of their type in rail order, own-type modules before UIO; nothing changed. `acceptSuggestion` allocates the kept lines with `allocate`. `SuggestDialog.svelte`: the proposal, fixed when opened, line by line (keep, change channel), *Accept ticked* or *Throw away* |
| BMS-01 fixture, v0.4.x step 0 (2026-11-24) | `src/bench/bms01.ts` (`buildBms01`), written by `scripts/build-bms01.ts`: a generic BMS panel with invented names, 12 sheets, laid out from coordinates and left untidied as the sprint's "before" picture. Power supply and battery as plant on a sheet with no boundary; three fire alarm relays and an enable two relays deep; two drives on a Modbus bus with their fans; two dampers whose end switches follow their power; a controller of host, PSU, DI-16, UIO-16, AO-8 and DO-8, one sheet each; two comms-only meters on a second bus; long tags; two interlocks (one failing until T1); a backplate and door GA. `bms01.test.ts` checks it builds, fits the area, round-trips, lights 24 V and proves one interlock. Not in the exe |
| Small fixes, v0.4.x step 1 (2026-11-24) | F3 `onNetworkOnly` (`design.ts`), `toDraw().network`, To draw's *On the network*; F8 `BLOCK_HALF` 2 and `fitBlock` after Renumber, a terminal edit and a stamp; T10 `STANDARD_SCALES` in `fitScale`; T16 *Module n* in `moduleTitle` from `slotAddress`; T19 `savedBy` written by `stampSaved` (`storage.ts`), named in the newer-format message with `RELEASES_URL` (`src/core/version.ts`); T21 the README's no-support line |
| Modular doors, v0.4.x step 1b (2026-11-24) | `DoorColumn` / `DoorPane`, `GaSettings.columns` and `pane` (`model.ts`); `doorColumns`, `doorPanes`, `sheetPanes` (mirrored on the back), `shownPane`, `paneOf`, `panesUnder`, `paneName`, `paneRef` and `dimFrame` (`ga.ts`); `gaFrame` with `y0`; ops `splitDoor`, `joinDoorBelow`, `updateDoor`, `setGaSettings({ columns, pane })`; Check for an item across two doors; Sheet settings list columns and their doors |
| Plates behind doors, v0.4.x step 1b (2026-11-24) | `GaSettings.behind` (`{ sheet, pane }`, pane null when its door has gone); `PLATE_MARGIN`, `plateDoor`, `platesOf` (`ga.ts`); ops `addPlatesForDoors`, `setPlateBehind`, `sizePlateFromDoor`, and `replate` keeping plates with their doors through split and join; Check info for a plate larger than its door or behind a door that's gone; the door front names each door's plate sheet, the plate names its door |
| Supplies, v0.4.x step 2 (2026-11-24) | `SupplyType` (`model.ts`) on `IoPoint.gives` / `accepts`; `src/core/supplies.ts`: `SUPPLY_CHOICES`, `parseSupply`, `parseSupplies`, `formatSupply`, `elementGives` / `elementAccepts` (params `gives` on supply and transformer, `accepts` on coil, timer coil, lamp), `supplyChecks` (M11, over `compile` with every switch closed) and `distributionChecks` (F2), both in `checkProject`. F1: `neverOn` (`interlocks.ts`) before each proof and after Check logic; `Proofs.results` and `Proved` gain `never-on` |
| Interlocks, v0.4.x step 3 (2026-11-24) | T1: `interlockExpectations` honours `join` (`and`: one expectation `x_<il>_0` of point on and every condition; `or`: one per condition); `describeInterlock` joins with *and* / *or*; `addInterlockCondition`, `removeInterlockCondition`, `updateInterlock({ at, join })`; the interlock editor's *+ Condition* and *all of / any of*. T11: `provingJob` (`interlocks.ts`) and `editor.proveInterlocks` / `cancelProving`, one interlock at a time with progress |
| Panel wiring and panel devices, v0.4.x step 4 (2026-11-24) | F7: `updateZones` (no boundary: all internal), `placePlantView`, `parseProject`. T3: `PlantItem.inPanel`; `systemGroups` with a first `panel` group; `toDraw().panel`; `setPlantDesign({ inPanel })` and `placePlantView` refuse below the boundary; Check for one below; `pointsSchedule` skips it unless on a channel; `gaCandidates` offers it as a one-item `modules` candidate, `moduleGaSize` and `GA_SIZES.panelPlant` size it, the BOM and the GA layer name it |
| View text, v0.4.x step 5 (2026-11-24) | F4: plant view lines under the box centred and wrapped to `max(box + 3, 12)` at the tag size, `wrapTag` (hyphens only, when needed); `plantViewLayout` groups carry `lines` wrapped to `max(span + 2, 8)` and the band under the boxes grows with them; module channel names wrap likewise (`chLines`). F5: `wrapTitle` for the module title row, growing upwards |
| Movable labels, v0.4.x step 6 (2026-11-24) | T14: `Element.labelAt`, `inLabelBlock` / `block` prims, `labelBlockRect`, `textBounds` (`symbols.ts`); `updateElement({ labelAt })`; the canvas `labelblock` gesture. T7: `labelOverlaps` in `checkProject`. T13: `Segment.numberAt` / `colourAt`, `setWireTextAt`, `pointAlong` / `fractionAlong` / `placedAlong` in `wires.ts`, the canvas `wiretext` gesture |
| A view's width, v0.4.x step 7a (2026-11-24) | T2: `params.span` in `plantViewLayout` (runs spread with equal gaps, pitch 2 within a run); `setViewSpan` (`ops.ts`, a width, null, or `"fit"`); the canvas `span` gesture on a selected view's right edge; *Width* and *Fit to sheet* in Properties |
| Terminals on a side, v0.4.x step 7b (2026-11-24) | T15: `params.side`, `viewSides`, `usesSides`, `sideViewLayout` and `drawSideView` (`symbols.ts`, used when a view leaves its usual side); `setViewSide` (`ops.ts`); *Terminals on* in Properties |
| Sides per group, v0.4.x step 7b (2026-11-24) | T15: `params.sides` (JSON, group → side), `setGroupSide` (`ops.ts`), *Groups* in a view's Properties; laid out by `sideViewLayout` |
| Routing clear of strips and pin rows, v0.4.x step 8 (2026-11-24) | F6: `blockRect` (`routing.ts`): the terminal block one obstacle out to `ROW_CLEAR`; a view's obstacle pushed out past its pin rows; `lessStubs` so the repair pass lets stubs cross the clearance |
| Connector block, socket, motors, v0.4.x step 9a (2026-11-24) | M9: `connector-block` (terminals 2–12, `connectorNames`, `bridged` as one potential, E1/E2 border points, upright text), `GA_SIZES.connBlock`; T17: the socket redrawn with E from the top, `etop` / `eMoved` for older files and their Check line; M8: the motor's `phases` and `picture` |
| Symbols and door devices, v0.4.x step 9b (2026-11-24) | M1: the switch part's `rcd` function; `plug-socket` (ways 1–12, bridged per way); `PlantItem.mark` / `PLANT_MARKS`, `markPrims`, view param `pmark`; Design templates drop foreign `dists` on insert. M5: `GaItem.tag`, `addGaDevice`, the *Device (no schematic part)* Layout tool, its fields in Properties, its BOM row |
| Module commons and tags, v0.4.x step 10a (2026-11-24) | M6: `ModuleInfo.commons`, `sharedPins`, `setModuleCommons` (`controllers.ts`); fixed links in `compile`, joined pins in `Nets`; the view's link line from `pmod.commons`. T9: `controllerMapSlots` (`symbols.ts`) and Renumber tagging modules from their place on the controller map |
| Serial ports, v0.4.x step 10b first PR (2026-11-24) | M7/T5: `PinInfo.port` on a group's pins (`setGroupPort`, `portGroups`), `Network.port` (`updateNetwork`), the port named on the network sheet; the chain from the drawing follows in the second PR |
| Networks from the drawing, v0.4.x step 10b second PR (2026-11-24) | M7: `networkChain` and `networkOrder` (`network.ts`), the network sheet and Design's network view from the wiring when the port is wired, `moveOnNetwork` refusing then; two checks where Design and the wiring differ |
| Terminal strips, v0.4.x step 11 (2026-11-24) | T4: `numbering.strips` and `stripsBySection` at Renumber (`renumber.ts`), `stripAuto` on terminals; `splitGaStrip` (`ops.ts`), parts of one strip in `syncGaStrips`, `stripParts`, `stripLabel` (`ga.ts`) |
| Exports and fit, v0.4.x step 12 (2026-11-24) | T18: `coresPerDevice`; M10: `wireMarkers`, `groupMarkers` (`schedules.ts`) and the marker info in `terminalNumberChecks`; T20: enclosure and leaf fit in Check; the bill of materials line counts schematic parts |
| Stamp links, Duplicate's step, plate text, v0.4.x step 13 (2026-11-24) | T6: templates keep contacts' links out to coils; `stampTemplate` keeps them, returns `kept` and `relink`, shown after a stamp. T8: `TagStep` in `stepTag` and `duplicatePlant`. T12: `GaItem.textAt`, `plateTextLayout` |
| Supply load, v0.4.x step 14 (2026-11-24) | M12: `va` and `ratingVa` parameters, `IoPoint.va` / `ratingVa` / `efficiency`, `ModuleInfo.va`, device `va`; `supplyLoads`, `loadText`, `usesLoads` (`supplyload.ts`); Simulate's Supplies list and figures beside supplies; Check's undrawn count and over-rating warning |
| Wire colours and relay pins, v0.4.x step 15 (2026-11-24) | M3: `Project.wireColours`, `conductorLooks`, `functionRows`, `setFunctionColour` (`wirecolours.ts`, `ops.ts`). M4: device `relayPins`, `parseRelayPins`, `relayPinMarks` (`xref.ts`) into `GeometryText.pins`; on- and off-delay contacts' tag moved clear of the mark |
| Version 0.4.5 (2026-11-25) | After the v0.4.x sprint the version moves from `0.4.0-pre` to `0.4.5` (`package.json`, read by `src/core/version.ts`), and each test build after moves the last number on, so a build and the files it saves say which build it is. File format unchanged |
| v0.5 start, step 0 (2026-11-27) | Version `0.5.1`: the last number counts the PRs under 0.5. No backwards compatibility before release (A30): the test-build mapping (`preRelease()`) is gone and `parseProject` refuses any file whose format isn't this build's, with `notOpened()` naming the Ferrule that saved it (`savedBy`), or saying it's from an older or newer one when the file doesn't say. A build that changes what a file must hold moves `FORMAT_VERSION` on; it's 4 from here, so files from 0.4.5 and earlier say they need that build. The v0.5 plan, list, specification and design notes are in `docs/` |
| Small fixes, v0.5 step 1 (2026-11-27) | A4: Schedules' empty IO points message. A13: *Lamp test terminal (LT)*. A14: `Ctrl`+click keeps the part being placed (`Canvas.svelte`). A25: `poleMates` pairs every push button pole by `pushPoles`. A40: `localGeometry` flips the symbol but moves the label block whole, in its own order, to where flipping puts it. A45: `Storage.remove` moves the `.bak` with the file. A47: an isolator's operator is rotary, door or key; anything else draws as rotary. A49: `Storage.create` dates a new project (`dateText()`, day first, as *Add revision*). A53: `Esc` while a window is dragged cancels the drag (`Modal.svelte`). A54: align lines up with the last one clicked (`align.ts`). A59: *Place parts…* closes off a GA sheet. A61: Properties wraps, never scrolls sideways. A74: `duplicatePlant` blanks a copy's description; inserting a Design template keeps the template's |
| Builds, v0.5 step 2 (2026-11-27) | A11: CI builds `ferrule-linux` beside `ferrule.exe`, and `scripts/smoke-test.ts` runs each end to end (start on a scratch folder, create and open a project, add the example, print a sheet). A22: `publish.yml`, run by hand (D5), builds and smoke-tests both at the commit picked and publishes `v<version>` as a pre-release holding `ferrule-windows-v<version>.zip` and `ferrule-linux-v<version>`; a version already published is refused; *dry run* publishes nothing. Making one the release is done by hand on GitHub. The README's download link goes to the list of builds (D4) and it says how to run Ferrule as a service |
| Windows, v0.5 step 3a (2026-11-27) | A32: `DOCKABLE` holds every window, by the test of a window (opened from a button, closed only by closing it): Place parts…, Project…, Settings and help join the eight, help as a window of its own (`HelpDialog.svelte`). Prompts and the two panels (Properties, the Simulation panel) float. A64: `zoneAt` gives an edge within 80 px (or a quarter of a small tile) or nothing, and `dropOn` only splits: nothing is dropped in the middle to replace a tile. A73: window and box places are kept in memory for the session (`places.ts`), not in the browser's storage |
| Row two and sheets, v0.5 step 3b (2026-11-27) | A34: row two runs undo and redo, Fit and Split, align and distribute, Select, then the workbench's own, Check, Expectations…, Schedules first (D8). A35: Draft greyed on spare and GA sheets, Layout on any sheet that isn't a GA (D7), each with a tip; the workbench follows the sheet. A33: *GA sheet…* in the sheets' `▾` menu opens `NewGaSheetDialog`, the form Layout's browser had; `setGaSettings` lets an empty sheet change to and from Detail (scale 1) and refuses otherwise with the reason |
| One Contact, one Coil, v0.5 step 4a (2026-11-27) | A36: `contact-no`, `contact-nc` and `contact-co` are one `contact`, its kind in `params.contact` (`contactKind()`); *Belongs to* is gone (unlinked it's K); *Instantaneous* shows only on a timer's contact. A37: `coil` and `timer-coil` are one `coil`, `params.type` relay, contactor or timer (`coilType()`, `isTimerCoil()`), the timer's settings shown only on a timer. `ParamDef.when` takes the project and `hideOff` hides a setting that doesn't apply. A39: `SymbolDef.noRotate` on contacts, coils, push buttons, selectors, isolators, fuses, lamps, the transformer, the motor and the connector block: `rotateElements` skips them (refusing when nothing else turns), placing ignores `R`, Properties offers no Rotate (D9: the rest still turn). File format 5; the examples are rebuilt by their scripts |
| The Selector, v0.5 step 4b (2026-11-27) | A41: `POLE_CHOICES` by positions, offered through `ParamDef.optionsFor`; `tidySelector` (in `normaliseParams`) puts a pole on a choice its positions don't have back to its default. A42: the drawing takes each pole's state from the position it's in (`__pos`), not from the whole switch being off 0. A43: `params.changeover` makes every pole a changeover (never on a 4 position), so no set-up gives two terminals one number; the wire tool keys its terminal dots by position, and Check reports a part with two terminals of one number (CK-50). A46: the part is *Selector*; *4 position* has positions 1 to 4 (Simulate indexes 0 to 3, named `pos1` to `pos4`), each pole closed in one. File format 6 |
| Connector block, motor, legend, colour, v0.5 step 4c (2026-11-27) | A48: `params.columns` (`connectorColumns()`): two columns as before, one down the left, three or more a wide block of two rows (widening to fit), E1 and E2 at its ends. A56: the motor's `picture` is `type`, and `SymbolDef.nameFor` / `partName()` name the part from it (Properties' heading, the legend). A55: the legend names each kind (`nameFor`, contact and coil kinds, a timer by its function), draws strip lines and screens at a set length as it did blocks and rails, and scales a symbol over 14 × 6 units down to fit, its text at full size. A24: `poleMates` carries a colour between the pins of a switching (`contact`) point on a plant or module view. File format 7 |
| Project settings, v0.5 step 5 (2026-11-27) | A50: `Project.numbering` and the Sequential scheme are gone; `assign` gives position addresses only. A51: `stripsFollowOn` (in place of `stripsBySection`) walks the schematic's terminals by sheet, then left to right, then down: one typed (no `stripAuto`) starts a run, the rest take the run's strip; a terminal placed with no strip given is `stripAuto` from the start. A52: *Wire colours by function* is a section of the Distribution window. A1: the title block's top row is Sheet, Job no. and Client, 24 mm each. File format 8 |
| A supply's tag, v0.5 step 6a (2026-11-27) | A23: `Distribution.tag`, given from 1 by `nextSupplyTag`, set in the Distribution window. `supplyOf(project, conductor)`: a wire on a block or rail assigned a tagged supply; Renumber gives it the tag before the terminal and position rules, and its markers say it. A block or rail shows `name tag`. Check: two supplies with one tag (error); a block or rail on no supply (info). Link arrows lose `dist` and `ref`. File format 9 |
| Blocks and rails, v0.5 step 6b (2026-11-27) | A23: the control rail is the **power rail**, drawn by `voltageBand(distribution)` (`model.ts`: extra-low to 50 V AC / 120 V DC, as BS 7671) at 0.35 or 0.5 mm, the band passed in `GeometryText.band`; a distribution block at 0.7 mm. `blockWays(project, el)` (`wires.ts`): the wires drawn onto a block. `Device.ways`; Check warns when a block's device has fewer (`blockWaysChecks`) and when a wire joins blocks or rails on different supplies (`supplyJoinChecks`, by conductor). The bill of materials gives each block a line with the ways it needs. File format 10 |
| A supply joined only by its wires, v0.5 step 6c (2026-11-27) | A57: an incoming supply's `dist_<terminal>` and a supply out's `IoPoint.dists` are gone, with their pickers, `netJoins`' joins for them and `supplyBypasses` (CK-20). `compile` (`sim.ts`) settles the stand-in supply after the links: a distribution whose blocks a plant supply out reaches through any link, whatever its state, isn't stood in for, and the out's `Supply.dist` is the first it reaches (so a battery and its UPS on one bus aren't a short). File format 11 |
| Title block rows, v0.5 (2026-11-27) | A1 laid out again (`titleblock.ts`): Sheet, Job no., Checked in thirds; Drawing ref., Drawn in halves; Client across. No file change |
| Design: Properties shows the thing picked, v0.5 step 8a (2026-11-27) | A69: the Table view is the Plant view (`designView: "plant"`). `DesignProps.svelte` shows a plant, or a point (`designPick.point`, picked from its name across), never both: a point's form, signal, channel and wiring, its terminals with *Terminals…* (`editor.terminalsOf`), how it simulates, and its interlocks and expectations. `+ Point` adds a point with form `none` (`addDesignPoint` with no form). `PlantItem.enabledBy` and `source` are gone. File format 14 |
| The Terminals window, v0.5 step 8b (2026-11-27) | A67: `TerminalsDialog.svelte` lays out a plant item's or a module's terminals (`editor.terminalsOf`, `openTerminals`) and groups them into points: *Add terminal* numbers one on (`nextPinNumber`), rows drag to reorder (`movePin`), the one line at its foot; Generate only on an IO module, saying first what it makes (`patternSummary`; a `-` in a pattern skips a number). The Controller view shows every module on the rail; `+ Module ▾` (`AddModuleMenu.svelte`) adds one; `ControllerProps.svelte` holds a module's, channel's, slot's or the controller's details, with *Save as device*. `PointsDialog.svelte` and `ControllersDialog.svelte` are gone. No file change |
| Adapters and marks, v0.5 step 8c (2026-11-27) | A68: `ModuleType` gains `adapter`: no channels, added with no terminals (`pattern: null`), no Generate, a generic GA size `ctrlAdapter`. A66: `PlantMark` is `fan`, `pump`, `valve`, `damper`, `meter`, `power-supply`, `battery` or `other`, with `PlantItem.markText` (up to four letters, `markLetters`) kept only with `other`; the view carries it as `pmarkt`. `markWidth` / `markPrims` (`symbols.ts`): one or two letters in the circle, three or four in a lozenge of the same height; the fan and pump are the motor part's pictures, small. File format 15 |
| Devices picked in Design, v0.5 step 8d1 (2026-11-27) | A70: `Element.device`, `Project.stripDevices` (by strip name) and `PlantItem.device` (modules included) hold what each thing is; `GaItem.device` and `ModuleInfo.device` are gone, and `gaItemDevice` reads a GA item's from what it places. `setDevices(project, keys, id)` (`ops.ts`) gives `el:`, `strip:` and `plant:` keys a device, refusing one that doesn't suit (`deviceKeySuits`), and refits what's placed. `deviceRows` / `newDeviceFor` (`devicerows.ts`) make the Devices view (`DevicesView.svelte`, `DeviceProps.svelte`, `LibraryDialog.svelte`); `DevicesDialog.svelte` is gone and Layout only shows a part's device (`editor.showDevice`). A strip's device is one terminal. MCP `devices`. File format 16 |
| What a thing takes, gives and draws is its device's, v0.5 step 8d2 (2026-11-27) | A38: a device has `takes` ({v, kind: ac, dc or both}), `va`, `gives`, `ratingVa`, `efficiency`, `poles` (`deviceSays(kind)` says which it shows). A coil's, lamp's and transformer's params, a point's `accepts`, `va`, `gives`, `ratingVa`, `efficiency`, and a module's `va`, `maker` and `model` are gone; `supplies.ts` and `supplyload.ts` read the device (`elementGives`, `plantGives`, `plantTakes`). A72: the Incoming supply's `gives` is a number and `givesKind`, with no rating. A70: *Relay pins* (`relayPinMarks`) are gone; `polesChecks` (CK-55). A31: CK-19 is a warning counting what has no device. Templates carry `devices`. File format 17 |
| Networks by kind, proofs on entering Simulate, v0.5 step 8e (2026-11-27) | A65: `AddNetworkMenu.svelte` (`+ Network ▾`) offers LAN or bus; `editor.networkPick` holds the Network view's pick. A75: `circuitKey` (`interlocks.ts`) hashes only the circuit (parts less their describing params, wires' ends, plant points' forms, pins and follows, interlocks, commons, distributions' kinds); `editor.proveStale()` proves what's out of date on entering Simulate, in the background; the Simulation panel shows progress and *n of m proved*. No file change |
| Layout: enclosure and plate, Fit, a BOM table, v0.5 step 9 (2026-11-27) | A58: a backplate sheet's `enclosure` is the enclosure; `GaSettings.plate` types the plate over, else `plateRect` puts it 25 mm in, centred. `gaFrame` shows the enclosure with `x0`/`y0` set so positions are the plate's; `dimFrame` measures from the plate; Check's fit uses the plate. Plates behind doors take the door's opening as their enclosure. A60: `fitScale` is any scale to one decimal place, never past 1:1; a frame has *Fit* (`fitZoom`). A71: the `bomtable` part (*Tables*) draws `bomTable` from `billOfMaterials` (`GeometryText.bom`). File format 18 |
| Projects by file name, v0.5 step 10a (2026-11-27) | A17: `Storage.create(name)` makes `<name>.ferrule` as typed, with no title; `fileNameProblem` (`core/filenames.ts`) refuses illegal names (Windows' rules everywhere, D2). A8: `fileKey(name)` (letters and digits, lower case) is how names compare and the project's id; `Storage.path(id)` finds the file whose name has that key; `taken` refuses a second; `duplicate(id, name)` and `add(name, project)` (the example) go through it. The file's name is sent as `x-ferrule-file` and shown in the top bar. MCP `create_project` takes `name`. No file change |
| The project list's files, v0.5 step 10b (2026-11-27) | A21: `Storage.renameProject(id, name)` renames the file where it is, with its `.bak` (and later its backups), refused while `isOpen(id)` (an editor's events stream is subscribed; the stream unsubscribes on the request's abort signal). A16: `deleted()` lists `projects/Deleted`, reading the name and time back from `<name> <stamp>.ferrule`; `restore(file, name)` goes through `newName`; `purge(file)` removes the file and `.bak`; only a file listed there is accepted. A9: `upload(fileName, text)` parses as opening does, then `add`. One `move()` (rename, or copy and remove across drives) for all of them and *Delete*. No file change |
| Rolling backups, v0.5 step 10c (2026-11-27) | A12: `Project.backups` {every, keep} (format 19; D1: 30 minutes, 10). `Storage.save` then `backUp`: in `Backups` beside the file, `<name> <stamp>.ferrule`, taken when the newest is old enough and differs from the file, the oldest removed past `keep`. `backups(id)` lists them; `restoreBackup(id, file, name)` copies one into the projects folder through `newName`; `renameBackups` moves them with *Rename…*. The clock is the Storage's `now`, for tests. Settings under *Project…*; the list's *Backups…* window. File format 19 |
| Running, v0.5 step 11 (2026-11-27) | A5: when a port is taken, `ferruleAt(address)` asks its `/api/health`; a Ferrule there is opened in the browser and this one stops (with `--mcp`, relayed to), anything else is passed over as before. A10: `--mcp <address>` (`ferruleAddress`: no scheme is `http://`, no port is 4810) relays stdio to that Ferrule's `/mcp` and starts none. Status opened from another computer gives that computer's `--mcp` settings. The smoke test runs the build a second time. No file change |
| Close, v0.5 step 12 (2026-11-27) | The functional specification read through for 0.5.28: nothing crossed through, statements about pre-v0.4 files and the project id brought up to date. CSVs and Claude's PDFs fall back to the file name. README screenshots retaken. No file change |
| Edits on a copy, menus over the workbench (2026-11-27, QA on 0.5.28) | `Editor.apply` runs an operation on a plain copy of the project and swaps it in, as `restore` does for undo. An operation run on the `$state` proxy could lose an edit (`(p.list ??= []).push(x)`: *Add the controller* on a new project) or fail (`structuredClone` refuses a proxy). Model code copies with `clone` in `model.ts`. The top bar is `position: relative; z-index: 25`, above the workbench (the dark theme's filter makes each a layer of its own) and under windows (41 and up). `fixedAt` places a bar menu and corrects for a filtered ancestor. No file change |
| One wire label, turned text, v0.5 step 7a (2026-11-27) | A26: `wireTexts` (`wires.ts`) lays out number then colour in the reading direction around one point (`labelAround`): the longest leg's middle, or `Segment.labelAt`, set by `setWireLabelAt` (`numberAt`, `colourAt` and `reverseSegment` gone). The function no longer prints. A29: `SymbolDef.turnsText`; `nextRotation` and `allowedRotation` keep a text level or at 270, where `localGeometry` turns its prims and makes its text vertical. File format 12 |
| Link ends, v0.5 step 7b (2026-11-27) | A27: the `offpage` part is the `link` symbol (`palette: false`): outlined head (source) or notched tail (destination), struck through until linked, terminal at its origin. `WireEnd` gains `{free}`; `wire()` makes the link end, turned by `linkEndTurn`, and links it when carried on (`linkTo`). `connect` refuses a second wire to one; `dropOrphanLinkEnds` removes one left with no wire. The join of an arrow sitting on a pin is gone (conductors, network). `labelOnLinkEnd` / `wireLabelOf` (`wires.ts`): a wire too short for its label leaves it to its link end (`GeometryText.wireLabel`). File format 13 |
| Markers per connection, v0.5 step 7c (2026-11-27) | A28: `wireMarkers` (`schedules.ts`) skips a junction or a link end as a place for a marker, and never takes one for a field core's field end, so a wire across two sheets has a marker at each real end. No file change |
| v0.6 start, step 0 (2026-11-29) | Version `0.6.0`: the last number counts the PRs under 0.6. The v0.6 plan (`design-v0.6.md`), its list (`enhancements-v0.6.md`, E1 to E48 less E9) and the pictures the list names are in `docs/`. File format unchanged |
| Small fixes, v0.6 step 1 (2026-11-29) | E8: a white core's edge in *Colour check* is `.cc-edge.white`. E10: `delta-p` in `PLANT_MARKS`, drawn by `markPrims` as *Other*'s two letters. E12: `DEFAULT_BACKUPS` keeps 3. E21: `goTo(id, { workbench })` sets `mode` from the item (GA item, annotation, part or wire); Check's *Show* asks for it, and leaving Simulate that way stops the simulator. E22, E34: the dark rule names `.browser-tab`, `.docked` and `.tile > .bar`, and `.table-view` only where it isn't inside a window. E32: *Fuse*. E33: *Markers* opens grouped. E39: the Browser's `max-height` in place of `bottom`. E40: *terminals* in the interface |
| Docking and the bars, v0.6 step 2a (2026-11-29) | E35: `dockTargets` and `targetAt` (`tiles.ts`) replace `zoneAt` and `DOCK_BAND`; `docking.over` shows a tile's guides, `docking.hint` the half it would take. E37: the tile bar's drag past 5 px undocks the window and `handDrag` gives the drag to its floating `Modal`, whose drag listens on the page; `Esc` restores the tiles. E36: row one shows the title only, `compactBar` turns the workbench `LabelButton`s to icons when the row overflows (measured by a `ResizeObserver`), row two wraps. E38: `.tabs`, `.buttons`, `.actions` wrap in any window, a container query stands tabs in a column |
| Check's count, paper, keys, project rows, v0.6 step 2b (2026-11-29) | E31: `Editor.findings`, worked out by `runCheck` 0.7 s after `scheduleSave`; `checkBadge` and `countFindings` (`checkcount.ts`) for the button (`LabelButton.badge`); the Checks window's row of counts filters it. E42: `settings.paper` and `paperColour()`, `PAPERS`; `--paper` set on the canvas's wrapper. E20: `paletteItems`, `GA_TOOLS`, `partKeys`, `pickItem` (`partkeys.ts`) and `settings.partKeys`. E23: `ProjectSummary` gains `panelName`, `client`, `revision`; `/api/projects/:id/first-sheet`; `SheetThumb.svelte`; the row's `⋯` menu |
| Terminals 3 apart, v0.6 step 3a (2026-11-29) | E1: `PLANT.pitch` is 3 (how far apart terminals are) and `PLANT.box` 2 (how wide a box is drawn); `groupBracket()` draws a named group's bracket on every side, `plantViewLayout().bracket` and `sideViewLayout().bracketOn` give its room. `CELL_PITCH` (`blocks.ts`) is 3; `CELL_HALF_W` stays 1. The fixtures wire their field devices straight down |
| Parts, v0.6 step 3b (2026-11-29) | E5: `SymbolDef.flips` and `canFlip()`/`drawnFlip()`; `setFlip` in place of `flipElements`, the `F` key gone, a *Flip* tick in Properties; `noRotate` on everything that no longer turns, `turnsText` on the tables, `followsWire` on the link end, turned by `turnLinkEnds()` (`routing.ts`); a plant view flips about its box's middle (`flipAxis`); prims marked `stay` (a selector's legend) don't flip. E2: the `connector-block` symbol is the earth block: `terminals` 2–24, `strip`, a hidden `horizontal` that `R` switches; `connectorColumns` gone. E6: `viewLeastWidth`, `viewWidth`; the mark inside a typed width; the width handle gone. E7: the transformer in form 2 with an earth terminal `E` and `safety` in place of `screen` |
| Places, v0.6 step 3c (2026-11-29) | E13: the link symbol's place (`{xref}`) is `block: true` and sits over its label, at the same x and anchor; with no place it isn't drawn, so the label alone keeps the wire's line. E26: `linkPlace(page, el)` (`xref.ts`) is sheet-column plus `collisionSuffix()` over the link ends in that column, top down, worked out on every draw; `xrefText`, *Go to*, *Continues at* and *Link…* use it. E28: `otherViewPlaces()` (`modules.ts`) gives a view's other views' places, carried as `GeometryText.views`; `tagWithPlaces()` lays the tag and the bracketed list in runs (`TextSeg`), wrapping at commas, `segPrims()` draws a line of runs centred or from the left, `titleSegs()` draws a module title's list smaller, and `lineOffsets()` spaces lines by each one's own size. `moduleTitle()` puts the list after the tag and drops *continued from*. E46: `fanIn(page, route)` (`wires.ts`) returns the drawn points of each wire sharing a terminal from one side (`fanOffsets`: 1 apart, four or more within ±1), the route kept as it was; `Sheet.svelte` draws them, Colour check included, and `fannedTextAt()` moves a label on a moved run; Canvas picks and outlines along them. BMS-01's boundary, 0 V rails and field row move up 3 units (`BOUNDARY`, `FIELD`) so the views' text fits on the sheet. | Drawing only: nothing new in the file, no `FORMAT_VERSION` change. |
| Wire colours by leg, v0.6 step 4a (2026-11-29) | E3: `Project.wireColours`, a conductor's and a distribution's `function`, the bar's *Function* param, `conductorLooks()`, `functionRows()`, `distributionFunction()`, `functionColour()`, `FUNCTION_ROWS` and `WIRE_FUNCTIONS` go; `barColour()` is what a block or rail gives. E4: `Segment.colour` holds each leg's colour and `Conductor.colour` goes. `legcolours.ts`: `fillColours(project, { legs, bars })` fills the uncoloured legs reachable from what was drawn or coloured, a wave at a time, each taking the one colour it's connected to (end groups joined at a terminal, a tee, `bridged`, `poleMates()` and linked link ends; a block or rail gives its colour at its tap without joining its wires); `connectedOfColour()` finds the legs the question changes. `connect()` fills from the new leg, `splitSegment()` gives both halves the colour, `updateElement()` fills from a block or rail given a colour or a distribution, `updateDistribution()` from its blocks and rails. `setWireColour(…, { connected })`, `wiresAlsoRecoloured()`, `recolourFromBars()` and `barsOn()` in `ops.ts`; the question is `editor.ask` (`Ask.svelte`), asked from `colourask.ts`. `legLabels()` (`wires.ts`) is what each leg prints. | `FORMAT_VERSION` 20: colour on each wire, none on a conductor, no functions or table. |
| A core's stripe, v0.6 step 4b (2026-11-29) | E47: a stripe is held in the colour's code, a second colour after the first (`BuWh`), as green-yellow is, so it's passed on with it and drawn by `coreCss()` as it was. `coreParts()` and `coreCode()` (`wirecolours.ts`) split and join a main colour and its stripe; `colourText()` writes it with a slash (`Bu/Wh`, `Gn/Ye`) for the label (`legLabels()`) and the markers' new *Colour* column; `colourCode()` reads `Bu/Wh` too. `ColourSelect.svelte` is the pair, for a wire and a distribution. | No file change: a two-colour code was already held. |
| Supplies, v0.6 step 4c (2026-11-29) | E29: `Supply` (name, voltage in volts, `SupplySystem`) holds its conductors; `Distribution` is now a supply's conductor (`supply`, `role`, name, tag, colour), `kind` and the free-text voltage gone. `SUPPLY_SYSTEMS` lists each system's roles; `ROLE_SLOT` is where a role goes when the system changes (Line and L1 and +V one place, the returns another); `roleFeeds()` is what Simulate reads. `voltageBand()` reads a supply. `addSupply()` makes the conductors to suit; `updateSupply()` changes the system keeping what still has a place; `deleteSupply()`; `updateDistribution()` is a conductor's name, tag and colour; `conductorsOf()`, `conductorLabel()`. A block or rail on a conductor drops its own name and colour (`pickedSupply()` in `ops.ts`), and the params are hidden there. The Incoming supply part has `supply` and a hidden `system` kept from it, so its arrows (terminals by role, `roleTerminal()`) are drawn without the project; `GeometryText.names` prints the conductors' names. `elementGives()` reads the supply, and `voltageAcross()` (`supplies.ts`) what's between two of its conductors for CK-15, within 3%. Templates carry whole supplies, matched by name and then role. `SuppliesDialog.svelte` in place of `DistributionDialog.svelte`; Claude's `add_supply` and `update_conductor` in place of `add_distribution`. | `FORMAT_VERSION` 21: supplies, conductors by role, an Incoming supply's supply. |

## 16. Open questions

- Two-letter IEC 81346-2 subclass codes (needs the full standard; we only have the preview).
- BS 3939 prefix table (needs a copy of the standard).

## 17. CI

GitHub Actions, in `.github/workflows/ci.yml`. Runs on every push and pull request:

1. Set up Bun.
2. Install dependencies.
3. Type-check.
4. Run tests (core module: numbering, cross-references, checks, simulator).
5. Build the UI, then `ferrule.exe` on Windows and `ferrule-linux` on Linux, each smoke-tested end to end (`scripts/smoke-test.ts`) and attached to the run.

Builds are published by `.github/workflows/publish.yml`, run by hand only (v0.5 A22): the same checks and builds, then `v<version>` on the releases page, marked pre-release.

Later: render the LSP-01 benchmark and compare it against a stored result, so layout changes are caught.

## 19. First build plan (agreed 2026-11-20)

- **Scope:** milestones 1–3 (skeleton, wires with routing, pages + title block + A4 PDF export). Stop for review after that.
- **Git:** one branch and pull request per milestone; the user reviews and merges. CI must pass on each PR.
- **Delivery:** a portable Windows .exe built with `bun build --compile`. The user double-clicks it and opens the browser. Nothing to install on the Work PC.
- **Drawing defaults:**
  - Plain black and white.
  - Terminal markings: A1/A2 on coils, 13/14 on NO contacts, 21/22 on NC contacts, L/N on lamps.
  - Control rails: 24 V AC, labelled CCT and 0V. Further control circuits are CCT1, CCT2 … as needed.
- **Symbols:** IEC 60617 shapes in our own plain style.
- **Reference drawings** stay in the user's C:\Temp\eCAD folder and are never committed.

## 18. References

- IEC symbol shapes for reference: https://symbols.radicasoftware.com/225/iec-symbols (draw our own; don't copy files unless the licence allows reuse).

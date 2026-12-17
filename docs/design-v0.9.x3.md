# v0.9's fourth build: terminal strips, jumpers, the hotbar and the workbench keys (8 entries, one build)

*Written 17 Dec 2026, from `main` at 0.9.54 (v0.9's third build). The list is `docs/enhancements-v0.9.md` (`enhancements.md` in `C:\Temp\eCAD\v0.9.0 Notes\`), entries **E72 to E79**, logged and ruled 17 Dec 2026, E73 to E75 from the mock-ups, E79 in chat while the build was under way. Where the list and this plan disagree, the list wins and this plan is corrected.*

The user asked for all seven in one build the same morning, ahead of testing 0.9.54: none of them depends on that test.

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md`.
2. The list, E72 to E78, in full, and the entries they name: v0.8 E316 (a strip as built, its window and set-up), v0.8 E317 (terminal markers), v0.9 E24 (a strip built up in the pack), v0.9 E18 (the 3D view), v0.6 E20 (the number keys), v0.8 E322 (which workbench a sheet opens in).
3. `docs/functional-specification.md`: the strip, pack, 3D, keys, workbench and terminal statements each entry leads to.

## 2. Ground rules

- **The version** goes on from `0.9.54`: step 0 is `0.9.55`, and each PR after it moves the last number on by one, so the build is `v0.9.62`.
- **Entries are named with their version** in code, tests, the specification and commits (*v0.9 E72*).
- **Rules that stand:** R6 (a jumper is held once, on the drawing's terminals, and edited from the schematic or the strip window), R9 (a strip's ends and markers stay ticks that start off), R40 (the entries' names: *Jumper*, *Connection* with *Screw*, *Spring clamp*, *Push-in*, the hotbar, *Fused terminal*), R42 and R43 (the format moves twice, step 4 and step 5; the examples and KS-01 are rebuilt), R45.
- **No rule is turned round.** E77 changes a behaviour (a workbench's button greyed on a sheet it doesn't work on), not a rule; E78 takes a terminal type away (*Switched fuse terminal*), not a rule.
- **One build,** when step 7 is merged, as `CLAUDE.md`'s *Builds* says, with `qa-v0.9.62.md` in the v0.9 folder and the change log on its release.

## 3. The order of work

| Step | Entries | Moves on a print |
|---|---|---|
| 0 | The fourth build set up: this plan, E72 to E78 in the list, the version, `CLAUDE.md` | None |
| 1 | E72, E78 | CP-01's sheets with a switched fuse terminal (drawn as a fused terminal) |
| 2 | E77 | None |
| 3 | E76 | None |
| 4 | E74, part a: *Connection* on terminal devices | None |
| 5 | E75: jumpers | KS-01's jumper case (a new sheet or a case added to its strip sheet); a sheet with a jumper draws its bracket |
| 6 | E74, part b: the strip window; E79 | None |
| 7 | E73: the pack's strip steps | None on a sheet (the pack isn't a sheet) |
| — | **Build v0.9.62** | |

## 4. The steps

- **Step 1, E72 (`panel3d.ts`), E78 (`symbols.ts`, `strips.ts`, `ga.ts`, `schedules.ts`, `sim.ts`, `simpanel.ts`, `conductors.ts`, `cp01.ts`).** A door device through the door stands 3 mm proud of what's under it: its label plate where one on the door's front lies under it, else the door's face. *Switched fuse terminal* goes from a terminal's *Type*; a fused terminal disconnects at its fuse. CP-01's switched fuse terminals become fused terminals.
- **Step 2, E77 (`EditorView.svelte`, `benches.ts`, `keys.ts`).** Alt and 1 to 6 change workbench in the bar's order (Design, Draft, Annotate, Layout, Simulate; the sixth is Verify's, v0.10's, and does nothing yet); the bar and the keys' list say each key. No workbench's button is greyed: one that doesn't work on the open sheet goes to the last sheet worked on in it this session, else the nearest of its kinds by number; with none of its kind, it says so and stays.
- **Step 3, E76 (`partkeys.ts`, `Palette.svelte`, `GaPanel.svelte`, `SettingsDialog.svelte`, a new `Hotbar.svelte`).** Six squares across the foot of the sheet's tile, one bar a workbench with a list (Draft, Annotate, Layout), empty to start, translucent, more see-through while a part is held; keys 1 to 6 pick them. A part or tool dragged from its list onto a square sets it; a square's part dragged off the bar clears it; one dropped on a full square replaces it. A Draft or Annotate part pressed in its list and let go on the sheet is placed there. Settings' *Part keys* list goes; *Show the hotbar* takes its place.
- **Step 4, E74 a (`devices.ts`, the Devices window, `checks.ts`).** A terminal device (terminal, fused, disconnect, earth) has *Connection*: *Screw*, *Spring clamp* or *Push-in*, set in Devices; it's in the device's line on the bill of materials and in the pack's pick list. A terminal device with none set: Check warns. Format 92.
- **Step 5, E75 (`model.ts`, `strips.ts`, `ops.ts`, `symbols.ts` or the sheet's drawing, `Props.svelte`, `schedules.ts`, `checks.ts`, KS-01).** A jumper is held once, on the drawing's terminals it goes over (`project.jumpers`: its terminals, by id, and its device), neighbours of one strip on one conductor. On a schematic sheet it's drawn as a thin bracket just under its terminals' boxes; a run over two sheets draws each sheet's part, open at the end that carries on. Picked on a sheet: two or more neighbouring terminals of one strip give *Add jumper* in Properties; a terminal on a jumper says which and gives *Take off*. On the bill of materials: the jumper's device, or *Jumper, n way*. Check: a jumper whose terminals are no longer neighbours, or no longer one conductor, is an error. Format 93. KS-01 gets the case.
- **Step 6, E74 b (`StripWindow.svelte`, `StripDrawing.svelte`).** The window after Design's pattern (Equipment's: a head with the strip's tag and counts, toggles *Strip*, *Jumpers*, *On the bill*): the pieces to drag down its left (end clamp, end plate, marker carrier, jumper, then the terminal devices from Devices); the strip drawn large, each terminal's kind by its look (fused with its carrier, disconnect with its orange knife), levels as bands upper first, markers by tag; a device dropped on a terminal (or a picked run) gives it that device, and a row's × takes it off; an end, carrier or plate dropped on the strip sets the strip's tick for it; a jumper dragged across terminals adds one; *Jumpers* lists them with Ferrule's suggestions (neighbours on one conductor, not jumpered). The terminals stay the drawing's.
- **Step 6 also, E79 (`ops.ts`, `Props.svelte`, `GaProps.svelte`).** *Split strip after this terminal* on a terminal in Draft: the terminals after it in the strip's order take a new strip's name, picked in a small window (the next in the run where it's free; the strip's own letter suffix, *X0A*; the next in the run with the strips after it moved up one; or typed), its set-up copied from the old strip's. Refused inside a jumpered run. Layout's *Split here* becomes the same split (a new strip, on the next rail down), so a strip's tag points to one place.
- **Step 7, E73 (`buildpack.ts`, `PackPrint.svelte`).** A strip's step: its pick list (every piece and how many, markers listed by tag), then the fitting list: line number, marker (the terminal's tag), what to do; a jumper its own line straight after the last terminal it joins; the whole backplate small in the left column under the pick list; the strip drawn across the foot, this page's pieces solid, earlier pages' pale, later ones faint. Over more than one page: *Step n (continued)*, the pick list on the first page only, the overview and strip on every page, numbers running on; a page breaks early to keep a jumpered run together, unless the run's longer than a page.

## 5. Built as drafted, to be judged in testing

1. **E77, a workbench with no sheet of its kind** (Layout with no layout sheet yet): it says so and stays, rather than making one.
2. **E76, dragging onto the sheet** is for Draft's and Annotate's parts, which place with one click; Layout's tools go on the bar by dragging, and are used by a click as now.
3. **E75, a jumper's bracket** is drawn only where its terminals are drawn side by side; terminals drawn apart on a sheet show the bracket under each, joined by nothing, as a run over two sheets is.
4. **E74, an end plate dropped between terminals** turns on the strip's end plates (where the profile changes and at its open side): the strip holds no plate at a place of its own.

## 6. Changed during build

- **Step 1 (PR 497), E72:** the head's 3 mm is `DOOR_HEAD` (`panel3d.ts`), counted from a label plate on the door's front that overlaps the device's box, else the door's face. A device inside the door (on its back face) is unchanged.
- **Step 1, E78:** *Switched fuse terminal* is gone from *Type*, its drawing (the knife with a fuse on its blade) with it; `strips.ts`, `ga.ts`, `schedules.ts`, `sim.ts`, `conductors.ts` and `simpanel.ts` no longer name it. No fixture drew one, so no print moves (the plan's §3 said CP-01's might). A file with one isn't converted: the format moves at step 4, so no file from before this build opens (R43).
- **Step 2 (PR 498), E77:** the digit is read by its key's code (`Digit1` to `Digit6`), not its character, so it's the same on any keyboard layout. Alt with a number in Linux Chrome can't be tried here (the browser's own tab keys aren't in a headless browser): it's on the QA list to try. Picking a workbench sets the workbench last used on the sheet's kind to it before the sheet changes, so v0.8 E322's rule doesn't switch it straight back.
- **Step 3 (PR 499), E76:** a part is on the bar once: dropped on a second square it moves there. The bar sits 14 px above the sheet's foot, centred on the sheet's tiles, over whichever tile is open. A dragged part keeps no keys while it's held (it isn't placed until it's let go); once placed it's picked, and turned with R as any part. The squares are kept as `bar` in this browser's settings; *Part keys* set before isn't read, so every bar starts empty. Layout's tools go on its bar by dragging and are used by a click on the sheet as now (§5, 2).
- **README screenshots** are retaken once, at the build's sweep, as steps 3, 6 and 7 each change what they show.
- **Steps 2 and 3:** the full suite takes over twenty minutes here and was cut short by the shell's limit; each step's own tests and the interface's tests ran here, and CI's `check` runs the whole suite on each PR before it merges.
- **Step 4 (PR 500), E74 a:** *Connection* is named on the bill after the device's name (*Feed-through 2.5 mm², push-in*); the pick list (step 7) does the same. Check's warning (CK-119) is one a device a strip, its terminals picked. KS-01's X5: the feed-through says *Push-in*, the earth *Screw*, the double level none (the case). The other examples' generic terminal devices (`fillStripKinds()`) say *Screw*, so their Check stays as its tests pin it (CP-01 no warnings, DB-01 and CP-02 theirs), and their bills name it. A fused terminal's columns in Devices drop *Prints* for *Connection*, keeping to four.
- **Step 5 (PR 501), E75:** a jumper is taken off from a terminal's Properties (*Take off jumper*), not by picking its line on the sheet: the line isn't a part to pick, so it can't be clicked on by mistake. It's drawn 0.7 units under its terminals' feet (a cell's foot on the terminal block, a lead's end on its own), thinner than a wire, a dot at each terminal. **Neighbours on two sheets** (§1's open point): each sheet draws its own part, carried half a column past the end that goes on; *Add jumper* on a sheet takes terminals picked there, so a jumper across two sheets is added from the strip window (step 6). A terminal already on a jumper can't take another (two jumpers sharing an end terminal are refused, to keep it simple). A *Jumper* device needs a size, as every device does, though nothing draws it. Check's group for CK-119 is *Devices* (it fell to *Wiring*). KS-01: X5's first three feed-throughs jumpered, its note saying so; the next runs offered.
- **Step 6 (PR 502), E74 b:** a device dropped on a terminal goes to that terminal alone (its piece); dropped on one of the rows picked it goes to all of them; one of two or three levels takes the terminals after it. An end clamp or marker carrier dropped on the left half of the strip ticks the left end, on the right half the right. An end plate dropped ticks the end plates (§5, 4). A jumper dropped goes across the rows picked, else across the run offered where it's dropped. The ×: a terminal's device off, or an end, marker or plate off the strip. The drawing is at most 12 px a mm, so a short strip reads larger.
- **Step 6, E79:** the naming window offers *X1* first where it's free, else *X0A* (picked to start with) and *X1, renumbering*; a name typed is refused where it's taken. Renumbering moves only as far as the run goes on (X1, X2 taken, X4 not touched). A strip already on a layout keeps the terminals before the split; the new strip is placed from *Place parts…*, or from Layout on the next rail down. Deleting Layout's second part no longer joins the strips (LA-23): undo does. The naming window is the editor's (`editor.splitting`), not Properties': a window inside the floating Properties box was held to its edge.

## 7. What follows

v0.9's fix builds from testing 0.9.54 and this build: entries E79 on. v0.10: Verify, v0.8's round two and E359.

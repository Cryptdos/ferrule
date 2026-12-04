# Ferrule functional specification

**Operations reference for QA. v0.7 under way** (repo `main`, from build 0.7.0, 30 Nov 2026). Revision 16: the v0.7 sprint is building `enhancements-v0.7.md`. Each statement an entry changes is rewritten in the PR that builds it, keeping its ID; until then it says what build 0.6.27 did. The entries still to build are the unticked ones on the list.

Kept in `v0.6.0-pre Notes` beside `enhancements.md` (`docs/enhancements-v0.6.md` in the repo), the list that findings and changes go on, and synced there after each PR. Revision 14, the copy in `v0.5.0-pre Notes`, describes build 0.5.28.

## 1. About this document

This says what every part of Ferrule is meant to do, as numbered statements you can test against. Each statement is one behaviour: do the thing, and what's written should happen. If it doesn't, the statement's ID is the reference for the finding.

- **What it's built from:** the README's editor guide, the design record and sprint plans in `docs/`, and the source itself. Names of buttons, settings, messages and limits are taken from the code of this build.
- **What it isn't:** a tutorial, or a statement of what Ferrule should become. Ideas not yet built are left out.
- **Where the documents and the build disagree,** the build is described here and the difference is listed in §17 for you to rule on.
- **It describes the build under test.** A ruling or an advancement doesn't change a statement until it's built; the statement then changes in the same PR, keeping its ID. Until then, what the entry will change is crossed through, so it isn't tested for nothing.

### Using it in QA

A finding falls into one of three kinds, and it helps to say which:

| Kind | Meaning | In `enhancements-v0.6.md` |
|---|---|---|
| Doesn't operate as specified | The build doesn't do what the statement says | a **fix** |
| Operates as specified, wrong result | It does what's written, but what's written isn't what's wanted | a **tweak**, and this document changes when it's built |
| Nothing here covers it | The behaviour isn't specified at all | **missing**, or a gap in this document |

### What's crossed through

Nothing is crossed through ahead of its entry, and only a statement an entry withdraws is struck through, marked *withdrawn* (see *IDs*). In v0.6 a statement isn't crossed through ahead of its entry (ruled 29 Nov 2026): it says what 0.5.28 did until the PR that builds the entry rewrites it, and the list's unticked entries name what's still to change. In the v0.5 sprint, ~~crossed through~~ with an entry's number after it, *(v0.5: A26)*, meant that entry changed it, and the notes below are how that worked.

- A whole statement crossed through is replaced. Where only a clause is, the rest stands and is tested as written.
- A note in the same brackets with nothing crossed through names the one case not to test.
- An entry that only adds something (Upload, backups, a Linux build) crosses nothing through: what's there today is still tested.
- A statement with a check waiting isn't crossed through. The checks are in the list, under *Checks waiting* where it has one, and are done with this document open.
- When the entry is built, the statement is rewritten in the same PR and the crossing-through goes.

Suggested note format: `DR-31, 0.5.28: wire kept its old number after Renumber` (ID, build, what happened instead).

### IDs

| Prefix | Section | Prefix | Section |
|---|---|---|---|
| ST | Starting, files and saving | AN | Annotate |
| WN | The window | LA | Layout |
| SH | Sheets and the page | SM | Simulate |
| DE | Design | CK | Check |
| DR | Draft | SC | Schedules and output |
| PT | Parts (Draft) | PR | Project settings |
| NU | Numbering and references | MC | Claude (MCP) |

IDs are kept when the document is revised: a withdrawn statement is struck through and marked *withdrawn*, not renumbered. Withdrawn in v0.6: DE-74, DE-79, DE-80, SM-29 to SM-32 and CK-35 (E19, Check logic and Prove).

### Terms

| Term | Meaning |
|---|---|
| Sheet | One A4 landscape page of the set |
| Column | One of the 75 numbered divisions across a sheet; a position is written sheet-column, `3-16` |
| Unit | The drawing grid: 150 × 90 units per sheet, 2 units per column, 1 unit ≈ 1.85 mm on paper |
| Part | Anything placed in Draft (a contact, a coil, a terminal) |
| Plant | Equipment the panel connects to or contains that's defined by its pins and points: a fan, a sensor, a power supply. Anything outside the panel is plant, even another controller |
| Point | One signal of a plant item or one channel of a module (a fault contact, an enable input) |
| View | One drawing of a plant item or module on a sheet, showing the terminals ticked for that sheet |
| Controller | The panel's outstation or PLC: its modules in rail order. One per panel |
| Supply | One voltage system (Mains, Controls): its voltage and system, and its conductors (L1, N, CCT, 0V), which blocks and rails pick, joined on every sheet |
| GA | General arrangement: a Layout sheet drawn to scale |
| Window | A floating panel opened from a menu button (Plant, Check, Schedules…) |
| Tile | One pane of the drawing area, showing a sheet or a docked window |

---

## 2. Starting, files and saving (ST)

- **ST-1** Double-clicking `ferrule.exe` opens a console window that shows the address, and opens the browser on the project list. Nothing is installed.
- **ST-2** Closing the console window stops Ferrule. *Quit Ferrule* under Settings → Status does the same, and the page then reads *Ferrule has stopped. Start it again from ferrule.exe; this page can be closed.*
- **ST-3** The address is `http://127.0.0.1:4810/` unless changed. Started while a Ferrule answers on that port, Ferrule doesn't start a second: its console says which version is running there (and this one's, if they differ), it opens the browser at that one and closes by itself, so running the exe again is how a lost page is reopened. A port taken by anything else is passed over for the next free one, up to 19 higher; the console shows which, and a Ferrule found on one of those is used as on the first. Options: `--port <n>`, `--host <address>` (to reach it from another machine), `--projects <folder>`, `--no-open` (don't open the browser), `--mcp [address]` (MCP over stdio, MC-2), `--help`.
- **ST-4** Folders, all made as needed:

  | Folder | Holds |
  |---|---|
  | `projects` (beside the .exe) | New projects, one `.ferrule` file each |
  | `projects/Deleted` | Project files removed with *Delete* |
  | `projects/Backups` | Dated backup copies of the projects in the projects folder (a project kept elsewhere has its own `Backups` beside its file) |
  | `library` (beside `projects`) | Draft templates sent *To library* |
  | `library/devices` | The shared device table, with its devices' pictures |
  | `library/design` | Design templates |
  | `exports` (beside `projects`) | PDFs exported by Claude over MCP |

- **ST-5** *Create project* asks for the project's **file name**, and nothing else, makes the project and opens it. The name is kept exactly as typed, capitals and spaces included, as the file `<name>.ferrule` in the projects folder. A name that isn't legal is refused with the reason, not changed: Windows' rules apply on every machine, so none of `\ / : * ? " < > |`, no ending in a space or full stop, and not a name Windows keeps (CON, NUL, COM1…). A name already in the projects folder is refused: *A file by that name already exists*. Names are compared as file names, by letters and digits whatever their case, so `CP 01` and `cp-01` are the same. A new project is bare: one empty schematic sheet titled *Sheet 1*, revision A *First issue*, position numbering, no supplies, plant, controller or templates. It's dated the day it's made: its *Drawn date* and revision A's date. It has no title: that, with the rest of its details, is entered under *Project…*, and the title block's *Project* cell is empty until then.
- **ST-6** *Use the shared device library for GA sheets* (ticked by default) decides whether the new project's device table offers library devices. It can be changed later under *Project…*.
- **ST-7** *Open file…* browses the folders of the machine Ferrule runs on and lists `.ferrule` files; clicking one opens it. The file stays where it is and is remembered on the project list, shown with its path.
- **ST-8** Each project on the list is a row of one height: a small picture of its sheet 1; its file name, larger, with its title beside it once there is one; a line with its panel name and client; a line with its latest revision, its sheet count and when it was saved. The file's path is the row's tooltip. Clicking the row opens it. One `⋯` button at the right opens a menu of what can be done with it: *Duplicate…* (asks for the copy's file name, taken and illegal names refused as in ST-5, and makes the copy in the projects folder), *Rename…* (asks for a new file name, starting from the one it has, and renames the file where it is, its `.bak` and backups with it; taken and illegal names are refused as in ST-5, a change of capitals alone is allowed, and a project open in an editor is refused until it's closed there), *Download* (the `.ferrule` file, under its own name), *Backups…* (ST-25) and *Delete* (the file moves to `projects/Deleted`, its `.bak` with it, named with the date and time it was deleted). A file opened from elsewhere also has *Remove from list*, which leaves the file alone. *Delete* is in red. A file that can't be opened says why on its row.
- **ST-9** A project file that can't be read is listed with its error; the rest of the list still loads.
- **ST-10** The example line offers each example (v0.8 E17): *Or add an example, drawn entirely with Ferrule's own tools:* **CP-01** (an air handling unit's control panel with a BMS controller), **DB-01** (a three-phase distribution board), **CP-02** (a BMS control panel), **KS-01** (test cases, one theme a sheet, each saying what to check; v0.8 E70), each a link. Each adds a fresh copy to the list under its name (`DB-01.ferrule`…); adding one that's already there is refused as a taken name is. A new version's example joins the line rather than replacing one.
- **ST-11** A project opens in Draft, on one tile.
- **ST-12** Saving is automatic. After a change the status at the top right reads *Unsaved changes*, then *Saving…*, then *Saved*, within about a second. *Save failed* shows in red if it can't be written.
- **ST-13** Nothing needs saving by hand on any workbench. `Ctrl+S` also saves at once in Design, Draft and Annotate; nothing depends on it.
- **ST-14** Each save keeps the previous one as `<file>.bak` beside it.
- **ST-15** Closing or leaving the tab with unsaved changes saves them; the browser may ask to confirm leaving.
- **ST-16** *Save as…* (top bar) writes the project to a new file anywhere and carries on in that file. Saving over an existing file asks first, and the file that was there is kept as `.bak`.
- **ST-17** One `.ferrule` file holds everything, pictures included: copying the file copies the whole project.
- **ST-18** A file of any other format than this build's isn't opened, older or newer: there's no backwards compatibility before release. It's listed with the reason, *Not opened. This file needs Ferrule 0.5.20*, naming the Ferrule that last saved it (*0.9.1 or later* for a newer file), with the address of the builds. A file too old to say which Ferrule saved it reads *Not opened. This file is from an older Ferrule and can't be opened in this one*. A build that changes what a file must hold moves the format number on.
- **ST-19** Undo and redo cover the last 200 changes in the open session. An align or distribute, a Renumber *Apply* and a Suggest *Accept ticked* are each one step.
- **ST-20** Builds are on the repository's releases page, one entry for each, named `v<version>` and marked pre-release, holding `ferrule-windows-v<version>.zip` and `ferrule-linux-v<version>`. A build is made only when asked for, by running *Publish a build* by hand; nothing is published on a merge, and a version already published is refused. Old builds stay there.
- **ST-21** `ferrule-linux` is the same program for Linux. Started with `--host 0.0.0.0 --no-open`, it serves Ferrule to any browser that can reach the machine, with no browser of its own.
- **ST-22** An open project's top bar shows its title, or its file's name until it has one; the file's name is on the project list. *Save as…* starts from the file name. Claude's *create_project* takes the file name the same way.
- **ST-23** *Deleted projects…*, under the project list, lists the files in `projects/Deleted` by the name each had, most recently deleted first, with when it was deleted and its sheet count, or why it can't be opened. *Restore…* asks for the name to restore it as, starting from the name it had, and puts the file, with its `.bak`, back in the projects folder under that name, whichever folder it was deleted from; taken and illegal names are refused as in ST-5. *Delete permanently* asks first, since it can't be undone, then removes the file and its `.bak`.
- **ST-24** *Upload…*, beside *Open file…*, adds a `.ferrule` file from the computer the browser is on to the projects folder, under its own file name. It's checked as opening a file is: a file that isn't a Ferrule project, or is of another format (ST-18), is refused with the reason and nothing is added. A name that's taken is refused as in ST-5. With *Download*, this is how files move on and off a Ferrule on another machine.
- **ST-25** Ferrule keeps dated copies of a project as it's worked on, as set under *Project…* (PR-8). On a save, a copy is taken when the last is at least that many minutes old and the project has changed since it; once there are more than are kept, the oldest goes. The copies go in `Backups` beside the project's file, named `<file name> <date and time>.ferrule`: for a project in the projects folder that's `projects/Backups`. *Backups…* on the project list shows a project's copies, newest first, with when each was taken and its sheet count. *Restore…* asks for a name, starting from the project's name and the copy's date and time, and makes the copy a new project in the projects folder, leaving the project alone; taken and illegal names are refused as in ST-5. A project made by *Save as…*, *Duplicate…* or a restore starts its own run of copies; *Rename…* takes a project's copies with it. *Delete* leaves them in `Backups`, where a project restored under its old name finds them again. The `.bak` of the previous save (ST-14) is kept as well.

---

## 3. The window (WN)

### Top bar

- **WN-1** Row one, left to right: back to the project list, the project's title (its file's name until it has one; ST-22), the workbenches (**Design, Draft, Annotate, Layout, Simulate**), then *Project…*, *Save as…*, *Export PDF*, *Print*, *Settings* (all icons, named on hover), and the save status. It fits the window by stages: the title shortens first, down to a few letters with the whole of it on hover; then the workbench buttons go to icons only, whatever *Buttons* is set to, and get their names back when there's room.
- **WN-2** Row two is in the same order on every workbench, and wraps onto another line when the window is too narrow for it, keeping its names: undo and redo; the view (*Fit*, *Split*, and in Draft *Colour check*); the eight align and distribute icons; the tools (*Select*, and in Draft *Wire*); then the workbench's own buttons, starting with the menus the workbenches share in the order *Check*, *Expectations…*, *Schedules*.

  | Workbench | Row two after undo/redo |
  |---|---|
  | Design | Views *Plant, Controller, Devices, Network, To draw*; *Check*; *Points schedule*; then the view's own buttons (§5) |
  | Draft | Fit, Split, Colour check; align/distribute; Select, Wire; *Check, Expectations…, Schedules, Renumber, Templates, Plant, Supplies, Table* |
  | Annotate | Fit, Split; align/distribute; Select |
  | Layout | Fit, Split; Select; align/distribute; *Check, Schedules, Place parts…* (*Place detail…* on a detail sheet). There's no *Device table…*: a device is picked and edited in Design (DE-86) |
  | Simulate | Fit, Split; a note that editing is off; *Expectations…* (no undo/redo) |

- **WN-3** Hovering any icon shows its name. A menu's button opens its window; clicked again, it closes it.
- **WN-4** Switching workbench clears the selection and returns to the Select tool. Leaving Simulate ends the simulation.
- **WN-5** A workbench is greyed out on a sheet it can't work on, with a tip that says why: *Draft* on a spare sheet and on a GA sheet; *Layout* on any sheet that isn't a GA (a schematic sheet's tip says to add a GA sheet from `▾`). Moving to a sheet the workbench in use can't work on takes you to the one that can.

### Panels over the drawing

- **WN-6** **Browser** (left): *Sheets*, and the parts or tools of the workbench in use. Each section folds (▸/▾); `«` folds the whole browser away and a button brings it back. It's as tall as what it holds, so folding a section shortens it, and never runs past the bottom of the tile: beyond that its lists scroll inside it.
- **WN-7** **Properties** (right) shows when something is selected, or a sheet's settings are opened. Dragged by its title bar it stays where it's put; `–` or a double-click on its title bar folds it to its title, and `⌄` or another double-click opens it again; its close is a white cross in a red circle. It scrolls up and down only: a row of buttons too long for it wraps onto another row. Design has its own Properties beside its table.
- **WN-8** **Overview** (top right of the active tile) shows the whole sheet with the visible part outlined, and the sheet number. Dragging the outline, or clicking anywhere on it, moves the view. `–` hides it.
- **WN-9** On screen the sheet is the colour of *Paper* in Settings (WN-28), a warm off-white to start; print and PDF are white.

### Windows

- **WN-10** Plant, Templates, Schedules, Table, Supplies, Expectations…, Check, Settings and the rest open as windows: dragged by the title bar; `–` or a double-click on the title bar folds it to the title, and `⌄` or another double-click opens it again; `⌃` puts it in a tile beside the sheet being worked on (split to its right), except in Design, which shows no tiles: there no window has `⌃` and dragging one shows no dock guides. *Terminals…* is a prompt, like Renumber: it always floats, in every workbench, and has no `⌃`; its close, a white cross in a red circle, or `Esc` closes. A narrow window lays itself out to fit: its rows of tabs and buttons wrap, each keeping its name on one line, and very narrow its tabs stand in one column, full width. A table wider than the window scrolls sideways; the Table window's table is never squeezed below a readable width, its bars wrapping above it. Renumber is 30% of the screen wide.
- **WN-11** Windows don't block the drawing: you can scroll, select and edit behind them, and several can be open at once. Each stays where it was put for the session: reopened, it comes back there. After a reload every window and Properties start in their usual place; where they were isn't kept.
- **WN-12** `Esc` on the drawing cancels what's being drawn or placed first; then closes the window on top; then clears the selection. While a window is being dragged, `Esc` cancels the drag and nothing else: the window goes back where it was, still open, and no tile stays lit.
- **WN-13** With the keyboard focus in a text box or inside a window, the drawing's shortcuts (R, F, W, Del…) don't act on the drawing.

### Tiles

- **WN-14** *Split* puts the active tile's sheet in a new tile beside it. Each tile has a bar with its sheet, *split right*, *split down* and *close*. The last sheet tile can't be closed.
- **WN-15** Dragging a divider shares the space between tiles.
- **WN-16** Each tile has its own sheet, zoom and pan; the same sheet can be open in two tiles.
- **WN-17** Clicking a tile makes it active: it's outlined, and the browser, Properties, sheet list, overview, *Fit* and `PgUp`/`PgDn` follow it.
- **WN-18** Everything that opens is a window, a prompt or a panel, and the kind decides whether it docks. A **window** is opened from a button and kept open to work beside, and closing it is the only way out: Plant, Templates, Schedules, Table, Terminals…, Supplies, Expectations…, Check, Place parts…, Project… and Settings. While a window is dragged by its title bar over a tile, five dock guides show in the tile's middle, four round a centre one; over one, what the window would take is shaded. Dropped on a side guide it docks, splitting the tile on that side; on the centre guide it takes the tile's place, a window there closing and a sheet there going, even the last, splitting the window's tile bringing a sheet back; dropped anywhere else, a tile's edge included, it only moves. A docked window comes out of its tile as soon as its tile's bar is dragged a few pixels, its title bar under the pointer and the tile closing behind it, and goes on being dragged: onto a guide to dock, anywhere else to float. `Esc` while pulling it out puts it back in its tile. A **prompt** is one step of an action, finished by a button (Renumber, Suggest…, Duplicate ×n, Open file… and Save as…, New GA sheet, a name to type, a question, a message), and always floats. A **panel** comes up by itself with what you're doing (Properties, the Simulation panel), and always floats.
- **WN-19** Tiles aren't saved: a project opens with one.

### Settings

- **WN-20** *Keep placing until Esc*: off (default), a part is placed once and the tool returns to Select; on, the same part is placed at each click until `Esc`. With it off, each click made with `Ctrl` held places the part and keeps it for the next; the first click without `Ctrl` places one and ends it.
- **WN-21** *Dark interface*: the interface goes to dark greys, every window, bar and panel with it: a window docked in a tile as dark as the same window floating, each tile's bar (the active one marked as active things are), the Table floating or docked, and the tab that brings the Browser back; the Browser casts no shadow. The sheet stays paper-coloured and the drawing black.
- **WN-22** *Buttons*: *Labels* (default), *Labels and icons*, or *Icons* (name on hover). The align icons are always icons.
- **WN-23** Theme, button style, *Keep placing until Esc*, *Paper* and the part keys are kept for this browser, not in the project.
- **WN-24** *Status* shows the version, the projects folder, the address, whether Claude is connected (and its last tool), the settings to paste into Claude Desktop and Claude Code with *Copy* buttons, and *Quit Ferrule*; opened from another computer, as MC-9 says.
- **WN-25** There's no help window (v0.8 E11): help is documentation, in the README on GitHub, and isn't a window in Ferrule.
- **WN-26** In any number box, scrolling steps the value; `Shift`+scroll steps by ten.
- **WN-27** Align (Draft, Annotate and Layout): one thing picked lines up with the sheet's usable space (inside the border, above the title block); two or more line up with the last one clicked, which stays put; picked with a box, they have no click order and line up with the outline around them all. On a schematic sheet, two or more picked line up by their terminals, not their bodies (v0.8 E30): *left* is a part's leftmost terminal, *right* its rightmost, *centre* midway between the two, and *top*, *middle* and *bottom* the same up and down; so a single-pole contact over its coil comes out in line all three ways, and a three-pole part's *centre* is its middle pole. A part with no terminals (a text, a table, a picture) goes by its body, as does one part lined up with the sheet, and everything on a GA. Distribute (three or more) keeps the outer two and makes the gaps between their bodies equal.
- **WN-28** *Paper*: the sheet's colour on screen, *White*, *Warm* (the default), *Soft*, *Grey* or *Dim*, or *Custom* with a box for a colour as `#rrggbb`, used as it's typed. One setting for both interfaces. Print and PDF stay white.
- **WN-29** Keys `1` to `6` pick a part or tool from the list of the workbench that's open (Draft, Annotate, Layout), ready to place, and each shows its number beside it in the list. They start as the first six in each list, top down (Draft: Contact, Push button, Selector, Isolator / MCB / contactor, Fuse, Coil; Annotate: Section, Revision cloud, Text, Box, Arrow, Highlight; Layout: DIN rail, Trunking, Dimension, Label plate, Device, Detail), and are set under *Part keys* in Settings, with *Back to the first six in each list*. They don't act while typing or in a window.
- **WN-30** A typed or picked field whose edit is refused goes back to what the project holds as the refusal's message is shown (v0.8 E32): letters typed in a terminal's *Number* show the message and the field shows its number again; a plant's tag typed as one another plant has goes back to its own. The same for every field in the application, ticks and drop-downs included.

---

## 4. Sheets and the page (SH)

### The sheet list

- **SH-1** `+` adds a schematic sheet after the current one. `▾` beside it offers the three kinds: *Sheet*, *Spare sheet* or *GA sheet…* (LA-1).
- **SH-2** The buttons beside it duplicate the sheet, move it up, move it down and delete it. Sheet numbers follow the order. A copy lands straight after the sheet it was made from, with its tags cleared. Delete asks first, naming the sheet.
- **SH-3** `PgUp`/`PgDn` go to the previous and next sheet in every workbench except Design. It's always the very next sheet, whatever its kind, and the workbench doesn't change.
- **SH-4** `▸` on a sheet lists what's on it for the workbench in use, in column order, each with its tag. Clicking a line selects that item and brings it into view.
- **SH-5** *Find…* searches every sheet's contents and titles.
- **SH-6** The `⚙` on a sheet, or double-clicking its name, opens its settings in Properties: *Sheet title*, *Sheet type* (Schematic, Spare, GA) and, on a schematic sheet, *Panel boundary*. On a GA sheet they go on, by its view:
  - every view: *View*, and *Generic sizes…* for the project's generic part sizes;
  - **Backplate:** *Scale* with *Fit*; *Enclosure width* and *height*; *Backplate width* and *height* (25 mm in unless typed over, with *25 mm in from the enclosure* once typed over); *Behind* (the whole panel, or a door), and *Size from its door* when it's behind one; each DIN rail's fill;
  - **Door front:** *Scale* with *Fit*; *Door* (its own, laid out here, or one on another sheet); for its own door, *Width* and *height*, *Leaves* with each leaf's hinge and the left leaf's width, or for a modular door each column's width and each door's name, height and hinge with *Split* and *Join*; *Shows* (the whole door, a leaf or one door); *Add a backplate for each door* on a door of more than one;
  - **Door back:** *Scale* with *Fit*; *Door* (the door front it's the back of); *Shows*; each DIN rail's fill;
  - **Detail:** a note that it holds frames, with no enclosure and no scale of its own.
- **SH-7** A spare sheet is badged *spare* and a GA sheet *GA* in the list.
- **SH-8** A spare sheet holds annotations only (notes, tables, pictures). Draft and Layout are unavailable on it.
- **SH-9** *Sheet type* changes a sheet's kind. Only an empty sheet can become a GA (otherwise it says how many things are on it), and a GA sheet with things laid out can't change type until they're deleted. A sheet with parts or wires on it can't become a spare sheet either: it says how many are in the way.
- **SH-10** A sheet with revision clouds lists them in its settings (*Cloud 1, columns 12–30*) with *Remove*.

### The page

- **SH-11** Every sheet is A4 landscape with a frame, 75 columns numbered below the frame every ten (10, 20 … 70) with ticks every five, and unlabelled ticks up the sides. There are no rows.
- **SH-12** The drawing area is 150 × 90 units. Parts snap to the grid.
- **SH-13** All drawing text is osifont. Sizes on paper: title 5 mm, heading 3.5 mm, tags and terminal, pin and wire numbers 2.5 mm, notes 2.5 mm, detail (cross-references, pin ids, colours, ratings, contact tables, and a part's label under its tag, v0.8 E41) 1.8 mm. A code is 2.5 mm; words can be 1.8 mm. Nothing prints smaller than 1.8 mm.
- **SH-14** Line weights on paper: symbols and wires 0.25 mm; a power rail 0.35 mm on an extra-low-voltage supply (up to 50 V AC or 120 V DC, as BS 7671, worked out from the supply's voltage and system, DR-49) and 0.5 mm on a low-voltage one; the terminal block and plant outlines 0.5 mm; distribution blocks and the frame 0.7 mm.
- **SH-15** The title block along the bottom shows the logo; *Project*, *Panel name* and the sheet's title; then three rows: *Sheet x of y*, job no. and checked by and date (three equal cells), drawing ref. and drawn by and date (two equal cells), and client (the whole width); and the revisions: along their top a band with *Status* and the latest revision's status, large (none with no revisions); under it the latest four, newest at the bottom, each its issue, date, drawn by and its own status (v0.7 E31). Text too long for its cell is squeezed to fit.

### Moving about

- **SH-16** Scroll zooms. Middle-drag, or holding `Space` and dragging, pans. Tapping `Space` (or *Fit*) fits the sheet in the tile.

---

## 5. Design (DE)

Design lists what the panel has before anything is drawn: systems, plant and points in the Plant view, the controller and its allocation, and the networks. Its views run Plant, Controller, Devices, Network, To draw. Nothing is drawn here. A project with no plant and no controller works in Draft alone, and Design shows an empty table.

### The Plant view

- **DE-1** *+ System* adds a system (a name that groups plant). Picking its row shows its name, *Move up*, *Move down* and *Delete system* in Properties.
- **DE-2** Deleting a system leaves its plant in the table under *No system*. Renaming one keeps its plant with it.
- **DE-3** *+ Plant* adds an empty plant row in the picked system, after the picked plant.
- **DE-4** *+ Point* is available with one plant, or one of its points, picked. It adds an empty point under that plant, named *Point n* and picked, ready to fill in from Properties; there's no prompt. Until its form is chosen it's marked ● with *–* for its form, and it needs no channel and doesn't simulate.
- **DE-5** A point with no terminals is marked ○. It gets terminals when the plant's terminals are given or it's placed.
- **DE-6** Columns: Tag, Description, Point, Form, Signal, Type, Channel. A plant item with several points takes one line per point, its tag and description on the first.
- **DE-7** Systems fold (▸) and show a count when folded.
- **DE-8** `Ctrl`+click and `Shift`+click pick several plant rows. With several picked, Properties offers *Move to system*, *Duplicate ×n…*, *Save as template…* and *Delete*.
- **DE-9** Plant marked *In the panel* is listed in a group of its own, **Panel**, not under a system.
- **DE-10** Plant in no system (left there when its system is deleted, or moved or added to *No system*) is listed under *No system*.
- **DE-11** `Esc` lets go of what's picked. `Ctrl+Z`/`Ctrl+Y` undo and redo.
- **DE-85** A plant shares a line with its first point. Clicking its tag or description picks the plant; clicking from a point's name across picks that point. Properties shows the one thing picked and nothing else.

### A plant item's Properties

- **DE-12** Fields: *Tag*, with *Released from Lock numbering* under it while that's on and its tag was given by Renumber (NU-9); *Description*; *Prefix*, a drop-down of the standard's classes, each said in plant terms (B Sensor, switch or meter; G Fan or pump; M Motor or actuator; Q Valve, damper or isolator; T Drive or power supply; C Battery; E Heater or light; K Controller; P Indicator or display; X Socket or junction), *None*, and *Other…* to type letters (SEF, AHU); *System*; *Connects by* (Hardwired, Comms, Hardwired and comms); *Mark*; *Information* (printed under its box on the drawing); *In the panel*; *Power by others*. Shown, not set: its device, with *Devices →* to its row (DE-86). Buttons: *Terminals…*, *Duplicate ×n…*, *Save as template…*, *Delete plant*. Its points aren't listed here: each is picked in its own row (DE-19).
- **DE-13** With the tag left empty, Renumber tags the plant from its prefix and where its first view is drawn (prefix `B` at sheet 3, column 12: `B3-12`). There's no default prefix: plant with no class and no typed tag shows `?` wherever it's named, Renumber leaves it, and Check counts it (CK-66). A typed tag is kept exactly as typed; the *Mark* is a separate setting.
- **DE-14** Choosing *Comms* or *Hardwired and comms* adds *Protocol* and *Network*. A protocol is picked from BACnet/IP, BACnet MS/TP, Modbus TCP, Modbus RTU, M-Bus, KNX, DALI, LonWorks, OPC UA and MQTT, or *Other…*, which opens a box of its own beside the list for one that isn't there; the list itself is never typed in. A network's protocol is picked the same way (DE-59).
- **DE-15** *In the panel* (a power supply, UPS or battery) lists the plant under Panel, draws it above the boundary with solid, numbered wiring, and lets it be placed on a GA sheet like any panel part.
- **DE-16** *Mark* puts a small picture on its view's box: centred on a free edge (v0.8 E89), the one opposite the view's own side if it has no terminals (the bottom line of a usual view), else the first free edge going round from it, and with none, the edge opposite as before, to be slid round by hand; half inside and half outside, paper-white behind it so the line doesn't run through it: the white is the shape of the mark's outline (a circle, the lozenge or the box), with nothing white outside it and no line inside it (v0.8 E8), the tag and description starting lower by its outside half. Selected, the view's mark is dragged round the box's outline to anywhere on any edge, and stays half in, half out; *Mark back to its place* in Properties puts it back. The box keeps no room for it, and a view with a mark is a unit deeper under its group names so its inside half clears them. Every mark has an outline. The marks: None, Fan, Pump, Valve (its bow-tie in a circle, as the fan, pump and damper are; v0.8 E13), Damper, Energy meter (kWh in a box), Usage meter (the same box with m³ in it), Power supply, Battery (its plates and leads in a square the power supply's size; v0.8 E9), ΔP (a pressure switch, drawn as two letters in the circle), or *Other*. *Other* shows a box for up to four letters (T, RH, CO2, IAQ): one or two sit in a circle 4 mm across, three or four in a lozenge of the same height, so a row of marks lines up. A picture chosen after *Other* clears its letters.
- **DE-17** *Power by others* draws a break on the left of its view.
- **DE-18** The one line (`Mains: L N E | Enable: 1 2 | Run: COM NO`) is at the foot of the Terminals window (DR-67): it follows the list, each terminal written by its id, else its number, and typing or pasting into it changes the list. What's typed is a terminal's id, on a number counted on from the highest; a whole number typed is the terminal's number, with no id. A terminal typed again by its id keeps its number. Points not named in the line keep the terminals they have. The same number in two points is one terminal they share; the same id in two (`R1: C NO NC | R2: C NO NC`) is a terminal of each. A terminal two points share is shown under the first only, so a module's shared commons are changed in the list or by Generate, not in the line. A form is guessed from the ids (C, NO, NC a contact; L, N, E a supply).
- **DE-19** A point is edited in one place, its own Properties, by picking its row: its **name**, **form**, **signal** (picked from the list for its form, DE-97; none for a power or comms point), **goes to** and **channel**, with how it's wired to its channel (DE-23). Under its form, its **terminals**, each with its role picked beside it (DE-92), and *Terminals…*. For an output, *In Simulate*: clicked, or follows (what, on or off, after how long). Its interlocks and expectations, each edited there, with *+ Interlock*, *+ Expectation* and *Expectations…* (DE-75). *Delete point*.
- **DE-20** Forms are named from the plant's side, the side its datasheet labels its terminals from, and grouped in the list under four headings. Beside each, in the list, under the box and in the Plant view's *Type*, is the controller's side: the channel it needs (*→ DI*), nothing for power and comms. Each says in a few words what it is. Under the box, once one is picked, three lines: what it is; what it does in Simulate; and what it needs of the controller (*needs a DI, unless it goes to the panel only*, or *needs no channel*).

  | Group | Form | What it is | In Simulate | Controller |
  |---|---|---|---|---|
  | From the plant | Volt-free contact | It switches; no voltage of its own | Clicked, or follows a condition | → DI |
  | | Digital output (voltage) | It puts out a voltage, on or off | Clicked, or follows a condition | → DI |
  | | Analogue output | It puts out a varying signal, 0–10 V or 4–20 mA | Clicked, or follows a condition: its signal is there or it isn't | → AI |
  | To the plant | Dry input | It senses its terminals joined; the voltage is its own | On while the panel joins its Input and Common | → DO |
  | | Digital input (voltage) | It senses a voltage put on it | On while there's a voltage across it | → DO |
  | | Analogue input | It takes a varying signal | On while a signal reaches it | → AO |
  | Power | Power input | Power to the plant | On while it's powered | none |
  | | Power output | Power from the plant, such as a PSU or a +10 V | Clicked, or follows a condition | none |
  | | Through | Power in on one terminal and out on another, one conductor: an inline meter, a filter, a surge unit | Current carries on through it, as through a terminal | none |
  | Other | Comms | RS485, Modbus, BACnet and the like | Not simulated | none |

  The same names are used wherever a form is named: Design's table, the points schedule, the Controller view and Claude's tools.

- **DE-21** *Goes to*: **Channel** (wired straight to a controller channel), **Channel, via relay** (the plant switches a relay whose contact switches the channel, or the reverse for an output), or **Panel only** (used in the panel's own circuits; never needs a channel).
- **DE-22** A supply or powered point's Properties set no voltage or load: they say that what it takes and draws, or gives with its rating, is its plant's device's, with *Devices →* (DE-89).
- **DE-23** An allocated point shows how it's wired to its channel: *✓ Wired straight to its channel*; *✓ Wired to its channel via K…*; *✓ Wired: confirmed by hand* (with *Back to review*, v0.8 E57); *Not wired straight to its channel: check the drawing* (with *Confirm by hand*); or *Not drawn yet*.
- **DE-92** Each terminal of a point has a **role**, picked by hand from a drop-down beside it in the point's Properties, from those its form offers. A terminal reads as its number, then the maker's id where it has one (`3 · 11`); the id stays what's printed (11, 12, 14; Y, G, G0) and isn't read by the simulator. Nothing fills a role in, from the name or the order: a point's terminals start with none.

  | Form | Roles |
  |---|---|
  | Volt-free contact | Common, Normally open, Normally closed |
  | Dry input | Input, Common |
  | Digital output (voltage), digital input (voltage) | Signal, Return |
  | Analogue output, analogue input | Signal, Return, Supply |
  | Power input, power output | Line, Neutral, +V, 0V, Earth |
  | Through | In, Out |
  | Comms | none |

- **DE-93** Changing a point's form keeps the roles the new form also has and clears the rest, to be set again: digital input (voltage) to analogue input keeps Signal and Return; volt-free contact to digital output (voltage) clears them all.
- **DE-94** What a point is missing to simulate is said in amber under its terminals, not in Check: *+10V has no role: it does nothing in Simulate*; *It needs a Common, and a Normally open or a Normally closed, to simulate*; *It needs a Signal to simulate* (an Input, or a Line or a +V, as the form has); *It has no Return and its device no plant common: it does nothing in Simulate*; for a *Through* point, *It needs an In and an Out to carry power through*. A point with no Return on a device with a plant common shows it: *Return: COM, the plant common*.
- **DE-95** A *?* beside *Terminals* opens a quick reference in place, for the form picked: each role it offers and what it does (*Normally closed: joined to Common while the point is off*), and four lines on setting a point up (set each terminal's role by hand; a terminal with no role does nothing; the Id is what's printed, the role what it does; nothing set up, nothing simulated). *All forms…* shows every form's roles, and its *×* goes back. *?* again closes it.
- **DE-96** Roles go with the points: in the file, through Design templates and in a module saved as a device. Quick entry (DE-18) gives terminals and no roles.
- **DE-97** A point's **signal** is picked from a fixed list for its form, never typed; *Not set* leaves it empty. The analogue lists go by the controller's side: what the controller reads, and what it drives.

  | Form | Signals |
  |---|---|
  | Volt-free contact, dry input | Volt-free |
  | Digital input (voltage), digital output (voltage) | 12 V DC, 24 V DC, 24 V AC, 48 V DC, 110 V AC, 230 V AC |
  | Analogue output (the controller reads it) | 0–10 V, 2–10 V, 0–5 V, 4–20 mA, 0–20 mA, PT100, PT1000, Ni1000, NTC 10k, NTC 20k |
  | Analogue input (the controller drives it) | 0–10 V, 2–10 V, 4–20 mA, 0–20 mA, PWM |
  | Power input or output, through, comms | none |

  A controller's channel has a *Signal* in its Properties too, from the lists for the types it takes: a DI or DO channel's Volt-free and the voltages, an AI's what the controller reads, an AO's what it drives. Changing a point's form clears a signal the new form hasn't.

### The Needs line

- **DE-24** Along the bottom of the table, **Needs** counts the points that go to a channel (straight or via a relay) by type: DI, DO, AI, AO. Panel-only points aren't counted.
- **DE-25** With no controller it reads *No controller yet: these are the channels the panel needs.*
- **DE-26** With a controller it adds **Have** and **Spare**. A shortfall shows in red (*DI short 2*). Universal inputs cover a shortfall of DI, then of AI, and what's left of them shows as *UI n*; universal channels then cover a shortfall of any type, and what's left of them shows as *UIO n*. *Have* counts a host's channels as it does an IO module's, a universal input as *UI*.

### Duplicate ×n

- **DE-27** *Duplicate ×n…* copies the picked row or rows n times, after the last of them. The window shows each copy's tags before anything is made.
- **DE-28** Tags step by the *Step* given on **the last number** (P1 → P2, P3; `AHU-01` → `AHU-02`), on **the first number** (`P1-12` → `P2-12`), or are **left blank** for Renumber.
- **DE-29** A tag that's already taken is shown as taken and left empty on that copy.
- **DE-30** Copies keep their points and signals. Links between rows of the copied group follow the copies. Copies aren't on any channel and aren't drawn. A copy's description starts empty, ready to type.

### Design templates

- **DE-31** *Templates…* lists your Design templates. None are built in.
- **DE-32** *Save selection as template…* saves the picked rows under a name.
- **DE-33** Picking a template shows what it inserts: its rows, their points, and the DI, DO, AI and AO it needs in total, multiplied by *Copies*. *Insert* puts them into the chosen system with tags stepping by *Tags step by*.
- **DE-34** A tag already taken in the project is left empty, and the window says how many.
- **DE-35** Inserted rows are ordinary plant: nothing links back to the template.
- **DE-36** Design templates are kept in `library/design`, so every project lists them. They're a separate list from Draft's templates: neither shows the other's.

### Controller view

- **DE-37** With no controller the view says so and offers *Add the controller*. A panel has one controller.
- **DE-38** The view shows the points still to allocate on the left (*Unallocated (n)*), and every module on the rail along the top, in rail order with its address: the host, power supply and adapters as well as IO modules, and spare slots dashed. Below, each module has a column: its channels, each with the point on it or spare and *n of m used*, then its other points (a power input, a comms port); a module with no channels, its points. A channel's badge is its type, *UI* for a universal input or *UIO* for a universal channel. Clicking a module on the rail, or its column's heading, picks it; dragging it along the rail moves it. Properties is on the right.
- **DE-39** **Allocation is by hand.** Dragging a point onto a channel allocates it. While dragging, only channels that can take the point light up. A universal input (UI) takes a DI or an AI, and no output; a universal (UIO) channel takes any type.
- **DE-40** The channel can also be picked in the table's *Channel* column or in Properties; both offer only free channels of the right type.
- **DE-41** Dragging a point back to *Unallocated*, or picking it and pressing *Unallocate*, takes it off its channel.
- **DE-42** A point no channel can take says why in red (*the panel has no analogue outputs*).
- **DE-43** A *via relay* point counts as allocated once it has a channel. A *panel only* point never appears as unallocated.
- **DE-44** A channel's label follows the point on it (plant tag and point name, *DPS1 flow*) on the drawing and in the IO schedule, and changes when the point or plant is renamed or retagged. Taken off, the channel shows the label typed by hand again.

### Modules

- **DE-45** There's no *Controller…* window. Clicking the controller's heading picks the controller: Properties shows its description, prefix and *Delete controller*.
- **DE-46** Module types: Power supply (PSU), Host, Adapter, Digital inputs (DI), Digital outputs (DO), Universal IO (UIO), Analogue inputs (AI), Analogue outputs (AO). The IO types take a channel count and are written `DI-8`, `UIO-16`. A **host** can have channels of its own (a compact controller's IO on board), of any mix of kinds, allocated like an IO module's, and a *Comms* point for its bus port, which takes no channel; it has no channel count. A channel can be a **universal input** (a DI or an AI) or a **universal IO** (any of the four); a UIO module's channels are all universal IO. An **adapter** carries the bus, and often power, on to further modules: it has no channels and is added with no terminals (a power supply and an adapter never have channels, whatever their points' forms, and a power or comms point is never a channel), which are entered by hand in its Terminals window; it's drawn and placed like any other module, with a generic size of its own on the GA until a device is picked. It doesn't split the rail: which DIN rail a module sits on is Layout's. Power through it is set by hand: its *Power output* follows its *Power input* in Simulate, as for a DC power supply made as plant.
- **DE-47** `+ Module ▾` on Design's row adds one at the end of the rail: a type with a channel count, an adapter, a module saved before as a device, or a spare slot, left for later. A host and an adapter are added with no terminals; a power supply with its power input.
- **DE-48** A slot's bus address follows rail order unless set by hand in the module's Properties (to match DIP switches). Clearing a hand-set address returns it to rail order.
- **DE-49** *Generate* fills an IO module's terminals from a pattern, at the top of its Terminals window (on IO modules and a host, not plant, a power supply or an adapter): channels; one channel's terminal ids (`VO RET CO`, `IO C`, `Y ⊥`), a dash using up a number without making a terminal; the first terminal number; the form; names with `#` for the channel (`AO#` → AO1, AO2…); counting from; a shared terminal and how many channels it serves; and a role for each of one channel's terminal ids (`I C` as Input, Common), set by hand once and given to every channel it makes, the shared terminal's too (none set, none given). It starts from the first channel's ids, form and roles. It says what it will make first (*Makes 16 channels and 4 shared terminals, numbered 1 to 36*), replaces the list, and asks first if any of its terminals are wired. A point that keeps its name keeps its form and label, and takes the pattern's roles. On a **host** it adds instead: each run adds one kind of channel to the list (*Adds 4 universal input channels, numbered 4 to 11*), so it's run once for each kind, starting from a run of DI numbered on from its last terminal; it also asks whether the channels are as their form, universal inputs or universal IO. A run that would reuse a terminal number or a point name is refused (*A? already has a terminal 5: start the numbering at 42*), and nothing it has is changed.
- **DE-50** A module picked shows in Properties: *Type*, *Channels*, *Address*, its device (shown, not set, with *Devices →* to its row), *Commons linked inside*, where it's drawn, and *Terminals…*, *Save as device* (while it has no device), *← Move*, *Move →* and *Delete module*. A channel picked shows the point on it with *Unallocate*, or, spare, its label typed by hand; a module's other point (a power input, a serial port) its name, form and how it simulates. Both show their terminals with their roles (DE-92 to DE-95) and *Terminals…*.
- **DE-51** *Commons linked* joins the module's commons (C, RET, 0 V) inside it: one return serves them all in Simulate and in the wiring check. Nothing is drawn for the link: it isn't a wire in the panel.
- **DE-52** A module's draw is its device's, and is counted on the controller's power supply module in Simulate; its maker and model are its device's too. There's no *Draw (VA)*, *Maker* or *Model* on a module.
- **DE-53** *Save as device* in a module's Properties keeps it, its type, channels, terminals and points, in the device table (and from there the shared library), so the next one is added whole from `+ Module`.
- **DE-54** A module is moved by dragging it along the rail, or with *← Move* and *Move →*; *Delete module* removes it and every view of it. A spare slot is picked on the rail too, to move or remove.
- **DE-55** A module is tagged by where its first view is drawn, prefix **A**: at sheet 3, column 23 it's `A3-23`, and its points are `A3-23:DI2`. With a controller map in the set, modules take their tags from their place on the map.

### Suggest…

- **DE-56** *Suggest…* proposes a channel for each point still to allocate, in table order: the first free channel of its type in rail order, a channel of the point's own type before a universal input, and a universal input before a universal channel.
- **DE-57** Each line can be unticked or given another channel. *Accept ticked* allocates only the ticked lines, as one undo step. *Throw away* changes nothing.
- **DE-58** It never runs by itself, and points already on channels aren't moved. A point with no room reads *no free channel of its type*.

### Devices view

- **DE-86** The Devices view lists everything in the job that needs a real device, one row each: each drawn part once it's added in Draft (a relay's coil, not its contacts), each terminal strip (not each terminal), each controller module, and each plant item, in the field or the panel, drawn or not. A row shows its tag, what it is (*Coil, relay · Supply fan run*; *48 terminals*; *DI-16*; *Supply air temperature sensor · field*) and its device.
- **DE-87** Rows are grouped: Coils; Breakers, isolators and fuses; Lamps, push buttons and selectors; Blocks, transformers and sockets; Terminal strips; Controller (in rail order); Plant. Groups fold. The heading counts what's left (*3 left of 25*), and each group its own. Devices no row has are listed last, under *Devices not used yet*, to be picked and edited.
- **DE-88** A row's device is picked from its drop-down: the project's devices that suit it (made for that kind of part, or for anything), or *none yet*. Ticking rows, or a group's box for all of it, and choosing from *Set n picked to…* on Design's row gives them all one device (or *No device*); it offers only the devices that suit every ticked row. A device that doesn't suit a thing is refused.
- **DE-89** A row picked shows its device in Properties, which is where a device is edited: name, maker, part number, what it suits, width × height × depth, and what it says by what it suits: *Takes* (a value with *V –*, *V AC*, *V DC* or *V Either* beside it) and *Draw (VA)* for a load, *Gives* (a value with *V –*, *V AC* or *V DC*) for a supply with its *Rating (VA)* and *Efficiency %*, *Poles* for a relay, timer or contactor, *Ways* for a distribution block (AC or DC starts at *V –*, nothing picked: a voltage with none is kept, its drop-down is amber with *Pick AC, DC or Either: until then it isn't checked* under it, and every check leaves it out until it's picked); and for a device from the shared library its notes and its pictures (*Add pictures…*). With none, Properties says so. *To library* puts one of the project's own devices in the shared library; *Delete device* takes a device out of the project, and what had it has none. A controller's module or a plant's device also says what it can do on a network (v0.7 E22): the protocols its Ethernet port and its RS-485 port speak, the most devices a bus port takes, its BACnet profile, and whether it can be a BBMD and route; Check reads them for the networks on its ports (CK-74).
- **DE-90** `+ Device` makes a device in this project, suited to the picked row and the size it has now, and gives it to that row if it had none; *From the library…* lists the shared library to bring one in (*Use in this project*) or delete one from the library.
- **DE-91** What's placed on a GA is what's been picked: a part placed takes its device's size, a strip its device's width for each terminal, and a device picked or resized later resizes what's placed (LA-34).

### Network view

- **DE-59** *+ Network ▾* offers the kinds, **LAN, off a switch** or **Bus, off the controller**, and adds a network of the kind picked (*LAN 1*, *Bus 1*…), picked, with a name and a protocol (picked as DE-14 says, *BACnet/IP* or *Modbus RTU* to start).
- **DE-60** Comms plant is put on a network in the plant's Properties (*Network*) or from the network's list (*Put a device on it…*).
- **DE-61** Devices are in table row order, which is the order along a bus. ↑ ↓ moves a device, and its row in the table moves with it.
- **DE-62** Deleting a network leaves its devices on none.
- **DE-63** The view draws the controller and a switch along the top (the switch only when there's a LAN), each LAN as a trunk off the switch with its devices, each bus as a chain from the controller, each device's address under its tag where it has one and each network's settings in its heading (*COM A: Bus 1 · Modbus RTU · 19200 8E1 · 3 devices*, DE-99). Past sixteen devices on a LAN or eight on a bus the rest are counted (*… FCU-17 to FCU-19 (3 more)*).
- **DE-64** A network can name its **Port**: a group of terminals marked as a serial port in the controller's (or a device's) Terminals window, or, for a LAN, a group holding Ethernet ports (a switch's, DR-93). The sheet prints it at the controller end (*COM A: Drives bus*).
- **DE-65** Once that port has wires on it, the network's devices and their order come from the drawing (*from the drawing*, no ↑ ↓), followed from the port to each device's serial port and on; on a LAN, to each device's Ethernet port too, through link ends, so Ethernet wires to a switch put a device on that LAN. A device the wiring reaches that isn't on it in Design says so (CK-36).
- **DE-66** *Place as sheet* adds a spare sheet titled *Network diagram* at the end of the set, with a Network diagram on it that's redrawn whenever the networks change.
- **DE-67** The switch on the Network view is drawn only: it has no tag or ports. A switch drawn on a sheet is plant like any other, its ports shown as ports (DR-93), and a LAN on its ports reads the wiring (DE-65).
- **DE-98** **Addresses and settings** (v0.7 E22): a network holds its settings and each port on it its address, and which fields those are comes from its protocol, each protocol a row of data read by the same code for drawing, checking and scheduling. Every field is optional.

  | Protocol | On the network | On each device | Must be unique |
  |---|---|---|---|
  | BACnet/IP | Subnet, gateway, UDP port (47808 greyed), BACnet network number, BBMD address | IP address, device instance (0 to 4194302), device name | IP on the network; instance in the project |
  | BACnet MS/TP | Baud rate, BACnet network number, max master | MAC address (0 to 254), device instance, device name | MAC on the bus; instance in the project |
  | Modbus TCP | Subnet, gateway, TCP port (502 greyed) | IP address, unit id | IP on the network |
  | Modbus RTU | Baud rate, parity and stop bits (8E1, 8N1, 8N2) | Unit id (1 to 247); the port's owner is the master and has none | Unit id on the bus |
  | Other, and M-Bus, KNX, DALI and the rest | A free *Settings* line | A free *Address* | Address on the network |

  Not held: network card MAC addresses, firmware, passwords, object lists and point mapping.
- **DE-99** Picking a network in the Network view shows its settings in the side panel (its protocol's network fields, *Addresses by others*, *Addresses used elsewhere*, and what its port's owner's device says its port speaks and takes) and, under the drawing, its devices as a table: its port's owner first, then its devices in order, each with Device, Description, Port and a column for each of the protocol's device fields, typed down the column. A value the protocol doesn't allow shows red. **Fill down**: with rows ticked and the first one's value typed, the rest count on from it (*192.168.10.21, .22, .23*; *1, 2, 3*; *FCU-09, FCU-10*). A ticked row that takes no address (a Modbus RTU bus's master, whose cell reads *master*) is passed over: it counts on from the first ticked row that takes one, and says *Type the first one's, then fill down* only when that row is empty (v0.8 E10). Under the table, what Check says of its addresses, and what's used elsewhere.
- **DE-100** A device has an address for each of its ports that's on a network: the controller's Ethernet port its address on the LAN and its COM A its place on the bus. Comms plant with no terminals drawn can be put on a network and given an address. A plant item's Properties show its addresses, not for editing, with *Network →*.
- **DE-101** A network can be ticked **Addresses by others** (no address is asked for) and can hold **Addresses used elsewhere**: a list or ranges on the job's other panels (*192.168.10.1 to .20, 10000 to 10020*), which Check treats as taken. A range's end can be written as its last part.
- **DE-102** `{address}` in a plant's *Information* line prints its address on its network (by network when it's on more than one). Nothing else of an address is printed on a device's view.

### To draw

- **DE-68** *To draw* lists what Design has that isn't on a sheet: **Panel** plant, **Field plant** and **Modules**, each with a red dot until drawn. What's drawn is ticked, with its sheets. A module's line reads as its title row does, its place on the rail first: *A3-23 Module 3 · UIO-16* (v0.8 E62). The header counts *n left of m*. A module drawn with channels left undrawn has a red dot and says which, as runs (*IO13–IO16 not drawn*), with *Place another view* (v0.8 E94); one with every channel drawn is ticked.
- **DE-69** Comms-only plant with no wired points isn't listed as to draw; it's shown under **On the network**, with *Show* opening the Network view.
- **DE-70** *Place on sheet* opens Draft with the item ready to drop on the open sheet, or the nearest schematic sheet, with its tag, pins and channel labels from the data.
- **DE-71** A point with no terminals gets them first: Ferrule suggests numbered terminals (`enable: 1 2 | fault: 3 4`) to correct to the datasheet's, then *Give terminals, then place*.
- **DE-72** Drawn modules offer *Place another view*, to split them across sheets; each view then prints where the others are, after its tag (DR-91, DR-76). **Plant is drawn once** (v0.8 E88): a drawn plant item offers no *Place another view* (Design, To draw, the Plant list); placing it again says *Plant is drawn once: U1-30 is on 2-25, with all its terminals*. Plant with more than fits on one view is split into two plant items by name in Design.
- **DE-73** Plant not fully allocated can still be placed; the line reads *not all allocated*.
- **DE-74** ~~**Interlocks** are listed with their state, and *Prove all* proves them one at a time, showing progress (*Proving 2 of 4…*) with *Cancel*.~~ *Withdrawn in v0.6 (E19): nothing proves an interlock, and To draw doesn't list them.*

### Interlocks

- **DE-75** *+ Interlock* in a point's Properties makes *this point is never on while that condition holds*: a condition is any on/off point in the table, on or off. A point's interlocks are listed in its Properties, and so are its expectations, each edited there as in the Expectations window: one about this input, or a *never* that names it (an interlock's own are its interlock's). *+ Expectation* adds one for this point: an input's *should be on when* the first part in the list is, otherwise *never this point and* that part. An expectation is deleted by the red *×* in its top corner, as an interlock is. Points and parts are named as SM-35 says.
- **DE-76** An interlock takes several conditions, joined by **all of** (only while every condition holds) or **any of**. *+ Condition* adds one.
- **DE-77** Each interlock makes a *never* expectation, shown in Expectations… as made by an interlock. It can't be edited or deleted there, only in Design.
- **DE-78** The expectation follows: renaming either point or duplicating the plant keeps it right; deleting the interlock removes it.
- **DE-79** ~~*Prove* (Properties), *Prove all* (To draw) or *Check logic* (Simulate) tries every sequence that can affect it. Results: **Proved**; **fails** (Check logic shows how); **never on: is it powered?** (its point can't come on, so nothing is proved); **not drawn** (a point it names isn't on a sheet); **not proved: too many sequences**; or **not proved yet**.~~ *Withdrawn in v0.6 (E19): an interlock's expectation is judged live in Simulate as any is (SM-25 to SM-28); a point it names that isn't on a sheet is Check's (CK-59).*
- **DE-80** ~~A proof is for the circuit as it was. An electrical change (a wire, a part, a link, a point, an interlock) and the interlock reads *not proved yet* until proved again; moving a part or its label, retagging it, a wire's route or a note doesn't. Entering Simulate proves those not proved yet, one at a time in the background, and the Simulation panel shows *Proving 1 of 2…* with *Cancel*, then how many are proved. It's never run on each edit.~~ *Withdrawn in v0.6 (E19).*

### Points schedule

- **DE-81** *Points schedule* opens Schedules on its *Points* tab (SC-1), or turns it to that tab when it's open; its CSV, `<drawing ref., or the file name> points schedule.csv`, is downloaded from the tab.
- **DE-82** Columns: System, Tag, Description, Point, Form, Signal, Type, Goes to, Controller, Module, Channel, Via, Wired. Rows are by system, in table order.
- **DE-83** Unallocated points are listed with the channel empty. Plant with no points is a row of its own.
- **DE-84** *Via* names the relay when the check traced one. *Wired* is one of: direct, via, confirmed, to review, not drawn; it agrees with Properties.
- **DE-103** **Import points…** (Design's plant view, v0.7 E21) reads Ferrule's own points layout and nothing else: the columns System, Tag, Description, Point, Form, Signal, Type, by their headings, the first seven of the points schedule (DE-82), so an exported schedule reads back; other columns are passed over and there's no column mapping. A file without them is refused, saying which are missing. *Get points template* downloads an empty CSV with those columns.
- **DE-104** Choosing a file shows a table first, as Renumber does: each plant item and point that would be added, changed or removed, with the line it's on, and each row that can't be taken and why (no tag, a tag not numbered yet, a form or signal that isn't one of Ferrule's or not one its form has, a type that isn't what its form needs, a point twice). A form is read by its name as the schedule writes it (*volt-free contact*); *comms* with no point is a comms device. *Apply* names what it does (*Add 4 plant items and 12 points*) and is one undo step.
- **DE-105** How the file is taken, one of three, picked in the window: **Add what's new** (as it opens: a row whose tag and point are already there is skipped and listed as skipped); **Add, and update what's there** (a plant takes the file's description and system from its first row, a point its form and signal); **Make the project match the file** (as the second, and plant and points not in the file are removed; a controller's module and a panel device aren't, as they aren't schedule rows). Something to be removed that's drawn, allocated or named by an interlock or expectation says so on its row, and *Apply* counts them (*remove 3 plant items, 1 of them drawn, allocated or named*). A match is by tag, and by tag and point name for a point. A plant added gets the tag as typed (fixed), its description and system (a system not there is added), and points with their form and signal; nothing is allocated, no device picked and no terminals made.

---

## 6. Draft (DR)

The electrical drawing: parts, wires, rails, plant views, numbering and links. In Draft only drawing parts can be selected; annotations are drawn grey and can't be picked.

### Placing

- **DR-1** Picking a part in the browser and clicking on the sheet places it, snapped to the grid. The tool then returns to Select, unless *Keep placing* is on or the click was made with `Ctrl` held, which keeps the part for the next click (WN-20).
- **DR-2** Typing in *Find a part…* narrows the list by name or group; `Enter` picks the first match; `Esc` clears it.
- **DR-3** While placing, `R` turns a part that turns (DR-8), or switches an earth block between vertical and horizontal. There's no flip while placing: a part that flips is flipped from its Properties.
- **DR-4** Picking the active part again, or `S` or `Esc`, returns to Select.
- **DR-5** Parts are grouped: Contacts, Operators, Coils, Protection, Loads, Connection.

### Selecting and editing

- **DR-6** Click selects. Dragging on empty paper box-selects. `Shift`/`Ctrl`+click adds to the selection. `Ctrl+A` selects everything this workbench edits on the sheet.
- **DR-7** Dragging moves the selection on the grid, its wires following.
- **DR-8** Current flows from the top of the sheet to the bottom, so a part turns only where it still reads as easily turned. `R` turns the incoming supply, the cable screen, the terminal strip line, a picture and a link end (DR-40) a quarter turn at a time; text and the tables (revision list, bill of materials, symbol legend, controller map, network diagram) level or up the page; an earth block between vertical and horizontal (PT-11). Nothing else turns: contacts, push buttons, selectors, isolators and breakers, fuses, coils, lamps, the motor, the transformer, terminals, socket outlets, connectors, earths, blocks and rails, plant and module views, arrows, polygons, boxes, highlights and call-outs. *Rotate* isn't offered for them and `R` says so. A link end points along its wire, its turn taken from the wire, so it stays right when the wire is moved or redrawn, unless it's been turned by hand (DR-40). A *Flip* tick in Properties is offered only on the parts that flip: a contact set to changeover, a selector with changeover poles (the whole switch) and the incoming supply. A plant or module view doesn't flip: its terminals go on the bottom by its side, or a group's (DR-69). Only the symbol turns over: the tag, the label and a selector's position names stay exactly where they were, and terminal numbers go with their terminals and still read the right way up. There's no `F` key. A part that was flipped or turned and no longer can be is drawn the usual way.
- **DR-9** Arrow keys nudge by 1 unit, `Shift`+arrow by 2.
- **DR-10** `Ctrl+D` duplicates the selection 4 units to the right and selects the copies.
- **DR-11** `Del` or `Backspace` deletes selected parts, wires, sections and clouds.
- **DR-12** `Ctrl+Z` undoes, `Ctrl+Y` or `Ctrl+Shift+Z` redoes.
- **DR-13** Properties for one part shows its name, sheet, column and position; *Tag* and *Tag fixed*, and while *Lock numbering* is on *Released from Lock numbering* (NU-9); *Label* and *Label width*; its own settings; *Rotation*; and on a sheet with a boundary, *In panel* or *Field (below boundary)*.
- **DR-14** A setting that doesn't apply to the part as it's set is greyed and reads what it's fixed to.
- **DR-15** A label is one line unless *Label width* is set, which wraps it.
- **DR-16** A part's tag prints at 2.5 mm and its label under it at 1.8 mm, closed up to suit its smaller size, both ending against the part (v0.8 E41): on every part with its tag and label to its left (contacts, push buttons, selectors, isolators and breakers, fuses, coils, lamps, the motor, the transformer and the rest drawn the same way, the earth block, and the cable screen's label with its cable under it); a label with a *Label width* wraps at that size. A socket outlet's, a block's or rail's, a plant or module view's text and Annotate's box are as they were, and a terminal's and a link end's are already 1.8 mm. A part's labels (tag, label, a timer's function and maker's code; a plant view's text under its box) move as one block: select the part and drag them: they go anywhere, to fit a tight space, and stay exactly where they're let go, on the sheet, in print and after saving (v0.8 E37, E42); with `Ctrl` held they move in half-unit steps, to line them up (v0.8 E42). A part's **rating** is a block of its own (v0.8 E40): on the isolator (an overload relay's *Setting*), the fuse, the transformer and the motor, it's dragged by itself, the same way, and dragging the label leaves it where it is, and the other way round. *Label back to its place* puts both back.
- **DR-17** With several things selected, Properties gives the count; with terminals among them, *Terminal strip* and *Show the strip identifier beside them* for them all; with hand-routed wires among them, *Reset wire routes*.
- **DR-100** A change that takes a terminal off a part takes the wires on it with it (v0.8 E76), as an unticked view terminal's go (DR-65): poles on a breaker, isolator, fuse, push button or selector, a contact's kind, a lamp's *Lamp test terminal*, an isolator's auxiliaries and the like. *Undo* brings the change and the wires back. An earth block is a case apart (v0.6 E2): its *Terminals* is never taken below a wired terminal. A wire on a terminal its part hasn't got, in a file saved before this, is dropped as the file is read, the conductors worked out again with their numbers kept.

### Wires

- **DR-18** `W` or *Wire* starts the wire tool: click a terminal, then another. `S` or `Esc` returns to Select.
- **DR-19** Clicking part-way along a wire tees into it and adds a junction dot. The two halves keep the colour the wire had; the new leg drawn off the tee takes it too, and can be set to another (DR-27).
- **DR-20** A wire to a distribution block or rail drops straight onto it.
- **DR-21** Wires route themselves at right angles around parts, and keep a clear unit off terminal strips and module pin rows.
- **DR-22** Selecting a wire and dragging a leg adjusts the route by hand (*Route: adjusted by hand*); the ends stay on their terminals. *Reset route* hands it back to the router.
- **DR-23** A wire's Properties: *Wire number* and *Lock number*, the whole wire's; *Cable*, the whole wire's (DR-94); *Size (mm²)*, the whole wire's (DR-98); *Released from Lock numbering*, shown only while it's on and its number isn't locked by hand (NU-9); *Core colour* and beside it *Stripe*, this leg's (DR-27, DR-92): its list starts with *Auto*, showing what it gives (*Auto · Rd*, *Auto · none*), picked while the leg's colour isn't set by hand; picking a colour or *None* sets it by hand, picking *Auto* gives it back, and *Stripe* is greyed on *Auto* (v0.8 E92); *Kind*; *Show number*; *Show colour*. On a field wire *Core colour* and *Stripe* can be set by hand (v0.8 E90, turning round E47): its *Auto* reads *Auto · none*, and under them *A field wire takes no colour by itself; one set here by hand prints on its label. The panel's colour is carried through it.* *Show colour* is offered on a wire with a colour it can print. Setting *Kind* to *Field wire* takes an *Auto* colour off (a field wire's *Auto* is none) and keeps one set by hand; set back to panel wiring, *Auto* fills again (v0.8 E92). There's no *Function*.
- **DR-24** A wire's number and colour print as one label, number then colour (`8-23A Bn`, `8-24 Bu/Wh`), with no separator: the number at 2.5 mm, the colour at 1.8 mm. It reads left to right just above a horizontal run and bottom up just left of a vertical one, so the wire underlines it, whichever end the wire was drawn from. It sits in the middle of the longest run; too long for a short wire that lands on a block or rail, it runs away from the block instead of across it. A wire that shows only one of the two prints that one. Anything more about a wire goes in a Text note.
- **DR-25** A wire's number prints once per sheet, on its longest run, with the colour of the leg it sits on; every other leg with a colour prints its colour. A leg whose colour differs from the one the number sits on prints its own label, number and colour. Earth and field wires don't print their number unless *Show number* is ticked, a leg of another colour included. A field wire prints a colour set on it by hand (`Bu/Wh`) and Colour check shows it (v0.8 E90); by itself it has none, and a colour left on a wire that's a field wire only by where it's drawn, not set by hand, isn't printed or shown. A leg's *Show number* and *Show colour* ticks say whether it prints each.
- **DR-26** The label is dragged along its own wire as one piece. *Label back to its place* undoes it.
- **DR-27** **Colour is held by each leg,** a leg being one drawn wire between two ends (a terminal, a tee or a link end); the number still belongs to the whole wire. A leg with no colour takes the colour of what it's connected to: another leg, a block or rail with one (its conductor's colour on a supply, a local one's own *Core colour*), or an Incoming supply's arrow, its conductor's colour set under Supplies, as a rail on that conductor passes it on (v0.8 E29). It happens when the leg is drawn and when something it's connected to is given a colour, a block or rail being assigned a supply's conductor included, and a supply's conductor that an Incoming supply's arrow is on being given or changing its colour; legs that take a colour pass it on, so colouring a conductor fills the uncoloured wires on it and beyond them. *Connected* is joined directly (at a tee, through a terminal, through a plant's *Through* point from In to Out, across a linked pair of link ends, on an earth block) or across a pole: a contact, a push button (each pole, normally open or closed), a selector, an isolator, a fuse, and a plant or module view between the pins of a point that switches (a relay output's common and NO, a plant's fault contact). A load ends it, and a block or rail gives its colour without joining its wires to each other. A leg with a colour is never changed by this, and a leg with none connected to two different colours is left without. **A leg's colour is *Auto* or set by hand** (v0.8 E92). One taken this way is *Auto*: it follows what gave it, so when a block's, rail's or conductor's colour changes, a leg's set by hand changes, or a wire it came through is deleted, the *Auto* legs that had the old colour through *Auto* legs, with nothing else of that colour still giving it them, are cleared and filled again (blocks, rails and arrows first, then legs set by hand into what they leave). **A colour set by hand, or *None* set by hand, is never changed by anything automatic:** a wire drawn to it, its *Kind* changed, a rail's or supply's colour changed, a file read. *Auto* in the colour list gives it back (DR-23). **A field wire takes no colour by itself** (v0.8 E16, E90): a field wire (set as field by hand, or with an end outside the panel boundary, DR-24) is never filled from what it's joined to. Its cores can be coloured by hand (*Bu/Wh* for an RS485 pair), which prints (DR-25) and is passed to nothing; set back to none, it has none (v0.8 E90, turning round E47). **The panel's colour is carried through it** (v0.8 E43): it joins its two ends as a tee does, so a panel wire reached through a field wire, across a point that switches and back through a field wire, takes the colour that went out (24 V out red to a plant's contact, 3-47 back from it to a coil red). A point that doesn't switch ends it, as a load does. *All of them* (DR-28) reaches the wires beyond a field loop, never the field wire. The leg on an Incoming supply's arrow is a field leg like any other: uncoloured, the arrow's colour carried through it and the isolator to the panel wires beyond. A field wire's *Auto* colour is none, whether it's set to *Field wire* by hand or is one by where it's drawn; an *Auto* colour left on a wire that's a field wire only by where it's drawn isn't printed, shown or passed on, and is used again back in the panel; one set by hand stays and prints (v0.8 E90, E92). A file is read with a field wire's *Auto* colour dropped and one set by hand kept.
- **DR-28** Changing the colour of a leg that had one, or of a supply's conductor or a local block or rail, asks *Change the 6 connected wires that are Og as well?*, with *All of them* and *Just this one*, when there are any connected legs **set by hand** with the old colour; *Auto* legs follow by themselves and aren't counted (v0.8 E92). *All of them* changes the connected legs set by hand that had the old colour, reached through legs of that colour, and leaves a leg set to something else (a green-yellow earth tee) and what's beyond it. `Esc` or × leaves everything as it was.
- **DR-29** A wire goes straight onto a terminal and keeps its number through it. Where two or more land on one terminal from the same side, their last runs are drawn 1 unit apart, centred on the terminal, and turn in to meet it over the last unit: three, one either side and one straight in; four or more share the same 2 units, closer together. Only the shared end moves (a wire that doesn't turn before it turns out a unit from where its run starts), and a wire's label goes with it only if it's on that run. It's how they're drawn, not what they are: the same wires, ends, numbers, colours and dots, and the routes kept unchanged; Colour check, the selection outline, print and PDF follow the drawn line. Junctions, blocks and rails are tees and link ends have one wire: none of them fan.
- **DR-30** *Kind*: **Automatic** (by the panel boundary), **Panel wiring**, or **Field wire** (dashed).
- **DR-31** A wire is field wiring automatically when an end is in the field: on a part below the panel boundary, or on the field side of a terminal in the boundary's block, the connection below it, so a link between two boundary terminals' field sides is field wiring (v0.8 E65). Otherwise it's panel wiring: plant drawn above the boundary, or on a sheet with no boundary, has solid, numbered panel wiring. A leg on an Incoming supply's arrow is panel wiring like any other (v0.8 E82, E68's field legs reverted): the drafter says which wires are cable, setting the incoming legs' *Kind* to *Field wire* by hand. *Kind* set by hand overrides either way: a wire set to *Field wire* is dashed, unnumbered and uncoloured; set back to *Panel wiring*, it takes its colour from what it's connected to again.
- **DR-32** Wires from a cable screen are dashed.
- **DR-33** *Colour check* (beside Split) draws every wire, block and rail in its core colour, each leg in its own and a core with a stripe or green-yellow in its two colours, with a slight dark edge, the same on every core, white included (as in 0.5.28), and grey dashes where no colour is set; a field wire in a colour set on it by hand, else as no colour (v0.8 E90). Print and PDF stay black.
- **DR-92** A core can have a stripe: beside *Core colour*, *Stripe* is None or any listed colour, both picked from lists. Blue with a white stripe is *Bu* with stripe *Wh*, and prints with a slash, the main colour first: `Bu/Wh`, on the wire's label and in the *Colour* column of its markers. Green-yellow is one pick, takes no stripe and prints `Gn/Ye`. A stripe goes with its colour wherever a colour is passed on (DR-27), and like the colour can be set on a field wire by hand (v0.8 E90), and the same pair is offered for a supply's conductor's colour. The letters are the standard's (IEC 60757): blue is *Bu* and white *Wh*.
- **DR-94** A wire's **Cable** is free text (*Cat6*, *USB*, *2-pair screened*), the whole wire's, kept as its number is when the wiring changes. Set, it prints beside the wire's label once a sheet, after the colour at the colour's size, on the leg its number is on, else its longest, and with the label on a link end that carries it. A **cable screen** has the same *Cable* in its Properties, for the cores it crosses, printed beside it under its label. Schedules lists both (SC-4).

### Links and cross-references

- **DR-34** Selecting a contact and picking its coil under *Driven by coil* (listed by tag and description) links it: it takes the coil's tag and the next pole number, the pole's first digit. Its second digit goes by the coil's type, as the devices in the field are numbered (v0.8 E75): on a **relay** every pole is a changeover, so a normally open contact prints n1/n4 (11/14, 21/24…), a normally closed n1/n2 and a changeover n1/n2/n4; on a **contactor**, dedicated contacts, normally open n3/n4 (13/14), normally closed n1/n2 (21/22) and a changeover n1/n2/n4; on a **timer**, a timed changeover n5/n6/n8, a timed normally open n5/n8 and normally closed n5/n6, and an instantaneous contact as a relay's. The symbol shows which side is used. Only the printed marks change: the terminals wires land on stay 13/14, 21/22 and 11/12/14, so nothing moves and the file doesn't change. The contact, its coil's contact table, and wherever a contact's terminal is named in words (the wire check, terminal plans and schedules) read the same marks from one place (v0.8 E83). Check's pole count (CK-55) is unchanged.
- **DR-35** A linked coil gets a **contact table** to its right, with the coil's tag above it, listing each contact, its type and where it is. Once its coil is selected, dragging moves the table, anywhere, or in half-unit steps with `Ctrl` held, as a label is (DR-16; v0.8 E42, E46); with the coil not selected a drag moves nothing. *Put the contact table back beside the coil* undoes it. Clicking a row jumps to that contact, selected or not, in Simulate too, where the table isn't dragged; clicking the table elsewhere does nothing, as a click on a label doesn't select its part (v0.8 E63). The move cursor shows over the table only while its coil is selected, and while it is the table has the selected part's blue box round it, as a label block has, moving with it as it's dragged (v0.8 E64).
- **DR-36** Double-clicking a contact jumps to its coil; a coil, to its first contact; a link end, to its partner. Where you land is highlighted until something else is selected.
- **DR-37** References are always in full (`11-06`), on the same sheet too.
- **DR-38** A contact linked to a timer coil is timed by it: it draws the delay mark for the timer's function and takes 17-18 (NO), 15-16 (NC) or 15-16/18 (changeover). *Instantaneous* keeps it a plain contact switching with the coil. Unlinking returns it to a plain contact.
- **DR-39** Draft numbers a relay's terminals, A1 and A2 on its coil and 11, 12, 14 and so on by pole on its contacts, and a device doesn't change them. There are no *Relay pins*: a device's *Poles* is read only by Check (CK-55).

### Link ends

- **DR-40** A wire carries on to another sheet from a **link end**, the end of a wire on bare paper. A wire drawn from a terminal and finished on bare paper ends in a **source** (it leaves the sheet there); one started on bare paper and finished on a terminal begins at a **destination** (it arrives there). It points along its wire, until it's turned by hand: `R` (or *Rotate*) turns a selected link end a quarter turn, and from then it stays as turned when its wire is moved or the sheet is routed again; *Follow the wire* in its Properties, shown only while it's turned by hand, points it along its wire again. A link end isn't a part: it's not in the parts list, can't be placed or dropped on a terminal, is the end of one wire only, and goes when its wire does.
- **DR-41** A link end is selected by itself. Its properties: its label, *Continues at* (its partner, from a list), *Link…*, *Go to* the partner, *Source*, and *Same label as its source*. Ticking or unticking *Source* swaps the pair, so one drawn backwards is put right.
- **DR-42** *Link…* then a click on another link end, on any sheet, pairs them: the one linked from is the source and the one clicked its destination. *Link…* from a source then a click on bare paper carries the wire on in one move: it starts the arriving wire there, already linked, to be finished on a terminal. A bar across the top says what's being linked; `Esc` cancels.
- **DR-43** A source is the outline of an arrowhead pointing away from its wire; a destination the outline of an arrow's tail, notched at the back, pointing into its wire. One not linked yet is struck through, on paper as on screen, and has no place in brackets.
- **DR-44** A link end prints its partner's place in brackets, `(9-18)`, above its label, both at 1.8 mm (v0.8 E35), the two one block that's dragged as one, as a part's tag and label are: past its far end on a horizontal end, the place over the wire's line and the label under it; to the right of its far end on a vertical one. **A link end with no label prints its own place instead** (v0.8 E35): `2-7` at 2.5 mm, over its partner's place in brackets at 1.8 mm, so each end of an unlabelled pair is found from the other's bracket by reading; one with a label (a destination showing its source's counts) prints the label and the bracket and not its own place, and one not linked yet, with no label, prints its own place, struck through as the end is, with no bracket. Its own place is worked out as its partner's is, live as it's moved. **The block's lines are centred on one another,** a wrapped label's lines too, on vertical and horizontal ends alike; this is for link ends only, every other part's tag and label block being as before. The place is sheet, column and a letter where link ends share a column: the highest keeps the plain place and those below it, working down, get A, B, C (`(9-18)`, `(9-18A)`, `(9-18B)`). Only link ends count, not the parts, terminals or wires in the column. It's worked out as they move, with no Renumber: move a link end and its partner's bracket follows. *Go to* and the *Continues at* list show the same place. A destination shows its source's label unless *Same label as its source* is unticked. Brackets always mean a place; a bare number always a wire.
- **DR-45** The wire keeps its number across the pair: it's one wire, numbered from where it's fed on whichever sheet that is (NU-6, v0.8 E34), and the leg arriving takes the colour of the leg leaving (DR-27). A wire too short for its own label (DR-24) prints none, and its link end prints it: number then that leg's colour, above a horizontal end reading left to right; alongside a vertical end, against its left side, reading bottom-up as a label on a vertical wire does (v0.8 E33), from level with the wire's end of it and away from the wire past the end's far tip, so it takes about a unit of width however long it is and a row of ends three units apart doesn't clash. A wire long enough for its own label still prints it itself.
- **DR-46** An unlinked link end carries no reference: there's nothing to type, and *Check* reports it (CK-4).
- **DR-47** A link end can't pick a supply: a wire reaches a supply only by being drawn onto its block or rail.

### Distribution blocks, rails and supplies

- **DR-48** *Supplies* (top bar) lists the project's supplies, each one voltage system, with a one-line help at the top. **On a supply:** *Name* (typed), *Voltage* (a number, in volts) and *System*: Single phase AC (Line, Neutral), Three phase AC (L1, L2, L3), Three phase AC + N (L1, L2, L3, Neutral), DC (+V, 0V), DC split (+V, M, -V); beside them whether its rails are drawn heavy or light, and *Delete supply* (its blocks and rails become local). The voltage is between lines: 400 on a three-phase supply; on DC split it's either side of M, 15 for ±15 V. **On each conductor:** its role, shown and not picked; *Name* (typed, printed beside a block or rail); **tag** (a whole number, given from 1 in the order conductors are made, changeable, 0 allowed); *Colour* (with a stripe, DR-92); *Size* in mm², typed or picked from the usual sizes (DR-98); *Sheets* (read only). **+ New supply** takes a name, a voltage and a system and makes the conductors to suit, each named as its role, to be renamed. Changing the system adds or takes away conductors: one whose place is still there keeps its name, tag and colour (Line becomes L1; a return stays a return), and one taken away that blocks or rails are on is asked about first; a conductor taken away takes the lines switched from it (DR-96). Each supply has its own 0V or Neutral; where two are bonded the drawing joins them with a wire. Separate systems at one voltage are separate supplies. Earth isn't a supply. New projects start with none. The wires on a conductor's blocks and rails with no colour take its colour, and its *Auto* wires follow it when it changes (DR-27, v0.8 E92). Colours are IEC codes: Bk, Bn, Rd, Og, Ye, Gn, Bu, Vt, Gy, Wh, Pk, Tq, GnYe. There's no kind, no free-text voltage, no function, and no table of colours by function: every box is a drop-down, a number or plain typing.
- **DR-49** A **Distribution block** is the physical busbar or block: drawn heavy, tagged W, placed on the GA, counted in the bill of materials. A **Power rail** is the common of a drawing, not a part: no tag, not on the GA or the bill of materials, no ways. Its weight is worked out from its supply's voltage and system (SH-14): extra-low up to 50 V AC or 120 V DC (a DC split supply by +V to -V), so 110 V AC is drawn heavy and 110 V DC light, and a return at its supply's weight, so N on a 230 V supply is heavy. There's no setting on the rail; on no supply, or a supply with no voltage, it's drawn as extra-low voltage, and Properties says which.
- **DR-50** A block or rail picks a supply's conductor, listed by supply (*Controls: CCT*); a switched line is listed under its line, saying so (*Controls: LT (switched from CCT)*, DR-96). Everything on the same conductor is joined on every sheet. An Incoming supply picks a supply, not a conductor, and is wired to its blocks or rails like any other part, as a plant's power output is, so an isolator drawn in between switches what's after it.
- **DR-51** A block or rail on no supply is *local* and joins nothing else. Deleting a supply, deleting a switched line, or a conductor going with a change of system, makes its blocks and rails local. A local rail stays for a one-off with no tag and no check.
- **DR-52** A block or rail's name sits at its left end beside its tag; on a supply it's its number at 2.5 mm and the conductor's name in brackets at 1.8 mm (v0.8 E36), the number next to the bar at both ends (v0.8 E39): at the left end the name first, `W1-9 (L) 1` on a block after its tag, `(CCT) 4` on a rail, so down a stack of rails the numbers line up against their left ends; at the right end the number first, `4 (CCT)`, so the two ends mirror each other. A local block or rail (on no supply, DR-51) has no number: its own name, if it has one, at 2.5 mm with no brackets. *Name at both ends* prints it at both. With the block or rail selected, the name at each end is dragged by itself, as a label block is (DR-16: anywhere, `Ctrl` for half-unit steps); while one is moved its Properties show *Left name back to its place* or *Right name back to its place*. The tag and label move as a block as before.
- **DR-53** On a supply, a block's or rail's Properties show the conductor picked, *Name at both ends* and its length (2 to 150 units): its name and colour are the conductor's, so everything at one potential is one colour, and there's no *Name*, *Core colour* or *Function* to set. A local block or rail has *Name* and *Core colour*; moved from a supply to local, they come back empty.
- **DR-96** A supply's **switched lines** (E49): under a supply's own conductors, *+ Switched line* adds a line fed from one of that supply's lines through a switch on the drawing, as many as the panel has (LT, FCCT, PCCT…). Each is listed under the line it's switched from, indented: *↳ from* picks that line, any line of the supply, a switched one too (PCCT from FCCT), but never a return, itself or one switched from it. It has its own *Name*, *Tag* and *Colour* as any conductor (its line's colour to start with), and its voltage, band and return are its supply's: its role is its line's. ✕ deletes it, its blocks and rails becoming local and the lines switched from it switched from its line instead; only a switched line has one. A system change keeps it on its line (from single phase to three phase + N, a line switched from Line is switched from L1).
- **DR-97** What switches a switched line is read from the drawing, never typed: the parts on the shortest way from a block or rail on its line (or its supply's Incoming supply) to one on it, every switch closed, a switch being a contact, push button, selector, isolator or a plant's contact, not a fuse or breaker. Supplies says under it *Switched by S7-49 LAMP TEST, from the drawing* (several in series joined *, then*); *On no sheet yet* with no block or rail on it; *Nothing on the drawing switches it from CCT*, or *Wired straight to CCT: nothing switches it*, in amber, as Check says (CK-63, CK-64).
- **DR-90** A distribution block's **ways** are counted from the drawing: each wire drawn onto it needs one, a wire to a link end or a rail included. Nothing is typed in and there's no setting for spares; Properties shows *5 wires: needs at least 5 ways*. Each drawn block is its own part with its own ways, and a block doesn't span sheets.

### The panel boundary and terminals

- **DR-54** Ticking *Panel boundary* in a sheet's settings draws the boundary as a **terminal block** across the sheet, with white space at each end.
- **DR-55** A terminal placed on the block, or dropped within a unit of it, becomes a cell of the block with its number written up the cell.
- **DR-56** Each cell is one column wide (2 units), and terminals in the block are at least 3 units apart, as a part's poles are, so there's a 1 unit space between cells and a part wires straight down. A terminal dropped closer than that to another moves along to the next free place. No two share a column.
- **DR-57** The strip name (`X1`) is at the left end of the block and again wherever the strip changes along it; the cells carry only the number (`3-13`).
- **DR-58** Dragging the block between terminals moves it, and its terminals with it.
- **DR-59** Everything above the block is in the panel; everything below is field equipment, and wires to it are dashed field cables.
- **DR-60** Terminal *Type*: Terminal; Fused terminal (a fuse on the panel side, on top of the terminal); Disconnect (an open knife link); Switched fuse (the knife with the fuse on its blade); Earth (the earth sign, and no number printed in its cell). A fused terminal's fuse is 0.66 of a unit wide and 1.5 long, the size of the one on a switched fuse's blade, in the middle of its lead (v0.8 E27), and the knife is 2.1 tall, in 3 units of wire above the terminal, so their upper connection is 3 units above it, on the terminal block and on a terminal by itself. On the terminal block a terminal's number stays in its cell when its label is dragged; a terminal by itself moves its number and label together.
- **DR-61** A terminal away from the boundary is a small circle and can show its strip identifier beside it.
- **DR-62** A **Terminal strip line** drawn through a group of terminals puts them all on its strip; it's drawn over the terminals it crosses.

### Plant views

- **DR-63** Draft's *Plant* window lists the plant made in Design, the sheets it's on and *Place view*. Plant isn't created, deleted or given terminals here: that's Design, and its Terminals window.
- **DR-64** *Place view* is available once the plant has pins.
- **DR-65** **A plant view shows every terminal of its plant** (v0.8 E88): it has no tick list, no line for other views and no bracket after its tag, and its only break is *power by others*. A plant has one view: a second isn't placed (DE-72), and a plant view copied (`Ctrl+D`) isn't placed while its plant is drawn, with the same line. A script that names a plant view's terminals gets every one; setting them is refused (*A plant view shows every terminal of its plant: plant is drawn once*). A terminal taken off the plant in Design takes its wires with it. Modules split across views as runs of channels, as DR-75 has it (v0.8 E94); their lines for other views and shared commons (v0.8 E51, E85) are for modules alone.
- **DR-66** Terminals sit in boxes 2 units wide and 3 apart along the view's edge, a 1 unit space between boxes. A terminal's id is what's read, so it's the large one: with an id, its number is in a square box at the edge, written across at 1.8 mm, and its id in a box behind it at 2.5 mm; with *Hide terminal numbers* (DR-67), the id's box alone, at the edge. With no id, its number stands in for it: one box at 2.5 mm, drawn the same whether numbers are hidden or not. Where every id on a view is one or two characters, ids are written across in square boxes; with any longer, each box is as tall as the longest needs, and the view is taller for it. Each id is written across if it fits across its box (one or two characters) and up its box only if it doesn't (three or more): the choice is each terminal's, not the view's (v0.8 E15), so on one view a ⊥ or a –V reads across while a Y40 is turned. Every terminal's boxes together are the same height: a terminal with no id on a view where others have ids and numbers are shown has one box the full height of the two. A view with no ids is one row of square boxes. The same on every side a view's terminals face. Each named group has a bracket: a thin line a clear unit beyond its boxes, from the outside edge of its first box to the outside edge of its last, both ends turned up a short way, with the group's name in capitals at 1.8 mm centred under it (a module's heading stays 2.5 mm). A group of one terminal has a bracket its box's width; terminals with no group or point name have none. The view is 1.1 units taller for the brackets. The tag (2.5 mm), description and information (1.8 mm) print under the box, wrapping to within about 1–2 units of the box's width, or to the view's *Text width* where one is set (DR-95).
- **DR-67** *Terminals…* (Design, on a plant or a module) opens one window, for plant and for modules, listing its terminals: a grip, **number** (what's wired: a whole number, its own on the device; a name is refused, as it belongs in the id; a number another terminal has swaps with it, v0.8 E31), **id** (L, N, COM, Y1, VO: what's read, which several terminals can share), **group** (IO1, AO1), drawn when present, and **point**, **Shown as** (DR-93), with delete; on plant, not a module, a **Plant common** tick (SM-34). *Add terminal* adds one numbered one more than the highest. Rows are dragged to reorder: the list is the order they're drawn along a view. Numbers never change by themselves, after a delete or a reorder. **Typing a number another terminal has swaps the two** (v0.8 E31): 7 typed over as 1, that terminal is 1 and the one that was 1 is 7 (or has none, if this one had none); each keeps everything but its number (its place in the list, id, group, point and role, where it's shown, its wires), and it's one step to undo. **Clear all numbers** takes the number off every terminal in the list, and **Auto number** gives a number to each that has none, down the list in counting order from 1, carrying on from any terminal that has a number, which it never changes (cleared, 10 typed on the fifth and 25 on the tenth: 1–4, 10–14, 25–29). Where counting on would give a number a terminal already has, Auto number changes nothing and says so. Both pass over a port. So a list is put in order by dragging its rows, *Clear all numbers*, *Auto number*. A terminal with no number shows a dash in *Number* (a number can also be cleared by hand), prints no number on a view and in the schedules, and Check lists it as an error (`U1 has a terminal with no number`, CK-76); its id, point, views and wires stay with it, and the one-line entry gives it by its id. *Generate* and the one-line entry are unchanged: a run that would reuse a number is refused (DE-49). A point name not used yet makes a point, marked in Design until its form is set. A group that isn't a channel's can be ticked as a serial port. **Hide terminal numbers** (unticked in a new one) draws a terminal with an id by its id alone on every view; one with none still shows its number. Nothing about a point is edited here.
- **DR-68** A view takes a **Width** in Properties, or *Fit to sheet*; there's no handle to drag. The box always holds the view's width as drawn, edge to edge, break line included (the mark is on the edge and takes no room), a whole number of units, the rounding shared between its two ends so the gaps either side of its terminals match: it starts at the view's least width, stepping down stops there, and the view redraws with every step. A typed width is the width drawn; typing the least changes nothing, and a view nobody has widened keeps following its least as terminals are shown or hidden. Its groups of terminals spread with equal gaps; within a group they stay 3 apart. The first box is as far from its end of the box as the last box is from the other end, at least half a unit, with the groups' names inside; the terminals stay on the grid.
- **DR-69** *Terminals on*: the top, bottom, left or right, for the whole view; with more than one group, **each group faces any side, in any mix** (v0.8 E89, turning round E25): an energy meter with its comms on top and its CTs at the right. *Groups* is one compact table, a row a group, its *Side* picked in the row from all four (v0.8 E59), plant and module views alike; changing the view's side leaves a group set to a side of its own where it is, and a file is read as drawn. A view is one layout and one drawing whatever its sides: the usual view is every group on the top, a module view every group on the bottom. On every side the terminals are 3 apart and each named group's bracket runs alongside its boxes, between them and its name. A group on the top or bottom is laid out in the width left between the left and right groups, and one on the left or right in the height left between the top and bottom groups, so no group's boxes, brackets or name overlap another's. With terminals on more than one side, each side's first box is as far from the view's edge as its last box is from the other, within the half unit the grid allows, and never less than half a unit. **A break goes only on an edge with no terminals** (v0.8 E89). Plant's only break is *power by others* (v0.8 E88): on a free edge, of two or more the one where the row of the view's own terminals starts (the left of a top or bottom view, the top of a left or right one), then the end, then the edge opposite, with *POWER BY OTHERS* beside it outside the box. With no free edge, *POWER BY OTHERS* is a block of its own by the top left corner, with no break, dragged by itself as a rating is, and *Label back to its place* puts it back. A module's split edge is at the ends of its run (DR-75), where those ends fall on a free edge; an end on an edge with terminals has no break, and the bracket after its tag still says where the rest is (DR-91). The tag and description sit opposite the view's own side, under the box for left and right, below *POWER BY OTHERS* when it's under the box; with groups on both top and bottom they're moved by hand where they land across wires.
- **DR-70** A terminal is called by its id, else by its number. Where an id is on more than one of a device's terminals, what tells them apart follows in brackets in Check, the schedules and a point's terminals in Properties: its number where numbers are shown (`RET (62)`), its group where they're hidden (`L (MAINS IN)`). Inside Ferrule a terminal is told apart by its number, so a repeated id is never a functional problem; a wire can name a terminal by an id only one shown terminal has, and holds its number.
- **DR-71** Editing a placed view from Draft changes the same data Design shows.
- **DR-72** Labels can hold `{plant:…}` fields (the *+ field* picker), which always show the plant's current tag.
- **DR-91** A module drawn more than once says where else it's drawn: each view prints the places of the module's other views in brackets after its tag, `A3-23 (2-25, 3-40)` on sheet 1 and `A3-23 (1-12, 3-40)` on sheet 2, in drawing order. The brackets are 1.8 mm after the 2.5 mm tag, so the tag is read first. A long list wraps at a comma as a long tag wraps, within the view's width plus 1.5 units each side, the tag's line taking what fits. It's worked out live from where the views are; a module drawn once prints no brackets, and plant, drawn once (v0.8 E88), never does.
- **DR-93** A terminal can be **shown as** a port, in the Terminals window: *Terminal* (the default), *Ethernet*, *USB-A*, *USB-B*, *USB Micro-B* or *USB-C*. A port has no number (v0.8 E31): its *Number* is a dash and can't be typed in, one it had goes when it's made a port, *Clear all numbers* and *Auto number* pass over it, and it's printed by its name and keeps its `~` in the one-line entry (`~ETHERNET1`) so the line gives it back; made a terminal again it takes the next number. A port's symbol takes the terminal's box and number, in the terminal's own place on the view's edge (top, bottom, left or right), its connector's lip toward the edge; everything else is a terminal's: its name in its id box read up the page, its group and bracket, its wires, wire numbers and link ends. A view's layout doesn't change. *Generate* and the one-line entry make terminals, as before. An RS485, KNX or M-Bus bus stays ordinary terminals.
- **DR-95** A plant view (not a module's) takes a **Text width** in Properties, as a coil's *Label width*: its tag, description and information wrap to it, so a long description can run wider than the box where there's room. 0, the default, wraps them to the box as DR-66 says.
- **DR-99** A plant view's Properties has *Go to plant* (v0.8 E50): it opens Design on the Plant view with that plant picked, as Check's *Show* does for a Design finding. A module view's has *Go to module*, to its module on Design's Controller view, its slot on the rail and its card brought into view (v0.8 E58). The hint under the terminals says only where its terminals are edited (*Terminals…*). The Terminals window, opened in Design, stays open when the workbench changes.

### Module views

- **DR-73** A module view placed from To draw goes at the top of a schematic sheet with its terminals along the bottom.
- **DR-74** It has a title row (`A3-23 · Module 9 · DI-8 · part of A2-5, AHU-1 outstation`), the type heading, and for each channel its name over a bracket, then its terminals in boxes 2 wide and 3 apart, drawn as DR-66 says, with each point's label along its wire. The title wraps to the view's width.
- **DR-75** **A module view shows a run of channels** (v0.8 E94): one setting, *Channels* in Properties, how many it shows, picked from a list (*None: blank*, then *1: IO1*, *2: IO1, IO2*, *6: IO1–IO6*…), with no list of channels to tick and no *From* or *To*. A view placed from the interface (To draw, the Plant list), or copied, starts blank (v0.8 E61), with Check's line (CK-78); picking a number gives it that many channels in sequence, starting at the first channel no other view has drawn. A 16-way module: the first view set to 6 shows IO1–IO6, the next view placed and set to 6 shows IO7–IO12, one more set to 4 shows IO13–IO16. The list offers no more than are free, from the view's first channel to the next view's first or the module's end. A view keeps its first channel when its number changes, so a view after it never moves and its wires stay put; *None* makes it blank. Every channel in a run is drawn, spares too. A view that leaves channels out has a break at that edge (DR-91 says where the rest is). **A shared common** (a UIO's C) is one terminal, drawn once and wired only where it's drawn (v0.8 E85): on the view with the first drawn channel that uses it, under that channel's heading, and named on the other view's line (*On 5-6: IO1–IO3, C (5)*). When that view stops drawing every channel on it (its *Channels* lowered, the view or its sheet deleted), it moves to the view that now has the first; its wires at the old place go, as a terminal's do when the view stops showing it, and *Undo* brings them back. Above *Channels*, one line a view says what's on the module's other views, as a run (*On 16-7: IO1–IO8*), with one *Go to* (v0.8 E51). A script places a module's first view with every channel unless it gives a count, and a further view blank; terminals it names give a run from the first channel named to the last, refused where another view already has them (*No channels are free here: the next view starts where this one would*). When a module's channels change, a view whose run was every channel keeps every channel, and a run past the module's new end is shortened. A module with no channels (a host) shows every terminal on its view.
- **DR-76** A split module keeps one tag, from its first view. Each of its views prints the places of its other views in brackets after its tag in the title row, at 1.8 mm: `A3-23 (4-10) · Module 9 · DO-8 · …`, and with three views or more, all the others (`(4-10, 5-10)`). A continuation also names the points it shows (`DO5–8`) and doesn't say *continued from*. A point drawn there is referred to with where it is: `A3-23:DO5 (4-10)`.

### Templates (Draft)

- **DR-77** *Templates* saves the current sheet (*Save this sheet*), or a selected section box and what's in it (*Save selected section*), under a name.
- **DR-78** *Stamp…* makes a copy for other plant: for each plant in the template, pick existing plant, *The same plant*, or *New plant item…* with a tag. The copy gets fresh tags.
- **DR-79** A sheet template goes in as a new sheet (with a *New sheet title*); a section template goes where you click.
- **DR-80** A contact on a coil outside the template stays on that coil. A link end's link out of the stamp is dropped, and the stamped link ends are listed to link again.
- **DR-81** After a stamp, *Links out of the stamp* lists the links kept and the link ends and contacts to link again; each is a click to select.
- **DR-82** Stamped copies don't change when the template does.
- **DR-83** *To library* saves a copy in the `library` folder; *Import into project* brings one in from it.

### Table

- **DR-84** *Table* lists every element in the project: sheet, column, tag, type, label, *Tag fixed*.
- **DR-85** It filters by type, by plant, and by text in tag, type or label, and shows the row count.
- **DR-86** Tags and labels are edited in place. A linked contact's tag can't be edited (it takes its coil's).
- **DR-87** Ticked rows can be find-and-replaced in tags or labels, and have their tags fixed or unfixed in bulk.
- **DR-88** *Show* goes to the element on its sheet, in the workbench it belongs to.
- **DR-89** The table is for Draft; opened elsewhere it says so.
- **DR-98** **Wire sizes** (v0.7 E33): size is standard across a panel and said once, in a block. Each supply's conductor has a *Size* in mm² in Supplies (DR-48), and a wire on that conductor (NU-7) has it without being told, as it has its colour. A wire can be given a size of its own in its Properties; it then prints at the end of its label, after its colour, at the colour's size and always with its unit (`8-28 Bn 6.0mm²`, ruled 30 Nov 2026: a bare 6.0 isn't clear on a wire), once a sheet with its number as the cable does (DR-94), on a link end too (DR-45). A wire at its supply's size prints nothing, and giving it its supply's size clears it. A wire on no supply (switched power, a signal) has no size unless given one. Ferrule records the size the designer gives: it works none out and checks none. Sizes are typed without the unit (`1.0`; *mm²* typed is dropped) and printed with it wherever they're printed: `1.0mm²`. The bill of materials lists no wire, so has no size.

---

## 7. Parts (PT)

Tag prefixes follow IEC 81346-2 as applied in `docs/designations.md`. Untagged parts show `K?`, `S?`… until Renumber. Every part below with its tag and label to its left prints its label at 1.8 mm under its 2.5 mm tag (DR-16, v0.8 E41).

| ID | Part | Prefix | Settings | Expected |
|---|---|---|---|---|
| **PT-1** | Contact | K, B, Q (from its coil) | *Contact*: normally open, normally closed or changeover; *Instantaneous*, shown only on a contact linked to a timer; *Operated by*: Nothing, Pressure, Temperature, Level, Flow, Position, shown only on a contact not linked to a coil | One part, its kind picked in its properties. Unlinked, it's a K: terminals 13-14, 21-22 or 11-12/14 by its kind. Operated by a quantity, it's a switch in the panel, a part of its own: tagged B, offered for the backplate GA (*Panel switch*, 35 × 60 mm until a device is picked) and on the bill of materials, and Check doesn't ask for its coil. It's drawn with the mark for what works it: a mechanical link to a box with *p* (pressure) or *θ* (temperature), to a float (level) or to a box with the flow arrow (flow); a position switch has the cam's V on its blade. In Simulate it's clicked as any unlinked contact is, named by what works it (*Pressure switch NO*), as it is in the legend. Linked: its coil's tag and pole numbers, its marks numbered by the coil's type (DR-34, v0.8 E75), and timed when the coil is a timer; linking it to a coil clears *Operated by* |
| **PT-2** | Push button | S | Poles 1–4; each pole NO or NC; *Head*: Push, Emergency stop, Key | One head. Pole *n* is numbered *n*3/*n*4 when NO and *n*1/*n*2 when NC (13/14 or 11/12, 23/24 or 21/22…). *Emergency stop* is drawn with the mushroom head and stays in when pressed: in Simulate a click latches it and a click releases it, and it isn't held with the mouse. *Key* draws the key operator and latches the same way. Poles and their numbering don't change with the head |
| **PT-3** | Selector | S | *Positions*: 2 (0–I), 3 (I–0–II) or 4 (1–2–3–4, no off); poles 1–4; *Changeover* (2 or 3 position): every pole a changeover; otherwise each pole picks from the choices its positions have: on 2, NO closed in I or NC opened in I; on 3, NO closed in I, in II or in both, NC opened in I or II; on 4, closed in one position, 1 to 4; *Head*: Knob or Key (only the picture changes); a name per position | Position names print under the head as `SUPPLY 1 – OFF – SUPPLY 2`. A pole is numbered *n*3/*n*4 when NO and *n*1/*n*2 when NC; a changeover *n*1 common, *n*2, *n*4 on a 2-position switch, and as makers do on a 3 (common 2, to 3 in I, to 1 in II; the next pole 7, 6, 5). Changing the positions puts a pole on a choice they don't have back to its default |
| **PT-4** | Isolator / MCB / contactor | Q or F | *Function*: Isolator (Q), Contactor main contacts (Q), Circuit breaker / MCB (F), RCD / RCBO (F), Overload relay (F), Motor protection breaker (Q); main poles 1–4; aux NO 0–3; aux NC 0–3; *Operator* (an isolator only): rotary handle, door handle or key; every isolator has one; *Setting* (an overload relay only, printed text: `2.5 to 4 A`, dragged by itself, DR-16) | Contactor poles are worked by the coil picked under *Driven by coil*. A breaker draws no operator. An RCD carries the residual current mark. An overload relay is its poles in line, each a lead through a heater with the thermal mark, and no operator; its setting prints beside it; its auxiliaries are numbered as makers number them, a normally closed one 95-96 and a normally open one 97-98. In Simulate it's clicked to trip and clicked to reset, as a fuse is clicked to blow: tripped, its poles open, 95-96 opens and 97-98 closes. A motor protection breaker is a breaker with the thermal mark on its poles, with poles and auxiliaries as a breaker has. Supplies carry through every kind of breaker |
| **PT-5** | Fuse | F | Poles 1–4; *Rating* | Rating prints beside it, dragged by itself (DR-16, v0.8 E40) |
| **PT-6** | Coil | K for a relay or timer, Q for a contactor | *Type*: Relay, Contactor or Timer. What it takes and draws is its device's (DE-89) | One part: the symbol changes with the type. Terminals A1, A2; contact table once contacts are linked. Its contacts follow the type: set to Timer, they're timed |
| **PT-7** | Coil set to Timer | K | Shown only when the type is Timer: *Function*: TON, TOF, TON+TOF, TP, Flasher ON first, Flasher OFF first; *Time* (`500ms`, `5s`, `1.5s`, `2min`); *Maker's function code*. What it takes and draws is its device's | Function, time and code print by the coil, under its tag, and move with its label when it's dragged; the simulator runs it |
| **PT-8** | Indicator lamp | P | *Colour*: Rd, Ye, Gn, Bu, Wh, printed beside the lamp starting 1.5 units from its centre, clear of its circle and of +V and −V (v0.8 E26); *Lamp test terminal (LT)*. What it takes and draws is its device's | Terminals +V and −V; with lamp test, a third, LT, on the lamp's right (v0.8 E44): its line comes down 2 units right of +V's and turns into the bulb's upper right, *+V* written between the two lines and *LT* to the right of its own; the colour and −V where they are. The tag and label are where a lamp without LT has them. Every lamp has a colour (white covers a clear lens) |
| **PT-9** | Terminal | (number only) | *Terminal strip* (default X1); *Type*; *Show the strip identifier beside it* | See DR-55 to DR-61. A fused, knife or switched fuse terminal can be opened in Simulate (SM-4, v0.8 E80) |
| **PT-10** | Socket outlet | X | none | A box with L and N on top, 3 units apart to line up under an MCB, and E beside them |
| **PT-11** | Earth block | X | *Terminals* 2–24; *Strip*: Single or Double (default). A double strip's count is even and goes up in twos; made double from an odd single strip it goes up to the next even number. The field steps as its strip does (in twos on a double), and after any change shows what's kept: 9 typed on a double shows 10 (v0.8 E56) | A solid, uninsulated bar, one potential throughout, for earths and screens (not a 0 V common). Four layouts: vertical, rows 2 tall, a single strip 2 wide with its terminals on the left or a double 4 wide with odd on the left and even on the right; horizontal, terminals 3 apart, a single strip with its terminals along the top or a double with odd along the top and even along the bottom. Numbers run along the strip from 1, 1 and 2 opposite each other on a double, and stay upright. An unnumbered end point at each end of the strip, where an earth symbol of whichever type is drawn off by hand. `R` switches it between vertical and horizontal; it doesn't flip. Its wires are earth wires, printing no number, only when an earth symbol is drawn on it |
| **PT-12** | Connector (plug and socket) | X | *Ways* 1–12 | Each way a plug pin and a socket contact, for flying leads |
| **PT-13** | Transformer | T | *Safety isolating transformer* (a tick); *Rating* (printed text, dragged by itself, DR-16). What it gives and its rating (VA) are its device's | IEC 60617 form 2: two windings of three half-circles bulging towards the core's two lines, 8 units tall, P1 and P2 4 above its centre and S1 and S2 4 below, each pair at switch pole pitch. An unnamed earth terminal on a line off the core's right, 5 units right of P1, for an earth symbol of whichever type. Ticked, the safety isolating mark (IEC 60417-5222, two circles in a shield) prints at its lower right. A supply in Simulate once its primary is energised; the earth terminal does nothing there. Doesn't turn or flip |
| **PT-14** | Motor | M | *Rating* (dragged by itself, DR-16); *Phases*: three (U V W) or single (L N); *Type*: motor, fan or pump | Terminals at pole pitch, so it wires straight down from the contactor above. The type changes the picture and the name: a pump reads *Pump* in its properties and in the legend |
| **PT-15** | Distribution block | W | See DR-48 to DR-53 | |
| **PT-16** | Power rail | none | As the block | Drawn by its supply's voltage (DR-49) |
| **PT-17** | Earth | none | *Type*: earth, protective (PE), functional (FE), chassis, equipotential | The IEC 60417 symbol for the type |
| **PT-18** | Link end | none | Not a part: the end of a wire on bare paper. See DR-40 to DR-47 | |
| **PT-19** | Terminal strip line | none | *Terminal strip*; length | See DR-62 |
| **PT-20** | Cable screen | none | *Width across the cores* 1–60 units; *Dashed*, ticked when placed (v0.8 E67); *Cable* | No tag; its drain wire attaches at either end. Unticked, *Dashed* draws it solid. Its *Cable* text is a block of its own beside the label block, dragged by itself and boxed when the screen's selected, as a rating is (v0.8 E87, turning round E67's second half); where it isn't dragged it sits under its label. *Label back to its place* puts both back |
| **PT-21** | Incoming supply | none | *Supply*, picked from the project's supplies; no *System*, *Gives* or AC or DC of its own. Its arrows are counted and named from the supply's conductors (with no supply picked, three phase + N, named L1, L2, L3, N), and its label stays free text (`415V 3PH+N 50Hz`). Each arrow gives its conductor's colour (DR-27, v0.8 E29): the leg drawn from it takes it and passes it on, numbered as any panel wire, as in 0.8.20 (v0.8 E82, E68 reverted). Set to *Field wire* by hand (*Kind*), a leg is dashed, unnumbered and takes none, and the colour is carried through it to the panel wires beyond (v0.8 E43, E47); the examples set their incoming legs so. A leg below the panel boundary is a field leg like any other. What Check and Simulate read as its voltage and system is the supply's. It's the site's supply, not a device: it has no rating, and counts as unlimited | Where the simulator's power comes from. It's wired to its blocks (DR-50) |

- **PT-22** Multi-terminal parts keep the switch pole pitch (3 units) between terminals.
- **PT-23** Text fields such as *Rating* show an example as greyed placeholder text.

---

## 8. Numbering and references (NU)

- **NU-1** New parts and wires aren't numbered until **Renumber** is pressed. Numbers never change by themselves while drawing.
- **NU-2** *Renumber* first shows a table of what would change (What, Where, Now, Becomes) for tags, plant, terminals and wire numbers, with a filter. Nothing changes until *Apply n changes*. With nothing to change it says so.
- **NU-3** **Position scheme** (default): a tag is its prefix plus the sheet-column where the part is (`K3-16`); a terminal's number is its sheet-column (`3-13`).
- **NU-4** Where several items share a column, the highest on the sheet keeps the plain number and the rest, working down, get A, B, C (`3-22`, `3-22A`, `3-22B`). A link end's place is lettered the same way among the link ends in its column, worked out live (DR-44).
- **NU-5** **A wire on a terminal takes the terminal's number,** unless it's on a supply (NU-7); only a wire on neither is numbered from where it's fed (NU-6, v0.8 E34). If it reaches several, it takes the first along the strip, by sheet then left to right. The terminal keeps its own number either way. A field wire with no field part on it, straight between two parts in the panel (two boundary terminals' field sides linked below the boundary), doesn't join their numbers: each side is numbered by its own potential in the panel, and the link takes its first end's (v0.8 E66). Simulate and Check still go through it; through field plant nothing changes, the plant's terminals being a part of their own.
- **NU-6** Any other wire is numbered from where it's fed (v0.8 E34, with E19's feed): the sheet-column of the terminal current comes in by, read with every part closed (every switch and contact taken as made, every load on), so a number never depends on what's switched in Simulate. The feed is the terminal on the wire whose part's other side is fewest parts from a supply's phase, counted along the parts that carry current (contacts, switches, fuses, joins), not on through a load; of two, the nearer, then the one drawn first (earlier sheet, then higher, then further left), so a start button beside its holding contact numbers its wire from whichever is nearer the rail, else the one drawn first. A wire fed from F2-7's outgoing terminal on sheet 2, on through a link pair to a contact on sheet 1, reads `2-7` on both sheets. A wire with no feed to find (a signal between two devices, an analogue output's included, a volt-free loop, a return, a wire after a load) is numbered from its end on the earliest sheet, then the highest (`3-22`). Nothing in it reads a number: the drawing, then the feed, then the number.
- **NU-7** **A wire on a supply carries the supply's tag**, before any other rule: every wire drawn onto a block or rail assigned that supply, and every wire looped on from it, on every sheet, through terminals and through a plant's *Through* point (In and Out are one conductor, numbered once). A supply ends at the first part: the wire leaving a breaker, fuse or contact is a new potential, numbered by terminal, else from where it's fed (NU-6, v0.8 E34). It doesn't carry on across a field link between panel parts (NU-5, v0.8 E66): +V out on 1-38, linked below the boundary to 1-39, and 1-39 back onto 0 V, reads the +V's tag out and the 0 V's back. A block or rail on no supply gives no number. An Incoming supply's arrow isn't a block or rail: a leg from it is numbered as any panel wire is, unless its *Kind* is set to *Field wire* by hand, when it's unnumbered (v0.8 E82, E68's legs reverted).
- **NU-8** A contact linked to a coil takes the coil's tag; it isn't numbered separately.
- **NU-9** *Tag fixed* on a part, or *Lock number* on a wire, keeps it through Renumber. **Lock numbering** (*Project…*, PR-9, v0.7 E27) sits over these and changes none of them: while it's on, every tag, terminal number, wire number and plant tag that exists is kept through Renumber, as if each were locked, and a contact keeps its pole. A part, wire or plant given a number by Renumber can be **released** in its Properties (*Released from Lock numbering*), so it's renumbered; that's kept on it until the lock is turned off, when every item is as it was and one locked by hand is still locked. Something added while it's on is numbered by position and never takes a number a kept item holds: it gets the next free letter (`3-22A`), and a contact the lowest pole its coil has free. A kept part that's moved keeps its tag, which then no longer says where it is; its cross-references still point at where it really is (CK-68).
- **NU-10** Plant is tagged prefix plus the sheet-column of its first view (`SEF-3-13`; `B3-13` with the class B) unless its tag was typed in Design. Plant with no prefix and no typed tag isn't tagged: it shows `?`.
- **NU-11** Numbering is by position only (NU-3): there's no other scheme, and no setting for one.
- **NU-12** Terminal strips follow on: a terminal is on the same strip as the terminal before it, by sheet then left to right, until a strip is typed on one (in its properties, or by a strip line); every terminal after that follows the new strip, until the next one typed. With nothing typed, everything is X1. A locked terminal keeps its strip.
- **NU-13** The terminals after a strip typed follow it at the next Renumber, as tags and wire numbers do, not the moment it's typed.
- **NU-14** Call-outs number 1, 2, 3… on their sheet in the order placed while *Auto* is ticked; unticked, the number is set by hand.

---

## 9. Annotate (AN)

Text, boxes, pictures, sections and clouds that explain the drawing. In Annotate only annotations can be selected; the drawing is grey and can't be picked. Selecting, moving, nudging, duplicating, deleting, aligning and undo work as in Draft (DR-6 to DR-12).

- **AN-1** The parts list: under *Drawing*, Section, Revision cloud, Text, Box, Arrow, Highlight, Call-out, Polygon, Picture; under *Tables*, Revision list, Panel data, Wire sizes, Controller map, Network diagram, Bill of materials, Symbol legend.
- **AN-2** **Text** is Markdown, with buttons for the usual marks: `# Title` (5 mm), `## Heading` (3.5 mm), `### Small heading` (bold), bold, italic, struck, code, bullets, numbered lists, task lists, quotes, fenced code, tables (a `|---|` row under the first makes it the heading row), and `---` for a line across. Links print as their text. Body text is 2.5 mm.
- **AN-3** Text aligns left, centre or right, and wraps at the width set (0: no wrapping).
- **AN-4** Text can hold fields that fill themselves in: any project detail as `{project:title}`, `{project:panelName}`, `{project:client}`, `{project:jobNo}`, `{project:drawingNo}`…; `{sheets}` (the number of sheets); `{rev}` (the latest revision); and plant fields (a plant's tag or description).
- **AN-5** Text left empty is removed when you click away.
- **AN-6** **Box**: width, height, *Dashed*, *Heavy line*. Boxes and sections are picked by their edge, so parts inside can still be clicked.
- **AN-7** **Arrow**: head at the tip or both ends; dashed; heavy. Dragging a corner's square moves it.
- **AN-8** **Highlight**: a translucent marker in yellow, green, pink or blue; the drawing under it still reads and prints. Dragging the corner square sizes it.
- **AN-9** **Polygon**: click each corner; clicking the first corner again, double-clicking or `Enter` closes it.
- **AN-10** **Section** (`B`, or from the list): drag out a dashed section box with a title. Dragging its label moves it; an edge or corner resizes that side.
- **AN-11** **Revision cloud**: drag round a change to cloud it for the latest revision. The triangle carries the revision letter; dragging the triangle moves the cloud, an edge resizes it. Only the latest revision's clouds are drawn.
- **AN-12** **Picture**: placed like a part, then a file chosen in its properties; or pasted (`Ctrl+V`); or a PNG or JPEG dragged in from Explorer. Dragging the corner sizes it. Pictures are stored in the project, scaled to 2400 px at most; one over 25 MB is refused.
- **AN-13** A Picture switched to *The project's logo* shows the logo set under Project….
- **AN-14** **Revision list** fills itself from the project's revisions, with blank rows to spare (*Rows at least*): Rev, Date, Description, By and Status (v0.7 E31).
- **AN-15** **Symbol legend** draws one of each kind of part used in the project with its name, in 1 to 4 columns, and keeps itself up to date. A part whose setting changes its symbol gets an entry for each kind in use, under its own name: contacts NO, NC and changeover; relay, contactor and timer coils (a timer by its function); motor, fan and pump; the earth and terminal types. A part that stretches (a block, rail, terminal strip line or cable screen) is drawn about 10 units long, and a symbol taller than a contact or wider than a four-pole isolator is drawn smaller to fit, its text at full size.
- **AN-16** **Controller map**: the controller's modules in rail order, one box each with its tag, its bus address in a circle, maker, model, type and every sheet-column it's drawn at; spare slots dashed. It wraps onto more rows to fit its width and keeps up by itself.
- **AN-17** **Network diagram**: Design's networks (DE-63), redrawn as they change, each device's address under its tag and each network's settings in its heading (DE-98); its width is set in its properties.
- **AN-18** `R`, or *Read up the page* in its properties, turns a Text to read up the page, its first line on the left, to run beside a vertical wire; `R` again (*Level*) sets it level. It turns no other way.
- **AN-19** A **Bill of materials** table (*Tables*) lists the rows of the bill of materials (SC-8), everything placed on the GA sheets: GA sheet, item, maker, part number, quantity, unit and tags, long text cut to its column. It keeps itself up to date as the other tables do, and its *Size* sets its text. Placed before anything is on a GA sheet, it says so.
- **AN-20** A **Panel data** table (*Tables*, v0.7 E34) is a template of the assembly's ratings: *PANEL DATA* across its top, then a name and its value for each row ticked. Every row is there in its Properties with a tick and a box for its value, its example greyed in the box: Manufacturer; Type or identification number; Date of manufacture; Built to; Rated voltage (Un); Rated frequency; Rated operational voltage of circuits (Ue); Rated insulation voltage (Ui); Rated impulse withstand voltage (Uimp); Rated current of the assembly (InA); Rated short-time withstand current (Icw); Rated peak withstand current (Ipk); Rated conditional short-circuit current (Icc); Short-circuit protective device; Rated diversity factor (RDF); Earthing system; Degree of protection; Resistance to impact (IK); Form of internal separation; Pollution degree; Location; EMC environment; Enclosure; Weight. A new table has Manufacturer, Type, Built to, Un, frequency, Ue, InA, Icw, the protective device, degree of protection and enclosure ticked. An unticked row isn't drawn. Every value is typed by the designer: Ferrule fills none in and checks none. Its *Size* sets its text.
- **AN-21** A **Wire sizes** table (*Tables*, v0.7 E33): *WIRE SIZES* across its top, then SUPPLY, COLOUR and SIZE, a row for each supply's conductor (its tag, supply and name: *1 Mains L*, its colour and size, *2.5mm²*), then rows the user adds in its Properties (v0.8 E38), each a typed name (*Signals*, *External voltages*), a colour picked as a wire's *Core colour* is, with *Stripe*, and printed as a wire's label prints it (`Vt`, `Bu/Wh`), and a size that can be left empty, printing nothing; rows are added at the end (*Add row*), moved up and down, and deleted. A new table starts with one row, *Signals*, with no colour or size; there's no *Earth* row unless one is added. A row is printed text and nothing more: it sets no wire's colour or size, and nothing reads it. *Unless marked on the wire* is under it all. It keeps itself up to date, as the revision list does, and its *Size* sets its text.

---

## 10. Layout (LA)

General arrangement (GA) sheets drawn to scale. Positions and sizes are in millimetres, measured from the backplate's top-left corner on a backplate sheet, and from the door's (as the sheet sees it) on a door sheet.

### Sheets

- **LA-1** A GA sheet is added from `▾` beside `+` in Sheets: *GA sheet…* asks for the view, the enclosure width and height (a door's, on a door sheet), and the scale, adds the sheet after the current one and opens it in Layout. On a backplate sheet the size typed is the enclosure's: its outline is drawn, dashed, for reference, and the **backplate** is drawn inside it, 25 mm in from each edge (600 × 800 gives a 550 × 750 plate), with both sizes in the sheet's title. The plate's size can be typed over in the sheet's settings, no larger than the enclosure, and sits in the middle of it. Positions and dimensions are measured from the plate's top-left corner: nothing snaps to the enclosure's outline or measures from it.
- **LA-2** Views: **Backplate**, **Door front**, **Door back**, **Detail**.
- **LA-3** The scale is any number typed (1:7.5, 1:12). Left empty, or with *Fit* in the sheet's settings, it's the largest scale at which the enclosure fits the sheet beside its dimensions, to one decimal place (1:5.5), and never larger than 1:1. *Fit* pressed again on a sheet that already fits changes nothing.
- **LA-4** A **door back** is drawn from its door front: seen from inside, mirrored, with the front's devices dashed with their cut-outs. The door front must exist first.
- **LA-5** A door has **one leaf**, **two leaves**, or **columns of doors**: each column a width, each door in it a name, a height (the last takes what's left) and a hinge side; a door can be split in two up-and-down or side-by-side, or joined with the one below.
- **LA-6** A device belongs to the door its centre is on and is dimensioned from that door's edges.
- **LA-7** *Shows*: the whole door, both leaves, either leaf, or any one door, on a sheet of its own.
- **LA-8** *Add a backplate for each door* makes a backplate sheet behind each door that hasn't one: the door's opening is its enclosure, and the plate is 25 mm in all round. A backplate's *Behind* says which door it's behind; *Size from its door* sizes it so again.

### Tools and items

- **LA-9** Layout tools: **DIN rail** (drag along where it goes; 35 mm), **Trunking** (drag out its size), **Dimension**, **Label plate**, **Device (no schematic part)**, **Detail**. `Esc` stops a tool.
- **LA-10** Rail and trunking go on a backplate or door back; label plates go on a door front. A tool that doesn't suit the sheet is unavailable and says why.
- **LA-11** *Place parts…* lists every part from the schematic not yet on a GA (relays, timers, breakers, terminal strips, the controller's modules), with a search. Pick one and click to place it. Parts that belong on another kind of sheet are counted, not offered. It closes when the sheet in view stops being a GA.
- **LA-12** A placed part keeps its schematic tag and snaps onto a rail.
- **LA-13** A controller's modules go side by side in rail order.
- **LA-14** On a door, lamps, push buttons, keyswitches and an isolator's handle are drawn from their schematic parts.
- **LA-15** A **Device (no schematic part)** takes its own name (for the bill of materials), tag, size and door cut-out (`22.3` round, or `92 x 92`).
- **LA-16** **Label plates** are at true size; text may have a second line; *Engraved text height* in mm; the text sits in the middle or at any of eight places round the edge. Every plate is tagged **LP1, LP2…** (v0.8 E1), shown in its Properties and not typed: a plate takes the next number when it's placed (pasted or copied too), and a deleted plate's number isn't given out again (LP1, LP2, LP3 placed, LP2 deleted: the next is LP4). The project keeps the highest number given; Renumber and *Lock numbering* leave plate tags alone. On a view where a plate's words won't fit at their engraved height (and never under 1.8 mm on paper), they're left off and its tag is printed in their place, the plate's outline still at true size in its true place; where they fit, they're drawn as before, so a detail at a larger scale carries the wording.
- **LA-17** **Dimensions**: click each point (snapping to edges and middles), then double-click where the line goes. *Chain* gives the gaps along a run; *Baseline* each distance from the first point. A dimension follows the items it's on when they move.
- **LA-18** Dragging moves an item in 5 mm steps (`Shift`: 1 mm). Arrow keys nudge 5 mm, `Shift`+arrow 1 mm. `R` rotates. `Del` removes it from the GA (not from the schematic).
- **LA-19** An item's Properties gives X, Y, width, height, *Rotate*, *Delete*, a link to the schematic part on its sheet, and its device, shown, not set, with *In Design →* to its row in Design's Devices view (DE-86).
- **LA-20** Labels sit in the middle of each device, across or along it, whichever is longer. On very small devices the text shrinks, but stays readable on an A4 print.
- **LA-21** A selected rail shows its fill: *n of m mm (x%), k devices*, with overlaps and overhangs counted.
- **LA-22** A placed terminal strip keeps up with the schematic: add a terminal to X1 and the strip on the GA grows.
- **LA-23** *Split here* on a strip puts that terminal and the rest on a second item on the next rail down; each prints its range (*X1: 1–48*). Deleting the second joins them again.
- **LA-24** Earth terminals are green-yellow on the GA; fused and disconnect terminals take their own, wider sizes.
- **LA-25** Notes on a GA are ordinary Text annotations, added in Annotate.
- **LA-41** A lamp, push button or selector drawn on a door front has a **Legend** setting (v0.8 E5): *Below* (the default), *Above*, *Left* or *Right* of its hole. Above and below, the legend is a band under or over the hole (30 × 40 by default); at the left or right, a strip beside it, so the box is wider than it's tall (52 × 30 for a 30 mm hole). The hole's centre doesn't move when the legend does, and it's what a dimension to the device's middle measures (LA-17); its cut-out on the door back is round the hole's centre, the legend mirrored to the other side as it's seen from inside.

### Details

- **LA-26** The **Detail** tool drags a dashed box round an area on any GA sheet. Boxes are lettered A, B, C… across the project, take a title, and are labelled with the sheet they're shown on: `A (13)`.
- **LA-27** A GA sheet whose view is Detail has no enclosure and no scale of its own. *Place detail…* puts each detail in a **frame**.
- **LA-28** A frame shows what's inside its box, cut off at the frame's edge, at the frame's own scale: 2:1, 1:1, 1:2 or 1:5 (the largest that fits, to start with, and again with *Fit* beside the scale in its Properties), with a caption `DETAIL A: SUPPLY FAN, 1:1 (12)` naming the sheet it's drawn on.
- **LA-29** Moving or sizing the box changes the frame.
- **LA-30** You can work through a frame: pick, move, size and edit what it shows, and add rail, trunking or label plates in it. The change is made on the sheet the detail is drawn on and shows in both; Properties says which sheet.
- **LA-31** A dimension drawn in a frame belongs to the frame and shows only there.
- **LA-32** A detail is shown in one frame.

### Device table

- **LA-33** The device table is the project's devices, kept in the project and edited in Design's Devices view (DE-89): name, maker, part number, the part each suits, width × height × depth, what it takes and draws, what it gives with its rating and efficiency, its poles, *Ways* for a distribution block, and notes. It's the one place a thing's voltages and loads are set. There's no *Device table…* window in Layout.
- **LA-34** Sizes are generic per kind of part until a device is picked for it in Design (DE-88): then a part placed, or placed later, takes its device's size, a strip its device's width for each terminal; with its device taken off, it's back to its generic size. *Generic sizes…* in the sheet's settings sets the generic ones for the project; parts already placed keep their size.
- **LA-35** Devices in the **shared library** can be used by any project and hold pictures, added with *Add pictures…* in the device's Properties in Design (v0.8 E14). Each is made small as it's added: scaled down so its longer side is at most 1024 px (never up) and stored as WebP (JPEG where the browser can't write WebP). Datasheets aren't kept: a PDF is refused with the reason, and a library entry that listed one is read without it (the file is left in the library's folder).
- **LA-36** A project keeps a copy of each library device it uses, so it opens anywhere. A library device edited in its Properties changes the library's entry, and the copy follows; when the library's entry says something else, *Take the library's* brings the copy up to date.
- **LA-37** A part sized by hand keeps its size when its device changes; its Properties show its device's size and *Back to its device's size*.
- **LA-38** *To library* puts a project device in the shared library, and what had it has the library's. *Delete device* takes one out of the project; what had it has none, and parts placed keep their size.
- **LA-39** With the shared library switched off for the project, only the project's own devices are offered; devices already in use stay.
- **LA-40** A GA sheet's *View* is changed in its settings. An empty sheet changes to any view, *Detail* included; one holding things the new view can't take is refused, and the message says why (*Only an empty sheet changes to a detail sheet: delete what's on it first*; a door back without its door: *pick its sheet*).

---

## 11. Simulate (SM)

The same sheets, live. Editing is off. Entering Simulate starts from everything off with isolators and breakers closed, at time zero; leaving it ends the simulation.

### Operating

- **SM-1** Clicking a switch, selector, isolator, breaker or plant output on the drawing operates it; clicking a coil or timer flags it by hand (SM-38, v0.8 E22); clicking a fused, knife or switched fuse terminal opens it (SM-4, v0.8 E80). Operable things are outlined in orange, coils, timers and those terminals among them.
- **SM-2** A push button is held while the mouse is down; `Shift`+click latches it until clicked again. An emergency stop or a key push button latches with a click and releases with the next (PT-2).
- **SM-3** A selector steps to its next position at each click; the position it's in is boxed, and each of its poles is drawn open or closed as it is in that position.
- **SM-4** Clicking a fuse blows it, drawn broken; clicking again replaces it. A *Fuse*, *Disconnect (knife)* or *Switched fuse* terminal is clicked open and closed the same way (v0.8 E80), as a panel is fault-found by pulling a fuse or opening a knife: listed as *Terminal (click to open)* (or its label), closed at the start, and everything past it drops, on every sheet. Opened, a fused terminal is drawn blown (its fuse broken and crossed) and a knife or switched fuse terminal with its blade swung right out. A plain or earth terminal can't be opened. Its open state is Simulate's only: Simulate parts the terminal's two sides itself, so on the drawing they stay one conductor with one number, Check is unchanged, and nothing is kept in the file; with every terminal closed, current is drawn exactly as it would be through a plain one. *Reset* closes them all.
- **SM-5** Coils pull in, contacts move, lamps glow in their colour, and energised parts, live wires, blocks and rails turn red: red says voltage is present. A wire carrying current shows dashes moving along it, from the live side round to the return: it carries current when it's on a complete loop, from a supply through something that's on and back to that supply's return. Which way the dashes run is worked out on each wire's conductor as the current shares itself (v0.8 E79): fed in where it comes in and taken out where it leaves, every wire an equal resistance, each point's level solved once; each wire runs from its higher end to its lower, and a wire whose ends come out level carries nothing and shows nothing. So round a ring every wire runs from the supply's side towards the load, both ways round, and a wire between two loads' returns runs towards the supply's return however it was drawn (v0.8 E28). A link end carrying current to another sheet is where it leaves on a feed and where it arrives on a return. A field link straight between two panel terminals (v0.8 E66) passes current on as a link end does (v0.8 E78): the wires either side of it, and the link, show current when it carries any. Source first, then a rail (v0.8 E45): a block or rail on the supply's phase stands in for where current comes in, and on its return for where it goes back, only on a sheet the supply's own terminal isn't on; on a sheet where it is (a transformer's S1 and S2 on its rails), current comes out of that terminal and on along the rail, and back along the rail into it, so the 0 V from the rail runs into S2 however the wire was drawn. A rail passing current along itself from one tap to the next runs it from the feed's side to the return's, so loads fed from a rail run down from it whichever way their wires were drawn (v0.8 E53). A supply's own loop counts only when something is on it: with a transformer's secondary isolated, no current shows on S1, S2 or their rails (v0.8 E52). A lamp lit through its lamp test terminal carries current from LT to −V, as one lit through +V carries it from +V (v0.8 E54), but only on the side that lights it (v0.8 E77): +V while +V is live, LT while its test terminal is, both when both are, so a lamp lit through +V shows nothing on its LT wire, and one lit through LT alone nothing on its +V wire. A power input with more than one Line draws current on each of them, back through its Neutral (v0.8 E81): L1, L2 and L3 all run into a three-phase load, and N back. On a plant or module view each terminal is a point of its own, joined to another only where the plant joins them (a *Through* point's In and Out): current is drawn to a terminal only where it carries current, so a wire from a shared feed to a contact that's open shows none (v0.8 E71). A live wire that goes nowhere is red and still. Print and PDF show no simulation state.
- **SM-6** A timing timer shows its countdown. Functions run as set: TON, TOF, TON+TOF, TP, and both flashers.
- **SM-7** `PgUp`/`PgDn` and double-click links work as in Draft.
- **SM-8** Every tile is live and shares one simulation.
- **SM-9** A door GA sheet shows its lamps lit in their colour when their schematic lamps are lit (unlit ones dim), in detail frames too. The door is for seeing only; the panel is worked through the circuit.
- **SM-38** A coil or timer is flagged by hand (v0.8 E22), as a relay's test flag is pushed over: clicked, its contacts go over on every sheet as if it had pulled in, and stay over until it's clicked again. A flag puts no voltage on the coil: it's drawn with a small orange flag at its top left corner and isn't red unless its circuit is live too, and it carries no current and draws nothing (SM-20). A flag only holds a coil in, never out against its circuit. A timer clicked is flagged as if energised: it runs its function and time (SM-6), *Next timer* jumping to it as usual, its flag outlined; `Shift`+click flags it at once, its contacts over now and its time skipped, its flag filled. A click on a flagged timer clears it, whichever way it was flagged. Its contacts' instantaneous poles go over with either flag. Expectations are judged on what the contacts do. *Reset* clears every flag.

### The simulation panel

- **SM-10** The floating panel shows the clock with *Run*/*Pause*, a clock speed, *Next timer* (jumps to when the next timer finishes) and *Reset*.
- **SM-11** It lists *Supplies*, *Plant points* (inputs that don't see what's expected first), *Inputs*, *Coils and lamps* and *Expectations*, each with its live state (a coil or timer flagged by hand reads *flagged*, a timer flagged at once *flagged at once*, v0.8 E22); clicking a name shows it on the drawing.
- **SM-12** A short reads *Short circuit: the supply is shorted to 0V through closed contacts.* A circuit that won't settle reads *The circuit doesn't settle: relays chatter.*

### Power

- **SM-13** Power comes only from a drawn source: **Incoming supply** parts, transformers once their primaries are energised, and a plant's power output (v0.8 E55). Nothing stands in for a source: with none drawn nothing is live, and Simulate says *Nothing supplies this project: draw an Incoming supply.* Phases are kept separate.
- **SM-14** A short between phases, or two supplies feeding one conductor, is reported.
- **SM-15** An Incoming supply's Line, L1 to L3 and +V feed, and -V feeds against M; its Neutral, 0V or M is the return. A conductor that a plant's supply out reaches by wire (through fuses and switches, whichever way they're set) is that plant's: it's its source, so switching it off takes those rails down; nothing else on it is (v0.8 E55: blocks and rails no longer stand in for a supply when no Incoming supply is drawn). A switched line (DR-96) is never a source: it's live only while something switches it from its line.
- **SM-16** A plant **power output** feeds what it's wired to, like any other source: an inverter, PSU or UPS is wired to its block or rail, and picks no supply. Two sources wired to one conductor (a battery and the UPS it backs) feed it together, which isn't a short.

### Plant

- **SM-17** A plant **output** (volt-free contact, digital output (voltage), analogue output, power output) is clicked, or *follows* up to two conditions joined with and/or, after a delay (*Airflow proven follows Supply fan Run (SF-01) on, after 5 s*). Beside the delay, what it holds back: *Coming on* (as it starts), *Going off*, or *Both*: a fan's *Running* following its *Speed* after 0.5 s, for the time it takes to spin up, stops at once when the speed goes. By its terminals' roles (DE-92): a volt-free contact joins Common to Normally open while it's on and to Normally closed while it's off (with all three, a changeover); a digital or analogue output puts a voltage on Signal against Return, or with no Return against its device's plant common (SM-34), an analogue one with a Supply only while it's powered, Supply against Return (SM-36); a power output on Line against Neutral, or +V against 0V.
- **SM-18** A plant **input** senses its terminals by their roles (DE-92): a dry input is on while its Input and Common are joined; a digital input (voltage) or an analogue input while there's a voltage across Signal and Return, or with no Return between Signal and its device's plant common (SM-34), an analogue one with a Supply only while it's powered too (SM-36); a power input while there's one across Line and Neutral, or +V and 0V; with several Lines, across its first Line and Neutral, and with no Neutral across its first two Lines, the rest drawn against the second (v0.8 E81).
- **SM-19** A point that's on fills its whole terminal box in blue, with a blue outline, only those of terminals that carry it: a terminal with no role, or Earth, doesn't fill. Blue is its own colour: red is a live wire, green and red an expectation, amber a point that's been clicked. With an expectation, the box is green or red as the point does or doesn't see it, in the blue's place; an amber ring round the box marks a point that's been clicked. The Simulation panel's box for a point is blue when it's on, too. Comms points are drawn and scheduled, not simulated.
- **SM-33** Nothing set up, nothing simulated: a point with no Signal (an Input, a Line or a +V, as its form has), or a volt-free contact without a Common and one of Normally open or Normally closed, does nothing; a terminal with no role does nothing. A terminal's printed name (C, NO, NC) isn't read, nor its order.
- **SM-34** A terminal of a plant item can be ticked **Plant common** in its Terminals window (DR-67): the return for the device's points that have no *Return* of their own. Every plant common on a device is linked inside it, as one return. A point with a Return returns on it, and that terminal can be a plant common too. A volt-free contact isn't touched by any of this: it's a switch between its own terminals, and a relay's common is that relay's alone. A module's channels return on its linked commons (DE-51), as before.
- **SM-36** An analogue point is simulated as present or not, never as a value (v0.6 E11): an analogue output (a signal from the device) as a digital output, clicked or following its conditions; an analogue input (a signal to the device) as a digital input, on when the signal reaches it. With a *Supply* terminal (DE-92) it works only while the plant is powered, Supply against Return. A controller's AO channel is switched on in Simulate to prove its wiring, and its AI shows what reaches it. Analogue points are offered wherever a point is picked (*Follows*, interlocks, Expectations), and their boxes fill as any point's do. Simulate doesn't read the *Signal* (0–10 V, 4–20 mA): Check compares the two ends (CK-57). An analogue signal never feeds a block or rail, though its return is on 0 V.

### Supply load

- **SM-20** A thing draws what its device does (*Draw (VA)*, DE-89): a coil, timer coil or lamp; a plant item, through its first power input or digital input (voltage); a controller's modules, through its power supply module. The device is the only place a draw is set.
- **SM-21** A transformer's and a plant power output's rating and efficiency are their device's. An Incoming supply has none: it's the site's supply, its load shown beside it but never over.
- **SM-22** Each supply shows its load beside it on the sheet and in the panel: **live** (what's energised now) and **worst case** (everything it can reach), in amps at its own voltage. A figure over the rating is red.
- **SM-23** A power supply's load is passed up to what feeds it, divided by its efficiency.
- **SM-24** Things with no device, or whose device says no draw, count as nothing, and the panel says how many.

### Expectations

- **SM-25** *Expectations…* (Draft and Simulate, and a point's Properties in Design) keeps the whole panel's list, each edited in place and deleted by the red *×* in its top corner; a point's own are in its Properties too (DE-75). **Should be on (or off) when …** is for an input, a plant's or a controller's (`A3-23:DI2`). **Never …** can name anything. Each takes a note.
- **SM-26** *Should be* is judged only at rest: an input following a few seconds behind isn't red while its timers run.
- **SM-27** A *never* that comes true raises a warning in the panel (*…: it's happened.*) with its parts ringed red.
- **SM-28** An expectation naming something no longer on the drawing says so.
- **SM-29** ~~**Check logic** tries every sequence of operations, plant outputs and timers, and for each expectation reports the shortest sequence that breaks it, plus any that short the supply or make relays chatter, each with *Replay*.~~ *Withdrawn in v0.6 (E19): expectations are judged live as the panel is operated, which is how a fault is found.*
- **SM-30** ~~*Also try opening isolators and breakers* is off by default.~~ *Withdrawn in v0.6 (E19).*
- **SM-31** ~~The result gives the states explored. The search stops at a limit (20,000 states) and then says not every sequence was tried.~~ *Withdrawn in v0.6 (E19).*
- **SM-32** ~~With everything held it reads *Every expectation held, no shorts, no chatter.*~~ *Withdrawn in v0.6 (E19).*
- **SM-35** Wherever a point is picked or named (*Follows*, an interlock's conditions, Expectations, the Simulate panel, Check's findings) it reads as its plant's description, the point, then the tag in brackets: *Fan Speed (U1-29)*. Plant with no description reads tag first, *U1-30 Speed*. A part reads its label, then its tag, *Fan Run (K2-25)*, and its tag alone with no label. A controller's channel stays `A3-23:DI2`. No sheet note is added: a tag given by Renumber already says the sheet. The Simulate panel heads each device's points with its description and tag, *Condense pump (U1-21)*, and lists parts with no sheet.
- **SM-37** A plant **Through** point (v0.7 E26) joins its In and Out as one conductor, on its device's own terminals, so current carries on through it to what's beyond, as through a terminal: a three-phase device has one for each line. It isn't clicked, follows nothing and is never on or off, so no condition, interlock or expectation names it and its Properties have no *Interlocks and expectations*; with In or Out not set it joins nothing.

---

## 12. Check (CK)

*Check* opens a list of findings, each marked error, warning or info, with *Show* to go to it. *Show* opens the workbench the finding belongs to, whichever it's pressed from: a part or wire in Draft, an annotation in Annotate, a GA item in Layout, plant or a point in Design's table, a device in Design's Devices view. A Design finding's *Show* opens the row in the table. The window opens with a row of counts, *All*, *Errors*, *Warnings* and *Info*, each with its number, which is also the filter: clicking one shows only that kind, with *Showing 4 of 9* beside it, and *All* shows everything. One kind at a time; a kind with none is greyed at 0 and can't be picked; it starts on *All* each time the window opens. Beside the counts, *Hide info* (v0.8 E49), remembered as a setting: ticked, *All* is the errors and warnings and its number theirs, and *Info* keeps its number but is greyed. With nothing found it says *No problems found*; with only info left and info hidden, *No errors or warnings*. Check flags what needs putting right, not every detail: an abundance of unnecessary findings stops people resolving them (v0.8 E49), so a finding is added only where it's asked for. Layout's Check adds rail fill. A finding names a point or a part as SM-35 says (*Condense Pump Safety Switch (U1-21) goes to a channel and has none*; *Input Fire alarm Damper shut (FA1) isn't wired to anything*).

- **CK-56** The *Check* button carries a count on its corner, worked out a moment after editing pauses, off to one side of the drawing so it never holds up a click or a drag (v0.8 E84), the newest edit's result winning: errors and warnings together, not info. Red with an error, amber with only warnings; no count with only info or nothing; over 99 it's *99+*. Hovering it says *2 errors, 1 warning, 3 info*. Nothing else is shown until Check is opened.
- **CK-65** At the foot of the Check window, always, in red: *Check compares the drawing with itself and the devices picked. It doesn't verify the design, or the panel as built.* The same sentence is in the README.

### Drawing

| ID | Level | Finding |
|---|---|---|
| **CK-1** | warning | A wire crosses the panel boundary without a terminal |
| **CK-2** | warning | A contact isn't driven by a coil. A switch *operated by* a quantity (PT-1) isn't: what works it is the quantity |
| **CK-3** | warning | A coil has no contacts |
| **CK-4** | warning | A link end isn't linked to another |
| **CK-5** | warning | Linked link ends are both sources, or both destinations |
| **CK-6** | warning | A part isn't connected, or has terminals not connected (a cable screen's drain is one point drawn at either end: one end wired is the screen wired). A changeover contact, a terminal and an earth block (v0.8 E48) with some terminals wired aren't listed for the rest: spare ways on an earth block are normal. An earth block with nothing on it is still *isn't connected* |
| **CK-7** | warning | A tag is used more than once (with the sheets) |
| **CK-8** | warning | A plant or module terminal isn't shown on any sheet |
| **CK-9** | warning | A module terminal is shown on more than one sheet. Neither can be now: plant has one view showing every terminal (v0.8 E88), and a module's views have runs that don't overlap (v0.8 E94) |
| **CK-10** | info | *n* items not numbered yet: press Renumber. With *Lock numbering* on, CK-67 says it instead |
| **CK-11** | info | A part's label overlaps another part: drag the label clear |
| **CK-12** | warning | A locked wire number disagrees with the terminal it lands on |
| **CK-13** | info | A wire lands on a terminal and its number doesn't match yet: Renumber |
| **CK-14** | warning | One wire number is on several wires through different terminals |
| **CK-50** | error | A part has two terminals of one number (a wire to it can't say which) |
| **CK-51** | error | Two supplies have the same tag |
| **CK-52** | info | A block or rail is on no supply, so its wires are numbered by position (as is right for switched power after a part) |
| **CK-53** | error | Supplies joined: a feed of one supply is joined to any conductor of another (or a line to its own supply's return), by wires, terminals, blocks, rails, links, fuses or MCBs: *Sheet 1: Mains L is joined to Controls CCT*, named from the higher voltage's side, where the wires that make the join are drawn, and *Show* picks them: the wire on two supplies' conductors at once, or a field link between panel terminals (v0.8 E66) when that's what joins them, so the finding names the link's sheet (v0.8 E73). Two returns joined (0V to 0V, N to 0V) is bonding and says nothing. A join through a contact, button, selector or isolator is Simulate's, as a short, so a changeover choosing between two feeds says nothing. A switched line joined only to the line it's switched from is CK-64's |
| **CK-67** | info | Where the locks stand (v0.7 E27). With *Lock numbering* off: *n items have a fixed tag or a locked number* (those locked by hand: a part's *Tag fixed*, a plant's typed tag, a wire's *Lock number*). With it on: *Numbering is locked (at issue C)*; *n items are released*; *n items added since aren't numbered yet: press Renumber*. *Show* on each count steps through what it counts, one at a time, the window staying open |
| **CK-68** | info | A kept tag (by hand or by *Lock numbering*) no longer says where its part is: *1 kept tag no longer says where its part is: K1-30 (now at 1-40). Cross-references still point at where each really is*; *Show* steps through them |
| **CK-62** | warning | Ports that can't take one lead: a wire whose two ends, link ends and tees followed, are ports of kinds no one lead joins: Ethernet only to Ethernet; USB-A to USB-B, Micro-B or C; USB-C to anything USB: *Sheet 1: a wire joins A1:USB SERVICE, a USB-B port, to U5:USB, an Ethernet port: no one lead fits both* |
| **CK-76** | error | A plant's or module's terminal has no number (v0.8 E31), left between *Clear all numbers* and *Auto number* or cleared by hand: *U1 has a terminal with no number*, *U1 has 2 terminals with no number*. A port has none and isn't counted |
| **CK-78** | info | A module view shows no channels (v0.8 E86, worded for E94): *Sheet 5: A5-6A's view shows no channels: set its Channels, or delete it*, with *Show*. Not for plant, whose view shows every terminal (v0.8 E88). As info, *Hide info* hides it and the Check button's count (CK-56) leaves it out |

### Supplies and loads

| ID | Level | Finding |
|---|---|---|
| **CK-15** | warning | A load takes one supply and is fed from another (*K1 takes 24 V AC; it's fed from Mains, 230 V AC*): a coil, lamp, plant's power input, transformer primary or power supply input, against the supply whose conductors its two ends are on, every switch closed, traced through relays and terminals. No Incoming supply or transformer is needed: the supply's conductors say it. A part on no supply's conductors is compared with a transformer or power supply wired straight to it. Across two conductors it's fed what's between them: 230 V from a line to Neutral of a 400 V supply, 400 V across two lines, so a 230 V or a 400 V device there is no warning; within 3% is the same. *Either* matches AC and DC. Said only once its device's *Takes* has AC, DC or Either picked |
| **CK-16** | info | *n* loads don't say what supply they take (no device, a device that doesn't say, or one with AC or DC still to pick), so can't be compared |
| **CK-17** | warning | A supply's conductor feeds parts and nothing supplies it. Not a switched line: CK-63 is said for one |
| **CK-18** | warning | A supply's worst-case load is over its rating. Never an Incoming supply, which has none |
| **CK-19** | warning | Once the project has a device, *n of m things have no device yet*: what they take and draw isn't known, so a supply's load leaves them out. *Show* goes to the first in Design's Devices view |
| **CK-20** | none | No check for a supply bypassing its isolator: an incoming supply is wired to its blocks, so there's nothing to bypass one (DR-50) |
| **CK-60** | warning | A source against what it feeds: a transformer's or power supply's output against each supply it reaches, every switch closed: *T1 gives 24 V DC; its output is wired to Controls, 24 V AC*. Said only once its device's *Gives* has AC or DC picked. An Incoming supply picks its supply, so it's never compared |
| **CK-63** | warning | A switched line drawn that nothing on the drawing switches from its line, every switch closed: *Controls LT is switched from CCT, but nothing on the drawing switches it* (DR-97) |
| **CK-64** | warning | A switched line joined to the line it's switched from by wires, terminals, fuses or breakers only, so it's that line under another name: *Sheet 7: Controls LT is wired straight to CCT: nothing switches it*, where the wires that make the join are drawn |
| **CK-61** | warning | On trial: a return to another supply, a load with one end on a supply's feed and the other on a different supply's return, every switch closed: *K1 is fed from Controls CCT and returns to Mains N*. Returns bonded by a wire are one, so a bonded 0V says nothing. Simulate doesn't change: it still lights the load. Kept or dropped on what it reports in testing |

### Plant, controller and Design

| ID | Level | Finding |
|---|---|---|
| **CK-21** | warning | A plant input isn't wired to anything. A module's channel never is: it's a spare, counted on CK-22's line (v0.8 E49) |
| **CK-22** | info | A plant output isn't wired to anything (spare), a line each. A controller's modules' channels with nothing on them, inputs and outputs alike, are one line, *Spare: 12 controller channels*, with no *Show* (v0.8 E49); a module not drawn (CK-28) isn't counted, and an allocated channel with no wire is CK-32's |
| **CK-23** | error | A dry input is wired to a live conductor |
| **CK-24** | warning | A conductor joins an analogue point to a digital one |
| **CK-25** | error | An expectation names something that isn't on the drawing |
| **CK-26** | info | The controller has no modules yet |
| **CK-27** | error | Two slots are at one bus address |
| **CK-28** | warning | A module isn't drawn on any sheet (reported once, not also terminal by terminal) |
| **CK-29** | warning | A module has no terminals: *Generate…* or *Terminals…* |
| **CK-30** | info | Plant in Design's table isn't drawn yet (comms-only plant excepted) |
| **CK-31** | warning | A point goes to a channel and has none (once there's a controller) |
| **CK-32** | warning | An allocated point isn't wired straight to its channel: check, then *Confirm by hand*. Once confirmed it's CK-77's info line instead |
| **CK-33** | warning | Plant marked *In the panel* is drawn below the boundary |
| **CK-34** | info | Equipment drawn in the field isn't plant in Design's table (local isolators and cable screens excepted) |
| **CK-35** | | ~~An interlock fails; is never on; isn't proved yet; isn't drawn; or has too many sequences~~ *Withdrawn in v0.6 (E19): CK-59 keeps the not drawn* |
| **CK-36** | warning | A device is on a network in Design but the wiring from the port doesn't reach it, or is wired on it and isn't on it in Design: a bus from its serial port, a LAN from its Ethernet or serial ports (DE-65) |
| **CK-57** | warning | Where a point's output is wired to another's input (a plant's to the controller's, or plant to plant), their signals differ: *Fan Speed (U1-28) takes 4–20 mA; it's driven by Fan PCB Signal (U1-42), 0–10 V*. Said only when both have a signal: a wiring check, not a simulation |
| **CK-58** | warning | A plant on a network whose protocol differs from its own (*Other* compares by what's typed) |
| **CK-59** | warning | An expectation names a point that isn't on any sheet, so Simulate can't judge it: *Never Fan Running (U1-28) on and Condense pump Safety Switch (U1-21) on: Condense pump Safety Switch (U1-21) isn't on any sheet*. Any expectation, an interlock's or one written by hand; *Show* opens the Expectations window |
| **CK-66** | warning | Plant with no class and no typed tag (v0.7 E28), counted: *2 plant items have no class or tag: pick a Prefix or type a tag in Design (Supply fan, Room sensor)*. Modules take their controller's prefix and aren't counted |
| **CK-69** | error | Two devices on a network have the same address (IP, MAC, unit id, or *Other*'s address) (v0.7 E22) |
| **CK-70** | error | Two devices in the project have the same BACnet device instance |
| **CK-71** | error | An address is one of the network's *Addresses used elsewhere* |
| **CK-72** | warning | An address or setting is outside what the protocol allows (not an IP address or subnet, a number outside its range, a pick that isn't one) |
| **CK-73** | warning | An IP address isn't in its network's subnet |
| **CK-74** | warning | A network's protocol isn't one its port's device speaks; a bus has more devices than its port's device takes (from the device table, DE-89) |
| **CK-75** | info | *n devices have no address yet* (not on a network with *Addresses by others*; a Modbus RTU master isn't counted) |

Design's findings appear only once a project uses Design.

### Wired to its channel (CK-32 in detail)

- **CK-37** **Direct:** the point's wire reaches the channel's own pin. Supply rails and an input's shared common don't count.
- **CK-38** **Via one relay:** the point's wire reaches a relay's coil and a contact of that same relay reaches the channel's own pin (or the reverse for an output). Shown as *✓ via K8-37*.
- **CK-39** **To review:** anything else: two relays in a row, a switch or timer between, contacts combined.
- **CK-40** *Confirm by hand* marks a to-review point as wired. The confirmation is kept against the wiring at both ends as it was: change either end and it's back to review by itself; changes elsewhere leave it alone. Its info line (CK-77) goes with it.
- **CK-77** Each point confirmed by hand is an info line in Check (v0.8 E57), one a confirmation: *Flow switch flow (FS1) to A3-23:DI1: confirmed by hand*, with *Show* and *Back to review*, which takes the confirmation off so the point is CK-32's warning again. The same *Back to review* is beside *✓ Wired: confirmed by hand* in the point's Properties in Design. As info, *Hide info* hides it and the Check button's count (CK-56) leaves it out.

### Layout

| ID | Level | Finding |
|---|---|---|
| **CK-41** | info | *n* schematic parts aren't on a layout sheet, so aren't on the bill of materials |
| **CK-42** | info | Each rail's fill: *n of m mm (x%), k devices* |
| **CK-43** | warning | Two devices overlap on a rail; a device runs off the end of a rail |
| **CK-44** | warning | An item lies outside the backplate or door; across both leaves; or across two doors |
| **CK-45** | info | A terminal strip has changed since its GA was last opened |
| **CK-46** | warning | A detail isn't shown on a detail sheet; a frame shows a deleted detail |
| **CK-47** | warning | A door back has no door front |
| **CK-48** | info | A backplate is larger than its door's opening, or its door has gone |
| **CK-49** | warning | A device or module on the GA is no longer on the schematic |
| **CK-54** | warning | A distribution block has more wires than the device picked for it has ways |
| **CK-55** | warning | A relay's, timer's or contactor's contacts use more poles than its device has (*K3-16 uses 5 poles and its device, Relay 4CO, has 4*) |

---

## 13. Schedules and output (SC)

- **SC-1** *Schedules* has tabs, each with its row count and *Download CSV*: Terminals, Cables, Markers, Points, IO points, Plant points, Bill of materials, Network (SC-14), and Test sheets (SC-16), which has a row a sheet instead. It opens on Bill of materials in Layout, on Points from Design's *Points schedule*, and on Terminals otherwise. *Points* (by system), *IO points* (each controller's) and *Plant points* (each plant's) each give their own view of the points.
- **SC-2** CSV files are named `<drawing ref., or the file name> <schedule>.csv`.
- **SC-3** **Terminals:** Strip, Terminal, Sheet-col, Wire, Internal, External. A terminal is listed as `X1:3-13`. Wherever a schedule or test sheet names a contact's terminal in words (here, the wire check, the points' *Wired to*), it's by the mark printed beside it on the sheet (`K2-37:21`, v0.8 E83, DR-34), not the terminal's name.
- **SC-4** **Cables:** the field cables, and under them the cables named on the drawing. **Field cables:** one row a cable, field plant only (not plant in the panel, not a controller's module), with Plant, Description, Cable and Cores, and its cores under it: Core, Plant terminal (by what it's called, DR-70), Panel end, Wire, Size (its wire's, DR-98). The tab counts cables. A core is a terminal of the device with a wire on it, listed once however many wires make it up, numbered in the device's own terminal order, an earth core *E*. A device's cores are split by band (DR-49): its low-voltage cores in a *Low voltage* cable, its extra-low ones in an *Extra-low voltage* cable; a core's band is low voltage where it reaches a low-voltage supply's conductor, or the output of a transformer or power output whose device gives a low voltage, every switch closed, and extra-low otherwise, a core on no supply (a 0–10 V signal) included. Earth (a core wired to an earth, or whose role is Earth) goes with the low-voltage cable, or with the only cable when there's one. A core's panel end is its real end, followed through link ends: the terminal it lands on, else what it's wired to. Cores whose other end is another field device's terminal (a motor to its drive) are a cable of their own, *Extra-low voltage, to SF1-VSD*, listed once, under the device first by tag. The CSV is one line a core, the cable's columns on each. **Patch leads and bus cables:** every wire with a *Cable* (DR-94), a cable of one core, and every cable screen with one, a cable of the cores it crosses, in order across it: Cable, Sheet-col and Cores, its cores under it with Core, From, To, Wire and Size, a core's two ends where its wire ends, link ends and tees followed, a port by its name. Its own CSV. The tab counts both.
- **SC-5** **Markers:** one at each real end of each drawn wire, where it lands on a terminal or a part, both sides of a terminal included; not at a tee or a link end, so a wire carried across two sheets has two. A wire from a contact through a boundary terminal to a field device has four, each the terminal's number. A panel wire on a supply says the supply's number; any other panel wire says the terminal it lands on (or that its wire reaches through tees and link ends), or its own number when it reaches none. A field core's two ends both say the terminal it goes into at the panel, or its own number with none. *Group duplicates* gives each text once with a count, wires and cores together, what's ordered from a marker supplier, *What* saying which they are; it starts ticked, and unticked it's one row per wire end, for finding where a marker goes. The CSV follows the tick. Each row has its wire's colour and size (DR-98). Renumber first.
- **SC-6** **IO points:** Controller, Module, Point, Form, Terminals, Label, Wired to (followed through link ends, which aren't listed). With no controller it says *No controller yet (Design → Controller)*.
- **SC-7** **Plant points:** Device, Description, Point, Form, Terminals, Wired to. *Wired to* says what each of the point's terminals is wired to, as the wiring results, by terminal: *C → CCT 4 · NC → K2-7:A1*. Link ends and tees are left out, the wire followed through them; a common shared with another point is said by that point's own terminals.
- **SC-8** **Bill of materials:** GA sheet, Item, Maker, Part number, Qty, Unit, Tags. It's counted from the GA sheets only: devices by the device picked (or their generic size), each distribution block on a line of its own saying the ways it needs (*needs at least 5 ways*), terminals each, label plates, and DIN rail and trunking by length. A schematic part never placed on a GA isn't on it (CK-41). The same rows can be placed on a sheet as a table (AN-19).
- **SC-9** **Export PDF** saves first, then downloads every sheet as one A4 landscape PDF on white, with osifont embedded.
- **SC-10** PDF export uses Edge, or Chrome, in the background (or the browser named by `FERRULE_BROWSER`). If it can't, it says why and offers *Print → Save as PDF*, which makes the same sheets. (v0.8 E69's choice of browser was taken out again by E72.)
- **SC-11** **Print** opens the same sheets in a new tab and opens the print dialog.
- **SC-12** Print and PDF show the drawing as drawn: no simulation state, no colour check, no selection, nothing greyed out. Highlights, pictures, the logo and lamp and earth colours on GA sheets keep their colour.
- **SC-13** **Points:** the points schedule as DE-82 to DE-84 have it, by system, unallocated points too, with *Download CSV* named as DE-81.
- **SC-14** **Network** (v0.7 E22): one row a device on each network, its port's owner first: Network, Protocol, Settings, Device, Description, Port, and a column for each address field the project's protocols have (IP address, Device instance, Unit id…). Its own CSV.
- **SC-15** **Export DXF** (v0.7 E20), beside *Export PDF*, saves first, then downloads a zip of one DXF file a sheet, named as the PDF is with the sheet's number (`CP01-E sheet 08.dxf`). Each sheet is what Print shows (SC-12), at real size in millimetres, y up, in DXF R12 (AutoCAD's AC1009, which every CAD program opens and can save as DWG): lines, polylines, circles, arcs, filled marks (dots as filled discs, arrowheads as solids) and text. Layers by what a thing is: FRAME (frame and title block), PARTS, WIRES, TEXT, ANNOTATIONS, LAYOUT. Everything is black; a wire's colour isn't carried, nor line weights. Dashed lines take a DASHED line type. Text is text, in a style named *ISO3098* (font *isocp.shx*; a CAD program without it substitutes one), its height the printed capitals', upright as printed, left, centred or right as printed; a character outside ASCII is written `\U+XXXX`. Parts are loose lines, not named blocks. Pictures (the logo, a photo) aren't carried. It's made in the browser, so it needs no Edge or Chrome on the computer. One way only: nothing is imported from DXF.
- **SC-16** **Test sheets** (v0.7 E35): the inspection and test of the built panel, made from the project, printed and filled in by hand; nothing written on them is kept in the project (recording results is v0.8's Test workbench). The tab lists the sheets with what each has a row for, its row count and *Download CSV*, and **Print test sheets** opens the set in a new tab, A4 landscape, to print or save as PDF. Every sheet has the same head (project, panel, drawing reference, and the latest revision's issue and status, E31) and ends with **Pass / Fail**, **Value** and **Remarks**, left empty. Rows are numbered, in the order they'd be worked through.

  | Sheet | A row for | Made from |
  |---|---|---|
  | Inspection | Each general check (PR-10), then each device on the layout: present, in place, labelled | The general checks, then the bill of materials (rail and trunking left out) |
  | Wire check | Each drawn wire, end to end: wire, from, to, colour, size, sheet-column, by sheet then top to bottom | The sheets' wires |
  | Insulation and earth | Each supply's lines (and its neutral) to earth, at a test voltage written on the sheet; protective conductor continuity from the main earth to each door, the gland plate and the backplate; each cable screen; with the instrument and its calibration to fill in | Supplies, door GA sheets, cable screens |
  | Supplies | Each supply: what it should give between each pair (line to line, line to neutral at its share), and the sheets its blocks and rails are on | Supplies |
  | IO check | Each point to a controller channel: what to do at the plant or the channel, and what to see at the other end | The points schedule (DE-82); a panel-only point is left to Functions |
  | Functions | Each interlock and each expectation as a step: what to do, what must happen | Interlocks and expectations |
  | Sign-off | The issue and status tested, each sheet's row count with rows failed, open snags, instruments and their certificates, and *Tested by*, *Checked by (QC)* and *Witnessed by*, each with name, signature and date | |

---

## 14. Project settings (PR)

- **PR-1** *Project…* sets the project's details: Project, Panel name, Client, Job no., Drawing ref., Drawn by, Drawn date (a new project's is the day it's made), Checked by, Checked date. They fill every sheet's title block; sheet titles are set per sheet.
- **PR-2** **Logo:** chosen, dropped in, or pasted (`Ctrl+V`) while the window is open; *Remove* clears it. It prints in every title block.
- **PR-3** There's no numbering setting: numbering is by position (NU-11).
- **PR-4** There's no terminal strips setting: strips follow on (NU-12).
- **PR-5** There's no *Wire colours by function*, under *Project…* or anywhere: a wire's colour is set on it, or taken from what it's connected to (DR-27).
- **PR-6** **GA devices:** *Use the shared device library* (LA-39).
- **PR-7** **Revisions:** Issue, Date, Drawn, Description, Status (v0.7 E31: free text, with *For approval*, *For construction* and *As built* offered); *Add revision*; remove. The latest four show in the title block, newest at the bottom.
- **PR-8** **Backups:** *A copy at most every* so many minutes (1 to 1440), *keeping the latest* so many (0 to 100; 0 takes none). A new project starts at every 30 minutes, the latest 3 kept; a project that exists keeps what it has. They're kept in the project, so a copy made by *Save as…* or *Duplicate…* has the same settings (ST-25).
- **PR-9** **Numbering:** *Lock numbering* (v0.7 E27), off in a new project, set by the drafter when the numbers are final and on or off at any time (NU-9). Turning it on notes the latest revision's issue beside it (*Locked at issue C*), so the set says when its numbers were fixed.
- **PR-10** **Inspection checks** (v0.7 E35): the general checks heading the Inspection test sheet, one a line, added, reworded and removed here. A new project starts with: enclosure undamaged and doors aligned; finish as specified; rating plate, labels and terminal markings fitted and legible, as the drawings; earthing and bonding of doors, gland plates and backplate; devices as the layout, the right way up and secure; doors, locks and handles work; cable entries and gland plates as specified; nothing loose, no sharp edges; ventilation and fans fitted and clear; power and signal wiring kept apart; terminals tight.

---

## 15. Claude (MC)

- **MC-1** Ferrule is an MCP server at `http://127.0.0.1:4810/mcp`, or over stdio with `ferrule.exe --mcp`.
- **MC-2** With `--mcp`, Ferrule relays to a Ferrule already running on port 4810, so the editor and Claude share one server; if none is running it starts one without opening a browser. Given an address, `--mcp server`, `--mcp 192.168.1.20:4810` or `--mcp http://server:4810`, it relays to the Ferrule there, on this machine or another (without a port, 4810), and starts none of its own: one that isn't answering yet has each of Claude's requests answered *Ferrule isn't reachable*. Every tool works the same; a sheet's view (`view_page`) needs Chrome or Chromium on the machine Ferrule runs on, and `export_pdf` saves into that machine's `exports` folder. Whoever can reach the server can edit drawings through it, as through the page.
- **MC-3** Settings → Status shows whether Claude is connected, the client's name, and the last tool it used and when.
- **MC-4** Everything Claude does is an ordinary edit through the same operations as the editor.
- **MC-5** An open editor tab follows Claude's changes: it reloads the project and says so. Undo history is cleared on that reload.
- **MC-6** If you were mid-edit when Claude saved, your unsaved change is refused, not written over Claude's, and the tab reloads with a message.
- **MC-7** The endpoint listens on 127.0.0.1 only unless started with `--host`, and refuses requests from web pages served by other sites.
- **MC-8** Tools: `list_projects`, `create_project`, `project_info`, `update_project_info`, `list_symbols`, `get_page`, `view_page`, `add_page`, `update_page`, `delete_page`, `add_element`, `update_element`, `move_element`, `delete_element`, `connect`, `disconnect`, `label_wire`, `link`, `add_supply`, `update_conductor`, `add_plant`, `place_plant_view`, `add_section`, `controller`, `add_module`, `place_controller`, `save_template`, `apply_template`, `renumber`, `check`, `schedules`, `simulate`, `set_expectation`, `devices`, `export_pdf`. What each does is in `docs/mcp.md`.
- **MC-9** Settings → Status opened from another computer shows the address it was opened at, no *Quit Ferrule* (only the machine it runs on can stop it), and Claude Desktop's settings for that computer: `ferrule.exe --mcp` with this Ferrule's address, the path to the exe left to fill in, and Claude Code's command with the same address.

---

## 16. Keyboard and mouse

| Key | Draft / Annotate | Layout | Simulate | Design |
|---|---|---|---|---|
| `Ctrl+Z` / `Ctrl+Y` (or `Ctrl+Shift+Z`) | Undo / redo | Undo / redo | – | Undo / redo |
| `Ctrl+S` | Save now | – | – | Save now |
| `Ctrl+A` | Select all on this workbench | – | – | – |
| `Ctrl+D` | Duplicate | – | – | – |
| `Ctrl+V` | Paste a picture (Annotate) | – | – | – |
| `Del` / `Backspace` | Delete | Remove from the GA | – | – |
| `R` | Turn a part that turns, or switch an earth block (or one being placed) | Rotate | – | – |
| Arrows | Nudge 1 unit (`Shift`: 2) | Nudge 5 mm (`Shift`: 1 mm) | – | – |
| `W` | Wire tool (Draft) | – | – | – |
| `B` | Section tool (Annotate) | – | – | – |
| `S` | Select tool | – | – | – |
| `1`–`6` | Pick a part from the list (WN-29) | Pick a tool (WN-29) | – | – |
| `Enter` | Close a polygon | Finish a dimension | – | – |
| `Esc` | Cancel, then close the top window, then clear the selection | The same | Close the top window | Close the top window, then let go of what's picked |
| `PgUp` / `PgDn` | Previous / next sheet | The same | The same | – |
| `Space` | Tap: fit. Hold and drag: pan | The same | The same | – |

| Mouse | Does |
|---|---|
| Click | Select; place; operate (Simulate) |
| `Shift`/`Ctrl`+click | Add to the selection |
| Drag on a part | Move |
| Drag a selected part's label, a rail's end name, a selected coil's contact table | Move it anywhere (`Ctrl`: half-unit steps) |
| Drag on empty paper | Box-select |
| Double-click a contact, coil or link end | Jump to its partner |
| Scroll | Zoom; in a number box, step the value (`Shift`: ten steps) |
| Middle-drag | Pan |
| `Shift`+click a push button (Simulate) | Latch it |

---

## 17. To confirm

Places where the documents, the on-screen text and the build don't agree, found while writing this. None has been tested by running the build. Rulings are recorded here; what's to be built from each is in `advancements-v0.5.md` under the reference given.

| # | What | Where | Ruling |
|---|---|---|---|
| 1 | The README lists lamp colour **Cl** (clear). The build offers Rd, Ye, Gn, Bu, Wh, with white covering a clear lens | README, *Lamps* | **25 Nov 2026:** clear has been removed. The build is right; the README is corrected (A3) |
| 2 | The lamp's setting reads *Lamp test terminal (T)*; the terminal itself is named and drawn **LT** | Lamp properties | **25 Nov 2026:** LT is right; the setting's label is corrected (A13) |
| 3 | The IO points tab, when empty, reads *No controllers yet (Controllers… in Draft)*. The controller is made in Design since v0.4 | Schedules → IO points | **25 Nov 2026:** the message is updated to how it works now (A4) |
| 4 | The README's download line says *Status: 0.1.0 preview*; the build is 0.4.5 | README, top | **25 Nov 2026:** the README is corrected (A18) |
| 5 | `Ctrl+S` saves in Design, Draft and Annotate but isn't handled in Layout or Simulate, where the browser's own *Save page* may open | ST-13 | **25 Nov 2026:** saving is automatic; `Ctrl+S` is left as it is |
| 6 | `Ctrl+A` selects all in Draft and Annotate but does nothing in Layout | §16 | **25 Nov 2026:** intended. Not added to Layout; left as it is in Draft and Annotate |
| 7 | The design record's numbering section still speaks of a *100-column grid*; the page is 75 columns | `docs/DESIGN.md` §8 | **25 Nov 2026:** the design record is corrected (A20) |
| 8 | The Controller… window is titled *Controllers* and describes *a controller* in general; a panel has one | Design → Controller… | **25 Nov 2026:** reworded to the singular (A15) |
| 9 | Annotate has no Check or Schedules button on its row; they're reached from Draft, Layout or Design | WN-2 | **25 Nov 2026:** intended; Annotate has neither |
| 10 | *Client* is entered under Project… but isn't printed in the title block; it shows only where a text uses `{project:client}` | PR-1, SH-15 | **25 Nov 2026:** Client goes in the title block, in a column beside Sheet and Job no., which are made narrower to fit it (A1) |
| 11 | The README's editor guide says the socket's earth is *out to the side*; since v0.4.x it's drawn beside L and N at the top (PT-10 follows the build) | README, *Earth* | **25 Nov 2026:** the README is corrected (A19) |

## 18. Not in this version

So a missing feature isn't logged as a fault:

- Importing a points schedule; device addresses on networks.
- Cables as objects (cable types stay as notes or plant information).
- Analogue values, motors and power flow in Simulate (an analogue signal is there or it isn't; comms points are drawn and scheduled only).
- A 3D layout; A3 or other page sizes; fonts other than osifont.
- A Generate tool, recipes or built-in plant types; a door view in Design; automatic allocation.
- More than one controller per panel.
- Opening project files of another format, or upgrading formats, before release.
- A symbol editor; BS 3939 designations; two-letter IEC class codes.
- Remembering tiles between sessions.

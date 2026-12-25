# v0.9's twelfth build: N11 and N1 (14 items, four PRs, one build)

*Written 23 Dec 2026, to follow v0.9's eleventh build (`design-v0.9.x10.md`, published as v0.9.138) in the same kickoff (`kickoff-v0.9.x9.md`). The list is `docs/enhancements-v0.9.md`: its section* N11 and N1: the rest of the app to the new standard, and Design's data*, **E414 to E425**, logged 23 Dec 2026 from QA 0.9.128's N11 (ruled 18:05) and N1's boards (ruled 18:20 to 18:57); with **E296** and **E320** under* Open from earlier builds*, ruled the same evening. The property grid they use is the eleventh build's (E404).*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R54).
2. The list: the section *N11 and N1* in full, with its two notes; E296 and E320, with their lines of 23 Dec. **Ruled** is the user's word. **As drafted** is a proposal he has seen: build it as written. Search the archive (`docs/enhancements-v0.9-built.md`) for what these meet: E300 and E340 (the import), E314 (Duplicate ×n), E318 (the compact list), E321 and E376 (networks), E364 and E367 (the lists and pages), and v0.8 E299 (sets).
3. `ux-review-design.md` §2 and `design-review.md` §1: R54's pattern, which now reaches every window these take up.
4. `docs/functional-specification.md`: the statements of Properties, Devices, Check, Supplies, *To draw*, Schedules, Table, Equipment, Network, Duplicate and the import.

**Mock-ups brought into `docs/mockups/` at step 0** from the folder's `mockups\` and `mockups\n1-review\`, each looked at for R45 first. **All are rough concepts** (the user's words, 18:12 and 18:58): each shows its change, not its window as it is now, and some don't show the day's later rulings. **Keep each window's current UX and add the change; where a picture and an entry differ, the entry wins.**

| Picture | Entry | How far it's current |
|---|---|---|
| `n11-props.png` | E414 | the grid in Draft's Properties; the sheet beside it is a placeholder |
| `n11-devices.png` | E415 | the list *Compact* and a device's page as the grid |
| `n11-check.png` | E416, E417 | Check's search and chips (left); Supplies' rows only (right): the rest of Supplies stays as now |
| `n11-todraw.png` | E418 | the list and the page |
| `property-grid.png` | E414, E415 | the grid's look (already in from the eleventh build) |
| `n1-1b-plant-grid.png` | E419 | board 1 as redrawn at 18:45; current |
| `n1-2-network-grid.png` | E420 | as drawn; E419's rulings apply (a paste through the review, grouping in place, the brief keys) |
| `n1-3-make-a-set.png` | E421 | drawn as a window of its own: it's Duplicate ×n's (E421) |
| `n1-4-import-review.png` | E422 | doesn't show every row edited in place (18:51) |
| `n1-5-description-from-tag.png` | E296 | drawn as a page: it's the plant fly-out's *Description* section, and *Fill the system's 9 from it* is the line offering typed ones (E296) |
| `n1-6-import-matching.png` | E423 | as drawn |

**Not brought in:** `n1-1-plant-grid.png` (superseded by `n1-1b`), `n1-7-matrix-sheet.png` (struck, 22 Dec 20:57). **Read from the folder, never brought in:** `qa-v0.9.128-findings.md`, `qa-v0.9.123-findings.md`, every `ref-*-not-for-repo` file, the canvas the N1 boards were drawn on (its link never comes in).

## 2. Ground rules

### How the PRs go (as the eleventh build's)

- **Four PRs, by theme** (§3), in order; each entry a commit of its own, named for it, with its tests, specification and KS-01 case; PRs merged with a **merge commit**; the whole test run once before each PR goes up.

### Rules

- **The version** goes on from `0.9.138`: PR 1 is `0.9.139`, so the build is `v0.9.142`.
- **No rule is added. R54's scope widens** with E414 to E418, E424 and E425: its pattern, P1 to P23, now reaches Draft's and Panel's Properties, Devices, Check, Supplies, *To draw*, Schedules and Table, as N11 ruled (*its rules are R54's*). R54's line in `docs/rules.md` says so, in E414's commit.
- **R40, the new names:** *List | Grid* and *Diagram | Grid*; *Group by: System*; *Columns ▾*; *Set up its terminals…*; *Use it*; *You may want …*; *Duplicate ×n…* in Network's head; *a set* and *each on its own*; *Take*, *Keep*, *Skip*, *Add it as new*, *Not in the file*; *Read S as South from now on* and the like; *Fill them from it?*. **Gone:** *Make a set…* (E421).
- **R41:** the grid's keys (*Enter*, *Ctrl+C*, *Ctrl+V*, *Ctrl+D*, *Ctrl+Z*) listed in `keys.ts`.
- **Entries turned round,** each by the one that says so: v0.5 A74 (a copy's description left empty) by E296; v0.9 E321's network card keeps its place, the grid a view beside it (E420); v0.9 E314's Duplicate ×n takes networks (E421); v0.9 E340's network sheet goes through E422's review.
- **The file format moves in PR 1,** once: E296's patterns, one per tag shape with its words. **R42 stands.**
- **R45, hard:** the boards' tags and files are generic (*AHU-01*, *FCU-02-E-…*, *Level 2 points.csv*); nothing of a job's.
- **No library is added:** the grid is Ferrule's own, as the property grid is.

## 2a. Where the entries meet

- **One grid:** E419 builds it (cells, copy and paste, grouping in place, filtered drop-downs, a wrong value kept and flagged, the empty row); E420, E424 and E425 take it up, read only in E424. It's built on E382's parents (the tenth build) and beside E383's parent list.
- **One review:** E422 serves an import (E423's matching before it), a paste (E419), and a network sheet (E340's).
- **Duplicate ×n:** E419's Ctrl+D and E420's head both open E421's Duplicate.
- **E296** shows in the plant's fly-out and, in grey italic, in E419's grid and the list.
- **One property grid:** E414 and E415 add rows to E404's, never a second component.
- **E320** is ticked with the last of E419 to E423 (PR 2).

## 3. The order of work

| PR | Version | Entries, in order | Moves on a print |
|---|---|---|---|
| 1. Plant as data | 0.9.139 | Step 0, E419, E423, E422, E296 | None |
| 2. Networks and Duplicate | 0.9.140 | E420, E421, E320 | None |
| 3. The rest of the app's windows | 0.9.141 | E414, E415, E416, E417, E418 | None |
| 4. Schedules and Table | 0.9.142 | E424, E425 | None |
| — | **Build v0.9.142** | | |

## 4. The work

### PR 1. Plant as data

- **Step 0.** This plan already in (the tenth build's step 0); §1's mock-ups in; `package.json` to `0.9.139`; `CLAUDE.md` naming this build and its plan. Read the rules against the entries, and correct §2 if another is turned round.
- **E419,** the grid, against `n1-1b-plant-grid.png`: rows pasted from a spreadsheet into KS-01's plant through the review; a copy out, pasted into a spreadsheet with its *System*.
- **E423, E422,** a points sheet laid out its own way, matched and reviewed, a row edited in place before it's taken.
- **E296,** in the plant fly-out; the format moves.

### PR 2. Networks and Duplicate

- **E420, E421,** then E320 ticked.

### PR 3. The rest of the app's windows

- **E414** (with R54's line), **E415, E416, E417, E418.** Interface screenshots, dark and light, of each window before and after, each kept as it is but for its change.

### PR 4. Schedules and Table

- **E424, E425.** A schedule's cells copied into a spreadsheet; KS-01's Table by kind and by sheet.

## 4a. Checked against 0.9.128, before the build

- **E414:** `Props.svelte` (1,532 lines) is a stacked form of labelled boxes, a section a kind of part; `GaProps.svelte` Panel's.
- **E415:** `DevicesWindow.svelte` has a search, a kind drop-down, a filter and sorting, and no *Compact*; `DeviceProps.svelte` (1,092 lines) a stacked form.
- **E416:** `ChecksDialog.svelte` groups its findings by `CHECK_GROUP_NAMES` (*Wiring*, *Numbering and tags*, *Supplies and loads*, *Devices*, *Plant and controller*, *Network*, *Panel*), with counts and no search.
- **E417:** `SuppliesDialog.svelte`'s list row is the supply's name, its lines' colours as dots, and its voltage and system; its lines' names and numbers only on its page.
- **E418:** `ToDrawView.svelte` is one column of rows, by plant, network and equipment.
- **E421:** `DuplicateDialog.svelte` (E314) copies the picked plant by ranges of its tag's parts and lists every copy.
- **E424:** `SchedulesDialog.svelte`: eleven HTML tables, copied out only as a CSV download.
- **E425:** `TableView.svelte`: every element a row, with filters and find and replace.

## 5. Built as drafted, to be judged in testing

1. **E419:** the grid's columns' widths; the paste's review opening; *Columns ▾*'s choice.
2. **E420:** the *From* column's marks.
3. **E421:** where the network's extras sit in Duplicate's window.
4. **E422:** a cell edited in the review, and the row's *What* changing as it does.
5. **E296:** the chips and links in a fly-out's width.
6. **E414 to E418:** each window's change set into it as it is.

## 6. Changed during build

*(The builder's notes, an entry at a time.)*

*PR 1 (0.9.139): plant as data.*

- **Step 0.** `bun run bun:check`: *Fixed at Bun 1.5.0 (package.json's packageManager). That's the newest, out 18 Dec 2026.* §1's ten mock-ups are in `docs/mockups/` (`n11-props.png`, `n11-devices.png`, `n11-check.png`, `n11-todraw.png`, and from `n1-review\` `n1-1b-plant-grid.png`, `n1-2-network-grid.png`, `n1-3-make-a-set.png`, `n1-4-import-review.png`, `n1-5-description-from-tag.png`, `n1-6-import-matching.png`), each looked at for R45 first. All are generic: *AHU-01*, *FCU-02-E-…*, *Level 2 points.csv*, *Relay 2CO 24 V AC*; the protocols are named, but no maker or job. `n1-2-network-grid.png`'s empty row says *paste rows from Excel*; the interface says *a spreadsheet*, naming no program. `property-grid.png` has been in since the eleventh build. Not brought in: `n1-1-plant-grid.png`, `n1-7-matrix-sheet.png`. The rules were read against the entries: none turned round but §2's, and no rule is added; R54's line widens with E414.

- **The order:** E423 and E422 before E419, as the grid's paste goes through E422's review (§3 lists E419 first). **E422 and E423 share one window:** their cores are a commit each (`importmatch.ts`, then `review.ts` with `netreview.ts`), and the Import window, matched and reviewed, is one commit named for both, as neither can be built in it without the other (E423's rows are the review's).
- **E422:** the review's words for a role that doesn't suit are E340's (*NO doesn't suit an analogue output: you may want Return*), the plant's form; the grid's flag says *an analogue input*, its IO type, as E419 words it. The old window's count line, plan and three ways (*Add what's new*, …) are the review's now: DE-104, DE-105 and DE-149 rewritten. The tests of E300 and E340 that read the old window are brought to the new one.
- **E419, decided in keeping with what's there:** *Tag* is always shown (*Columns ▾* greys it, as rows are matched by it); *System*, grouped by, is greyed there as *each group's heading*. *Group by* is a menu (*System*, *Nothing*). Not grouped, the grid has one empty row at its foot, a new plant there going in no system. Typing in a picked cell starts its edit, as in a spreadsheet; Tab and the arrows move; Shift with a click or the arrows, or a drag, picks a range for a copy. The group heads have no tick box (the board's ☐): the grid picks by cells, and Ctrl+D takes the picked rows' plant. A wrong cell is red, as the review's problems are; its row's count at its end is Check's mark, amber, as CK-146 is a warning (R36). CK-146's *Show* goes to the plant's page, not the grid's cell.
- **E419's terminals:** the board's loop-powered set *+V=+V Sig=Signal* doesn't suit an analogue point's roles (*Signal*, *Return*): it's offered as *+V Sig=Signal*, its *+V* a terminal with no role, beside *Sig=Signal Ret=Return* and *+V Sig=Signal 0V=Return*. *Set up its terminals…* opens the point's fly-out at its *Terminals* step.
- **E419's paste:** what a paste leaves alone in a row is read from the project's values, never a value kept as typed. A copy across groups carries *System* first; pasted back at the first column shown, grouped, a line one cell longer than the columns is read so. New rows pasted into the Panel's group come in as field plant in no system, as the review's rows carry no *In the panel*.
- **A drop-down of a box's own choices keeps its edit:** the app's press that commits a text box before a click (`App.svelte`) leaves alone a press inside `[data-keep-edit]`, so a choice clicked in the grid's drop-down is the box's.
- **E296, decided:** a tag's shape is its family's first part and its ending (*FCU…TT*), so *FCU-04-N-…* and *FCU-04-S-…* share one, as the entry's *South?* needs; its parts are kept by place, the family's from the start, its unit number and its ending. A part is linked by meaning to words whose initials spell it (*Supply fan*), then spell its start (*Fan coil* for *FCU*), then to one word starting with its letter (*North*), a compass's word first. **A new code's guess** comes from a compass's codes (*N*, *S*, *E*, *W* and the four between) where the place's known codes are a compass's; anywhere else the gap shows the code itself (*X?*). It's a guess, asked before it's kept, not a part or a setting (R9 left as it is): **a call for you** whether it stays. The pattern names its links by the tag's place: *unit*, the word before (*level*), *side* for a compass's codes, else *part n* or *ending*. *Edit the pattern* edits its words between the links and a meaning's words fixed by the shape (*Fan coil*, *temperature*); the links themselves are switched from the description (*By its value*, *By its meaning*, *Unlink*). The description that taught a pattern stays typed (yours); *Fill them from it?* counts it with the rest of its shape that don't follow (typed, or with none). A worked-out description is kept with *Keep it* in its step, or *Enter* on its cell in the grid. `tagShape()` is the core's now, families read from it.
- **E296 and Duplicate:** with no pattern for a copy's shape, it keeps the original's description, as typed (the entry's *a copy keeps it as typed*); v0.5 A74's test is brought to it.
- **Built on E382's parents:** the new windows and sections take the shared card, card head and mark (`pt-card`, `pt-chead`, `pt-dot`).
- **On a print, none moved,** as §3 has it: 140 sheet pictures and 213 build pack pages, against PR 6's. No KS-01 case: none of these is a case on a drawing.

*PR 2 (0.9.140): networks and Duplicate.*

- **The one grid** (§2a): E420 takes up E419's grid as a parent, `DataGrid.svelte` (cells, ranges, editing, drop-downs, the flag, the empty row, copy and paste, its foot), the plant grid and the network grid each giving it their cells and what each does. With it, Ctrl and a click picks another range, as a spreadsheet's (E424's words, here for every grid); the keys' rows are the grid's (`keys.ts`, *grid*).
- **E420, decided:** *On, at its port* is read from the drawing, never edited: the model holds no port on a switch for a device in Design only (its place comes from its wiring), so the cell says *through U18-33, its Ethernet*, *off A15-21 · ETH A* or *not wired yet*, and the board's drop-down of ports (*port 1 P18-55*, *port 4 free*) isn't built. **A call for you:** picking a switch's port in Design would be a new thing for the model to hold (a widening, not this entry). A plant owning the network's port is *Device* in *Kind* (a controller's module *Controller*). A clashing address's row is marked red, a *Design only* row amber (the board's marks). The empty row's tag puts that plant on the network, or makes a comms device with it (*a device on … : type its tag*). A paste goes through the network sheet's review (E340's columns: its network, tag, description and its protocol's own address).
- **E421, decided:** the network section shows for one device picked (for a group, Duplicate is as it was). Its fields start at the original's next (*10.10.5.21*, *1002*, *Room controller 2*); a name's `{n}` counts from 1. *A set* counts its tags on from the first where they count by one, else names a row each. The board's *Widen it to /23* was an example: the width offered is what the copies need (10.10.5.x and 10.10.6.x share a /22). The board's *Make a set…* button wasn't in the app (*+ Set* on a network's page, v0.9 E321, stays); *Duplicate ×n…* is in the grid's head.
- **The grid fills its box** (ruled 24 Dec 2026, 21:39, judging §5's first point, *the grid's columns' widths*): wider than its columns, they grow in proportion to fill it, the row number's and the mark's as they are; narrower, it scrolls sideways at their own widths. It's the one grid's, so the plant's, the network's and the schedules' (E424) all fill theirs.
- **E320** is ticked with E420 and E421, the last of N1's entries (E419 to E423) built.

*PR 3 (0.9.141): the rest of the app's windows.*

- **Parked: E414.** Draft's and Panel's Properties on the grid is a rewrite of `Props.svelte` (1,500 lines: a section for each kind of part, many with links and forms of their own, a contact's master, a lamp's push button, a plant view's terminals, labels and expectations, pan ways, tables and pictures) and `GaProps.svelte` (1,007), with everything each section edits today kept. 110 test files read those two components' markup, each holding an earlier entry's ruling on what a section shows or does. Rebuilt inside this build, a section lost or changed would be scattered over every kind of part in Draft and Panel: costly to find in testing, and to put back. It wants a fix build of its own, whose plan sets out each kind of part's rows, category by category, against what its section edits today, before any of it is built.
- **Parked: E415.** The same for the Devices window: its list onto E383's parent list (from `GroupedList`, which Place parts shares) and `DeviceProps.svelte` (1,045 lines: a pan assembly's ways and holes, handles and their angles, mountings, network ports, a module's outputs and inputs, terminals, notes and pictures) as the grid's rows, its notes and pictures needing editors the grid hasn't yet. 42 test files read the two. Best built with E414, by one plan, the grid's editors growing once for both.
- **R54's line** says its scope widens, as N11 ruled (*its rules are R54's*): Draft's and Panel's Properties, Devices, Check, Supplies, *To draw*, Schedules and Table. §2 had it in E414's commit; with E414 parked it's in this PR's last commit, the ruling being N11's whichever of its entries is built.
- **E416, decided:** the search finds a finding by its words (its tags are in them) or by a sheet, *sheet 4* or *4* alone; *n of m found* beside it while it's typed in. The kinds' chips sit under the search and over the levels, *All kinds* first, a kind with none greyed, as a level is; a picked kind that empties goes back to all. The headings by kind already folded with their counts, and still do.
- **E417, decided:** a supply's lines are its own conductors in its system's order, then the lines switched from them, as its page lists them; each its swatch, its name and its number (none where it's marked with its name only, as it prints), across the row under its name, wrapping where they're many.
- **E418, decided in keeping with what's there:** the window keeps its head (*n left of m*) and is 1,180 px wide; the list's groups are the ruling's five and *On the network* (DE-69), which now counts as left while a comms-only plant is on no network (DE-69 rewritten). A row's place button is the place icon, its hover saying what it places, as today's buttons did. **A point's *Needs placing*** is the view of its section (*its Controls view*, *its Power view*, *its view* where the plant has one) and, on a channel, its module's view of that channel (*A5-6's IO7*); *Placed* says where each is (*Sheet 5 · column 6*), or *not yet* with *Place*, which places the plant's view that's left (a plant is drawn a section at a time) or another view of the module. *Ways* is how many terminals and which, as the one line writes them. A module's page lists its channels, what's on each, their ways and where each is drawn; a run's, its sets; equipment's, its ports. The board's *a relay R2-14 and contact* isn't in the data for a point, so isn't said.
- **On a print, none moved,** as §3 has it. No KS-01 case: none of these is a case on a drawing.

*PR 4 (0.9.142): Schedules and Table.*

- **E424, decided:** each schedule is the one grid, read only, through `SchedGrid.svelte` (its columns as wide as their head or their longest cell, within reason). What each showed is kept: *Cables* a heading for each cable (its plant, its cable, what it is, its cores' count) folding over its cores, and the named cables the same; a wire marker's colour its swatch, which the one grid's cell can now draw; the cut list's totals after its rows, in bold; each its words with no rows. *Test sheets* stays a list, a row a sheet with its own *Download CSV*: its rows are downloads, not a schedule. Ctrl+C copies with the picked columns' heads first; its key's line, *Ctrl+C copy, with the column heads*, is on the read-only grids' feet only.
- **E425, decided:** the side list is *By kind* (each kind by its name, A to Z) or *By sheet* (in sheet order, by number and title), each with its rows' count; *All* shows every row under a heading for each kind or sheet, folding. The type drop-down's filter is now the side list's *By kind* (P22: one place for it); the plant drop-down and the search stay in the bar. Its ticks became the grid's picks: the grid now says what's picked to its owner, and *Pick all* picks every row shown, so find and replace, *Fix tags* and *Unfix* act on the rows picked, as they did on the rows ticked. A label is edited in its cell, *Tag fixed* in its (*Fixed* or *Not fixed*); a tag stays grey and Renumber's (E288). *Show* is in the bar, for the one row picked. The Table copies with its column heads, as a schedule does.
- **On a print, none moved,** as §3 has it. No KS-01 case: neither is a case on a drawing.

## 7. What follows

- The user's QA of 0.9.142, and of 0.9.132 and 0.9.138 if not yet done.
- **v0.10:** Verify and the wiring pack (`..\v0.10.0 Notes\`), which takes V2's strips: each wire landed on the connection its number was dropped on, and the strips' jumpers made.

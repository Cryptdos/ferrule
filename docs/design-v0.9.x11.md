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

## 7. What follows

- The user's QA of 0.9.142, and of 0.9.132 and 0.9.138 if not yet done.
- **v0.10:** Verify and the wiring pack (`..\v0.10.0 Notes\`), which takes V2's strips: each wire landed on the connection its number was dropped on, and the strips' jumpers made.

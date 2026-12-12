# v0.8.x15: the fifteenth fix build of round one (E331 to E336)

*Written 12 Dec 2026, from build 0.8.204. The list is `docs/enhancements-v0.8.md` (`enhancements.md` in the folder); where it and this plan disagree, the list wins and this plan is corrected.*

A small patch from the first look at 0.8.204: the Network view and its diagram, a listed set's width, the characters and fields, more short codes, and CP-01's meters as sets.

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R49).
2. The list: **E331 to E336**, six entries, in full, before step 1, all raised and ruled on 12 Dec 2026. With them, the built entries they stand on or turn round: E325 to E330 (the fourteenth build), E306 and E176 (the field picker and its fields), E295, E299 and E301 (sets and their block).
3. `docs/design-v0.8.x14.md` §6: what the fourteenth build decided, above all at steps 3 and 4.
4. `docs/functional-specification.md`: DE-63, DE-99, DE-119, and the statements on fields and the picker (search *E306*, *E176*).
5. The picture: E332's sketch (controller → switch → display and gateway → M-Bus) and E334's place for its button (on the top bar, after Fit, Split and Colour check) were given in the chat that wrote this plan; the entries say what they show. Nothing to bring into the repo.

## 2. Ground rules

- R6 (one place for each thing: the pop-up picker goes, the window replaces it), R9, R17 (a set is never plant), R31, R40 (names, below), R42 and R43, R45 (generic), R47 (palette), R49.
- **No rule is turned round.** Two built calls are: E325's "a switch is a box on its LAN's row, the devices through it on the line after it" (§5.1 of x14), turned round by E332; and E306's pop-up picker beside a box, replaced by E334's window.
- **Nothing is shrunk to fit** (E325 holds): text sizes stay `TEXT_MM`'s, nothing under 1.8 mm.
- **A click in *Characters and fields* copies, never types** (E334): nothing is put into a box but by Ctrl+V.
- **R40 gains:** *Characters and fields*; its tabs *Characters* and *Fields*; the new fields' names (*This sheet*, *Revision date*, *Revision by*, *Revision description*, and per plant, network and supply as E335 lists them).

## 2a. Read against 0.8.204 (12 Dec 2026)

Read at `6887c45` (0.8.204).

- **E331.** `NetworkView.svelte`: the drawing scrolls in `.dscroll`; the open table is `.dpanel`, absolute over the drawing from the foot (`bottom: 100%` of `.dfoot`). Nothing gives the scroll room for it.
- **E332.** `networkdraw.ts`: `entriesUnder(n, -1)` flattens a LAN's entries: what's straight off the port, then each switch and then `entriesUnder(n, k)`, all on one row. A child row (a network off equipment) is drawn by `drawGroup` under its parent row, dropped from the box's foot (`feet`). E332 makes what's through a switch such a row under the switch: the same machinery, with the switch as the parent and the switch's entries as the row.
- **E333.** `symbols.ts`, `drawRun`: `ROWS = 12`, `CW = 38` (a column's width), the block `2 + cols × CW` wide past one column. `textWidth` (`textwidth.ts`) measures a tag.
- **E334.** `FieldInput.svelte`: the *+* and its pop-up (`.menu`, absolute in the box's own window, `max-height: 320px`; *Fields* first, *Characters* after). Used by `Props.svelte`, `SheetProps.svelte`, `GaProps.svelte`, `PlantPage.svelte` and `ProjectDialog.svelte` (`fields: false` there). The top bar: `EditorView.svelte`, Undo and Redo, then per workbench Fit, Split and (Draft) Colour check. Copying: `SettingsDialog.svelte` uses `navigator.clipboard.writeText`, which a browser allows only on a secure page: Ferrule on `localhost` is, Ferrule served to the local network over plain http (v0.5's central server) isn't. Ruled: no hidden fallback. Where the page has the clipboard (`window.isSecureContext && navigator.clipboard`), a click copies; where it hasn't, each item is a read-only box whose text a click selects whole, for Ctrl+C, and a line at the window's top says so.
- **E335.** `fields.ts`: `resolveFields(text, project)` knows `{plant:<id>.tag|description}`, `{project:<key>}`, `{sheets}` and `{rev}`; it has no sheet, so `{sheet}` needs the sheet it's drawn on passed in (the title block, a note, a label: wherever it's resolved for a sheet). `fieldChoices` lists them; `DRAFTING_CHARACTERS` the characters. A plant's places are what every view of a plant lists (v0.6 E28: `placesText`, `tagWithPlaces` in `symbols.ts`); a supply's code is a conductor's (`Conductor`: `name`, `tag`, its supply's voltage), as its rails say it.
- **E336.** `src/bench/cp01.ts`: `commsMeter` makes HM-01 to HM-04 and EM-01 to EM-04, put on `metersBus` (*Meters bus*, Modbus RTU), whose port isn't set. COM B (the host's terminals 5, 6, 7) is wired to boundary terminals on the controller's sheet, with a note naming the meters; the block reaches them by link ends from the new sheet. `addNetSet`, `setNetSetTags`, `pasteNetSetNames`, `updateNetSet`, `placeSetBlock` (`runs.ts`) as KS-01 uses them.

**Where two entries meet**

- **E334 and E335:** step 3 brings the fields to `fieldChoices`; step 4's window lists `fieldChoices` and the characters. Step 3 is before step 4.
- **E333 and E336:** CP-01's listed block is drawn at E333's width. Step 2 is before step 5.
- **E332 and E331:** both in the Network view; one PR.

## 3. The order of work

One step, one PR, from PR 401, version 0.8.205.

| Step | PR | Entries | Format | Prints that may move |
|---|---|---|---|---|
| 0 | the list, this plan, `CLAUDE.md` | none | no | none |
| 1 | the Network view: room under the drawing; a switch is a layer | E331, E332 | no | KS-01's network diagram (its switch); any other network sheet with a switch on it |
| 2 | a listed set's columns as wide as what's in them | E333 | no | KS-01's *Networked Devices* sheet |
| 3 | more short codes and characters | E335 | no | KS-01's new case (a note with each code) |
| 4 | *Characters and fields*: a window, a click to copy | E334 | no | none |
| 5 | CP-01's meters as sets | E336 | no | CP-01: its network diagram, its schedules, the sheet the block goes on (a new last sheet: every title block's *n of N*) |
| 5b | a block's *List each* and *Columns*, in Draft's Properties (raised during the build, §6) | E337 | yes | KS-01's *Networked Devices* sheet (its heat meters over two columns) |
| 6 | the build | | | |

## 4. The steps

### Step 0
The list (E331 to E336) and this plan into the repo; `CLAUDE.md` names this plan, the fifteenth build and the folder's `design-v0.8.x15.md` and `kickoff-v0.8.x15.md`.

### Step 1: E331, E332
- While *Devices on it* is open, `.dscroll` gets room at its foot as tall as `.dpanel` (its height read as it opens and as it changes).
- A switch's entries become a row under the switch, its line dropped from the switch's foot, with what's straight off the port on the LAN's row; a switch through a switch a layer further down; a gateway's network under the gateway as now. The rows stay in their stack.
- Tests: the view's room (source); the diagram's layers on KS-01 (U18-33 on ETH A's row; P18-55 and U18-60 a row under it, dropped from its foot; the M-Bus under U18-60) and on a made-up LAN with a switch through a switch; E325's no-crossing test, every fixture and the twelve networks.
- The specification (DE-63, DE-99), `docs/benchmark-ks01.md` (sheet 19).

### Step 2: E333
- `drawRun`: a column's width from the set's widest tag and widest address (with the box and a gap); the block as wide as its columns, never narrower than 40.
- Tests: KS-01's block's width; a set of 32 in three columns inside about 40 units.
- The specification (DE-119).

### Step 3: E335
- `resolveFields` takes the sheet where there is one; the new codes resolve, and each shows what it gives now in `fieldChoices`, grouped *Project*, *Sheet*, *Revision*, *Plant*, *Networks*, *Supplies*. A code whose plant, network or supply is gone stays as typed.
- `DRAFTING_CHARACTERS` gains Δ, ≤, ≥, ≈, →, ×, ½.
- KS-01: a note with each new code, on two sheets.
- Tests, the specification, R40.

### Step 4: E334
- A window, *Characters and fields*, on the window handler: tabs *Characters* and *Fields*, a search box, fields grouped, each plant's folded; a left click copies and a toast says what; where the page has no clipboard, read-only boxes to select and Ctrl+C instead (§2a).
- Its icon button on the top bar, in every workbench, after Fit, Split and Colour check (Design: after Undo and Redo).
- `FieldInput`'s *+* opens the window; its pop-up goes. The *+* styled as the bar's icon buttons.
- Tests (source); interface screenshots, dark and light; the README where it says how to insert a field or a character.
- The specification, R40.

### Step 5: E336
- CP-01's *Meters bus*: two sets, four heat meters and four electricity meters, *Named* with HM-01 to HM-04 and EM-01 to EM-04, ticked *List each on its block*; their block on a new last sheet, wired from the controller's COM B (the bus's port set). The eight plant items go.
- CP-01's tests and `docs/benchmark-cp01.md` follow.

### Step 6: the build
As the kickoff says.

## 5. Built as drafted, to be judged in testing

1. **E333:** no *Width* to set; the columns fit what's in them.
2. **E334:** a click copies and never types; the *+* beside a box opens the window; its tab is remembered while it's open.
3. **E335:** a code whose thing is gone stays as typed; no date code.

## 6. Changed during build

- **Step 0 (PR 401):** the list and this plan come in; `CLAUDE.md` names this build. Nothing more was logged in the folder.
- **Step 1 (PR 402), E332:** a switch's layer has no heading of its own (it's the same network as the row above), and starts 1.5 units under the gap, as a gateway's network's line does. On a LAN, a switch with anything through it goes last on its row, as equipment a network leaves does, so its layer hangs clear. The no-crossing check E325's tests used is moved to `src/core/netfaults.testkit.ts`, shared by both builds' tests; E325's test of the switch on its row is replaced by E332's.
- **Step 1, E331:** the room is the open table's height plus the drawing's own 12 px padding; folded, none.
- **Step 2 (PR 403), E333:** a column is the box (2.7 units to the tag), the widest tag, a 1.5 gap, the widest address, then 1.5; a set with no addresses has no gap. The block also fits its heading (*32 × Heat meter*). The addresses stay right-aligned in their column, so they line up. KS-01's five fit one column in the block's usual 40; a scratch copy grown to 32 named meters takes three columns in the same 40 (E329's was 116). E329's test that the block widens is turned round to the second column sitting right of the first.
- **Step 3 (PR 404), E335:** the codes are `{sheet}`; `{rev:date}`, `{rev:by}`, `{rev:description}`; `{plant:<id>.places}`, `.device`, `.network`; `{network:<id>}`; `{supply:<conductor id>}`. A plant's places are its views' places joined by commas (*18-60*, *2-25, 4-10*), without the brackets a view prints round them, so `{plant:…tag} ({plant:…places})` reads as a view's tag line. Its device is its device's maker and part (its name where it has neither). Its network and address is each network it's on, *name · address*, the address as typed (the M-Bus gateway's *0* on KS-01 is typed so). A supply's code is a conductor's: its name, its supply's voltage (*24 V AC*, *±15 V DC* on a split supply; nothing where it's not set) and its tag in brackets. `{sheet}` resolves on a part's label, a note, a section's label, a sheet's title (the title block) and a label plate (the sheet and its PDF); a frame's copy of a part says its source's sheet. In *Characters and fields* the plant fields carry the item they're of, to fold by. R40 gains the new names. KS-01: sheets 27 *Fields* (a note with each code, and three whose thing is gone) and 28 *Fields, a second sheet*; its revision A is dated and signed (*12/12/2026*, *AB*) so the codes have something to give, which every KS-01 sheet's revision row shows, with *of 28*: so every KS-01 sheet moves in its title block, and nothing else of them.
- **Step 4 (PR 405), E334:** the window is 420 px wide, *store* `chars`. The icon is an Ohm sign and a pair of braces. A field's row shows its name and what it gives now, the code in its hover; in the fallback, under its name, the code in a read-only box. Plant fields fold under each plant's tag (open while searching). A click where the browser refuses the copy (rare on a secure page) says so in an amber toast. The window's button beside a box opens it but doesn't toggle it shut (the bar's does). The box keeps its own caret: nothing is typed into it now, Ctrl+V pastes. To check the fallback here the dev server ran with `--host 0.0.0.0` and the page was opened at the machine's own address: *secure* false, read-only boxes shown.
- **Step 5 (PR 406), E336:** the sets are addressed on from 1 (heat meters 1 to 4, electricity meters 5 to 8; the plant had none). COM B goes out as COM A does, by three link ends from the host's pins, to the right this time, and the controller sheet's two notes move below its boundary, side by side, to leave the room. The last sheet, *Meters bus*, has its boundary at 30 (its block, two listed sets, is taller than a field device), X4's three terminals over the block's OUT. Besides what §3 lists, CP-01 sheet 2's symbol legend gains *Networked Devices*, and the backplate (sheet 5) re-lays X4 on its rails, its terminals now in a different order along the strip. A test of the points schedule that used CP-01's comms-only meters as plant with no points makes one of its own.
- **Step 5b (PR 407), E337:** the block keeps its listing as one param, `list`, `set=columns` by commas (0 for Auto); a set it names is listed. Properties shows a row a set on the block, its tick with the set's tags beside it, and *Columns* (a number box, *Auto* as its placeholder) under it while ticked; a hint says what a set is is in the Network view. Columns outside 1 to 6 read as Auto. A set removed from the network leaves a stale entry in `list`, which nothing reads (it lists nothing). CP-01's meters block lists both its sets at Auto; KS-01's heat meters at Auto and the VAV controllers over two columns, the room sensors a line (sheet 20 moves).
- **E337, raised during the build (12 Dec 2026, while steps 3 and 4 ran):** first a listed set's *Columns*, then, on your two further remarks, both it and *List each on its block* as the block's settings in its Properties in Draft (a row a set: a tick and *Columns*). Logged as an entry on your messages and built last before the build as step 5b (a row added to §3's table). It turns round E333's "nothing to set" and where E329 put the tick. A set drops `listed`, so `FORMAT_VERSION` moves on and the examples are rebuilt.

## 7. What follows

The QA of 0.8.204 carries on; what else it finds is a later build's. Round two and v0.9 stand as ruled.

*After the build:* E344 (CP-01's meters sheet after the controller's modules, from 0.8.211's calls), built on its own in PR 408, as E72 was after the second fix build.

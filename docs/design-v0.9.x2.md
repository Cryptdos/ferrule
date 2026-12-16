# v0.9's third build: windows, Controller's overview, one mark, the network diagram (6 entries, one build)

*Written 16 Dec 2026, from `main` at 0.9.49 (v0.9's second build, published as v0.9.49). The list is `docs/enhancements-v0.9.md` (`enhancements.md` in `C:\Temp\eCAD\v0.9.0 Notes\`), entries **E66 to E71**. Where the list and this plan disagree, the list wins and this plan is corrected.*

The user looked at 0.9.49's Design screenshots on the afternoon of 16 Dec 2026, raised six points, ruled two (E68 one mark; E71 every window sized by its edges), and asked for them planned and built at once as a small patch. No mock-ups: *build it and modify from the build*.

**One build, four steps,** each an interface change with no change to the file format.

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md`.
2. The list, E66 to E71, in full, and the entries each names: E41 (Check a window everywhere), E47 (the controller's overview), E63 (a warning's trail), v0.8 E326 (the picked network lit), v0.8 E346 (a point's three buttons and their dots).
3. `docs/functional-specification.md`: the window (WN-), Design (DE-, Controller and Network among them) and Check (CK-) statements each entry leads to.

## 2. Ground rules

- **The version** goes on from `0.9.49`: step 0 is `0.9.50`, and each PR after it moves the last number on by one, so the build is `v0.9.54`.
- **Entries are named with their version** in code, tests, the specification and commits (*v0.9 E66*).
- **Rules that stand:** R21 (nothing here is help), R32 (E69, E70 change nothing in the project: they pick and light), R40 (E67's *Overview* joins the v0.9 names), R47 (the diagram's highlight is interface only: a sheet's network diagram never passes a pick, so nothing printed moves), R49 (no fly-out comes or goes).
- **No rule is turned round.**
- **The file format doesn't move.** A window's size is kept as its place is, for the session (v0.5 A73), not in the project or the browser.
- **No Check finding is added or changed** (R39).
- **One build,** when step 4 is merged, as `CLAUDE.md`'s *Builds* says, with `qa-v0.9.54.md` in the v0.9 folder and the change log on its release.

## 3. The order of work

| Step | Entries | Moves on a print |
|---|---|---|
| 0 | The third build set up: this plan, E66 to E71 brought into the list, the version, `CLAUDE.md` | None |
| 1 | E71, E66 | None |
| 2 | E67 | None |
| 3 | E68 | None |
| 4 | E69, E70 | None |
| — | **Build v0.9.54** | |

## 4. The steps

- **Step 1, E71, E66 (`Modal.svelte`, `ChecksDialog.svelte`).** Every floating window sized by dragging its edges and corners: eight grips round its edge, within the screen and above a least size (380 × 160 px); the size kept with its place (`places.ts`) for the session. A window left alone opens at its own width as now; once sized, its height is the one dragged to and its body scrolls. A tiled window is sized by its tile, as now. Check opens at 960 px, as the Expectations window does. Tests: the grips, the least size, the size kept and given back on reopening, Check's width.
- **Step 2, E67 (`ControllerView.svelte`).** An *Overview* row heads each controller's modules in the list, under the controller's own row: picked, it shows the overview with no module and without the controller's settings. A click on the open module's row, in the list or on the rail, goes back to it too. The controller's own row still opens its settings over the overview, as now. Tests: each way back.
- **Step 3, E68 (`DesignTable.svelte`).** One mark on a point's *Set up*, where the count is: the steps left to set, in Check's colour where Check has a finding about the point (red for an error, amber otherwise); a *!* where there's a finding and nothing left to set; nothing where there's neither. Its hover says both. The `.m` flag goes. Tests: steps only, a finding only, both, an error.
- **Step 4, E69, E70 (`networkdraw.ts`, `Prims.svelte`, `NetworkView.svelte`).** The diagram's boxes are tagged with what they are (a device's, a switch's, a controller's tag) as its networks' prims are with their network (v0.8 E326), for the view alone. **E69:** picked network equipment is drawn in the accent wherever its box is. **E70:** a click on a piece of network equipment's box picks it; a click on a network's line or words picks the network; what a device's and the controller's boxes do is decided in the build and written in §6. What can be picked shows the hand. Tests: each pick; the sheet's diagram unchanged.

## 5. Built as drafted, to be judged in testing

1. **E66, Check at 960 px**, as the Expectations window: the list's example, so a finding reads on a line or two. It can be made narrower by its edge (E71).
2. **E71, a window's least size, 380 × 160 px:** the narrowest a window could open before (`vw` windows), and a title bar with a few rows under it.
3. **E68, a point with steps left and a warning** looks as one with steps left only (both amber); its hover says both. Red only for an error.

## 6. Changed during build

- **Step 1, E71, E66 (PR 492):** a window's grips are a 6 px band along each edge and a 12 px square at each corner, half outside its border, with the usual resize pointers; nothing is drawn for them. A press on one pins the window where it is (a window still at its opening place is then placed), so its left or top edge can move. Its size is kept with its place for the session and forgotten on a reload, as its place is (WN-11, v0.5 A73), not in the browser's settings. Once sized, its body is a column that fills it and scrolls; *Panel in 3D*'s picture takes the height it's given (200 px at least), as the entry's *To look at* asks. Folded away (–), it's its bar alone and keeps its size for when it opens. Check's width is 960 (§5 item 1); a window opens at its own width until it's sized, so no other window's opening size changes.
- **Step 2, E67 (PR 493):** *Overview* is a row like a module's, under the controller's own row and above its first module, with *every module's channels* under its name; it's lit while the overview shows on its own (nothing picked, not the controller's settings, not a spare slot). The open module's row in the list and its tile on the rail both go back to the overview when clicked again (the entry named the row; the rail does the same so the two agree). A module's channel or point picked is not *the open module*: a click on its row opens the module's page, as before. The controller's own row still opens its settings over the overview.
- **Step 3, E68 (PR 494):** the mark is the count's dot as it was (round, at the button's top right), in Check's colour where Check flags the point and amber otherwise, so a point with steps left and a warning looks as one with steps left alone (§5 item 3); red shows only for an error. Its hover is the button's, unchanged: *Set up: 3 still to set* and, on a line of its own, *Check: …*. E63's square flag at the button's foot is gone. *Exp* and *Int* had one dot already and are unchanged; no other place in Design had two marks on one thing.
- **Step 4, E69, E70 (PR PRNUM4):** the diagram's prims of a box carry its tag (`of`), as a network's carry its id: a device's, a switch's, the site network's others' and the controller's, each with the words in it; a set's box and a way back into the panel aren't a plant's and carry none. **E69:** a piece of network equipment picked in the list is lit wherever its box is (U18-60 is drawn once, on *LAN through a switch*, with *M-Bus from the gateway* dropping from its foot). **E70, decided in the build:** a click inside a device's or a set's box picks the network it's on (it's Equipment's, not Network's list; its network's table has its row), and **the controller's box picks nothing** (it's Controller's, and on every network), so it shows no hand. A network's line takes a click on a wider unseen line laid over it (1.4 units); its heading's words take one too. Nothing else on the page changes with a pick: the list's row and the page follow, as a click on the row does. The sheet's diagram passes no pick, so its prims' tags draw nothing (print pictures: nothing moved).

## 7. What follows

v0.9's fix builds: what testing finds, as entries E72 on. v0.10: Verify, v0.8's round two and E359 (`C:\Temp\eCAD\v0.10.0 Notes\`).

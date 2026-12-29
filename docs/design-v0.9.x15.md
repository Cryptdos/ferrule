# v0.9's sixteenth build: earth wires, a point's terminals and the QA of 0.9.160 (87 entries, twelve PRs, one build)

*Written 28 Dec 2026, 15:4x, for E609, E611 and E584, on the user's word in the readiness chat (15:28: write them in, please check first as the other session has updated points which may conflict). **E609** and **E611** were ruled there one at a time, 08:25 to 15:27, on the board* Ferrule: point terminals board*. **Rewritten 29 Dec 2026, 02:0x,** on the user's word (02:01: design, kickoff, validate, verify and sweep the entries, then I'll prep the builder), to take in the QA of 0.9.160's ruled entries, swept for the build that night (`sweep-2026-12-29-sixteenth-build.md`). **E584** is held back for a design review on a board (ruled 01:53); **E632, E638, E645, E659, E670 and E673** are struck. The build follows the fifteenth (`design-v0.9.x14.md`, published as v0.9.160).*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R57, R55 withdrawn, and R54's pattern P1 to P24).
2. **The list,** in full, with every ruling by its time:
   - **E609,** in the section *From v0.10's readiness check*, with **E605** folded into it (ruled 01:06).
   - **The section *From the QA of 0.9.160*,** E587 to E679, with its head's sweep note and each entry's *Since its ruling* line. Read the struck entries too, for why each is struck.

   **Ruled** is the user's word. **As drafted** he's seen and left, so build it as written. **As on the board** means as the board does it, its code the reference (5 and 6 below). Where the list and this plan disagree, the list wins and the plan is corrected.
3. **Search the archive with them** for what they meet, among them:
   - v0.2's item 24 and DR-25 (an earth wire prints no number); v0.6 E4 and E27; v0.8 E92, E107 (a rating's place), E116, E149, E267, E300 (a set on a LAN, addresses with a prefix), E323 and E324 (the network drawing and its equipment), E328, E329, E330, E335, E343, E348 and E369; v0.7 E22 (addresses and settings).
   - v0.9 E61, E225, E340 and E449 (the terminals); E290, E291, E293 to E295, E296 (a description from its tag, built with E320's review), E314 and E421 (Duplicate ×n by ranges), E319, E326, E339 and E376; E404 (the property grid), E419 to E423 (the network grid and its import), E430, E437, E441, E469, E470, E473, E474, E477, E483, E497, E504, E506, E508 to E510, E512, E528, E531, E557, E569 and E583.
4. **Met here, not built here:**
   - **E584,** held back at 01:53 for a design review and a concept on a board;
   - **E586,** paused after its call 2;
   - **the six struck.**
5. **The design notes,** brought into `docs/` at step 0, each looked at for R45 first and with no link to a chat or a canvas:
   - `design-network.md`: the network side as ruled, in nine sections (the remit, the view, the concept, making and moving, bridges and rings, the grid, the Draft, Design and Panel, the file).
   - `design-descgen.md`: the description generator as ruled. Its §8 FCU test set is generic and seeded, for the tests.
   - `design-port-roles.md`: E677's review, A and B ruled.
6. **The boards' code,** read and never brought in:
   - **`network-board\`:** `network-board.patch`, the network board's code against c3d7d58 (it applies cleanly), and `README.md` (how to run it, which entries each file carries, what's the board's own, and the tests it leaves failing).
   - **`descgen-sandbox\`:** `README.md`, `diff-vs-0.9.160.md` and its JavaScript.

   Port each entry's logic into Ferrule's own files, entry by entry, with tests. Never apply the patch to the repo or copy the sandbox in.
7. **The boards themselves,** the user's artifacts:
   - *Ferrule: Network tab board* (E624, E635 to E679);
   - *Description generator sandbox* (E597 to E634);
   - *Ferrule: point terminals board* (E611).

   Where an entry is ruled *as on the board*, its board is the reference; elsewhere a board is a rough concept. Never brought in, their links included.
8. **Read, never brought in:**
   - `qa-network-board.md`: what to see, item by item, on the network board's kitchen sink;
   - `sweep-2026-12-28-network-board.md`;
   - `sweep-2026-12-28-protocol-settings.md`: history, as E678 took out all it added;
   - `sweep-2026-12-29-sixteenth-build.md`;
   - `..\v0.10.0 Notes\readiness-v0.10.md`, W13 and W7: why E609 is wanted before v0.10's wiring pack.
9. `docs/functional-specification.md`: the statements each entry names.

**Mock-ups,** rough concepts (what goes where, not the look; the entry wins where they differ), in `mockups\qa160\`, brought in at step 0 as `docs/mockups/qa160-<name>`, each looked at for R45 first:

- **`e590-filter-button.png`:** a column's funnel as tall as its ▲▼ (E590, redrawn 06:54).
- **`e592-devices-head-b.png`:** the Devices window's head, ruled B (E592).

## 2. Ground rules

### How the PRs go (as the fifteenth build's)

- **Twelve PRs, by theme** (§3), built in order.
  - Each entry is a commit of its own, named for it; a big one is split into commits named for it (*v0.9 E668: the plug tree (1 of 3)*). E611 is built across PRs 2 to 4, a commit a part (*v0.9 E611: the voltage step (3 of 6)*).
  - PRs are merged with a **merge commit**, and the whole test run is done once before each PR goes up.
- **An entry taken over by another** has no commit of its own: it's ticked in the PR of the entry that takes it over, its *Built* saying so (*Built: PR n, with E651*). The taken-over entries: E605 (by E609), E642 (E648 and E652), E644 (E666), E646 (E651), E660 (E666), E664 (E667).
- **The version** goes on from `0.9.160`: PR 1 is `0.9.161`, the build `v0.9.172`.
- **A fix is made to fail first;** one that can't be is parked, with what was tried.
- **Built from the boards:** an entry ruled *as on the board* is built as the board does it. Read its code, port it into Ferrule's own files with tests, and never copy it in. Where the entry says more than its board did, the entry's words govern: E678 beyond the Network tab, E676 (never on the board), and Check's address findings (ruled 01:55).
  - The board's own is never ported. `network-board\README.md` and `descgen-sandbox\README.md` list it: the harness, `NET_SIDE`, the layouts set aside, the dead list, the sandbox's list and its local storage.
- **The board's 22 failing tests** (`network-board\README.md`, *Tests*) are rewritten to their entries, each in the commit that builds it.

### Rules

- **The ethos the user ruled at 15:16, for every call in this build:** Ferrule never blocks a designer by assuming what it doesn't know. Where something is ambiguous it's offered and the designer decides; a line is held only where it's never right (E611's two lines on commons).
- **Rules added,** each the next number, in the commit that builds its entry:
  - **R58, E678's (PR 9):** the network side holds what the panel's drawings and its install need: its network equipment, what's on which network and plugged into what, the buses and their capacity, every device accounted for. Addressing and configuration are commissioning's, in other documents.
  - **R59, E655's (PR 12):** whatever a setup holds can be shown and managed as rows and columns, a table for each kind of thing, enough to replicate it one for one. The network's patch points are the exception: a connector alone, with no table.
- **Turned round,** each in the commit that builds it, with `rules.md`, the specification and the design notes saying so:
  - **R49 for the Network view.** E648 takes the list away, so the concept is the whole view. E650, E651 and E653 take the cards from under the diagram: equipment is edited on its card, and its interfaces open in a window. E652 sets up what's picked in a property grid, the *Properties* window. So R49 reads *every Design view but Parts and Network* for its list, page and fly-out, and Network gets a sentence of its own.
  - **R54's patterns for the Network view:** P1 (E648); P6 for its diagram (E640: a card with no head); P9 and P20 (E652).
  - **Entries turned round** (each says so in the list):
    - v0.9 E430's, by E594 and E603;
    - v0.9 E296's in part, by E619 and E628;
    - v0.9 E339's in part, by E624;
    - v0.8 E323's, by E635 and E664 (E664 is itself turned round by E667);
    - v0.9 E326's marks in part, by E637;
    - v0.9 E291's, by E641;
    - v0.9 E420's, by E649, E666 and E672;
    - v0.9 E422's, by E654;
    - v0.8 E324's in part, by E676;
    - v0.7 E22's addresses and settings, v0.8 E300's and the board's protocol sweep, by E678.
  - **R40's names,** where the network entries take away or rename what it names (named at step 0): *First address*, *Subnet*, *by others*, *addresses by others* and *Beyond it* go with E678; *Gateway* and *Level converter* fold into *Converter* with E662; struck in R40 with the entry's number in the commit that builds it, as R40's other names have been.
- **The file format moves** where an entry needs it, once at most in a PR, and the example scripts rerun:
  - **PR 1:** E602's poles, last set or placed for each isolator function, kept with the project (`poles`; the list's draft of 07:4x, ruled 01:03; found at the build, §6).
  - **PR 2:** E611's role `fe`.
  - **PR 3:** a power point's voltage, held in its `signal`.
  - **PR 7:** a pattern keyed by its layout, with its *from* and a reading to review.
  - **PR 8** (found at the build, §6): a cleared *Description* step kept as still to set (`todo`'s `desc`, E601), and `descByTag`'s *kept* no longer made (E619).
  - **PR 9:** a device's interfaces and kind, an interface's *upstream*, *KNX TP*, and equipment of three kinds.
  - **PR 10:** what a thing's plugged into, the site's uplinks, unit loads, a set's ranges and wiring, which ports can be bridged, and chains and rings (`design-network.md` §9).

  R42 stands: nothing older is converted or opened. A project's addresses and settings stay in its file (E678). The first draft of this plan had the format move once, in PR 3. E611's role `fe` is PR 2's, so it moves there too (R42).
- **R45, hard:** no maker's name, code, price, mark or distinctive look in code, tests, docs, commits or PRs. The boards' code and the FCU test set are generic. **No library is added:** E655's tables go out and back by the clipboard, not a file.

## 2a. Where the entries meet

- **E609 × E611:** a plant's terminal whose point role is *Earth* or *FE* is an earth end for E609's rule, as an earth symbol, an earth terminal or an earth rail or block is. It counts as an end only: it's never joined to earth by name (`netJoins`, v0.8 E149, unchanged), since that would be a join nobody drew and would tie a clean earth to the protective one.
- **E609 × E605:** the same drawing (TX-1-23's secondary). E605 is ruled *as E609 has it, folded into it* (01:06): E609's rule, by the wire's own ends, is the one built. E605's extra is kept: the wire check lists a bond's legs as green-yellow earth wires with no ferrule.
- **E609 × E606:** E606 is ruled (01:08) and is built first in PR 1. A row that doesn't apply shows greyed, its label and value faint, the pane saying why. An earth wire's *Wire number*, *Lock number* and *Show number* are its cases after a wire's *Stripe* on green-yellow.
- **E611 × E627:** a power point's voltage is its pick in the IO type's group, as a signal point's signal is (the user's 14:40: *PWR -> Power Input -> What voltage*), folding to *PWR · Power input · 24 V DC*. It's held in `signal`, its list from `signalsFor`. E627 is ruled (01:19) and built in the same PR: *Measures* joins the group too, and asks only what the steps before it haven't said (*AI · Resistance · 10K3A1 · Temperature*).
- **E611 × the plant grid (N1):** the *Signal* column shows and edits a power point's voltage, from the same fixed list; the *Terminals* column takes *FE* as a role word (`3=FE`); its presets (*L N E*, *+V 0V*) stay.
- **E611 × Check:** the supply check (`supplies.ts` l.318 to 366) reads a power point's voltage where its plant has no device; the roles never stand in (15:19).
- **E611 × *New from plant…*** (`devicefrom.ts`): a new device's *Takes* from the *Power input*'s voltage, its *Gives* from a *Power output*'s; nothing from the drawing (14:32).
- **E611 × the 3D view** (`panel3d.ts` l.275 and 276): AC or DC from the voltage where no device says, before the roles.
- **E609 × the cable schedule** (`schedules.ts` l.277): a core is an earth core by an *Earth* or *FE* role, or by being an earth wire.
- **Every grid's and every property grid's, before the network:**
  - PR 5's E656, E674 and E679 are DataGrid's, and PR 6's E596, E657 and E658 PropGrid's or app-wide. So the network grid and the network side's *Properties* (PRs 11 and 12) take them alike.
  - E655's flag line (a cell that can't be typed in says only what's wrong, 23:42) is DataGrid's, so it reaches every grid.
- **Properties' headings:** one part's own settings go under *General* (E594), and the setting that decides its letters comes first there (E603). For several picked, what they share goes under *Common*. The network side's *Properties* open their categories, as P24 has Properties' groups (E652).
- **Going to where it's drawn:** E593 (from Properties) and E598 (from a plant's page) both go through `editor.goTo`. Draft opens on the view, picked and in view.
- **E599 × E648:** the Network view has no list rows. A mark made by `markOf` elsewhere follows E599.
- **The description generator (PRs 7 and 8):**
  - **a shape:** E612 and E631 decide it (its family's first part and its layout);
  - **a tag's parts:** E618 and E633;
  - **how a pattern's learned:** E597, E613 and E628 (when asked, from the whole phrase, with no compass table);
  - **its review:** E623 and E625;
  - **what follows it:** E620 and E622;
  - **a plant's states:** E614, E619 and E629;
  - **the step's buttons:** E600, E601 and E634;
  - **its look:** E610, E615, E616, E617, E621 and E626.

  E632 is struck, so a tag's unit is always its last number. E645 is struck, so the step stays the step, with no property grid rows.
- **The network (PRs 9 to 12):**
  - E678's remit comes first, so nothing after shows an address or a setting.
  - The model (PR 9) comes before the concept (PR 10), and the concept before the view (PR 11). The Draft (PR 12) is drawn from the concept.
  - **Taken over:** E642 by E648 and E652; E644 by E666, E677 A and E678; E646 by E651; E660 by E666; E664 by E667.
  - **In part:** E635, E641, E643, E647, E655 and E671. Each one's *Since its ruling* line says by what.
- **E678 × the fields:** a plant's `{…:network}` field prints its networks alone (*Bus 1*), and a network's `{network:…}` prints its name and protocol, without its settings (§5).
- **E676 × E666:** *on the network drawing* means on a network in the concept, since the Draft is drawn from it.
- **E677 × E668 and E669:** which ports can be bridged is held with a device's interfaces (E669). A ring's and a chain's mosts are the device's figures, as a bus's unit loads are (E668).
- **KS-01's network (PR 10)** takes the cases of the network board's kitchen sink (`build-ksnet.ts`), every name generic, and its *What to check* notes say what each is. E609 adds KS-01's bonded secondary (PR 1).

## 3. The order of work

| PR | Version | Entries, in order | Moves on a print |
|---|---|---|---|
| 1. Draft: earth wires, parts and wires | 0.9.161 | Step 0, E606, E609 (with E605), E602, E607 | Every part's rating not dragged before, now under its tag: isolators, MCBs, overloads and fuses, on CP-01, DB-01, CP-02, BMS-01 and KS-01 (E607). Every earth wire's number where *Show number* printed it (none print by default), the wire marker schedule's earth rows (CP-01: 48) and a bond's *Auto* colour (E609). **Found at the build (§6):** an earth wire that had no colour, green-yellow by itself, prints *Gn/Ye* where its colour starts: CP-01's sheets 8 and 23, CP-02's 2, 14 and 15, BMS-01's 1, KS-01's 6 and 9. KS-01's new case: a control transformer's secondary bonded to the earth, on a sheet of its own (45, *Earth wires*), so every KS-01 sheet's title block reads *of 45* |
| 2. A point's roles | 0.9.162 | E611: *FE* and *Earth*, the chips, the caps and the move, the notice, an *Earth* or *FE* terminal as E609's earth end, the role word | None on a sheet. A wire from an *FE* or *Earth* terminal, where one is set: green-yellow, no number. **Found at the build (§6):** KS-01's sheet 45 gains E611's case, two panel fans' PE looped E to E |
| 3. A power point's voltage, a point's *Measures* | 0.9.163 | E611: the voltage, the narrowing, Check, *New from plant…*, the 3D, the grid, every example's power points given their voltage; E627 | Check's findings where a voltage now says what's needed. CP-02's A15-6 and BMS-01's A6-16 (their roles put right). The points schedule's *Measures* and *Sensor type* where a point's curve is named (E627) |
| 4. The terminals list | 0.9.164 | E611: commons from other points, ids offered by context, a group falling back to its point | None |
| 5. Grids and lists | 0.9.165 | E591, E590, E588, E587, E589, E592, E595, E656, E674, E679 | None |
| 6. Properties | 0.9.166 | E594, E603, E593, E604, E608, E657, E658, E596 | None |
| 7. A tag's pattern: how it's read and taught | 0.9.167 | E618, E612, E631, E633, E597, E613, E630, E628, E620, E623, E622 | None. The examples' files lose the patterns they learned by themselves (CP-01 17, CP-02 17, BMS-01 7, DB-01 4); no plant follows one |
| 8. A plant's *Description* step and its page | 0.9.168 | E616, E617, E610, E615, E626, E600, E601, E629, E614, E619, E621, E625, E634, E598, E599 | None |
| 9. The network side's remit and what it holds | 0.9.169 | E678 (with R58), E636, E637, E643, E675, E672, E662, E669, E663, E676 | CP-01's, BMS-01's and KS-01's network sheets: no settings or addresses, names before tags, equipment's kinds. The Network schedule's settings and address columns. KS-01's field case (*A BUS: {network:…}*), its settings gone. KS-01's Check snapshot |
| 10. The network concept | 0.9.170 | E661, E665, E667 (with E664), E668, E635, E641, E647, E671, E677 | KS-01's network sheet, with its new cases (the board's kitchen sink), and its Check snapshot |
| 11. The Network view | 0.9.171 | E639, E648, E652 (with E642), E651 (with E646), E650, E653, E649, E640, E624 | None |
| 12. The network grid and the Draft | 0.9.172 | E655 (with R59), E654, E666 (with E660 and E644) | Every network sheet drawn as the Draft, paged: CP-01, BMS-01 and KS-01 |

Only what a PR's line lists may move; anything else moved is a fault, found before the PR goes up.

## 4. Each PR

### PR 1: Draft's earth wires (E609 with E605, E606), parts and wires (E602, E607)

- **Step 0:**
  - Name this plan in `CLAUDE.md` as the plan being built.
  - Bring in the list and its archive, this plan, `design-network.md`, `design-descgen.md` and `design-port-roles.md` (as `docs/`, each looked at for R45 first), and the two mock-ups (`qa160-<name>`).
  - `CLAUDE.md`'s folder table gains the three notes. Its never-list gains `network-board\` and `descgen-sandbox\` (as files), `qa-network-board.md`, the sweeps of 28 and 29 Dec, and the FCU test set's text (`FCU-01-N-001 …txt`).
  - Run `bun run bun:check` and put what it says in §6.
  - Read the rules, and name in §2 any other an entry turns round.
- **E606, first:** a row that doesn't apply as the thing's set shows greyed, its label and value faint, its hover and the pane saying why.
  - `grid.ts`'s `GridRow` (l.97) gains the state, and `PropGrid.svelte` draws it.
  - Its first case is a wire's *Stripe* on green-yellow, or with no core colour picked by hand (`wirepage.ts` l.70 to 73).
  - Read-only rows that do apply (a part's *Tag* from Renumber, an isolator's *Worked by*) stay as they are.
- **The rule** (`wires.ts`): an earth wire is a drawn leg with an earth at either of its own ends: an earth symbol, an earth terminal (`isEarthPart`), an earth rail or block (`isEarthBar`), and from PR 2 a plant's *Earth* or *FE* terminal. One with an earth at both ends is one too (E to E, 13:05).
  - It replaces the conductor-wide test where a wire's number, marker or colour is decided: `numberByDefault` (l.286), `numberedSegments`, `legsShowingNumber`, `wirepage.ts` l.55.
  - `earthConductors` stays for what's whole-conductor (Simulate, continuity). Read its other users, and move each that decides a single wire.
- **No number at all:** none is printed. *Show number*, *Wire number* and *Lock number* are greyed on an earth wire as E606 greys a row, reading *An earth wire carries no number* (DR-14).
  - Renumbering is unchanged: the conductor keeps its number, printed and marked on its other legs, so a bonded 0 V's own wires go on printing *4*.
- **No marker:** `wireMarkers` (`schedules.ts` l.447) makes none for an earth wire. The wire check lists a bond's legs as green-yellow earth wires, with no ferrule (E605's, kept).
- **Green and yellow by itself** (`legcolours.ts`): an earth wire's *Auto* is GnYe, a functional earth's too (no pink, 08:42), changed by hand as any leg's is.
  - It doesn't pass GnYe on: the rest of its conductor keeps its own colour.
- **Check:** `uncolouredWires` (`checks.ts` l.1384) judges by the wire.
- **Fail first:** CP-01 with PSU-01's 0 V wired to an earth terminal (tried in the readiness chat).
  - **Today:** PSU-01's 0 V wire to UPS-01, and the wire on to the rail, stop printing *4*. The bond and the wire on from the earth terminal are marked *4*, and *Auto* colours the bond white.
  - **After:** the bond is unnumbered, unmarked and green-yellow; the 0 V's own legs are *4*, printed and marked. CP-01's ordinary earth wires lose their 48 marker rows.
- **KS-01** gains the case of E605's drawing, on the sheet of its theme (earthing) or one of its own: a control transformer's secondary bonded to the earth. Its *What to check*: 2 and 3 GnYe, no number, no marker; 1 Wh and *4*, printed and marked.
- **E602:** the preview is made the way the part is placed (`Canvas.svelte` l.3237 to 3250, `ghost`).
  - Its settings are tidied as placing tidies them (`normaliseParams`), and an isolator's poles are those it'll take (`newPoles`: the last of its function's, 2 the first time).
  - **Fail first:** with an isolator set to one pole, the next one held previews three today.
- **E607:** a part's rating starts under its tag, at its left, ending against the part as its tag and label do (DR-16), under its label where it has one.
  - It applies to an isolator or MCB, an overload and a fuse (`symbols.ts` l.1313 to 1320, l.1365, `ratingText` l.3895).
  - A rating already dragged stays where it was dragged.

### PR 2: a point's roles (E611)

- **The roles** (`model.ts` l.1146 to 1200): `PinRole` takes `fe`, *FE*, *Drawn only: a screen or a clean earth*. Every form with roles of its own offers it after them; a comms port, which has none, offers *FE* alone (for its screen: a port's terminals up to four, +, −, 0V and screen); a supply point offers *Earth* and never *FE* (a PSU's FE is linked out from its 0 V). `ROLE_WORDS` and `ROLE_WORD_LIST` take *FE*.
- **Never warned of:** `roleProblems` never calls *FE* a role a form doesn't have; `deadPins` lists neither an *FE* nor an *Earth* terminal as doing nothing; a comms port still warns of nothing.
- **The chips** (`PointTerminals.svelte` l.174 to 176): the form's roles, a thin rule, then *FE* or *Earth* as a dashed pill (not required for Check or Simulate, which is what points are for: *Earth* dashed on every point, LV included, 15:27).
- **A role's cap and the move:** *Line* on up to three terminals (3-wire and 4-wire three-phase), *FE* and *Earth* on any number, every other role on one. A role at its cap greys on the point's other terminals and stays clickable: a click gives it here and takes it off the latest it was given to (last in, first out; the pick order kept while the step is open, else the bottommost). Under the cap a click gives it again, as now (`setRole`, l.20). *FE* and *Earth* never grey.
- **The notice,** in the *Terminals* step: *3 has no role: give it one, or untick it if the point doesn't use it.* Properties' list of terminals that do nothing keeps its words.
- **E609's earth end:** a plant view's terminal whose point role is *Earth* or *FE* counts as an earth at that end of its wire (`wires.ts`), so PE looped device to device is E to E.
- **The cable schedule** (`schedules.ts` l.277): an *FE* role reads as an earth core, as *Earth* does.
- **Quick entry and the grid** take *FE* as a role word.
- **Fail first:** an AI with terminal 3 and no role warns *3 has no role*; set to *FE*, no warning, and its wire to an earth terminal green-yellow with no number. KS-01's three-phase points keep three *Lines* each.

### PR 3: a power point's voltage (E611) and a point's *Measures* (E627)

- **The step:** a power point's voltage is its pick in the IO type's group, after *Power input* (or *Power output*, *Power in/out*), from a fixed list the same in every project, never the project's supplies (14:32): *24 V DC*, *24 V AC*, *24 V AC/DC*, *230 V AC*, *400 V AC*, and *Other*, typed as a device's *Takes* is. `signalsFor` (`design.ts` l.94) gives a power point the list; it's held in `signal`, read as a supply type (`parseSupply`). Required (15:20): counted in *x of y set*, marked till it's set. The group folds to *PWR · Power input · 24 V DC*.
- **A device governs** once given: the pick greys and reads its device's (*From its device: 24 V AC/DC*). The line under the steps reads *What it draws comes from its device*.
- **The narrowing** (`modules.ts` `rolesFor`): a power point's roles narrow by its device's *Takes* or *Gives* where it says (14:03), else by its voltage, else by the first power role picked (14:06): AC, *Line* and *Neutral*; DC, *+V* and *0V*; *AC/DC* or nothing said, all four. A role a change no longer offers is cleared, not guessed (R10, as `tidyOutputRoles`).
- **Check** (`supplies.ts` `plantTakes`, `plantGives`): a power point's voltage where its plant has no device: *SEF-01 takes 24 V AC; it's fed from Controls, 24 V DC*. *24 V AC/DC* passes either feed. The roles are never read.
- ***New from plant…*** (`devicefrom.ts` l.84 to 90): the device starts with *Takes* from the *Power input*'s voltage and *Gives* from a *Power output*'s, its terminals as now.
- **The 3D** (`panel3d.ts` l.275 and 276): AC or DC from the voltage where no device says, before the roles.
- **The grid** (`plantgrid.ts`): the *Signal* column holds a power point's voltage, the same list.
- **The examples:** every power point given its voltage: its device's where it has one, else what it is (KS-01's three-phase points with no device, *400 V AC*). Two whose roles disagree with their device are put right: CP-02's A15-6 (*+V*/*0V* on a 24 V AC device) and BMS-01's A6-16 (*Line*/*Neutral* on a 24 V DC one).
- **Fail first:** a power point set *24 V DC*, fed from a 24 V AC supply: Check says nothing today; after, it says so. With no voltage and no device: nothing, today and after.
- **E627, after the voltage:** *Measures* joins the IO type's group and asks only what the steps before it haven't said (`PointSetUp.svelte` l.142 to 161, l.262 to 266).
  - **A named curve** (an RTD or a thermistor, `RESISTANCE_CURVES`, `model.ts` l.1413 to 1416) is a temperature sensor of that curve. It's set *Temperature* with the curve as its type, and nothing is asked; the group folds to *AI · Resistance · 10K3A1 · Temperature*.
  - ***Other resistance*** asks its curve's code, typed as its maker has it (Ferrule holds none, R45), and what it measures.
  - **A voltage, current or potentiometer signal** asks what it measures, with a part number for reference if it's wanted.
  - **What's typed over what was filled stays.** A curve changed in *Sensor* changes what it filled, never what was typed.
  - **The points schedule** prints the curve as its type (`schedules.ts` l.1112).

### PR 4: the terminals list (E611)

- **Commons from other points** (`PointTerminals.svelte`): the list holds the point's own terminals, the free ones, and from other points their commons: *Common*, *Return*, *0V*, *Neutral*, anything used as a common return (15:11). Unticked, one shows its role there as a chip, selected and greyed, beside that point's name; ticked, this point's chips and *also Point 1 · Return*. Signals, inputs, contacts, *Line* and *+V* from another point aren't shown. Every common is offered, the designer deciding (15:16), except where both points have said what they are and: **mains meets ELV** (a power point's voltage, or a powered signal, over 50 V AC or 120 V DC), or **a measurement return meets a power common** (a *Passive* sensor's, a potentiometer's, a *Loop-powered* transmitter's: it goes back to the controller as its own pair; it may meet another measurement return). Anything not said yet is offered. A module's commons follow its device, as now.
- **Ids offered by context:** each row's id is a text box with a dropdown of the ids that fit its role and the point's voltage, taken by a pick, never filled in by itself: 24 V AC, *G* and *G0*; 230 V AC, *L* and *N*; 400 V AC, *L1* *L2* *L3* (*U* *V* *W* on a *Power output*), *N*; 24 V DC, *+* and *−*; *Earth*, *E* and *PE*; *FE*, *FE*; *Signal*, *S* and *Y*; *Return*, *C* and *0V*; *Common*, *C* and *COM*; *Input*, *DI*; *NO*, *NC*. Beside it a symbol picker (⊥ ⏚ ~ ⎓ + − ±) adds to what's typed. A plant given a device takes its device's ids, as now.
- **A group falls back to its point:** in the plant's *Terminals* (window and grid) an empty group shows its point's name, greyed, as the drawing already reads it (`terminals.ts` l.102), typed only where it differs (a module's bank across points, a port in no point).
- **Fail first:** SA-TT's Point 2 (*Power input*): today its list shows 1, 2 and 3, each marked *Point 1*; after, 2 shows *Return*, greyed, by *Point 1*, and 3 (Point 1's *Signal*) isn't listed.

### PR 5: grids and lists (E591, E590, E588, E587, E589, E592, E595, E656, E674, E679)

Every change here that's `DataGrid.svelte`'s reaches every grid alike: the Table, Devices, Parts, Equipment's plant grid, the network's, Schedules', and the interfaces' (from PR 11).

- **E591:** a grid's column heads stay in view as it scrolls (`.scroll` l.1213, `thead th` l.1229).
  - **Fail first:** a grid as tall as its rows, in a window that scrolls it whole: today its heads go up with it, stuck only to the grid's own box.
- **E590:** a column's filter is a funnel as tall as the ▲▼ beside it and in line with them, not the text's height. It shows on the head hovered and wherever it's in use, in the accent while it filters (`.hb.flt` l.1013, its style l.1611 to 1632; mock-up `qa160-e590-filter-button`).
  - **Fail first:** the filter button is 9 px today.
- **E588:** the grid's corner, clicked again, picks nothing (`th.n.corner` l.1005).
- **E587:** find and replace is a window of its own, off the grid (l.976).
- **E589:** find and replace can work in the cells picked alone (l.980).
- **E592:** the Devices window's head, as B (`DevicesWindow.svelte` l.466 to 520 and `DesignList.svelte`'s head; mock-up `qa160-e592-devices-head-b`):
  - the fold button on the search row, after *Every kind*;
  - the six chips on one line, each with its count: *All*, *Used*, *Not used*, *Warning*, *Not set*, *Differs* (their names now, R40).
- **E595:** what you set is edited in every grid; what Ferrule works out or draws isn't.
  - Parts' *Label* is edited in its cell (`DevicesView.svelte` l.116 to 157).
  - The Table's *Tag* of a plant view is typed whole and renames the plant (`tablegrid.ts` `tagCell` l.180).
- **E656:** a grid's drop-down list stays inside its grid, opening leftward at its right edge and upward at its foot.
  - **Fail first:** a drop-down opened in a cell at a grid's right edge is cut off by the grid's box today (`.drop`).
- **E674:** Delete empties the cells picked, as *Clear* does, with its key shown along the grid's foot (l.851; `keys.ts`).
  - **Fail first:** Delete does nothing in a grid today.
- **E679:** a grid's tick box is ticked or unticked by a click. The board wraps it in a span that takes the click, with its input taking no pointer, as the browser's cancelled activation undid the stored tick.
  - **Fail first:** a click on a tick cell, with the stored value asserted after it.

### PR 6: Properties (E594, E603, E593, E604, E608, E657, E658, E596)

- **E594:** one part's own settings are headed *General*, and several's shared settings *Common*, each folding as every group does (`Props.svelte` l.292 to 298, l.940; `partpage.ts` l.215). This turns round v0.9 E430 in part.
- **E603:** the setting that decides a part's letters comes first under *General* (`LETTER_KEYS`, `partpage.ts` l.32 to 38), above what hangs on it. *Tag and text* keeps the tag, *Tag fixed* and its label.
- **E593:** a link at the top of a part's Properties:
  - in Draft, *On the panel: backplate C1*;
  - in Panel, *On the sheet: sheet 3, column 12*;
  - not placed, *Not on the panel*, with *Place parts…*.

  The references' collection stays as it is.
- **E604:** a box's list in Properties is the box's own (`data-keep-edit`, `App.svelte` l.92 to 101; `PropGrid.svelte` l.463 to 472). An item clicked is taken; what's typed and not picked is kept as now.
  - **Fail first:** *B6A* clicked in a breaker's *Rating* list closes the list today without taking it.
- **E608:** a lamp's colours are listed least severe first, each with what it's for, faint: *Wh* white, *Gn* green, *Bu* blue, *Ye* yellow, *Rd* red (`LAMP_COLOURS`, `symbols.ts` l.852 to 858). A lamp device's *Colour* in the Devices window is the same (`DeviceProps.svelte` l.266, l.564).
- **E657:** a drop-down's options are drawn in the theme's colours (`PropGrid.svelte`, `style.css`).
  - **Fail first:** in Dark, an option's colours read as the browser's today.
- **E658:** *Copy* gives the property's name and value, *Copy value* its value alone (`PropGrid.svelte` l.166 to 173), on E557's menu.
- **E596:** a box edited where it's shown has a faint dashed line under it at rest, and the accent on hover and focus (`ControllerProps.svelte` l.235, its style l.367 to 386; `PickedCard.svelte` l.83 to 84 and l.118 to 131). Every such box is swept. The property grid's values keep their own look (ruled 06:46), and *To add*'s names take it in PR 11.

### PR 7: a tag's pattern: how it's read and taught (E618, E612, E631, E633, E597, E613, E630, E628, E620, E623, E622)

- **Ported from `descgen-sandbox\`** into `src/core/descfromtag.ts` and the ops:
  - `descfromtag.js` and `drafts.js`;
  - `app.js`'s `addPlant`, `updatePlant`, `teachFrom` and `forgetPattern`.

  `diff-vs-0.9.160.md` §1, §2 and §5 set each change against 0.9.160. The tests run on `design-descgen.md` §8's FCU test set (generic and seeded), in a test, not a fixture.
- **E618:** an ending of several parts is a part each, counted from its end (`end`, `end2` …), so *TT* alone lines up with *SA-TT*'s.
- **E612:** a shape is its family's first part, one pattern for the family, its ending read code by code.
- **E631:** a shape is also its layout, how many parts come before its unit, so each layout has a pattern of its own, keyed by it (*FCU-·-·…*).
- **E633:** a number written straight after letters (*U001*) is still its tag's part.
- **E597:** a part that's the same for every tag takes the whole phrase its word sits in. `learnPattern` is wrapped, not rewritten.
  - **Fail first:** *Supply Air Temperature - FCU Level 04 North 001* teaches *TT* as *Temperature* alone today, *Supply Air* left as plain words.
- **E613:** no compass table: every code is learned from what's typed, or asked once (the learner's tiers 0, 1 and 3).
- **E630:** a tag that falls outside its pattern drops it (`fits`, `followTag`'s guard), its words kept as its own.
- **E628:** a pattern is taught only when it's asked for (`descriptionTyped`). A description typed is its plant's own, the first of its shape's too, so this turns round v0.9 E296 in part.
- **E620:** one description teaches a pattern, and the rest are inferred from it: a pattern holds *from*, its teacher.
- **E623:** a pattern read from a description opens for review, and nothing follows it till it's saved. The project holds `tagReview`, and the sandbox's `reviewOf`, `dropReview`, `reviewSet` and `relinkReview` are ported.
- **E622:** a plant with no description is inferred as soon as its shape has a pattern (`inferEmpty`), never the plant that teaches.
- **The format moves** (patterns keyed by layout, *from*, `tagReview`). The examples' patterns, learned by themselves till now, go; no plant follows one, so nothing on a sheet moves.

### PR 8: a plant's *Description* step and its page (E616, E617, E610, E615, E626, E600, E601, E629, E614, E619, E621, E625, E634, E598, E599)

- **The step is ported** from the sandbox's `view()`, `renderStep()` and `editorBody` (`diff-vs-0.9.160.md` §4) into `DescFromTag.svelte` and `PlantSetUp.svelte`.
  - It keeps its place in the plant's fly-out (P20), and each of its buttons is an op, one undo each.
  - The sandbox's own isn't ported: its list, its counts by state, its FCU test set button, its undo and its local storage.
- **E616:** the step is in bands, its tag, its description and its pattern, each with a rule at its left in its state's colour.
- **E617:** one click on a linked description gives the box, focused; Esc goes back.
  - **Fail first:** a click on the linked words shows the box today without focusing it.
- **E610:** a pattern shows what's the same for its whole shape as it reads.
- **E615:** each part keeps its colour across every tag of its pattern, by its place.
- **E626:** a pattern's spaces are implied, so a box holds its words alone.
- **E600:** *Teach … from this description →*, and *… instead* where a pattern stands. *Forget* works only on the plant that teaches; its eraser is greyed elsewhere, naming that plant.
  - **Fail first:** today a renamed tag's same words, with Enter, teach nothing.
- **E601:** *Clear* empties the step, and it's set again once it has a description.
  - **Fail first:** today the eraser leaves the description as it was and marks the step still to set, and nothing ever sets it again.
- **E629:** an inferred description is made manual by one button, its words kept as they read; *Follow its pattern again* undoes it. For many: *All n manual … follow it again →*, and the plant grid's right-click on a selection.
- **E614:** a worked-out description with a code still to answer isn't set; only a code counts toward *n to set*.
- **E619:** a complete inferred description is set, with no *Keep it*, so this turns round v0.9 E296's *grey until it's kept*. `descByTag`'s *kept* is no longer made.
- **E621:** a part's other codes are set up front, in the card's grid of codes, folded to start (P24), with the codes found on its tags offered.
- **E625:** a pattern's review names the parts of its tag that the pattern doesn't read, and what would then read the same.
- **E634:** new words typed on the plant that teaches its pattern are held, and it asks: *Teach the pattern from these words →*, *Keep them as its own*, or *Cancel*.
- **E598:** a plant's page goes to where it's drawn, with Parts' icon.
  - Drawn on more than one sheet, its line says *drawn on sheets 3, 5*, each number a link.
  - Not drawn, the icon is greyed, with *Place it in Draft →*.
- **E599:** a mark's hover has a line for each thing it counts (`checkdots.ts` `leftSaid`, `markOf`).
  - **Fail first:** today the four steps left share one line.

### PR 9: the network side's remit and what it holds (E678, E636, E637, E643, E675, E672, E662, E669, E663, E676)

The network PRs build `design-network.md`, each entry from its own words and the network board's code (`network-board\`).

- **E678, first, with R58:**
  - **Nothing of addressing or configuration on the network side:** no address, no setting and no *Beyond it*, in Properties, the grid, the heads or the network sheet.
  - **The Network schedule** loses its settings and address columns.
  - **The fields:** a plant's `{…:network}` prints its networks alone, and a network's `{network:…}` its name and protocol (§5).
  - **A paste or an import** takes no addresses, and Duplicate counts tags alone.
  - **Check's address and settings findings go** (ruled 01:55). Check keeps a protocol a port doesn't speak, a bus with more devices than its port takes, a set's tag used twice, and the capacity counts.
  - **What a project holds of them stays in its file.** Ferrule has no switch for it (the board's `NET_SIDE` isn't ported): the code that shows them goes.
- **E636:** the site's LAN has no *Protocol*. A LAN of its own has one, *None: plain Ethernet* first. A bus keeps its protocol (`ProtocolSelect.svelte` l.34).
  - **Fail first:** *None* isn't an answer today: the step stays to set.
- **E637:** a network asks only what the panel needs, and marks nothing it doesn't.
- **E643:** a network's *Port* is its *Interface*. The site's LAN has none; a LAN of its own and a bus say where they leave from.
- **E675:** a network off a box leaves from the box, by its interface's kind. Which of the box's ports it uses is the drawing's, a bus's too.
- **E672:** the network side names things by their names, with a tag after only once it's given; Check's network findings too.
- **E662:** network equipment comes in three kinds (`EQUIPMENT_KINDS`, `equipment.ts` l.12 to 23), each with its icon:
  - a switch, with Ethernet and fibre interfaces only;
  - a converter, a gateway among them;
  - a patch point.
- **E669:** network equipment takes its interfaces from its device (a device's `ports` and `equipKind`). Equipment with no device keeps its own.
- **E663:** a converter's upstream interface is the one it sits on a network by (`NetPort.upstream`, with `upFrom` where its device marks none). Networks leave from its others.
- **E676:**
  - **Design's list** has *Network equipment* after *Panel*, found by its search (`design.ts` `systemGroups` l.445, `toDraw` l.1166).
  - **Panel** offers equipment that's on a network to place (`ga.ts` `gaCandidates` l.985).
- **The format moves:** a device's interfaces and kind, an interface's upstream, *KNX TP*, and equipment of three kinds.

### PR 10: the network concept (E661, E665, E667 with E664, E668, E635, E641, E647, E671, E677)

- **`nettopo.ts` is ported,** with its tests. It's the board's, new: buckets, the plug tree, ports counted, capacity, bridges, chains and rings.
- **The concept's buckets and cards** (`NetTopo.svelte`, the board's) show in the diagram's place, as *Concept*, beside today's drawing, until PR 11 reshapes the view round them.
- **E661:** networks hold what's on them, and the controller, a switch and a converter are boxes with interfaces.
- **E665:** a LAN is a container, each thing in it by one interface. Its switches are its hubs, and its ports are counted, not mapped.
- **E667:** a LAN is everything switched together at layer 2, one bucket. There's a second LAN only where something separates it, which turns round E664 (ticked with it).
- **E668:** a LAN's bucket shows what's plugged into what: the site's cloud at its top and its uplinks, each box's ports counted by kind and red where short. The networks off a box hang under it.
  - **Bus capacity:** RS-485's 32 unit loads, M-Bus's master's rating, DALI's 64 addresses, and KNX TP's 64 devices a segment.
  - **Unit loads** are typed as decimals.
- **E635:** the site comes into the panel by its switch, through the plug tree.
- **E641:** a + makes new things only, at a network's foot and on a box (*A network off it*), each coming with the interface it needs.
- **E647:** a card dragged where it goes is a move, its refusal said at the pointer. A network's head is dragged along its row to reorder.
- **E671:** a set's tags are made by ranges, as Duplicate ×n makes them, and Duplicate counts tags alone.
- **E677:**
  - **A:** a port's role is said in words against each interface;
  - **B:** which Ethernet ports can be bridged, *Most in an RSTP ring* and *Most in a daisy chain*, chains and rings of devices and of sets, a device dropped on another, and Check's two findings (`design-port-roles.md`).
- **KS-01's network** takes the cases of the network board's kitchen sink (`build-ksnet.ts`), every name generic, with its *What to check* notes and its Check snapshot.
- **The format moves** (`design-network.md` §9).

### PR 11: the Network view (E639, E648, E652 with E642, E651 with E646, E650, E653, E649, E640, E624)

- **E639:** the tab as reconcepted, the frame for the rest.
- **E648:** the view has no list (R49 and P1 turned round).
  - *To add* is pinned over the concept's left. Its groups start folded and a search opens them, a device on a network shows greyed, and *+ Equipment ▾* sits under its search. It folds to a tab with its count.
  - The concept is padded, with its zoom bar at its foot.
- **E652:** *Properties* is a property grid in a window (R49, P9 and P20 turned round). Its categories open (P24), it grows to its rows, and the controller's *Description* is read only. E642 is ticked with E648 and E652.
- **E651:** network equipment is edited on its card: its name in place (with E596's line), its kind by its icon, its device under its name, its ✕. It has no set-up of its own. E646 is ticked with it.
- **E650:** the cards under the diagram go.
- **E653:** a box's *Interfaces* open in a window, from its card.
- **E649:** the network grid is a window, opened by *Grid* at the concept's top left. There's no *Diagram | Grid*, which turns round E420.
- **E640:** the diagram's card has no head (P6 turned round), and its count is in the page's head.
- **E624:** the concept is dragged round with the left button, the middle button, or Space and the left. The wheel zooms round the pointer. A click that moves less than a few pixels still picks.
- **The board's set-aside layouts and its list** aren't ported.

### PR 12: the network grid and the Draft (E655 with R59, E654, E666 with E660 and E644)

- **E655, with R59:** the grid is four tables, *Networks*, *Devices*, *Switches* and *Converters*, with no table for patch points.
  - Each has a tab with its count.
  - Each goes out and back one for one by the clipboard; there's no file.
  - A name typed on a table's foot row adds one, and a row's right-click takes it off its network or deletes it.
- **E654:** a paste works as in every grid: cells go into cells, and a whole row goes through the review. Its tag shows taken with the next offered, and equipment comes in as equipment.
  - **Fail first:** a row pasted today lands only *Design only*, in *Device*.
- **E666:** the Draft is read only and drawn from the concept (`netdraft.ts`, the board's, new).
  - It's paged, each sheet marked *k of N*, and it's what the network sheet prints (`placeNetworkSheet`).
  - A click lights a network and picks nothing, which turns round E420's picks.
  - E660 and E644 are ticked with it.

## 4a. What was checked before the build

At the 0.9.160 code (`main`, c3d7d58), with the readiness chat's probes, on the five examples:

- **The bond** (CP-01): the whole 0 V conductor counts as earth today; the marker schedule makes 48 rows for earth wires and *4* for the bond.
- **Roles that repeat:** only *Line*, on three terminals of one point, 15 points in KS-01 (3-wire: M1-25, M1-35, U1-8, T40-50's *Mains* and *Motor*; 4-wire: E1-53, M36-54); none with a problem.
- **Shared terminals:** 1,165 of 1,318 plant terminals are in a point; 139 are in two or more, every one a common (a module's RET the *Common* of two inputs, 80; a damper's 1 its power's *0V* and its *Drive open*'s *Return*, 17; a valve's G0 *Neutral* and *Return*, 10); 153 in none (ports, plant with no points, terminals nothing uses).
- **Ids:** 1,065 of 1,318 terminals carry one; the commonest by role give PR 4's table.
- **Groups:** 353; 198 match one point, 115 span several (112 on modules), 40 hold terminals in no point.
- **Roles against devices:** they agree on every power point but CP-02's A15-6 and BMS-01's A6-16.

At 0.9.160 for the QA of 0.9.160's entries, and in the sweep of 29 Dec 2026, 01:30 to 02:00 (`sweep-2026-12-29-sixteenth-build.md`):

- **Each entry's pointers** were read at 0.9.160 (c3d7d58). The network entries and the description generator's were drafted on their boards, whose code is the reference.
  - The network board's patch applies cleanly at c3d7d58, and the tree it makes matches the board's (01:5x).
  - The description sandbox's diff (`diff-vs-0.9.160.md`) is against the same commit.
- **The examples:**
  - All five have networks: CP-01 and BMS-01 two Modbus RTU buses each, DB-01 one, CP-02 a BACnet/IP LAN, and KS-01 several.
  - CP-01, BMS-01 and KS-01 place a network sheet.
  - CP-01, CP-02, BMS-01 and DB-01 hold 17, 17, 7 and 4 patterns learned by themselves, with no plant following one (BMS-01 built at 0.9.160 to count it, 02:13).
- **The sweep:**
  - every entry is ruled and its kind said, with no *To rule* left open;
  - later entries' changes are said at the earlier ones, in *Since its ruling* lines;
  - the rules cited exist, and the turn-rounds are named (P6 and P20 among them);
  - the pointers exist at c3d7d58 or on the board;
  - R45 and links are clean in the list, the notes and the board's code;
  - every entry has *To look at once built*;
  - four titles now say what's built.
  - **The three calls:** E584 held back (01:53); Check's address findings gone with E678 (01:55); E638, E645, E659, E670 and E673 struck (01:58).
- **This plan, checked 02:15:** each of the 87 entries is in one PR once, its taken-over entries with what takes them over. None struck or held back is in. The print moves were read against the code, the examples and each entry's words.

## 5. What's built as drafted, and calls for the user

As drafted, to look at in QA (the list has each in full):

- **Ruled as drafted:**
  - E596 (a faint dashed line at rest), E602, E603, E604, E606, E607 and E608, ruled 01:03 to 01:18;
  - E627 (01:19);
  - E598 and E599 (23:58, the app's own);
  - E675 (22:23), E676 (20:53) and E677 A (00:03).
- **The sweep's drafts (29 Dec, 01:45):**
  - each *Since its ruling* line and each *To look at once built* it added;
  - the four titles (E636, E637, E671, E677).
- **E678 × the fields:** a plant's `{…:network}` field prints its networks alone (*Bus 1*). A network's own `{network:…}` prints its name and protocol, with its settings gone. This keeps the protocol, which E678's remit keeps.
- **Taken-over entries** are ticked with what takes them over, with no commit of their own (§2).
- **The format moves in PR 2 as well as PR 3,** for E611's role `fe` (R42).
- **KS-01's new cases:** a bonded secondary (E609), and the network board's kitchen sink (PR 10).

Calls: none.

- E605 is closed with E609 (01:06).
- E606 and E627 are ruled (01:08, 01:19).
- E584 is held back (01:53).
- The sweep's three calls are ruled (01:53 to 01:58).

## 6. Changed during build

- **Step 0, PR 1 (`bun run bun:check`):** *Fixed at Bun 1.5.0 (package.json's packageManager). That's the newest, out 18 Dec 2026.* The session's own Bun was 1.4.5; 1.5.0 was installed for the build, so the tests run on the Bun CI runs.
- **Step 0, PR 1 (the docs swept before the build, 29 Dec 2026, 02:15 to 02:40):** each of the 87 entries is in this plan's §3 once, in the PR its own line names (E611 across PRs 2 to 4); none struck (E632, E638, E645, E659, E670, E673), held back (E584) or paused (E586) is in. Every file and code name the entries cite exists at c3d7d58, on the network board (its patch applies cleanly to a scratch copy, never the repo) or in the description sandbox (`tagReview`). The three notes and the two mock-ups are free of makers' names and links (R45). The list and its archive, the rules, the fifteenth build's plan and the specification were the same in the folder and the repo but for the list's new section, brought in.
- **Step 0, PR 1 (the rules read):** none is turned round beyond §2's but R40's list of names, where a network entry takes away or renames what it names (§2).
- **E606, PR 1:** a greyed row takes no edit and no paste (`pastedValue` refuses it), its value read faint, a tick's as *Yes* or *No*; its why stays under what the row is for in the pane where the two differ (a *Stripe*'s *Blue with a white stripe is Bu and Wh*, then *Green-yellow is one pick, and takes no stripe*).
- **E609, PR 1, an earth end:** an earth block (the connector block, named *Earth block*) is one, with an earth symbol of any type, an earth terminal and a block or rail on the Earth (`isEarthEnd`): the list's *an earth rail or block* read as the code names them. No example has a wire whose only earth is an earth block, so nothing moves by it.
- **E609, PR 1, colour:** a field wire with an earth at an end keeps its *Auto* of none, as every field wire does (DR-27): green-yellow by itself is a panel wire's. *Released from Lock numbering*, where it shows, is greyed with the other number rows.
- **E609, PR 1, the cable schedule** (§2a): a core is an earth core by its *Earth* role (or *FE*, from PR 2), by an earth wire on it, **or by its wire being on the Earth alone**, PE carried through a plain terminal, so KS-01's two motors on sheets 36 and 37, their earth through a plain terminal to the earth rail, keep their earth cores with the low-voltage cable; a 0 V bonded to the Earth is on its own supply, so its core stays a 0 V core. The schedule is the same as before on all five examples.
- **E609, PR 1, the print (found, §3):** the plan's line had only a bond's colour moving, but an earth wire to an earth symbol or an earth terminal, with nothing feeding a colour, had none, and is green-yellow by itself now, printing *Gn/Ye* where its colour starts (DR-25): CP-01's sheets 8 and 23, CP-02's 2, 14 and 15, BMS-01's 1, KS-01's 6 and 9. An earth wire off an earth rail prints none, as the rail says it (v0.8 E360). KS-01's link between X5's two earths on sheet 25, 5 units long, had its *Gn/Ye* sit on its terminal (CK-85): its *Show colour* is unticked in the fixture, as a designer would.
- **E609, PR 1, KS-01:** the bonded secondary is on a sheet of its own, 45 *Earth wires*, the last of the drawing sheets: BONDED off L and N, its secondary straight to a lamp, its legs coloured by hand (red, and 1 white), the bond a tee off 1 into a short earth rail's end (2), and the rail on to an earth symbol (3, E to E). So every KS-01 sheet's title block reads *of 45*; its Check snapshot moves by what the sheet adds (two things with no device and two loads that don't say what they take, BONDED and its lamp; two parts not on the panel; 14 earth connections, 12 before), and Simulate's lists of what has no known volts or amps (v0.8 E118) gain TX-45-16 and its lamp. It's on no supply of its own, as a supply drawn first grew sheet 7's Wire sizes table onto its section's line; and its parts have no devices, as sheet 1's transformer's device moved Mains' load figures. Bonded to an earth terminal, the 0 V took the terminal's number through the bond (NU-5) and printed none, the terminal saying it (v0.8 E270): a numbering case E609 doesn't touch (renumbering is unchanged), left as it is.
- **E609, PR 1, the wire check:** every earth wire's *Wire* reads *Earth, no marker* (`EARTH_WIRE`), not the bond's alone.
- **E602, PR 1, the format** (§2): the list's draft of 07:4x, ruled 01:03, keeps the poles *with the project as they're set*, so `poles` is in the file and the format moves in PR 1 too (133), with nothing older opened (R42). They're kept as an isolator's poles or function is set (`updateElement`) or one is placed (`addElement`); `newPoles` reads them alone, with no part left out.
- **E607, PR 1:** a transformer's rating is as it was, on its right, and under its label only with something in its way (v0.9 E244), as E607 names an isolator or MCB, an overload and a fuse. A rating dragged before keeps its place, as its offset is from where it printed before; a drag from under its tag starts from there (`rateShift`), as E244's did.
- **E611, PR 2, the chips:** a point's own roles, then a thin rule and *Earth* or *FE* as a dashed pill, the rule and the pill kept together so they wrap as one (a power point's row wraps *| Earth* onto a line of its own in the fly-out's width). *Earth* is dashed on every supply point, LV included (15:27), as *FE* is elsewhere: both are `DRAWN_ONLY` (`model.ts`), which Simulate's carrying pins and Properties' terminals that do nothing both leave out.
- **E611, PR 2, the cap and the move:** kept in the step (`PointTerminals.svelte`, `pickRole`), as the list rules: the order roles are picked in is held while the step is open, so a move takes the latest given (last in, first out), else the bottommost in the list: a plant's terminal order, or a module point's own. The move is one `updatePoint` giving the role here and taking it from there, so one undo. Nothing new is kept in the file. A role at its cap reads, on hover, where it is and that a click moves it.
- **E611, PR 2, FE is never what's meant:** a role that doesn't suit a form is told the form's own roles as its fix (*use Signal or Return*), with *FE* named only where it's all the form has (a comms port's); the import's and the grid's *you may want …* never offer *FE*, and the grid's usual sets for a form leave it out. A supply point's *Earth* is offered and suggested as before.
- **E611, PR 2, the notice:** `roleNotices` words a plant's terminal with no role *give it one, or untick it if the point doesn't use it*; a module's terminals, which aren't ticked in the step, keep *it does nothing in Simulate*, as Properties' list does.
- **E611, PR 2, the format** (§2): *FE* is a role kept in the file, so the format moves (134), nothing older opened (R42).
- **E611, PR 2, an earth end (found, §3):** a plant's or module's terminal whose point gives it *Earth* or *FE* is an earth end (`isEarthEnd`, given the terminal and the project), counted as an end only, never joined to the Earth by name. The examples have no wire on such a terminal without an earth at its other end (CP-01's PSU-01 and A24-9, CP-02's PSU-01 and A15-6 go straight to an earth), so nothing moves on them. **KS-01's case** goes on sheet 45, with E609's: two panel fans in the panel off the sheet's L and N, each a *Power* point with *Earth* on E, the first's E looped to the second's and the second's on to an earth symbol (PE looped device to device, E to E), both earth wires; the loop prints *Gn/Ye* and no number, where before it printed its number. The plan's line had none on a sheet; KS-01 has a case for every entry, so its sheet 45 moves, with its Check snapshot: two more things with no device and two more loads that don't say what they take (the fans), two more parts not on the panel, and 15 earth connections, the second fan's E to the earth symbol among them (the loop between the fans is on no earth by name, so it isn't counted).
- **E611, PR 3, the voltage held:** in the point's `signal`, as the plan has it, read by `pointVoltage` and `powerKind` (`voltage.ts`): its device's *Takes* (a *Power output*'s *Gives*; a *Power in/out*'s *Takes*, else its *Gives*) where the device says AC, DC or Either, else its own pick. An *Other* typed is held as the list writes it (*110vac*, *110 V AC*; *12 v ac/dc*, *12 V AC/DC*), anything else refused (`powerVoltage`). The format moves (135).
- **E611, PR 3, what narrows:** a module's power point narrows by its device as a plant's does (the list's 14:13 finding counts CP-02's and BMS-01's power supply modules among the two to put right, so a module is read the same). Where neither the device nor the voltage settles it, *Either* or *AC/DC* as much as nothing said, the first power role picked narrows (14:06); a voltage of *AC/DC* is read as a device taking *Either* is.
- **E611, PR 3, *Measures* and the fold:** the *Voltage* step's hint reads *what it needs, never what's drawn*, or *its device's*; *Other* opens a box, typed as a device's *Takes* is, with an amber line where what's typed isn't a voltage. The fold reads its device's voltage where the device governs.
- **E611, PR 3, the examples:** each power point given its device's voltage where the device says (`bench/voltages.ts`, `giveVoltages`), else picked by tag: KS-01's three-phase points with no device *400 V AC*; its 24 V actuators, active sensors and routers on *Controls* (24 V AC) drawn with *+V* and *0V*, *24 V AC/DC*, as such kit is, which keeps their roles and Check quiet (a *24 V DC* pick told each it's fed 24 V AC); its panel heaters, fans and field sockets *230 V AC*; CP-01's UPS's battery out, its device not saying what it gives, *24 V DC*; BMS-01's battery *24 V DC*. CP-02's power supply module (24 V AC) takes *Line* and *Neutral* on G and G0, BMS-01's (24 V DC) *+V* and *0V* on L and N. Check moves only by the count of loads that don't say (KS-01 95 to 79, BMS-01 9 to 8); Simulate's supply loads (E118's list) no longer ask KS-01's sheet 40 drives what their motor outs give, those points' *400 V AC* saying it.
- **E627, PR 3:** a named curve's *Temperature* and type are filled by the op when the signal's picked (`updateDesignPoint`); what was filled is told apart from what was typed by being the old curve's name, so nothing new is kept in the file. A curve given up for *Other resistance* or another signal takes its filled type with it and keeps the measure. Points made with their curve and nothing typed (an import, the examples) print *Temperature* and the curve in the points schedule, and fold to *Temperature*, all the same. *Measures* is never counted, so the group folds without it.
- **E611, PR 4, the commons:** the list's rows are its own terminals, the free ones and the commons offered (`commonsOffered`, `points.ts`), in the plant's order; a terminal another point has for anything else (a signal, an input, a contact, a *Line*, a *+V*, or one ticked there with no role) isn't listed. Ticking a common shares it (`tickPointPin`'s `share`), unticking takes it off this point alone; a terminal ticked here that's another point's common reads *also Point 1 · Return* after its chips. The classes are read from what each point says (`shareClass`): a power point's voltage, its device's first, or a powered signal's, over 50 V AC or 120 V DC mains, under them ELV; a voltage that can't be read (a device's range) says nothing, so it's offered. A *Passive* or *Loop-powered* sensor, or a resistance or potentiometer signal, is a measurement; an active or driven analogue signal ELV; a volt-free contact or dry input, a through point and a comms port say nothing, so they meet any common.
- **E611, PR 4, the ids:** the box's dropdown is the browser's own list on a text box (`datalist`), offering only (nothing typed for it); *24 V AC/DC* reads as ELV (*G* and *G0*), any DC voltage *+* and *−*, and with no voltage a *Line* is offered *L* and *G*, a *Neutral* *N* and *G0* (`idsOffered`, `termids.ts`). The symbol picker drops under its button, over the rows below, so the row keeps its width; a symbol is put in on its press, not its click, so the box keeps the keyboard. (The screenshot harness presses it by its event: a pointer pressed by puppeteer blurred the box before the press arrived, which a browser at a desk doesn't.)
- **E611, PR 4, the group:** the plant's terminals table (`TerminalsBody.svelte`, at its page's foot and in the Terminals window) is where its group is typed; the plant grid has no *Group* column, so the plan's *window and grid* is that table in both its places.
- **PR 5, failed first in a browser:** the grid's fixes are made in `DataGrid.svelte`, which this repo's tests read as source and never mount, so each was driven with puppeteer on PR 4's build and then this one's, on KS-01: the Panel window's *Panel data and build notes* scrolled 300 px, its heads 300 px above what's seen, now at its top (E591); the lamps' *Colour* head's filter a 9 px ▾, now a funnel 9 px tall, its middle the ▲▼'s (E590); the corner clicked twice, 585 cells picked both times, now 585 then none (E588); Ctrl+F's bar inside the Table's window, now a window of its own centred on it (E587); three cells of one column picked, *Only the rows picked* unticked, now *Only the cells picked* ticked (E589); a lamp's label picked and Delete, still there, now empty (E674); a tick box clicked, its tick stored and the box unticked, now showing what's stored after two clicks and two Spaces (E679); the *Test feed* list 180 px past the grid's right edge and a last row's 53 px past its foot, now inside it (E656). Their committed tests read the source; E595's Table half fails first in its own test.
- **E591, PR 5:** where a window scrolls the grid whole, its heads are moved down by what's gone above the top of the nearest scrolling box round it (`headY`, followed as anything scrolls or the window's resized), never past its last row; in its own box they're sticky as before.
- **E590, PR 5:** the funnel is the app's own icon (`icons.ts`, no library); the heading of a column filtering is in the accent, its funnel with it, hovered or not.
- **E587, PR 5:** the window keeps its place as other windows keep theirs (`store="find"`): centred on the window it's opened from until it's moved, then where it was put.
- **E589, PR 5:** the cells it keeps to are those picked as it opens, or as it's ticked, held by row and column so a find picked on the way doesn't narrow them; *Only the cells picked* is in every grid, a read-only one's too, as its Find next keeps to it (the rows' box was only where a grid replaced).
- **E674, PR 5:** Delete leaves a cell already empty as it is, so a Delete on empty cells makes no undo step.
- **E656, PR 5:** a list's side is chosen as it opens; filtered by typing after, it keeps it.
- **E592, PR 5:** the Library tab's *Something not set* is *Not set* too, the same filter by one name (R40); its *In this project* and *Not in this project* stay as they are. Each short chip says what it shows on hover (*Warning*: with Check's mark, something its kind reads left unset; *Not set*: a draw, a rating, AC or DC left unset; *Differs*: from the library's). The list's own option (`foldOnSearch`) is the Devices window's alone: Parts' and Equipment's heads keep their rows, having actions in them. The README's Devices picture is retaken.
- **E595, PR 5:** Parts' rows that aren't a drawn part's (a strip, a pan assembly, an earth bar, a module, a plant) keep their *Label* as it is: a plant's description is Equipment's, a module's type and the rest worked out. In the Table, a module's view keeps its tag read only (it's a controller's, R53); a plant view's tag given to several picked of different plants is refused with the plant clash's words (*There's already a plant item …*), nothing changed; *Find and replace* there still changes labels alone (E288), so a plant's tag isn't replaced by it. Parts' *Label* is found and replaced, as a cell typed in with no drop-down is.
- **E594, PR 6:** an arrow's, a highlight's, a call-out's and a polygon's *To change it* goes under *General* with the rest of its own settings. Panel's Properties keeps its own first rows under no heading (`GaProps.svelte`, E430), as the entry names Draft's: offered for you, to carry it there too if you'd like the two alike.
- **E603, PR 6:** the tag's hover names the setting its letters follow, *its letters following its Function (General)*.
- **E593, PR 6:** the line sits under the head's line saying where it is (Draft's *Sheet 3 · column 12*, Panel's *On Backplate C2*). A contact's place is its coil's; a plant view's, its plant's in the panel or its module's; a field plant's view, a terminal, a wire or a note shows none. *Place parts…* opens Panel on its first surface with the window that places parts; with no panel set up it says so. Panel's *On the sheet* goes to the first of an item's parts (a strip's first terminal, a module's first view).
- **PR 6, failed first in a browser:** E604 and E657 were driven with puppeteer on PR 5's build and then this one's, on KS-01's F9-49: *B6A* clicked in its *Rating* list left the rating empty and closed the list, now taken (E604); in Dark, the first drop-down's options drew on no ground of their own (the browser's light list) under light grey words, now on the panel's dark ground (E657). A native list's open popup isn't in a headless screenshot, so E657 was read from the options' own colours.
- **E608, PR 6:** a lit push button's *Colour* in the Devices window (its lamp's) follows the new order, being the same list, with no uses beside it: the entry names a lamp's and a lamp device's.
- **E658, PR 6:** *Paste* reads what's copied as before: a pair copied with *Copy* goes into a box of words whole, and where it doesn't fit (a choice, a figure) it's refused, as any value that doesn't fit is; *Copy value* is the one to paste into another property.
- **E596, PR 6:** the sweep found three: the controller's head's line (its description and the rest of it), several plants picked's tags and descriptions, and a terminal's name typed over in a point's card (E530), which keeps its own grey border on hover. The property grid's held editors (`DeviceBox`, the Devices window's `hsel`) keep their own look, as ruled.
- **PR 7, the format:** it moves to 136 in E618's commit, the first that changes what a file holds, its history line growing with E631's keys by layout, E620's `from` and E623's `tagReview` in theirs.
- **E597, PR 7:** the board's second pass, an ending with a hyphen linked to the phrase round its first letter's word, isn't ported: with E618 no part holds a hyphen, so nothing reaches it, as the board's README says (wanted only if E618 were struck).
- **E613, PR 7:** the compass's guess and the learner's third way are taken out, not skipped, as the board's notes offer: a worked-out piece has no `guess`, and the step's box for a new code starts empty.
- **E620 and E623, PR 7:** the ops are `teachFrom` (held for review), `savePattern` (the review set, its teacher rewritten as it makes it, every follower worked out again, the empty inferred), `forgetPattern`, `reviewOf`, `dropReview`, `dropReviewOf`, `reviewSet` and `relinkReview`, each one undo (the caller's). `relinkReview` reads its tag from the plant the reading came from, where the board passed it. *Forget only on the plant that teaches* is the step's, with E600 in PR 8; the op forgets wherever it's called from. Saving a pattern's edits (its codes, the codes found on its tags, its words) comes with the step's card in PR 8 (E621, E626).
- **PR 7 to PR 8:** the Description step as 0.9.160 drew it can't teach a pattern between the two (E628 took the first description's teaching away; the step's *Teach … from this description* comes with E600 in PR 8). Nothing is published between them.
- **PR 7, the examples:** their patterns, learned by themselves till now, go (CP-01's 17, CP-02's 17, DB-01's 4, BMS-01's 7; KS-01 had none), and no plant followed one, so nothing on a sheet moves.
- **PR 7, the FCU test set:** `design-descgen.md` §8's set is a test (`v09x15fcuset.test.ts`), 4,000 and more FCUs in two layouts, taught from FCU-01-N-001-SA-TT and an FCU-20-N-01-…-SA-TT, every code found on their tags given: every row inferred reads exactly as its pattern makes it and as worked out apart from it, the one outside its pattern isn't followed, no code is left to answer, and the edges read whole.
- **PR 8, the format** (the plan's §2 had *kept* go with PR 7's move): E619, which stops making it, is PR 8's, and E601 keeps a cleared step in the file (`todo`'s `desc`), so the format moves in PR 8 too, once, to 137, in E601's commit, E619's line joining it.
- **PR 7's entries built across PRs 7 and 8:** E620, E623, E628, E630 and E622 each have their step's part in PR 8, a commit of its own named *(2 of 2)*: the words and states (E620), the review's band (E623), the offer to teach (E628), the line saying why a tag's outside (E630), Fill's line and a reading's footnote (E622). They're ticked in PR 8. E618's *qualifier*, E612's one fixed part and E613's *segment* come into the step with E610's slots.
- **E620, PR 8:** a plant's state shows on its row in Equipment's list only where its shape has a pattern or a reading to review, where the generator's at work; a one-off's words show alone, as before, so every typed row isn't *manual*. Its words are plain whatever its state (E619).
- **E616, PR 8:** its tag's band holds its chips and their line; the tag is typed in the *Tag* step before it, as Ferrule has it, so the board's tag box isn't brought in, and that band is never blue.
- **E617, PR 8:** the Set up fly-out took every Esc first, so the box's own went nowhere: a box that takes its Esc says so (`data-own-esc`), the description's while it's typed over, and keeps it; elsewhere Esc closes the fly-out as before. Failed first in a browser: the box showed with the focus on the page's body.
- **E600, PR 8:** its fail first was taken on *instead*: a description typed in a new order, on a shape with a pattern, was offered nothing, and the eraser was live on a plant that doesn't teach. The rename of 0.9.160's finding (an ending renamed) keeps its tag's shape since E631, and a new layout is offered E628's teaching.
- **E610, PR 8:** the board's last draft (09:44) stands over the entry's *To look at* (08:38): a fixed part read by its value isn't a box in the editor; its link's *By its meaning* gives it words, which are then edited in its codes (*Family*).
- **E614 over E615, PR 8:** a part its tag hasn't leaves no gap (10:45), so E615's dashed gap in its own colour isn't drawn.
- **E625, PR 8:** its example (*FCU-04-N-001, FCU-04-N-001-SA-TT and FCU-04-N-001-RA-TT would all read …*) came before E630; with E630 a tag with a part such a reading doesn't read falls outside it, so the warning says how many fall outside, and the FCU and its SA-TT read alike.
- **E629, PR 8:** *All n manual … follow it again →* is *Fill* (`fillFromPattern`), as on the board.
- **E598, PR 8:** KS-01's U1-8 is drawn on sheets 1 and 5, its page's line *drawn on sheets 1, 5*.
- **E599, PR 8:** the Devices window's *Not set: …* is made by the same mark, so it's a line a field too, its device named first.
- **PR 8, not ported** (the board's own): its plant list, its counts by state, its FCU test set button, its undo and its local storage.
- **Found in PR 8, for you:** a point's *Signal* step reads *only a a voltage to the plant's* where its kind is *A voltage to the plant* (`PointSetUp.svelte`: the step's hint puts *a* before the kind's own name, which has its own). No entry of this build has it, so it's left as it is; seen retaking the README's Design picture.
- **PR 9, the order of its commits:** E678's three commits come first, as the plan has it, so every later entry is built on a network side with no address or setting; the rest in §3's order. KNX TP, which the board's E662 brought with the three kinds (23:13), is in E662's commit.
- **E678, PR 9, what moved beyond the network sheets (found, §3):** a set's block on a schematic sheet loses its address column with the rest (`runs.ts`, *tags · count · device*), so KS-01's *Networked Devices* sheet and its notes move, with the fields sheet's note on *A BUS*; the benchmark docs' rows that named addresses or settings are rewritten (KS-01's 19, 20 and 27, CP-01's 25, CP-02's 41 and 86).
- **E678, PR 9, a plant's `{address}`:** a plant view's field prints what's typed in the plant's info, as any field (`ops.ts`), never a network's address, which nothing holds now.
- **E678, PR 9, what went with the address columns:** the grid's *Fill down* and its tick boxes, the card's *Check* filter, the settings steps, *Addresses by others*, *Used elsewhere* and *Beyond it*. What a project holds of them stays in its file (R58), unread.
- **E678, PR 9, the controller's step:** it keeps the tick *The controller sits on this*, its step named ***Where it is*** (*The controller sits on it* or *Not the controller's*), its hint the host's comms as before.
- **E678 with E662, PR 9, the import:** a network sheet's parent row makes a converter (`addEquipment(…, "converter")`), its words *a converter, on …*; a gateway is a converter since E662.
- **E636, PR 9, failed first:** its test run on PR 8's code fails, the step's answer being `net.protocol` (none, still to set); a LAN's *None* is now *None: plain Ethernet*, set.
- **E675 with E643, PR 9:** a box's Ethernet ports are drawn as one group (*Ethernet*), as since v0.8 E324, so *Leaves from* counts groups, as the board does (*Network switch, five ports · 1 of 1 Ethernet free*); the concept's counts of ports used come with E668 in PR 10.
- **E669, PR 9, Devices:** a network equipment device's page gains ***Interfaces***: its ***Kind*** (*As its interfaces say: a switch* to start, then the three) and ***Its interfaces***, a table as the equipment's card had them (dragged by its handle, kind, name, connector or *Powers it*, ✕, *Add n × kind*), a switch's Ethernet and fibre alone. The board's Devices didn't edit them (its *Open in Devices* said so), so the table is in keeping with the device's *Terminals* table. They're kept on a library device too, and a sync brings them.
- **E669, PR 9, refusals:** a switch isn't given a device holding an interface a switch hasn't, and one isn't added to a device a switch has, each saying which. A device's interfaces cleared, equipment keeps what it took, as its own; a device made another kind holds none.
- **E669 and E663, PR 9, the card:** the Network view's equipment card carries them till PR 11's view: its *Ports* read only, a line each, with *Open in Devices*, where its device holds them; an *Upstream* tick on a converter's own; *Links up by* at its foot.
- **E663, PR 9, *Worked out*:** a two-way converter's *Links up by* reads *Worked out* alone till PR 10's concept works out which (E668's count, the board's `linkUpKind`); then *Worked out: Fibre*.
- **E663, PR 9, what's refused:** ticking an interface a network leaves from, or the Ethernet of a converter on a bus, is refused saying which, checked only as its upstream changes, so a project holding one from before isn't blocked from any other change. Ethernet ports drawn as one group, one of two marked leaves the other for a LAN off it.
- **E676, PR 9:** Design's list's *Network equipment* is after *Panel*, its rows never dragged into a system; its page is its head (its kind's icon, its tag, description, kind, device and interfaces, ↗, *Terminals*), *Set it up in Network →* (the Network view, it picked) and its *Device* card, with no *Duplicate* or *Delete*, its set-up being the Network view's (R6). The grid (*List | Grid*'s) and the schedules read the systems' groups and leave it out.
- **E676, PR 9, the look in Panel:** KS-01's network equipment is all drawn, so *Place parts* offering a switch on a network with no block drawn is seen on a scratch project; KS-01 has such boxes with the board's kitchen sink in PR 10.
- **PR 9, the format:** it moves once, to 138, in E662's commit, E669's and E663's lines joining it: equipment of three kinds and *KNX TP*, a device's interfaces and kind (`ports`, `equipKind`), an interface's upstream mark and what a converter links up by (`upstream`, `upFrom`).
- **PR 10, its commits:** `nettopo.ts` is the network board's one module, in which E661, E665, E667, E668, E635, E641, E647 and E677 B's model are interwoven (a box's ports counted by kind, chains and rings, what a drop plugs in), so it's committed with them as one, the model first and the concept's view (with Devices' rows, E668's and E677 B's) second; E671 and KS-01's network each have a commit of their own.
- **E661, PR 10, where the concept shows:** ***Diagram | Concept*** in the diagram card's head (kept on this machine), the concept in the diagram's place till PR 11 reshapes the view round it (E648); the board's rename, ✕, device menu, find and flags on a card are PR 11's (E651, E648), not built here.
- **E661 with E662, PR 10, the cards:** Ferrule's own icons for the three kinds (v0.9 E662), not the board's; names first, a tag under once given (E672).
- **E668, PR 10, `pluggedInto`:** the board's `hangsFrom`, renamed for what it says. A thing's or a set's, kept in the file; one naming nothing that's there, or itself, is dropped as the file opens.
- **E668, PR 10, a unit load in Devices:** a device's *Unit load* is under its *Network* rows, a number box taking thousandths (*0.125*), empty a whole one; a figure not over 0 refused, saying why (the board's words, *0.18, say*).
- **E663 with E668, PR 10:** a two-way converter's *Links up by* now reads ***Worked out: Fibre*** where the concept works it out, as PR 9's note said it would.
- **E671, PR 10, where its rows are:** a set's *Tags* box, ***Ranges…*** and ***Its tags*** are on the set's card in the Network view till PR 11's property window (E652) takes the board's rows; *Tags* sits beside *Counted | Named* under one label. A set by ranges is *Counted*; *Named* makes its tags a row each, its ranges gone. Its device rows mark a tag taken already.
- **E671, PR 10, the window for a set:** it opens on the set's ranges as typed, a range for each value of a list and the last bracket counting, where they split at its first tag's hyphens (*VAV-S-[1|2]-[01..10]*: two ranges); ranges that don't (*VAV[1|2]-[01..02]*) open counting on from its first, as the board did for every set, and the window says so. Its foot counts *20 tags*, not *to make*.
- **E677 B, PR 10, what's built here and what's PR 11's:** which ports can be bridged and the two mosts, held on a device (*Its Ethernet ports* in Devices) or on the thing where it has no device; Check's two findings (warnings, said in the bucket too); chains, rings and a set's chain or ring counted on the concept. The ticks on a thing with no device, *A ring by RSTP* on a chain's first and a set's *Wired as* are the property window's (E652, PR 11), as are E677 A's words against each interface.
- **KS-01, PR 10, the board's kitchen sink:** its network concept (`src/bench/ksnet.ts`), on the Site LAN it has, Design's and drawn on no sheet of its own; its *What to check* is a section of `docs/benchmark-ks01.md`, as nothing of it is on a sheet till the Draft draws it. KS-01's controller has no Ethernet, so the board's controller case (*ETH 1 alone, ETH 2 and ETH 3 bridged*) is the energy gateway's; the BACnet router stands in for the board's controller ports, LAN 1 and MS/TP 1 to 3 off it.
- **KS-01, PR 10, its network sheet:** the network diagram, the old drawing, runs off its sheet with the concept's equipment on the site's LAN (*1 of 3*, a row past the border); PR 12's Draft draws the sheet (E666). Till then KS-01's test that every element sits in the drawing area leaves the diagram out, put back in PR 12.
- **KS-01, PR 10, Check:** the snapshot gains the air quality sensor's *no letters or tag* (E672's case, deliberate), and the counts of things with no device, fixed tags and parts not on the panel grow with the concept's devices and equipment.
- **KS-01, PR 10, the old drawing's tests:** the network diagram as drawn before the Draft was never made to draw a concept, so its cases' tests (E323, E324b, E325, E332) build KS-01 without its network concept (`buildKs01(null, { concept: false })`, the fixture itself unchanged), and E295's reads the sets' own tags, the concept's VAV controllers being plant of their own.
- **KS-01, PR 10, Characters and fields:** with the concept's sixteen networks, the window's list took over a minute on KS-01 (each plant's *networks* field a trace of the wiring for every network, plant by plant), and CI's field tests ran past their limit. The list now works each plant's networks out once a network, the same words its field gives (`fieldChoices`); the two tests that resolve every field one at a time build KS-01 without its concept, as the old drawing's do. A `{plant:…network}` field on a sheet is still resolved by itself, about half a second each on KS-01: worth a look if a big project draws many.
- **PR 10, the README:** its Network picture retaken (*Diagram | Concept* at the picture's head), and a sentence on the concept and a set's tags by ranges.
- **PR 10, the format:** it moves once, to 139, in the model's commit: what's plugged into what (`pluggedInto`, a thing's and a set's), unit loads (a thing's, a set's, a device's), the site's uplinks and a bus master's unit load, which ports can be bridged and the two mosts (a thing's and a device's), a ring closed back (`ringBack`), a set's `wiredAs` and its tags' `pattern`.
- **PR 11, its commits:** the Network view's rewrite (`NetworkView.svelte`) is one file in which E639, E648, E640, E649, E650 and E624 are interwoven (the head, the picture, *To add*'s place, *Grid*, the drag), so they're one commit, after the commits of the pieces it puts together: E651's card (`NetTopo.svelte`), E653's window (`IfaceGrid.svelte`), E652's *Properties* with E677 A (`NetProps.svelte`) and E648's *To add* (`NetAddWindow.svelte`), each with its tests. E646 and E642 are ticked with E651 and E652, with no commits of their own, as §4 has it.
- **E648, PR 11, *+ Network ▾* and `AddNetworkMenu.svelte`:** gone with the list, as on the board: a network is added off its box by the box's *+* (*A bus off it*, *A LAN of its own*, PR 10's E641), its kind the one it's made as, read in *Properties*. The three tests that read the old menu read *To add*'s *+ Equipment ▾* and the concept's *+* instead.
- **E648, PR 11, the menus:** *+ Equipment ▾* is the app's menu button again (the board drew its own), and the concept's *+* menu and a card's device menu close as every menu Ferrule draws does (v0.8 E304: a press outside, Esc or a pick; the board's closed on a click only).
- **E648, PR 11, *To add*:** kept open or folded on this machine (`ferrule.network.toAdd`), as the board has it; its group headings lit on hover as every list's are (v0.9 E307), which the board's weren't.
- **E650, PR 11, a bus's order:** *Devices on it*'s drag to reorder a bus's devices went with the card, as on the board, which has no other: a bus's order is its plants' order in the Table, as ever (DE-61), moved in Equipment's list.
- **E650 with E376, PR 11, *from the drawing* and *in Design only*:** the card's rows said it; with them gone, a device's *Properties* say it (*On it: Site LAN · in Design only*), and a piece of equipment's *Network* row, the concept's ✕ showing only where it's in Design only, as the board has it. The board said it nowhere.
- **E651 with E290, PR 11, an empty description:** refused in *Properties* as on the card (*Network equipment needs a description*); the board's *Properties* let it be emptied.
- **E652, PR 11, a piece of equipment's *Device* row:** marked till it's given, as the list's row was (E326's *1* for equipment with no device), the list having gone.
- **E652 with E675, PR 11, *Leaves from*:** set through `setLeavesFrom`, the op PR 9 made for it (a box picked takes a free port of its kind, the controller's modules as one), not the board's own copy of it.
- **E652, PR 11, the property grid:** a folded summary (*▸ 16 × Ethernet, 2 × Fibre · its device's*) held to one line with an ellipsis, and the help's pane given room however few the rows (the grid counted as at least 360 px), both as on the board, but kept to the Network view's *Properties* (the grid's `helpFloor`, 0 elsewhere): the board changed `PropGrid.svelte` for every grid, which would turn round E496's third of the grid where a grid's short, and isn't an entry's.
- **E653 with E669, PR 11, a device holding no interfaces:** the board's window showed none to edit; as E669 has it (DE-163), they're the equipment's own then, edited in the window, which says its device holds none yet; *n × kind Add* only where the device holds none, as with no device.
- **E624, PR 11, the grab cursor:** only where the picture can move (bigger than its card), as E624 drafted it and its *To look at* says; the board's showed it always.
- **E639, PR 11, the Draft:** the draft is still the network diagram as it was till PR 12's Draft (E666), its picks as before (a network's lines, a piece of equipment's box, E69 and E70), and it moves with the same drag.
- **E303, PR 11:** a set is dragged whole on the concept, its chip, as on the board (E303's handle went with its row, E650); an interface moves up or down from its row's menu in its window, with no handle.
- **PR 11, the README:** its Network picture retaken on KS-01 (the concept, *To add*, the floor switch's *Properties*), and its Network paragraphs rewritten for the view with no list.
- **PR 12, its commits:** E655's tables are two commits, the tables (`nettables.ts`, the *Devices* table's columns in `netgrid.ts`, R59) and the grid's window (its tabs, `NetTable.svelte`, the *Devices* table's right-click); E654's paste one; E666 two, the Draft (`netdraft.ts`, what the network sheet and *Place as sheet* draw) and the view's Draft, read only. E660 and E644 have no commit of their own (§2): they're ticked with E666.
- **E666, PR 12, the Draft reworked on your word (15:52, 15:55):** the board's Draft, ported, then: every trunk drawn unbroken from a box to the last thing under it (the board drew an ancestor's line one level too far in, so it stopped where a deeper row came between, and a bus's heavy line could land where a LAN's thin one was); each network's words in a frame of their own, what's on it hanging from the frame's foot; a network kept whole in one column where it fits one; a column that carries on saying so at its foot (*Floor switch, continued in the next column ›*), as the next says what it's continued from. Its PDF, *Network draft PR 12.pdf* (KS-01's two sheets, then CP-01's and CP-02's), is in the v0.9 folder to print.
- **E666, PR 12, a box with no description:** its tag once, as its name; the board's said it twice, as its name and under it.
- **E666, PR 12, KS-01's network sheet:** KS-01 places its network sheet before its network concept is built, so it has one, which prints the Draft's *1 of 2*; *Place as sheet* gives a sheet a part, and the network PDF a page a part. A second sheet on KS-01 would move every title block's sheet count, which §3's line for PR 12 doesn't list, so it's left to you (the QA's *Calls for you*).
- **E666, PR 12, the drawing before it:** `networkDiagram` (`networkdraw.ts`) is drawn on no sheet now, the view's Draft and the network sheet both drawing `draftDiagram`; it's kept, with its tests on KS-01 without its concept (PR 10), as taking it out is no entry's.
- **E666, PR 12, the view:** a click on the Draft lights a network and another unlights it, as on the board; its picks (E69's lit equipment, E70's click) went with it, the concept's picks unchanged.
- **E655, PR 12, the *Devices* table:** its rows are devices and sets, a network's port's owner staying where a network leaves from (a gateway's bus: *its RS-485*); a switch or converter on a network is in its own table. *Plugged into* in place of *On, at its port*, set on a LAN in Design only (wired, it's the drawing's) from what its *Properties* offer; *Unit load* a column only where a bus on the project counts them. The old column list (`NET_COLS`), used by nothing after, went.
- **E655, PR 12, a cell nobody typed:** a wrong cell that can't be typed in (*Ports used*'s *2 Ethernet short*) says only what's wrong, without *What you typed is kept…*, in every grid, as on the board.
- **E655 with R59, PR 12, out and back:** a table's rows pasted back on it are found by name and set from their cells, a new name made (a network a LAN to start, its row then setting its kind); cells pasted, not whole rows, go into the cells as typed. On *Devices*, whole rows go through the review (E654).
- **E654, PR 12, where pasted rows go:** whole rows go on the network the cursor's in, after its row, wherever they were copied from. Equipment comes in as equipment, a copy of the copied one's interfaces and device, named by its description, a taken one a problem with the next offered (*Use Switch 3*), as a taken tag is (*Use DSP-03*).
- **E654, PR 12, fail first:** a whole row pasted on its *Device* cell was laid out from there, its last column, so only its first cell landed, in *Device*, and the rest fell off (§4's *Design only, in Device*); its test failed on that reading and passes now, the row read from its first column wherever it's pasted.
- **PR 12, the README:** its Network paragraphs rewritten for the Draft and the grid's four tables; its picture, the concept, not retaken, as PR 12 doesn't change it.
- **E627, ticked in PR 12:** built in PR 3 (PR 604) but left unticked there, found checking the build's entries for the QA; ticked now, *Built: PR 604*.
- **PR 12, the format:** no change (139 since PR 10).

## 7. What follows

- **v0.10's wiring pack leans on E609** (readiness W13): a bond is shown with 0 V's start, its earth end a place on earth's own page.
- **E584's design review and its board** (held back 01:53): whether X21's terminals take *3* themselves, as E483 numbers them, or keep their sheet-column with their marker set to the supply's number; then KS-01's sheet 41 drafted so.
- **E586,** paused after its call 2: calls 3 to 6 when it's taken up.

# v0.9's eighth build: the QA of 0.9.116, the UX review of Design, and the panel's models (74 entries, seven PRs, one build)

*Written 21 Dec 2026, from `main` at 0.9.116 (v0.9's seventh build). The list is `docs/enhancements-v0.9.md` (`enhancements.md` in `C:\Temp\eCAD\v0.9.0 Notes\`), entries **E264 to E340** but E278 (struck through), E296 and E320 (held for N1's review, below): logged and ruled 20 and 21 Dec 2026 in chat. E264 to E288 are from the user's `qa_notes` and his pictures of real panels; E289 to E318 from his QA of 0.9.116 with Level 4 (Part A, 1 to 4), ruled one by one; E319 is the UX review of Design and E321 to E339 its breaks; E340 is N1's ruled parts, split from E320 to be built now.*

**Started 21 Dec 2026, on the user's word, while his QA of 0.9.116 goes on.** What he finds is logged from E341; an entry marked for this build is brought in at the next PR.

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md`.
2. The list, E264 to E340, in full, with each section's note, and the entries they name. **Ruled** is the user's word. **As drafted** is a proposal he has seen: build it as written. Pointers are as read at 0.9.116; most of E289 to E339's were checked against its code in chat, and some run (§4a).
3. `ux-review-design.md` in the v0.9 folder: the UX review E319 to E339 come from. Its §2 is R54's pattern; P1 to P10 are `design-review.md`'s §1 (15 Dec 2026).
4. `docs/functional-specification.md`: the statements each entry leads to.

**Sketches brought into `docs/mockups/` at step 0** from the folder's `mockups\`:
- From the UX review, `mockups\ux-review\`: `n3-io-type.png` (E319), `e314-duplicate-ranges.png`, `e318-compact-list.png`, `e318-compact-list-narrow.png`, `b14-schedules-open.png` and `b14-schedules-folded.png` (E332).
- From 20 and 21 Dec: `e271-block-isolator.png`, `e272-distribution-blocks.png`, `e272-mcb-and-rcbo.png`, `e272-relay.png`, `e272-selector-and-hmi.png`, `e272-supply-and-ups.png`, `e272-transformer.png`, `e274-network-switch.png`, `e276-contactor.png`, `e276-earth-block.png`, `e276-switch-and-fuse-holder.png`, `e276-timer-and-thermostat.png`, `e276-trunking-and-earth-bar.png`, `e281-to-e285-mock-ups.png`, `e286-tags-on-trunking.png`.

**Read from the folder, never brought in:** the `*-parts-model.ts` files beside those sketches (how they were drawn: generic geometry, a guide only); the UX review's screenshots (`mockups\ux-review\` 01 to 31, d01 to d25, of KS-01); and **every `ref-*-not-for-repo` picture**, the user's photographs of real parts and panels (R45). `frame-dimensions.md` stays the folder's (E265, E266).

## 2. Ground rules

### How the PRs go (as the seventh build's, ruled 19 Dec 2026)

- **Seven PRs, by theme** (§3), in order.
- **Each entry is a commit of its own in its PR,** named for it (*v0.9 E289: a step moves on when you answer it*), with its tests, its specification and its KS-01 case in the same commit. Each PR is merged with a **merge commit**, not squashed.
- **The whole test run is done here once before each PR goes up,** with `bun run typecheck`. While an entry is being built, only its own tests and those near it.
- The version moves on by one a PR. The documents are synced to the v0.9 folder after each PR, through the mtime guard, never forced.
- No waiting is needed for the sake of usage.

### Rules

- **The version** goes on from `0.9.116`: PR 1 is `0.9.117`, so the build is `v0.9.123`.
- **Two rules are added,** in the commits that build them: **R53,** *a tag identifies; it never describes* (E288), beside R3; and **R54,** *Design follows its pattern, P1 to P23* (E319), under G, the interface, its text written from `ux-review-design.md` §2 and `design-review.md` §1, with P9 as E328 rewords it.
- **R23's example** becomes `R2-12/2` (E288). **R16** stands. **R41** stands, with new rows in `keys.ts`: a list's ticks (E325), a list's keys (E337). **R46** gives a module's device its commons (E330). **R22** is reworded by E270: its *no colour print* becomes the schematic's, colour being for what's physically made (*added at step 0, from the list*). **R20** stands: E340's *A2*, a second controller, isn't taken (*step 0*). **R31** gives way in one place, by E277's ruling: a breaker given its *Pan way* in Draft is put on its way in Panel by itself, and a pan's incomer in its slot, as Panel only follows Draft there (*added at step 0, from the list*). **R48** stands, and E334 takes away the one place it was bent (a part's *Edit {device}* tab).
- **R39, Check:** it gains E293's error (a supply shorted to its return through contacts alone), E294's error (a plant point on a module point that isn't a channel), E292's line (a point with no terminals), E317's warning (a kind below *Spare IO wanted*), E298's one line in place of a line a point while nothing's on a channel, and E290's (network equipment with no description can't exist, so no line). *Corrected at step 0, from the list:* also E267's warning (a door switch, an enclosure light or a generic part on a framed panel's side or top and not over the frame), E277's (a breaker on a pan's supply with no *Pan way*, one given a way on a pan it isn't fed from, a 4-pole one wired straight to a pan's lines, a pan whose lines nothing feeds or two things do) and E288's (a fixed tag that isn't a letter and a sheet-column). Nothing else.
- **R40, the new names:** *IO type*, *What kind*, *Sensor* (E319); *Sort by*, *Your order*, *Compact* (E297, E318); *Import*, *Get the template*, *Export what's here* (E300); *Put copies in*, *+ Range* (E302, E314); *Spare IO wanted* (E317); *Keep its plant*, *Delete its plant too* (E310); *Commons*, *Linked inside*, *Each its own* (E330); *Edit in Devices →* (E334); *Put a device on it…* and *+ Set* on a network's card (E321); *+ Equipment* (E324). E288's letters; E328's fly-out titles. E339 adds no button.
- **Entries turned round,** each by the one that says so: v0.5 A74 (E296, held); v0.6 E27 stands (E340's `=` pairs set roles by hand); v0.7 E28's plant classes (E288); v0.8 E348 in part: Parts' device tab (E334), the network fly-out's devices (E321); v0.9 E48 as ruled, not as built (E323); v0.9 E253's second label's start (E286); v0.9 E261 (E264); v0.9 E190 in part (E265 to E267); v0.9 E68 and E131 carried to Parts and Network (E326).
- **The file format moves where an entry needs it,** once at most in a PR: E288 (no *standard* or *overrides*, no plant classes), E298 (*Suggest*'s answers kept in the project), E317 (*Spare IO wanted*), E330 (a module device's commons), E268, E273, E277, E279, E285 and E287 (their fields). The examples and KS-01 are rebuilt; nothing older is converted or opened (R42, R43). *Ruled again 21 Dec 2026, asked at step 0:* the user carries on his QA of Level 4 on 0.9.116, and what he finds there that isn't fixed stays valid. So E277's, E288's and E301's lines for *a file from before* are the example scripts' to do, as E119's were in the fifth build, and the to-look-ats on Level 4 are tried on KS-01 and in scratch projects. E301's capitals on opening stay, for a file of this format whose tags aren't capitals (one written by hand or over MCP).
- **R45, hard:** none of the user's photographs, no maker's name, number, mark or distinctive look. The models are generic, to the sketches. A maker's trade-marked name for a kind of unit is never a name in the repo: KS-01's cases use *FCU* and the like, and the list's copy here says *FCU* where the user's notes had the trade mark (step 0).
- **No library is added.**

## 2a. Where the entries meet

- **Tags:** E288 (the letters, R53, the controller's *Prefix* box gone) first; E295 (a family up to its unit number) and E301 (capitals and hyphens) read tags as E288 leaves them. E327 also removes the *Prefix* box: done once, by E288.
- **Steps:** E289 (a pick made by hand folds a step) is the base; E329 (a done step opens on a click, *Change* gone, *Clear* an eraser, answers wrap) reworks every step's row; E319's *IO type*, E330's *Commons* and E333's equipment steps are built on it.
- **A point's set-up:** E292 (it keeps its settings with no terminals), E305 (its button closes it, *Done* at its foot), E306 (its terminals ticked), E319 (*IO type* in place of *Group* and *Form*, E313's curves), E328 (*Point: Value*), E335 (*Delete* at the foot) and E338 (the keyboard into it): one fly-out, built in that order.
- **Fly-outs:** E328's titles, E335's foot and E338's keyboard are for every fly-out at once, in `Flyout.svelte` and `Steps.svelte`, not one at a time.
- **Picking several:** E325's tick boxes come before E311 and E316 (what's ticked is edited together) and E315 (*Move to*, dragging). E337's Space ticks as E325's Ctrl does.
- **The plant list:** E325 and E337, then E297 (*Sort by*, *Your order*), E315 (dragging sets *Your order*), E318 (compact, the bar's edge), E326 (the one mark), E336 (*Show* scrolls to a row), E307 (a header folds on a click). One list.
- **The controller:** E312 (its header folds, *Controller: set-up and channels*), E327 (its page as P4, *Delete* in ···), E317 (*Spare IO wanted* beside its description; the spare figures stay on the Needs line, with their percentage), E294 and E299 (a module's points), E330 (*Commons*), E323 (*Move* icons), E298 (*Suggest*'s questions, leaving E317's spare).
- **Network:** E290 (by the item, never the tag; the description first and needed) is the base. Then E291 (switches listed), E321 (the page's card the one place, the fly-out *Set up* only), E309 (kind, then protocol), E324 (*+ Equipment ▾*), E333 (equipment's steps) and E339 (the wheel zooms the diagram). The port picker's slip (E290) is found with the user's file, `C:\Temp\eCAD\v0.9.0 Notes\QA 0.9.116 with Level 4\L4-01_20261221.ferrule`: read it there, never bring it in (it's a job's).
- **The import:** E300 (its button and its window, the template there) before E340 (what it reads and writes). A network sheet naming *A2* has those rows listed as can't be taken, as there's one controller to a panel (R20). E340's *Terminals* column is the one line's grammar (E308), so E308 comes first. *Sets* aren't imported yet (E320 settles how).
- **Duplicating:** E314 (ranges) reads E301 (capitals) and E302 (*Put copies in*), and uses E325's icons rule (P12). Until E296, a copy's description is left empty and new letters aren't asked (E314 says so).
- **Buttons:** E304's sweep is last in PR 5, after every Design change, with E331 (*New device* plain) and E322 (*New plant*'s pair once); it lists any button that's none of the three for the user, in §6.
- **The panel:** E266 (a framed backplate 106 mm smaller) before E267 (what's fixed to the frame); E277 (a breaker's way set in Draft) before E284 (covers on unused ways); E274 (the network switch) before E282 (converters, the same build); E271 to E276 and E281 to E283 to one standard of model, the sketches' look.

## 3. The order of work

| PR | Version | Entries, in order | Moves on a print |
|---|---|---|---|
| 1. Step 0 and the QA's fixes | 0.9.117 | Step 0, E289, E292, E293, E294, E299 | None |
| 2. Tags | 0.9.118 | E288, E295, E301 | Every tag of a relay, contactor, transformer, socket, earth block, button, emergency stop and quantity switch on every example's sheets, and their cross-references and labels (E288) |
| 3. Design's pattern | 0.9.119 | E313, E319, E328, E329, E335, E305, E338, E337, E325, E326, E307, E336, E312, E327, E322, E334, E323, E332 | None (Design and the Schedules window only) |
| 4. Plant in Design | 0.9.120 | E297, E302, E303, E306, E308, E310, E311, E315, E316, E318, E314, E300, E340 | None |
| 5. Controller and networks | 0.9.121 | E317, E330, E298, E290, E291, E321, E309, E324, E333, E339, E331, E304 | The network sheet's boxes, their descriptions first (E290) |
| 6. The panel | 0.9.122 | E266, E267, E268, E277, E284, E279, E285, E286, E287, E270, E269 | Every layout with a framed enclosure (E266); a breaker on a pan's ways (E277, E284); lamps, buttons and handles in colour on layouts (E270); E286's second labels on layouts; split plates (E287); the build pack's inventory (E269, E284, E286) |
| 7. The 3D models | 0.9.123 | E264, E265, E271, E272, E273, E274, E276, E281, E282, E283, E280, E275 | 3D pictures on sheets and the pack's front page, taken again |
| — | **Build v0.9.123** | | |

## 4. The work

### PR 1. Step 0 and the QA's fixes

- **Step 0.** This plan in as `docs/design-v0.9.x7.md`; the list level with the folder's (to E340, and any from E341 marked for this build); `package.json` to `0.9.117`; `CLAUDE.md` naming this build and its plan, with `kickoff-v0.9.x7.md`, `ux-review-design.md`'s screenshots and every `ref-*-not-for-repo` file among what never comes in; §1's sketches into `docs/mockups/`. Read the rules against the entries, and correct §2 if another is turned round.
- **E289.** Steps: a pick made by hand folds and moves on; *Other* holds Mark open; *Nothing to add* always. Fail first: picking a step's default today does nothing.
- **E292.** A point kept when its terminals go. Fail first: `deletePin()` twice on a two-terminal point leaves no point (seen on a copy of the user's file).
- **E293.** Check's error for a supply shorted to its return through contacts. Fail first: KS-01 with a relay's switched output wired to 0 V: no finding today.
- **E294, E299.** A module's points each their form; *Generate* forms its channels only; *Suggest* only channels; Check's error; supplies under *Its other points*. Fail first: a universal module's *Generate* with the line not emptied leaves its channels' forms (Part C, 1).

### PR 2. Tags

- **E288.** One set of letters, R53, plant's prefix typed, the controller's *Prefix* box gone, files from before renamed on opening, the 3D model picked without plant classes. Its entry says what moves; the examples are rebuilt.
- **E295.** A family up to its unit number. Fail first: `familyOf("FCU-04-N-08B-TT")` gives family *FCU* today.
- **E301.** Tags typed, pasted and imported in capitals, spaces to hyphens; a file's tags made capitals on opening, with its note; pairs that would clash left and listed.

### PR 3. Design's pattern

- **E313** first, the list E319's *Sensor* step offers. Then **E319**: R54 in `docs/rules.md`, and a point's *IO type* as `n3-io-type.png`, its colours `TypeBadge.svelte`'s.
- **E328, E329, E335, E338** in `Flyout.svelte` and `Steps.svelte`, once for every fly-out; **E305** a point's on top of them.
- **E337, E325, E326, E307, E336** on the four lists together.
- **E312, E327, E322, E334, E323**: the pages and heads.
- **E332**, Schedules as a list and a page, its list folding with the browser's icon, as `b14-schedules-*.png`. *To try:* the user judges its width.
- Interface screenshots, dark and light, of every Design view and fly-out, before and after this PR.

### PR 4. Plant in Design

- **E297** (*Sort by*, kept on the machine), **E302** (*New system…* in the step and *Put copies in*), **E303**, **E306**, **E308** (*[hide numbers]*), **E310**, **E311** and **E316** (what's ticked, edited together), **E315** (*Move to*, dragging), **E318** (compact, as its two sketches; the bar's edge kept on the machine).
- **E314**, the Duplicate window as `e314-duplicate-ranges.png`.
- **E300**, then **E340**: the import's window, its template and what it reads and writes. Make E340's case-matching fail first with *NTC 10K*.

### PR 5. Controller and networks

- **E317** (*Spare IO wanted*; the Needs line's percentages), **E330**, **E298** (*Suggest*'s four questions and its preview).
- **E290** first of Network: by the item, never the tag. Fail first: two undrawn gateways, a bus on each one's *COM A*: both drawn under one today. Then the port picker's slip, with the user's file, read where it is.
- **E291, E321, E309, E324, E333, E339.**
- **E331**, then **E304**'s sweep last: every window and fly-out's buttons; what's none of the three goes in §6 for the user.

### PR 6. The panel

- **E266, E267** (`frame-dimensions.md`'s sizes, read from the folder), **E268, E277, E284, E279, E285, E286, E287, E270, E269**, each as its entry. Print pictures diffed; KS-01's whole pack looked at as a PDF, every page.

### PR 7. The 3D models

- **E264, E265, E271, E272, E273, E274, E276, E281, E282, E283, E280, E275**, to the sketches' look, generic. **E275** last: Simulate's light on the finished models.
- 3D pictures, door shut and open, of KS-01 and CP-01, before and after.

## 4a. Checked against 0.9.116 in chat, before the build

- **E290:** in the user's file both MS/TP buses are on one converter's *COM A* while the diagram draws them under the other; `networkdraw.ts` matches a bus's `from` by tag, and `NetworkView.svelte` picks a box by its tag (`eqByTag`, `pickOf`), so two *U?* boxes light together (the user's screenshot).
- **E292** run on a copy of the user's file: deleting both of a point's terminals leaves no point (`updatePlant()` → `cleanPoints()`).
- **E293** run on a copy: a wire from 0 V to a terminal carrying CCT through a closed contact: no Check finding; Simulate finds it only running (`sim.ts`).
- **E294:** in the user's file, *Suggest* put three sensors on *24V out*.
- **E295:** `familyOf()` reads `/^([A-Za-z]+)-(\d+)-(.+)$/`.
- **E326:** `markOf()` (`checkdots.ts`) is the one mark; `DevicesView.svelte` draws a plain dot; `NetworkView.svelte` none.
- **E334:** `PartPage.svelte` has *Its device* and, with a device, *Edit {device}*.
- **E336, E337, E338** run in 0.9.116 with KS-01: *Show* leaves the list at its top; Tab passes every row (`tabindex="-1"` in all four lists); with a set-up open, Tab walks the page behind.
- **E339:** the diagram is an `svg` scaled to its card (`.picture`, `max-height: 52vh; overflow: auto`): zooming it is its width, and the card scrolls already.
- **E340 / B22:** `StartFrom.svelte` prints `read.rows.length` (the rows it can take) as *rows read*.

## 5. Built as drafted, to be judged in testing

1. **E291:** the switch's own page says which network it's on, with a ✕.
2. **E295:** the unit number is the tag's last number, letters after it included (*08B*).
3. **E332:** the schedules' groups, *Wiring*, *Points*, *Panel*, *Testing*.
4. **E319:** the plain lines' words for DI, DO and AO.
5. Each line marked *as drafted* in E264 to E288, as their entries have them.

## 6. Changed during build

*(The builder's notes, an entry at a time.)*

- **Step 0, asked of the user before the build, 21 Dec 2026.** *Files from before:* R42 stands. He carries on his QA of Level 4 on 0.9.116, and what he finds there that isn't fixed stays valid. So nothing older is opened or converted: E277's, E288's and E301's lines for *a file from before* are the example scripts' to do, and the to-look-ats on Level 4 are tried on KS-01 and in scratch projects. *E268's question* (where Check or Simulate looks for the panel's isolator, whether an MCCB as a pan's incomer counts): **it counts as the pan's incomer, nothing more.** It fills the incomer's place (E277); no isolator check is added (R39); it's never checked for a shaft, having no handle through the door; in Simulate it's a breaker, as E268 has it.
- **Step 0, the plan corrected from the list.** §2: R22 reworded by E270; R31 giving way to E277; R39's findings from E267, E277 and E288 added; R20 standing over E340's *A2*. §2a: the import's *A2*. *Until E296,* E314's copies have no description and its new letters aren't asked, as E314 says; its mock-up's *Read S as South* line waits with E296.
- **Step 0, R45.** The list's copy in the repo says *FCU* where the user's notes had a maker's trade mark for a kind of unit, and E288 no longer names the job drawing it was read from. The folder's copy takes these wordings when it's synced after PR 1.
- **PR 1, E289.** A pick sends itself up to its step (`picked()`, `stepnext.ts`), and the step folds and opens the next still to answer (`afterPick()`), so it holds for any set-up built on `Steps.svelte`. In PR 1 the plant's and the point's set-ups send theirs; the other set-ups (a device's, a module's, a channel's, a network's, a rule's) follow with E319's sweep in PR 3, as P14 makes it a rule for all. *Kept open,* as *Other* on a mark is: a prefix's and a protocol's *Other…* until something's typed, and *From the panel* on *Power* while the plant has power points to tick (it folded with them out of sight before, on a new plant). *Not picks:* what's typed or ticked beside an answer, a plant's *Information* and *In the panel*, a point's *Measures* and *Type*: *Nothing to add* ends *Information*. Letting a point's own channel go again leaves *Channel* open to pick another.
- **PR 1, E292.** A point's roles go with its terminals, as each is a terminal's role; everything else on it stays. A point whose last terminal is given to another point in *Terminals* (`updatePin()`) stays too, as the ruling has it for any route (found in the whole test run, `v04.test.ts`, which said it went). Check's line is a warning, CK-133, on a point with its form set: a point just made with *New point* has no terminals and no form yet, and its steps say what's left. *For you:* the one line (*In one line*) still drops a point left out of it, its settings with it; E292's *a point is deleted only by Delete in its set-up* could take that in too. Left as built.
- **PR 1, E293.** CK-134, on Simulate's own circuit (`shorts.ts`): every switch judged by what works it (a coil or timer at rest or made, a button pressed or not, a selector's positions, a plant's contact clicked or following), and a path counted only where they can all be closed at once. A path of plain joins, fuses and breakers alone stays CK-53's. Named by the first rail met from each end (*24V*, *0V*); one finding a line and return. None in the five fixtures.
- **PR 1, E294.** `v09x6e232.test.ts` generated CP-02's A16-7 again with the default *dry in* pattern, which before E294 kept its channels' analogue forms: it's given A16-7's own form now. A module point's *Form* is a column in its *Terminals*, on the row of its first terminal (a module's channel set-up has no *Form*). A run *Generate* makes of a power or comms form is never universal. CK-135 is the error; roles as before (the pattern's).
- **PR 1, E299.** *Named as a supply* is a voltage in its name, *24V*, *24V out*, *0V*, *+V*, *V-*, *230 V AC* (`supplyNamed()`), read in `channelTypes()`, so the listing, *Suggest*, the Channel step and Check agree. *Set by hand* is a flag on the point (`formByHand`), set from its *Terminals* or its set-up and never by *Generate*: **the format moves in PR 1 too** (117), not listed in §2.
- **PR 1, print pictures.** One sheet moved, CP-02's sheet 11: one wire's route at a junction, which changes from build to build on `main` too (rebuilt twice, its other such junction moved). Not this PR's.
- **PR 2, E288.** The letters are `designations.ts`'s one table (`FERRULE_LETTERS`), with a push button's by its head and a quantity switch's by what works it (`partLetters()`); the hyphen rule is `lettered()`, used by Renumber. The earth block is an *earth* kind of its own (E), as the entry found. A part's *Tag* box is greyed (`disabled`, as Properties greys a box that follows something else, a channel's label, a size from its device), and so is **the Table's tag column**, found in the sweep: it was a box too, and its find-and-replace's *tags* tick went with it (labels alone now, DR-86, DR-87). Check's line for a fixed tag that isn't its letters and a sheet-column is a warning, CK-136, against the part, naming the tag Renumber would give it; KS-01's sheet 6 has the case, *PL1* on a lamp, PILOT. *Files from before* are the example scripts' (step 0), so nothing is converted on opening: the five fixtures are rebuilt with the new letters, CP-02's and KS-01's notes that named tags with them, and their benchmark docs. A controller's and a module's prefix is read as A whatever a file says (`validate.ts`); a plant's letters are uppercased as before. **3D:** with C, T and K no longer read, KS-01's power supply and UPSs, typed T and drawn as drives until now, are cased as power supplies, as what gives a supply is. *Drive* is on a device's *3D model* list. *For you:* MCP's `update_element` can still write a part's tag (an automation route, not a box); Check's CK-136 says where one isn't letters and a sheet-column. Left as built.
- **PR 2, E288's examples.** The specification's, the README's and `DESIGN.md`'s example tags moved to the new letters with it (*R1-30*, *TX-2-7*, *SKT-2-27*), as did MCP's own words and code comments; `routing.ts`'s stand-in width (*K10-10*) is left, as changing it moves routes.
- **PR 2, E295.** A family is read from tags **typed** only (a plant whose tag is locked), never from one Renumber gave: read by the new rule, *SEF-3-13* would be a family *SEF-3* and *B3-13* one *B3*, where the old shape skipped them. A family whose tags end at their number (*FCU-04-N-01*) offers its next free with no letters typed (`familyBare()`); otherwise, as before, once letters are typed. No KS-01 case: it's Design's, not a drawing's; looked at on a scratch copy of KS-01 with *FCU-04-N-01-TT* to *14-TT* (*08B* among them), which offered *FCU-04-N-15-TT*.
- **PR 2, E301.** One rule, `tagForm()` (`tagform.ts`), in the ops every way goes through (`addPlant()`, `updatePlant()`, `updateElement()`, `updateGaItem()`, a network set's tags), so typed, pasted, imported and MCP's are all the same; the boxes show it as it's typed (`asTag()`, the caret kept): a plant's *Tag*, its family's *Letters*, its *Prefix*, a panel item's *Tag* and a network set's *Tags from* and rows. On opening (ST-30), plant's, parts', panel items' and network sets' tags; a terminal's number is held apart for each strip, as two strips can share one. The duplicate window types no tags until E314.
- **PR 2, print pictures.** 66 of 138 sheets moved, every one by its tags' letters (and the notes on KS-01's sheet 8 that name them, and KS-01's sheet 6's new lamp), as §3 has it; CP-02's sheet 11's junction moved again, as in PR 1.
- **Process, PR 1 and 2.** A link to the packages, made for a scratch copy of the repo, was committed with E292 by `git add -A`; CI refused it, so PR 1's history was rewritten without it before it merged, and the folder's copy of the repo now leaves such a link out (`info/exclude`). README pictures are retaken once, in PR 7, for every change the build makes, as the seventh build's were.
- **PR 3, E313.** The curves are a table of their own (`RESISTANCE_CURVES`, `model.ts`), RTDs then thermistors as the maker's lettered table has them, read into *Resistance (passive)*'s group with *Other resistance* last: names only, no curves drawn or checked (ruled 15 Dec 2026). **The format moves in PR 3 too** (119), not listed in §2. No KS-01 case: a signal's name is Design's, not a drawing's.
- **PR 3, E319.** R54 is in `rules.md` under G, P1 to P23 as the review's §2 has them. N3: a point's steps start *IO type* and *What kind* (`iotype.ts`: each type's kinds, each kind's signals, the form worked out from both), *Group* gone; *Signal* is *Sensor* for a resistance, with the curves as a list and a *Find a sensor…* box; a current or voltage's *Powered* is asked only where its signal has more than one way of being powered. The IO steps fold to one line once answered (*AI · Resistance · 10K3A1*), with *Its form, worked out:* under it. *Goes to* and *Measures* stay as they were. **Its sweep, P14,** as PR 1's E289 note promised: a pick made by hand moves a step on in a part's device set-up (its *Kind*, *Any will do*, a device; a column's chips in *What it says* only narrow, so that step stays open), a module's (*Type*, *Device*, *Outputs*), a channel's (*Signal*, *Output*), a network's (*Protocol*, *Kind*, *Port*, a setting's chips; *Other…* until typed) and a rule's (*Kind*, *Should be*, each *When* and its state, *Done*); what's typed isn't a pick.
- **PR 3, E328.** *New plant* and *Save as template* keep their titles, being things done rather than things set up; every set-up's is its kind and its name.
- **PR 3, E329.** *Clear* is an eraser icon at a done step's right, shown on the row's hover (as *Change* was a word there); a click anywhere else on the row opens it.
- **PR 3, E335 and E305.** Every set-up fly-out has the one foot (`Flyout.svelte`'s `done` and `remove`): *Done* on a plant's, a module's, a part's, the ticked parts', a channel's and a point's, as well as the three the entry names.
- **PR 3, E338.** A fly-out's keys are rows of their own in `keys.ts` (*fly-tab*, *fly-back*), as R41 has every key; Tab off its last stop goes to the page beside it, Shift+Tab as the browser does. Its key handler is on the fly-out by code, not markup, so the region takes none of its own (an a11y warning otherwise).
- **PR 3, E337.** A list's keys show in the bottom bar while it has the keyboard (Design has no other hints there). ← and → fold a group whose header the keyboard is on, as a click does (E307).
- **PR 3, E325.** In the plant list what's ticked is what's picked (its page shows them together, E311 and E316 in PR 4); in Parts the boxes are its ticks, as before, now with Ctrl and Shift too. A strip's row in Parts is never ticked (E214).
- **PR 3, E326.** A network's row counts its own steps still to set as its fly-out does (its port, and its protocol's settings with nothing in them), and network equipment shows *1* with no device, as a part does; *none yet* in a part's row is grey now, the mark saying it's left.
- **PR 3, E307.** Network's two headings, *Networks* and *Network equipment*, fold now as every list's do (R54's P3), and the two headers that are a table's row (a system's in a plant's points table, a set's on a network's page) fold on a click anywhere on them too (`foldOnClick`).
- **PR 3, E336.** *Show* scrolls only where its row is out of sight, to the middle; one in sight is left, so a click never jumps. A filter or a search that hides the row isn't cleared. *For you:* should *Show* clear one? Left as built.
- **PR 3, E312.** The controller's page shows with nothing picked too, as E67's overview did, so Controller always opens on a page.
- **PR 3, E327.** A system has an icon of its own (two plant in a dashed box). The controller's *Delete* asks first, as before; a system's still doesn't, until E310 in PR 4.
- **PR 3, E334.** The line under a part's steps says what its device sets, with *Edit in Devices →*, as a point's set-up does.
- **PR 3, E332.** The window is 1320 wide, as Supplies' 1310: with the list beside it, the tables kept the room they had. *Points*' line is all in its head; the others keep their longer words under it. *To try* (§5).
- **PR 3, print pictures.** None of PR 3's moved a sheet. CP-02's sheets 11 and 12 moved at a junction each, as in PR 1 and 2: three builds of the same code give the same stored routes, so it's a print's routing, which varies with the build's random ids.
- **PR 4, E297.** *Type* sorts by the plant's mark (the kind of plant its row draws), then its tag, plant with no mark last; *Channel* puts plant with no channel first, then by controller, slot and channel; *Your order* is the project's, as dragged (E315). The same choice again reverses it (↓), so the sort is a menu.
- **PR 4, E302.** *New system…* is one piece (`SystemPick.svelte`) in a plant's *System* step and the Duplicate window; a name that's already a system picks it.
- **PR 4, E303.** The Devices window's *Suits* filter follows the same order.
- **PR 4, E306.** For a plant's point: a module's channel keeps its terminals in its *Terminals* window. A tick isn't a pick (P14), so the step stays open while terminals are ticked; unticking frees a terminal from this point alone (`tickPointPin()`), and *+ New terminal* adds one to the plant, ticked (`addPointPin()`).
- **PR 4, E308.** A setting in the brackets that Ferrule doesn't know is left out, never read as a terminal.
- **PR 4, E310.** A system with no plant goes unasked. *Delete its plant too* takes its field plant; the panel's own (network equipment, a plant *in the panel*) stays, with no system, as it's the panel's, under *Panel*.
- **PR 4, E311.** What several share leaves out a bar's colour and distance (each bar's, asked of it); a strip's one-offs for its terminals (*Strip*, *Show strip*) are the shared panel's now, and a plant view's text and a lamp test feed's one-offs stay, as they aren't settings a part declares.
- **PR 4, E288, followed up.** Building E311 found the parts' choices still naming the old letters (*Relay (K)*, *Contactor (KM)*): now *Relay (R)*, *Contactor (C)*, *Timer (R)*, a commit of its own after E311, named for E288.
- **PR 4, E315.** A plant dropped on a row goes into that row's system and takes its place, the list then showing *Your order*; dropped on a header, it goes in at the system's end, the header lit as it's hovered. *Panel* takes no plant. A system dropped on *No system*'s header goes last. *Move up* and *Move down* went from a system's menu, as the drag does them.
- **PR 4, E316.** For the plant list; Network's equipment list picks one at a time, as before.
- **PR 4, E318.** The badges take their IO type's colours in both modes, as the sketches have them (all blue before). The width is one for every Design list (E57), 280 px at least, leaving 420 px for the page, kept on this machine; *wide* is 560 px and more (a container query on the list).
- **PR 4, E314.** One range counts at a time: a number clicked counts where nothing does, anything else is changed, and a changed part can be made the one that counts (*count it*). A new range starts as the one being edited, so *S* to *E* and *15* to *11* make the entry's second. **A group:** the ranges are built on the first plant's tag, and the others take the same changes where they have its part in that place, or count on by as much where they have another number there (*P1-13* with *P1-12* as *P1-14* gives *P1-15*); where they can't, their tag's left empty, as a taken one was. A range's count is how many tags it gives (*01 to 15 · 15*), its heading its tag up to the part that counts; the foot counts what's made. A copy's ⧉ adds the next letter its fellows haven't (*03A* gives *03C* where *03B* is there). A skipped copy keeps its ✎, to edit it to a free tag. **Kept:** *Leave their tags blank, for Renumber* (v0.4.x T8's *left blank*), as plant tagged by Renumber need it; a plant with no tag has only that. 200 copies at most at once, as before. The window is 1320 wide, its store new so an old size isn't kept.
- **PR 4, E300.** The window's button is *Import*, blue (P13), the plan's line over its table. What's taken is picked, its systems opened, and a *New plant* being set up ends, as picking another plant ends it. *Start from*'s card closes *New plant* and opens the window.
- **PR 4, E340.** **Ids, not numbers:** a terminal written in the column is its id (*1* is the terminal labelled 1), so the import sets a point's terminals itself rather than through the one line, where a whole number is a terminal's number. **The one line:** a run with any `=` sets its point's roles as written; one with none keeps the roles it had, so a line typed without them (an older one, MCP's, *To draw*'s suggestion) takes nothing away; a new point's form is guessed with its roles weighed in (*Enable: Sig=Signal Ret=Return* a powered input). *For you:* a run whose every `=` is deleted keeps its roles, cleared a role at a time in the list. Left as built. A row with a point still needs its form (DE-104), so a role is always judged against the row's own form. MCP's line takes roles too, and a refused line is reported to it as a mistake, not a fault. **The network sheet** (as drafted, either sheet): taken by *Add what's new* or *Add, and update what's there* (an address changed; a device on another network moved, where *Add* leaves it); *Make the project match* isn't offered, as taking devices off networks is the app's. A network that's there keeps its kind and protocol, the table saying where the sheet differs; a new one needs its *Kind*, or a protocol that runs on one kind, and with no protocol takes its kind's usual (BACnet/IP, Modbus RTU). A new row a network hangs off is a gateway, its ports set in the app, so a network off it is listed to pick; one that's there is matched by its tag, or by its description where it has none. *Address* is the protocol's first address field (an IP, a MAC, a unit id); one the protocol doesn't allow is set and said in amber, Check flagging it as before. A row with no tag or description names only its network. The plan is the import done on a copy, so the table and *Import* can't disagree.

## 7. What follows

- The user's QA of 0.9.116 goes on (Part A from drawing 2, then B, C and D); what it finds is logged from E341.
- **N1's review (E320):** the grid, the import's review engine, how *sets* come in, and E296's look, with mock-ups, as R54 has them. Then E296 and the rest of E320 are built.
- v0.10: Verify, v0.8's round two and the rest, as the list says.

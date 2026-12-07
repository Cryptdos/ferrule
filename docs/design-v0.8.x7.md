# Ferrule v0.8.x7: the plan for the seventh fix build of round one

Round one of v0.8 was built on 1 December 2026 (`design-v0.8.md`, build 0.8.9). Six fix builds followed, the sixth on 5 December (`design-v0.8.x6.md`, PRs 267 to 276, build 0.8.81). **This plan is the seventh:** E128 to E138, with E7 brought in from round two, raised by the user on 0.8.81 the same afternoon, ruled as raised with four questions answered, and built on the user's word.

**It's a small build:** the simplified view turned into the *Streamlined view* (E128, E129, E130), print in colour (E131), rails in colour (E132, E133), two Properties fixes (E134, E135), and the coil redrawn (E136), the break mark and a changeover's pivot (E137, E138, raised while step 1 was built), and the panel's serial (E7, ruled into this build 5 Dec 2026: E128's marker shares its footer).

**E7 and E136 move the file format** (a project's serial; a coil's tag's place): 42 to 43, then 44. A 0.8.81 project won't open in this build; the examples are rebuilt.

What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 brings it up to date.
2. `docs/enhancements-v0.8.md`: the list, 136 entries. Read E128 to E138 and E7, and the head's paragraph *The seventh fix build*, then E127 (which E128 to E130 turn round in part).
3. `docs/functional-specification.md`: what build 0.8.81 does.
4. `design-v0.8.x6.md` §6: what the sixth build decided.
5. The user's sketch of the coil (E136): a 2:1 box, 8.65 by 4.33 mm, *K99-99* inside at 2.5 mm, leads top and bottom. It doesn't come into the repo.

**Each entry names where its code is, as read at 0.8.81.** They're pointers: check them again. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan.
- **This build is E128 to E138 and E7, and nothing else.** The rest of round two isn't built, in whole or in part: E2, E4, E12, E18, E19 beyond its feed, E20, E21, E23. Nor E6, E3, E110, anything under *Looked at and left as they are*, or anything in `..\v0.9.0 Notes\`.
- **Streamlined hides only** (E127, kept): nothing is renamed on the sheet, nothing moves, no part is drawn a second way. It's one rule read where text is drawn, now with E129's tags and E130's numbers in it. A full print is never changed by E128 to E130.
- **One place for each thing.** One rule for what Streamlined hides (`symbols.ts`); one for a busbar's colour, read by *Colour check*, the colour print and the rail's name (E131 to E133); one for a rating printed from a device (E135 beside E107's); one tag and label code for every coil (E136).
- **A colour set by hand is never changed by anything automatic** (E92): E131 and E133 draw colours, they set none.
- **Nothing waits for the user.** Where `CLAUDE.md` says to stop and wait, that entry's PR is parked, the reason in §6, and the build carries on.
- **The specification moves with the code,** in the same PR, keeping IDs.
- **No professional references,** and no links to chats or sessions in the repo.

## 2a. Read against 0.8.81 before this plan

- **E7.** No serial exists: `newSerial` (`devices.ts`) is a device's (eight letters and digits), not a project's. A project's details are under *Project…* (PR-1); fields in text are `{project:…}` (AN-4). The margin under the title block is empty. *Save as…*, *Duplicate…*, a template and *Restore…* are where E7 says a serial is made anew or kept.
- **E128.** `simplifiedHides` hides a text marked `pin` (a view's terminal ids, wrapped in `pinText` in `drawView`) and every `term` text, a lamp's *LT* among them. The status row's *SIMPLIFIED* is `TitleBlock.svelte`'s `statusText`. E7's footer isn't built: the margin under the title block is empty, so the marker has its place to itself.
- **E129.** Every tag is a `tag` text; a coil's and a linked contact's are known (a contact's `links` to its coil, DR-34). A part's label is a `label` text, so "no label" is readable where the tag is drawn.
- **E130.** A wire's number is its `number` text, drawn in `Sheet.svelte`; a leg's ends are known, and a rail or block end by `isBar`.
- **E133.** In `Sheet.svelte` the busbars' colour lines are drawn before the parts, so the rail's own black line is drawn over them: the cause of the black rail with a coloured edge.
- **E132.** A rail's and block's name is drawn from its distribution (DR-52); the colour is read the same way *Colour check* reads it (`coreCss(own || dist.colour)`).
- **E135.** `ratingDevice` takes fuses and isolators only, and `deviceRatingText` a rated current only. A transformer's device has `takes`, `gives` and `ratingVa`.
- **E134.** `editor.showDevice` goes to a row in the Devices view (Design's *Devices →*); `DevicesWindow.svelte` picks a device into Properties through `editor.designPick`. Draft's and Layout's Properties name no device today.
- **E136.** The coil's box is 3.2 by 2.2 units, its tag, cross-reference and label one block (`tagAndLabel`) left of it. 8.65 by 4.33 mm is 4.68 by 2.34 units: inside the 4 units from terminal to terminal, with 0.83 of lead each end, so *A2* moves down a little to clear the box. A label block's drag is `labelAt`; the tag's is new.
- **What moves on a print.** Step 1: nothing full (its streamlined pictures against the full ones). Step 2: the footer, on every sheet. Step 3: every break and the words beside it, every changeover. Step 4: every rail and block name on a coloured conductor, on every fixture. Step 5: nothing (colour is a new print; black and white is today's). Step 6: T1-62 (KS-01 sheet 1), and any transformer or power supply on the fixtures with a rated device. Step 7: every coil, and what's beside it.

## 3. The order of work

| Step | PR | Entries | What may move on a full print |
|---|---|---|---|
| 0 | docs | The list, this plan, `CLAUDE.md` | Nothing |
| 1 | Streamlined | E128, E129, E130 | Nothing (streamlined prints: text gone, nothing else moved; the marker added) |
| 2 | The serial | E7 | The footer on every sheet; the format moves on |
| 3 | Breaks and pivots | E137, E138 | Every break and the words beside it; every changeover |
| 4 | Rails in colour | E133, E132 | Rail and block names on coloured conductors |
| 5 | Colour print | E131 | Nothing |
| 6 | Device | E134, E135 | Transformers and power supplies with rated devices |
| 7 | The coil | E136 | Every coil; the format moves on |
| 8 | The build | | Fixtures rebuilt, published, checked; the QA list |

Each PR moves the version on by one (step 0 is 0.8.82). Before each PR of steps 1 to 7, print pictures of every sheet of the five fixtures, before and after; only the table's column may move. Steps 1, 2, 5 and 6 are interface steps: drive them with puppeteer.

## 4. The steps

**Step 0.** The list (E128 to E136, its head), this plan, `CLAUDE.md` for x7.

**Step 1.** E128: the name in the switch, the print question and the statements; `pin` texts and *LT* kept; *SIMPLIFIED* out of the status; *Streamlined view* in the margin below the title block on a streamlined print. E129: `tag` texts hidden but a coil's and a coil-worked contact's, and a part's with no label. E130: a wire's number hidden on a leg with an end on a busbar. Tests for each; KS-01's streamlined pictures looked at.

**Step 2.** E7: a project's serial, made once at random, kept in the file (format 43), shown under *Project…*, a field in text, and printed in the footer of every sheet, after E128's marker on a streamlined print.

**Step 3.** E137: the break line in `zig`/`zag`'s place, one piece of code; Power's break on the left, Controls' on the right; the words aligned to it. E138: the pivot circle on every changeover.

**Step 4.** E133 first: a busbar's colour drawn over it in *Colour check*, as a wire's is. Then E132: the code after the number in a busbar's name, hidden in Streamlined.

**Step 5.** E131: the print question takes *Black & white* or *Colour*; the print and PDF routes take `colour=1`; the sheet draws wires and busbars in their colours, black where none, with no hatching.

**Step 6.** E134: *Go to device* wherever Properties names a part's or plant's device. E135: a transformer's or power supply's rating from its device, its *Rating* box greyed.

**Step 7.** E136: the coil's box and tag; the tag's own drag in the file (format 43); every fixture rebuilt and looked at, coil by coil, for labels against neighbours.

**Step 8.** Rebuild the five fixtures; each opens, prints every sheet and gives Check's listed findings. Run the publish job; check CP-01, DB-01, CP-02 and KS-01 add and open in the built exe. Write `qa-v0.8.<n>.md` in the folder: consolidated, as `qa-v0.8.81.md` is, with this build's checks folded in where they're tested and what 0.8.81's list still holds kept. Push-notify the user with the release's link, and stop.

## 5. Built as drafted, to be judged in testing

- **E128:** *Streamlined view | S/N …* on one line, the marker first.
- **E129:** a part with no label keeps its tag.
- **E130:** a drop onto a block counts as one onto a rail.
- **E131:** *Black & white* first; no hatching on a colour print.
- **E134:** *Go to device* opens the device in *Devices…*; *Devices →* stays.
- **E135:** a power supply's rating from its device as well as a transformer's.
- **E136:** where *A1* and *A2* sit; a timer's function box beside the wider coil.
- **E137:** where the preferred edge has terminals, the break goes on the other free edge.

## 6. Changed during build

*(Written as it's built: the step, the PR, and what was decided.)*

- **Step 0, PR 277.** The list, this plan and `CLAUDE.md`. While step 1 was built the user brought E7 in from round two (its footer is the line E128's marker shares), ruled that a part with no label loses its tag too (E129, which had kept it as *my call*), and raised E137 and E138: each is in the list, and this plan's steps are renumbered for E7 (step 2) and E137 with E138 (step 3).
- **Step 1, PR 278 (E128, E129, E130).** *Streamlined* is the name everywhere, the code's included (`streamlinedHides`, `editor.streamlined`, `?streamlined=1`), so it isn't *simplified* in one place and *Streamlined* in another; README's picture is renamed with it and retaken. **A terminal keeps its tag** (decided in build, not in the entry as first written): a terminal's tag is its number in the block, which E127 kept as *a terminal strip's numbers* and is what's wired; hiding it left CP-02's X3 blank. **A module view's title row stays:** it's drawn as the module's tag, but it's its name (type, maker, controller). E130 hides a number on a leg with an end on a rail or block, by `onBusbar`, the test the wire's text already uses; a leg between a rail's tee and a part prints as before, as its end is the tee. The marker is *Streamlined view* alone until step 2 gives it E7's serial. Checked: every full print as 0.8.81's (108 the same); streamlined, 79 sheets lose text and nothing is drawn but the footer.

- **Step 2, PR 279 (E7).** The serial is `project.serialNo`, beside the other details, so `{project:serialNo}` is a field with no new code (AN-4) and *Field…* offers it. It's made in `newProject`; `updateProjectInfo` never sets it. *Save as…*, *Duplicate…* and an example added from the list give the copy a new one (`Storage.add`'s `copy`); an upload, *Rename…* and a restore keep it, as E7 rules. A project made from a template: there's no such thing at 0.8.81 (Draft's and Design's templates are parts, put into a project), so nothing to do. **The five fixtures have fixed serials** (`100-2026-001` to `-005`), so their prints are the same build to build; one added from the project list gets its own. In *Project…* it's greyed after *Drawing ref.*, as E7's picture has it. Format 43. Checked: every sheet of the five gains the footer and nothing else moves (108 sheets); DXF takes it with the frame, as it walks the drawn sheet.

- **Step 3, PR 280 (E137, E138).** `breakLine` (`symbols.ts`) draws every break from four points along its edge and out from it, mirrored by side; it runs 0.5 past each end. *POWER BY OTHERS* and *POWER ON …* take the left, then the right, bottom, top, whichever is free first; *CONTROLS ON …* the right first. Words sit 1.2 off the edge, clear of the notch. The pivot is an open circle 0.15 units across its radius (about 0.55 mm across) at the arm's root, on a contact's changeover (relay, timer, contactor) and a selector's changeover pole, two-way and three-way. **From here, at the user's word (5 Dec 2026), no full print sets:** tests and typecheck before each PR, and steps 4 to 7 go as one PR, to keep these small fixes quick; the user runs a full QA sweep on the build.

- **Steps 4 to 7, PRs 281 and 282 (E133, E132, E131, E134, E135, E136), one step at the user's word.** PR 281 merged the code as it was paused on 5 Dec: the rebased branch's push was refused and the helper didn't say, so PR 282 brings the rest (statements, these notes, the ticks, the version, `CLAUDE.md`'s checking rules, and E132's code moved above the rail). Paused 5 Dec at the user's word (credit), resumed 7 Dec. **E133:** the busbars' colour is drawn after the parts in `Sheet.svelte`, with the junction dots drawn again on top, so a rail is its colour edged as a wire is. **E132:** the code is `GeometryText.barColour` (its own colour, else its distribution's), printed small after the number, `(24V) 3 Rd` and `3 Rd (24V)`, marked `colourCode` so the Streamlined view hides it. **E131:** the print question is two two-way choices then *Print* or *Export*; colour is the sheet's colour layer (`colourPrint`) without *Colour check*'s hatching; `colour=1` on the print and PDF routes. **E134:** `editor.goToDevice` switches to Design, opens *Devices…* and picks the device; the button is in Draft's Properties (a part's own device or a plant view's plant's), Layout's, Design's plant Properties and Controller Properties (a module's). **E135:** there's no power supply part in Draft (a power supply is plant), so only the transformer takes its rating from its device: `transformerRatingText`, *400/24V 50VA*, or *60VA* with no volts; its typed Rating is hidden as a breaker's is. **E136:** `coilBox` draws every coil; *A1* and *A2* keep their places and clear the box; the label goes left of the box with the cross-reference under it; a timer's function box sits against the coil's left edge. **My call:** a tag inside its box is pulled out with Shift+drag (a plain drag on the box moves the coil); once out, a plain drag moves it. *Label back to its place* resets it too. The contact table follows the wider body by itself. Format 44. **E132, changed in build:** the code first went after the number, `(24V) 3 Rd`, but a rail's name sits in the margin, so the longer name ran onto the frame's border on KS-01; it now prints just above the rail inside each end, as a wire's colour sits on its wire, and the name is as it was. **Known clashes on KS-01 sheet 1, left for QA** (fixture layout, not code): K1-52's label *FAULT* runs into wires 1-52 and 3, and its contact table crowds K1-57, both from the wider coil; T1-62's rating, now printed from its device, sits on fused terminal 1-67's number. Other examples' coils moved as planned and weren't looked at, by the checking rule below. **Checking, ruled 5 and 7 Dec 2026 and written into `CLAUDE.md`:** every PR diffs every sheet of all five examples, and only KS-01's pictures (and any other sheet that moved unplanned) are looked at; interface screenshots only for the entry being built, and one sweep of every interface entry at the end of a build.

## 7. After this build

The user tests it. More fixes need the user's word and a plan of their own. Round two (E2, E4, E12, E18, E19, E20, E21, E23) still has no plan, and its stops stand (`design-v0.8.md` §7). Verify (E6) is v0.9's.

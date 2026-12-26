# Ferrule v0.9: the list

*Started 15 Dec 2026, by your ruling the same day: what followed from reading 0.8.243's build pack as a panel builder would is a version, not a fix build. v0.8 is closed at 0.8.243. What was slated for v0.9 (Verify above all) and v0.8's round two are v0.10's (`..\v0.10.0 Notes\ideas.md`).*

**How this list works:**

- An entry says what's wanted, thinly: where its code is (as read at the build it was found on: pointers to check, not a design), what you said, what's ruled, and what to look at once built. Where an entry and its plan disagree, the entry wins and the plan is corrected. Where an entry and its mock-up disagree, the entry wins: mock-ups are rough concepts.
- Entries are numbered from E1 for v0.9. An entry of an earlier version is named with it: *v0.8 E383*.
- An entry is ticked `- [x]` with *Built: PR n.* after its title, in the PR that builds it.
- Nothing is built that isn't an entry here.
- **The entries of v0.9's first eight builds, E1 to E344, are in the archive,** `enhancements-built.md` beside this file (`docs/enhancements-v0.9-built.md` in the repo), word for word (moved 23 Dec 2026, E381). Its three still open, E35, E296 and E320, are here. **Search the archive with this list whenever a change touches earlier work.**
- **v0.9's builds:** the first eight, E1 to E344, in the archive (v0.9.13 to v0.9.123); the ninth, E345 to E379 with E35, below (v0.9.128); the tenth, E380 to E396 with E35 (the QA of 0.9.128); the eleventh, E397 to E413 (V2, the terminals); the twelfth, E414 to E425 with E296 and E320 (N11 and N1); the thirteenth, E414 and E415 with E427 to E429 (v0.9.145); the fourteenth, E430 to E487 (the QA of 0.9.145, `design-v0.9.x13.md`).

## Open from earlier builds

*E35, E296 and E320, kept here when E1 to E344 went to the archive (23 Dec 2026, E381). E35 is carried into the tenth build as it was marked; E296 and E320 are ruled and are the twelfth build's.*

- [x] **E35. The *Mounting* list closes on a click beside it.** *Built: PR 572.* *Fix. Layout. E3. The *Mounting* list in a part's Properties (`GaProps.svelte`), a native `<select>`, which a browser closes on any click outside it: so the click is being kept from it (a canvas or window handler taking the pointer, or the built app's web view), to be found. v0.8 E361's case (parked: not made to fail in Chrome). Raised 15 Dec 2026 in chat, on build 0.9.13.*

  **What's wanted.** Clicking off the *Mounting* list closes it.

  **To look at once built.** KS-01: a backplate part's *Mounting* opened, then a click on the canvas and one elsewhere in Properties.

  *Marked 22 Dec 2026, 23:31, for the ninth build, as a fix: no ruling needed. If it can't be made to fail in Chrome, it's tried in the built app's web view, where you saw it, before it's parked again with what was tried.*
  - **Carried into the tenth build (23 Dec 2026):** parked again in the ninth (its plan's §6: the pick couldn't be made from a script, so the list was never opened, and the built app's web view can't be run in the build's session). *As drafted:* the list opened by setting the pick through the editor, not a pointer, then a click beside it, in Chrome. If it still can't be made to fail, it stays parked with what was tried, and the build's QA document asks you to try it in the built app.

- [x] **E296. A copy's description is worked out from its tag.** *Built: PR 580.* *Feature (X2), reversing v0.5 A74 (a copy's description left empty). The plant set-up (`PlantSetUp.svelte`: *Tag* before *Description*), `DuplicateDialog.svelte`, `importpoints.ts`, a pattern per tag shape and its words in the project (`model.ts`), `validate.ts`.* *Your note:* a copy's description wasn't copied. With 39 sensors that's 39 descriptions typed by hand, differing only by what's already in the tag.
  - **Ruled 21 Dec 2026: a description follows its tag,** from a pattern Ferrule learns from the first description you type, with nothing to set up first.
    - **The tag comes first** in the set-up, then the description.
    - **The pattern is kept for each tag shape** (its family and its ending), so every *FCU-04-N-…-TT* shares one, and *EF-04-N-001* and *EF-04-N-001-TT* have one each.
    - **A part of the tag found word for word in the description is linked to it by value:** *FCU Supply Air Temperature, Level 04, North, Unit 02* links *FCU*, *04* and *02*. A part that stands for a word (*N* for *North*, *TT* for *Temperature*) is linked by meaning, its words kept by the part's place in the tag, so *N* third means *North* without meaning it everywhere.
    - **A new code asks once:** a copy with *S* shows *South?* as a gap; filled in once (*Read S as South from now on?*), it's known from then on.
    - **A generated description shows in grey** until it's kept. Typed over, it's yours, and the pattern leaves it alone. Skipped altogether, the description is plain text and a copy keeps it as typed.
    - **A tag with fewer parts than its pattern needs** leaves the gap blank and is marked for you to type it.
    - **Changing the pattern updates every description it made,** never one you typed. Renaming a tag fills its description again. Each is one undo.
    - **Import:** a row with no description takes the pattern's; one with a description keeps the file's.
  - **The file:** each plant keeps its finished description as text, as now, plus a flag saying whether it follows its tag; each tag shape its pattern (a hundred or two bytes) and each learnt word (some 25). So nothing else that reads a description changes.
  - **Ruled 21 Dec 2026: how it looks goes to N1's review (E320), with mock-ups:** the tag's parts as chips, dropped onto the words they drive, a click on a linked word to switch it between value and meaning or unlink it, and a whole system's descriptions filled from one. *Mock-up from chat:* the set-up with a copy and a word taught.
  - *To look at once built:* *FCU-04-N-02-TT* described once, thirteen copies described by themselves; *FCU-04-S-09A-TT* asking *South?* once.
  - **Held for N1's review (E320), 21 Dec 2026, planning the eighth build:** its interface is that review's to design, so it's built with it. Until then a copy's description stays as v0.5 A74 has it.
  - **Ruled 23 Dec 2026, 18:56, on N1's board 5 (`n1-5-description-from-tag.png`, a rough concept): its look, in the plant's fly-out,** in its *Description* section after *Tag* (as this entry orders the set-up; P20): the tag's parts as chips, each linked to the words it drives; the words linked by value (a solid underline: *09A*, *2*) or by meaning (dotted: *TT* is *supply air temperature*); a link's switch (*By its value*, *By its meaning*, *Unlink*); a new code's question (*S is new here*: *Read S as South from now on*); and its pattern (*Fan coil [unit] supply air temperature, level [level] [side]*), with *Edit the pattern*.
  - **Your question (18:55), ruled 18:56:** descriptions the pattern made update by themselves on every plant of the same tag shape, as above. Descriptions typed by hand that fit the pattern are never changed unasked: a line in the section offers it (*3 plant of this shape were typed by hand: Fill them from it?*), in place of the board's *Fill the system's 9 from it*, and no pop-up. In the list and the grid (E419), grey italic is worked out and not yet kept. **The twelfth build's,** with E419.

- [x] **E320. N1: Design's data as a table, and an import that carries everything.** *Built: PR 581.* *Review, after E319, with mock-ups. `importpoints.ts` (System, Tag, Description, Point, Form, Signal, Type: it makes no terminals and sets *Form* and *Signal* only), `PlantList.svelte`, `StartFrom.svelte`, the network's set-up (`NetworkView.svelte`, `network.ts`).* *Your words:* the set-up took a fair while, all of it data entry in a very non-standard way. It isn't drafting time, so it earns nothing: it's only worth doing if it saves drafting time and errors, simple, easy and effective, or plant is a massive interference point. Either make the entry standard (cells, as in Excel) or make the import top-notch and let Excel, and takeoff software's CSV, make the data. Networks the same.
  - **Earmarked 21 Dec 2026, for a design review with mock-ups, as one piece of work:**
    - **Plant and networks as raw data:** a grid, cellular as a spreadsheet is, with drop-downs filtered by field; one row a point, systems kept as groups; typed in and pasted into from Excel. E318's wide compact list and the grid become one thing.
    - **Import, export and templates,** and **a review engine**: each row to take, keep or skip, with defaults and bulk actions; each shown as *Add*, *Change*, *Same* or *Problem*; a renamed row found as a rename; all of it one undo.
  - **F3, folded in (ruled 21 Dec 2026).** *Your notes:* step 3 came in as *Other resistance* with nothing in step 4; *Sig* and *Ret* weren't set; *NTC 10k* and *NTC 10K* didn't match; no terminals came in. *As found:* the import matches a signal's text exactly; where your sensor's point was *Signal* and the CSV's *Value*, it added *Value* beside it, with no terminals. *As suggested:* text matched in any case and stored in Ferrule's spelling; a signal that's only ever one kind of sensor sets it (an NTC is always passive), in the import and in a point's step 4 where one choice picks itself; and where a plant's only point would get a second, the preview says so plainly.
  - **The *Terminals* column (ruled 21 Dec 2026),** in the one line's grammar (E308), so Ferrule already speaks it:
    - Each row is one point, so the column holds that point's part of the line, with no *Name:* and no `|`: `Sig=Signal Ret=Return`.
    - **A role is set as a pair, `terminal=role`,** your idea, so nothing is guessed and v0.6 E27 (roles set by hand, never guessed) stands. `=` rather than `:` or `|`, which the line already uses for a point's name and the next point. Role words are single words, in any case: *Signal*, *Return*, *Common*, *NO*, *NC*, *Input*, *Line*, *Neutral*, *Earth*, *+V*, *0V*, *In*, *Out*. A terminal with no `=` gets no role. A role that doesn't suit the point's form is flagged in the review, and the one-line box refuses it, saying why.
    - **The one line writes the roles too,** so a line copied from one fan to the next carries them, as well as its terminals.
    - **No numbers:** a plant's terminals are numbered in order, which is all plant needs; controllers keep *Generate* and *Auto number*. `Sig(3)=Signal` was noted for a number, if ever wanted; not now.
    - The points schedule's export writes the same column, so a file goes out to Excel and back.
    - Ferrule writes spaces between terminals; a comma in a CSV cell needs quotes, which Excel adds itself.
  - **The template (ruled 21 Dec 2026),** from the Import window (E300):
    - Three example rows at its top, a sensor, a command and a contact, their tags starting `#`: a row whose tag starts `#` is always skipped, and the review says so (*3 example rows skipped*). Made-up tags, never a job's.
    - A *Notes* column, filled only on the example rows, beside the example in Excel. The import reads columns by heading, so it's ignored.
    - The rest is taught by the review: each row's terminals as read (*Sig → Signal*), anything it can't read in red with the fix beside it (*NO doesn't suit an analogue output: use Signal or Return*), and a help dot on the column listing every role word.
  - **E296's pattern, how it looks:** the tag's parts as chips, linked to words by value or meaning, dropped onto the word they drive, a click to switch or unlink, a system's descriptions filled from one.
  - **N7, networks, folded in (ruled 21 Dec 2026).** *Your note:* networks need an import as well; there are established ways of setting this up (cellular sheet data), to be preferred when working with data alone. *Your words:* the import is for the hierarchy, the IPs and the standard, frequent network data; anything niche or out of the usual is set in the app.
    - One row a device on a network: *Network*, *Kind*, *Protocol*, *Parent*, *Tag*, *Description*, *Address*.
    - ***Parent*** (*Under* at first; your word, the standard one) names the device a network hangs off: a row of the same sheet, by its description or tag (Bus 1's parent is Gateway 1, itself a row on LAN 1), or the controller.
    - **The controller is *A1*** (the second *A2*, and so on): only in an import sheet, as a shorthand that needs nothing known of the panel, so whoever designs the networks needn't be the panel's designer. On the drawings it's still its tag (*A6-12*). *Controller 1* was floated, as *A1* could read as the *A* on sheet 1; *A1* chosen.
    - **A sheet that names a controller the project hasn't got adds it,** empty, with no modules, and the review says so first: *Adds A1, which LAN 1 hangs off*. *Your words:* naming one on a network sheet says you need one. (Holding the reference until one was made was floated, and dropped as more to look after.)
    - *Network*, *Kind*, *Protocol* and *Parent* need filling only on a network's first row.
    - **No port column:** it's seldom known in advance. Where the parent has one free port of the right kind it's set; otherwise the review lists it, to pick in the app.
    - Baud rate, parity and the like aren't imported: set in the app, as now.
    - It matches by the item (E290), and network equipment always has a description (E290). It uses the plant import's review, template button and export.
    - *To settle in the review:* how *sets* come in, many field devices with no plant each.
  - **Ruled 21 Dec 2026, from the UX review (B22):** the import's count line reads *6 rows: 4 to take, 2 can't be taken* (it says *4 rows read, 2 that can't be taken* for six: the four are those it can take, `StartFrom.svelte`), the plan after it as now; and *a analogue* becomes *an analogue* (the QA pack's Part C, 7). Built by E340.
  - **Split 21 Dec 2026, on your word (option 1):** what's ruled and can be built now is **E340**, in the eighth build: F3, the *Terminals* column and its `=` roles, the template, the count line, and the network sheet without sets. **What stays here, for N1's review with mock-ups, before the build after:** the grid (cellular, drop-downs filtered by field, one row a point, the compact list's wide form); the review engine (take, keep or skip each row, defaults and bulk actions, *Add*, *Change*, *Same*, *Problem*, renames found, one undo); how *sets* come in; and E296's look. With whatever the QA of 0.9.116 brings up from E341.
  - **Ruled 22 Dec 2026, 20:11, on the review's mock-ups: the grid is a view of its own, led by the data, for configuration and setting up,** with easy copy and paste, import and export; the list and its pages stay for everything else. **The import marries a points list spreadsheet's cells up to Ferrule's,** however the list is laid out: its columns matched to Ferrule's fields, its values to Ferrule's words. **Ruled 20:21: the matching is done each time,** nothing kept between imports, so the data is always reviewed. *As drafted:* Ferrule suggests each column's match from its heading, for you to confirm. *Mock-ups:* the canvas *Ferrule mock-ups: N1, Design's data*, seven boards (pictures in `mockups\n1-review\`), each with its own calls still to rule; the seventh, at your ask (20:42), a matrix-style points list as an example, a row a plant and a column a point.
  - **Ruled 22 Dec 2026, 20:57: no matrix sheets.** *Your words:* you don't think you'd use a matrix points list, as it doesn't hold all of each point's information. Board 7 stays on the canvas as the example it was.
  - **Ruled 23 Dec 2026, 18:20 to 18:57, board by board** (QA 0.9.128's N1 section; the boards in `mockups\n1-review\`): board 1 as redrawn (`n1-1b-plant-grid.png`) and boards 2, 4 and 6 as drawn, with the day's notes; board 3 as Duplicate ×n; board 5 as E296's look; board 7 struck (22 Dec, 20:57). **Built as E419 to E423 in the twelfth build;** this entry is ticked with the last of them. The boards are rough concepts: where one and an entry differ, the entry wins.

## For the next build

*Logged 22 Dec 2026, on your word in chat while PR 7 was being built, with your photos of panels as you saw them that day (kept out of the repo). **Ruled** is your word; **as drafted** is Claude's, to strike or change.*

- [x] **E345. A device's label, one, on the trunking above it, as an annotation of its words.** *Built: PR 568.* *Tweak, over v0.9 E253 and E286. `devicelabels.ts` (`labelsEach()`: two a device, one on it and one beside it, or one with *Second label* at *None*; `secondLabels()`, drawn on a run's lid or on the backplate), the Panel window's *Second label*, SC-18, LA-117.* *Your words:* device labels are more of a suggestion: you've always seen one label, mounted on the trunking; sometimes one on the part, and rarely, on occasion, one on the backplate. For the 3D and the drawings, just show it on the trunking. Then: a label is basically an annotation on the panel of what's on it; supporting labels as such becomes difficult, making sure what's on one matches what's available as a label.
  - **Ruled 22 Dec 2026: one a device, on the trunking above it,** drawn there in 3D and on layouts. The label on the part goes, and *Second label*'s backplate choice with it; the inventory counts one each.
  - *As drafted:* an annotation of its words, never matched to a stock item: Schedules' *Device labels* still lists each to print, and one with no trunking above it is still said there, for the builder's judgement. A door device's on its back stays.
  - **Ruled 22 Dec 2026, 19:55, on 0.9.123's Panel window: labels on the trunking are the only way supported,** so *Second label* is redundant and goes from the Panel window altogether: with one place left there's nothing to choose. *Your words:* labels on trunking is the only substantially common method you've seen; a small panel with labels on its relays was very cluttered, and a relay that burnt out and was replaced was no longer labelled.
  - **Ruled 22 Dec 2026, 19:58: with no trunking above it, a device's label goes on the surface it's fixed to, above it:** the backplate, or for a door device (a lamp, a button and the like) the inside of the door, beside its back. This replaces the two lines drafted above: a label with no trunking isn't left to the builder, and a door device's isn't on its back. *Your words:* you've never seen door devices labelled; if they were, there's plenty of space on the door, which usually isn't as cluttered as the backplate.
  - *To look at once built:* KS-01's backplates in 3D and on their layouts; *Device labels* and the inventory's count; no *Second label* in the Panel window.

- [x] **E346. Initials at the end of each step of the build pack.** *Built: PR 568.* *Tweak, over v0.9 E252 and E256. `PackPrint.svelte` (each step's *Tick when done*), `buildpack.ts`, LA-75.* *Your question, 22 Dec 2026, 21:41,* while ruling Verify's V2 (`..\v0.10.0 Notes\verify.md`): do we have initials and a sign-off on the build pack? *As built:* the sign-off, on its last page (*Built by* and *Checked by*, each a name, a signature and a date: E256); tick boxes on its rows and on each step's *Tick when done* list (E252); no initials anywhere.
  - **Ruled 22 Dec 2026, 21:51: ticks as they are; initials for the end only; no date on every step, only on completion.** *Read by Claude as:* one *Initials* box beside each step's *Tick when done* list, where the work changes hands, and no date there; the last page's *Built by* and *Checked by*, with their dates, as now.
  - The wiring pack (v0.10) follows it, as it's laid out as the build pack is (20 Dec).
  - *To look at once built:* KS-01's pack: an *Initials* box beside each *Tick when done*, none on the rows, and its last page as it was.

## From the QA of 0.9.123

*Logged 22 Dec 2026, 23:50, on your word, from your QA of 0.9.123 (your notes in chat, 19:44 to 23:33, with your pictures and files), looked into in `qa-v0.9.123-findings.md` (its F, X, T and N numbers are named in each entry) and ruled one by one in chat the same evening. **Ruled** is your word; **as drafted** is Claude's, to strike or change; a fix you didn't rule on by itself is logged as suggested, as drafted. Pointers are as read at 0.9.123 (the `v0.9.123` tag). X9 is folded into E376, F18 into E379 and N14's ruling into E378; X6 and X10 are as built, and N11, a UX review of the rest of the app, follows N1's review (E320). All are for the ninth build, with E35, E345, E346 and your rulings of 22 Dec on E269, E276, E279, E284, E292, E301, E304, E321 and E336. Where a fix is to find with your file, it's `QA 0.9.116 with Level 4\L4-01_20261221.ferrule`, as you last saved it on 0.9.123, read where it is and never brought in.*

- [x] **E347. The 3D view's lights built once, so turning one on doesn't stall.** *Built: PR 565.* *Fix (F9). `scene3d.ts` (an enclosure light switched by showing and hiding it: `l.on.visible`); three.js builds every material's shader again when the number of lights shining changes, and the point light's shadow needs its own.* *Your notes:* a wait the first time Simulate's turned on, and a freeze the first time a breaker's turned off; related to lighting?
  - *As found, most likely yes:* the graphics driver keeps what it built, which is why it's only the first time. The breaker's freeze fits if that breaker takes out a lit enclosure light; if it doesn't, it's to find at build, with your file.
  - *As drafted:* the light stays in the scene with its brightness at nothing, never hidden, so the count never changes, and its shaders are built once, as the 3D view opens and before it's seen.
  - *To look at once built:* the built app, fresh: KS-01 in Simulate, turned on, then the enclosure light's breaker off and on: no wait, no freeze; your file's breaker the same.

- [x] **E348. Only what gives light glows: a breaker's window changes colour unlit.** *Built: PR 565.* *Fix (F10). `breakerModel()` (`partmodels.ts`: the window coloured by `glow: "closed"`, the glow that lights a lamp), an isolator's red flag the same, `states3d.ts`.* *Your note:* in the off position the red strip glows bright red; it's misleading, as that part doesn't light.
  - *As found:* the window's red while the breaker's on and green while it's off, as an MCB's is, and it lights as well: a side effect, not meant to show state better.
  - *As drafted:* the colour changes with no light. Only what really gives light glows: lamps, a relay's LED, screens and displays, and the enclosure light.
  - *To look at once built:* KS-01 in Simulate: a breaker and an isolator off and on, their windows changing colour unlit; a lamp still lit.

- [x] **E349. A flagged relay moves its lever and leaves its LED dark.** *Built: PR 565.* *Fix (F11). `states3d.ts` (`case "coil"`: flagged or energised, the same two states), `relayModel()` (`partmodels.ts`: its LED; its red lever never moves).* *Your note:* the light looks like it's been worked electrically.
  - *As drafted:* flagged, its lever moves to manual and the LED stays dark; the LED lights only while the coil is energised.
  - *To look at once built:* KS-01 in Simulate: a relay flagged, its lever over and its LED dark; then energised, its LED lit.

- [x] **E350. *Names* on Simulate's bar while it shows the panel.** *Built: PR 565.* *Fix (F12). `EditorView.svelte` (*Names*, v0.8 E381, offered while `bench === "ga"` only; Simulate's panel is another bench).*
  - *As drafted:* on Simulate's bar too, while it's showing the panel, doing there what it does in Panel and kept as Panel's is.
  - *To look at once built:* KS-01's panel in Simulate, *Names* on and off.

- [x] **E351. Check warns of a part through an internal wall.** *Built: PR 565.* *Fix (F13). Check's depth test (`depthClashes()`, `ga.ts`: a wall's parts set against the backplate's and the door's, a door's against the backplate's).* *Your picture:* the enclosure light runs through the inside wall; does Check catch it?
  - *As found: no.* Nothing sets a part against an internal wall's own sheet, or one wall's parts against another's.
  - *As drafted:* Check warns of a part that crosses an internal wall's sheet: *the enclosure light on the top crosses internal wall C1:C2* (R39: asked for here).
  - *To look at once built:* KS-01's enclosure light moved through an internal wall, one warning naming both; moved clear, none.

- [x] **E352. A wire laid straight onto a lamp's test terminal stays straight.** *Built: PR 565.* *Fix (F14). The test terminal's `dir` (`symbols.ts`: it faces right), `refitManual()` (`wires.ts`; `ops.ts` the same: a route made by hand kept only while it has three points or more).* *Your pictures:* from the rail, the wire leaves the junction, goes right and round, and comes back into *LT* from the right; dragged straight down, it goes back round.
  - *As found, two things:* the router always takes a wire away from the test terminal to the right, even from straight above; and straight down is two points, so it's handed back to the router, which goes round again.
  - *As drafted:* a straight wire you've laid is kept straight while its ends stay in line; and the router lets a wire into the test terminal's dot from above or below when nothing's in the way, as it lets a terminal strip's.
  - *To look at once built:* KS-01: a lamp's *LT* fed from the rail above, routed, then laid straight by hand; the lamp moved sideways and back.

- [x] **E353. The controller's settings show on its page.** *Built: PR 565.* *Fix (F15). `ControllerProps.svelte` (*Description*, *Spare IO wanted* and *Module views*, put under the page's head by E312 and E327), `ControllerView.svelte`.* *Your picture:* the controller's page, *Controller: set-up and channels* picked, and no settings to be seen: its head, then the modules' cards, nothing between.
  - *As found:* to find at build, with your file.
  - *As drafted:* its settings in place under its head, as E312 and E327 have them, whatever was picked before.
  - *To look at once built:* your file's controller page and KS-01's, their settings there.

- [x] **E354. The 3D view drawn again at once, after a new size or a fold.** *Built: PR 565.* *Fix (F16). `scene3d.ts` (`size()`, from a `ResizeObserver`: `renderer.setSize()` clears the picture, drawn again on the next frame marked `dirty`), `Modal.svelte` (a folded window's body taken out: `{#if !min}`), `Panel3dWindow.svelte` (the scene started once, `onMount`, on the first box).* *Your notes:* 19:53, the 3D view sometimes doesn't draw the panel while its window's dragged to a new size; 20:21, folded away and opened again, it stays blank until it's closed and opened afresh.
  - *As found:* opened again, the window's body is made afresh with a new, empty box, but the scene goes on drawing into the old one; and any change of size clears the picture until the next frame, so a blank frame shows each time, every frame while it's dragged.
  - *As drafted:* the picture drawn again in the same step as its size changes; and the scene moves its picture into the new box when one's made, or a folded window keeps its body, hidden.
  - *To look at once built:* KS-01's 3D window dragged to new sizes, folded away and opened again: never blank.

- [x] **E355. *By Renumber* goes from a plant's Tag step.** *Built: PR 565.* *Fix (F17), finishing v0.9 E288. The Tag step (`PlantSetUp.svelte`: *By Renumber*'s box holds a `prefix`, the tag emptied, for Renumber to number it from where it's drawn), Duplicate's *has no tag* (`DuplicateDialog.svelte`).* *Your picture, 20:04:* Duplicate says *SEF-03-A-01?* has no tag, and its copies' are left blank for Renumber; you'd given it a tag.
  - *As found:* the **?** says it's waiting for Renumber (*SEF* → *SEF-3-12*), which is why Duplicate talks of drawing.
  - *As drafted:* *By Renumber* goes for plant, as E288 made a plant's tag whatever you type, with no sheet and column in it; the Tag step keeps a family's next free and typed. A plant that has only a prefix shows it as its tag, to keep or retype.
  - *To look at once built:* a new plant's Tag step without *By Renumber*; *SEF-03-A-01* typed and duplicated, its copies tagged by their ranges.

- [x] **E356. The 3D view doesn't flicker as the pointer crosses parts.** *Built: PR 565.* *Fix (F19), with E354 and E372. `Panel3dWindow.svelte` (the line under the view: the hint, two lines while the window's narrow, or the part's name, one line).* *Your recording, 20:53,* the window narrow.
  - *As found:* the view takes the rest of the window's height, so it changes size each time the pointer goes on or off a part, and blanks for a frame as it does.
  - *As drafted:* nothing under the view that changes its height (E372, ruled 22:46: the line goes), and E354's fix.
  - *To look at once built:* KS-01's 3D window narrow, the pointer over parts and off them: the view still.

- [x] **E357. A drawing's routes come out the same every time.** *Built: PR 565.* *Fix (F20). The fan's sort in `wires.ts` (wires meeting a terminal from one side fanned apart, sorted by where they come from, then by id).* *The build's call 6 (`qa-v0.9.123.md`) and your pictures, 21:26:* CP-02 sheet 11's tee to a selector's I and II, a clean junction in one build and jogs round it in another. *Your words:* a non-issue unless the router isn't deterministic; the awkward one is unintentional.
  - *As found:* the examples' ids are made afresh each build, and an id breaks one tie, in one place: that sort. How routes are found doesn't depend on it.
  - **Ruled 22 Dec 2026, 21:32 and 21:40: do it,** being a clean fix: the wires' order on the page in place of the id; how routes are found doesn't change. *Knock-on:* only exact ties, where a saved drawing's fan may swap its sides once, and the examples' pictures move where they tie. A copy then fans as its original does.
  - *To look at once built:* CP-02's sheet 11 the same in two fresh builds of the examples; whichever way it comes out, §6 says.

- [x] **E358. A louvre, as a generic part.** *Built: PR 569.* *Feature (X7), under R52. The generic part's shapes (`stands.ts`: *Box*, *Drawing pocket*, *UPS sled*, E285), its model in 3D (`panel3d.ts`, `models3d.ts`: the filter fan's louvred frame, as *Exhaust filter*, v0.9 E195), the build pack's inventory and the bill of materials.* *Your question:* do we support panel louvres without a fan, for airflow?
  - *As found:* the louvred frame is there as *Exhaust filter*, a plant's device's model, so it has to be plant, which a louvre isn't. *Your words, 23:09:* a vent's physical only, so it can be a generic part.
  - **Ruled 22 Dec 2026, 23:11: a generic part, with no device: R52 stands.** *Your words:* don't muddy the waters by attaching devices to generic parts. A *Louvre* shape for the generic part, its louvred frame in 3D, its cut-out in the pack as now, and a line on the inventory and the bill of materials by its size, *Louvre, W × H × D* (*W × H* where it has no depth), counted, for the builder to source, as the grommets (E279) and way covers (E284) are. *Exhaust filter* stays for a filter that's part of a fan's system.
  - *To look at once built:* a louvre on KS-01's side: its layout, 3D, its cut-out in the pack, one line on the inventory and the bill.

- [x] **E359. The IO bar's badges in their IO colours, its spare numbers the warning.** *Built: PR 566.* *Tweak (X8), over v0.8 E348, v0.9 E198 and E317. `NeedsLine.svelte` (spares green where some are left and grey where none are, UIO cyan, amber below what's wanted), `TypeBadge.svelte`'s colours.* *Your note:* it's lost its IO colourways; *Needs* and *Have* plain, *Spare* with DI and DO green, AI and AO grey, UIO cyan.
  - *As found:* it never had the IO colours; it now reads half in them, with green, AI's colour, on DI and DO.
  - **Ruled 22 Dec 2026, 20:32 (your idea): the badges keep their IO colours, and the spare numbers carry the warning:** DI blue, DO amber, AI green, AO violet, universal cyan, all along the bar; a spare number goes amber as it nears the spare wanted, and red once it's past it, fewer spare than wanted.
  - *As drafted:* amber once three quarters of what can be used before the spare wanted is used; the bar's spare % the same way; *short* as now. *Mock-up:* `mockups\x8-needs-line.png`, drawn from the N1 canvas's Needs line: plenty spare, nearing what's wanted (UIO's 7 in amber, 22 %, 20 % wanted) and past it.
  - *To look at once built:* KS-01's Needs line, then plant added until a kind's spare nears what's wanted, and passes it.

- [x] **E360. A door isolator's body shows whether it's on.** *Built: PR 569.* *Tweak (T14), over v0.9 E271. `blockSwitchModel()` (`partmodels.ts`), its shaft and coupling; the handle on the door turns, the body on the backplate shows nothing.* *Your note and photos:* without needing to look at the door.
  - **Ruled 22 Dec 2026, 22:25, as suggested:** the body's *I* and *O* by its shaft, as the real one has, with a pointer on the shaft's coupling that turns with the handle.
  - *To look at once built:* KS-01's isolator in 3D, its door open, on and off in Simulate.

- [x] **E361. A strip's numbers on one line, a block's levels stacked on it.** *Built: PR 568.* *Tweak (T15), over v0.9 E103. The layout's strips (`GaLayer.svelte`, `ga.ts`: a block's levels' numbers at its ends), `stripModel()` (`partmodels.ts`) and `panel3d.ts` (the block's upper terminal's kind for all of it), the strip's window (`StripWindow.svelte`), the pack's strip pictures (`buildpack.ts`, `PackPrint.svelte`).* *Your picture:* a stacked terminal reads as if the top terminal's a different one to the bottom. *Your note, 22:26:* on a block of two or three levels the upper level can be fused or a disconnect, so the numbers' place has to allow for it.
  - *As found:* since 22 Dec a strip's up is its field side, so numbers at a block's ends read as its two sides. In 3D only the upper level's number is drawn, with two screws, both on the upper step, and the block's colour and its fuse or knife from the upper level alone; a layout's colour is the upper level's too.
  - **Ruled 22 Dec 2026, 22:36: as drawn, the 3D gaps with it** (`mockups\t15-stacked-terminals.png`, `t15-long-numbers.png`): every number on one line along the strip's middle, a block's levels together on it, upper first, with a line between; a level's fuse carrier or knife drawn against its own number, the upper level's just above and a lower level's just below; nothing at a block's ends, so an end only ever means a side. On an upright rail the same, turned. Numbers too long to fit across a block (sheet-and-column ones, *25-51*) turn to read along it, a block's levels end to end on the line, upper first, nearest the field side, with a short line between; if any of a strip's numbers has to turn, they all do. In 3D, each level's own two screws on its own step, every level's number on the marker in the middle, upper first, and each level's fuse or knife on its own step.
  - **Ruled with it: a disconnect's knife drawn as a blade along the block,** not a bar across it (your picture, `mockups\t15-knife-as-a-blade.png`).
  - *As drafted:* the strip's window and the pack's strip pictures draw the knife the same way, as 3D has it already; each level in its own colour on its own step, in 3D and on the layout.
  - *To look at once built:* KS-01's blocks of two and three levels, fused and with a knife, on their layouts, in 3D, in the strip's window and in the pack; a strip of sheet-and-column numbers.

- [x] **E362. A coil's contact table: one click on a row goes to its contact.** *Built: PR 567.* *Tweak (T16), reversing v0.8 E156. `labeldrag.ts` (a click on the table picks its coil and goes nowhere; a double click on a row goes to its contact), `labeldrag.test.ts`; v0.8 E46 (dragged only once its coil is picked).* *Your words:* clicking the table selects it, when a part's other labels and tables only select once the part is; it's inconsistent and gives odd feedback when you're trying to go to a contact. Going to a contact should be a single click on a value.
  - **Ruled 22 Dec 2026, 22:37, as suggested:** a click on a row goes to its contact. The table moves only once its coil is picked, as a label block does; a click on it otherwise picks nothing.
  - *To look at once built:* KS-01: a relay's contact table, a row clicked, then the table off its rows (nothing picked); the coil picked and the table dragged.

- [x] **E363. The equipment list starts compact.** *Built: PR 566.* *Tweak (T17), over v0.9 E318. `PlantList.svelte` (*Compact*, kept on your machine).* *Your picture:* the one line a plant of E318's *Compact*.
  - **Ruled 22 Dec 2026, 22:24:** *Compact* on when a project's first opened, then as you leave it, kept on your machine.
  - *To look at once built:* a project opened for the first time on a machine, compact; turned off, closed and opened again, still off.

- [x] **E364. Several picked, listed on the page.** *Built: PR 566.* *Feature (T18), over v0.9 E316 and E325. The page for several picked (`ManyPlantProps.svelte`, `PlantPage.svelte`: *What they share*, one change setting them all, one undo), the list's tick boxes and a heading's box (E325), `DesignTable.svelte`.* *Your words:* selecting a system heading, or a part type heading, opens up the system's or the category's data in the main section.
  - *As found:* it clashed with E307, a heading folding on any click, and a system's page holds only its name, opened from its name on the heading already. *Your idea, 22:42, in its place:* everything picked shown in the main section, listed with its details, so ticking a heading's box, which picks its whole system (E325), lists the system there.
  - **Agreed 22 Dec 2026, 22:45, with your details:** each picked one listed with its tag, its description, its system where the picked ones come from more than one, its buttons (*Set up*, *Terminals* and ···, the icons its own page's head has), and some other basic bits, for ease of updating. P16 and E307 stand: a heading folds on a click; its box picks.
  - *As drafted:* *What they share* stays at the page's top, as built; under it a *Picked* card, a row each: its tick box (unticked, it comes off the page), its tag and description edited in place (P10), its device picked there as the shared one is, its points as IO badges and Check's mark to read, its buttons; a click on the row away from its fields opens that one's own page. Parts the same with several parts picked (E367). *Mock-up:* `mockups\t18-several-picked.png`.
  - *To look at once built:* KS-01: a system's heading ticked, then plant from a second system; a tag edited in a row, a device picked in one, a row unticked; a row's own page opened by a click.

- [x] **E365. Duplicate: each range its own *Put in*.** *Built: PR 566.* *Tweak (T19), over v0.9 E302 and E314. `DuplicateDialog.svelte` (one `into` and one `newSystem` for every copy).* *Your picture:* *Put copies in* is one choice for every copy, and only one new system can be made there.
  - **Ruled 22 Dec 2026, 22:46, as suggested:** each range has its own *Put in*, a new system made there as now, so two ranges can go into two new systems.
  - *To look at once built:* a plant duplicated in two ranges, each into a new system of its own, as one undo.

- [x] **E366. *Import…* on Design's bar.** *Built: PR 566.* *Tweak (T20), over v0.9 E300. Equipment's heading (`PlantList.svelte`: *Import*), Design's bar, the window (`ImportDialog.svelte`: the plant and network sheets, *Get the template*, *Export what's here*).* *Your words:* the file for the network comes from *Import* under Equipment; should the button be in the top bar?
  - **Ruled 22 Dec 2026, 22:24, as suggested:** the window takes both sheets, plant and networks, so *Import…* goes on Design's bar beside *Check* and *Schedules*, and goes from Equipment's heading.
  - *To look at once built:* *Import…* on Design's bar in each of Design's views; Equipment's heading without it.

- [x] **E367. Parts gets Equipment's list.** *Built: PR 566.* *Tweak (T21), over v0.9 E297, E307, E318 and E325. Parts' list (`DevicesView.svelte`), as the plant list's (`PlantList.svelte`): the compact row, *Sort by*, headings that fold, the ··· for what's less used.* *Your words:* the Parts menu needs the identical treatment; not sure why the UX review didn't bring it up to speed.
  - *As found:* the review looked at Parts (B5, how it picks; B6, its marks), but what came of the plant list was built for the plant list only.
  - **Ruled 22 Dec 2026, 22:47:** Parts as the plant list, row for row: compact, *Sort by*, its kinds as the systems' headings, picking the same, with E363's *Compact* on to start and E364's page for several picked. *Your words:* the controller and network lists can take some of these too, though not to the same degree, as they work a little differently.
  - *As drafted:* the controller's and the networks' lists take *Compact* and headings that fold; tick boxes, and E364's page, where several can be acted on together; *Sort by* only where the order isn't the panel's own, so not a controller's modules, which keep their order on the rail. The build says which it took for each, and why.
  - *To look at once built:* Parts, the controller's list and Network's, beside the plant list: compact, sorted, folded, several picked.

- [x] **E368. *Go to network* beside *Go to plant*.** *Built: PR 566.* *Tweak (T22). A part's Properties in Draft (`Props.svelte`: *Go to plant*, *Go to module*), a plant's page in Equipment (`PlantPage.svelte`), its row on its network (`NetworkView.svelte`).* For a plant on a network: from its part in Draft and from its page in Equipment, to its row on its network.
  - **Ruled 22 Dec 2026, 22:24.**
  - *To look at once built:* KS-01: a networked plant's part in Draft, and its page, each going to its row in Network.

- [x] **E369. A cam switch drawn as itself on a layout.** *Built: PR 569.* *Tweak (T23), with E378. A door part on a layout (`ga.ts`, `GaLayer.svelte`: its front plate the size its device gives, drawn as a plain box with its tag), `camModel()` (`models3d.ts`), which the layout follows.* *Your question:* should it draw differently in 2D?
  - **Ruled 22 Dec 2026, 22:49, as suggested:** on the door's front, its square plate with its pointer and its positions' words round it; inside, its body. *With N14's ruling, 23:07:* the body alone, no fixing screws drawn.
  - *To look at once built:* KS-01's door layouts, front and inside, beside the 3D view.

- [x] **E370. *Its size* goes from a pan's incomer.** *Built: PR 568.* *Tweak (T24), over v0.9 E187 and E277. A pan's device (`DeviceProps.svelte`: *Its size*, shown only for *Incomer: Block switch disconnector*, 20 to 600 mm, the usual 140 × 136 greyed in it), `pan.ts` (`panParts()`, `panSize()`).* *Your note:* *Its size*?? 20 minimum, but too small.
  - *As found:* it's the incomer's place; once Draft feeds the pan, the feeding device's own size is used instead (E277).
  - **Ruled 22 Dec 2026, 20:57: *Its size* goes.** *Your words:* it changes the pan's size, but a pan's size comes from its product's data, imported onto its device, so it isn't a valid way to set it.
  - *As drafted:* the incomer's place is its own device's size, from Draft (E277), and the usual 140 × 136 until something feeds it; *Size from its parts* stays, as a start for a pan with no maker's size yet.
  - *To look at once built:* KS-01's pan device without *Its size*; its pan fed from Draft, then not.

- [x] **E371. A pan's neutral bars blue-cased, its earth bar screwed down.** *Built: PR 568.* *Tweak (T25), with E379. `panModel()` (`partmodels.ts`: each bar brass on two feet, blue under a neutral bar and yellow under an earth bar).* *Your pictures, 20:42:* `mockups\ref-pan-neutral-bar-not-for-repo.png`, `ref-pan-earth-bar-not-for-repo.png` and `ref-pan-neutral-bar-blue-not-for-repo.png`.
  - **Ruled 22 Dec 2026, 20:57: the neutral bar blue-cased,** as in the third picture, with its *N* disc, as it gives better protection and a clear identity, being blue.
  - *As drafted:* the earth bar brass, screwed straight to the pan, as it's bonded to it, with a yellow earth disc by its foot.
  - *To look at once built:* KS-01's pan in 3D.

- [x] **E372. The 3D view's controls in the footer, and a part's name in a balloon.** *Built: PR 565.* *Tweak (T26), with E356. `Panel3dWindow.svelte` (the line under the view: the hint, or the name of the part under the pointer), the foot's status line.* *Your ideas, 20:53:* you hadn't noticed that hovering over a part named it.
  - **Ruled 22 Dec 2026, 22:46, as drafted:** while the pointer's over the 3D view, the footer holds its controls, short: *Drag: turn · Right-drag or Shift-drag: move · Scroll: zoom · Nothing is edited here*. A part under the pointer shows a balloon beside it, with its tag and its name (its device's, else what it is), and *no depth set: drawn at a stand-in* where that's so. The line under the view goes, and E356's flicker with it.
  - *To look at once built:* KS-01 in 3D, in its window and in Simulate: the footer's words with the pointer over the view; a balloon on a part, and on one with no depth.

- [x] **E373. The generic part's hint names no operator screen.** *Built: PR 569.* *Tweak (T27), from E269's ruling of 21:32. Layout's tool hint (`partkeys.ts`: *a tray, a bracket, a grommet, an operator screen*), the notes in `stands.ts` and on `addGaDevice()` (`ops.ts`).* An operator screen is plant, its back drawn from its plant's data (v0.9 E274); R52 itself names no screen.
  - **Ruled 22 Dec 2026, 21:32, with E269: a screen isn't a generic part,** so the hint naming one is wrong. *Your words:* a screen needs to be wired up to work; generic parts were meant wholly for physical things.
  - *As drafted:* *an operator screen* out of all three, a drawing pocket and a louvre in its place, as E285 and E358 make them the generic part's shapes.
  - *To look at once built:* the generic part's tool hint in Panel.

- [x] **E374. The QC line on power and signal wiring says what's checked.** *Built: PR 567.* *Tweak (T28). `DEFAULT_INSPECTION_CHECKS` (`model.ts`, v0.7 E35): *Power and signal wiring kept apart*, on every *Inspection* sheet.* *Your question, 22:01:* power and signal wiring basically always share trunking, so ELV and LV end up mixed: is this a standard line on a QC sheet?
  - *The rule:* sharing is allowed. BS 7671 (528.1) lets extra-low and low voltage circuits share a wiring system where every cable or conductor is insulated for the highest voltage present, or they're kept apart by a partition, a compartment or an earthed screen; EN 60204-1 (13.1.3) says the same for a machine's wiring. Panel wire is rated for it, so the mix is normal; what can fall short is a field or data cable brought into the panel's trunking.
  - **Ruled 22 Dec 2026, 22:23, as suggested:** reworded, *Every wire and cable rated for the highest voltage in its trunking, or kept apart*.
  - *As drafted:* a new project starts with the new words, and the examples are changed to match; a project that has the old line keeps its own list until it's edited, as the list is the project's.
  - *To look at once built:* a new project's *Inspection* sheet, and KS-01's.

- [x] **E375. Jumpers drawn on layouts and in 3D.** *Built: PR 568.* *Feature (N9), with E361. Jumpers are drawn in the strip's window (v0.9 E75), on the schematic (E104) and on the bill, not on a layout (`GaLayer.svelte`) or in 3D (`stripModel()`, `partmodels.ts`).* *Your question:* they aren't drawn there; a good idea?
  - **Ruled 22 Dec 2026, 22:40, as drafted:** a red bar across the terminals it joins, as the strip's window draws it, against its level's numbers as a fuse or knife is: the upper level's, and a single terminal's, just above E361's line of numbers, a lower level's just below, a fuse or knife moving out past it. In 3D, a plug-in bridge in the terminals' centre channel, on its level's step. *Mock-up:* `mockups\n9-jumpers.png`.
  - *To look at once built:* KS-01's jumpered terminals on their layouts, in 3D, in the strip's window and in the pack.

- [x] **E376. Design follows Draft on networks.** *Built: PR 566.* *Feature (N10), with X9; over v0.9 E321. A network's devices (`NetworkView.svelte`: one wired on it but not on it in Design noted *Wired on it, not on it in Design*, with a **+** to put it on), `network.ts`, Check.* *Your words:* should Design just follow Draft here, with a mark for what it's taken from Draft? Draft is ultimately the main driver, as we've discussed. And the display on the door: put on a network in Draft, it should be added to Design as a network device by itself. *X9, your words:* the note isn't very clear: wired in Draft, not on the network, so it needs adding.
  - **Ruled 22 Dec 2026, 23:32, as suggested:** what the wiring puts on a network is on it in Design, marked *from the drawing*, with no **+** and no note, so the display on the door, put on a network in Draft, is in Design as a network device by itself. Design still adds what isn't drawn yet, marked *in Design only* until it's wired. A device wired to one network and put on another in Design is the one thing left to say: Check says it (R39). X9's note and its **+** go. E291's switch, wired on its network, then shows it on its page.
  - *Also seen, to look at with your file:* clicking *Display, on the door* lights the whole LAN, as it's no network equipment of its own, and nothing says it's drawn but not in Design.
  - *To look at once built:* your file's LAN, the display on the door; KS-01's networks: what's drawn marked *from the drawing*, a device added in Design only and then wired, one wired to one network and put on another, with Check's line.

- [x] **E377. The drawing's status as dots in the title block.** *Built: PR 567.* *Feature (N12), over v0.7 E31. A revision's *Status* (free text, *For approval*, *For construction* and *As built* offered: PR-7), `titleblock.ts` (`REVISION_ROWS` 4; the band printing the latest status), `TitleBlock.svelte`, *Project…*'s revisions, Check.* *Your words:* you liked the dots once and have come round to them: they give a set process and say what stage it's at; move to them in place of the free text. *Your picture:* *Provisional*, *For approval*, *Issued for construction*, *As built*, *As fitted*, each with a dot.
  - **Ruled 22 Dec 2026, 23:29: good as drawn** (`mockups\n12-status-dots.png`): a revision's status picked from those five, no free text, an old project's text mapped; a *Status* column of 30 mm beside the revisions, a dot each, the latest revision's filled, each status's issues by its dot, issues next to each other in the list at one status as a run (*C–F*, by the list's order, not the alphabet), one that comes back to a status later after a comma; the band goes; the revision table's columns named, *Issue* 6, *Date* 14, *Drawn* 7, *Description* 28 mm, five rows of 3.6 mm in line with the dots, the oldest dropping off the top as now, its letter staying on its dot; each issue's *Description* always at 1.8 mm, squeezed by a fifth at most, then cut at a whole word with *…*, the whole kept in *Project…* and Check saying which are cut; *Project* 80 mm; nothing else changes.
  - *As drafted:* old text mapped where it matches (*For construction* to *Issued for construction*), anything else *Provisional*, its words kept at the end of that revision's description; *Issue*, *Date* and *Drawn* stay at 2.5 mm.
  - *To look at once built:* a KS-01 case of seven issues across the five statuses, one with a long description, and Check's line; CP-01's title block, mapped from its old text.

- [x] **E378. A cam switch's body and stages to the 48 mm size.** *Built: PR 569.* *Tweak (N13), over v0.9 E281. `camModel()` and `camBack()` (`models3d.ts`: a round body sized from its front, its stages stretched to fill its depth, one a pair of contacts), a selector's device (*Handle*, *W*, *H*, *D*), `selectorPoles()` (`symbols.ts`: 1 to 4 poles).* *Your files:* a datasheet, a picture of a switch's back and a maker's catalogue, kept as `mockups\ref-cam-switch-datasheet-not-for-repo.png`, `ref-cam-switch-stages-not-for-repo.png` and `ref-cam-switch-catalogue-not-for-repo.pdf`. *Your words, 23:03:* we're probably designing to its 48 mm size.
  - *What the catalogue gives:* two contacts a stage at most; the 48 mm size has a 48 mm square front, a 43 mm square body, and a depth behind the panel of 33.5 mm with one stage and 9.5 mm more a stage; terminals top and bottom as an option, as your photos show and the model draws.
  - **Ruled 22 Dec 2026, 23:07, as suggested:** its body square, 43 × 43, where its device's *W* × *H* aren't typed; its depth 33.5 + 9.5 a stage after the first where *D* isn't typed, its stages filling *D* where it is; two contacts a stage, as now, so 1 to 4 poles take 1 or 2 stages and no warning's needed; terminals top and bottom, as now. Ferrule's 4 poles and 4 positions stay.
  - **Ruled 22 Dec 2026, 23:07 (N14): only the main cut-out's place matters,** centred on the shaft as a door part's is now; the fixing holes are the builder's, so none is drawn or marked, and a cut-out stays one hole, its size from its device (22.3 for a selector with none, as now).
  - *To look at once built:* KS-01's cam switch with no *W*, *H* or *D* typed, then with them, in 3D and in Check's depth test; one of 1 pole and one of 4.

- [x] **E379. A pan drawn after the benchmark design.** *Built: PR 568.* *Tweak (N15), with E370 and E371; over v0.9 E153 and E185. `pan.ts` (`panParts()`, `panSize()`), `panModel()` (`partmodels.ts`), the pan on layouts.* *Your files, 21:04:* a pan assembly's drawn views and its simplified 3D model, the design used very commonly in the London market, kept in `mockups\ref-pan-benchmark-not-for-repo\` with `views.png` drawn from them; *21:17,* a bigger one, `views-larger-variant.png` there.
  - *What they show:* a 6-way pan 350 × 421 × 104.7; the busbar from 33 mm down, 9 poles a side at 18 (odds left, evens right, E185); under it an n-shaped moulded shroud, the incomer between its legs, on a 35 mm rail if modular, or screwed to the pan if a block switch or a moulded-case breaker; one earth bar upright down the right edge, screwed straight to the pan; one each side on bigger ones. *Your notes, 21:17:* the neutral bars are under the shroud's legs, blue-cased.
  - *Against Ferrule's:* its size within 4 mm, but Ferrule's busbar starts 10 down, its incomer's place is the switch's own, its bars' terminals are 12.5 apart, and its neutral and earth bars stand either side of the incomer, where the legs are: F18's clash.
  - **Ruled 22 Dec 2026, 23:33, as suggested, with no mock-up first** (*your words:* all the CAD data is there, so one wouldn't change the outcome): the busbar from 33 mm down; under it the n-shaped shroud, the incomer between its legs, on its rail if modular or screwed to the pan if a block or moulded-case one; a blue-cased neutral bar under each leg (E371); the earth bar upright down the right edge, screwed down, and one down each edge where there are more ways; the bars' terminals 8 mm apart. It clears F18's clash.
  - *As drafted:* the number of ways that takes a second earth bar read from the bigger one's views; the sizes read from the folder, never brought in, and the pan generic (R45).
  - *To look at once built:* KS-01's pan on its layout and in 3D, beside `views.png`; a pan with more ways.

## From the QA of 0.9.128

*Logged 23 Dec 2026, on your word, from your QA of 0.9.128 (your notes in chat, 10:39 to 18:57, with your pictures), looked into in `qa-v0.9.128-findings.md` (its F, T and N numbers are named in each entry) and ruled one by one in chat. **Ruled** is your word; **as drafted** is Claude's, to strike or change. Pointers are as read at 0.9.128 (the `v0.9.128` tag, PR 569). **For v0.9's tenth build,** with E35 carried. V2, the terminals (N17), is the eleventh build's; N11 and N1, with E296 and E320, the twelfth's.*

- [x] **E380. `CLAUDE.md` trimmed.** *Built: PR 570.* *Tweak (T37). `CLAUDE.md`.* *Your words (17:52):* trim the history that's no longer relevant in any way.
  - *As found:* every session reads it whole (26 KB), and most of it is the history of past builds: each earlier plan named and summed up, each build's PRs and releases, the folder's names for plans long built.
  - **Ruled 23 Dec 2026, 17:52:** what's no longer relevant in any way goes. What stays: the rules of work; where the work is now (the build being built, its plan, the list and its archive, the rules, the record); the folder's names for what's still synced; anything still owed to a later version (v0.8 round two's stops, now v0.10's). The plans and the record (`docs/DESIGN.md`) keep the history.
  - It says to search the archive with the list whenever a change touches earlier work (E381).
  - *To look at once built:* `CLAUDE.md` read through: nothing about a build long done, and nothing a builder needs gone.

- [x] **E381. The list split: built entries archived.** *Built: PR 570.* *Tweak (T38). `docs/enhancements-v0.9.md`, a new `docs/enhancements-v0.9-built.md` (`enhancements-built.md` in the folder), `scripts/changelog.ts`, `CLAUDE.md`'s table of names.*
  - **Ruled 23 Dec 2026, 17:52:** E1 to E344, v0.9's first eight builds, built, move word for word to the archive. E35, E296 and E320, open, stay in the list, and a line at each one's place in the archive says so. The ninth build's entries and later stay. The change log reads both files.
  - *Your question:* is the list used to cross-check earlier rulings? Yes: whenever a finding or a ruling touches earlier work, the list is searched, with the rules, the record and the code's own citations. So the archive is searched as the list is, and `CLAUDE.md` and the kickoff say so.
  - *Done in the folder on 23 Dec 2026, before the build:* the build's step 0 brings both files in as they are.
  - *To look at once built:* the two files hold E1 to E425 once each between them; the change log for v0.9.132 reads its entries.

- [x] **E382. A sweep for code written twice.** *Built: PR 570.* *Tweak (T36). `src/web` and `src/core`.* *Your words (17:37):* a sweep of the code base for refactors such as E383's, to compress it and its duplicates. *And (17:43):* where copies differ, aligned off the same parent, each with its own behaviour.
  - *As found, a scan of `main` (23 Dec, a copy-and-paste detector, tests and fixtures left out):* copied code is about 820 lines of 70,000 (1.2 %), nearly all styles, copied between components that do one job: the two Picked pages and their lists; the pages of a plant, a part and a supply; the set-up fly-outs (plant, point, rule); the windows' frames; two pickers (colour, conductor). The larger duplication is components written twice, which a detector can't see, as the copies are written differently.
  - **Ruled 23 Dec 2026, 17:48:**
    - **the sweep:** every family of components that do one job, listed in the plan's §6 with each copy's size and what it does differently;
    - **the styles:** one shared stylesheet for the pattern's pieces (list rows, heads, chips, cards, pages, fly-outs, windows), the copies taken out;
    - **each family merged onto one parent** where its copies do the same, each keeping its own behaviour where it differs (as E383); nothing you see changes;
    - **a copy that's fallen behind,** where catching it up would change what you see, is listed in §6 for you, not built (E383's is ruled, so it's built);
    - **what's found unused** (files, exports, styles) is taken out;
    - **the terminals' tables** (`TerminalsBody.svelte`, `PointTerminals.svelte`) are one of its families (E395);
    - each family a commit of its own, guarded by the full tests, the print pictures (nothing on a sheet moves) and the interface screenshots.
  - *To look at once built:* §6's list; the print pictures unchanged; Design's views and the windows, before and after, alike.

- [x] **E383. Parts on Equipment's list and Picked page.** *Built: PR 571.* *Fix (F34, with F24, F25 and F33). The lists `PlantList.svelte` and `DevicesView.svelte`, the Picked pages `PickedCard.svelte` with `ManyPlantProps.svelte`, and `PartsPicked.svelte`: they share only `listkeys.ts`.* *Your question (17:37):* do they pull from the same code?
  - **Ruled 23 Dec 2026, 17:43: one parent list and one parent Picked page that both are built on,** each taking its own behaviour where they differ: Equipment's rows drag to move plant between systems, Parts' don't; a plant's tag, description and device are edited in place, a part's device only, as its tag and *What it is* are the drawing's (P22).
  - **F24, ruled 17:37:** *What they share* at the top of Parts' Picked page: *Device*, offering only devices that suit them all, *(mixed)* where theirs differ; any other setting they share (E311); one change sets them all, as one undo. *Set device* goes from the list's head (P22).
  - **F25, with it:** Parts' compact rows laid out as the plant list's (E318): set column widths, the mark's column kept on every row, text left-aligned in each column with the same gap, and a head naming the columns (*Tag*, *What it is*, *Device*, Check).
  - **F33, with it:** a list's rows never select text on a click or a Shift-click, the find box and any cell edited in place excepted. *As found:* it's the browser's own text selection; Equipment's rows are draggable, which stops it, and Parts' aren't (tried in Chrome: Shift-clicking down plain rows selects their text, down draggable rows nothing).
  - *To look at once built:* KS-01's Parts: a Shift-click down twelve rows, no text lit; the compact columns in line; three parts picked and given one device from *What they share*; Equipment's list and Picked page as before.

- [x] **E384. A picked part's *Set up* opens its fly-out over the Picked page.** *Built: PR 571.* *Fix (F21). `PartsPicked.svelte` (`open()` sets `editor.designPick.row`), `PartPage.svelte` (the Picked list while more than one is ticked).*
  - **Ruled 23 Dec 2026, 17:31:** its fly-out (*Part: R1-30*) opens over the Picked page and the ticks stay; closing it comes back to the Picked list. E385 does the same for plant.
  - *To look at once built:* two parts ticked, *Set up* on one, then its ✕.

- [x] **E385. A picked plant's buttons work in place.** *Built: PR 571.* *Fix (F22). `PickedCard.svelte` (`open()` sets `designPick` to `{ plant: [id] }`).*
  - **Ruled 23 Dec 2026, 17:32:** *Set up* opens that plant's fly-out over the Picked page, the pick kept, and closing it comes back to the Picked page; *Terminals* folds its table open under its row, as the fold at a page's foot does (P8); ··· opens its menu where it's clicked. A click on the row away from its buttons still opens its own page (E364): the one way to the single view.
  - *To look at once built:* three plant ticked, each button tried on one.

- [x] **E386. A plain click in Parts' list replaces the pick.** *Built: PR 571.* *Fix (F23). `DevicesView.svelte` (`pickRow()` sets `designPick.row` and leaves the ticks).*
  - **Ruled 23 Dec 2026, 17:32:** a plain click on a row lets go of the ticks and opens that part's page, as the plant list does (E325). Shift-click still picks a range and Ctrl-click adds or takes one (your words).
  - *To look at once built:* parts ticked, then a plain click on another, a Shift-click and a Ctrl-click.

- [x] **E387. The badges' cell on a Picked card stays a table cell.** *Built: PR 571.* *Fix (F26). `PickedCard.svelte` (`.badges { display: flex }` on the `<td>`).*
  - **Ruled 23 Dec 2026, 17:55:** the cell a table cell, the badges in a box inside it, so they keep their spacing. *Your try in the app:* taking `display: flex` off the cell clears the dark box. With E383 it lands on both Picked pages.
  - *To look at once built:* a Picked card's *Points* for a plant with an AI and a DI.

- [x] **E388. *What they share*'s rows aren't labels.** *Built: PR 571.* *Fix (F27). `ManyPlantProps.svelte` (`<label class="row">` round *Device*, *Put on network* and *Mark*).*
  - **Ruled 23 Dec 2026, 17:56:** each row a `<div>`, the label only its word. Made to fail first (a click along the row, off the open list, opens it again). Every other page with a list in a row-wide label is checked for the same. With E383, both Picked pages.
  - *To look at once built:* each list opened, then a click beside it on its row.

- [x] **E389. Parts' *Devices* goes; Equipment's head gets *New device*.** *Built: PR 571.* *Tweak (T29). `EditorView.svelte` (`partsActions`; the plant list's head), `newdevice.ts`.*
  - **Ruled 23 Dec 2026, 17:56:** *Devices* goes from Parts' head, as it's on Design's bar (P22); *New device* stays, as it makes a device for the picked part.
  - **Your 17:58:** by the same logic Equipment's head reads *New system*, *New plant*, *New device*. It makes a device from the picked plant as it's set up and gives it to it, or a plain one with none picked, as Parts' does (v0.9 E225). With several picked, decided in keeping and said in §6.
  - *To look at once built:* both heads; *New device* with a plant picked.

- [x] **E390. The pack names a rail as the layout does.** *Built: PR 573.* *Fix (F28). `buildpack.ts` (a fitting step's *On rail 13*: `pieces.get(r.id)`, from `cutPieces()`), `railNumber()` (`ga.ts`: a sheet's rails top to bottom).* *Found while capturing 0.9.128 for the terminals' review:* KS-01's X0 is on the rail the layout badges *3*, and its fitting step says *On rail 13*.
  - **Ruled 23 Dec 2026, 17:58:** the pack names a rail as the layout does (*On rail 3*), with its cut piece beside it where it helps (*rail 3, cut piece 13*).
  - *To look at once built:* KS-01's pack, X0's fitting step, against its layout.

- [x] **E391. `###` stays a heading; small text is `-# `.** *Built: PR 572.* *Fix (F30). `MarkdownEditor.svelte` (its hint's `### Small`), `notesLayout()` (`annotations.ts`: `###` and below at the body size, bold), `TEXT_MM` (`geometry.ts`).* *Your words:* `### Small` isn't small, it's a heading; is there anything for small, about a label's size?
  - **Ruled 23 Dec 2026, 17:59** (your 15:36: don't bend standard Markdown; set small up outside it): `###` is a heading, as Markdown has it, and the hint says *### Subheading*. A line that starts `-# ` is small text, at the labels' size (*tag*, 2.3 mm), and the hint lists it apart, as not Markdown.
  - *To look at once built:* a note with a heading of each level and a `-# ` line, on a sheet and printed. A KS-01 case.

- [x] **E392. A code block's box takes its lines' width.** *Built: PR 572.* *Fix (F31). `annotations.ts`, fenced code (`Math.min(width, …)`).* *Your picture:* a code block with *Wrap at* 1, its text running on past a narrow box.
  - **Ruled 23 Dec 2026, 17:59:** the box takes its lines' own width, as code doesn't wrap; *Wrap at* goes on applying to the rest.
  - *To look at once built:* the same note at *Wrap at* 1. A KS-01 case.

- [x] **E393. A part cut into a wire.** *Built: PR 572.* *Feature (N32, logged as F32). Draft's placing and moving of a part (`Canvas.svelte`), `ops.ts` (a wire split where a tee is drawn; `connect()`), wire numbering (`conductors.ts`, *Lock number*).* *Your words (18:01):* a line is often drawn before its contact exists, and adding the contact is easier if it can be cut into the wire: a split and remake.
  - *As found (your 18:03):* a part placed on a wire jogs the wire out of its way, as intended, and joins nothing.
  - **Ruled 23 Dec 2026, 18:03:**
    - a part placed on a wire with two of its terminals on the wire's run is cut into it, as one undo: the wire is split where it lands, its two ends joined to those terminals, and the piece between them goes;
    - while it's carried over a wire it can cut into, the wire is lit and the cut shown;
    - with Alt held, it's placed as now, the wire jogging out of its way;
    - only a part placed new, or moved with none of its terminals wired;
    - the wire's number stays on the piece it's printed on, and the other piece is numbered as a new wire is; a locked number stays locked on its piece;
    - deleting the part deletes the wires joined to it, as it does now (your 18:03: expected).
  - *To look at once built:* a line drawn first, then a contact dropped on it; a lamp dropped with Alt; the numbers either side. A KS-01 case.

- [x] **E394. The controller's settings in its head.** *Built: PR 571.* *Tweak (T35), widening R54's P4. `ControllerView.svelte` (the page's head, E327), `ControllerProps.svelte` (its settings' strip, E312).* *Your picture and sketch (17:43):* this is clunky; move the description, spare IO and the rest into the same header.
  - **Ruled 23 Dec 2026, 17:46:** one head: its tile and tag, and on the line under the tag its description, edited where it's shown (*the panel's controller* dimmed in its place until one is typed), its module count, *Spare IO wanted* (%) and *Module views*; ··· at the right, as now. The card under the head goes. Where the controller is picked without its page open, its line stays as it is (v0.8 E292).
  - **P4 widened** (`docs/rules.md`, R54): a page whose settings are few and short holds them in its head.
  - *To look at once built:* KS-01's controller page, narrow and wide.

- [x] **E395. A module's terminals foot says what a plant's does.** *Built: PR 571.* *Fix (your question with E382, 17:48). `TermFoot.svelte` (one foot for both, v0.9 E136), `PlantPage.svelte` (`differs`, `pointBare`, `termsAuto`, `termsSaid`, `termFlag`), `ControllerView.svelte` (a module's foot: the count alone).*
  - *As found:* a plant's foot says how its terminals stand against its device's (*the same as its device's*, *not as its device's*) and *a point has none*, turns amber and opens by itself when either is so, and carries Check's flag; a module's says only how many.
  - **Ruled 23 Dec 2026, 17:52:** the working-out moves into the foot, so a module's foot gets the same line, amber, opening and flag as a plant's: a module is a plant item, so the same tests apply.
  - *To look at once built:* a module whose terminals differ from its device's.

- [x] **E396. What each switch or breaker feeds, in Simulate.** *Built: PR 573.* *Feature (N16). `SimPanel.svelte` (*Pinned* and *Operate*: a thing's tag and name), `switchings()` (`supplies.ts`, v0.6 E49), `SuppliesDialog.svelte`.* *Your words (10:39):* put a note like Supplies' in Simulate (*switches CCT*), as we already detect which supply is switched by what; the same for 24 V; to see what does what at a glance and make testing across sheets easier. *And (11:06):* is there a way for a pan's rails to be somewhat transparent?
  - **Ruled 23 Dec 2026, 18:19:**
    - one line under the name on each switch's, breaker's and isolator's row in *Pinned* and *Operate*: *Feeds 24V 3, 0V 4 · 29 wires*, or *Switches LT 11, from 24V*;
    - worked out as Simulate starts, from the drawing with everything in its starting position, so it doesn't change as things are operated;
    - a breaker that feeds no line of its own names its circuit's wire numbers; hovering the line lists every wire;
    - Supplies' page says it the other way round, on each line: *Through F1-16 SECONDARY*, as it says *Switched by* now;
    - the pan's busbar named, read from the incomer's *Pan incomer*, so nothing is typed: Supplies' line reads *PAN_L1: PAN1's busbar, switched on by Q36-10*, and the rail's end label can carry *PAN1*.
  - *Tried on KS-01 (the findings):* Q1-5 takes off L 1, N 2, 24V 3, 0V 4, B24 12, B0V 13 and 46 more wires; F1-16 24V 3, 0V 4 and 29 wires; Q36-10 PAN_L1 to PAN_N and 13 wires; Q14-6 B24 12, B0V 13 and 4 wires; F9-61 its own circuit's 2; F7-7 its 1; B1-43, closed, puts LT 11 on.
  - *To look at once built:* KS-01 in Simulate, each one's line; Supplies' 24V and PAN lines.

## V2: terminal strips (N17)

*Logged 23 Dec 2026, on your word, from the terminal strips review held that day: `design-terminals-v2.md` in the folder (QA 0.9.128's N17), ruled in chat from 09:57 to 18:17. Its §0 has every ruling with its time, newest first, and its §10 the settled table; an entry here cites a ruling by its time or its call (V1 to V32, C1 to C7). The review's drafted TS1 to TS14 (its §11) are redrawn here for **V32** (ruling 21, 15:40: designer first, a loose strip) and **concept B** as refined (16:33 to 17:29). **Ruled** is your word; **as drafted** is Claude's, to strike or change. Pointers are as read at 0.9.128. **For v0.9's eleventh build.***

*Its mock-ups, all rough concepts: where a picture and an entry differ, the entry wins. `v2-loose-b3.png` is the window's structure; `property-grid.png` the grid's look; `v2-anatomy.png` a block's drawing (its jumpers now made in the window, E402); `v2-stacks.png` the common stacks (E399); `v2-panel.png` Panel (E410, its grid's look `property-grid.png`'s). How far each is current is said in `design-v0.9.x10.md` §1. The review's earlier mock-ups (`v2-concepts`, `v2-walk`, `v2-build`, `v2-assign`, `v2-finish`, `v2-hierarchy`, `v2-table`, `v2-select`, `v2-loose-a`, `v2-loose-b`, `v2-loose-b2`) are superseded by V32 and concept B: they aren't built from.*

- [x] **E397. Terminals as data on their rail; terminal devices go.** *Built: PR 574.* *Feature, the model (TS1, redrawn). `model.ts` (a rail's strips; the format moves), `strips.ts` (pieces from the rail), `ga.ts` (the strip item and its parts go), `devices.ts` (the terminal and strip-part kinds go), `validate.ts`, every reader of a strip (`panel3d.ts`, `partmodels.ts`, `buildpack.ts`, `GaLayer.svelte`, `schedules.ts`), the example scripts.*
  - **Ruled 09:57: terminals aren't driven by devices.** A strip is configured in its own editor, block by block (10:11). R12, R46 and R48 (devices govern parts) stop applying to terminal blocks and the parts round them. v0.9 E178 (terminal devices) goes; a project's own terminal devices aren't converted (R42, R43).
  - **A rail holds its strips' pieces in rail order** (16:33): blocks, end brackets, end plates, partitions and gaps. A strip (*X1*) lies on its rail beside other parts and other strips.
  - **A block holds:** its levels, one to three, each with its function (feed-through, fuse, disconnect, earth; any level any function, turning v0.9 E103 round, 09:57); each level's connections, 2, 3 or 4 (V30), with *Two on* the field or panel side for 3; the number on each connection (V32); its jumpers (E402); its size (2.5 to 35 mm², V22), connection (push-in, screw), colour (beige standard, C7), cover (E408), note, linked levels where its body has them (V18), and the project's own part number beside its generic name (V19).
  - **A strip's settings** (E405), and each piece's place on the rail, are held once, on the rail, and read by Panel, layouts, the pack, 3D and the bill.
  - **R55 isn't added** (withdrawn at 15:40): nothing checks the arrangement.
  - **It replaces** v0.4.x T4 (a strip split on the layout) with a rail's strips and gaps, and v0.8 E316 and v0.9 E74's strip window with E400.
  - **The examples and KS-01 are rebuilt:** each strip's blocks laid on its rail, its numbers on their connections, as the strips stand at 0.9.128, and their jumpers as strip jumpers (E398).
  - *To look at once built:* KS-01 and CP-02: every strip on its rail, the same blocks and numbers as at 0.9.128.

- [x] **E398. Jumpers leave Draft.** *Built: PR 574.* *Feature, turning round v0.9 E75 (the schematic drives jumpers) with E102, E104, E152 and E175 to E177, and Check's finding on drawn jumpers. The jumper on a schematic (`Canvas.svelte`, `ops.ts`, `model.ts`), `checks.ts`.* *Your words (15:36):* remove jumpers from Draft; it goes against what Draft is supposed to be (missed when they went in).
  - **Ruled 15:40 (ruling 21):** the drawing says what exists: its numbers, their wires and potentials. Nothing of the strip is drawn on it, jumpers included.
  - A strip's jumpers are made in the *Terminals* window (E402) and go to the bill, the layouts, 3D, the pack and v0.10's wire pack.
  - Draft's jumper, its drawing and its data go, with Check's finding on drawn jumpers. The format moves with E397.
  - The examples' drawn jumpers become their strips' jumpers.
  - *To look at once built:* KS-01's schematics with no jumper on them; its strips' jumpers in the window and on the layouts.

- [x] **E399. The rules of thumb's terminal table, from the sweep.** *Built: PR 574.* *Feature (TS2's table). The Panel window's* Rules of thumb *(`ga.ts`), a table of terminal bodies (`strips.ts`, or a module of its own).* From the sweep of 11:40 (the review's §5.6): its figures are read in the folder's reference file and written generically. No maker's name, code or price comes in (R45).
  - **Sizes 2.5 to 35 mm²** (V22, 14:16). 1.5 mm² is out of scope. A block takes its named size ferruled; bare is usually a size up, shown and not relied on. No rated current is held (maker data, 14:09). Above 35 mm² the wire goes to the breaker.
  - **Widths by size and connection** (2.5 mm² push-in 5.1 mm, the middle of 5.0 to 5.2, 09:57); **heights** by levels and a switchable level; 8 mm brackets (10:28); 1.5 mm end plates; 2 mm partitions; the 0.2 mm tolerance a block (C4, 15:52); the markers' side.
  - **The common stacks for each connection** (V17, 13:35), the trade's, each with the sizes it comes in. A stack nobody makes is allowed in a fold: *no common body: figures estimated*. A two-level block of three connections is made in one range only, so it's exotic; a two-level block of four isn't made (V30, 13:46). A disconnect with an earth foot is fine for a signal and its screen (11:54).
  - **Each body's jumper slots,** by side and channel (V13, 16:16), and its plug-in points (a fuse plug, a knife).
  - **The marks' rules** (V26, 13:39), in this order after the plain stacks:
    - *exotic* where a switch shares its body with another terminal, where only one range makes its stack (V24, 13:38), or in any colour but beige (C7, 15:54);
    - *discouraged* where its ferruled range is smaller than its wire, where it's a screw block in a push-in strip or the reverse, or where it has three levels;
    - nothing is refused.
  - **Generic names** (V19, 14:04): by what it is, its connection, size and levels, in plain words, colour only where it means something, a short form where room is tight; no width, maker or code.
  - Editable in *Rules of thumb*, as the other rules are (V3).
  - *To look at once built:* the terminal table in *Rules of thumb*; `v2-stacks.png`.

- [x] **E400. The *Terminals* window, the table first.** *Built: PR 575.* *Feature, replacing the strip window (v0.8 E316, v0.9 E74). A new window; its rail (E403) under its table.* Drawn in `v2-loose-b3.png`.
  - **Ruled 16:33 (concept B) and 16:48: the table is the one place the strip is edited.** 2D and 3D only draw from it, and a click there picks its row. A strip can be 100+ terminals, so it's seconds a block, efficient and accessible.
  - **Every piece on the rail is a row, in rail order** (16:33). Blocks are numbered 1 to n, left to right; brackets, plates, partitions and gaps carry no number (16:52). A row put in by a rule (E406) says *by itself* and goes when what brought it goes.
  - **Its columns** (16:48, 17:08): *Block*, *Kind*, *Field 1*, *Field 2*, *Panel 1*, *Panel 2* (a block's two sides, named by role), *Potential*, *Jumpers* (E402's lanes). 🚫 marks a connection a block hasn't got. *Conn.* and *Note* aren't columns: they're properties.
  - **A stacked block** (17:29) is one row, its number and kind, upper level first (*Fused / Feed-through*), with a sub-row a level, upper first (*8.1*, *8.2*), each with its own connections, potential and jumper lanes. Dragging its row moves the whole block; its levels are one body and never drag apart. A level is added, or its function changed, in its page (E404).
  - **Rows are dragged into a new order.**
  - **Adding without going back to the top** (16:50, 17:26):
    - *Add a block* at the table's foot, and a **+** between any two rows on hover;
    - each offers a copy of the block above (↵), the strip's default (*D*) and a gap (*G*);
    - Enter on the last row adds a copy;
    - a run of numbers dropped on the foot row makes a block each, copies of the last.
  - **A gap** is set by its length, typed in its row or on its dimension on the rail.
  - ***Del*** on a block's row takes it out: an empty block is the designer's (V8's offer struck, 17:01: *a design accelerator, not a nanny*).
  - **Keys alongside clicks** (10:28): Enter, Tab, *J*, *D*, *G*, *Del*, listed in `keys.ts` (R41).
  - **Its head:** the rail, its backplate and the strip; *Generate from numbers…* (E407); *Another rail ▾*, the project's rails with what's left on each; ···, holding *Put in number order* (blocks moved with their numbers, one undo: V15's tool, kept, though nothing reports the order now).
  - **Its foot:** a status bar with the rail's length used and free, blocks, numbers placed of all, jumpers and markers, and *What this rail takes* (E409). No validation in it, and no Check in the window (10:55, V32).
  - *To look at once built:* KS-01's X1 in the window: a block added, one inserted, a gap, rows dragged, a stacked block.

- [x] **E401. Numbers dropped onto connections.** *Built: PR 576.* *Feature (V32). The window's numbers list and the table's cells.*
  - **Ruled 15:40 (ruling 21), with 16:20 to 17:08:**
    - **the numbers list** down the left: the drawing's numbers for the strip, in number order, each with its potential as a chip (16:33), with *Unplaced* and *All* and a find; each says where it sits (*5 · panel 1*) or *unplaced*;
    - **a number is dropped on a cell,** or typed there with a drop-down offering only numbers at the block's potential, unplaced first;
    - **the first number on a level sets its potential:** a boundary terminal's takes one end as field and its other ends as panel, worked out and shown as the number, dashed (16:33, 17:08); a panel number gives every connection its potential, and any number at it goes on the rest in any order (your 15:36: *C1 1-40, C2 1-42, C3 1-46, C4 1-48, as dragged*);
    - **a run of numbers,** shift-picked and dropped, fills the following connections in the order picked (16:20);
    - **feedback by the cursor** (*1-59 onto block 7 · panel 1*), with only the targets that take it lit;
    - a number can be dropped on a connection's row in the block's page as well, a stacked block's levels each shown there (16:20);
    - **nothing checks the arrangement:** no number order and no warnings (R55 withdrawn); the list shows what's still unplaced;
    - **a terminal deleted in Draft** leaves its connection empty and the block where it is: nothing moves or closes up by itself (V8, R31).
  - *To look at once built:* KS-01: a boundary number dropped (its field and its dashed panel end), a ring's four numbers on one four-connection block, a run of numbers dropped.

- [x] **E402. Jumpers made in the window, as lanes.** *Built: PR 577.* *Feature (V32, V13). The table's* Jumpers *column, the rail, `strips.ts`.* Drawn in `v2-loose-b3.png` (your sketch of 17:13).
  - **Ruled 17:23,** with 12:54, 14:58 and 16:16:
    - **made in the window:** *J* on picked rows makes one where the blocks can take it. J1 to J5 are the editor's physics, held once; J2 is worded by what it's for (14:58): the blocks, and any between, of one form factor, so the channels line up. J6 is struck (12:54): a tooth out is fine;
    - **drawn as a lane** beside the rows it spans, as a branch graph is: a dot where it bridges, a ring where its tooth is out, a plain line past a row on another level. Every lane is the jumper's red, as the rail draws it; a lane is reused down the strip where spans don't meet; each jumper is named at its head (*J1 · ch 1*);
    - **edited on its lane:** its end dragged to stretch or shorten it, as far as J1 to J5 allow, the reason on hover where it stops; a dot clicked takes its tooth out or puts it back; *Del* takes it off;
    - **drawn a row at a time,** so it scrolls with a long table and follows a dragged row;
    - **its channel** where a side has two, on the lane, the rail and in the pack;
    - **on a switchable level** (V13, 16:16): before a fuse, on the hinge (panel) side; after a disconnect's knife, so opening it switches off everything bridged from it; the other side only where the body has a slot there (E399);
    - **a block can carry several** (16:48), on its levels and channels;
    - on the bill by ways, each one's positions named (a tooth out, or a ready-made bridge); drawn on the rail, layouts and in 3D and the pack; v0.10's wire pack makes them.
  - *To look at once built:* KS-01: J1 across two N blocks with its tooth out over the switched line between them; two fused blocks each carrying two jumpers (J2 before their fuses, J3 across their 0 V levels).

- [x] **E403. The rail under the table, in 2D and 3D.** *Built: PR 575.* *Feature. The window's lower pane.* Drawn in `v2-loose-b3.png`, a block as `v2-anatomy.png`.
  - **Ruled 10:11, 11:32, and 16:48 to 17:08:**
    - **the whole rail, to scale** (16:48): its length, the other parts and strips on it, the space left dimensioned; drawn from the table only, nothing edited on it; a click picks the row;
    - **only what's physically there** (16:59): blocks, markers, jumpers, plates, brackets, partitions, covers; text only where it fits, never overlapping, the rest on hover;
    - ***Markers*, *Jumpers* and *Potentials*** as overlays: potentials as bands in their colours under the blocks, on by default, the name across a band where there's room and along it where the block is narrow; where neither fits, the colour stays and the name is on hover (17:01);
    - **a small arrow at the rail's start,** *field* ↑ and *panel* ↓ (17:08): the window draws every strip field side up (V6), an upright rail laid flat;
    - **the canvas is paper white** in both themes (R47);
    - **3D** (V10; 11:32, the editor stays 2D): the *3D* tab, and *3D…* in the head, frame the rail in the 3D view with the rest of the panel faint; a block picked in either is picked in both; the field side's arrow points the way it faces as mounted.
  - *To look at once built:* KS-01's rail 5: X1, X2, a part, the space left; each overlay; the 3D tab.

- [x] **E404. The property grid, one component, and a block's page.** *Built: PR 575.* *Feature (V12; TS7). A new general component.* Its look in `property-grid.png`, a block's page in `v2-loose-b3.png`.
  - **Ruled 13:23: built once, as a general component, here first.** It knows nothing of terminals: it takes rows (a category, a label, a value, an editor, a mark). Its whole editor set is built at once, from what Draft's *Properties* and *Devices* need, so N11 adds rows, not code.
  - **Ruled 18:17: its look, made more like WPF's:**
    - values only, each in its own editor: text; a drop-down; a number with its unit and ▲▼; a tick; a few choices as buttons (*Levels* 1 · 2 · 3); steps as a bar (*Size*, 2.5 to 35 mm²); a colour swatch; read only; a ↗ link; a collection opening in place, its rows indented;
    - the why in a pane at its foot, with the row's category; no explanation in a value;
    - one row height, faint lines, bold categories that fold, *A↓* and a search at its head; what it's of named in a drop-down at its top, to step to another picked;
    - ■ set here and □ from elsewhere (its strip, a rule, its device), small and faint at the right; several picked: *(mixed)* where they differ, one change setting them all, one undo;
    - hints where wanted, as push-in's ⓘ.
  - **A block's page, down its hierarchy** (11:50), each category narrowing the block: *1 Family* (its connection, the strip's), *2 Size* (the strip's), *3 Levels*, *4 Level n* (*Function*, *Connections*, *Two on* for 3, *Field 1* to *Panel 2*, *Jumpers*), *5 Finish* (*Colour*, *Cover*, *Note*), *The block it comes to* (its generic name, read only, and the project's part number), *Place* (*block 6 of 10 · X1 on rail 5*). The strip's settings are marked *the strip's*; a block's own overrides ■.
  - **A level's function is its terminal's** (V1, 13:27): held on the terminal in Draft (*Type* renamed *Function*, E411). Where the level's built function differs, its row shows both.
  - **Suggestions, never decisions** (V3, 11:24): a size suggested from the largest wire landing on it, ferruled, erring big (V23, 14:52); functions suggested from the drawing; each dashed, never applied, never checked.
  - **The marks** where a stack is chosen and on its page, in that order after the plain stacks: *suggested*; *exotic*, a pill with *usually to order* on hover, never refused (V24); *discouraged*, with its reason (*takes 16 ferruled; a 25 fits only unferruled (class 2)*). None on the bill or the pick list: we don't present what we can't guarantee (13:38).
  - *As drafted:* an exotic block's page has *Split into common blocks* where its stack has a common equivalent: V24's offer (13:38) was Finish's, which concept B hasn't got, so it's a button on the page, never offered unasked.
  - **Push-in's ⓘ** (V25, 14:45), by its connection and in the stack's choice: *Push-in: twin ferrules fit far smaller wires than the block's size; a 2.5 may take only 2 × 0.5 mm².* No twin figures are held, and no loop is assumed.
  - **Colour is the designer's** (C7, 15:54): beige is the standard; any other marks the block exotic, its end plates with it, the reason on hover once it's changed (15:46). Green/yellow, an earth block, only where the designer gives a terminal the earth function: an earth taken on a beige feed-through and run back to the earth bar on the drawing is valid (15:57).
  - **Linked levels,** a toggle where the body has them (V18, 15:47): its connections one potential across its levels; placed by the designer, never generated.
  - *To look at once built:* block 6's page; the editors each tried; three blocks picked, *(mixed)*; a fused level; a blue block marked exotic with its plates; push-in's ⓘ.

- [x] **E405. A strip's settings and its default block.** *Built: PR 575.* *Feature (V2; C3's setting; 17:26).*
  - **Ruled 13:28, 15:50 and 17:26:** a strip's connection, size and colour, its markers' side (field, configurable: 10:19), whether its name shows on its end brackets as a group marker (the project's, and a strip's where it differs), and **its default block**: a plain feed-through in its connection and size, beige, until it's changed (the **+** menu's *D*).
  - **A new strip copies the project's last strip's settings;** a project's first strip asks (R9).
  - Each is changed on the strip, and on a block by exception (■). The strip's page is the property grid (E404).
  - *To look at once built:* a new strip in KS-01; its default changed and used.

- [x] **E406. Runs completed by themselves.** *Built: PR 576.* *Feature (C3, C4, V7). `strips.ts`.*
  - **Ruled 15:50 (ruling 22), 15:52, 16:01 and 16:48:**
    - strips are built left to right, and a block's open side is its right, so **the block to the left dictates the end plate to its right**, its profile and colour;
    - **end plates** go wherever the profile changes and at each run's right end, always, and are counted. There's no option to leave one out: a gap at a profile change is bad practice. This turns round v0.9 E344's taking one off;
    - **end brackets** go at both ends of each run and at every gap (8 mm, E399);
    - **a partition plate** goes wherever a run changes between mains and extra-low voltage, known from the supplies of the numbers either side, in place of the end plate there, standing proud of the block's outline: generated only, never added by hand (16:48); anywhere else none;
    - **every block gets markers;**
    - **a run's length** counts each block's width plus 0.2 mm (C4), wherever it's worked out;
    - their rows say *by itself* (E400).
  - *To look at once built:* KS-01's X1: plates at its profile changes and its end, a partition between its mains and its 24 V blocks, brackets either side of its gap.

- [x] **E407. *Generate from numbers…*: common blocks only.** *Built: PR 576.* *Feature (V32, V3, V22). The window's head.*
  - **Ruled 11:24, 13:33, 14:16 and 15:36 to 15:54:** from the picked numbers, or the strip's unplaced ones, a block each with its numbers on, in number order. **Only common blocks** (your 15:36: anything generated is never exotic, so it's buildable): standard beige, no colours, no spares (C5), no linked bodies (V18); fused levels at 4 mm² (V22).
  - Previewed and ticked line by line before it goes in (V3's *Fill from design rules…*), as one undo. The strip is then the designer's.
  - *To look at once built:* KS-01's unplaced numbers generated, previewed and taken.

- [x] **E408. Spares, covers and notes.** *Built: PR 576.* *Feature (C5, V28).*
  - **Ruled 15:52 (ruling 24):** spares are never offered or generated. A spare is the designer's, placed like any block, with a note of what it's provision for.
  - **Ruled 16:04 (ruling 27): warning covers are the designer's.** The grid shows the mains numbers by their supply, and *Add cover* on picked blocks covers them in one go; nothing is offered or added by itself. Its form is picked: a clip-on cover over a screw block's screw; on push-in, a flash-symbol marker in the marker slot, or a cover across a group. Named generically (*Warning cover, flash symbol, for 2.5 mm² terminal blocks*; *Warning marker, flash symbol*), counted on the bill and the pick list, drawn in 3D and the pack. Nothing is printed on it, so it isn't in the marker export.
  - *To look at once built:* covers added to KS-01's mains blocks, each form.

- [x] **E409. *What this rail takes*.** *Built: PR 576.* *Feature (V16).*
  - **Ruled 13:25:** no bill tab in the window; the bill's one place is Schedules (P22). A read-only fold at the window's foot counts blocks by stack and size, brackets, plates, partitions, markers, jumpers by ways, fuse plugs and covers.
  - *To look at once built:* KS-01's rail 5, its fold against its blocks.

- [x] **E410. Panel draws a rail's strips and slides them.** *Built: PR 578.* *Feature (TS11). `GaLayer.svelte`, `GaProps.svelte`, `ops.ts` (the strip item and its parts go).* Drawn in `v2-panel.png` (its grid's look `property-grid.png`'s).
  - **Ruled 10:11:** a rail's strips are drawn from E413's geometry and slid along it on the canvas, as in the window: one place, two views. A picked strip's Properties are the property grid (E404: the strip, its ends, on its rail), with *Terminals…*; *Terminals…* is on Panel's bar.
  - *To look at once built:* KS-01's backplate C2, a strip slid along rail 3 and the window following.

- [x] **E411. Draft, Design's Parts, Schedules and Check read the rail.** *Built: PR 578.* *Feature (TS12).*
  - **Ruled 13:27 to 17:28:**
    - **Draft:** a terminal's number, its strip and its *Function* (*Type* renamed, V1) stay Draft's; *Split strip after this terminal* goes; a terminal's Properties gets *Terminals…*; renumbering changes markers only. Nothing feeds back into Draft from the window: Draft is the data driver (13:32), and *Update Draft* goes;
    - **Design's Parts:** a strip's row says how many of its numbers are placed (*X1 · 15 of 17 placed, rail 5*), with *Terminals…*;
    - **Schedules:** *Terminals* adds each number's block and connection; *Markers* is still the one place for markers (K2); the bill lists blocks by setup and generic name (V19), with brackets, plates, partitions, markers, jumpers by ways, fuse holders and covers, each counted, and exotic not marked (V24);
    - **Check, in its own window:** a number on a block of another function (V1, kept at 17:28: the panel would be built without the fuse the drawing shows), and a strip over another part or off its rail's end. Nothing on the arrangement (V32). *Show* goes into the window, or to the terminal in Draft.
  - *To look at once built:* KS-01: a fused number put on a feed-through, and Check's line; Schedules' *Terminals* and the bill.

- [x] **E412. Marker exports, two ways.** *Built: PR 578.* *Feature (V29). The* Markers *schedule (SC-2).*
  - **Ruled 16:07 (ruling 28) and 16:59:**
    - *Export*, Ferrule's own tables, fast, in one download: `<ref> terminal markers.csv` (Strip, Run, Channel, Order, Text, Pitch mm, Kind), `<ref> wire markers.csv` (Wire, End, Text, Size mm²) and `<ref> marker counts.csv` (Kind, Pitch or size, Count);
    - *Export as…*, set up each time and not saved: the columns picked from what Ferrule knows and put in order, a header row or none, and comma, semicolon or tab;
    - rows in fitted order, level by level along each run; a marker's text is the number alone (16:59); the strip's name on a bracket only where the strip shows it, as its own *Kind* (*Group*), counted apart.
  - *As drafted:* the format is checked with the two suppliers by sending each the export of one example.
  - *To look at once built:* KS-01's export: a two-level run's markers in fitted order, its group markers apart.

- [x] **E413. One geometry, drawn in four places.** *Built: PR 579.* *Feature (TS13; your scope of 10:58). The geometry in the core (`strips.ts`, R22); `GaLayer.svelte`; `buildpack.ts` and `PackPrint.svelte`; `panel3d.ts` and `partmodels.ts` (`stripModel()`).*
  - **Ruled 10:58 and 16:49:**
    - **a block's geometry** is worked out once, from its setup: its width, each level's outline and step, where its markers, clamps and inserts sit;
    - **the window** (E403);
    - **layouts:** each strip's blocks, brackets, plates and partitions at the layout's scale; each level's number on the one line as its marker reads (E361); a fuse or a knife marked beside its own number; jumpers (E402); gaps dimensioned where Annotate places them;
    - **the build pack:** the pick list by setup (*12 × Fused / Feed-through, 2.5 mm², push-in, beige; 12 fuse holders*); **the table feeds its fitting steps** (16:49): its rows in rail order, piece by piece, each block's markers by level, its jumpers and covers, the terminal changes alongside; the rail named as the layout names it (E390);
    - **3D:** from the setup: levels stepped by count, clamps by connection, a fuse holder or a lever on its level, markers on the field side, 8 mm brackets carrying the group marker, plates and partitions, jumpers in their channels, covers, each strip where its rail has it.
  - *To look at once built:* KS-01's layouts, pack and 3D, each against the window.

- [x] **E426. The line feeding a rail-fed lamp test shows its flow.** *Built: PR 578.* *Fix. Simulate. `flow.ts` (`flowOnPage()`): a lamp's test terminal fed from a rail by name (v0.8 E142) has no wire drawn to the rail, so on the rail's sheet nothing drew current off the line, and its wire showed no flow.*
  - **Logged 24 Dec 2026, 14:38, and ruled 14:48 for this build's fifth PR:** KS-01's sheet 1 in Simulate, LAMP TEST (B1-43) held: no current flow shown on the LT line out of B1-43, though it lights P1-64 through its test terminal.
  - *To look at once built:* KS-01's sheet 1 in Simulate, LAMP TEST held, TESTED's test feed set *From a rail (LT)*: the line from B1-43 into LT, and along the rail, shows its current.

## N11 and N1: the rest of the app to the new standard, and Design's data

*Logged 23 Dec 2026, on your word, from QA 0.9.128's **N11** (ruled 18:05 as drafted, without a review first, as the property grid is now designed in V2; its concepts ruled good at 18:12) and **N1**'s boards (held 22 Dec, ruled board by board 18:20 to 18:57), with **E296**'s look (board 5) and **E320**, closed by E419 to E423. Both are looked into in `qa-v0.9.128-findings.md`. **Ruled** is your word; **as drafted** is Claude's, to strike or change. Pointers are as read at 0.9.128. **For v0.9's twelfth build,** after V2's, which builds the property grid (E404). R54's pattern now reaches every window these take up.*

*Their mock-ups: `n11-props.png`, `n11-devices.png`, `n11-check.png`, `n11-todraw.png` and `property-grid.png`; and N1's boards in `mockups\n1-review\`: `n1-1b-plant-grid.png` (board 1 as redrawn at 18:45, in place of `n1-1-plant-grid.png`), `n1-2-network-grid.png`, `n1-3-make-a-set.png`, `n1-4-import-review.png`, `n1-5-description-from-tag.png` and `n1-6-import-matching.png`; `n1-7-matrix-sheet.png` is struck. **They're rough concepts** (your 18:12 and 18:58): each shows its change, not its window as it is now, and some don't show the day's later rulings. The builder keeps each window's current UX and adds the change, and where a picture and an entry differ, the entry wins.*

- [x] **E414. Draft's and Panel's Properties as the property grid.** *Built: PR 585.* *Feature (N11). `Props.svelte` (a stacked form of labelled boxes, a section for each kind of part), `GaProps.svelte`, `DeviceBox.svelte`.* Drawn in `n11-props.png`, its look `property-grid.png`'s.
  - **Ruled 18:05 and 18:17:** every kind of part's settings as rows for E404's grid, in categories (a coil: *Part*, *Tag and text*, *Device*, *Terminals*, *Contacts*, *Look*). Values only, the why in the pane (*R1-30*, not *R1-30 · given by Renumber*); ■ set here and □ from elsewhere (its symbol, its device, Renumber); several picked, *(mixed)*; terminals and contacts as collections opening in place, a contact's place a ↗ link to it.
  - Everything each section edits today is kept.
  - **Ruled 25 Dec 2026, 05:58:** in and built, as a build of its own (the twelfth build parked it with E415). **Each property's selector follows the terminals' page** (E404): a selection row for a small fixed set of short choices (*Levels 1 · 2 · 3*); a steps bar for ordered values on a fixed, standard series (wire sizes); a drop-down for a longer list, or one that grows from the project, **and for a rating** (06:01: makers' ratings vary, *1, 3, 5, 6, 10 A*, so a rating is a figure typed or picked from a drop-down, never a bar); a tick for on or off; a number for a free figure; swatches for colours. The grid gains multi-line text and pictures (for a device's notes and pictures, E415), for any grid to use after.
  - **Ruled 25 Dec 2026, 06:26:** to streamline data entry and setting up, think through **which settings can come from a list made ready, or a combo of free text and a list** (typed, or picked from the list), and keep **the hierarchy trickling down**: what's set higher narrows what's offered under it (a part's kind its devices, a device's kind its ratings, its maker its part numbers, AC or DC its voltages), as the terminals' page narrows *Family*, *Size*, *Levels*.
  - **Ruled 25 Dec 2026, 06:46** (with a picture of WPF's grid): **remember WPF's: clean and simple**, no boxing round everything, a simple grid with one experience throughout, its columns one width. Keep each selector (*0 1 2 3* for poles is good), but toned down: **a box round only the option picked**, so it's less cluttered.
  - **Ruled 25 Dec 2026, 07:02:** a list under its row (ratings) takes too much room: **a combo is a drop-down**, typed, or picked from its list dropped over the rows.
  - **Ruled 25 Dec 2026, 08:24:** ***Where*, *Fixing* and *Symbol* should all be drop-downs**: they don't work well as selections, too much space taken up.
  - *To look at once built:* each kind of part in KS-01, one picked and three.

- [x] **E415. Devices: *Compact*, and a device's page as the property grid.** *Built: PR 584.* *Feature (N11). `DevicesWindow.svelte`, `DeviceProps.svelte`.* Drawn in `n11-devices.png`.
  - **Ruled 18:05:** the list on E383's parent list, with *Compact* (P21) and its columns named (*Name*, *What it is*, *Used by*, Check); a device's page as rows for E404's grid, in its categories (*What it is*, *Electrical*, *Size and print*, *Terminals*, *Notes and pictures*, and the rest it has), everything it edits today kept.
  - **Ruled 25 Dec 2026, 05:58:** in and built, with E414, its selectors as E414's line of 05:58 says.
  - **Ruled 25 Dec 2026, 06:26:** its settings as E414's line of 06:26 says: from a list made ready, or a combo, each list narrowed by what's set above it.
  - **Ruled 25 Dec 2026, 06:46:** its look as E414's line of 06:46 says: WPF's, clean, a box round only the option picked.
  - **Ruled 25 Dec 2026, 07:20:** *Takes* would read better as ***Voltage***, and *AC or DC* and the rest as ***Current flow***. ***Poles*** can be boxed options, as *AC · DC · Either* are.
  - **Ruled 25 Dec 2026, 07:21:** *What it is* may read better as ***Description***.
  - **Ruled 25 Dec 2026, 07:44:** a **transformer is AC only**. Have the logical checks for property settings been considered? It might need a logic sweep.
  - **Ruled 25 Dec 2026, 08:00:** *BBMD* and the rest **are only presented as options once the required option is set**.
  - *To look at once built:* the Devices window, *Compact* on and off; a relay's page.

- [x] **E416. Check: a search, and its kinds as chips with counts.** *Built: PR 582.* *Feature (N11). `ChecksDialog.svelte`, `CHECK_GROUP_NAMES` (`checks.ts`).* Drawn in `n11-check.png`, its left half.
  - **Ruled 18:05:** a search at its head, by tag, text or sheet; its kinds (*Wiring*, *Numbering and tags*, *Supplies and loads*, *Devices*, *Plant and controller*, *Network*, *Panel*) as chips with counts that follow the search (P2), and as headings that fold, with their counts; its levels as now. *As found:* Check was looked at only as one of Design's windows in the Design review (E319); this is its search (*weren't we updating Check?*).
  - *To look at once built:* KS-01's Check, *R1-* searched.

- [x] **E417. Supplies: each row's lines under its name.** *Built: PR 582.* *Feature (N11). `SuppliesDialog.svelte`.* Drawn in `n11-check.png`, its right half, which shows only the change.
  - **Ruled 18:05:** each list row shows its lines' names and numbers under its name, each with its colour (*L 1 · N 2*, *24V 3 · 0V 4*), so a line is found from the list. Everything else in Supplies is kept as now (18:12): its page, its settings, its *Switched by* (and E396's *Through*).
  - *To look at once built:* KS-01's Supplies list.

- [x] **E418. *To draw*: a list and a page.** *Built: PR 582.* *Feature (N11). `ToDrawView.svelte` (one column of rows by plant, network and equipment).* Drawn in `n11-todraw.png`.
  - **Ruled 18:05,** as Supplies has it: the list by plant, network and equipment (field plant, panel plant, modules, network runs, equipment), with what's left, ● left or ✓ drawn, and *Place* on each; the page, the picked plant's points: their IO badges in their colours, their channels and ways, what each needs placing and where it's been placed, with *Place* for what's left. Everything *To draw* does today is kept.
  - *To look at once built:* KS-01's *To draw*, a fan picked.

- [x] **E419. Plant as a grid.** *Built: PR 580.* *Feature (N1, board 1, redrawn as `n1-1b-plant-grid.png`). A new grid view beside `PlantList.svelte` (E318's compact list), `importpoints.ts`, the clipboard.*
  - **Ruled 22 Dec, 20:11: the grid is a view of its own,** led by the data, for configuration and setting up, with easy copy and paste, import and export; the list and its pages stay for everything else.
  - **Ruled 23 Dec, 18:38 to 18:45:**
    - *List | Grid* in Equipment's head;
    - **one row a point,** a plant's tag and description repeated grey on its other rows; the columns *Tag*, *Description*, *Point*, *IO type*, *What kind*, *Signal*, *Terminals*, *Channel*, *Device* and *Network*, chosen with *Columns ▾*;
    - **drop-downs filtered by the row,** the hierarchy, as everywhere;
    - **a wrong value is kept as typed and flagged,** with the fix offered as what's meant: *NO doesn't suit an analogue input. You may want Return* [*Use it*]. Check counts it;
    - ***Group by: System*:** *System* is a column like any other; grouped by it, it's taken from view and its value is each group's heading; ungrouped, it's a column again;
    - **Ctrl+C and Ctrl+V with a spreadsheet:** a copy across groups copies the rows with their *System*, the headings and empty rows not copied. **A paste opens the import's review first** (E422), and nothing goes in until it's taken (your words: a catch step before data is polluted, better than an undo after). Pasted rows whose tags are already in the project are read as changes, not new plant;
    - **Ctrl+D opens Duplicate ×n** on the picked rows' plant, as Ctrl+D copies in Panel (v0.8 E191); there's no fill down (struck at 18:38: Ctrl+C and Ctrl+V are plenty);
    - **the empty row at a system's foot:** a point on the plant above, or a new plant's tag; never copied;
    - **the *Terminals* cell:** its drop-down offers the usual sets for the point's form (*Sig=Signal Ret=Return* for an AI, *C=Common NO=NO* for a volt-free contact), and at its foot *Set up its terminals…*, opening the point's terminals fly-out over the grid (P19), so the syntax needn't be remembered;
    - **matched by tag:** a plant's rows by its tag, a point by its name;
    - the Needs line where it is now, above the footer; the keys along the foot brief (18:45): *Enter* edits · *Ctrl+C, Ctrl+V* copy and paste · *Ctrl+D* Duplicate ×n · *Ctrl+Z* undo;
    - each change one undo.
  - *To look at once built:* KS-01's plant as a grid: rows pasted from a spreadsheet through the review; a wrong role fixed from its flag; *Group by: System* on and off; *Set up its terminals…*.

- [x] **E420. Networks as a grid.** *Built: PR 581.* *Feature (N1, board 2: `n1-2-network-grid.png`). `NetworkView.svelte`, `network.ts`.*
  - **Ruled 18:47, as drawn, with E419's rulings,** as it's the same grid: *Diagram | Grid* in Network's head; one row a device; *From*, *~ drawing* or *Design only* (E376); a set as one row (*RC-001 … 012*, its addresses as ranges), opening to a row each (v0.8 E299); *On, at its port* by description, then port, each port with what's on it; a clashing address flagged with the next free offered (*Use it*); *Design only* rows flagged; grouped by network, the *Network* column taken from view and each group headed with the network's protocol, kind, what it hangs off and its subnet or baud; a paste through the review (E422); the empty row at a network's foot; *Duplicate ×n…* in its head in place of *Make a set…* (E421).
  - *To look at once built:* KS-01's networks as a grid.

- [x] **E421. Duplicate ×n on networks.** *Built: PR 581.* *Feature (N1, board 3, as Duplicate ×n). `DuplicateDialog.svelte` (E314), `network.ts`.*
  - **Ruled 18:49** (your 18:26: *make a set, the same feature as Duplicate?*): one feature, Duplicate ×n, its tag and ranges as they are. Copying a device on a network, it also:
    - counts on its addresses: IP address, device instance, and device name (*Room controller {n}*, its count);
    - asks how the copies are kept: *a set*, one row on its network that opens to a row each (v0.8 E299), or *each on its own*;
    - warns of addresses past the network's range (*10.10.6.0 to 10.10.6.5 are past the network's .255*), with *Widen it to /23*, or start lower;
    - lists every copy as it'll be made, with its addresses, none hidden (F4), checked as it's made (free tags, free instances, no address taken, its points and terminals with each).
  - Duplicate's own button makes them, one undo; it opens from Ctrl+D or *Duplicate ×n…* in the network's head. *Make a set…* goes. `n1-3-make-a-set.png` shows a window of its own: it's Duplicate's.
  - *To look at once built:* a room controller duplicated twelve times as a set, and as twelve.

- [x] **E422. The import's review.** *Built: PR 580.* *Feature (N1, board 4: `n1-4-import-review.png`). The Import window (E300), `StartFrom.svelte`, `importpoints.ts`.*
  - **Ruled 18:53, with your 18:26 and 18:51:**
    - chips with counts: *Add*, *Change*, *Rename*, *Same*, *Problem*, *Not in the file*, with *114 the same, not shown · Show them*;
    - *To start*: adds, changes and renames *Take*, problems *Skip*, not in the file *Keep*; and *For what's picked*: *Take*, *Keep*, *Skip*;
    - each row's *Take | Keep | Skip* and what it is; example rows (tags starting `#`) skipped and said;
    - a rename offered as *Add it as new*;
    - **every row's cells edited in place before it's taken** (18:51), not only a problem's: the row is reviewed again as it changes (a *Change* edited back becomes *Same*); the edits go in with what's taken, and the file is left as it is;
    - a problem's fix buttons (*Read it as AI*, *Make it Return*), its message offering what's meant (*you may want Return*);
    - the foot: *Takes 38 adds, 6 changes and 1 rename · keeps 3 not in the file · skips 2 problems · one undo*, then *Take 45 rows*;
    - the same review for a paste (E419), and for a network sheet (E340's).
  - *To look at once built:* a points sheet imported into a copy of KS-01: a problem fixed in place, a row edited before it's taken.

- [x] **E423. The import's matching.** *Built: PR 580.* *Feature (N1, board 6: `n1-6-import-matching.png`). The Import window, `importpoints.ts`.*
  - **Ruled 22 Dec 20:11, 20:21 and 20:57, and 23 Dec 18:57, as drawn:**
    - its columns to Ferrule's fields, suggested from their headings for you to check, each changeable, with its note (*not taken: one controller here*, *1/ dropped: module 1 is A16-7*);
    - its values to Ferrule's words, only those not Ferrule's already, an unclear one asked (*an NTC 10k is a curve: which?*);
    - its first rows, as Ferrule will read them;
    - its rows: the headings found (on row 3, the title above not taken), section titles not taken, a plant's later rows taking the row above's tag where it's left empty, *tbc* addresses taken with no channel, for *Suggest*;
    - a column holding two things: the point read as what follows the plant's description, else split by a character picked, or taken whole as the point's name;
    - matched afresh for each file, nothing kept for next time (20:21); no matrix sheets (20:57);
    - the foot's count (*9 columns, 7 taken · 5 values matched, 1 to answer*) and *Review the 164 rows* (E422).
  - *To look at once built:* a points list laid out its own way, matched and reviewed.

- [x] **E424. Schedules as a read-only grid.** *Built: PR 583.* *Feature (N11). `SchedulesDialog.svelte` (eleven HTML tables, read only, copied out only as a CSV download).*
  - **Ruled 18:05:** E419's grid, read only: cells picked by click and drag, with Shift and Ctrl as a spreadsheet's; Ctrl+C copies them as rows and columns a spreadsheet pastes straight in, with the column heads; *Download CSV* stays. Everything Schedules shows today is kept.
  - *To look at once built:* a schedule's cells copied into a spreadsheet.

- [x] **E425. Draft's *Table* as the grid.** *Built: PR 583.* *Feature (N11). `TableView.svelte` (every element a row, with filters and find and replace).*
  - **Ruled 18:05:** E419's grid, with a list down its side by kind or sheet; its filters and its find and replace kept.
  - *To look at once built:* KS-01's Table, by kind and by sheet.

- [x] **E427. Panel's exports in one *Export* menu.** *Built: PR 585.* *Tweak. Panel's bar (`EditorView.svelte`): *Export label plates…*, *Export layouts…* and *Export build pack…* are three buttons, wrapping the bar onto a second line.*
  - **Ruled 25 Dec 2026, 08:45** (with a picture of Panel's bar): merge all Panel export buttons into one button, with a drop-down, *Export*.
  - *To look at once built:* Panel's bar; *Export*'s three items, each exporting as its button did.

- [x] **E428. No *Compact* toggle: a list is one line where it's wide enough, and wraps where it isn't.** *Built: PR 586.* *Tweak, turning round P21 (R54). `DesignList.svelte` (Equipment, Parts, Devices), the Controller view's list, the Network view's list, `CompactSwitch.svelte`.*
  - **Ruled 25 Dec 2026, 08:51** (with pictures of 0.9.128's Equipment, Parts and Controller lists): compact mode in Equipment is just better all round. We might not need the *Compact* toggle: copy the way Equipment works when its width gets small, and remove the toggle. Wide enough to fit its contents, compact; too skinny, it starts to expand down to fit them, as Equipment does now. The toggle on Controller is pointless: compact is the only good display there. Network follows the same as Equipment.
  - *To look at once built:* Equipment, Parts, Devices, Controller and Network, each wide and narrow.
- [x] **E429. Panel's views in one menu, *Arrange as net* under *Net*.** *Built: PR 586.* *Tweak. Panel's and Simulate's bar (`EditorView.svelte`): *Net*, *Door*, *Backplate* and *Field* are four buttons side by side, and *Arrange as net* a fifth on Net (LA-94, LA-83), wrapping the bar onto a second line. `MenuButton.svelte` (P23).*
  - **Ruled 25 Dec 2026, 09:21** (with a picture of Panel's bar on Net, *Arrange as net* wrapped onto a line of its own): *Net*, *Door*, *Backplate* and *Field* arranged under one drop-down, with *Arrange as net* a subheading for the Net view. They take up a significant amount of space in the top bar for one essential setting.
  - *To look at once built:* Panel's bar on each view, and Simulate's; the menu with *Arrange as net* under *Net*, on Net and on another view.

## From the QA of 0.9.145

*Logged 25 Dec 2026 from your QA of v0.9.145 (your notes in chat, 14:46 to 16:32, with your pictures; the terminals' models against your photograph of a strip and a sensor row, 17:52 to 18:38; Markers in Schedules, 19:48; your makers' models, 19:19 to 20:53; a supply's terminals and notes for the builder, 19:53 to 20:57; the terminals' details, every block on mock-ups 19a to 19k, a benchmark strip from your photograph and the build pack, 21:05 to 23:02). **Ruled** is your word; **as drafted** is Claude's, to strike or change; **to rule** waits on your word, put to you one at a time (the six ruled 15:37 to 15:43; E432's at 15:51, from its mock-up; the Table's questions and the fourteen mock-ups, 16:43 to 17:02). Concept mock-ups of the interface changes, 01 to 14, are in `mockups\qa145\`, those with a fix redrawn after their rulings; of the terminals, 15 to 21 (19a to 19k every block, one board a family, as of 22:40; 20 the benchmark strip; 21 the build pack), with `terminals-prototype.patch`, the prototype they were shot from; 15 to 18 are superseded where 19a to 21 redraw them. Pointers are as read at 0.9.145 (the `v0.9.145` tag, PR 586). For v0.9's fourteenth build, on your word.*

### Properties

- [x] **E430. Properties' head holds what the part is; no *Part* group.** *Built: PR 587.* *Tweak. `Props.svelte` (the head's title; the *Part* group's Kind, Where and Zone, l.180 to 186), `GaProps.svelte` the same.* *Your words (14:46):* Plant view is put at the top as the title; it doesn't appear to provide any value being written. It's also shown in Part → Kind: read-only info, shown twice. Part seems to be read-only info, which could be presented in the header section rather than a properties group.
  - *As drafted:* the head says what it is (*Plant view*), with where it is and its zone on a line under it, each whole on hover. The *Part* group goes, and nothing says the same thing twice. Several picked, the head says how many, as now.
  - *To look at once built:* Draft's and Panel's Properties, one picked and several.
  - **Ruled 16:49, on mock-up 01:** as drawn: the head says what it is, then where it is and its zone; no *Part* group.
- [x] **E431. A value cut short shows the whole of it on hover.** *Built: PR 587.* *Fix. `PropGrid.svelte` (read rows and a drop-down's text at rest carry no `title`; links do, since E414).* *Your words:* Where is cut off and there's no on-hover show-all, so it's impossible to read the entire thing. Device is cut off.
  - *As drafted:* every value the grid cuts short, whatever its editor, shows the whole of it on hover.
  - *To look at once built:* a plant view's *Where*; a coil's *Device*.
  - **Ruled 16:49, on mock-up 01:** as drawn.
- [x] **E432. *New…* in the *Device* group's heading; *Delete* beside the head.** *Built: PR 587.* *Tweak. `Props.svelte` (*New…* beside the device's drop-down, *Delete* at the foot), `GaProps.svelte`.* *Your words:* New could be tucked into the header for Device. Delete could be moved either next to the title or the search; it seems like an afterthought tucked at the bottom as it is, because it's not a property.
  - *As drafted:* *New…* a small button at the right of the *Device* heading. *Delete* an icon button at the right of the head (the part's name), its hover saying what goes; Del still deletes.
  - **Ruled 15:51** (with a picture of mock-up 1): *Delete* sits beside the head.
  - **Ruled 16:49, on mock-up 01:** *New…* in the *Device* heading, as drawn.
- [x] **E433. *Terminals on* a drop-down, as the rule has it.** *Built: PR 587.* *Fix. `Props.svelte` l.405 (a choices row of four written by hand, past `chooserFor`'s rule in `partpage.ts`).* *Your words:* Terminals on has to fit over two lines, breaching our rule that a selection with long names would just be a drop-down.
  - *As drafted:* *Terminals on* goes by the 08:24 rule: four names don't fit on one line, so a drop-down. Every choices row written by hand is checked against the same rule.
  - **Ruled 16:51, on mock-up 02:** as drawn.
- [x] **E434. A plant view's *Groups* in the grid's style.** *Built: PR 587.* *Fix. `Props.svelte` l.408 (the *Groups* table: plain drop-downs for *Side*).* *Your words:* the group dropdown for side/top etc. didn't get the same formatting treatment.
  - *As drafted:* the table's *Side* drop-downs are drawn as the grid's own.
  - **Ruled 16:51, on mock-up 02:** as drawn.
- [x] **E435. Swatches on a lamp's colour and a terminal's.** *Built: PR 587.* *Fix. `partpage.ts` (`paramRows`: a lamp's colour a plain drop-down, its swatches lost with E414); the block's *Colour* in the Terminals window.* *Your words:* the colour dropdown no longer shows the swatches for lamp colours. No colour swatches on the terminal colour dropdown.
  - *As drafted:* a colour picked from a list shows its swatch at rest and in the list, as a supply's does.
  - **Ruled 16:52, on mock-up 03:** as drawn, with the Terminals window's block colour list showing its swatches too.
- [x] **E436. The supply picker looks like the grid's drop-downs, and stays on the screen.** *Built: PR 587.* *Fix. The supply row's held editor (`Props.svelte`).* *Your words:* swatches are shown for supplies, but the formatting of the dropdown at rest doesn't match the rest of the design, and the list expands off the edge of the screen.
  - *As drafted:* at rest it's drawn as the grid's other drop-downs, with its swatch. Its list opens within the window, moved left or up to fit, and scrolls where it's long.
  - **Ruled 16:52, on mock-up 03:** as drawn.
- [x] **E437. The squares at a row's right.** *Built: PR 587.* *Tweak. `PropGrid.svelte` l.70 (■ set here, □ from elsewhere, said only on hover).* *Your words:* the squares at the far right edge aren't well explained; they're confusing, with no idea what they do.
  - **Ruled 15:37, as suggested:** they go. A setting that comes from elsewhere (its device, its strip) reads faint. With its row picked, the pane under the grid says where it comes from, with *Reset* where it's set here.
- [x] **E438. Several picked: the device and every setting they share in the grid.** *Built: PR 587.* *Fix. `Props.svelte` (several picked: the device's row above the grid, in the old form), `partpage.ts` (`sharedRows`: only the drawn settings, so *Tag fixed*, *Label width* and the rest aren't offered).* *Your words:* multiple parts selected only half uses the new properties. When selecting multiple, shouldn't shared properties like Tag fixed be editable? Currently only Type.
  - *As drafted:* the device a row in the grid, *(mixed)* where they differ, *New…* in its heading (E432). Every setting all the picked parts have is a row, *(mixed)* where they differ, and set for all of them at once.
  - **Ruled 16:53, on mock-up 04:** as drawn.
- [x] **E439. A wire's Properties as the grid, one wire or several.** *Built: PR 588.* *Feature. `WireProps.svelte` (the old form; named in the thirteenth build's §7).* *Your words:* selecting multiple wires went back to the old style of properties pop-up. Wire uses old properties.
  - *As drafted:* a wire's settings as rows in groups (its number, cable, size, colour, kind and what it shows), its notes in the pane under the grid. Several wires as several parts (E438). *Reset route* and *Delete* placed as in E432.
  - **Ruled 16:53, on mock-up 04:** as drawn.
- [x] **E440. *Rotation* a drop-down where a thing turns, and no row where it doesn't.** *Built: PR 587.* *Tweak. `Props.svelte` l.540 (*Rotation* a read row on every part, last in *Look*; R turns it), `GaProps.svelte` l.417 (a *Rotate (R)* link).* *Your words:* we have a rotation option? Allow rotatable items to be rotated here (a dropdown of 0, 90, 180, 270) instead of a button to click to rotate. (14:52) Rotation is always at the bottom of Properties for a lot of parts that don't take a rotation: it's redundant and irrelevant information.
  - *As drafted:* *Rotation* a drop-down of the turns a thing takes (0°, 90°, 180°, 270°), in Draft and Panel, one picked or several (*(mixed)*); R still turns it a quarter. Where a thing doesn't turn, there's no *Rotation* row.
  - **Ruled 16:49 and 16:51, on mock-ups 01 and 02:** as drawn: a drop-down of the turns it takes, and no row on a plant view, which doesn't turn.
- [x] **E441. Properties show only what applies.** *Built: PR 587.* *Tweak. `partpage.ts` (`paramRows`: a setting that doesn't apply is a read row, *Doesn't apply to this…*, since E414), `Props.svelte`, `GaProps.svelte`, `DeviceProps.svelte`.* *Your words (14:52):* I assume there are more cases of this (Rotation shown where it's irrelevant). (15:24) *Cut-out* as a property on a relay? We really need to isolate all of these redundant properties fields that have been scattered like this.
  - *As drafted:* a sweep of every grid (Draft's, Panel's, a device's page, the Terminals window's), taking out each row that can't be set and tells nothing about the one picked: a setting that doesn't apply to its kind, a fact the head already says (E430). A setting kept from before that no longer applies stays, warned, as E415 has it.
  - **Ruled 16:49 and 16:51, on mock-ups 01 and 02:** as drawn: *Rotation* only where a thing turns; one *Width* row, *Fit to sheet* beside it.
- [x] **E442. A timer's letter.** *Built: PR 587.* *Tweak. The coil's *Type* (*Relay (R)*, *Contactor (C)*, *Timer (R)*), E288's letters.* *Your words:* relay (R), contactor (C), timer (shouldn't this be T?).
  - *As found:* E288 gave relays R and contactors C; a timer is a time relay, so R. T alone isn't taken (TX is a transformer, TS a temperature switch).
  - **Ruled 15:37, as suggested:** T for timers (R1-12 a relay, T1-12 a timer), read at a glance (R53). It changes E288's letter for a timer (`symbols.ts` l.1372, *Timer (R)*); Renumber gives T to each timer's coil and its contacts follow.

### Terminals

- [x] **E443. The size bar shows the size while it's dragged.** *Built: PR 587.* *Fix. `PropGrid.svelte` (a steps bar shows and sets its value on `change` only).* *Your words:* when you drag on the size slider, you don't see the new size until you let go, so you don't know what value you'll get.
  - *As drafted:* the size beside the bar follows the drag; it's set when let go, as now.
  - **Ruled 16:54, on mock-up 05:** as drawn.
- [x] **E444. No *Add cover* button.** *Built: PR 591.* *Tweak. `TerminalsWindow.svelte` (a block's page's foot: *Add cover ▾*).* *Your words:* add cover as a button at the bottom makes no sense; you can already set the cover in the properties.
  - *As drafted:* the button goes; a cover is set in the block's properties. *Make it the strip's default* stays.
  - **Ruled 16:54, on mock-up 05:** as drawn.
- [x] **E445. The Terminals window's sections fill it as it grows.** *Built: PR 591.* *Fix. `TerminalsWindow.svelte` (its sections' heights fixed).* *Your words:* expanding the window down doesn't expand the sections, it just gives a blank section at the bottom.
  - *As drafted:* the table and the block's page take the height the window is given.
- [x] **E446. A strip's connection reaches its blocks, as its size does.** *Built: PR 591.* *Fix. The strip's settings (size reaches its blocks, connection doesn't), `termrules.ts` l.188 (*a screw block in a push-in strip* is discouraged).* *Your words:* changing the strip connection type doesn't update all the terminals in the strip; updating the strip size does. Terminal block, screw, 2.5 mm², feed-through is a standard block, no? But it's showing as discouraged.
  - *As found:* that block is marked *discouraged* because it's a screw block in a push-in strip (its hover says so): the strip's connection changed and the block kept its own.
  - *As drafted:* changing a strip's connection changes its blocks' as changing its size does, so a standard block is no longer marked.
- [x] **E447. Jumpers from the window's bar.** *Built: PR 591.* *Tweak. `TerminalsWindow.svelte` (J on picked rows is the only way in).* *Your words:* can't add jumpers; either it can't be done, or I can't easily find how. Either way not good. (Later: figured out how to add a jumper.)
  - *As drafted:* *Jumper* a button on the window's bar, lit when rows of one strip are picked, its hover saying J does the same.
  - **Ruled 16:54, on mock-up 05:** *Jumper* on the window's bar, lit when rows are picked; J the same.
- [x] **E448. A jumper across another potential takes its tooth out.** *Built: PR 591.* *Feature. `jumpers.ts` (a tooth comes out only where a row between wasn't picked, or where clicked, E402).* *Your words:* shouldn't it automatically take teeth out for terminals with different potentials or signals?
  - *As found:* a jumper joins nothing (E398): the drawing says what's joined, so a tooth left in across another potential bridges what the drawing keeps apart.
  - **Ruled 15:38, as suggested:** when a jumper is made or stretched, a block at another potential than the jumper's first gets its tooth out, following what the drawing says; a tooth put back there is flagged by Check.
- [x] **E449. An earth block has no marker unless given one.** *Built: PR 591.* *Feature. A block's markers (`strips.ts`), drawn in `termdraw.ts`, counted in the pack.* *Your words:* 1-13, Gn/Yl earth linked terminals don't typically show their markers, or don't have a marker; there's no marker on Draft. No way to turn this off, or off by default on the terminal.
  - *As drafted:* an earth block carries no marker by default. A block's *Marker* setting turns its marker on or off, and the pack's count of markers follows.
  - **Ruled 16:54, on mock-up 05:** as drawn: the block's *Marker* setting turns its marker on or off.
- [x] **E450. Shift-click picks a range in the table.** *Built: PR 591.* *Fix. `TerminalsWindow.svelte` (a row's click: Ctrl adds one, Shift does nothing).* *Your words:* shift + click in the terminal table doesn't multiselect a range.
  - *As drafted:* Shift-click picks every row from the last picked to the one clicked, as the app's other lists do.
  - **Ruled 16:54, on mock-up 05:** as drawn.
- [x] **E451. Ctrl+Z undoes what the window's keys did.** *Built: PR 591.* *Fix. `TerminalsWindow.svelte` l.155 (D, Enter and G insert a row; Ctrl+Z doesn't reach the editor's undo from the window).* *Your words (14:49):* pressed D to add a row; Ctrl+Z did not undo it.
  - *As drafted:* with the window focused, Ctrl+Z undoes and Ctrl+Y redoes every change made in it.
- [x] **E452. A worked-out panel end, and an earth's.** *Built: PR 591.* *Tweak. `termnums.ts` (`workedEnds`: only a boundary terminal's number is carried to its panel ends, `params.onBlock`).* *Your words (14:48):* for earth, Panel 1 shows as free, but for potential terminals, Panel 1 shows as a copy of the same potential, but this is editable?
  - *As found:* where a level's field number is a boundary terminal, its panel ends show that number dashed, worked out (its hover says so). Typing there places a number of your own over it; emptying it brings the worked one back. An earth terminal isn't a boundary terminal on the drawing, so nothing is worked out: *free*.
  - **Ruled 15:39, as suggested:** an earth's panel end is worked out as a potential's is, so the two read alike. A worked-out end stays one you can type over, its hover saying so.

### The terminals' models and graphics

- [x] **E453. The terminals' 3D models brought up to date.** *Built: PR 592.* *Feature. `partmodels.ts`, `models3d.ts` (the blocks' models, generic: R45).* *Your words:* terminal models need drastically updating to bring them up to speed. (With a maker's STEP model of a 2.5 mm² screw disconnect block, to update the models from; others to follow.)
  - *As drafted:* each kind's model at true proportions (the reference: 5.1 mm wide, 60 mm across the rail, 46.5 mm deep, as your table has it at 18:47; its model measures 59.3 by 47.8 with its foot), with the features a builder knows a block by: its clamp's screw or push-in opening and release, the marker slot, the disconnect's lever, the fuse carrier, stepped levels. Generic, from references kept in the folder as `ref-*-not-for-repo`, read and never brought in (R45).
  - **Ruled 17:52, on mock-up 15** (the 3D models): "much better and much more accurate." Its aim is E478's.
  - **Ruled 18:07 to 18:26, on your photograph of a strip, your marked-up picture of it and two side views:** a single-level screw block is as its side view has it: a tower each side with its screw nearer the middle, a short deep valley between, its marker on the field end's tower. In the valley, its jumper slots 1 to 3, square, round, square. Its disconnect is short (*your words:* disconnects are too long): a lever beside field 1, lying a little proud on the field tower, which carries on over the valley; its blade reaches into the valley beside slot 3, which stays free (*turned round at 22:19, below:* its jumper slot after its knife, toward the field). Mock-ups made on the photo's strip, a copy of the prototype on scratch.
  - **Ruled 18:50, on your marked-up picture of a screw earth block** (*your words:* your model for the earth terminal isn't accurate): a cage screw on each tower, and in the middle of its valley the screw that tightens it to the rail; no jumper slots there. Green, with a yellow stripe down one side.
  - **Ruled 19:02, on your pictures of a screw fuse block** (18:37 to 18:50; the most common and cost-effective one, *your words*): fitted with its lever at the field end, hinged at the panel end. *Your words:* I think I've only seen screw fuse blocks installed with the lever facing the field end, so it hinges at the panel end; this is also due to the non-hinge end having the marker slot, so that faces the field. Its marker is at its field end whatever its strip's markers side. *As drafted,* its shape: a taller flat top, a screw near each end, a window onto its fuse between them with a lamp for a blown fuse, its lever standing out past its field end; 8 mm wide at 4 mm² (the figures have it).
  - **Ruled 19:27 to 20:53, the models refitted to your makers' models** (16 sent at 19:19, two at 19:27, two at 19:42; your pictures 20:06 to 20:53; mock-up 18):
    - **Two-level screw blocks each their own shape, by size:** a compact one at 2.5 mm² (69.5 long, its head between a lower tower each end) and its disconnect (72.5, a taller head); a long one at 4 mm² (95.5 long, 6.1 wide, a valley before its upper level, at its panel end since 20:59; its makers' family is 4 mm² only). *Your words (19:42):* double stacking is a rare choice, as you'd size the panel up; modelled true to size for when a designer picks one.
    - **Every jumper slot is a recess** (20:10), the jumper sitting down in it. The compact block's upper level has one slot, in its crown between its screws (20:06, your picture); its disconnect's upper level has none (20:38).
    - **A screw block's marker slots are always past its screw, toward the outside** (20:15, your picture), each level's; a push-in level's order is 22:10's (below).
    - **A push-in block's wire entries are round** (20:14), and **its releases slight rectangles**, about four fifths as wide as long (20:26).
    - **A two-level push-in disconnect's lower level has yellow releases and a yellow slide,** its upper level orange (20:12, from its maker's picture): which level they're for at a glance.
    - **A screw disconnect's handle is narrow and longer than it's wide,** a little proud of the top, clear of the screws (20:38, 20:43, 20:53).
    - Push-in blocks of three and four wires: each extra wire a clamp's end of its own, its entry, release and socket, on the side *Two on* sets.
    - **The 4 mm² two-level screw block** (20:59, with its symbol): its valley toward the panel; its upper level's three jumper slots before its knife, its lower level's two straight after its panel terminal. Two channels a side are offered (E399), so the third is drawn only.
    - The lengths behind these, each block at its catalogued size, are E485.
  - **Ruled 21:05 to 22:32, on mock-ups 19a to 19k and your pictures:**
    - **Screws:** a head a 3.5 mm screwdriver fits, its dark ring thin (21:05), down a round well about 3.5 mm across, the head's top 5.5 mm under the surface (21:06: *5mm+ recess*; 21:26: *able to do circular wells?*). Every screw block's, the earth block's screw to the rail among them.
    - **A single-level screw block's valley** has a thin wall up its right side, a jumper's bridge laid over it and its legs down the slots (21:25, your picture: *this is what the jumper legs go over*). *As drafted:* 0.4 mm thick and 1.6 mm high, the height a guess (the plan's §5).
    - **The screw disconnect, to your cutaway** (22:19, 22:27, 22:32): **its jumper slot after its knife,** reading from the panel to the field (V13, ruling 29: before a fuse, after a disconnect's knife; a screw 2.5 disconnect's slot after only). **No open valley:** its top runs at its towers' height from its panel tower on, but for a narrow jumper slot by its field tower. **Its handle** lies on top beside the slot, narrow and longer than it's wide as the other handles are, running on toward the panel, a groove across its grip; no blade shows past it (22:10). It turns round 18:26's reading (its field tower carried on over the valley, slot 3 free on the panel side).
    - **End brackets** (turning round E413's: a screw at each end on a screw strip, a release slot at each end on a push-in one): **a screw strip's has the single-level screw block's profile, with one screw to the rail in its middle, down in its well,** as the earth block's (21:13, your picture of one). **A push-in strip's as its maker's model has it** (21:16): 58 long and 8 wide, a flat top 29.4 mm off the rail, a groove across each end under it, its openings along its top (a small square, a slot, a round hole in its middle, a slot, a small round hole). **Its marker covers it** (22:10, your pictures: *end markers usually cover the whole end bracket*): along its whole top, on a push-in bracket to its small round hole, on a screw bracket from tower to tower over the valley (§5: so its screw is covered from above).
    - **A push-in level: its wire entry, then its release, then its marker** (22:10, with a maker's picture: *connection hole -> push in button -> marker*), the marker in its test socket's place on its markers' side.
    - **End plates** take their block's outline without its cutouts (22:27): no valley, slot or groove, their steps kept.
    - **The flash keeps its shape** (22:10: *it should maintain it's aspect ratio*): no taller than twice its width, in its cover's middle, a screw block's long cover's as a push-in one's.
- [x] **E454. A flash cover carries its hazard symbol.** *Built: PR 592.* *Fix. The flash marker's model (`partmodels.ts`) and drawing (`termdraw.ts`).* *Your words:* no hazard symbol on flash covers.
  - *As drafted:* a flash cover shows a generic lightning-flash hazard symbol on its face, in 3D and in 2D.
  - **Ruled 22:10:** at its own shape, not stretched (E453's 22:10).
- [x] **E455. The terminals' 2D graphics overhauled.** *Built: PR 592.* *Feature. `termdraw.ts` (one geometry for the Terminals window, the layouts and the pack, E413).* *Your words:* 2D visual graphics need a massive overhaul. (Benchmark photos offered.)
  - *As drafted:* each kind's face as a builder sees it (clamp openings, release slots, the marker, test sockets, the fuse carrier, end plates, end brackets, jumper teeth), generic (R45), from your photos in the folder as `ref-*-not-for-repo`. Mock-ups first, for your word, then built.
  - **Ruled with E453's (18:07 to 18:26):** each face drawn from the same anatomy as its 3D model, the screw block's valley, slots and short disconnect included.
  - **Ruled with E453's (19:27 to 20:53):** the same in 2D, each face's shading read from its own side profile; a jumper drawn down in its slot, a strip the slot's width across each block it bridges end to end, a tooth taken out a gap (20:10, 20:18: the old drawing wasn't graphically valid). Mock-ups 16 and 17 re-shot from today's models (20:24, 20:29: your 20:18 was on the 17:45 one).
  - **Ruled with E453's (21:05 to 22:32), on mock-ups 19a to 19k:** the same in 2D: the screws down their round wells, the valley's wall, the disconnect's slot and handle, both brackets and their markers, the push-in marker after its release, the flash at its shape. **The build pack draws them too** (your 22:10: *are these changes also slated to make it into the build pack*): E413's one geometry, mock-up 21.
- [x] **E476. One cover, the *Flash cover*, fitted or not; no cover across a group.** *Built: PR 591.* *Tweak; turns round part of E408's ruling 27. `strips.ts` l.265 (`COVER_FORMS`, `COVER_WORDS`: a clip-on cover on screw, a flash marker or a cover across a group on push-in; `stripCovers` names a push-in one *Warning marker, flash symbol*, with no size), the block's *Cover* setting, `termdraw.ts`, `partmodels.ts` l.1048, the pack.* *Your words (16:32):* I don't believe the push-in cover across a group is an item. (16:36) We'll list each cover size per unique terminal size and procurement can solve it. We could guess that the same cover would fit 2.5 and 4, but procurement can decide that. (16:39, with a maker's page of push-in flash covers, one for each size from 1.5 to 16 mm²) Push-in covers are all different sizes.
  - **Ruled 16:36:** each cover listed by its block's size, a line for each size; procurement decides what fits (the bill does this already for a screw block's cover).
  - **Ruled 16:37:** cover across a group goes. The only cover we're supporting is a flash cover: it's either there or not, and it's in a separate location to the marker.
  - **Ruled 18:41, on the photo strip's mock-up** (a screw block's cover drawn in its valley, between its screws): "the whole point of the screw cage flash cover is that it goes over the screw holes." A screw block's flash cover spans both its screw holes, clipped into them, the flash on its face.
  - *As drafted:* *Flash cover* is its one name, in the block's settings, the window, the bill and the pack. A block's *Flash cover* is ticked or not; its shape follows the block's connection, over a screw block's two screws (18:41) or in its own place on a push-in block, and the block keeps its marker. The bill names each by connection and size (*Flash cover, for 2.5 mm² push-in terminal blocks*). KS-01's group cover goes; the file format moves on (R42).

### Panel's bar

- [x] **E456. The views' menu an icon by *Names*, with *Guides*; no *Select* in Panel.** *Built: PR 590.* *Tweak. `EditorView.svelte` (Panel's bar: *Names* an icon after Symbols; the views' menu *Net ▾* after it, E429; *Select (S)* and *Guides* after Align and distribute).* *Your words (14:53, with a picture of *Net ▾*):* replace Net with an icon for its button and place it next to the Names button, along with the Guides button, in the Panel workbench. Remove Select from Panel: it doesn't do anything, as there's nothing else to select.
  - *As drafted:* Panel's bar reads *Names*, *Guides*, then the views' menu as an icon with its ▾, its hover naming the view showing, its menu as E429 has it. *Select* goes from Panel's bar; S still works. Simulate's bar, on a surface, has the same icon by its *Names*.
  - *To look at once built:* Panel's bar on Net and on Door; Simulate's on a surface.
  - **Ruled 16:55, on mock-up 06:** as drawn; Simulate's bar on a surface has the same icon by its *Names*.

### Panel and the Terminals window, from 15:19

- [x] **E457. The enclosure set from Panel data.** *Built: PR 590.* *Tweak. `PanelEnclosure.svelte` (Enclosure's *Rain canopy*, *Mounting frame*, *Gland plates*, its size and stand-off), Panel data's rows (`PANEL_DATA_ROWS`, `annotations.ts` l.441 to 459: *Enclosure*, *Gland plate*, *Weather protection* and the rest, free text).* *Your words (15:19, with pictures of Enclosure and of Panel data's *Weather protection* row):* move enclosure data into the relevant fields in the Panel data tab, for example rain canopy: if it's ticked or selected in there, it has the same effect. This allows Panel data to be the data driver for the panel's configuration, the same as with the gland plates.
  - **Ruled 15:19:** Panel data drives the panel's configuration.
  - *As drafted:* each enclosure setting a Panel data row describes is set in that row alone and shapes the panel as Enclosure's control did: *Weather protection* (none, or a rain canopy), *Gland plate* (its side), the frame (a *Mounting frame* row), the size (*Enclosure*'s width, height and depth). Enclosure's own controls for them go. A row nothing in the panel follows stays free text, as now.
  - **Ruled 16:56, on mock-up 07:** as drawn, but the gland plate's row gives its location only: "I don't think we had aluminium as part of the description for a gland plate, just location."
- [x] **E458. *Place parts…* to N1's standard.** *Built: PR 589.* *Tweak. `PlacePartsDialog.svelte` (its own list, `GroupedList.svelte`).* *Your words:* Place parts needs bringing in line with the N1 update.
  - *As drafted:* its list as the N1 windows' (a search, its kinds as chips with counts, rows in the data grid's columns), placing as now.
  - **Ruled 17:01, on mock-up 13:** as drawn.
- [x] **E459. A strip picked in Panel shows its Properties.** *Built: PR 590.* *Fix. `GaProps.svelte`, Panel's picking (a click on a strip doesn't bring up Properties).* *Your words:* clicking on a terminal strip doesn't open the Properties pop-up.
  - *As drafted:* a click on a strip picks it and Properties shows it: the strip's settings as in the Terminals window, with *Open in Terminals* a link.
- ~~**E460. Which strips point to their field.**~~ *Not wanted: struck through, ruled 25 Dec 2026, 15:40: X0 is KS-01's only strip with terminals at the boundary, so it's right that only X0 points to its field; fine as it is.* *Tweak. `strips.ts` l.55 (`stripHasField`: only a strip with a terminal at the boundary, in the boundary block, has a field side), the tag in `GaLayer.svelte` (E413).* *Your words:* only one terminal strip in KS-01 appears to have the FIELD arrow, X0.
  - *As found:* X0 is KS-01's only strip with a terminal at the boundary; E413 gave the point only to a strip that meets the field.
  - *Was put to you:* every strip pointing to its field side by its up. Not taken.
- [x] **E461. A strip dragged off its rail.** *Built: PR 590.* *Feature. Panel's drag of a strip (along its rail only).* *Your words:* can't drag a terminal strip off of a rail.
  - *As drafted:* a strip dropped on another rail moves to it with its blocks; dropped off any rail, it comes off, unplaced, its blocks kept. One undo.
- [x] **E462. The Terminals window's rails grouped by where they are.** *Built: PR 591.* *Tweak. `TerminalsWindow.svelte` l.211 (one list, *Rail 1 · Backplate C2 · 81 mm free*, rails of every surface mixed, a blank line among them).* *Your words (with a picture of the list):* the rails drop-down goes Rail 1 · Backplate etc., so you end up with many Rail 1s; this should be grouped by location (Backplate and so on), the rail names under each group.
  - *As drafted:* the list grouped under each surface (*Door: inside*, *Left side*, *Backplate C1*…), each rail by its name and the room left on it; no blank line.
  - **Ruled 16:54, on mock-up 05:** as drawn.

### Design's windows, from 15:19

- [x] **E463. Check with the left list the Table has.** *Built: PR 589.* *Tweak. `ChecksDialog.svelte` (N11's search and kind chips, E416; no left list).* *Your words:* doesn't look like Check got the updated UI, it's half there: where is the left burger menu?
  - *As drafted:* Check's findings by kind or by sheet in a list at its left, with counts, as the Table's are; a pick there filters the findings, which the kind chips did. (Claude read *the left burger menu* as that list: say if it's something else.)
  - **Ruled 16:59, on mock-up 10:** as drawn: "by sheet, good idea."
- [x] **E464. A supply's lines in a grid.** *Built: PR 589.* *Tweak. `SuppliesDialog.svelte` (E417: a row's lines run on under its name, wrapping where they fall).* *Your words (with a picture of three phase's lines):* very messy layout for L1 7 etc., terminal colours and numbers; maybe align them into a grid for a better layout.
  - *As drafted:* each line's colour, name and number in columns that line up from row to row, wrapping a whole line at a time.
  - **Ruled 16:59, on mock-up 11:** as drawn.
- [x] **E465. The Table's head: no plant drop-down.** *Built: PR 588.* *Tweak. `TableView.svelte` l.165 (*All elements* and a drop-down of every plant by its tag).* *Your words:* selecting the plant by its ID is a bit pointless: if you know the ID you'd just search it. Let's update this top section; it's useless as it is. The search is useful.
  - *As drafted:* the drop-down goes; the search finds a plant by its tag, as now.
  - **Ruled 17:00, on mock-up 12:** as drawn.
- [x] **E466. No *Sheet* and *Col* columns in the Table.** *Built: PR 588.* *Tweak. `TableView.svelte` l.97 (`COLS`).* *Your words (15:20):* in this table, the Sheet and Col columns are pointless, seeing as they're rolled into the tag.
  - *As drafted:* the two go; *By sheet* still sorts by sheet. A thing with no sheet-column tag (a cable screen, a plant view) shows where it is in its *Tag* cell, faint (*sheet 3 · column 47*).
  - **Ruled 17:00, on mock-up 12:** as drawn.
- [x] **E467. Dragging from a cell picks cells.** *Built: PR 588.* *Fix. `DataGrid.svelte` l.422 and 472 (a cell's `pointerdown` picks it; a drag after it drags its text as a ghost).* *Your words:* clicking and selecting a cell, then trying to drag, starts dragging a ghost of it and doesn't draw a highlight area.
  - *As drafted:* a drag from a cell picks every cell it passes over, drawn as a highlighted area; text is never dragged.
  - **Ruled 17:00, on mock-up 12:** as drawn: a value set in one picked cell goes to all of them.
- [x] **E477. The Table as the project's data grid.** *Built: PR 588.* *Feature. `TableView.svelte` (since E425 it edits a label and *Tag fixed* only; its columns, `COLS` l.97), `DataGrid.svelte`, `core/grid.ts`; the draft is `design-table-grid.md`.* *Your words (15:21):* Table literally only allows us to fix tags or update labels; it seems pretty pointless now beyond that. So let's start drafting a potential use case for this grid, data-driven entity manager.
  - **Ruled 16:43, on mock-up 12:** the Table is where every setting Properties has can be set across the project, its columns set by the kind picked in its left list; several picked rows take a value at once. Properties stays the place for the one or few things picked on a sheet.
  - **Ruled 16:44:** no import or export: "table is for GRID driven data access to the project parts etc. It doesn't have a reason to be imported or exported." Its foot's *Ctrl+C copy, with the column heads* goes (17:00). *As read:* copy and paste between its own cells stays, as fill down does.
  - **Ruled 16:45:** wires and cables are kinds in it (a wire's number, size, colour, cable and kind; a cable's tag, type and cores), once a wire's Properties is the grid (E439): "data driven access to the schematic properties and parts."
  - **Ruled 16:47:** picking a row doesn't pick or go to it on the sheet: "have a little arrow which can be clicked to go to it; don't automatically go to it." Each row has a ↗; the bar's *Show* goes (17:00).
  - **Ruled 17:00, on mock-up 12:** as drawn: *Fill down*, and a series where a value ends in a number (E465 to E467 drawn with it). Nothing to add from your own drafting (16:48).
  - *As drafted, from the note:* what's generated stays generated (R53): tags, wire numbers and sheet-columns are shown, never typed. One editor for each setting: a drop-down in Properties is the same drop-down in the Table's cell, with the same list, *(mixed)* and checks. It doesn't add or delete things, edit devices or replace Schedules.
- [x] **E468. The row Check warns of is marked.** *Built: PR 587.* *Tweak. `PropGrid.svelte` (rows' `warn` and `alert` flags), `DeviceProps.svelte` (a device's head chip says *Draw not set* in amber; its *Draw* row isn't marked).* *Your words (15:24, with a picture of a relay's page in Devices):* highlight the Draw line as a warning so it's easy to find the warning's place, or add a small warning dot to the row to show it.
  - *As drafted:* a row Check warns of has a small amber dot by its name (red for an error), its why in the pane under the grid when picked, in Devices, Properties and the Terminals window alike.
  - **Ruled 16:56 and 16:59, on mock-ups 08 and 09:** a little warning dot by the name of the row Check warns of (*Draw*, not set, in Devices); in Parts' grid, the same dot on a part's row with an outstanding warning, in place of a numbered mark.
- [x] **E469. Every grouped list opens with its groups folded, as Devices does.** *Built: PR 589.* *Tweak, adding a rule to R54's pattern (P24). Each list grouped under headings: Devices (`DevicesWindow.svelte`, folded to start), Equipment, Parts, Controller, Network, Check, the Table, Schedules, *Place parts…*, the Terminals window's lists.* *Your words (15:27, with a picture of Devices opened, every kind folded):* Devices start all sections collapsed. Starting collapsed was a massively important point for Devices: it was immediately less overwhelming when opening the window; otherwise it's a massive wall of text. This should be standard for all groupings, as it's not overwhelming: you opt in to seeing a group of information at a time.
  - **Ruled 15:27:** standard for every grouping.
  - *As drafted:* each list grouped under headings opens with its groups folded, their counts showing, *Expand all* at its head; what's unfolded stays so while it's open. A new rule, **P24**, says so. Properties' groups aren't a list and stay open (strike this if they should fold too).
  - **Ruled 16:56, on mock-up 08:** as drawn: the kinds in alphabetical order, folded when the window opens.
- [x] **E470. Devices' sort and filters.** *Built: PR 589.* *Tweak. `DevicesWindow.svelte` (*Sort by* *Name* or *Most used* sorts within each kind only; filters *Every kind*, *All / Used / Not used*, *Something not set*, *Differs from the library*).* *Your words (15:27):* Devices has sort by name or most used; this doesn't work across groups, which sometimes is something that sorting does, and it's not very useful. More filter ideas.
  - *Was put to you:* *Sort by* going, and *With a warning*, *Maker* and *Mounting* as filters.
  - **Ruled 15:43:** *With a warning* is the only filter that would be useful, and it goes with the other chips (*All*, *Used*, *Not used*). The kinds are in alphabetical order. *Sort by* goes, as suggested (it sorted within the folded kinds only).
  - **Ruled 16:58:** *Something not set* and *Differs from the library* stay for now: "I need to assess if they are useful." *With a warning* goes in one row with *All*, *Used* and *Not used* (15:43).
- [x] **E471. A plant's terminal taken off from its point's *Terminals*, as one is added there.** *Built: PR 589.* *Tweak. `PointTerminals.svelte` l.40 and 110 (*+ New terminal* adds one to the plant; a tick ties one to the point or frees it, but nothing takes one off the plant); `PlantGrid.svelte` l.104 (the drop-down's head, *the sets for an PWR*).* *Your words (15:29, with a picture of a point's *Terminals* drop-down in the grid):* Set up its terminals lets you set up a point's terminals, but you can't set up actual terminals, as in add and remove. That would be fine, but you can add a new terminal on a point and not remove a terminal from a point.
  - *As drafted:* each of the plant's terminals in that step has a × that takes it off the plant, as *+ New terminal* adds one. One drawn on a sheet says where and isn't taken off. The drop-down's head reads *a PWR*, *a DI*, *an AI*: its article goes by the type.
  - **Ruled 17:02, on mock-up 14:** as drawn: a drawn terminal's × greyed, its hover saying where it's drawn.
- [x] **E472. From the grid to a plant's page.** *Built: PR 589.* *Tweak. `PlantGrid.svelte` (Equipment's *Grid*: no way from a row to the plant's page in *List*).* *Your words (15:29):* there is no link to go to the list view's entry for the plant from the grid view, to set up its data, expectations and so on.
  - *As drafted:* a row's tag is a link (↗, its hover *Open its page*) that switches Equipment to *List* with that plant picked and its page open.
  - **Ruled 17:02, on mock-up 14:** as drawn.
- [x] **E473. Parts as a data grid, the picked part's device at its right; no fly-out.** *Built: PR 589.* *Feature. `PartPage.svelte` l.82 (*Set up*: its device as steps, *Kind* set by itself, *What it says*, *Device*), `Steps.svelte`, Parts' list (`DesignList.svelte`; *Grid* is Equipment's alone, `PlantGrid.svelte`).* *Your words (15:32, with a picture of R1-30's fly-out, 3 of 3 set):* this fly-out is pointless for parts. (15:35, with pictures of a part's *Device* card and of the fly-out's *What it says*) Parts has no grid view. Parts basically should just be a data grid; there's no reason for the data list. Just a data grid, with a right section displaying the selected device data for the part. The only reason to have a fly-out or sectional data for parts is to help with assigning a device to a part, that's all.
  - *As drafted:* Parts is a data grid alone, as Equipment's *Grid* (N1): a part a row, its tag, kind, label, device and Check's mark as columns, grouped by kind (folded to start, E469). No list and no fly-out.
  - At its right, the picked part's device: its drop-down, the devices that fit what the part says first, narrowed by *What it says*' chips (voltage, draw, poles) as the fly-out did; then its data, read only (voltage, draw, poles, rating, size, maker and part), and *Edit in Devices*. Several picked are given one device there at once.
  - *To look at once built:* KS-01's Parts, a part with a device and one with none, and several picked.
  - **Ruled 16:58, on mock-up 09:** as drawn, its rows without tick boxes, picked as the Table's and Equipment's grids pick. (16:59) A row with an outstanding warning has the little warning dot (E468).
- [x] **E474. *Go to it on the drawing* an arrow button.** *Built: PR 589.* *Tweak. `PartPage.svelte` l.85 (a *···* menu holding only *Go to it on the drawing*).* *Your words (15:32, with a picture of the menu):* Parts has a ··· just for Go to it on the drawing; this is pointless. It should just be an arrow button to go straight to it.
  - *As drafted:* the *···* goes; an ↗ icon button in the right section's head (E473) goes straight to the part on its sheet, greyed with *Not drawn* where it isn't. Any other page whose *···* holds one thing is checked against the same.
  - **Ruled 16:58, on mock-up 09:** as drawn.
- [x] **E475. A list's column headings stay while its groups are folded.** *Built: PR 589.* *Fix. `DesignList.svelte` (the headings drawn only while a group is open, `{#if shown.length}`, since E428).* *Your words (15:43, with pictures of Devices folded and opened):* when folded away, the table headings go; it isn't visually consistent to see them come and go like this. Either they stay all the time, or they go completely; probably keep them.
  - *As drafted:* the headings (*Name*, *Description*, *Used by*, *Check*) stay at the list's head whether its groups are folded or open, wherever the list is wide enough for its columns.
  - **Ruled 16:56, on mock-up 08:** as drawn.

### The photo strip and a sensor row, from 17:52

- [x] **E478. The pack tells the builder exactly which terminal goes where, in order.** *Built: PR 593.* *Feature. `buildpack.ts` `stripSteps` l.318 (a line a piece in rail order with its markers, the pick list by setup, E413), `PackPrint.svelte` (the strip's picture), and where the designer sets each block: the strip's settings, Properties (E414) and the Table (E477).* *Your words (17:52):* the main goal of this is to create greater accuracy for the designer and the builder. So we need to ensure that the build pack is up to scratch so that the builder knows exactly what terminal and in what order. This is design fed, so the designer should be aware of what terminal they have put in, which is where we have the grid and the new properties.
  - **Ruled 17:52** as the aim of the terminals' work (E453, E455).
  - *As drafted:* each strip's step names every block as a builder picks it (its connection, size, colour and levels, and what goes in it), in fitting order with its markers, and its picture shows the same blocks the 3D does. What the designer set is all the pack needs; nothing in it is guessed. KS-01 gets a sensor row (24 V fused, 0 V, Sig on a disconnect, three sensors, its conductors looping in and out: no jumper) to check it on.
  - *To look at once built:* KS-01's pack, the sensor row's step, against its 3D.
- [x] **E479. A strip's field side faces either way.** *Built: PR 590.* *Tweak; turns round E413's B. `panel3d.ts` l.692 (an upright strip's top, its field side, always at its right), `GaLayer.svelte` (a strip drawn upright), `railframe.ts`, the FIELD arrow (E403, E413).* *Your words (18:30, on an upright strip with its field side on its left, as your photograph has it):* yeah, because we might have F P | P F as a vertical setup.
  - **Ruled 18:30.**
  - *As drafted:* a strip's field side is set on the strip (*Field side*): an upright strip's left or right, a level one's top or bottom. Its blocks turn end for end with it, its markers with them, and its FIELD arrow points to it; its first block stays at the rail's start (an upright rail's top). Two upright strips back to back read F P | P F. In the layout, the 3D and the pack.
  - *To look at once built:* KS-01's upright strip turned to its left, in the layout and the 3D.
- [x] **E480. A fused block's fuse named in the pack.** *Built: PR 593.* *Feature. `buildpack.ts` `stripSteps` (a block's line, l.343 to 354; the pick list by setup, l.388 on, with its *Fuse holder* count), the bill's fuse holders (`strips.ts`), a fused terminal's *Rating* in Draft (`params.rating`).* *Your words (18:47, on the sensor row's pack: its pick list said 20 × Fuse holder and no line named a fuse):* yeah, pull from Draft; if nothing's specified just put 1 × 20 mm × 5 fuse, NO RATING or something.
  - **Ruled 18:47.**
  - *As drafted:* a fused block's line names its fuse from its terminal's rating in Draft (*Fused: marker 1-23 in, click it on, a 5×20 mm 2 A fuse in*), and the pick list counts the fuses by rating (*20 × Fuse, 5×20 mm, 2 A*). A fused terminal with no rating gets *Fuse, 5×20 mm, NO RATING*, on its line and in the pick list, for the builder to ask.
  - *To look at once built:* KS-01's pack, a fused block with a rating and one without.
- [x] **E481. A fused block black to start.** *Built: PR 591.* *Tweak. `blockSetup` (`strips.ts` l.98: a block's colour its own, else its strip's; an earth's green and yellow by its function, C7), the bill's and the pick list's colour words, the Terminals window, the 3D and 2D.* *Your words (19:02, put to you as: should a fuse block be black by default, as an earth is green and yellow by its function, its own colour still settable?):* fuse black by default is fine; it helps with visual distinction.
  - **Ruled 19:02.**
  - *As drafted:* a block with a fused level is black unless its own colour is set; set, it keeps it. Its strip's colour doesn't reach it. Named black on the bill, the pick list and the pack's lines.
  - *To look at once built:* KS-01's fused blocks black on a beige strip, and one set to another colour.

### Schedules, from 19:48

- [x] **E482. Markers becomes two schedules, *Wire markers* and *Terminal markers*.** *Built: PR 593.* *Feature; turns round v0.8 E317's terminal markers on Markers and v0.9 E412's one download of all three tables. `SchedulesDialog.svelte` (l.33 to 36, the wires' and the strips' markers as one list; l.91, the list's entry; l.178 to 182, the tick and the buttons; l.232 to 246, the grids), `schedules.ts` `markerExportFiles` l.689 and `markerCounts` l.664, `MarkerExportAs.svelte` (its table picked).* *Your words (19:48, with a picture of Markers on 0.9.145: 1286, and grouped *1-8 · 3 · Field core, Terminal*):* looks like marker schedules counts terminal markers. so we need to split these schedules? into wire markers and into terminal markers - because they are seperate exports and get handled differently. I just found under export-as you can choose to export one or the other, but this leaves the default case of 'export' where you get them merged into one export.
  - **Ruled 19:54**, the split and the two calls put to you with it (19:50): *Terminal markers* goes under *Panel* beside *Device labels*, as both are printed for parts in the order they're fitted; each *Export* keeps its own counts, for ordering.
  - *As drafted:* **Wire markers,** in *Wiring* where *Markers* is: a marker at each end of each panel wire and field core, as now (SC-5), its count theirs alone; *Group duplicates* as now, *Goes on* saying *Panel wire*, *Field core* or both. *Export* downloads its own table and its counts by wire size; *Export as…* offers its own table only. **Terminal markers,** in *Panel* after *Device labels*: each strip's markers in the order they're fitted, and the strip's name on its brackets where the strip shows it (SC-17), its count theirs alone. *Export* downloads its own table in fitted order and its counts by pitch; *Export as…* offers its own table only. SC-1, SC-5, SC-17, SC-19 and SC-20 rewritten.
  - *To look at once built:* KS-01's two schedules, their counts adding up to Markers' count today; each *Export*'s files; grouped wire markers with no *Terminal* in *Goes on*.

### A supply's terminals and notes for the builder, from 19:53

- [ ] **E483. A plain terminal on a supply takes the supply's number.** *Feature; turns round NU-5's "the terminal keeps its own number either way" for a plain terminal on a supply. `renumber.ts` (l.114, terminals' numbers; l.247, rule 1, a wire on a supply), `schedules.ts` l.628 (a level's numbers joined on its one marker), `TermRail.svelte` l.75, `buildpack.ts` l.354.* *Your words (19:53, on KS-01's terminal markers export, X21's line `41-46/41-51/41-56/41-61`):* this line in the export doesn't make sense? does it mean a label made up of 4 labels? *(20:03)* really what we're doing is distributing a potential (3), and this should be done from one terminal, and no numbers would change because there would be no potential change, so the terminal would be 3 and the wires would all be marked as 3. *(20:22, with your drafting of it: four terminals off the 24 V rail into feed rails)* the terminal acts as a pass through for 3 potential, therefore all it needs is to see this condition and change the terminal from 41-46 and into 3.
  - **Ruled 20:22**, no tick and no Check (20:08's idea of a tick on a terminal, withdrawn).
  - *As drafted:* a plain terminal that passes a supply's potential through is numbered by the supply, *3* (its conductor's name where *Mark with name* is ticked), on the drawing, in Terminals, on its marker, in the schedules and on the field cores into it. A ring of them on one block is one marker, *3*. A fused or disconnect terminal keeps its own number, past it being a new potential (NU-7). A conductor ticked *Number by terminal* (NU-15) keeps its terminals' own numbers, its wires taking them: the opt-out. A ring not on a supply has one marker too, its first number along the strip, the one its wires take (NU-5), never the numbers joined. Rings stay allowed (designer intent). NU-3, NU-5, NU-7 and SC-19 rewritten. At the next Renumber every plain terminal on a supply not ticked *Number by terminal* changes, KS-01's mains terminals on X0 among them.
  - *For v0.10's wire pack* (your words, 20:25 to 20:57): it may be the builder's only knowledge of the panel. Your four terminals sit on the backplate near the source (the transformer or breaker), and the door and panel rings run from them; one leg isn't run out to the door to be ringed from there. Nothing is inferred about rings: the pack lists every point on the potential to wire back to its supply, the builder deciding how, as concepted, and the designer's own words go in a note (E484). Each landing is read from the strip's clamps (E401), so four *3*s on one block are four landings.
  - *To look at once built:* KS-01's X21 reading *3* on its four connections, its marker *3*; a conductor ticked *Number by terminal* keeping its terminals' sheet-columns; X0's mains terminals.
- [x] **E484. A note for the builder on a terminal.** *Built: PR 593.* *Feature. A terminal's Properties in Draft (E414's grid), `buildpack.ts` `stripSteps` (a block's line, l.343 on), the Terminals window's rows and Properties.* *Your words (20:52):* what about just a note the drafter can leave for the wiring pack and by drafting that setup they allocate the terminals, markers etc. so the drafter has them - then they just pay attention to the note, and recognise the pattern of spare 24v terminals? *(20:57)* this won't be known by the wiring pack generator. but it's fine, they will just see all these points to wire up back to 24v.
  - **Ruled 20:52**, in place of a usage line on a supply (put to you 20:31, dropped at 20:33, *your words:* it requires the designer to ensure that every lamp etc. goes to D_CCT without physical knowledge of what is located where yet).
  - *As drafted:* *Note for the builder*, a line of text in a terminal's Properties, empty to start (*Door and panel 24 V rings: run them from these four*), set on one terminal or several picked together, kept through Renumber and moves. The build pack shows it on the fitting-list line of the block the terminal is on, after what to do; several terminals with one note on a block show it once. The Terminals window shows it on the block's row and in its Properties. Not printed on the drawing. The wire pack (v0.10) infers nothing from it.
  - *To look at once built:* KS-01's X21 with a note, in Terminals and on its step in the pack.

### Sizes and the pack's strip pictures, from 21:00

- [x] **E485. Each block drawn at its catalogued size.** *Built: PR 591.* *Tweak. `strips.ts` `blockHeight` l.116 (a block's length across the rail from the strip's figures by its connection and levels, whatever its size), `termrules.ts` (`TERM_STACKS`' bodies, l.128 on; `fusedWidth` l.48).* *Found while refitting the models to your makers' models (19:19 to 20:59):* a 4 mm² two-level screw block is drawn 69.5 long, the compact one's length, where its body is 95.5; a fused block and a block of three or four wires likewise come out short.
  - *As drafted (put to you 21:00):* a block's length across the rail is its catalogued body's for its levels, connection and size, where the catalogue holds one; a project's own typed figure still wins, else the strip's figures as now. A fused block takes its own body's (screw 50.5, push-in 73.5; a two-level push-in fused block 127.5), and a level of three or four wires adds its extra clamps' ends (11.4 and 22.8 mm, 7.3 and 18.7 with a switch). The catalogue corrected from the models: a push-in feed-through 6.1 × 59.5 at 4 mm² and 8.1 × 66.5 at 6 mm²; a push-in two-level block 6.1 × 100 at 4 mm²; a fused block's width at 2.5 mm², 6.1 push-in and 8 screw. The layout, the pack and the 3D follow.
  - *To look at once built:* KS-01's strips in the layout and the pack; a 4 mm² two-level screw block beside a 2.5 mm² one; a fused block; a block of four wires.
- [x] **E486. The pack's strip picture says each block's number.** *Built: PR 593.* *Feature. `PackPrint.svelte` (a strip's step's picture: its blocks' marker words are too small to read at the pack's scale), `buildpack.ts` `stripSteps`.* *Your words (22:31, with your markup of a strip's picture, 11-01, 11-03, 11-11 and 11-21 written up above its blocks on dotted lines):* on the schematic, if worth while, or better for indexing it might be better to draw the numbering / row entry / #x like a cad markup between dashed lines coming above the visual etc.
  - **Ruled 23:02,** as put to you at 22:40.
  - *As drafted:* each block in a strip's picture has a callout above the strip: a thin dashed leader up from the block to its number written along the leader (*11-01*; a block of two levels *11-01 / 11-02*, the lower level first), staggered onto a second row where neighbours' would touch; each end bracket's callout gives the strip's name. In every strip's picture in the pack; the routine's lines keep their #.
  - *To look at once built:* KS-01's pack: a strip of narrow blocks (staggered callouts), a two-level strip, the sensor row (E478).
- [x] **E487. A screw strip's bracket line says to tighten its screw.** *Built: PR 593.* *Fix. `buildpack.ts` `stripSteps` (a bracket's line: *End bracket: its X2 marker in, click it on, tight against the first piece*, whatever the strip's connection).* *Found while checking the pack (22:35, mock-up 21):* a screw strip's bracket is screwed down (E413, ruled 24 Dec 2026, 11:27), so *click it on* misleads.
  - *As drafted:* a screw strip's bracket line reads *End bracket: its X2 marker in, clip it on tight against the first piece, tighten its screw*; a push-in strip's as now.
  - *To look at once built:* KS-01's pack, a screw strip's and a push-in strip's bracket lines.

### Panel data, during the build (26 Dec 2026, from 07:20)

- [ ] **E488. The backplate's stand-off set in Panel data.** *Tweak; widens E457. `PanelEnclosure.svelte` (the Enclosure page's *Backplate stands off (mm)*, l.104), `panelrows.ts` (`PANEL_SETTING_ROWS`, the panel's own settings as Panel data's rows), `ga.ts` `plateOff`.* *Your words (07:20, during the fourteenth build, on E457 as built):* Backplate stands off (mm) -- move into panel data with the rest.
  - **Ruled 07:20.**
  - *As drafted:* *Backplate stands off* is a row of Panel data with the panel's other settings (E457): its figure typed in its row, mm, the panel's own (`panel.standoff`), read by Check and the 3D as now. Unticked to start, so a table on a sheet shows it only where it's ticked (E489). The Enclosure page no longer sets it, and says where it's set, with a link, as it does for the rest. Built in the build's last PR, PR 4 having merged.
  - *To look at once built:* KS-01's Panel data, the stand-off typed in its row, ticked or not, and the 3D's backplate moving with it; the Enclosure page's note.
- [ ] **E489. A Panel data row set apart from its tick to show it.** *Tweak. `PanelWindow.svelte` l.205 (a typed row's value greyed and not editable while its row is unticked), `annotations.ts` `PanelDataRow.on`.* *Your words (07:36, on E488):* This means on panel data - we need to decouple the difference between a data point being configured, having data set - and the data point being ticked to be displayed in the table data annotate tool.
  - **Ruled 07:36.**
  - *As drafted:* every row of Panel data and of Build notes can be set whether it's ticked or not, as the panel's own settings already are (E457); its tick says only whether a table on a sheet (Annotate's *Panel data* or *Build notes*) shows it, its title saying so, and *n shown* counts the ticked. A row that's set but unticked keeps its value and isn't printed.
  - *To look at once built:* KS-01's Panel data, a typed row unticked and edited, then ticked: its value in sheet 13's table; the stand-off row (E488) set and left unticked.

### Terminal names, during the build (26 Dec 2026, from 09:11)

- [x] **E490. A terminal block's short code and its full description, wherever it's named.** *Built: PR 593.* *Feature. `termrules.ts` `blockName` (the bill's name), `buildpack.ts` `stripSteps` (a block's line says its levels and colour only, and its size and connection only where they aren't its strip's, l.347; the pick list's setups, l.391, by levels, size, connection and colour, not wires), the Terminals window's *Kind* column (`termtable.ts`, `TerminalsWindow.svelte`) and a block's page (`termpage.ts`).* *Your words (09:11):* build pack terminal descriptions need more details, it's too vague I don't know what terminal I should be picked up basded off of. 10-6 Fused, Black - nowhere near enough info. *(09:15, with a picture of the Terminals window's rows 11 and 12, Feed-through)* ultimately where we present a terminal 'name' we should have a recognisable short code setup for each one. P-1L-2C-2.5 kind of idea. Push in, 1 Level, 2 connections, 2.5mm Biege etc. You work on the description - but all relevant informaion to be able to assess what terminal is in use, or generated needs to be readily accessible. same for the BOm (I think we already do) and same in the build pack instructions.
  - **Ruled 09:11 and 09:15.**
  - *As drafted:* **a block's code,** worked out from its setup, never typed: its connection (*P* push-in, *S* screw), its levels (*1L* to *3L*), its connections a level (*2C*, *3C* or *4C*, the most on a level), its size in mm² (*2.5*), its levels' functions, lower first (*FT* feed-through, *FU* fused, *DI* disconnect, *PE* earth; a block of two or three levels joined by */*) and its colour's code (*BE*, *BK*, *GY*, *BU*, *GNYE* and the rest): *P-1L-2C-2.5-FT-BE*, *S-2L-2C-4-DI/FT-BE*, *P-1L-2C-2.5-FU-BK*. **Its description,** everything that sets it apart in words: *Fused, push-in, 2.5 mm², 1 level, 2 connections, black* (three connections saying which side has two). **Shown** in the Terminals window's *Kind* column beside its words, its description in the hover and on its page, read only; on every block's line in the pack's strip steps, before what to do (*P-1L-2C-2.5-FU-BK · Fused, push-in, 2.5 mm², 1 level, 2 connections, black: marker 10-6 in, click it on*), and in its pick list, a line a code, so a block of three or four wires isn't counted with two-wire ones; and on the bill's line for each block.
  - *To look at once built:* KS-01's X31 in Terminals and its pack step; CP-01's X1 step (its black fused blocks); the bill's terminal lines.

### The pack's block names and a ring's numbers, during the build (26 Dec 2026, from 12:07)

- [ ] **E491. The pack names a block in words alone, family first.** *Tweak; turns round E490's code in the pack. `termnames.ts` `blockWords` (a block's words: its levels' functions, then its connection, size, connections, a PE foot, linked levels and colour) and `blockTitle` (its code, then its words), `buildpack.ts` `stripSteps` (a block's line and its pick list's line by `blockTitle`).* *Your words (12:07, on KS-01's X21 step in the pack as PR 7 built it):* I see you put the shortcode in for the type of thing to fit. There's no reason to put the short code there in the build pack because you can fit the whole description. So having both there is redundant and the full description is better worded and more human readable for the builder. Along with that, as well, is should probably follow like the hierarchy for it, right? So, the description should follow the correct hierarchy. So, first off, what are we picking? Well, we're picking from the push-in terminal family. So, it'll be push-in, then it will be what type it is, or if it's relevant, how many levels. So, push-in 1 level. Feed through or or well you wouldn't need the levels you'd just say feed through or if it was two levels you'd say feed through disconnect or whatever and then the size and the colour and so on and so forth Okay.
  - **Ruled 12:07.**
  - *As drafted:* a block's words follow the order it's picked in: its family (*Push-in*, *Screw*); what it is, its levels' functions, the levels said by them (*feed-through*; two levels *fused / feed-through*), *with PE foot*; its connections where a level takes three or four (*4 connections*; *3 connections, two on the field side*) and *levels linked*; then its size; then its colour: *Push-in feed-through, 2.5 mm², beige*; *Push-in feed-through, 4 connections, 2.5 mm², beige*; *Screw disconnect / feed-through with PE foot, 4 mm², beige*. **The pack names a block by its words alone,** on its line and in its pick list: no code. The code stays in the Terminals window and on the bill, and the window's hover and the block's page say the same words. Its levels upper first, as the code has them (E490), *a call* put to you at 12:12: lower first if you say.
  - *To look at once built:* KS-01's pack, X21's, X24's and X31's steps; the Terminals window's hover on a block's code.
- [ ] **E492. A ring's connection numbers at the strip's edges in the pack's picture.** *Feature; widens E486. `PackPrint.svelte` (the strip's picture: each block's numbers on its marker in its middle, E486's callouts over it), `buildpack.ts` `StripPic`.* *Your words (12:07, with a picture of KS-01's X21 step, its four numbers crowded on its marker and cut short in its line's Marker column):* That marker bug is present here which I assume is going to be fixed. *(12:07)* Also in this case there's some issues with the markers and that fit in properly on the picture, so we might need another solution for that. For fitting all four of the tags on the terminals, it'll probably make more sense that we have field one, field two, panel one, panel two, on and on. So for example, two connections at one end and two at the other. The actual labels for those connections, it wouldn't make sense for them to be sitting on the center of the Terminals, it would make more sense for them to sit on the edge. So you'd put the two field ones above the terminal strip, and the two panel ones below the terminal strip.
  - **Ruled 12:07.** The marker cut short is E483's: a ring is one marker, *3* on a supply, its first number on none.
  - *As drafted:* in the pack's strip picture, a block whose connections carry numbers of their own (a ring, E401) has each connection's number at its end, on a callout as E486's: its field side's above the strip (*Field 1*, *Field 2*), its panel side's below (*Panel 1*, *Panel 2*), each over its own clamp, staggered where they'd touch; its marker in the middle says its one number (E483). A block whose connections share a number keeps E486's one callout above. On a strip turned on its rail (E479) its field side's are below and its panel side's above.
  - *To look at once built:* KS-01's pack, a ring whose connections keep numbers of their own (X21's all read *3* once E483's built), its step's picture.

## Looked at and left as they are

- **How numbers are written** (25 Dec 2026, 18:10 to 18:37, on 0.9.145): written without the hyphen (`1075`, `R112`), a project setting for the form, and numbering in sequence were looked at. The sheet-column form stays as it is for parts, terminals and wires. *Your words (18:37):* our system is robust, and our idea is to support the most robust and trouble-free system; there's no need for alternatives.
- **Jumpers are for short link-outs** (25 Dec 2026, 18:47, on the sensor row's 24 V on one jumper across 20 sensors): nothing more is built for them. *Your words:* as you can see from the drawings, jumpers are a rare occasion. I'd probably only want to use them for a 1 cable in, 4 out way to link out, for a door and panel 24 V ring and so on, as we've demoed before; otherwise it's basically always the conductors looping in and out of the terminals.
- **Two jumper channels a side at most** (25 Dec 2026, 18:47; E399 as it is): the photographed screw block has three jumper slots. *Your words:* realistically it's a non-starter, because I can't imagine we'd ever be modelling 3-up jumpers, so we'll drop it for now.
- **A single-level screw block's figures** (25 Dec 2026, 18:47, from a maker's table for the photographed block: 60 mm across the rail, 46.5 deep, 5.1 wide): Ferrule's 60 mm across the rail is right (Claude's reading of the photograph as nearer 50 was wrong); the model stands it 46.5 mm off on a 7.5 mm rail.
- **End plates fitted by Ferrule** (25 Dec 2026, 18:38): kept as now, one wherever the next block's profile differs, though some fuse blocks need none. *Your words:* it errs on the side of caution rather than ending up too short.
- **A lamp test's *Draws as* (*Rail* | *Feed*)** (25 Dec 2026, on 0.9.145): works great; stays as it is.
- **The Table's rows have no tick boxes** (25 Dec 2026, 15:19, on 0.9.145): the grid picks rows and cells itself; much better, kept.
- **Tags in the Table** (25 Dec 2026, 15:20): never typed (R53). A part's is given by Renumber, *Tag fixed* keeping it; a plant's is typed in Design. Only labels and *Tag fixed* are set in the Table, by design.
- **E68's colours** (ruled 17 Dec 2026, on 0.9.62): a Check warning and steps left both amber, as built; red for an error.
- **The hotbar's keys while it's hidden** (17 Dec 2026, on 0.9.62): the number keys still work with the hotbar hidden. Kept as it is.
- **Barrier blocks** (17 Dec 2026): no concept of their own. In UK control panels they're mostly older or heavy-current kit; one can be a device mounted *Backplate* (screwed) with its ways.
- **An action journal or error log** (17 Dec 2026): a silent `journal.log` of each change, pointer target, error and slow step, for testers' reports. Left out: more to build and support than it gives back; a tester's screenshot and project file are enough. No in-app reporting either (a shareholder phones or emails; the public uses GitHub's issues).
- **Pop-out windows for a second screen** (18 Dec 2026, on 0.9.90): benched after a trial that worked (`design-pop-out-windows.md`). Tiles already do the job and are steady, and can fill an ultrawide or a large display; a second window brings complexity and faults for little more. The effort goes into tiles.
- **Terminals with a diode, a resistor or an LED in them** (ruled 18 Dec 2026): no specialities of this sort; they cost support for very little use.
- **Terminals of four levels** (ruled 18 Dec 2026): out of scope; very hard to work with in a built panel. Two and three levels stay as they are, for their occasional use, with nothing more built for them: they're little used in control panels, more in industrial work and equipment built off site.
- **Mounting to an enclosure's frame** (ruled 18 Dec 2026): rail or parts fixed across it, or standing off a surface (E207, struck through). The frame makes the backplate smaller and is drawn in 3D, no more (E190).
- **3 and 4-wire terminals** (ruled 18 Dec 2026): not supported as such (E181, struck through).
- **Pluggable, mini, stud and marshalling terminals** (ruled 18 Dec 2026): not supported; rare in the panels Ferrule's for. Nor a fused terminal's fuse size and light, a clamp for a cable's screen, or a current transformer's terminal (E182 to E184, struck through).
- **Levels joined inside the block** (18 Dec 2026, as drafted): left out. The join wouldn't show on the drawing, and a jumper or two single terminals does it where it can be seen.
- ***Lit push button*'s list** (18 Dec 2026): offering only buttons that can be lit is right, and stays (E201 says why one's missing).
- **Mounting on the outside of the panel** (ruled 19 Dec 2026): not supported (E218, struck through). Industrial panels would use it more than building services ones; to take up as a tick on the part, with no new faces, if it's asked for often.
- **A front page made by Ferrule** (ruled 19 Dec 2026): not wanted, as templates do it. A cover is drawn once with the project's details as fields, saved with *Save this sheet* and *To library*, and stamped in each project, where its details fill in (tried in 0.9.110 with CP-01's cover in the review's project). It's best put in first: it takes a sheet number, so one added in front of a finished set renumbers it at the next *Renumber*.
- **Gland plates** (ruled 19 Dec 2026, striking E255): not set up, marked out or counted, and modelled only for show in 3D (E259, ruled the same evening). What's drilled in them is the site's, as v0.9 E10 has it. They're bonded, by one line in E254's step.
- **What the build pack leaves to the builder** (looked at again 19 Dec 2026, against a UK occupational standard, a government and a BMS contractor's panel specification, and trade guides): how it's masked, punched and drilled. Screws *drilled and tapped*, which the government specification prefers, or self-drilling: Ferrule says self-drilling (v0.9 E166), and how is the builder's (E242). Deburring, swarf and treating bare metal were left out with them (ruled 15 Dec 2026) and are in now, by E252 and E256: that it's done, and not how. Tightening terminals to a torque is wiring's, and Verify's.
- **Wires routed again as a project opens** (19 Dec 2026, on 0.9.110): left for now. It isn't the wait you saw, which is an example being made (E210); it was found looking for that. Before a project shows, every sheet with a wire whose saved route doesn't meet its ends is routed again, all at once (`Editor`'s constructor, `routesStale()` in `wires.ts`). A wire of no length, between two terminals that touch, is saved as one point and never counts as meeting them, so its sheet is routed again at every opening (KS-01's sheet 1). Measured here on CP-02's sheets six times over, 211 in all: the page is held 0.3 s, and 2.8 s with one such wire on each busy sheet. To take up if opening a large project is ever slow: count such a wire as routed, and route the sheet that shows first and the rest after.
- **MCCBs on a pan assembly's ways** (ruled 20 Dec 2026, with E268): not something you'd build. It's easy to add if it's ever asked for. One as the pan's incomer is in E268.
- **Opening a door in 3D working its door switch** (ruled 21 Dec 2026, from the sweep): left. A door switch is worked by hand in Simulate, as any input is (E275).
- **A window's red close** (ruled 21 Dec 2026, from the UX review, B13): kept. *Your words:* red pulls the eye to *I can close this to get it out of my way*. A fly-out's stays a grey ✕; P13 notes the window's as its one exception.
- **Stickers** (ruled 22 Dec 2026, from your photos of a panel): not modelled or drawn. A danger or warning sticker isn't a build requirement and needn't be seen in 3D or on a layout; adding one is a builder's nicety. Label plates are for what a panel must say.
- **A clear insulated cover over a row of breakers** (ruled 22 Dec 2026, from your photos): left out. It's made to order, laser cut, and needs tooling of its own, a minor thing for a panel shop starting out, and it does little to insulate: finger-safe breakers and trunking lids do that job. A generic part laid over the breakers would hide them in 3D, so there's no stand-in either.
- **Fill down in the grid** (ruled 23 Dec 2026, 18:38, on N1's board 1): struck. Ctrl+C and Ctrl+V are plenty, and Ctrl+D is Duplicate ×n (E419).
- **A pop-up asking to fill typed descriptions from a pattern** (23 Dec 2026, 18:55): left; a line in the plant's fly-out offers it instead (E296).
- **Make a set as a window of its own** (23 Dec 2026, 18:26): one feature, Duplicate ×n (E421).
- **The + menu's other common kinds** (23 Dec 2026, 17:26): no submenu; the grid makes any of them in one more step (E400).
- **Taking an empty block off by itself** (V8's offer, struck 23 Dec 2026, 17:01): *a design accelerator, not a nanny*; an empty block is the designer's (E400).
- **Spares offered or generated** (C5, ruled 23 Dec 2026, 15:52): never; a spare is the designer's (E408).
- **Checking a strip's arrangement** (R55, withdrawn 23 Dec 2026, 15:40): nothing checks it, and the numbers list shows what's unplaced (E401).
- **Generated blocks in a colour** (C7, ruled 23 Dec 2026, 15:54): always beige; a colour is the designer's, and exotic (E404, E407).
- **1.5 mm² terminals** (V22, ruled 23 Dec 2026, 14:16): out of scope; it's pointless below 2.5 mm² (E399).
- **Prices in the app** (23 Dec 2026, 13:38): not presented; we don't present what we can't guarantee (E404).

## Carried from v0.8: dropped

*Dropped 22 Dec 2026, 21:32, on your word: superseded, or too far out of date to rule on. The list is in `..\v0.8.0 Notes\qa-v0.8.231.md`, `qa-v0.8.243.md` and the sixteenth build's plan, §5 and §6, if it's ever wanted. Two of them still show on 0.9.123's examples, should that matter: CP-02's five* no reference *warnings (its 0 V, v0.8 E341), and analogue cables drawn unscreened (v0.8 E342: 25 warnings on CP-02, 7 on BMS-01). You're looking at those two yourself (21:40).*

# Ferrule v0.8.x8: the plan for the eighth fix build of round one

Round one of v0.8 was built on 1 December 2026 (`design-v0.8.md`, build 0.8.9). Seven fix builds followed, the seventh on 5 and 6 December (`design-v0.8.x7.md`, PRs 277 to 282, build 0.8.86). **This plan is the eighth:** E139 to E205, raised by the user on 6 and 7 December on build 0.8.86 and on a reference drawing set read against it, ruled entry by entry, read against each other on 7 December (the folder's `x8-readiness.md`), and built on the user's word.

**It's the largest build of v0.8: 67 entries, in four parts.**

- **The drawing:** no Streamlined view and no colour print (E152, E140); no terminal markings on parts, a contact's pole in its tag (E151); the coil's table by poles (E154); wire numbers read across at 2.3 mm (E153); a rail's colour code a label of its own (E155); lighter symbols (E145 to E148); module and plant views redrawn (E139, E144); a lamp's test feed and a rail drawn as a feed (E142, E143); one built-in Earth (E149).
- **Fixes and bugs** out of the user's run of 0.8.86 (E156 to E159, E162, E163, E166, E168 to E171, E175, E203, E204).
- **Simulate, Check and devices:** a device edited in its window (E160), a fused terminal's rating (E167), a backup power point (E174), live wires in their own colours (E202), one new finding (E165).
- **The layout:** door devices of fixed size whose text is their Draft label (E141, E180, E183, E184, E189, E192), details (E185, E187, E193), and placing (E177 to E182, E186, E190, E191, E194 to E201).

**The file format moves several times** (§3). A 0.8.86 project won't open in this build; the examples are rebuilt.

What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 brings it up to date.
2. `docs/enhancements-v0.8.md`: the list, 205 entries. Read the head's paragraph *The eighth fix build*, then E139 to E205, every one, before step 1: they lean on each other.
3. `docs/functional-specification.md`: what build 0.8.86 does.
4. `design-v0.8.x7.md` §6: what the seventh build decided, most of which E140 and E152 turn round.
5. In the folder, staged to look at and never brought into the repo: `x8-readiness.md` (the cross-check), `qa-v0.8.86.md` (the user's run, part done).
6. The mock-ups, on the design canvas the kickoff names: module views (C to start, B the other choice), feeds, small parts and link ends, plant views, coil tables (the user's own sketch is the ruling, written into E154), the rotary isolator (the filled one, with *0* and *I*), Simulate's wire colours, *Place parts* (A), the selector's legend (B), layout placement 1 and 2. Where one can't be opened, the entries say everything. **Where a picture and its entry disagree, the entry wins.**

**Each entry names where its code is, as read at 0.8.86.** They're pointers: check them again. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan.
- **This build is E139 to E205, and nothing else.** Round two isn't built, in whole or in part: E2, E4, E12, E18, E19 beyond its feed, E20, E21, E23. Nor E6, E3, E110, anything under *Looked at and left as they are*, or anything in `..\v0.9.0 Notes\`. Where an entry here speaks of a label plate (E183, E192) it means the label plate that exists (E1); nothing of E4 comes with it.
- **One drawing, drawn one way** (E152). No view that hides, no second print. What E127 to E131 built comes out whole: the switch, the routes, the dialog's questions, the footer's marker, `streamlinedHides` and its tests. The serial's footer (E7) stays.
- **No terminal markings on parts** (E151) is not a switch either. Terminal strips, plant and module cells and rail names are still drawn. The wire list, the terminal plans and Properties still name every terminal.
- **Earth is the one thing built in** (E149). Nothing else is: every other new thing starts empty or as today.
- **Loads and ratings are Simulate's alone.** E167 gives a fused terminal a rating Simulate reads; Check still says nothing of loads. E165 is wiring, as E124 is.
- **Red is a fault; amber is a warning** (E202 makes it true of wires: nothing live is red for being live).
- **One place for each thing.** A door device's text is its part's label (E184): the layout item's own text goes. A push button's colour is its device's (E141). A device is edited by one form, in the window and the panel (E160). One list for picking a thing in a condition (E172). One field picker (E176). One order for what's drawn on top and what's clicked (E183).
- **Plant and modules share one piece of code** wherever an entry covers both (E144's look, E157's break, E159).
- **A bug is seen failing before it's fixed.** E163, E165, E170, E171, E175 and E177's one-way guides weren't reproduced when logged. Each is rebuilt on KS-01 or a scratch project first. One that can't be made to fail is parked, with what was tried in §6, and the user is asked for the project in the report.
- **Nothing waits for the user.** Where `CLAUDE.md` says to stop and wait, that entry's PR is parked, the reason in §6, and the build carries on with what doesn't depend on it.
- **The specification moves with the code,** in the same PR, keeping IDs. A withdrawn statement is marked withdrawn, with the entry, not deleted.
- **No professional references,** and no links to chats, sessions or the canvas in the repo. The reference drawing set, the user's notes and the product sheet the earth bar's starting size was read from never come into the repo; nothing of them is named.

## 2a. What was read before this plan, and what wasn't

Read at 0.8.86 while the entries were logged (7 Dec 2026):

- **E154, E156, E168.** `contactTablePrims` (`src/core/xref.ts`): the tag over the table, a separator, and rows of kind, both terminal marks and place. A single click on a row goes to the contact.
- **E158.** `Simulator` takes one snapshot of the project on entering Simulate (`EditorView.svelte`), and `loadworker.ts` keeps the project it's first sent. The sum itself is right and tested (`supplyload.ts`, `effOf`).
- **E157.** `breakLine` (`symbols.ts`): the kink reaches 0.6 inward of the edge.
- **E165, E170.** `lineChecks` and `supplyChecks` (`src/core/supplies.ts`): the *takes* finding reads between a load's two ends; `lineChecks` says *isn't on a line* of anything not on a line of a three-phase supply.
- **E166.** The transformer's `rating` has no `fixed: "From its device"` (`symbols.ts`, beside the isolator's, which has).
- **E167.** `fusedTerminal` in `supplyload.ts` and `deviceOver`; KS-01's test holds *never read against a rating*.
- **E169.** `groupMarkers` (`schedules.ts`): *wire* or *core*.
- **E175.** `autoColourOfLeg` works the line out with neighbours as they stand; picking *Auto* runs `refollow` first. Likely the cause, not proved.
- **E176.** `FieldInput.svelte` offers plant fields only; `fields.ts` resolves `{project:…}`, `{sheets}`, `{rev}`.
- **E177.** `snapGuides` (`snapguides.ts`) draws a guide for every item on a matched line, from one to the other; Annotate feeds it parts' bodies at a step of 1, Layout outlines at 0.5 mm.
- **E184.** A door device on a layout holds a `text` of its own (*Label (instead of its tag)* in `GaProps.svelte`), apart from its part's label. The two are drawn in different places on the layout and in a detail.
- **E192.** The selector part holds its positions' names (`pos0`, `pos1`, `pos2`…).
- **E193, E187.** A detail has a letter and a title; a frame a zoom; the caption is `DETAIL A: TITLE, 1:1 (8)`. *Rotate* isn't offered on a frame.
- **E183.** On a layout the order drawn is the order placed; a click is taken in another order (seen by the user; the code not read).

**Not read against the source:** the rest. Each step starts by reading its entries' code, and where the code makes an entry unbuildable as written, that's §6 and a parked PR, not a guess.

## 3. The order of work

One step, one PR, but where a step lists parts (a, b, c): each part is a PR. The version moves on by one a PR; `main` stands at 0.8.86, so step 0 is 0.8.87.

| Step | Entries | Format | What may move on a print |
|---|---|---|---|
| 0 | The list, this plan, `CLAUDE.md` | no | nothing |
| 1 | E140, E152 | no | a drop onto a rail or block loses its number (and colour), on every sheet; nothing else |
| 2 | (a) E156, E162, E166, E168, E169, E172, E176, E188; (b) E158, E203; (c) E163, E171, E175 | no | nothing |
| 3 | (a) E145, E146, E147, E148; (b) E157, E159; (c) E204 | no | every earth, network port, data cable and link end; every broken view; every plug and socket |
| 4 | (a) E151, E154; (b) E155 | yes (a) | every part's terminal markings go, every contact's tag gains its pole, every coil's table; every rail's colour code (nothing, until one is slid) |
| 5 | (a) E144; (b) E139 | no | every module view and plant view, and the sheets re-laid round them |
| 6 | (a) E142; (b) E143; (c) E149 | yes (each) | lamps with a test terminal; nothing for E143 until a rail is set to *Feed* (KS-01's case); earth rails, and KS-01's layout |
| 7 | E153 | no | every wire number and colour code, every tag, terminal number and rail name; sheets re-laid where they clash |
| 8 | (a) E205; (b) E150 | yes (b) | CP-01's fan sheets and layout; the Panel data table where rows are filled (KS-01's) |
| 9 | (a) E160, E161, E164; (b) E167; (c) E174; (d) E202; (e) E165, E170 | yes (b, c) | a fused terminal's rating where its label had it; nothing else |
| 10 | (a) E141, E173, E180, E183, E184, E189; (b) E192 | yes (a) | every door sheet and every detail of one |
| 11 | (a) E177, E178, E182, E186; (b) E185, E187, E193; (c) E190, E191 | yes (c, if a width is kept differently) | nothing, but a turned frame on KS-01 |
| 12 | (a) E181, E179; (b) E195, E196, E197; (c) E194, E201; (d) E198, E199, E200 | no | nothing |
| 13 | The build | | |

**Why this order.** Step 1 takes the Streamlined view out before anything is drawn anew, so nothing is built twice. Steps 3 to 6 change the size and shape of what's on a sheet; step 7 then re-lays every sheet once, for upright numbers, with everything at its final size. Step 8's fixture change comes after the re-lay so CP-01 is laid once more only. Steps 9 to 12 move little on a schematic print.

## 4. The steps

**Step 0.** Bring the folder's `enhancements.md` in as `docs/enhancements-v0.8.md` and this plan as `docs/design-v0.8.x8.md`. Bring `CLAUDE.md` up to date:

- *Where the work is*: the eighth fix build, E139 to E205, from PR 283, version 0.8.87; the list 205 entries, 202 to build; round two as it stands.
- *Names in the interface*: *Streamlined* and *Go to device*'s line corrected (no *Streamlined*); add *Guides*, *Feed* and *Rail* (a rail's *Draws as*), *Name on top* and *Name at the side*, *Under* and *Down*, *Wired* and *From a rail*, *power in/out*, *Panel wire* and *Field core*, *Waiting*, *SPARE*.
- *Settled, and not to creep back*: take out the Streamlined view's line and print's *Full* and *Black & white*. Add: no Streamlined view and no colour print (E140, E152); no terminal markings on parts, and no switch for them (E151); no guides in Draft (E178); a door device's text is its part's label and nothing else, with no tag beside a label (E184); a door device isn't sized or turned by hand (E189); Earth is the one thing built in (E149); a fused terminal is read against a rating (E167, turning round E107); nothing live is red for being live (E202); a push button's colour is its device's and isn't on the schematic (E141); no chain stubs on a module view (E144).
- *Rules*: "Nothing is built in" gains *but one Earth conductor (E149)*.
- *Print pictures*: this plan's §3 table in place of x7's.
- The folder's table gains `design-v0.8.x8.md`; `x8-readiness.md` and `kickoff-v0.8.x8.md` join what never comes in.

**Step 1.** E140 and E152 together: what E127 to E131 built comes out. Their statements are marked withdrawn. KS-01's Streamlined cases and the tests that hold them go; E152's rule for drops is one rule on every drawing. Print and Export PDF ask nothing. A project that had the switch on opens as any other (it was never kept in the file).

**Step 2.** The fixes that move no print. (c)'s three are seen failing first (§2).

**Step 3.** Symbols. E147: data cables dotted, a comms cable's cores still dashed. E157 moves every broken view's edge out; E159 closes a view with no other section. E204 shortens the plug and socket; its wires re-routed.

**Step 4.** (a) E151 with E154: markings off parts, the pole in a contact's tag (`/2`; the colon stays for a terminal, `K2-12/2:14`), a lamp's terminals *C*, *S*, *T*, the coil's table by pole with *SPARE* rows where its device says its poles. The wire list and terminal plans keep every terminal's name. (b) E155.

**Step 5.** (a) E144: one look for module and plant views; *Name on top* to start, *Name at the side* the controller's other choice; a module's terminals on its bottom edge only; a plant view's *Text*. Every module sheet on CP-02 and BMS-01 is re-laid. (b) E139.

**Step 6.** (a) E142: the stub and dot; *Wired* or *From a rail*. (b) E143: a rail's *Draws as*. (c) E149: the Earth conductor every file holds, the earth rail's line, the earth bar on the layout with no tag, Check's count of earth connections against the bars' points.

**Step 7.** E153, on its own. Numbers and colour codes upright; tags, numbers, terminal numbers and rail names at 2.3 mm. Then every sheet of the five fixtures is looked at and re-laid where a number sits on a wire or a part; the chain's gap (E95's 7 units) is looked at again and §6 says what it became.

**Step 8.** (a) E205: CP-01 redrawn, its bus out once, device to device in the field, and back to end terminals. (b) E150.

**Step 9.** (a) the Devices window: edited there, the plant's line, *Devices* on Simulate's bar. (b) E167, with KS-01's test turned round. (c) E174: tried first on a scratch project as its entry says (mains on, off, batteries off, mains back; two on one bus); built only if the changeover holds, else parked. (d) E202. (e) E165 built into the *takes* finding, and E170's wording.

**Step 10.** The door. (a) one PR, as they're one change to a door device: its size its device's, no corner square and no *Rotate* (E189); its text its part's label in its legend, the item's own text gone from Properties and the file (E184); legends starting above (E180); devices drawn and clicked above label plates (E183); a lamp's code in a hatched lens, *PB* over its device's colour, *ES* (E141); the rotary isolator's grip handle (E173). (b) E192, the selector's plate, and onto a label plate where it sits on one.

**Step 11.** Layout's tools and details.

**Step 12.** Placing. (a) the *Place parts* window and Ctrl. (b) on a rail and at a pitch. (c) trunking by two clicks, a rail midway. (d) distances, align and distribute, nudge.

**Step 13.** The build, as `CLAUDE.md` says: the five fixtures rebuilt; one sweep of screenshots of every interface entry, looked through together; publish; CP-01, DB-01, CP-02 and KS-01 added and opened in the built exe; `qa-v0.8.<n>.md` written in the folder (KS-01 first, a section a step, every entry with something to try, what's left unticked of `qa-v0.8.86.md` as a section of its own, less what E140 and E152 withdrew); one push notification with the release's link; the report.

## 5. Built as drafted, to be judged in testing

- **E153:** upright numbers at 2.3 mm on full sheets; what the chain's gap became.
- **E202:** a live black phase wire beside dead grey; the glow on a full sheet; the stand-in colour for a wire with none.
- **E144:** module widths on CP-02's module sheets; *Name at the side*.
- **E174:** the changeover, and two backup points on one bus.
- **E149:** what Check counts as one earth connection.
- **E155:** a code at each end of a rail.
- **E177:** how near "near" is.
- **E182:** the box taking only what's wholly inside it.
- **E185:** the 5 mm margin. **E186:** Check's warning for a part off its plate.
- **E189:** *Rotate* kept on rails, trunking, backplate parts and frames.
- **E192:** the plate's size, and the words written onto a label plate.
- **E195:** nothing closing up by itself. **E198:** one distance each way.

## 6. Changed during build

*(Each small judgement call, with its step and PR.)*

- **Step 1 (E152), a drop onto a rail with no number of its own keeps its number.** E152 hides a drop's number because "a wire straight onto it with no number of its own can only be the rail's". Read across the fixtures, nearly every drop carries its rail's number, but a rail on no numbered supply has none to give: CP-02 sheet 14's UPS output rails (*UL*, *UN*) and DB-01's earth rail (*E*), whose drops carry their own sheet-column numbers (`14-8`, `10-16`). Hiding those would lose them. So a drop prints no number **where its number is the rail's**, whatever *Show number* says; a drop onto a rail with no number prints its own, as any wire does. Its colour isn't printed unless set by hand to differ from the rail's, as the entry says. (`legLabels`, `wires.ts`.) **For you to rule:** whether those unnumbered rails' drops should lose theirs too.
- **Step 1 (E140, E152): the Print and Export PDF question goes entirely.** Before E127 neither asked anything, and with one drawing in black and white there's nothing to ask: both go straight ahead. The *Streamlined* icon, its screenshot in the README (`docs/images/streamlined.png`) and the text flags only it read (`stays`, `plainTag`, `keepsTag`) are gone; a rail's colour code keeps its own flag (`colourCode`) for E155.
- **Step 2a (E168) not built: it can't be built as written.** Read at 0.8.86, the wire tool never consults a coil's table: it picks the terminals and wires under it as anywhere else, and the table isn't part of the coil's hit box, so nothing takes the pointer. What sends a wire round a table is the router: E74 made tables something a route keeps clear of (`repairRoutes`, `tableRect`), but for a straight run between facing ends. And Check has no *wire across a label* finding for a table to match. So E168 means either taking tables back out of E74's obstacles or adding a new Check finding, and neither is what it says. Left unticked. **For you to rule:** should a wire be routed through a table's place (turning E74 round for tables), and should Check report a wire across a label or a table?
- **Step 2a (E166): the transformer only.** A power supply is plant, not a Draft part, so it has no *Rating* box: its device's figures show in Design. Only the transformer's box is greyed, *From its device*.
- **Step 2a (E169): the grouped list only.** *Goes on* replaces *What* in the grouped marker list (and its CSV). The list ungrouped, one row per wire end, keeps its own *What* (*wire*, *core, field end*, *core, panel end*): that says which end, not what's ordered.
- **Step 2a (E172).** The picker is one component, `ThingPicker.svelte`, over one core list (`picklist.ts`); the list's lines are `things()` given each its kind, tag, description and point. An interlock offers the same points as before (field plant's that can be on or off), now in the same list. It opens on what's picked; arrow keys and Enter pick, Esc closes. A click elsewhere closes it.
- **Step 2a (E176): no new picker places.** Every text that takes fields already has *+ field* (a part's label, a section's label, a sheet's title); the picker's list is what changed. The details are one list, `PROJECT_FIELDS` (`fields.ts`), which the Project window reads too.
- **Step 2a (E188): *Show in folder* is on the computer Ferrule runs on.** For the exe that's the user's own; on a headless server it opens nothing (`xdg-open` there, or the route answers it can't). The list shows the file's name with its `.ferrule`.
- **Step 2a (E162).** A project device picked from outside (*Devices →*, *Go to device*) opens the Project tab, as the row is there.
- **Step 2b (E203): the cause was the trace, not the rule.** *Waiting* already existed for timers between an expectation's point and its condition (`timersFor`), but the trace back from a point stopped where it was fed by a plant output: an output drives the circuit as a source, and sources were passed over as rail nodes. KS-01's IO8 never reached the actuator's *Feedback* or its 10 s. The trace now follows a fed node back to the switched source on it (a plant's powered or analogue output; never a distribution or an incoming supply), its conditions and its delay. `waitLeft` gives the seconds left. **The entry's last check doesn't hold:** with the feedback wire taken off, nothing ties IO8 to IO7 any more, so by the entry's own third rule it's *Broken* at once, not *Waiting* then *Broken*. The panel had no count of broken expectations to change.
- **Step 2b (E158).** The Simulator takes the project again when a device, or which device a part or plant has, changes while it runs (`devicesChanged`); its worker is sent the new project, the state is kept. It's the editor's, with no test of its own (the Simulator's state is Svelte's): looked at in the interface.
- **Step 2c (E163): seen failing, the cause a snap.** A point picked on a wire was snapped to the whole-unit grid before it was looked for, so on a leg set at a half unit (KS-01 sheet 1's supply drops, at y 9.5) it fell off the wire: refused, *That point isn't on a wire*, or, with another wire a half unit away, joined to that one (it did, to another conductor, on KS-01). Now a point on the wire named is taken as the nearest point on that wire's own route, and the junction goes there, at the half unit. **Its case is in the tests, not drawn:** a join drawn on sheet 1's drops would change sheet 1's circuit, so `v08x8step2c.test.ts` makes it on a copy of KS-01 (the half-unit leg, and a corner). No hop or crossing case: the router draws no hops, and *beside a crossing* is a straight run.
- **Step 2c (E171): seen failing on KS-01's door switch** (B9-9D, a position switch): its tag and *DOOR CLOSED* moved 0.45 right when operated, as its cam's mark hangs on the blade. Placed now from the blade as drafted. Every other kind on KS-01 was already still; the test holds them all.
- **Step 2c (E175): seen failing on KS-01**, a drop off the red rail set brown with an *Auto* leg beyond: the line read *Auto · none*, the pick gave red. The line is now worked out by making the pick on a copy (`autoColourOf`, `ops.ts`). The case is KS-01 sheet 3's *HAND BN*.
- **Step 3a (E145): the fixtures' earths moved up a unit.** The shorter stem moves an earth's terminal up a unit; with the earth where it was, its wire took a jog to reach it (CP-01 sheet 23). Every earth the five fixtures place is moved up one unit instead, so its terminal, and its wire, stay where they were and only the symbol is smaller.
- **Step 3a (E147): what a data cable is.** A wire with an end on a port (a plant's or module's terminal shown as Ethernet or USB, DR-93): CP-01's USB lead on sheet 23 is the one on the fixtures. Export DXF has one broken line type, so it goes out dashed there.
- **Step 3a (E148): an unlabelled end keeps its own place.** E148 says *what it goes to, then its place*. With no label there's nothing it goes to, and dropping E35's own place would lose how an unlabelled pair is found from each other's bracket, so it reads its own place then its partner's, `23-6 (12-29)`, on the one line at 1.8 mm (E35 had 2.5 mm over 1.8 mm). A label is one line now: a *Label width* no longer wraps it. A source's head points away from its wire, a destination's back into it, as the old head and notched tail did; both are open chevrons.
- **Step 3b (E157): the outline moves, the terminals don't.** A broken edge is drawn 0.6 out (the notch's depth), with the words beside it; the terminals and everything placed from the box stay where they were, so the box only grows on its broken sides.
- **Step 3b (E159): KS-01's duct heater is the case.** Its power now *From the panel* with its one point ticked, its view showing *Power*: whole, with no break. Nothing else of sheet 1 changes.
- **Step 3c (E204): KS-01's flying lead re-laid at the chain's pitch.** The connector's terminals are ±2 as every in-line part's; on KS-01 sheet 9 it moves up a unit (y 35) and the socket outlet up three (y 44), each a 3 unit gap from the part above, as the chain's parts are; the socket's earth moves with it. It's on no other fixture.
- **Step 4a (E151): what Properties shows of a part's terminals** (left for the plan). A line under the part's title, *Terminals: 21 · 22*, named as the wire list names them, on the parts that no longer draw them (contacts, coils, lamps, push buttons, selectors, isolators and breakers, fuses, transformers, motors, socket outlets, plugs and sockets). A coil's list of its contacts gains each one's pole, `/2 NC 21-22 at 8-16`.
- **Step 4a (E151): the pole set by hand.** *Pole* (1 to 9) on a contact linked to a coil. Renumber used to number a coil's poles 1, 2, 3 left to right whenever *Lock numbering* was off, which would undo the one edit the entry asks for: a pole set here is marked as set by hand and kept by Renumber always, the rest numbered round it (DR-34, nothing filled in by itself where it's set by hand).
- **Step 4a (E151): the format doesn't move.** The lamp's *C*, *S* and *T* are names over the keys the file keeps (+V, −V, LT), as a contact's printed numbers were names over its 13/14; a contact's pole was in the file already. So `FORMAT_VERSION` stays. The setting reads *Lamp test terminal (T)*.
- **Step 4a (E151): a lamp's end in the wire list is `P1-34:C`.** The entry writes `P1-34 (C)`; every other end is written with the colon (`K2-12/2:14`, the plan's §4), so a lamp's is too.
- **Step 4a (E154): a contactor's poles.** Check counts a contactor's main poles among its device's *Poles* (CK-55), so the table does too: its main contacts a row of their own, *Main*, first (they have no pole of their own to write), and its auxiliaries' spare rows are the device's poles less the main ones, numbered from 1 as 13/14 is pole 1. KS-01's RUN (a 4 pole contactor, 3 main) reads *Main*, `/1` *SPARE*.
- **Step 4a (E154): KS-01's cases.** Sheet 8's relay takes a device of four poles that says nothing else (*Relay 4CO*), so its table ends `/4` *SPARE* as the entry's sketch does and Simulate's loads stay as they were. RUN's table on sheet 1, a row longer, is dragged below the 0V rail it would have sat on. The *What to check* notes on sheets 1, 3, 7, 8 and 9 that named terminal marks are reworded.
- **Step 4a: E74's keep-or-drop, a wire's own number.** With the transformer's and fuse's numbers gone, KS-01 sheet 7's wire from the fuse to the transformer was judged no worse along the 24V rail than round it: its number's rough place (up to 7 units, beside its longest leg) clipped the fuse's rating on the route round, and the numbers that had weighed against the route along the rail were gone. A route that takes a wire off a rail it ran along is now kept whatever its own number's place (`routing.ts`); the rest of the comparison stands. KS-01 sheet 7 is the one wire it moves on the fixtures.
- **Step 4a: seen, not changed.** On CP-02 sheet 11 a wire into a contact's own terminal from the side (K11-32's, K11-50's) runs through the end of the contact's tag; it did before E151, through the last digit, and the pole's `/1` now sits on it. Left for testing (a KS-01 case if it's one to keep).
- **Step 4b (E155): a code where the rail is named.** The entry wants one at each end; E132 drew a code at each end the rail is named at, the left always and the right with *Name at both ends*, and the plan's §3 has nothing move until one is slid. So a code is where it was, at each end it was, each slid on its own; a rail named at one end has one.
- **Step 4b (E155): it slides in half units,** a quarter with `Ctrl`, along the rail whichever way the rail runs, and stops at the rail's ends. Its height is the bar's, no longer following its name when the name is dragged up or down (no fixture drags one).
- **Step 4b (E155): Check's finding is new, CK-81 (info).** There was no Check for a wire's label over a part to match, so it reads as CK-11 does: *Sheet 9: 0V 4's colour code sits on a wire: slide it clear along the rail*. It found three on CP-02 (sheets 7, 9 and 10: the 0V code under the first drop into the terminals), so CP-02's build slides each 2.2 along, past that drop; KS-01's case is sheet 7's 0V code slid along towards the lamps.
- **Step 4b: the format.** Where a code is slid is a new, optional field (`codesAt`); nothing a file must hold changes, so `FORMAT_VERSION` stays, as in step 4a.
- **Step 5a (E144): the name's band.** Its depth is the title's wrapped lines, so a view keeps its title (`ptitle`), refreshed whenever plant views are (Renumber among them); the band is drawn from the live title, wrapped the same. The channels' name stays 2.5 mm, on the right of the first line; the band is at least as wide as the channels' name and ten units of title, so a module view of a channel or none still reads (KS-01's blank DI view is wider and moved to clear the meter). No rule under the band: the outline and the brackets below make the band read.
- **Step 5a (E144): *Name at the side*'s block** is as wide as the channels' name or the longest part of the title up to 14 units, at least 8; the title wraps in it, the channels' name under it. The box grows on the left and its terminals stay where they were, so wires don't move.
- **Step 5a (E144): a terminal's name** is 1.8 mm, two lines at most within the 3 unit pitch; its number 2.5 mm, 1.8 where a number is too wide for the box (three digits). *Hide terminal numbers* keeps E15's boxes, the id in them. A module's *Terminals on* and its groups' sides are no longer offered; a file with them set draws them on the bottom.
- **Step 5a (E144): *SPARE*** is written where a job is, up the wire's way under the channel's first terminal: a channel is spare with no point allocated to it and no wire on any of its terminals on that view.
- **Step 5a (E144): *Text* in Properties** is with Rotate and Flip, so several plant views picked are set together; *Down* is greyed where any picked has terminals on its bottom edge, and a view set to *Down* that gets some draws *Under*.
- **Step 5a (E144): re-laid.** KS-01 sheet 5's blank DI view (moved under the actuator); BMS-01 sheet 6's power supply module (moved right, its two drops with it), as the host's band widened it. CP-02's module sheets needed nothing: its modules are as wide as before (their width was the channels' pitch), so they're not narrower as the entry expected; a cell was never wider than 3 on CP-02.
- **Step 5b (E139): every fixture's plant prints *Generic*.** New plant is ticked, and the fixtures make theirs new, so every plant view on them gains the line, and every module's title ends in *Generic*. KS-01's supply fan and damper actuator are unticked, with a device each saying only its maker and part (*Maker A FAN-200*, *Maker A ACT-24*), so Simulate's loads stay as they were; Check's count of things with no device goes from 63 to 61. KS-01's blank DI view moves down again, clear of the actuator's new line.
- **Step 5b (E139): the two fields greyed.** A plant's Properties show *Maker* and *Model* read from its device (it's edited in Devices), greyed while it's *Generic*. A module's Properties have the tick too; its maker and model are in its device line already.
- **Step 5b: the format.** *Generic* is a new field on plant, absent meaning unticked; files from earlier builds aren't kept (ruled 4 Dec 2026), and the fixtures are rebuilt, so `FORMAT_VERSION` stays.
- **Step 6a (E142): the stub and its colour.** The stub runs a unit out from the bulb's right side to a dot 0.36 across, the terminal at the dot (it was 2 units up beside +V); the lamp's colour code moves below right where a lamp has the stub, and stays where it was on a lamp without one.
- **Step 6a (E142): the rail's name** prints at 1.8 mm over the stub, its conductor's name alone (*LT*, not its number).
- **Step 6a (E142): KS-01** needed a rail to feed by name: sheet 1's lamp test now feeds a switched line, *LT* (tag 11, switched from 24V), a short rail under the button; TESTED is wired from its dot to it; ON 1 and ON 2 are *From a rail*. The button's feed is taken from further left on 24V so it clears the button's tag. The Wire sizes table on sheet 7 has LT's row. **CP-02**: sheets 2 and 11's lamps are *From a rail*, the rest wired.
- **Step 6a (E142): its wire in the lists.** The wire check has a row for it (the rail's number, the lamp's T, the rail by name, its colour and size, the lamp's sheet-column); the wire markers its two ends, at the lamp's place.
- **Step 6a: the format** moves to 45, taking in steps 4 and 5's new fields too (step 4a's note).
- **Step 6b (E143): how a feed looks.** Its conductor's name at 2.5 mm and its number at 1.8 mm after it, centred over the point its wire ends at; no dot, no line. *Side by side* is on one line, each within 4 units of the next (a part's terminals are 3 apart); the first carries the bracket, 1.4 units past each end, and the supply's name in capitals over it at 1.8 mm. A feed's *Length* isn't offered.
- **Step 6b (E143): KS-01's case** is a sheet of its own, 11, *Feeds*: a panel router's 24 V supply from two feeds of the Controls supply. KS-01 has no controller power module, so a plant's power input stands in for the controller's terminals the entry names. The door and its backplate are now sheets 12 and 13.
- **Step 6b: the format** moves to 46.
- **Step 6c (E149): the Earth's name and what's fixed.** It's *E*, green-yellow, listed as *Earth (E)* at the head of a rail's *Supply* list, after *None*. Nothing of it is set by hand (no name, colour, size or tag to change): the Supplies window only says it's there and where. It has no tag, so its wires are numbered as earth wires were (by where they start), and print a number only where *Show number* is ticked.
- **Step 6c (E149): which earths are on it.** Every earth symbol but a functional/clean earth (FE), which the entry makes a job's own conductor; every Earth terminal; every earth block. A distribution block may pick the Earth too; it draws as a block.
- **Step 6c (E149): an earth rail prints no colour code.** It's green-yellow by being the Earth, and dash-dot already says so; its wires still take GnYe.
- **Step 6c (E149): what Check counts as one earth connection** (§5): each drawn wire with an end on an earth rail (or a feed on the Earth) or on an earth symbol on the Earth, once a wire however many of its ends are; a wire teed off another lands with it, and isn't counted. A wire to a distribution block on the Earth, an earth terminal or an earth block isn't one (those are parts with terminals of their own). Several wires in one crimp can't be told from the drawing, so each wire is one. Check counts only where a backplate is laid out; with none it's quiet.
- **Step 6c (E149): what's not earthed** (left for the plan): a screen or an Earth terminal with nothing on it is already CK-6's warning; nothing new is added.
- **Step 6c (E149): a feed on the Earth** isn't CK-83's: the Earth comes in from no rail.
- **Step 6c (E149): the earth bar's fixings and pitch.** A fixing at each end, in from it by the bar's width (no more than a sixth of its length), drawn as a circle crossed; the points between them at an even pitch, a width clear of each fixing; one point in the middle. A point's circle is its thread's size (M5: 5 mm), at the sheet's scale. Its device doesn't size it (the bar's own Properties do); without one, the bill of materials lists it by its size and points, and CK-19 leaves it out (it takes and draws nothing). It goes on a backplate only, and its tool is last in the Layout tools, so the number keys pick what they did.
- **Step 6c (E149): KS-01.** The earth rail on sheet 3 is under the meters, which move up 6 units to make room. One meter's cable screen is dropped onto it, as the entry has it, and so is a second screen, across the temperature sensor's cores rather than the second meter's: there it would have sat on the A core's colour label (E90's case), which moves to the second meter's drop. The backplate is sheet 13 (the entry, written before step 6b, says 12). It had no strip, so strip X0 goes on a DIN rail there, with the two bars under it: 120 mm with 3 M6 points and 80 mm with 2 M5 points, against 4 earth connections, so either alone is short. Sheet 3's note gains two lines.
- **Step 6c (E149): the other fixtures.** DB-01's earth bar rails go on the Earth (dash-dot, the sign by *E*), and its *power rail on no supply* note goes. CP-01, CP-02 and DB-01 each get one earth bar as it starts (450 mm, 20 points) on their backplates (sheets 5, 33 and 4), so their Check stays clean; nothing else moved on them.
- **Step 6c: the format** moves to 47.
- **Step 7 (E153): what's 2.3 mm.** Every `tag`-size text: tags, rail names, terminal, pin and wire numbers, plant tags, link end labels, a module's heading, the layout's device labels. The title block's fields and the frame's column numbers aren't tags, so they keep 2.5 mm (they take the `note` size); notes stay 2.5.
- **Step 7 (E153): where the colour sits.** Its own place along the wire as it sat when the label read up the wire: above the number on a vertical run (bottom up), after it on a horizontal one, upright, on whichever side has room. A wire's size and cable aren't in the ruling: they can run long (*120mm²*, a cable's name) and don't fit upright between drops 3 apart, so they still read up a vertical run.
- **Step 7 (E153): what "room" is.** Clear of other wires, parts (body, tag and label, rating), the boundary's terminal block and the wire text already placed on the sheet (wires placed in the sheet's order). The number moves to the right, then along its run, then along the wire's other runs (DR-25's leg is the whole drawn wire), longest first; a spot where all of the label is clear comes first, else where the number is. A horizontal run's label stays above it and moves only along.
- **Step 7 (E153): Check (CK-85)** is information, as CK-11 and CK-81 are, and names the wire and what its text sits on. Where it still fires on the fixtures it's **drops 3 apart** (a breaker's or a module's poles) with a five-character number: at 2.3 mm *13-10* is 2.6 units wide, and with the gap from its wire it can't sit between two drops 3 apart on either side, and nothing along the drops is clear. A re-lay can't change a pole pitch, so these are left to Check: DB-01 one, CP-01 four, CP-02 five, BMS-01 none; KS-01's sheet 1 keeps one (wire 1-52 round K1-52) as the case. *For you to judge in testing:* whether drops at a 3-unit pitch want something else (a number staggered further along, or its own place by hand).
- **Step 7 (E153): the chain's gap** (§5): **2 units** (6 apart, from 7). An upright number takes a line's height (0.92 units at 2.3 mm) however long it is; the colour's place above it overlaps the next part's side, where it's clear. KS-01's emergency stop chain is 7 apart (from 8): its key switch's three-line label sits beside the wire where the colour goes. The router's label zones beside a vertical run are now an upright number's box.
- **Step 8a (E205): how it's drawn.** The bus comes into the supply fan through its three terminals as before, and leaves it in the field by link ends at its pins; the extract fan has no terminals for it, only field link ends in and on; the wheel takes it in by field link ends and back through three terminals of its own, nothing on their panel side, with a note above them, *AHU FANS' BUS: END OF LINE, 120Ω ACROSS D+ AND D-*. The field link ends sit above each fan in two rows (in at 63 to 67, on at 69 to 73), nested, so the fans sit 6 units lower than the other field devices on their sheets. The AHU fan template is saved before the bus is drawn, so the stamped extract fan doesn't take the supply fan's terminals. The controller's COM A note moves right of COM B's wires to say the new route.
- **Step 8a: a fix to step 7.** Link ends weren't counted as taken by a wire's text, so a number could sit on a link end's label (CP-01 sheet 12, seen while looking at E205): they are now, as every part is. No finding changed.
- **Step 8b (E150): moving rows.** Every row moves up or down, built in or your own, among all of them (ticked or not), with ↑ and ↓ beside its value; the table prints in that order. A row of your own is added at the end, ticked, and has ✕. *Heading* sits above the rows in Properties.
- **Step 8b (E150): KS-01's case** is on the backplate, sheet 13, right of the plate (KS-01 has no cover): a Panel data table as it starts (no values), and *BUILD NOTES* below it with only the build rows ticked, each its example as its value (*Yes* for the heater and lifting eyes, which have none), and a row of its own, *Cable glands: Nylon, IP68*.
- **Step 9a (E160): where the properties go.** Under the table, in the same window, flowed in three columns (the window keeps its width; beside the table there's no room for its columns). It's the Properties panel's component as it is, so a library device is edited in the library and a project's in the project, as there.
- **Step 9a (E161): which details.** A plant item's *Maker* and *Model* (its device's), now greyed always, not only when *Generic*; the line's link opens the Devices window on its device, or its row in the Devices view where it has none. A point's *takes and draws* hint ends with the same words and link. Draft's and a module's Properties show only the device's name, with *Go to device*, nothing to grey.
- **Step 9a (E164): opening it from Simulate.** *Go to device* switches to Design; from Simulate the window opens where you are (`openDevices`), so it floats over the drawing. The devices listed first stay first until the window is closed. The line reads *n loads have no draw set: they count as 0; m have no device.*, with *Edit in Devices* and *Pick those with none* (*Pick them* when none has a device).

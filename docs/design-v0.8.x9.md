# Ferrule v0.8.x9: the plan for the ninth fix build of round one

Round one of v0.8 was built on 1 December 2026 (`design-v0.8.md`, build 0.8.9). Eight fix builds followed, the eighth on 7 and 8 December (`design-v0.8.x8.md`, PRs 283 to 314, build 0.8.118). **This plan is the ninth:** E206 to E233, raised by the user on 8 December talking through and testing build 0.8.118, ruled entry by entry the same day, and built on the user's word that evening.

**28 entries, in five parts.**

- **Wire numbers:** a fused or switched terminal starts a new number (E219); a volt-free loop numbered from its switch (E221); wire numbers at 2.0 mm, along the wire where there's no room beside it (E220); a supply's conductor marking its wires with its name (E232).
- **Keys, hints, toasts and Check:** one scheme for the modifier keys (E206, with E217's rail code), a hint box read from one table of keys (E207), toasts (E209 to E211), Check's list re-ordered (E212).
- **Simulate:** a backup fed from a backup (E214); a softer glow, grey edges and dead rails (E228); the door's switches and buttons working their parts (E223).
- **The door and details:** door devices drawn bolder (E231), a lamp's code centred and hidden while lit (E224), legends on a label plate with no box (E226), a layout working through a detail's frame (E225), a detail at 1:1.5 (E227).
- **The layout and the rest:** a distance typed to place an item (E216), a rail and its earth bar centred as a pair (E208), an earth bar's length from its points (E229), the earth points needed said (E230), a group's line flat (E215), a feed's name and bracket clear of its wire (E233), a lamp's colour code in one place (E218), link ends followed quickly (E213), the Devices window tiling (E222).

**The user's QA of 0.8.118 isn't finished.** It carries on beside this build and is merged into this build's QA (§4, step 10).

What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 brings it up to date.
2. `docs/rules.md`: the standing rules, R1 to R45. Each is cited by its number.
3. `docs/enhancements-v0.8.md`: the list, 233 entries. Read the head's bullet *Raised and ruled talking through 0.8.118*, then E206 to E233, every one, before step 1.
4. `docs/functional-specification.md`: what build 0.8.118 does.
5. `design-v0.8.x8.md` §6: what the eighth build decided.
6. In the folder, staged to look at and never brought into the repo: `qa-v0.8.118.md` (the user's run, part done) and `next-session.md` (what's still to rule).

**There are no mock-ups to open.** E231's was ruled from a picture in a chat; the entry says everything it showed.

**Each entry names where its code is, as read at 0.8.118.** They're pointers: check them again. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan.
- **The rules stand** (`docs/rules.md`). This build turns round one: **R41** (the modifier keys), rewritten by E206 in the PR that builds it. R21 was reworded with E207 when it was logged. E223 turns round v0.3's ruling that the door only shows in Simulate, which isn't a numbered rule. Nothing else is turned round; a step that finds it must turn one round stops that PR and says so in §6.
- **This build is E206 to E233, and nothing else.** Round two isn't built, in whole or in part: E2, E4, E12, E18, E19 beyond its feed, E20, E21, E23. Nor E6, E3, E110, E168, anything under *Looked at and left as they are*, or anything in `..\v0.9.0 Notes\`.
- **Kept as built, ruled 8 Dec 2026, and not to be "tidied":** *SPARE* rows on a coil's table; lamp tags; a wire's number printing where it goes into a terminal; a drop onto a rail with no number keeping its own (E152).
- **One drawing, in black and white** (R22). E231's door devices are bolder, not coloured.
- **Everything dragged on a schematic sheet is free, and snaps to half a unit with Ctrl** (E206, E217). E217's sweep finds any that isn't.
- **A feed's name and bracket are placed by which way its wire leaves** (E233), not dragged into place.
- **`docs/rules.md` is the repo's.** It's synced out to the folder and never brought in from it.
- **Nothing moves by itself; it's offered** (R31). E220's number written along its wire is where it's first drawn, not something moved: Check's CK-85 still says where one sits on a wire or part.
- **Nothing is drawn under 1.8 mm** (R30). E220's 2.0 mm is for sheet-column wire numbers only: a supply's number on a wire, tags, terminal numbers and rail names stay 2.3 mm.
- **Simulate changes nothing outside Simulate** (R32). E223's clicks on the door are clicks on the schematic part, through one piece of code.
- **Red is a fault, amber a warning** (R36). E228 changes how strong and how grey, not what the colours mean.
- **Check gets no finding the list doesn't ask for** (R39). E230's info line is asked for; E211 and E212 change how findings are shown, not what's found.
- **A bug is seen failing before it's fixed.** E221 was reproduced on KS-01 (sheet 6's INHIBIT loop reads 5-6) but its cause wasn't traced. E225's phantom squares and E224's off-centre code were logged from the user's pictures. Each is made to fail first; one that can't be is parked, with what was tried in §6.
- **Nothing waits for the user.** Where `CLAUDE.md` says to stop and wait, that entry's PR is parked, the reason in §6, and the build carries on with what doesn't depend on it.
- **The specification moves with the code,** in the same PR, keeping IDs.
- **No professional references,** and no links to chats or sessions in the repo.

## 2a. What was read before this plan, and what wasn't

Read at 0.8.118 while the entries were logged (8 Dec 2026):

- **E217.** `Canvas.svelte`: the `railcode` drag rounds to half a unit, a quarter with Ctrl; `labelDrag` (`labeldrag.ts`) is free, half a unit with Ctrl, for labels, ratings, rail names and coil tables; a wire's text follows `fractionAlong`, with no key.
- **E218.** `symbols.ts`, the lamp: its code at `(LAMP_COLOUR_X, 0.45)`, or `(LAMP_COLOUR_X, 1.9)` with a test terminal.
- **E219.** `renumber.ts`: rule 1 gives a wire on a supply the supply's number, *terminal or not*; rule 2 gives a wire on a terminal the terminal's. `joinGroups` (`conductors.ts`) bridges every terminal's two sides into one conductor unless `unbridged` says not, which only Simulate passes (E80).
- **E220.** `wires.ts`: `labelAround` puts an upright number `BESIDE` (0.45 units) left of a vertical leg, else right, by `room`. `textWidth("99-99")` at 2.3 mm is 5.70 mm; a motor's lines are 3 units apart (5.54 mm). At 2.0 mm `9-99` is 3.95 mm and `99-99` 4.95 mm.
- **E221.** `feed.ts`: built on KS-01, `feeds` returns nothing for the conductor on S6-34's terminal 14 (to the module's input on sheet 5 through a link pair) and nothing for 6-32 (a plant view's pin, terminal 6-32, S6-34's 13). Rule 3's fallback then takes the earliest sheet. In `feeds`, a join is counted only where `j.el` is the terminal's own element id; a plant's contact and a view's pins are links under other ids. Likely the cause, not proved.
- **E224.** `GaLayer.svelte`: the code is placed with `dominant-baseline="central"`.
- **E225.** `Canvas.svelte`: guides, gaps and the midway hold are each guarded by `!g.through`.
- **E227.** `ga.ts`: `DETAIL_ZOOMS = [2, 1, 0.5, 0.2]`.
- **E228.** `Canvas.svelte`: `.sim-rail-glow` at 0.75 opacity, 1 unit wide; `.sim-rail-edge` `#333`; only live rails are redrawn, so a dead one stays as drafted.
- **E229, E230.** `ga.ts`: `earthBarHoles` spreads any number of points between fixings set in by the bar's width. `checks.ts`: `earthBarChecks` returns nothing when the points are enough.
- **E213, E214.** Tried when logged, by the session that logged them (their entries say what was found).
- **E233.** `tags.ts`: a feed's bracket is given only among feeds with the same `pos[1]`, each within 4 units across. `drawFeed` (`symbols.ts`) puts the name at y −0.5 and the bracket at −2.4 to −2.8 whichever way the wire leaves.
- **E232.** `renumber.ts` rule 1: `c.number = String(d.tag)`; a `Distribution` holds a `name` and a numerical `tag`.

**Read against each other, 8 Dec 2026, and corrected in the list:** E206's line for a rail's colour code now points at E217 (free, half a unit with Ctrl); E223's latch is Alt and a click, E206's key, not Shift.

**Not read against the source:** E206 to E212, E215, E216, E222, E223, E226, E231. Each step starts by reading its entries' code.

## 3. The order of work

One step, one PR, but where a step lists parts (a, b, c): each part is a PR. The version moves on by one a PR; `main` stands at 0.8.124, so step 0 is 0.8.125.

| Step | Entries | Format | What may move on a print |
|---|---|---|---|
| 0 | The list, this plan, `CLAUDE.md` | no | nothing |
| 1 | (a) E219, E221; (b) E220; (c) E232 | yes (c) | wire numbers after a fused or switched terminal and on loops into inputs; every sheet-column wire number, smaller, and some along their wires; for E232, CP-02 sheet 14's drops and KS-01's case |
| 2 | E215, E218, E233 | no | every plant and module view's group lines; every lamp with no test terminal, and a rail-fed lamp's rail name; every feed whose wire doesn't leave downwards |
| 3 | (a) E206, E217; (b) E207 | no | nothing |
| 4 | (a) E209, E210; (b) E211, E212 | no | nothing |
| 5 | E213 | no | nothing |
| 6 | E214, E228 | no | nothing (Simulate isn't printed) |
| 7 | (a) E231, E224, E226; (b) E225, E227; (c) E223 | no | every door sheet and every detail of one |
| 8 | (a) E216, E208; (b) E229, E230 | yes (b), if a bar's length is no longer kept | earth bars on KS-01's and DB-01's backplates |
| 9 | E222 | no | nothing |
| 10 | The build | | |

**Why this order.** Step 1 changes which number a wire has before it changes its size, so the sheets are re-read once. Step 3 puts the key table in before anything later adds a key to it (E216's typed distance, E223's Alt and a click, E225's Alt). Step 7 draws the door anew (E231) before Simulate is worked from it (E223). Step 8's centred pair (E208) is built before the bar's length changes under it (E229), in the same step.

## 4. The steps

**Step 0.** Bring the folder's `enhancements.md` in as `docs/enhancements-v0.8.md` and this plan as `docs/design-v0.8.x9.md`. Bring `CLAUDE.md` up to date: *Where the work is* (the ninth fix build, E206 to E233, from PR 321, version 0.8.125; the list 233 entries, 229 to build); this plan's §3 table in place of x8's; the folder's table gains `design-v0.8.x9.md`, and `kickoff-v0.8.x9.md` joins what never comes in.

**Step 1.** Numbers. (a) E221 first: make KS-01's sheet 6 fail in a test, find why no feed is found, fix it, then E219 on top, which reads the same feed to tell a fused terminal's supply side. The five fixtures' numbers are read against their benchmark docs and the docs moved. (b) E220: 2.0 mm for sheet-column numbers, a supply's number left at 2.3 mm, and *along the wire* as the third place `room` tries. Every sheet of the five fixtures is looked at where the diff shows a number moved; KS-01 gains a motor on a sheet past 9 in columns past 9, the defining case. (c) E232: the tick, rule 1 giving the name, Check's two findings; KS-01 gains an uninterrupted supply, UL and UN in yellow, ticked; CP-02's UL and UN are ticked, and its sheet 14 re-read.

**Step 2.** E215's flat line, E218's lamp code and E233's feed, its name and bracket placed away from its wire, in a row or a column. Three small changes to symbols; one PR.

**Step 3.** (a) E206: the one table of keys, and every drag and click reading from it; E217's rail code and wire text go in as rows, with E217's sweep: every drag in Draft and Annotate listed in §6 with what it does free and with Ctrl, and any odd one out brought to the one rule. `docs/rules.md` R41 is rewritten here. Alt is tried on Windows first, as E206 says. (b) E207: the hint box, read from that table.

**Step 4.** (a) the toasts that say what moved, and the one that stays. (b) Check's toast and its list.

**Step 5.** E213, timed before and after on CP-01 and CP-02; the times in §6.

**Step 6.** Simulate. E214's repeated backup pass; E228's glow, edges, dead rails and the key.

**Step 7.** The door. (a) E231 with E224 and E226, as they're one redrawing of a door device and its legend. (b) E225, each of its three faults seen failing first on KS-01 sheet 15; E227. (c) E223: a click on a door device handed to its schematic part, through a detail's frame too.

**Step 8.** The layout. (a) E216's typed distance and E208's pair. (b) E229: a bar's length from its points; KS-01's and DB-01's bars rebuilt to it; E230's line in Properties and in Check.

**Step 9.** E222: the Devices window in a tile.

**Step 10.** The build, as `CLAUDE.md` says: the five fixtures rebuilt; one sweep of screenshots of every interface entry, looked through together; publish; CP-01, DB-01, CP-02 and KS-01 added and opened in the built exe; `qa-v0.8.<n>.md` written in the folder (KS-01 first, a section a step, every entry with something to try, then **what's left unticked of `qa-v0.8.118.md`** as a section of its own, re-read against what this build changed so nothing withdrawn or redrawn is asked for as it was); one push notification with the release's link; the report.

## 5. Built as drafted, to be judged in testing

- **E220:** 2.0 mm numbers on full sheets, printed; how often a number turns along its wire.
- **E228:** the glow at 0.4 and the grey edge, on KS-01 sheet 1 and CP-02 sheet 2.
- **E229:** bars at three times the thread against real ones.
- **E231:** a button's second ring and an emergency stop's dashed ring (both my calls in the entry); the code's size at small scales.
- **E219:** the numbers after each fused terminal on CP-02 against its drawing.
- **E206:** Alt on Windows.
- **E232:** the name as the wire's mark everywhere (my call in the entry).
- **E233:** names and brackets below and at the side; the supply's name written up the page beside a column.

## 6. Changed during build

*(Each small judgement call, with its step and PR.)*

- **Step 1a, PR 322. E221's cause, found.** KS-01 sheet 6 was made to fail first (no feed for the wire out of INHIBIT). Feeds count hops along Simulate's flow, which takes only the parts on a loop through a supply; a wire into a volt-free input (DI1's common unwired) carries no current back, so the whole branch from the door switch on had no count. Not the plant's contact: its pins are counted once the branch is. The counts now carry on along every closed part (never a load) from the nodes the flow reached. 6-34 on both sheets; no other example's number moved.
- **Step 1a, PR 322. E219: which side is the supply's.** The entry reads it from E34's feed. Conductors are worked out at every edit, and the feed needs a Simulate compile, too slow to run each time; so a fused or switched terminal parts where a supply (a block or rail assigned one) is on exactly one side, read from the wiring alone. That's every case on the examples: KS-01's 1-68 and CP-01's fourteen fused terminals off 24V. A fused or switched terminal with no supply on either side (CP-01's and CP-02's disconnect terminals between a contact and plant, CP-01's 13-25 and 15-25) stays one wire with its own number, as the entry says for one with no feed. A fused terminal fed from a breaker's outgoing wire rather than a rail is that case too: one wire, the terminal's number. Raise it if that one should part as well. CP-01's prints don't move: its parted wires' field sides print no number.
- **Step 1b, PR 323. E220: what counts as no room.** Text beside a vertical run is placed only where it keeps 0.2 units (about 0.4 mm) clear of the next vertical wire: without it, `10-52` at 2.0 mm cleared its neighbour by 0.1 mm and touched it in print. With it, a four-character number between poles 3 apart still reads across (0.76 mm clear), and a five-character one goes along its wire. On KS-01's new motor (sheet 10), the outer two numbers have room outside their wires, so they stay upright left and right; only the middle one turns along its wire. That's the rule as written (left, then right, then along); if you'd rather all three of a part's poles read alike, say so. Check's CK-85 cases on CP-01 (four), DB-01 (13-10), KS-01 (1-52) and three of CP-02's five now have room; CP-02's 12-29 still sits on a wire (its wire too short to write along), and Check says so.
- **Step 1b, PR 323. E220's case on KS-01** is on sheet 10 (top right, under the door isolator's sheet): short L1 to L3 rails, a three-pole isolator and a motor, WIDE NUMBERS. It adds two things with no device to Check's counts.
- **Step 1c, PR 324. E232: the wire past a drop.** The entry says a drop hides its mark and a wire elsewhere on the conductor prints UL. A wire's number went on its longest leg, which on KS-01's case was the drop (rail to terminal), so it printed nowhere on the sheet. A wire's number now goes on its longest leg that isn't a drop, where it has one. This was so for every supply's wire before (E152), so five more numbers print: KS-01 sheet 1 (a 3 beside K1-52), sheet 3 (a 3 on a field leg), sheet 6 (a 3 below JOINED's junction), sheet 10 (UL), DB-01 sheet 11 (a 4). Each is the wire's own supply number on a leg that isn't a drop. Raise it if you'd rather those stayed bare.
- **Step 1c, PR 324. E232's fixtures.** CP-02's UL and UN were local rails (on no supply). They're now a supply of their own, *UPS*, 230 V single phase, Bn and Bu as before, both ticked; Check's info line about a rail on no supply goes with them. E152's test of a drop onto a numberless rail now takes CP-02 with those rails made local again. KS-01's case is on sheet 10 (bottom left), fed by an Incoming supply of its own so Check doesn't say nothing feeds it; its tags are set to 20 and 21 so sheet 14's backed-up supply keeps 12 and 13 (they don't print). Sheet 7's wire sizes table lists *Uninterrupted UL* and *UN* with no number, and moved up 4 units with its screen to fit.
- **Step 1c, PR 324. E232's Check.** CK-51 says where a ticked conductor's name is another conductor's mark (its name, or an unticked one's number), and where a ticked one has no name. Names can't be emptied in the Supplies window, so the second only meets a file edited by hand.
- **Step 2, PR 325. E233: rows and columns.** A row groups feeds whose wires leave up or down, a column feeds whose wires leave left or right; so a feed can't be in both, and the entry's *a feed in both takes the row's* doesn't arise. Two feeds side by side with wires to the right, or one above the other with wires down, aren't grouped: their names would sit in each other's way. A feed's name now slides with *namesAt* as a rail's does (it was kept in the file but not drawn), and a group's bracket moves with its first feed's name. KS-01 sheet 11 gains two routers, one fed from below and one from the side, the entry's two cases.
- **Step 2, PR 325. E218's case** is on KS-01 sheet 7: the third RUN lamp's test terminal fed *From a rail*, 24V. Its T was unwired, so Check's two *terminal LT not connected* warnings for that sheet become one.
- **Step 3a, PR 326. E217's sweep of every drag in Draft and Annotate.** Free, and half a unit with Ctrl: a part's label block, its rating, a coil's tag once out of its box, a screen's cable text (all `labelDrag`); a rail's or block's end name; a coil's contact table; a rail's colour code (was halves, quarters with Ctrl: brought to the rule); a wire's number and colour along their wire (was free with no Ctrl snap: brought to the rule); a plant's mark round its outline (was free with no Ctrl snap: brought to the rule). A link end's label is its label block, so the same. Legends are Layout's, not Draft's. What moves on the grid as a part does, not as a label (parts, sections, clouds, a polygon's points, a wire's leg) is left on the grid.
- **Step 3a, PR 326. E206: Alt and a click placing on a layout.** Alt was *just there* for a drop as well as a drag (E195: no butting on a rail). With Alt and a click now placing and picking up the next, a part placed with Alt butts on a rail as any placing does; *just there* is a drag's alone (drag it with Alt). Say if a placed part should also land just where it's clicked when Alt is held.
- **Step 3a, PR 326. E206: Alt on Windows.** Alt pressed and let go, and Alt held for a key, are stopped from reaching the browser (its menu) on the sheet; Alt and a click on the sheet does nothing of the browser's own. Tried here in Chrome on Linux only: it's to be tried on Windows in your run (§5). Typing in a box is left alone. If Alt still takes the focus there, say so and I'll look again before any other key is swapped in.
- **Step 3a, PR 326. E206's table** also holds the short keys that appear in hints (R, Esc, the arrows, 1 to 6, Ctrl+Z and the rest) so E207 shows them. The Design table's and the sheet list's Ctrl/Shift+click read the table's *add to the selection* row, as the canvas's does.
- **Step 3b, PR 327. E207: where the box goes.** Bottom right of the sheet. The Simulate panel floats over the sheet's bottom right by default, so the box moves left of any floating window there. What the pointer is over is read by a part's body, not its texts' box, so a coil beside its contact table reads as a coil. Rows the box shows for a coil, a rail, a terminal or a part: Shift+click, the arrows and Shift+arrow, Ctrl's half units where something's dragged, and Alt+drag on a coil; for a plant view, Ctrl's half units sliding its mark. Tried in the browser here: over a coil, Alt lights *Alt+drag: pull the tag out of its box*; over LAMP TEST in Simulate, Alt+click left it *Held*; empty paper shows no box.
- **Step 4a, PR 328. E209, found on the way.** A rail drawn between two runs of trunking read its midway hold after the drag had ended, so it was drawn where it was dragged, not held midway (E201's drawn case). The hold is now read before the drag ends, for where the rail goes and for its toast. A dragged rail was held as it should have been.
- **Step 4a, PR 328. E209 and E210, tried in the browser** on KS-01's backplate: a breaker deleted from the row offered *Close up*, still there after 11 s, gone at the next edit (an undo); a breaker dropped into the row said *3 parts pushed along 34.5 mm: Ctrl+Z puts them back*. KS-01's backplate has no run of trunking either side of a rail, so a rail held midway is tried in step 8 (E208 adds the case). A toast that only tells now fades after 5 s (was 4 s).
- **Step 4b, PR 329. E212: how a finding finds its group.** Check's 80-odd findings are written where they're found, with no kind on them; the one table (`CHECK_GROUPS`) is a list of what each says, matched in order, first match wins, and a finding none names is Wiring's. Every finding on the five examples lands in a group by a pattern, not by falling through. Text placed on something (a label overlapping, a number or colour code on a wire) is under *Numbering and tags*; a junction on a wire it isn't joined to is *Wiring*; spare channels and points confirmed by hand are *Plant and controller*; rail fill and the bill of materials are *Layout*. Within a group, findings about the whole project come first, then sheet by sheet.
- **Step 4b, PR 329. E211: one toast an edit.** Where the same edit already has a toast with a button (deleting a breaker from a row offers *Close up*), that toast stays and Check's new findings go under *New* in the Check window without a toast, so *Close up* isn't lost. One new finding is named on the toast; several are counted. Tried on KS-01: LAMP 1's wire deleted gave an amber *New warning: Sheet 1: P1-23 terminal +V not connected* with *Show*, which opened Check with it under *New* and in *Wiring*; undone, no toast.
- **Step 5, PR 330. E213's times,** in the browser here (headless Chrome on Linux, so quicker than a Windows PC, but read against each other). Each a range over several tries, from the action to the second frame drawn after it. **Following a link end** to its partner on another sheet and back: CP-01 263 to 429 ms before, 62 to 113 ms after; CP-02 527 to 917 ms before, 97 to 135 ms after. **Switching sheets** (Page Down): CP-01 467 to 820 ms before, 83 to 165 ms after; CP-02 882 to 1981 ms before, 210 to 668 ms after. **A click in Simulate** (an isolator): CP-01 44 to 47 ms before, 30 to 50 ms after; CP-02 44 to 63 ms before, 47 to 62 ms after (unchanged: it didn't redraw texts). **Check** runs off the drawing's thread (E84): 299 ms on CP-01 and 422 ms on CP-02, unchanged. Drawing one sheet's texts alone, without the browser: CP-01 16 ms on average (68 ms at worst) before, 4 ms (12 ms) after; CP-02 28 ms (136 ms) before, 5 ms (20 ms) after. Nothing else found slow on the way.
- **Step 6, PR 331. E214's case** is on KS-01 sheet 14: a second UPS, its battery input on the first UPS's 24 V bus, with its own lamp (BACKED UP 2). That lamp has no device, so E174's figures for the first UPS and the power supply read as before. Sheet 14 moves on the print, which §3's table didn't list for step 6 (it says nothing moves): the case is new drawing, and nothing else on the sheet moved.
- **Step 6, PR 331. E228's values,** as a starting point to judge in testing: the glow #ffe27a at 0.4 (was 0.75), 2.6 times the wire's weight (was wider); a light wire's or rail's edge #8c8c8c, just over the wire's weight (was #333 and heavier); dead wires and rails #a8a8a8, thin. A dead rail is drawn over the drafted one on a paper-coloured line so the heavy line doesn't show. Earth bars and feeds aren't greyed: the earth isn't a supply Simulate makes live, and a feed is its supply's mark, not a rail.
- **Step 7a, PR 332. E231: the emergency stop's head.** A dashed ring outside the bezel would run onto the legend above it (1 mm clear on the door), so the head is drawn at the device's edge and its bezel inside it, at 0.85 of a lamp's; *ES* is in the bezel with no inner ring, so it still fits at 1:5.
- **Step 7a, PR 332. E231: the heavy ring on a small door.** At 1:13.7 (CP-02) a 0.25 ring filled most of a lamp and hid its lens, so the bezel is kept to a third of its radius: there it's about 0.14, still twice the thin rings. Every bezel at 1:5 and larger is 0.25.
- **Step 7a, PR 332. E231: where the code won't fit its lens or cap.** It's as large as fits with its corners a little in from the circle. Where that's under 1.8 mm, it's drawn at 1.8 mm within the bezel, over the rings on its white halo, as the code was before (KS-01's LAMP 1 and LAMP 2 at 1:5, CP-02 detail A's LAMP TEST); only where it won't fit even so is the device drawn empty. The halo is a fifth of the code's size, so a large code doesn't knock out the hatch. A rotary isolator's handle keeps its collar as drawn (E173): it isn't one of the entry's devices.
- **Step 7a, PR 332. E226: what's on a plate,** by E192's one test: the device's middle on a label plate (`plateUnder`). Ferrule's bill of materials lists no plate for a legend, so there was nothing to take out of it; CK-87 reads the legend's box as before.
- **Step 7b, PR 333. E225's three faults, each made to fail first** on KS-01 sheet 15 in the browser. The phantom squares: a picked item's outline was drawn through every frame on the sheet, each where that frame would place it, though it shows only in one; now only in a frame whose detail it's in, cut off at its edge. The missing outlines: a layout's outlines were drawn under it, so a label plate (filled white) hid those of the devices on it, on the door's own sheet too; they're drawn over it now, outline only, on every layout sheet. And Shift and drag on an item through a frame was taken as Shift and a click (adding it), so no box began; it boxes now, and Ctrl and a click adds, as on the item's own sheet.
- **Step 7b, PR 333. E225: what a frame's guides and distances measure to:** the items the frame shows (inside its detail, at least in part) and the detail's edge, in the source sheet's millimetres. A rail held midway (E201), butting on a rail (E195) and a drag kept on the sheet (E186) still apply on the item's own sheet only, as before: the entry names guides and distances.
- **Step 7b, PR 333. E227's case on KS-01:** detail C (MODE) at 1:1.5, its caption saying so. B stays turned at 1:1, as E187's case; B at 1:1.5 upright is for testing, as the entry says (it fits upright there).
- **Step 7c, PR 334. E223: what shows on the door as it's worked.** The handle turns (E173), a held push button's outline fills, and every door device that works its part is outlined in orange over the door, so a label plate or a selector's plate doesn't hide it. A selector's knob on the door is drawn as before, not turned to its position: the entry asks only that the click reach its part; drawing the knob at its position would be a widening, for you.
- **Step 7c, PR 334. E223 tried in the browser** on KS-01: sheet 12, LAMP TEST held (its outline filled while down, out on release), MODE stepped, DOOR ISOLATOR turned to 0; sheet 15, LAMP TEST through detail B (turned) held the same way. The hint box over a door device reads the part's keys (*Click: held while the mouse is down*, *Alt+click: latch it in*).
- **Step 8a, PR 335. E216: the box.** It opens on a click on a figure (not the press, which would take its focus as it opened), over the figure; the figure typed is kept to the half mm, as items move; a click away closes it, as Esc does. Shown on a layout's own sheet only: on a detail sheet the item's distances are E225's, while it's dragged. Found on the way: the box was first put inside the hint box's block, so it showed only while there were hints; it's outside it now (a test says so).
- **Step 8a, PR 335. E216: as if dragged there.** A device typed into place is dropped as a drag drops it: onto a rail it's over, butting up to a neighbour within its own width (E195), so a figure typed that close to a neighbour lands against it, as a drag would; Alt held as Enter is pressed puts it just there. Anything else moves by the figure.
- **Step 8a, PR 335. E208: which bar, and how.** An earth bar lying the same way as the rail, inside the channel's two edges (runs, or a run and the plate's edge), along the rail's length at least in part; the nearest where there are several. The bar stays put and the rail moves, on whichever side of the bar it is, so the gap from each edge to the pair is the same; it's never put over the bar. On KS-01's backplate the rail dragged down towards the middle is held 5 mm above its two earth bars, 97.5 mm from the run above and from the bar's foot to the plate's edge. The toast says *Rail and its earth bar held midway*.
- **Step 8b, PR 336. E229: the length kept in the file,** set from the points as a file opens, so the format doesn't move (§3's *if a bar's length is no longer kept*). The default bar is 20 points at M5, 345 mm (it was 450). CP-01's and CP-02's backplates move with DB-01's and KS-01's, which §3's table didn't list: all four start from that default. KS-01's bars are 108 mm (3 at M6) and 75 mm (2 at M5); their builder no longer types a length. *Length* in Properties reads *Length (mm), from its points*, greyed, dashed.
- **Step 8b, PR 336. E230: with no backplate laid out and no bar,** Check's line says *N earth connections on the drawing; no backplate laid out yet for its earth bars*, on the first schematic sheet; with a backplate and no bar it's the warning it was. The fixtures' notes gain the line: KS-01 4 against 5 points, CP-02 5 against 20, DB-01 3 against 20.
- **Step 9, PR 337. E222: the rundown.** It was drawn beside the Devices window's own frame, so docked it would have read the tile and docked too; it's drawn inside the window now, where Modal makes anything it opens float. Tried in the browser: in Simulate, Devices opened, its ⌃ put it in a tile beside the sheet, the Simulation panel floating over the sheet as before. In Design, which shows no tiles, it floats as every window does there.

## 7. What follows

The user's QA of this build, with the rest of 0.8.118's. What it finds is E234 on. Round two starts only on the user's word, with a plan of its own. Still to rule: `next-session.md` in the folder.

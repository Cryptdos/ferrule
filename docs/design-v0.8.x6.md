# Ferrule v0.8.x6: the plan for the sixth fix build of round one

Round one of v0.8 was built on 1 December 2026 (`design-v0.8.md`, build 0.8.9). Five fix builds followed: 0.8.20, 0.8.33, 0.8.48, 0.8.58 and, on 5 December, the fifth (`design-v0.8.x5.md`, PRs 254 to 266, build 0.8.71). **This plan is the sixth:** E116 to E127, drafted on 5 December 2026 from the first morning's testing of 0.8.71.

**It's a small build:** three fixes to Simulate (E116, E117, E122), two things E112 left out (E120, with E121's break), tweaks asked for while testing (E118, E119, E123, E124, E125), one KS-01 case (E126), and one feature brought in from v0.9's ideas: a simplified view of a schematic sheet, on screen and in print (E127, ruled 5 Dec 2026). It goes out on the user's word.

**No step is expected to move the file format.** A 0.8.71 project should open in this build. If a step finds it must move it, it does, as `CLAUDE.md` says, and §6 says why.

**How it runs is for the kickoff to say.** This plan is written to run straight through with no stop inside it. Anything that would stop the build is parked and carried past (§2).

What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 brings it up to date.
2. `docs/enhancements-v0.8.md`: the list, 127 entries. **The copy in the user's folder is newer than the repo's:** step 0 brings it in. Read E116 to E127, the head's paragraph *The sixth fix build*, and the new line under *Looked at and left as they are* (a motor's phase rotation).
3. `docs/functional-specification.md`: what build 0.8.71 does.
4. `design-v0.8.x5.md` §6: what the fifth build decided.
5. In `C:\Temp\eCAD\v0.8.0 Notes\`, staged to look at and never brought into the repo: `qa-v0.8.71.md` (the user's run so far).
6. The concepts canvas the kickoff names: the Devices table (E125) and the break line (E121). E127's drafts are pictures in the folder, `mockups\simplified-view-drafts.png` and `mockups\simplified-view-close-up.png` (draft B is the one ruled, with ratings hidden as well); they don't come into the repo.

**Each entry names where its code is, as read at 0.8.71.** They're pointers: check them again. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan.
- **Build each entry as written,** not as it could be improved. A better idea goes in §6 for the user.
- **This build is E116 to E127, and nothing else.** Round two isn't built, in whole or in part: E2, E4, E7, E12, E18, E19 beyond its feed, E20, E21, E23. Nor is E6 (moved to v0.9), E3, E110, anything under *Looked at and left as they are* (a motor's phase rotation among them), or anything in `..\v0.9.0 Notes\`.
- **A new entry logged while this runs** (E127 on), marked for this build, is built in the step it belongs to, or in a last step before the build if that step has merged; noted in §6.
- **Loads and ratings are Simulate's** (ruled 5 Dec 2026). E117 and E118 change them only there. **E124's finding is wiring, not loads:** it reads which line each terminal is on, as the *takes* finding does, and no draw or rating. Check gets no other new finding.
- **Red is a fault; amber is a warning.** *No draw set* is grey on the sheet and amber in the panel's one line (E118); *Not set* in the Devices table is amber (E125). Neither is red.
- **`-- A` stays** where amps aren't known (ruled 5 Dec 2026): E118 adds why, and takes nothing away.
- **One place for each thing.** A contactor pushed in is its coil's flag (E22), given from its poles: one state (E119). A three-phase supply's voltage to neutral is worked out in one place (E123). What a point is missing is one list, read by Properties and by Simulate's crosses (E116). Every break is drawn by one piece of code (E121).
- **Simplified is two stages and hides only** (ruled 5 Dec 2026, E127): nothing is renamed, nothing moves, and no part is drawn a second way. It's one rule read where text is drawn. A third stage, relays as R1 and R2, and lamps untagged were drafted and dropped: they aren't built.
- **Plant and modules share one piece of code** where an entry covers both: E121's break.
- **Later entries win over earlier ones,** and the earlier statements are rewritten: E116 for SM-33's *needs its return* where there are two or more Lines; E118 for SM-22's and SM-43's *Live · max* on a load; E120 for DR-65's *no line for other views*; E122 for SM-5 and E106's *in on each line* where there are two.
- **Nothing waits for the user.** Where `CLAUDE.md` says to stop and wait, that entry's PR is left open and unmerged, the reason written in §6, and the build carries on with what doesn't depend on it. One push notification, at the end.
- **The specification moves with the code,** in the same PR, keeping IDs.
- **KS-01 gains each entry's case** in the PR that builds it; its pinned findings and `docs/benchmark-ks01.md` move with the PR that moves them.
- **No professional references,** and no links to chats, sessions or the concepts canvas in the repo.

## 2a. The cross-check, done before this plan

The twelve read against each other and against 0.8.71, 5 Dec 2026. The faults were tried on scratch projects outside the repo:

- **E116.** `roleProblems` (`points.ts`) asks every supply in for a return. `powerLoad` (`sim.ts`) has taken lines with no return since E106, and x5's cross-check tested a three-wire plant input drawing current. So the plant simulates while its terminals are crossed: the rule is stale, not the simulation.
- **E117.** A 5 VA lamp wired on LT and −V, on L1 and N: Simulate lights it; `supplyLoads` gives the supply nothing for it and lists no load. `solve` reads a load's `a`, `more` and `b`; a lamp's `test` isn't read.
- **E122.** A transformer across L1 and L2 with a lamp on its secondary: `flowOnPage` runs both primary wires from the supply to the transformer. Its load is right (5 VA on the supply; 0.0125 A on L1 and on L2, none on L3).
- **E123.** Check on a 400 V three-phase supply with a neutral: a 230 V lamp from L1 to N passes; a 400 V one reads *fed from Three phase, 231 V AC*; across L1 and L2, a 400 V one passes and a 230 V one reads *400 V AC*. So the *takes* finding knows line to line from line to neutral already: **a transformer across two phases needs no new check.** What's wrong is 231, and that 230 passes on a 3% margin (`same`, `supplies.ts`).
- **E124.** A motor with U on L1 and V and W both on L2: energised in Simulate, 900 VA on the supply, Check silent.
- **E120.** `plantDrawnOnce` (`modules.ts`) has both views' addresses for its message, so the words beside a break need nothing new worked out. `onOtherViews` (`Props.svelte`) is rendered for modules only.
- **E126.** A condition's `ref` can be a point (`plant:<id>:<name>`), and an output's `follows` has a `delay`: the case should build from what's there. If it doesn't, that's a finding (§6), not a thing to build round.
- **Order.** E117 before E118, as E118 changes how the figure E117 corrects is written. E121 before E120, so the new breaks are drawn the new way and the prints move once. E116 before E120's pictures, so KS-01's fan is uncrossed in them. E124 after E116 and E122: all three read a load's lines.
- **E127.** Every text prim has a role (`TextRole`), wire text a `data-role`, and a rating its `rating` mark; the drafts were made from real prints of CP-02 sheet 12 by hiding those classes, so the rule is known to give the picture ruled. *POWER BY OTHERS* carries the `rating` mark too (so that it drags): it must stay, and E120's words with it. A lamp's colour is a note and stays.
- **E127 against the rest.** It reads what E120 and E121 draw, so it's built after them. It doesn't touch Simulate's figures (E118): those follow *Figures*. It changes no full print: every fixture's full pictures are the same before and after, and its own check is the simplified pictures against the full ones, text gone and nothing else moved.
- **E124 in Simulate is the one change here that can stop something that runs today:** a three-phase load drawn with a line missing or doubled stops running. The fixtures' tests say whether any of theirs is drawn so; if one is, it's the drawing that's put right (and said in §6), not the rule.
- **What moves on a print.** E121 moves every break on every fixture (module views on CP-01, CP-02, BMS-01 and KS-01; *power by others* where a fixture has it). E120 adds a break and words to KS-01's supply fan, sheets 1 and 5. The KS-01 cases add to their sheets. Nothing else: E116 to E119, E122 and E124 are Simulate and Check; E123 and E125 are windows.
- **What else reads what these change:** Claude's tools (`simulate`, the device tools) and `docs/mcp.md` with E118 and E124; `docs/benchmark-ks01.md` with every KS-01 case; the README's Devices and Simulate screenshots with E125 and E118.

## 3. The order of work

| Step | What | PRs | What may move on a print |
|---|---|---|---|
| 0 | Set up: the list, this plan, `CLAUDE.md` | 1 | nothing |
| 1 | Simulate's fixes: E116, E117, E122 | 1 | KS-01 sheet 1's new transformer case |
| 2 | Figures: E118 | 1 | nothing |
| 3 | Operating and checking: E119, E124 | 1 | KS-01's new motor case |
| 4 | Supplies: E123 | 1 | nothing |
| 5 | Breaks: E121, then E120 | 2 | E121: every break, its edge alone. E120: KS-01's supply fan, sheets 1 and 5 |
| 6 | The Devices table: E125 | 1 | nothing |
| 7 | KS-01's actuator: E126 | 1 | KS-01's new case |
| 8 | A simplified view: E127 | 1 | nothing in full; simplified prints are new |
| 9 | The build | 0 | |

`main` stands at `0.8.71`: step 0 is `0.8.72`.

## 4. Each step

**Step 0.** Bring the folder's `enhancements.md` into `docs/enhancements-v0.8.md` and this plan into `docs/design-v0.8.x6.md`. Rewrite `CLAUDE.md`: this plan in place of the fifth's as the one being built, the fifth's as built (PRs 254 to 266, build 0.8.71); the list at 127 entries; the folder table and *Only these come into the repo* with `design-v0.8.x6.md` added and `kickoff-v0.8.x6.md` named as never coming in; the print pictures and steps of this build in *How a step runs*; *Settled, and not to creep back* gaining: a motor's phase rotation isn't checked; `-- A` stays where amps aren't known; a supply's voltage can always be typed; a simplified view is two stages, hides only, and renames nothing.

**Step 1.** E116, E117 and E122 in one PR. KS-01 gains E122's case on sheet 1 (a 400/24 V transformer across L1 and L2, a lamp on its secondary, with generic devices). E116 and E117 are judged on what KS-01 has (the supply fan; sheet 7's lamps with LT). Tests hold each fault as tried in §2a.

**Step 2.** E118. Interface: drive Simulate with puppeteer and look at each thing its *To look at* lists. The README's Simulate picture is retaken.

**Step 3.** E119 and E124 in one PR. KS-01 gains E124's case (a motor with two terminals on one line); its finding is pinned. Sheet 1's own motor is the case for a phase lost in Simulate and for the contactor pushed in.

**Step 4.** E123. One function gives a three-phase supply's voltage to neutral; `supplies.ts` and `supplyload.ts` read it. Check's pinned findings move only where one printed 231.

**Step 5.** Two PRs. E121 first: print pictures before and after, every break's edge and nothing else. Then E120: the words, the *Go to*, and KS-01's supply fan.

**Step 6.** E125. Interface: puppeteer, each thing its *To look at* lists, on both tabs. The README's Devices picture is retaken.

**Step 7.** E126. If the case can't be made from what's there, write what's missing in §6, park the PR, and carry on.

**Step 8.** E127. Interface: puppeteer, each thing its *To look at* lists. Print pictures of every sheet of the five fixtures, full and simplified: the full ones match the step's *before*; the simplified ones differ from them only in text that's gone. The README gains a line and a picture. If it can't be finished clean, park it: the build goes out without it.

**Step 9.** The build, as the kickoff says.

## 5. Built as drafted, to be judged in testing

Calls the entries make that the user hasn't ruled on. Each is marked *My call* in its entry:

- **E118:** *no draw set* in grey on the sheet, and one amber line in the panel counting them.
- **E120:** *CONTROLS NOT DRAWN* (or *POWER NOT DRAWN*) beside the break while the other section has no view.
- **E123:** a list that can be typed over, not a fixed one; the nominal pairs 400/230, 415/240, 380/220.
- **E125:** concept A (columns by kind) with the tags on hovering *Used*.
- **E127:** Export DXF stays full; where *Simplified* sits in the title block.

And points built as the user asked, to look at:

- **E119:** held while the mouse is down, Shift+click to leave it in; a relay's contacts not pushed.
- **E121:** the size of the one zigzag.
- **E122:** in on the lower-numbered line and back on the other.
- **E124:** a three-phase load not running in Simulate with a line missing.
- **E127:** what's hidden and what stays, as ruled (draft B, and ratings); *Full* as the print's default.

## 6. Changed during build

*(Written as it's built: the step, the PR, and what was decided.)*

- **Step 0, PR 267.** The plan's step 0 said *the list at 126 entries*; the list has 127 (E127 came in after that line was written), so `CLAUDE.md` says 127 and this plan is corrected to match. `CLAUDE.md`'s *Settled* line gains the four the plan names, the fourth (a simplified view) worded from E127.
- **Step 1, PR 268.** *E122's case on sheet 1:* the sheet had no room near the L1, L2 and L3 rails, so the case is top right, between the heater and the fused lamp, its primaries straight off the three-phase Incoming supply's L1 and L2 and routed by hand over the heater's wires (crossing the short 24V rail there, as K1-30's taps cross the L2 and L3 rails), so nothing else on the sheet is routed again. Two things that were there move with it, both its own connection: the supply's L1 and L2 arrows each gain a junction dot (three wires on each now), and conductors 7's and 8's numbers print on the new wires in place of the rails' feeds (the colours stay on those). Sheet 1's note was full, so the case has a *What to check* of its own above the 24V rail. *E122:* the supply takes the current back on the higher line as it does at its return, so the loop reads right with the transformer the only load on L2 as well as with KS-01's pump and lamp on it. *E116:* a Power output with two or more Lines needs none either (the entry says *a supply in, or a supply out*). *E117:* a lamp lit through both +V and LT counts once; one wired on LT alone is in the max where LT reaches the supply (tested by taking TESTED's +V wire away).
- **Step 2, PR 269.** *E118, decided where the entry leaves it open:* a load that feeds a supply (a power supply's input) keeps *Live · max*, as it carries what that feeds; every other load shows its draw once, lit or not. *Pick them* on the panel's one amber line goes to the first load's sheet and picks those on it, as Check's findings do. On KS-01 the line reads *28 loads have no draw set*: most are plant points (the controller's modules, sheet 5's plant), which count as 0 today. A plant point's own figure isn't printed on the sheet (it wasn't before: a figure is printed under an element, and a plant point isn't one); it's in the Power tab. *-- A*'s why is a tooltip (an SVG `<title>` on the sheet, `title` on the panel's row, dotted underline there). **The README's Simulate picture** was CP-01's firemans override, and CP-01 has no devices, so nothing E118 changes is in it: it's retaken on KS-01 sheet 1 with *Figures: All* and the Power tab, with its alt text rewritten.
- **Step 3, PR 270.** *E124's case* is on sheet 6 (*Check*, where the deliberate findings are), not sheet 1, which is full: short L1 and L2 rails of the three-phase supply top right and a motor, TWO ON L2, its taps routed by hand; sheet 6's note gains a line. *E124, decided where the entry leaves it open:* a load none of whose three terminals is on any supply's conductor is unwired, and left to the findings that already say so, so a motor just placed isn't told about three times. A plant's three-line Power input *with* a neutral (KS-01's duct heater) is held to the same rule in Simulate (all three lines live, each a different one), as the entry names a plant's input with three Lines whatever else it has. **Read this one:** sheet 1's TIED (E99's case, V and W tied onto 24V) now has a finding, *U, V and W aren't on a line*: it's a three-phase motor on no three-phase line, as the entry words it (*on another supply, or on nothing that's fed*). It's pinned, and the benchmark doc says why. No fixture's load stopped running. *E119:* a click on a contactor left in lets it out (*clicked again*); pushing it in and letting it go are logged as the flag they are, so a replay does the same.
- **Step 4, PR 271.** *E123:* the list is a datalist under *Voltage* (Chrome shows it as a drop-down on the box, and any number can still be typed), on each supply and on *+ New supply*; the box is widened for the list's arrow. *400 V between lines, 230 V to neutral* sits above the band line beside the box, on three phase only. Where the voltage to neutral is used: Check's *takes* (`voltageAcross`), and in Simulate a line-to-neutral load's amps, a line's VA (*A phase: … VA*) and a three-phase device's rating in VA. A three-phase load's line current stays VA ÷ (√3 × the voltage between lines), as that's the voltage between lines, not to neutral. KS-01's three-phase figures move with it (*A phase* 507.9 → 505.8 VA); Check's pinned findings don't (none printed 231). The v0.6 test that pinned *231 V AC* now pins *230*.
- **Step 5, PR 272 (E121).** The one zigzag is 1 unit across and 1 along (the canvas's *Break line*), at the middle of the edge: three short strokes, out, across and back, so it reads as the canvas has it. Print pictures: 41 sheets moved (CP-01's module views, CP-02's, BMS-01's and KS-01's sheet 5), every change a thin strip along a broken edge, checked sheet by sheet; 66 unchanged. Two earlier tests found a break by its many points: they now look for the break's six.
- **Step 5, PR 273 (E120).** *The address:* the entry writes *CONTROLS ON 5.3*; Ferrule writes every place as sheet-column with a hyphen (a module view's own *(5-6)*, the bracket on a link end, Check's messages), so the words read *CONTROLS ON 5-6*, as a module view's are. Say if you'd rather the dot. *Laid out* as the canvas has it: the section's name on one line, *ON 5-6* (or *NOT DRAWN*) under it, beside a break on the left or right; on a top or bottom edge, one line; with no free edge, a block by the top left corner as *power by others*'s is. Properties' line reads *Controls: on 5-6* with *Go to*, or *Controls: not drawn yet*. *Double-click:* the words sit outside the view's box, so the canvas looks for them on every plant view before it picks a part. **For step 8:** the words are drawn as *power by others*'s are, so E127 keeps them with it.
- **Step 6, PR 274 (E125).** Built as concept A on the canvas: the top heading has *Name*, *Maker · Part* (one column, as the concept has it; sorting by it sorts by maker then part), *What it says, by its kind* across four columns, *Size mm*, *Used* and *Library*; each group's heading has its name across the name and maker columns and its kind's columns, each a button sorting within the groups. *The entry's terminal block* is read as the distribution block (the kind whose device has *Ways*); terminals, push buttons and the rest show every value their devices have set, up to four. *Kind* is gone as a column, as the groups say it; *Used*'s tags are its hover. The window is widened from 980 to 1120 so *Not set (100%)* fits. The old one-line *electrical* text had nothing else reading it, so it's gone with its test. **The README had no Devices picture to retake**: it gains one (KS-01's), with a short paragraph, under Design.
- **Step 7, PR 275 (E126).** Built from what's there, on sheet 5, with nothing new in the code: a plant, *Damper actuator* (M), terminals 1, 2, 3 and 5 (1 its plant common), *Power* a power input (+V on 2, 0V on 1) off short 24V and 0V rails of the Controls supply, *Control* an analogue input on 3 allocated to the UIO's IO7, *Feedback* an analogue output on 5 allocated to IO8, following *Control* with a 10 s delay on its rise. KS-01's UIO is a universal module whose channels were all digital inputs, so IO7's form is set to an analogue output and IO8's to an analogue input, with their roles, as a user would set them; its C (11) is wired to 0V. Sheet 5's note was full, so the case has a *What to check* of its own. Check moves by count only (*Spare: 13 controller channels*, one more thing with no device, one more load not saying what it takes). **A finding, not built round** (as the entry says): the expectation *IO8 should be on when IO7 is* reads *Broken* for the ten seconds the actuator travels, then *Held*. It should read *Waiting*: the delay that holds it back is the actuator's *Feedback* timer, between IO7 and IO8 through the plant, and `timersFor` (`sim.ts`) doesn't find a plant output's follow timer through its wiring to a module's input. It's held as it is in a test and on the sheet, for your word on a fix. Also seen, and as it was: an analogue output is a supply in the Power tab, its figure *-- A* (no voltage to work amps at), which E118's *why* now says.
- **Step 8, PR 276 (E127).** What a simplified view hides is one test, `simplifiedHides` (`symbols.ts`), for every part: a terminal's number, a part's rating text, a plant or module view's terminal ids, and (on wires) a wire's colour. Everything else stays: tags, labels, wire numbers, call-outs, notes, cross-references, contact tables, a supply's placed words and a plant view's words for its other section (E120's, marked to stay). The switch, *Simplified*, sits beside *Colour check* in Draft, Annotate and Simulate (not Layout or Design, which have nothing of this to hide); it lives in the editor and isn't saved, so a reload starts at *Full*. GA sheets are never simplified. Print and *Export PDF* ask *Full* or *Simplified*, *Full* focused; *Export DXF* stays full (§5). A simplified print's title block reads its status then *SIMPLIFIED* (`As built · SIMPLIFIED`), in the status row, so no new field was needed. Checked: every full print as step 7's (108 sheets the same); in the simplified prints 89 sheets lose text and nothing is drawn anywhere but the status row, and CP-02's sheet 12 reads as draft B.

## 7. After this build

The user tests it. More fixes need the user's word and a plan of their own. Round two (E2, E4, E7, E12, E18, E19, E20, E21, E23) still has no plan, and its stops stand (`design-v0.8.md` §7). Verify (E6) is v0.9's.

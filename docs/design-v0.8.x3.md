# Ferrule v0.8.x3: the plan for the third fix build of round one

Round one of v0.8 was built on 1 December 2026 (`design-v0.8.md`, build 0.8.9), its first fix build on 2 December (`design-v0.8.x.md`, build 0.8.20), and its second on 3 December (`design-v0.8.x2.md`, PRs 216 to 228, build 0.8.33); E72 reverted E69 on its own after it (PR 229, 0.8.34). **This plan is the third fix build:** what testing 0.8.33 raised, E73 to E87, with E22 and E34 (with E19's feed) brought in from round two. All are ruled or decisive as of 3 December 2026, and were read against each other and the source at 0.8.34 before this plan was written (§2a).

**Testing 0.8.33 is finished** (3 Dec 2026): its last findings are E85 to E87. Nothing is built until the user says go. A fix logged while this runs is E88 on (§2).

It runs straight through, **with no stop inside it** (ruled 3 Dec 2026: it's left running overnight). E74's stop after CP-01 is replaced by a gate (step 6), and anything that would have stopped it is parked and carried past (§2). It ends with a build for the user to carry on testing. Round one closes on the user's word.

**Verify (E6) is no longer in v0.8** (ruled 3 Dec 2026): it moved to v0.9, so round two is nine entries (E34 having come in here). Step 0 says so in the repo.

**E34 comes in at the end** (ruled 3 Dec 2026), with E19's feed, the one piece of E19 it needs: step 8.

**The whole build is by Opus** (ruled 3 Dec 2026), E19's feed included: no model switch inside it. Commits say so (`Co-Authored-By: Claude Opus 5.5`).

What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 brings it up to date.
2. `docs/enhancements-v0.8.md`: the list, 87 entries. **The copy in the user's folder is newer than the repo's:** step 0 brings it in. Read E22, E34 and E73 to E87, and the head's *Read against each other, 3 Dec 2026*.
3. `docs/functional-specification.md`: what build 0.8.34 does.
4. In `C:\Temp\eCAD\v0.8.0 Notes\`, staged to look at and never brought into the repo: `review.md` points 139 to 155 (the findings behind each entry), `qa-v0.8.33.md` (the user's run), `v0.8.33 qa_pics\`, and `to-rule.md` (what's still to rule), `v0.8.33 qa_pics\` (E85's screenshots), and `e79-trial.patch` (E79 as tried: about 40 lines in `flow.ts`, run against 0.8.34 with the suite passing; applied in step 2, never kept).

**Each entry names where its code is, as read at 0.8.33 or 0.8.34.** They're pointers: check them again. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan.
- **Build each entry as ruled,** not as it could be improved. A better idea goes in §6 for the user.
- **This build is E22, E73 to E87, and E34 with E19's feed,** and nothing else.
- **Round two isn't built, in whole or in part,** but for E19's feed, built with E34 in step 8: E2, E4, E7, E12, E18, E19 (its chains, settings and schedules), E20, E21, E23. Nor is E6 (moved to v0.9), E3, anything under *Looked at and left as they are*, or anything in `..\v0.9.0 Notes\ideas.md`.
- **The lock holds, with its test.** A fix or quality-of-life improvement logged while this runs (E88 on), marked for this build, is built in its step, or in step 7 if that step has merged; noted in §6.
- **Later entries win over earlier ones,** and the earlier statements are rewritten: E87 turns round E67's cable text; E85 narrows E24's refusal; E77 narrows E54; E78 and E79 rework what E28, E53 and E71 built in `flow.ts`; E82 takes out E68's arrows (E65 stays); E73 follows E66; E75 changes what DR-34's marks are.
- **Simulate changes nothing outside Simulate.** E80 parts a terminal's sides in Simulate only: the drawing, the numbers, Check and the file are unchanged by it (ruled 3 Dec 2026).
- **Nothing waits for the user.** Where `CLAUDE.md` says to stop and wait (an entry that can't be built as written, two entries that contradict, CI failing in a way that can't be fixed on its branch, something costly to reverse), that entry's PR is left open and unmerged, the reason written in §6, and the build carries on with what doesn't depend on it. Nothing costly to reverse is done unasked. One push notification, at the end, with everything.
- **Check gets no finding the list doesn't ask for.**
- **One place for each thing.** A contact's marks are worked out once (E75, E83); which terminals are joined is worked out once, for conductors and Simulate alike (E80).
- **The specification moves with the code,** in the same PR, keeping IDs. Where several entries rewrite one statement (SM-1: E22, E80; SM-5: E77 to E79, E81; NU-7: E82), each PR rewrites it for what's built so far.
- **KS-01 gains each fix's case** in the PR that builds it (`CLAUDE.md`); its pinned findings and `docs/benchmark-ks01.md` move with the PR that moves them.
- **Standards are the user's references.** Never write that Ferrule complies with one.

## 2a. The cross-check, done before this plan

Read on 3 Dec 2026 against 0.8.34 (`main` at PR 229), after the user asked for a consistency sweep. Each entry's *From the sweep* note has what changed in it.

**Run on scratch copies (nothing pushed):**
- **E77:** each lamp side's load only while that side is live. CP-02 sh. 2 at rest: no current on any LT wire; lamp test held: all three run. CP-02 sh. 11, lamp test held: LT wires and returns run, no +V wire does.
- **E78:** a field link's ends pass current on. KS-01 sh. 3: rail to 3-11, the link and 3-13 to +V all run.
- **E81:** each further *Line* of a *Power input* a load of its own. DB-01 way 1 runs on L1, L2, L3 and N; the whole suite passes (853).
- **E80, as two conductors everywhere** (not as ruled): 18 wires renumber on each of CP-01 and CP-02, and Check warns of duplicate numbers at every such terminal. That's why it's ruled as Simulate-only.
- **E74:** two approaches, 12 and 32 sheets moved across the examples (the entry has both). The second is the start; the entry sets out the measure, the fix and the gate.
- **E83** was found here: CP-02's wire list names 108 contact ends by pole 1's number.

**Settled by the cross-check:**
- **E75 needs no file change.** A contact's terminal names stay (13/14, 21/22, 11/12/14); only the printed marks change, as a timed contact's already do. No wire moves, no `FORMAT_VERSION` move, and E76's drop on reading touches no contact.
- **Simulate in order:** the loads first (E77, E81, E22), then which way current's drawn (E78 with E79), then E80, which changes what a wire's node is in `flow.ts` and is easier on the reworked code.
- **E22 keeps *flagged* apart from *energised*,** so a flagged coil carries no current and draws nothing.
- **E76 on reading:** a plant or module view's terminals are worked out with the project.
- **E82:** E68 was built with E65 in PR 225: only E68's part comes out, including its drop of a leg's colour on reading. The examples set their legs to *Field*, so nothing printed moves.
- **Prints, in order:** E82 moves nothing; E75 and E83 change text only; E74 moves routes, so it's built last, its *before* pictures taken once everything else has merged, and the sheets judged show routing alone.
- **Files:** no entry adds to the file. If a step finds it must, it moves the format on and says so in §6.

**E79, tried and ruled** (3 Dec 2026): current fed in where it comes in and taken out where it leaves, every wire an equal resistance, solved once. The ring is fixed, the suite passes (853), and across every example at rest and with each switch worked (257 states) one wire is drawn differently, now as at rest. The trial's patch is kept outside the repo.

**E84, measured:** 0.8.20 and 0.8.34 time the same; Check runs on the drawing's thread 0.7 s after each pause (CP-02 280 ms), two-thirds of it `supplyOf`'s search; indexed, 130 ms.

## 3. The order of work

| Step | Entries | What it is | On a printed sheet |
|---|---|---|---|
| 0 | | Set up: the list, this plan and round one's §7 into the repo; `CLAUDE.md` up to date; slow tests | Nothing |
| 1 | E77 with E81; then E22 | Simulate: what carries current | Nothing |
| 2 | E78 with E79; then E80 | Simulate: how current is drawn; opening a terminal | Nothing |
| 3 | E73; then E76 | Check, and wires on terminals a part no longer has | Nothing |
| 4 | E82 | Incoming legs set by hand | Nothing (the examples set theirs) |
| 5 | E75 with E83 | Contacts' marks, on the sheet and in the lists | Relays' and timers' marks |
| 6 | E74 | The router, CP-01 first, merged only through its gate | Routes, as judged |
| 7 | E84; then E85 with E86; then E87 | Editing without hitches; views and their commons; a screen's cable text | Nothing (E84, E87); E85: a shared common's place and heading |
| 8 | E19's feed with E34 | A wire numbered from where it's fed | Wire numbers past a feed, through Renumber |
| 9 | | The examples checked; **the build; stop** | |

Version: `main` stands at `0.8.34`, so step 0 is `0.8.35`, and every PR moves it on by one.

## 4. Each step

**Step 0. Set up.** Stage from the folder and bring in `enhancements.md` as `docs/enhancements-v0.8.md`, `design-v0.8.md` (its §7: round two without E22 and E6), and this plan as `docs/design-v0.8.x3.md`. Bring `CLAUDE.md` up to date:
- the plan being built is this one; the list is 87 entries: 85 to build in v0.8, E3 left, E6 moved to v0.9;
- round two is nine entries (E2, E4, E7, E12, E18, E19, E20, E21, E23), its stops before and after E19 (E19's feed is built here, with E34); E6's stop goes with it, to v0.9;
- *Settled:* "no Verify workbench in round one (it's round two's E6)" becomes "no Verify in v0.8: it's v0.9's (E6, moved 3 Dec 2026)";
- *How a step runs:* this build runs without a stop (E74's gate in its place; a blocked entry parked, not waited on), the print-picture rule for its steps 4 to 8, and the build at its step 9;
- *The user's folder:* `design-v0.8.x3.md` joins what comes into the repo; `to-rule.md` never does; `test-workbench.md` and its pictures go with E6 to v0.9;
- the folder's names table gains `design-v0.8.x3.md`.

Raise the timeout on the tests that build CP-02 (they pass in CI and time out at 5 s on a slow machine). Version `0.8.35`.

**Step 1. Simulate: what carries current.** Two PRs. Nothing on a sheet moves.
- **E77 with E81** (both in the loads `compile` and `currentFlow` add): a lamp side's load only while that side is live; each further *Line* of a *Power input* a load against its return. Check the three-phase input with no Neutral (E81's note). Tests: CP-02 sh. 2 at rest and lamp test held; sh. 11 held; DB-01 way 1 on three phases; KS-01 cases (a lamp lit through +V beside one lit through LT; a three-phase load).
- **E22:** a coil or timer clicked in Simulate is flagged (`toggle`, `hold`), Shift+click a timer at once; drawn with a flag mark and not red; listed under *Coils and lamps*; *Reset* clears. Tests per the entry. Look at CP-01's fan control sheet.

**Step 2. Simulate: how current is drawn.** Two PRs. Nothing on a sheet moves.
- **E78 with E79:** direction by each point's place between supply and load (or as ruled at the go), field links passing current. Compare every example in Simulate before and after, at rest and with things operated: what moves is listed in §6. Tests: KS-01 sh. 3's link and ring, and every case on sh. 1 as before.
- **E80:** one function for which terminals are joined, called by `refreshConductors` and by `compile` with openable terminals left unbridged; each piece a node; `flowOnPage`, the live wires and a part's live test read a wire's node. A fused, knife or switched fuse terminal clicked opens, drawn open. **CP-01 and CP-02 with every terminal closed draw current exactly as before,** and their numbers and Check findings don't change: tested. A KS-01 case on sh. 1.

**Step 3. Check and wires.** Two PRs. Nothing on a sheet moves.
- **E73:** a join through a field link names the link's sheet and *Show* picks it. KS-01's snapshot moves to *Sheet 4:*.
- **E76:** after any params change, wires on terminals the part no longer has are deleted (one place, `updateElement`), *Undo* restores both; dropped on reading too. A test per kind of change; KS-01's breaker case.

**Step 4. Incoming legs set by hand.** E82, one PR. Print pictures of the five fixtures before and after: **nothing may move.** The arrow's clause out of `fieldEnd` and E68's colour drop on reading out of `validate.ts`; the examples' builds set `field: true` on their incoming legs; KS-01's tests and *What to check* say they're set by hand. The specification's statements from E68 go back to 0.8.20's, with *set by hand* said.

**Step 5. Contacts.** E75 with E83, one PR. Print pictures before and after: **only relays' and timers' contact marks may change** (on the contacts and in the contact tables); nothing moves. One function for a contact's marks by its coil's type, read by the contact's `draw`, `contactMarks` and `endName`. Wire lists and terminal plans checked against the sheets. A KS-01 sheet gains a relay, a contactor and a timer with each kind of contact.

**Step 6. The router.** E74, as its entry sets out: the measure; the fix (the second approach, contact tables as obstacles, `repairRoutes` rejecting a run along a rail it isn't wired to); the tests. Print pictures of every fixture before, taken on `main` once step 5 has merged.
- **CP-01 first,** every sheet printed before and after and the scan rerun, every moved sheet looked at; **then the rest,** DB-01, CP-02, BMS-01 and KS-01, the same way.
- **The gate, in place of the stop** (ruled 3 Dec 2026): it merges only if, on every fixture, none of the scan's three counts goes up and every moved sheet looked at is as intended; otherwise its PR is left open and unmerged, said in §6 and the report, and the build carries on without it. Every moved sheet is saved side by side in `C:\Temp\eCAD\v0.8.0 Notes\v0.8.x3 E74\` with the scan's counts, for the user's judgement on the build.

**Step 7. Performance, views, and the screen.** Three PRs.
- **E84,** its own PR: Check in a Web Worker, parts found by an index (handed over, never stored on the project). CP-02's Check and an edit profiled before and after; the examples' findings and print pictures unchanged.
- **E85 with E86** (both a view's terminals): a shared common drawn on its home view only (none drawn on the others; E51's line names it), its heading with the channel shown; E24's refusal no longer stops a channel whose common is elsewhere; Check's info line for a view showing no terminals. Print pictures before and after: **only a shared common's heading may change.** KS-01 sh. 5's cases; its pinned findings gain E86's line.
- **E87:** a screen's cable text as its rating block. Print pictures: nothing moves.

**Step 8. Numbered from where it's fed.** E19's feed with E34, one PR, built last so it numbers the fixed drawings. The feed is one function in core, the start of E19's chains: for each potential, with every part closed, the terminal nearest a source (`currentFlow`'s counts); of two, the nearer, then the one drawn first. Renumber's step 3 (`renumber.ts`) starts a conductor from it where there is one, after terminals and supplies (NU-5, NU-7); a locked number stays. Tests: the user's case rebuilt (1-22A through F2-7 reads 2-7 on both sheets), an interlocked coil, a start button beside its holding contact, a wire with no feed keeping today's rule. The examples renumbered through Renumber's table, every changed number listed and read against its drawing in §6; print pictures before and after. A KS-01 case on sheet 4. The rest of E19 stays in round two, by Fable with its stops (ruled 3 Dec 2026).

**Step 9. The examples, and the build.** Rebuild CP-01, DB-01, CP-02, BMS-01 and KS-01; each opens, prints every sheet, and Check finds what its benchmark lists. Run the publish job, check the examples add and open in the built exe, write `qa-v0.8.<n>.md` for the user's run (KS-01 first), push-notify the user with the release's link and the report (§5, §6, each step's PRs, anything unticked and why), and stop.

## 5. Built as ruled, to be judged in testing

- **E22:** the flag mark, and the timer's two kinds of flag told apart.
- **E79:** current's direction, as ruled; how it reads on your own projects.
- **E84:** whether editing still hitches anywhere.
- **E85:** where the home is (the first view that shows a channel relying on it), and the Properties line naming it.
- **E86:** the info line's words.
- **E34:** each renumbered wire read against its drawing; the feed's two rules (every part closed; the nearest, then drawn first).
- **E80:** *Terminal (click to open)*, and how an open terminal is drawn.
- **E81:** a three-phase load with no Neutral, if it needs its lines loaded against each other.
- **E82:** the examples' incoming legs set to *Field* by hand.
- **E75:** relays' and timers' marks against the bases in the panel.
- **E74:** every moved sheet, side by side in `v0.8.x3 E74\`, judged on the build; if the gate held it back, its open PR.

## 6. Changed during build

Judgement calls made while building, each with its step and PR.

- **Step 1, PR 231 (E77).** A lamp lit with neither side live (wired the other way round, across a return) is drawn on +V, as before, rather than carrying nothing.
- **Step 1, PR 231 (E81).** The further Lines are drawn as part of the input's one load (not loads of their own), so Check's supply comparisons and the supplies' load figures count the input once, as before. **A three-phase input with no Neutral** was never powered, as the entry suspected: it now loads across its first two Lines (that decides whether it's on), the rest drawn against the second, and a supply with no return (three phases, no N) has its phases drawn against each other. Your call on the build (§5).
- **Step 1, PR 231 (KS-01).** Sheet 1 gains two lamps lit through +V with their LT on the lamp test's wire (ON 1, ON 2), and a duct heater on a three-phase Incoming supply of its own, *Three phase* (a fourth supply). Check's *loads don't say what supply they take* goes from 15 to 18 with them; the snapshot and `docs/benchmark-ks01.md` move.
- **Step 1, PR 232 (E22).** The flag mark: a small orange flag at the coil's top left corner (the top right is the contact table's), filled when its contacts are over now (a coil, or a timer flagged at once), outlined on a timer flagged to run its time. The panel reads *flagged* or *flagged at once*. A coil flagged with `Shift` is flagged as by a click. The Simulate hint and the bar's note mention it. Claude's simulate tool wasn't given a flag action (not asked for).
- **Step 2, PR 233 (E79).** Built as `e79-trial.patch` tried it, in `flowOnPage`, with the hop search kept as the fallback where a conductor has no place in or no place out. **What moved in Simulate,** compared wire by wire over CP-01, DB-01, CP-02 and KS-01, at rest and with each switch, button, selector, breaker and plant output worked in turn (225 states): one wire on the examples, CP-01 sh. 8's 0 V link with the 16 A breaker (F8-46) open, now drawn coming back as at rest, as the trial found; and KS-01 sh. 3's field link (E78) and its new ring (E79).
- **Step 2, PR 233 (E78).** A field link's role at its far terminal is `in` or `out` on each side by which conductor `currentFlow` counts nearer the supply (not *both*, as a link end is), so the solve settles which way it runs. The solve doesn't take the link as a join by itself (it works one conductor at a time), so E78's rule was needed. **KS-01 sheet 3** gains RING: a lamp fed by a tee off the wire to a boundary terminal and round through a link below the boundary (the entry's tee, as a case of its own beside LOOPED, so LOOPED stays the plain link case); Check's *loads don't say* count goes 18 to 19.
- **Step 2, PR 234 (E80).** How an open terminal is drawn (§5): a fused terminal as a blown fuse (its fuse broken and crossed); a knife or switched fuse terminal with its blade swung right out, as the knife symbol already reads open when closed. Listed as *Terminal (click to open)* unless it has a label. A closed openable terminal is outlined and filled like a closed fuse or breaker (the existing *active* look). **To make it exact:** a closed terminal carrying current is a no-hop step in `currentFlow`'s counts, and `flowOnPage` draws its two pieces as one conductor again, so CP-01 and CP-02 with every terminal closed draw exactly as with plain terminals (tested at rest and with 40 inputs each worked; across all four examples and 225 states, nothing moves). Their numbers and Check findings are unchanged (tested). Opened, its pieces are apart.
- **Step 2, PR 234 (KS-01).** Sheet 1 gains short 24V and 0V rails at its top right with a lamp, FUSED, fed through a fused terminal (one more load: Check's count 19 to 20).
- **Step 3, PR 235 (E73).** KS-01's sheet 4 note now says Check names this sheet for the join (one line reworded); its pinned finding moves from *Sheet 2:* to *Sheet 4:*, with `docs/benchmark-ks01.md`.
- **Step 3, PR 236 (E76).** The earth block's rule the entry keeps (*a wired terminal is never dropped, the count kept up to it*) wasn't in the core at 0.8.34, only its even-count half: it's now in `updateElement`, which raises an earth block's *Terminals* to its highest wired terminal before the wires are looked at. A contact's kind is one of the changes that takes terminals off: normally open to normally closed takes the wires on 13 and 14 (its 21 and 22 are new), and changeover to normally open takes those on 11 and 12, as the entry lists it. **Undo** brings both back, as every change is one step on a copy of the project.
- **Step 4, PR 237 (E82).** The examples' incoming legs set to *Field* by hand (`setWireKind` in each build, BMS-01's and KS-01's three-phase heater legs too), so their prints don't move (my call, as the entry has it). `setWireKind`'s refill of a colour when a wire is set back to *Panel wiring* came in PR 225 under E68's name, but serves *Kind* on any wire, so it stays: setting a leg to *Field* and back gives it its arrow's colour again. Your call if it should go.
- **Step 5, PR 239 (E75, E83).** An **unlinked contact** (no coil, or worked by a quantity) keeps today's marks, numbered as a contactor's (13/14, 21/22, 11/12/14): the entry rules by coil type only. An **unnumbered pole** is 1, or 2 for a closed contact that isn't timed, so a contactor's marks are exactly as they were. **Print pictures:** 46 sheets change on CP-01, CP-02, BMS-01 and KS-01; printed again with the old marks put back, every sheet matches step 4's but KS-01's *of 8* in its title block, so only contacts' marks and contact tables moved. **KS-01** gains sheet 8, *Contacts*: a relay, a contactor and a timer, each with a normally open and a normally closed contact in a chain to a lamp, and a changeover fed on both sides; nine more loads in Check's count (20 to 29). Beyond the wire list, the points schedule's *Wired to* names a contact by its mark too (the one other place a contact's terminal is named in words).
- **Step 6, PR 238 (E74): built, the gate held it back, left open and unmerged.** Built as the entry's second approach, narrowed to the wires it's about: a sheet is routed as before; then only each wire that runs along or turns on a rail it isn't wired to, or runs on past a stub facing away from its other end before turning, is routed again, with contact tables as obstacles, that stub free to turn any way, and the repairs rejecting a run along a rail and keeping their routes off tags, labels and tables (routing every wire again moved too much and raised crossings on BMS-01 and KS-01). **The scan's counts all went down or held** (CP-01 11/9/241 to 0/8/238; DB-01 0/0/0; CP-02 6/39/323 to 0/33/262; BMS-01 3/10/110 to 0/6/107; KS-01 3/3/3 to 0/2/3; along a rail / through text / crossings). **But not every moved sheet is as intended**, so by the gate it isn't merged: of 34 moved sheets, CP-01 sh. 10 is as wanted (the healthy and override returns loop just above their coils, none along the top rail), but on CP-02 sh. 11 two re-routed wires now pass through lamps' tags (P11-29, P11-63) and 11-11 runs along the top edge of the terminal block, and on KS-01 sh. 1 the loops to K1-52's and K1-57's A1 swing wide round the coils and cross the 0V rail. The scan doesn't count a wire through its own part's text, so these don't show in its counts. Every moved sheet is side by side in `v0.8.x3 E74\` with the counts (`scan counts.md`). E74 stays unticked; the build doesn't have it. Note: since step 2a added RING, KS-01 sh. 3's 3-24 no longer reaches the rail as built here (it turns 11 units above A1); with E74 it turns just above A1.
- **Step 7, PR 240 (E84).** The index is handed over for a piece of work that doesn't change the project and dropped when it's done (`withElementIndex`, `src/core/elementindex.ts`): Check's whole run, and the drawing working out each part's texts and shape. Outside those, parts are searched for as before, so nothing kept can go stale. `supplyOf` and the contact cross-references find parts through it. **Profiled:** Check on CP-02 from about 415 ms to 185 to 220 ms here, CP-01 from 186 ms to about 90 ms; in the browser, Check now runs in its own worker (the page's main thread no longer runs it; the same edit on CP-02, a sheet's parts nudged, leaves a long task of 150 to 190 ms on both builds, which is the edit itself: the copy, routing and redraw). Where a browser has no Worker, or the worker fails, Check runs as before. Findings and print pictures unchanged on all five fixtures (103 sheets).
- **Step 7, PR 241 (E85).** **Where the home is:** the common is a terminal ticked on a view like any other, ticked with the first channel on it, so on a fresh split it's the first view showing a channel on it. It stays there while that view shows a channel relying on it: a channel ticked on an earlier view, or a view moved, doesn't take it, as that would drop its wires. When its home stops showing one (a channel unticked, the view or its sheet deleted), it moves to the first other view, by sheet then place, that shows one. **Plant views** by the same code (`placeCommons`, `sharedPins`, the per-view heading in `plantPinsParam`): a terminal two points share isn't refused on a second view but stays where it is, and moves on with the points relying on it; one unticked by hand while its view still shows a point on it is left unticked. **The heading** follows the channel shown where the common's heading is a channel's (its group a point's name, or none); a group typed by hand stays. **Print pictures:** two sheets move. KS-01 sh. 5 by its case (IO3 on the right view, C (5) on the left under IO4, the note reworded); BMS-01 sh. 8's heating valve actuator, whose 0 is shared by Power and Position with only Position shown on that view: its 0 is now under POSITION, not POWER. Nothing else moved.
- **Step 7, PR 241 (E86).** The line says *tick its channels* for a module and *tick its terminals* for plant, as each view's tick list is. It's the new CK-78, at the end of the Drawing table. KS-01's pinned findings gain it; no other fixture has an empty view.
- **Step 7, PR 241, for you (not built).** A split module view's title gives its channels as a range from first to last (*IO3–8* on KS-01 sh. 5's right view, which doesn't show IO4): a gap reads as included. It was so before E85 for any channel ticked on another view; a title naming the channels shown as Properties' line does (*IO3, IO5–IO8*) would read true. For you to rule, not in this build.
- **Step 7, PR 242 (E87).** The cable text is marked as the screen's rating (`rating: true`), so `ratingAt`, `ratingBlockRect` and the rating drag move and box it; nothing new in the file. **KS-01** sh. 7's screen has its cable dragged 2 units down (`ratingAt` [0, 2]) and the note says so. **Print pictures:** KS-01 sh. 7 alone moves, by that drag; nothing else.
- **Step 8, PR 243 (E34, E19's feed).** **The counts:** Simulate's flow with every part closed and every load on, its phases at 0, counted along the parts that carry current and not on through a load: Simulate's own counts also run back from a return through a load, which made a wire next to a lamp's return look one part from a supply (CP-02's K11-32:22 to its lamp had no feed that way). **An analogue output isn't a feed:** Simulate takes it as a source, but it's a signal, so a wire from one (CP-01's AO channels through K11-16 and K11-36) keeps today's rule, as the entry has a signal between two devices; a digital voltage output, a power output and a power supply's are feeds. *Say if a digital output should be a signal too.* **Ties** by the feed terminal's own place (sheet, then height, then left), not its part's. **KS-01** sh. 4 gains FEED: a fuse at the right, its outgoing wire level to a contact further left and on to a coil, numbered from the fuse (4-71; today's rule gave the contact's 4-63); its note two lines longer, where it was; Check's *loads don't say* count 29 to 30. With FEED on the sheet the router, which routes a sheet as a whole, takes 4-27 off the 24V rail (the fault E74 is about) and up beside PRESSURE OK, where its number met the coil's label: the label is dragged to the right of the coil.
- **Step 8, PR 243, every changed number, read against its drawing** (Renumber on each example as built at step 7; DB-01 and BMS-01 unchanged). **CP-01:** 8-46 → 8-33, the wire from PSU-01's output (terminal 4) to F8-46 and UPS-01: fed from the power supply's output. **CP-02:** 29-8 → 29-6, 29-13A → 29-21, 29-18 → 29-36, 29-23 → 29-51: each a K8 contact on sheet 29 to an A28-7 input, now from the contact; 8-26 → 8-19, from S8-19's terminal 1 to A28-7's inputs on sheet 28 through link pairs; 8-26A → 8-18A and 8-33 → 8-19A, from S8-19A's terminals 12 and 14 to K8-16's and K8-23's coils, their lamps and A28-7 (the selector's poles stand in columns 18 and 19); 11-38 → 11-16A and 12-38 → 12-16A, the Auto wire from S11-17's and S12-17's terminal 3 to the run relay, its lamp, the NC contact and A30-7; 11-72 → 11-50A, the same from S11-51; 11-38A → 11-38, 11-72A → 11-72 and 12-38A → 12-38, each a K11-32, K11-66 or K12-32 contact to its lamp, now plain as the number above them moved. **KS-01:** 7-13 → 7-7, F7-7's outgoing wire to T7-13's primary, from the fuse. **Print pictures:** only these numbers move on CP-01 sh. 8, CP-02 sh. 8, 11, 12, 28, 29 and 30, and KS-01 sh. 7; KS-01 sh. 4 by its case too.

## 7. After this build

- **Testing carries on** on this build: what it finds is E88 on (or on from the last added here), for a further fix build on the user's word.
- **Round one closes on the user's word.** Then, before round two's plan is written, each round-two entry is read against the final round-one build.
- **Round two,** nine entries, as `design-v0.8.md` §7 has it. Its stops stand: before and after E19.
- **v0.9 opens with Verify** (E6, with `test-workbench.md`), once v0.8 is solid.

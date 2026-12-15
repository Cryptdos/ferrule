# Ferrule v0.8: enhancements

The list for v0.8. It carries on from `..\v0.7.0 Notes\enhancements.md`, which is closed: everything on it (E1–E36) is built, in 0.7.19.

Only decided points are here, ready to build. Remarks made while testing are noted in `qa.md`; each is numbered into `review.md` until it's decided, then moves here (one that's already decisive comes straight here). Entry numbers start again at E1 for v0.8.

**The feature list is locked** (ruled 1 Dec 2026): v0.8 is large enough, and it isn't to grow any further. The only entries added from here are fixes for what QA on 0.7.19 finds and that need patching in v0.8. A new feature, or a widening of an entry that's here, waits for a later version and is parked in `..\v0.9.0 Notes\ideas.md`. Round one of the build was kicked off on 1 Dec 2026 (`design-v0.8.md`); fixes found from then on are logged here the same way. **Every tweak or fix out of QA goes in as an entry** (ruled 2 Dec 2026), unless it's judged a new feature when it's written up, which is said to the user and parked in `ideas.md`. **A quality-of-life improvement can come in at the round-one stop** (ruled 2 Dec 2026, in place of 1 Dec's *conveniences are parked*): round one is to end as a solid, functional build with good quality of life and low friction. The test for one: it smooths a way of working that's in the build already; it brings no new data, file change, check or behaviour of its own to be tested; and it's small. What fails that is still parked (the check on a supply's protective device was, the same day: a new judgement about the drawing).

**The lock is lifted** (ruled 5 Dec 2026). *Your ruling:* v0.8.x is to be rock solid and well featured, with nothing to complain about, before v0.9's large updates and Verify are built into it on the way to a release build. Features found testing the fix builds come in as entries (E96 on), as fixes do. Round two and E6's move to v0.9 stand as ruled.

**The fifth fix build is E96 to E115, but E110, in one build** (ruled 5 Dec 2026), by the plan `design-v0.8.x5.md`. They were read against each other and against the source at 0.8.58 before the plan was written (the plan's §2a). **Loads and ratings are Simulate's** (ruled 5 Dec 2026): worked out and shown only there, so Draft and Check stay quick; Check says nothing of them. *Max* is everything a thing can reach, all on at once: no diversity and no inrush, by your ruling.

**The sixth fix build is E116 to E127, in one build** (drafted 5 Dec 2026 from the first morning's testing of 0.8.71; it goes out on your word), by the plan `design-v0.8.x6.md`. Each was read against the source at 0.8.71, and the faults tried on scratch projects, before it was written down (the plan's §2a). Where an entry makes a call you haven't ruled on, it says *My call*; those are listed in the plan's §5. **A motor's phase rotation isn't checked** (ruled 5 Dec 2026): it's under *Looked at and left as they are*. **A simplified view comes in from v0.9's ideas** (ruled 5 Dec 2026, E127): two stages, full and simplified, hiding small print and renaming nothing. A three-stage view, and one that drew relays as R1, R2 with lamps untagged, were drafted the same morning and dropped: they didn't read as Ferrule's drawing.

**The seventh fix build is E128 to E138 with E7, in one build** (raised and ruled 5 Dec 2026 on build 0.8.81, the same afternoon; built on your word), by the plan `design-v0.8.x7.md`. The simplified view becomes the *Streamlined view* (E128): it keeps a plant's and module's terminals and a lamp's *LT*, hides every tag but a coil's and its contacts' (E129) and the number on a drop onto a rail (E130), and is marked where E7's serial is to print. Print takes colour or black and white with it (E131). **E7, the panel's serial, comes in from round two** (ruled 5 Dec 2026): its footer is the line E128's marker shares.

**The eighth fix build is E139 to E205, in one build** (raised and ruled 6 and 7 Dec 2026 on build 0.8.86; built on your word, 7 Dec), by the plan `design-v0.8.x8.md`. It turns round the seventh's view and print: **no Streamlined view and no colour printing** (E152 and E140 withdraw E127 to E131). One drawing, drawn one way: no terminal markings on parts, a contact's pole in its tag (E151), wire numbers read across at 2.3 mm (E153). **One Earth conductor is built in** (E149), the one exception to *nothing is built in*. **A fused terminal is read against a rating** (E167), turning round E107's ruling. Simulate draws live wires in their own colours (E202), and red is a fault's alone. The layout gets fixed-size door devices whose text is their Draft label (E184, E189) and its placing tools (E194 to E201).

**A project drawn in 0.7.19 doesn't open in 0.8** (ruled 1 Dec 2026, in keeping with no backwards support before release): at 0.7.19 Ferrule refuses any file whose format isn't its own (`validate.ts`), and several entries here change the file. Nothing is written to bring an older file up to date. What's worth keeping is kept as an example's build script (E17), which is rebuilt with every change to the format.

233 entries, E1 to E233: 229 to build in v0.8, two looked at and left as they are (E3; E168, not wanted), one replaced (E110, by E114), and one moved to v0.9 (E6, Verify). E24 to E37 are fixes out of QA on 0.7.19, added after the lock; E38 to E51 are out of QA on the round-one build (0.8.9); E52 to E71 out of QA on build 0.8.20, the first fix build; E72 to E87 out of QA on build 0.8.33, the second; E88 to E95 out of QA on build 0.8.48, the third, and site drawings read against it; E96 to E115 out of QA on build 0.8.58, the fourth; E116 to E127 out of QA on build 0.8.71, the fifth; E128 to E138 out of QA on build 0.8.81, the sixth; E139 to E205 out of QA on build 0.8.86, the seventh, and a reference drawing set read against it; E206 to E216 out of talking through and trying build 0.8.118, the eighth; E217 to E233 out of QA on it. E6 is what the Test workbench (Verify) is for, moved to v0.9; its details are in `test-workbench.md`, with its questions all ruled (its §10).

Statements such as `LA-26` are from the functional specification, `docs/functional-specification.md` in the repo (a copy is in `..\v0.7.0 Notes`).

## The order it's built in

**Fixes first, then features** (ruled 1 Dec 2026). *Your ruling:* with this many fixes, all of v0.8's fixes, tweaks and quality-of-life entries are built before any of its new features. It's a massive update and usability is at its toughest right now, so the fixes come first, to a stable build, before the big sprints.

- **The two rounds, with the fix builds at the round-one stop, are the whole of v0.8:** every entry on this list but E3 (left as it is) and E6 (moved to v0.9), and nothing else.
- **Round one, 24 entries:** E1, E5, E8, E9, E10, E11, E13, E14, E15, E16, E17, E24, E25, E26, E27, E28, E29, E30, E31, E32, E33, E35, E36, E37.
- **The round-one build has the three examples to work with** (ruled 1 Dec 2026): CP-01, DB-01 and CP-02 on the project list (E17), so round one isn't done without E17. The user's two more follow after round one and beyond (ruled 1 Dec 2026): they're drawn once drafting has little friction, as until it works well they aren't worth the drafting time.
- **Round one runs straight through, with no stop inside it** (ruled 1 Dec 2026), and ends with a build that has the three examples in it, ready for testing. Its plan is `design-v0.8.md`.
- **STOP after round one, for as long as it takes** (ruled 1 Dec 2026): the round-one build is used and QA'd, a lot, and what that finds is fixed, until basic drafting is very stable; it has a lot of friction now. Round two isn't expected to follow closely, and starts only on the user's word. Fixes found at the stop go in as entries, under the lock as before. Point 45 (DB-01 and CP-02 against their drawings) is judged there, as E17 puts them on the project list.
- **Found at the stop, to build before round one closes:** E38 to E51, fourteen entries. Faults are collated and read against each other before they're built (ruled 2 Dec 2026). **These fourteen were cross-checked on 2 Dec 2026 and go out as one fix build on the user's word,** by the plan `design-v0.8.x.md` (built as PRs 205 to 215, build 0.8.20); testing carries on on that build (`qa-round-one.md`), and what it finds is E52 on, for the next.
- **Found testing build 0.8.20, for the second fix build:** E52 to E71, twenty entries: E52 to E69 from points 116 to 136 (`review.md`), E70, the kitchen-sink project, asked for with them, and E71 from point 137, found while the plan waited; ruled 2 Dec 2026 (E71 decisive as raised). They went out as one fix build, by the plan `design-v0.8.x2.md` (built as PRs 216 to 228, build 0.8.33). E52 to E54 and E71 come with a patch already tried (`qa-116-118.patch`). Point 122 is parked for v0.9; points 132 and 135 are closed as they are.
- **Found testing build 0.8.33:** E72 (point 138), raised 3 Dec 2026 before testing and ruled after it: E69 reverted whole, built on its own in PR 229. E73 (point 139), a fix: CK-53 naming the wrong sheet since E66. E74 (point 140), a fix: a wire into a terminal that faces away from it routed along a rail. E75 (point 141), a fix: contacts numbered as the relays, contactors and timers in the field are. E76 (point 142), a fix: wires left on terminals a part no longer has. E77 (point 143), a fix: current drawn on a dead lamp-test wire. E78 and E79 (point 144), fixes: no current drawn through a field link, and current drawn the wrong way round a ring of wires. E80 (point 146), a tweak: a fused or switched terminal opened in Simulate; ruled 3 Dec 2026 into the third fix build, Simulate parting its sides itself. Point 145 is folded into E77. E81 (point 147), a fix: current drawn on L1 only of a three-phase load. E82 (point 148), ruled 3 Dec 2026: E68's incoming legs reverted, a leg a field wire only when set by hand. E83 (point 149), a fix found reading them against each other: the wire list names a contact's terminal by pole 1's name, not its printed mark. E22 (flagging a coil in Simulate) comes in from round two with them, ruled 3 Dec 2026: small, and no change to the file. **They go out as the third fix build** (ruled 3 Dec 2026), by the plan `design-v0.8.x3.md`, on the user's word once testing 0.8.33 is done; its testing done, its last findings are E85 to E87. E34 (a wire numbered from where it's fed) comes in from round two too, at the end, with E19's feed: ruled 3 Dec 2026 for a solid drafting experience. E84 (point 152), a fix: editing hitches, from Check on the drawing's thread and parts searched for on every sheet. From the rest of testing 0.8.33: E85 (point 153), a fix: a common shared by channels on different views, drawn once on one view; E86 (point 154), a fix: Check's info line for a view showing no terminals; E87 (point 155), a tweak: a screen's cable text dragged by itself. Points 150 and 151 closed (`review.md`).
- **Found testing build 0.8.48 and reading site drawings against it, 4 Dec 2026, for the fourth fix build:** E88 (plant drawn once; modules still split), E89 (any sides again, a break only on a free edge; turns round E25), E90 (a field wire's colour set by hand; turns round E47) E91 (snap guides, and Align keeping a group together on a plate) and E92 (a colour set by hand never overridden; *Auto* in the colour list) E93 (a KS-01 case) E94 (a module view shows a number of channels, in sequence; turns round E60's ticking for modules) and E95 (in-line parts 4 units from terminal to terminal; built first). **Ruled the same day:** no file is kept from one build to the next before release; anything made on these builds is a test file, and a change to the format just moves it on. And a point Claude flags that you don't see as an issue goes on KS-01 as a case, so it's judged in testing rather than argued now. Ruled the same day; built on your word, by a plan of their own. **E74's rework goes in the same build** (ruled 4 Dec 2026), and **its QA is merged with what's left of 0.8.48's** (`qa-v0.8.48.md`): one test pass on the fourth build.
- **Read against each other, 3 Dec 2026** (the fixes so far, E22 and E73 to E83, before the user's QA of 0.8.33 is done; each entry's *From the sweep* note says what changed in it):
  - **E75 needs no file change.** Contacts' terminal names stay as they are and only the printed marks change, as a timed contact's do already. That also keeps E76's drop-on-reading off every relay contact. E83, found in the same reading, goes in E75's PR.
  - **Simulate's current, in order:** the loads first (E77, E81, and E22 keeping *flagged* apart from *energised*), then which way it's drawn (E78 with E79, in `flow.ts`).
  - **Prints:** E75 and E83 change text only; E80 changes nothing on the drawing (Simulate only, as ruled); E82 moves nothing (the examples set their legs by hand). E74 moves routes: its *before* pictures are taken once the others have merged, so the sheets you judge show routing alone.
  - **One statement, more than one entry:** SM-1 (E22, E80), NU-7 (E82), SM-5 (E77, E78, E79, E81), CK-53 (E73). Each is rewritten once, for all of them.
  - **KS-01** gains a case in most of them and its pinned Check findings move with E73: each PR updates the snapshot and the benchmark doc.
  - **E80** was tried on a scratch copy, splitting its terminals into two conductors: numbers moved and Check warned. Rewritten on your question: Simulate parts a terminal's sides itself, and the drawing doesn't change.
  - **Not an entry:** the CP-02-building tests time out at 5 s on a slow machine; the third fix build gives them longer (its step 0).
- **Found testing build 0.8.71, 5 Dec 2026, for the sixth fix build:** E116 (a three-wire power input crossed out for want of a neutral), E117 (a lamp lit through LT left out of the loads), E118 (one figure on a load that's on or off; *no draw set*; why a figure is `-- A`), E119 (a contactor pushed in at its poles), E120 (a plant's Power and Controls each say where the other is, with a *Go to*: left out of E112), E121 (a break drawn as one zigzag on a straight edge), E122 (current round a load across two lines), E123 (a supply's voltage picked from a list; 230 V to neutral, not 231), E124 (Check on a three-phase load's lines), E125 (the Devices table: columns by kind, rows inset), E126 (a KS-01 case: a 24 V actuator) and E127 (a simplified view of a schematic sheet, on screen and in print; out of `..\v0.9.0 Notes\ideas.md`). They go out as one fix build, by the plan `design-v0.8.x6.md`. **Already there, so not an entry:** a transformer wired across two lines of a 400 V supply with a 230 V primary is flagged by Check today (*takes 230 V AC; it's fed from Three phase, 400 V AC*), and passes with a 400 V one. A three-phase transformer isn't a part, and isn't asked for.
- **Found testing build 0.8.81, 5 Dec 2026, for the seventh fix build:** E128 (*Streamlined view*: a plant's and module's terminals and *LT* kept, marked by the serial's place, not *Status*), E129 (only coils and their contacts keep tags in it), E130 (no number on a drop onto a rail in it), E131 (print in colour or black and white), E132 (a rail prints its colour), E133 (*Colour check* draws a rail in its colour, not black edged in it), E134 (*Go to device* in Properties), E135 (a transformer's rating from its device), E136 (a coil a 2:1 box with its tag inside), E137 (a break the drafting break line, Power's left and Controls' right), E138 (a changeover's pivot circle). Ruled as raised, with questions answered the same afternoon.
- **Raised and ruled talking through 0.8.118, 8 Dec 2026, for the ninth fix build:** E206 (Ctrl fine control, Alt the alternative, Shift the bigger step), E207 (a hint box read from one table of keys; rewords R21), E208 (a rail and its earth bar centred as a pair), E209 (a toast when something moves by itself), E210 (a toast with a button stays until the next edit), E211 (a toast for what Check found new), E212 (Check: new at the top, then grouped by kind), E213 (following a link end is slow), E214 (a backup fed from another backup comes on), E215 (a group's line is flat), E216 (type a distance to place an item; in place of snapping to the sheet's margins). E206 and E207 go together. **Out of QA on 0.8.118 the same evening, for the same build:** E217 (a rail's code slides freely, Ctrl snaps; with E206), E218 (a lamp's colour code in one place), E219 (a fused or switched terminal starts a new wire number; plain terminals transparent), E220 (wire numbers at 2.0 mm, along the wire where there's no room), E221 (a volt-free loop numbered from its switch), E222 (the Devices window tiles), E223 (door switches and buttons work Simulate), E224 (a door lamp's code centred, hidden while lit), E225 (guides, drags and outlines through a detail), E226 (a legend on a label plate has no box), E227 (a detail at 1:1.5), E228 (Simulate's glow, edges and dead rails), E229 (an earth bar's length from its points), E230 (the earth points needed are said), E231 (door devices drawn bolder: option A of its mock-up), E232 (a supply's conductor marking its wires with its name, by a tick, its number then hidden), E233 (a feed's name and bracket on the side away from its wire; feeds in a column grouped too). **The ninth fix build is E206 to E233, in one build** (your word, 8 Dec 2026), by the plan `design-v0.8.x9.md`. Kept as built, ruled the same day: *SPARE* rows on a coil's table, lamp tags, and wire numbers into terminals. Built on your word, by a plan of their own. Still to rule: `next-session.md` in the folder. A written guide outside the app and a walk-through example wait until Ferrule is feature complete (ruled 8 Dec 2026).
- **Found testing build 0.8.141, 9 Dec 2026, for a tenth fix build:** E234 (an edit holds a full sheet up for half a second: **built first**), E235 (*Label width* on a link end), E236 (the hint box: mouse actions, *Shift or Ctrl+click*, *R* only where a part turns), E237 (Ctrl+click on a picked part dropped it as a drag began), E238 (a wire's number on its left or along its wire, never switching sides), E239 (a wire's colour under its number where there's no room over it), E240 (Check's toast goes by itself), E241 (only a new error toasts), E242 (a new finding listed once), E243 (a legend loses its box only wholly on a plate), E244 (Simulate: a rail with nothing wired to it stays dead), E245 (a plant view's side terminals at its bottom edge), E246 (*Edit in Devices* opens the window alone), E247 (*Generic* read from the device, the tick gone; turns E139's tick round), E248 (a plant view's *Text width* written down, and *Delete*), E249 (a plant's *Information* not printed: withdrawn), E250 (a feed's wire point on the terminals' grid), E251 (a DIN rail is 35 mm), E252 (rails and trunking drawn under devices), E253 (moving a rail moves what's on it), E254 (an earth bar is its hole size and count, the rest worked out; turns E229's pitch round), E255 (a door selector turns to its position in Simulate; turns E223's call round), E256 (batteries in series: withdrawn), E257 (distances kept on a device picked through a detail), E258 (the hint box doesn't go dark), E259 (Simulate's *This sheet* on a door sheet), E260 (one palette for the interface; dark a theme of its own; Solarized Light and Dark), E261 (a wire straight from an incoming supply is a field core, no choice), E262 (*To draw* a window from Draft and Design; Draft's *Plant* window goes), E263 (Design's views drawn as tabs), E264 (a lamp's device can set its colour), E265 (Design's *Equipment*: plant and parts in one view, in place of the Plant and Devices views), E266 (the Devices window as a list and a page, devices made, copied and deleted in it), E267 (a plant device has terminals; giving it to a plant brings them); **added after the kickoff, for the same build:** E268 (a wire prints its colour only where the colour starts), E269 (the colour close on its number), E270 (a wire into a terminal doesn't repeat its number; turns round what was kept on 8 Dec), E271 (wire numbers back to 2.3 mm; turns E220's 2.0 round), E272 (a wire's colour across, on the other side of its wire from the number; in place of E239 and E269, both withdrawn), E273 (Check says where a panel wire has no colour). Ruled the same evening: toasts as a card over the hint box (E240); only errors toast (E241); *new* is since Check was last open (E242); a wire's number never on the right, with *Auto*, *Across*, *Along* to set (E238); a rule for earth bars fitted to the M10 table and scaled (E254); E249 withdrawn. **The tenth fix build is E234 to E267, in one build,** by the plan `design-v0.8.x10.md` (kickoff `kickoff-v0.8.x10.md`), E234 first; a continuity check of all of them went into the entries the same evening (E246 done by E265 and E266; calls added to E242, E254, E265 and E267). QA of it starts from scratch, with a short list. Still to rule: `next-session.md`.
- **Found testing build 0.8.157, 10 Dec 2026, for an eleventh fix build:** E274 (part icons in the theme's text colour), E275 (the Network view on a dark theme), E276 (a wire's colour slides by itself), E277 (a plant's terminals on its page), E278 (Duplicate, Save as template and Delete once, on the page's heading), E279 (device links with no device; E246 reopened), E280 (*To draw* folds away while placing), E281 (load figures at 1.8 mm with a thin edge), E282 (Design's top bar), E283 (Draft's top bar), E284 (a toast at the top: withdrawn), E285 (a wrapped link label justified to its arrow), E286 (a DIN rail drawn with its slots), E287 (no device on trunking), E288 (Dark follows Dark+), E289 (a bottom bar for hints and where you are; the hint box goes), E290 (the Devices window's rows and page), E291 (a device drives its part, for every kind), E292 (Design edited in place, its Properties column gone). All of E274 to E292 go in one build (ruled 10 Dec 2026). **Raised and ruled after the kickoff, for the same build, built last:** E293 (a LAN drawn as it's wired: straight off the controller, off its own ports, or through a plant marked as a switch; *LAN, off a switch* and the box drawn by itself go). E285 and E287 were drafted from your questions and ruled the same evening, as E277 was. Pictures: the canvas *Ferrule mock-ups: 0.8.157 QA*. Nothing is built until your word and a plan.
- **For a twelfth fix build, on your word, not the eleventh:** E294 (the Network view as a block diagram read down, with *Export PDF*) and E295 (a run: many devices on a network with no plant each, in sets, with one block on a sheet for its out and return legs). Raised and ruled 10 Dec 2026 while the eleventh was building. **The eleventh build doesn't build them.**
- **The twelfth fix build** (ruled 11 Dec 2026, by voice, preparing it): E294 and E295, and **E23 and E4, the label plates, brought in from round two.** *Your words:* the label plates come as part of Layout, as part of the GA; Verify doesn't rely on them, so get them in and tested ahead of Verify. Read against 0.8.169: nothing of Verify or E19 is under either. With them, **E296** (a lamp's legend through its plate), raised the same morning. Its plan is `design-v0.8.x12.md`. **The QA list at its end merges 0.8.169's,** not yet run.
- **The thirteenth fix build** (logging opened 11 Dec 2026, testing 0.8.180): **E297** (a door device's cut-out from its device), and **E298 to E323**, logged 11 Dec 2026 from the QA of 0.8.180: E298 (asking before handing over to a running Ferrule), E299 to E305 (the network: sets on their network, a set on a LAN, the field block's lines, a set named freely, dragging by the handle, menus closing, *Addresses by others*), E306 to E312 (label plates and their export), E313 to E317 (Layout: the rail's slots, a typed distance on a rail, *Place parts*, the terminal strip window, terminal markers), E318 and E319 (Devices), E320 to E323 (Design: a plant's terminals folded, a point from the right, the workbench and the sheet's kind, the network diagram). **All ruled 11 Dec 2026,** the pictures good, and **all in one build** (*your words:* one QA build with all enhancements, as soon as possible; the terminal strip window with them; built in the order things depend on each other). They were read against each other and against the source at 0.8.180 for the plan, `design-v0.8.x13.md` (its §2a says what moved in which entry). The pictures are in `mockups\x13`. It goes out on your word. The folder ideas raised the same afternoon were withdrawn by you and aren't entries. **E324** (network equipment made in the Network view, in place of E293's *Network switch* tick) was raised and ruled at 18:36 as the build started, and goes in after E323. **The build started 11 Dec 2026, evening, on your word**, in this session. Its QA list has no *After the QA* section (your note on 0.8.180's list: omit in future).
- **The fourteenth fix build** (raised and ruled 12 Dec 2026, testing 0.8.198, a small patch): E325 (the network diagram as rows in stacks, on to a next sheet), E326 (the picked network stands out), E327 (a network's devices folded at the foot), E328 (*Put a device on it* lists only what can go on it), E329 (a set's devices named, listed on its block), E330 (more kinds of network equipment, pulse and DALI ports, PoE, a fibre port's connector).
- **The fifteenth fix build** (raised and ruled 12 Dec 2026, testing 0.8.204, a small patch): E331 (room under the network drawing while its devices are open), E332 (a switch is a layer), E333 (a listed set's columns as wide as what's in them), E334 (*Characters and fields*, a window with a click to copy), E335 (more short codes and characters), E336 (CP-01's meters as sets), and E337 (a *Networked Devices* block's *List each* and *Columns*, in its Properties in Draft, raised during the build).
- **The sixteenth fix build** (logged 12 to 14 Dec 2026, drafting a changeover panel on 0.8.204 and talking through 0.8.211; ruled into one build 14 Dec 2026, a build published after each of its three parts): E338 to E343 and E345 to E383 but E355 (withdrawn) and E359 (benched until the numbering is workshopped, `numbering-workshop.md`): 43 entries. Its plan is `design-v0.8.x16.md`. **Swept 14 Dec 2026 against `rules.md` and against each other** before it went out; what the sweep changed is said in each entry as *From the sweep*.
- **Closed at 0.8.243** (ruled 15 Dec 2026). What reading its build pack raised was logged here that morning as E387 to E397 and moved the same day to v0.9's list, as its E1 to E11 (`..\v0.9.0 Notes\enhancements.md`): they aren't v0.8's. There's no seventeenth fix build: `design-v0.8.x17.md` and `kickoff-v0.8.x17.md` in this folder are superseded by v0.9's plan and kickoff. Round two (E2, E12, E18 to E21) and E359 are v0.10's (`..\v0.10.0 Notes\ideas.md`); the sixteenth build's open calls and parked E361 are carried in v0.9's list. **Where this list says Verify (E6) or anything else is v0.9's, read v0.10's.**
- **Round two, 6 entries:** E2, E12, E18, E19, E20, E21. (E4 and E23 moved into the twelfth fix build, ruled 11 Dec 2026.) (E7 moved into the seventh fix build, ruled 5 Dec 2026.) (E22 and E34 moved into the third fix build, E34 with E19's feed; E6 moved to v0.9, below; all ruled 3 Dec 2026.) Its own stops stand: before and after E19.
- **Verify (E6) moved to v0.9, ruled 3 Dec 2026.** *Your ruling:* the application as it is should be solid, featured and working to a high level before Verify is added, as Verify brings a lot of code and crosses into much of what's there. It also stands on things still moving (the wire numbers, the routes, the contacts' marks, and E19's wires as built). v0.8 ends as the drafting application, done well: round one, its fix builds, and round two without E6. v0.9 opens with Verify. E6's entry is kept whole under *Moved to v0.9* below, with `test-workbench.md` and its rulings, so nothing is lost. **All of Verify goes:** the workbench, the three forms (QC, FAT, Handover), results kept in the file, finalising and the build's lock, *Departures*, and its pictures. **What stays in v0.8:** the *Test sheets* tab as it is (blank sheets printed to fill in by hand, its wire check among them) until Verify replaces it; E19's wires as built, which the wire check, markers and terminals schedules read today; E20 and E21; and E7's serial number as a field and a footer, printed on Verify's forms when E6 is built.
- **The sorting** (mine, and not objected to). Round one is every entry marked Fix, Tweak or Bug, and E29 (marked Missing, but it's a QA fix and goes with E16). E34 is a fix but reads what E19 works out, so it's in round two with it. E22 (flagging a coil by hand) is small but new, so it's in round two. *3 Dec 2026, your ruling:* E22 comes into the third fix build after all, for how small it is and what it does for testing.
- **A project drawn in the round-one build needn't open after round two** (ruled 1 Dec 2026): no file is brought up to date before release, so anything drawn at the stop is kept only as an example's build script.

## How entries are written

- Each entry has a number that's never reused (E1, E2…), its kind, the statements it's about, the build it was found on and the date it was ruled. Where it came from a point in `review.md` (or v0.7's `qa.md`), it names that point's number.
- **Fix:** it doesn't do what it's meant to. **Tweak:** it does, but it should work differently. **Missing:** it isn't there. **Docs:** the build is right and a document is wrong.
- `- [ ]` is to build. It's ticked with the PR number when it's merged.
- An entry that's dropped or replaced stays on the list, struck through, with the reason and no box to tick.
- **Goes with** names entries to build together or in that order.
- When an entry is built, its statements in the specification are rewritten in the same PR and keep their IDs.

---

## Drawing

- [x] **E8. A mark's white backing is its own outline.** *Built: PR 197.* *Fix. DE-16. From point 53. Build 0.7.19. Ruled 30 Nov 2026.*

  **What's wrong.** *Your remark:* the *Other* mark's lozenge doesn't draw the white background behind the symbol correctly. See `qa_pics\Screenshot 2026-11-30 203753.jpg` (TRH on BAT-01). The white is a box narrower than the lozenge and taller than it: it sticks out above and below, and the plant's box line still runs inside the lozenge's round ends up to the letters. DE-16 says white is behind the mark "so the line doesn't run through it".

  - The white behind a mark is the shape of its outline: a circle for a circle, the lozenge for a lozenge, the box for a boxed mark. Nothing white shows outside the outline, and no line shows inside it.
  - The mark, its size and its place don't change.

  **For whoever builds it.** The backing is `rect(primsBounds(mp))` with `bg: true` where `drawView` places the mark (`symbols.ts`). `primsBounds` sizes an arc only roughly (half its radius either side of its two ends): fine for a hit area, but the lozenge's backing comes out short of its round ends and taller than it. It also skips text. Back each mark with a filled copy of its own outline from `markPrims` instead of a bounding box. Check the change on every mark, on all four edges.

  **Goes with** E9, E13.

- [x] **E9. The battery mark in a square.** *Built: PR 197.* *Tweak. DE-16. From point 52. Build 0.7.19. Ruled 30 Nov 2026.*

  **What's wrong.** *Your remark:* the battery mark needs a square outline round it, because without one it clashes with the plant's border where it's drawn. The battery is drawn bare (two plates and their leads), and on the box's edge its lines run into the plant's.

  - The battery is drawn in a square 2.2 units across, the size of the power supply's box, with its plates and leads inside.
  - The valve, the other bare mark, gets a circle (E13).

  **For whoever builds it.** `markPrims`'s `battery` case (`symbols.ts`); the power supply's square is `rect(cx - 1.1, cy - 1.1, 2.2, 2.2)`. With E8 the square is what's backed in white.

  **Goes with** E8, E13.

- [x] **E13. The valve mark in a circle.** *Built: PR 197.* *Tweak. DE-16. From point 52. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* the valve is the only bare mark. Dragged onto an edge, and above all onto a corner of the plant's box, it can't be made out: the box's line stops at the bow-tie's ends and it reads strangely.

  - The valve is drawn in a circle 2.2 across, as the fan, pump and damper are. Every mark then has an outline (circle, lozenge or box), and the outline is what's backed in white (E8).
  - The bow-tie is drawn smaller, to sit inside the circle with its corners clear of it: about 1.6 × 0.9 (from 2.6 × 1.4), the same shape.

  **For whoever builds it.** `markPrims`'s `valve` case (`symbols.ts`): add `circle(cx, cy, r)` as `damper` has, and scale the bow-tie's points (±1.3, ±0.7) to about (±0.8, ±0.43). Check it on every edge and on a corner.

  **Goes with** E8, E9.

- [x] **E15. A terminal id that fits across is written across.** *Built: PR 197.* *Tweak. DR-66. From points 54 and 37. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* a view with any three-character id (Y30, Y40) turns every id on it up its box. That's fine for the longer ones, but a single character such as ⊥ for a common, or a T or an H, reads badly turned 90°: sideways, with no context, it can confuse. See `qa_pics\Screenshot 2026-11-30 204300.jpg` (BAT-01: Y40, ⊥, –V).

  - **Each id is written across if it fits across its box (one or two characters), and up its box only if it doesn't (three or more).** The rule is per terminal, not per view: *if it fits across, it goes across.* On BAT-01: ⊥ and –V across, Y40 up.
  - Kept simple on purpose: turning only what has to turn means nothing that reads normally is ever turned, and a reader never has to guess which way a short id runs. Two characters across a box were checked in use and are comfortable (point 37).
  - The boxes stay as tall as the longest id needs, so the view's size and rows don't change.

  **For whoever builds it.** `idsAcross` in `symbols.ts` is one flag for the whole view; make the choice per id (`[...i].length <= 2` across) where each is drawn. The box height (`idH`) is still set by the longest id, as now.

  **To look at once built.** BAT-01's view in a scratch project, rebuilt as in the picture, and a module view with one-, two- and three-character ids together.

- [x] **E16. A field wire takes no colour and passes none on.** *Built: PR 200.* *Tweak. DR-27, DR-23. From point 64. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* field wires still inherit their colours. Since v0.7 E11 they don't print the colour, but the wire's colour is still taken across the terminal. See `qa_pics\Screenshot 2026-11-30 211040.jpg` (31-5 into terminal 1 on X6). That's what E11 ruled; the remark asks for more.

  - **Wire colours stop at the panel.** A field wire's cores are the cable's, not the panel builder's, so a field wire (set as field by hand, or with an end outside the panel boundary, as v0.7 E11 has it) neither takes a colour from what it's connected to nor passes one on through it.
  - **It has a colour only if one is set on it by hand** (*Core colour*, DR-23), for the odd case that needs it; Colour check shows it uncoloured until then. A colour set by hand on a field wire is still not passed on.
  - A field wire in a project that exists keeps the colour it has: an inherited colour can't be told from one set by hand. The fixtures are rebuilt, so theirs come out uncoloured.

  **For whoever builds it.** DR-27's spreading of colour is where it stops: a field leg is neither filled nor walked through. `recolourFromBars` (`ops.ts`) and the fill when a leg is drawn; v0.7 E11's test of what's a field wire is the one to use.

  **To look at once built.** CP-02's field wires into X6, and Colour check.

  *Its* passes none on *is changed by E43 (2 Dec 2026): a field wire still takes no colour, but the panel's colour is carried through it. Its colour set by hand is taken away by E47.*

- [x] **E24. A plant's terminal can't be ticked onto a second view.** *Built: PR 197.* *Fix. DR-65, DR-75, CK-9. From point 99. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* if terminals are ticked and shown in one place, they should be prevented from being shown elsewhere: it could easily be done by mistake. A view's Properties list every terminal of the plant under *Terminals shown on this sheet*, each with a tick, and take no account of the plant's other views. The mistake is caught only afterwards, by a Check warning (CK-9). See `qa_pics\Screenshot 2026-12-01 terminals-window.png`.

  - **A terminal shown on another view is unticked and greyed here, with where it is beside it** (*5 · on 23-34*). It can't be ticked while it's there.
  - ***Go to* takes you to that other view,** selected on its sheet, as *Go to* does for a link end's partner (DR-41). There the terminal is unticked, and it can then be ticked on this view. Without the way there, a greyed box would be a dead end.
  - CK-9 stays, for what's pasted in or already in a project.
  - **The same for a module's *Channels shown on this sheet*** (DR-75; ruled 1 Dec 2026): a channel shown on another view is greyed, with where it is and *Go to*.
  - **Plant and modules share the one piece of code for this** (ruled 1 Dec 2026): they drifted a long way apart before (v0.7 E19 brought their drawing back together), and this mustn't start it again.

  **For whoever builds it.** At 0.7.19 both lists in `Props.svelte` (*Terminals shown on this sheet*, and a module's *Channels shown on this sheet*) already end in the same call, `setPlantViewTerminals` (`ops.ts`). So the rule goes there once (it refuses a terminal another view holds), and one function says where else a terminal is shown, used by both lists for the greying, the place and *Go to*. Where a plant's or module's other views are is already worked out for the brackets after its tag (DR-91, DR-76).

  **To look at once built.** A plant split over two views on CP-02: each view's list, and *Go to*.

- [x] **E25. A view's terminals face one side, or two opposite sides.** *Built: PR 197.* *Tweak. DR-69. From point 100. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark* (judging v0.7 E19, which is doing a very good job): with a point deliberately put on every edge, two break lines at the left and right can't be avoided. See `qa_pics\Screenshot 2026-12-01 four-sides.png`. Each group can face any of the four sides (DR-69), and the breaks are at the two ends of the row of the view's terminals, so wherever groups face two sides that meet at a corner, a break lands on an edge that has terminals on it. Nothing can tidy that.

  - **A view's groups face one side, or two opposite sides:** top and bottom (signals in at the top and motor power out at the bottom, say), or left and right. No other mix is offered: a group's *Terminals on* gives the view's side and the one opposite.
  - Terminals in at the top and out at the right would be an odd drawing, and takes a great deal of room.
  - One layout and one drawing whatever the sides, as now (v0.7 E19).

  **For whoever builds it.** The *Terminals on* picks in Properties and where a group's side is set (`ops.ts`); `validate.ts` refuses a view with sides that meet. Check the examples' build scripts for a view that mixes them.

  **To look at once built.** A view with groups on the top and bottom, and one with left and right: the breaks on the free edges.

- [x] **E26. A lamp's colour label sits nearer the lamp.** *Built: PR 202.* *Tweak. PT-8. Raised 1 Dec 2026, decisive. Build 0.7.19.*

  **What's wrong.** *Your remark:* the indicator lamp's colour label needs to be moved in towards the lamp by about half a unit. See `qa_pics\Screenshot 2026-12-01 incoming-colours.png` (*Ye*, beside P1-29).

  - The colour's letters (*Ye*, *Rd*) start about half a unit nearer the lamp's circle than now.

  **For whoever builds it.** The lamp's `draw` in `symbols.ts`: the colour's text is at 1.8 units from the lamp's centre; about 1.3. Check it clears the circle and the *+V* and *−V* names.

  **To look at once built.** A lamp on CP-01, on the sheet and in print.

- [x] **E27. A fused terminal's fuse is the size of a switched fuse's.** *Built: PR 202.* *Tweak. PT (terminal), v0.7 E18. From point 39. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* the fused terminal draws too large and doesn't sit with the other two: a large fuse beside a small switched fuse. See `qa_pics\Screenshot 2026-12-01 fused-terminals.png` and `mockups\fused-terminals.png`, B, which was taken.

  - **The fused terminal's fuse is 0.66 of a unit wide and 1.5 long,** as the one on a switched fuse's blade is (it's 1 by 2.3 now), in the middle of its lead.
  - The knife, the switched fuse and the 3 units of lead above the terminal stay as they are (v0.7 E18). Nothing moves on a sheet and no wire is redrawn.

  **For whoever builds it.** The terminal's `draw` in `symbols.ts`: the fuse's rectangle, `y0 - 2.6` to `y0 - 0.3` and 1 wide today; `y0 - 2.2` to `y0 - 0.7` and 0.66 wide.

  **To look at once built.** A strip with a knife, a fused and a switched-fuse terminal side by side.

- [x] **E28. Current on a return runs towards the supply.** *Built: PR 196.* *Bug. SM-5. From point 104. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* with power through a meter, the current on the neutral is in the wrong direction. See `qa_pics\Recording 2026-12-01 neutral-direction.gif`: two lamps off an incoming L and N, the second through a meter's *Through* points. Measured from the recording: every wire's dashes run the right way but one, the neutral from the meter's N terminal up to the junction (1-26), which runs down into the meter when it should run up, out of it and on to N.

  From the source (`flowOnPage`, `flow.ts`): on each conductor the dashes run *out from where current comes in*, counted in steps from those places. That's right on the live side, where current comes in at one place and fans out. On a return it comes in at every load and leaves at one place, and a wire between two loads' returns is the same number of steps from both, so it falls back on the way the wire was drawn. It isn't the *Through* point's doing: the meter only put a wire between two returns.

  - **On a conductor where current leaves at fewer places than it comes in, the dashes run towards where it leaves,** counted from there. The live side is as now.

  **For whoever builds it.** `flowOnPage`'s depth count: seed it from the ends whose role is *out* when there are fewer of them than *in*, and turn the result round. A test with the recording's circuit.

  **To look at once built.** The recording's circuit, and CP-01's 0 V with several coils on.

- [x] **E29. Wires take their colours from an Incoming supply.** *Built: PR 200.* *Missing. DR-27, PT-21. From point 103. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* colours aren't taken from an incoming supply, with colours set on the supply. A colour is set on a supply's conductor and a power rail on that conductor passes it on, so an Incoming supply should work the same. A leg with no colour takes one from another leg, or a block or rail with one (DR-27); an Incoming supply isn't among them, though it picks a supply whose conductors have colours (PT-21). So wires drawn straight from its arrows, with no rail between, stay uncoloured. See `qa_pics\Screenshot 2026-12-01 incoming-colours.png`.

  - **An Incoming supply's arrow passes on its conductor's colour, as a rail on that conductor does:** to the legs on it and, through them, beyond (DR-27), when a leg is drawn and when the supply's conductor is given or changes its colour.
  - **The leg on the arrow is itself coloured** (my call in writing it up, kept by you 1 Dec 2026). E19 has that leg as the incoming cable, a field cable, and E16 says a field wire takes no colour and passes none on. This is the one exception: its colour is the supply's conductor's, set under Supplies, and without it nothing beyond could be coloured. It still isn't in the wire check (E19).

  **For whoever builds it.** `recolourFromBars` and the fill when a leg is drawn (`ops.ts`), which read a block's or rail's conductor: an Incoming supply's arrow is one more thing to read, its conductor by the arrow's name. Build it with E16, which changes the same code.

  **To look at once built.** The recording's circuit drawn afresh: brown and blue with nothing set by hand.

  *The leg on the arrow being coloured is taken away by E47 (2 Dec 2026); the arrow's colour reaches the panel through it by E43.*

- [x] **E30. Align lines parts up by their terminals.** *Built: PR 196.* *Fix. WN-27. From point 109. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* align with contacts and a coil doesn't align the terminals. Align lines up each part's body (`align.ts`), and a body isn't centred on its terminals: a coil's is 1.6 units either side of its lead, a contact's is its lead and the blade to the left of it. So *Align centre* leaves a contact's 13 and 14 one unit to the right of the coil's A1 and A2, and *Align right* two; only *Align left* happens to land them in line. Wires between them then need a jog. See `qa_pics\Screenshot 2026-12-01 align-terminals.png`.

  - **Ruled as written, 1 Dec 2026** (your note: it still reads as an enhancement; it's in all the same). On a schematic sheet, a part that has terminals aligns by them and not by its body: *left* is its leftmost terminal, *right* its rightmost, *centre* midway between the two; *top*, *middle* and *bottom* the same way up and down. A single-pole contact over a coil comes out in line on all three. A three-pole part's *centre* is its middle pole.
  - **A part with no terminals** (a text, a table, a picture) aligns by its body as now, and so does everything on a GA sheet.
  - **Lining up with the sheet** (one part picked) stays by the body, so nothing is pushed over the border.
  - **Distribute is unchanged:** it makes the gaps between bodies equal.

  **For whoever builds it.** `bodyOf` in `align.ts` gives each part's box from `localGeometry(...).body`; the same call returns its `terminals`, so the box becomes the outline of those where there are any. Terminals sit on whole units, so only a *centre* between an even span needs the rounding that's there.

  **To look at once built.** Three contacts and a coil, as in the screenshot, each of the six ways; a three-pole contactor with its coil. **A plant view among them is the one to check:** with terminals on one edge it lines up by that edge's terminals and not its outline, and whether that suits is judged in the build.

- [x] **E31. A terminal given a number that's in use swaps with it; *Clear all numbers* and *Auto number*.** *Built: PR 198.* *Fix. DE-18, DE-19. From point 108. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* two terminals added to a plant came in as 7 and 8. Dragged to the top of the list they stayed 7 and 8, which was fine; but typing 1 over the 7 was refused, because 1 already exists. The Terminals window refuses any number another terminal has (*There's already a terminal 1*, `updatePin` in `ops.ts`), so putting a list into order means parking each number on a spare one first.

  - **Typing a number another terminal has swaps the two.** 7 typed over as 1: that terminal is now 1, and the one that was 1 is 7. Nothing is refused and nothing asked.
  - **Each terminal keeps everything but its number:** its place in the list, its id, its group, its point and role, where it's shown on a view and the wires on it. Only the two numbers change places, as a single renumbering does today.
  - **It's one step to undo.**
  - **Two buttons number a list** (ruled 1 Dec 2026, in place of the one *Renumber from the top* first written here):
    - ***Clear all numbers*** takes the number off every terminal in the list. A terminal with none shows a dash in *Number*.
    - ***Auto number*** gives a number only to the terminals that have none, working down the list in counting order. It starts at 1. **Every time it meets a terminal that has a number, it carries on from that number.** A terminal that has a number is never changed by it.
    - *Your example,* `qa_pics\Screenshot 2026-12-01 auto-number.png`: fourteen terminals, cleared, then 10 typed on the fifth and 25 on the tenth. *Auto number* gives 1, 2, 3, 4, **10**, 11, 12, 13, 14, **25**, 26, 27, 28, 29.
    - So a list is put in ascending order by dragging the rows, *Clear all numbers*, *Auto number*; and a range is started somewhere else by typing its first number on the row where it starts.
  - **A port has no number and isn't counted** (ruled 1 Dec 2026: *set ports to -1, and don't count them as numbered*). Both buttons pass over a port, and *Auto number* neither numbers one nor carries on from one. A port has none to give in exchange, so a number in use typed onto it is refused as now.
  - **Put into v0.8 by the user's ruling,** though the buttons are new: they're the other half of the fix that raised this. The *Sort* button first parked for v0.9 is dropped for them.
  - **Decided in writing it up, then ruled as written by you on 1 Dec 2026** (at the round-one kickoff):
    - *A port can't be given a number any more.* Today it needs none but can have one (v0.6 E48). *Set ports to -1* is read as: a port never holds a number, and one it had goes when this is built.
    - *A terminal can now have no number,* between *Clear all numbers* and *Auto number*, which it never could before (*A terminal needs a number*). While it has none it shows a dash in the list, prints no number on a view, and Check lists it as an error: *K1-23 has a terminal with no number*. Its id, point, views and wires stay with it.
    - *Auto number never gives out a number that's in use.* Where counting on would reach a number a terminal further down already has (3 typed below a run that counts up to it), nothing is changed and it says which number clashes.
  - *Generate* and quick entry are unchanged: a run that would reuse a number is still refused (DE-49).

  **For whoever builds it.** `updatePin`: where the number is found in `item.terminals`, rename the other to a spare key, this one to the number, then the other to this one's old number; `renamePin` already carries points, roles, pins, views, wires and conductors. A terminal is kept under its number, and a port with none under a `~name` key (`isUnnumbered`, `freePinKey`): a terminal with no number wants a key of the same kind, so *-1* is the user's way of saying *none*, not a value to store or print. Both buttons are one `apply` each and sit by *Add terminal*. The window is `TerminalsDialog.svelte`, and the MCP tool that renumbers a terminal goes through the same call. Everything that reads a terminal's number (views, schedules, the wire check, Renumber, quick entry) has to cope with there being none.

  **To look at once built.** A plant with eight wired terminals: 7 and 8 dragged to the top and typed over as 1 and 2; the views and wires unchanged but for the numbers. The example above, on fourteen terminals. A module with a port among its terminals, cleared and auto numbered. A list left with a dash, and Check.

- [x] **E32. A refused edit puts its field back.** *Built: PR 199.* *Bug. DE-18. From point 110. Build 0.7.19. Raised 1 Dec 2026, decisive.*

  **What's wrong.** *Your remark:* typing 1 over a terminal's 7 says *There's already a terminal 1*; it doesn't update the terminals and doesn't save the change. See `qa_pics\Screenshot 2026-12-01 terminal-refused.png`: the list reads 1, 8, 1, 2, 3, 4, 5, 6. The refusal is 0.7.19 doing as written (E31 changes it to a swap). The fault is what's left on screen: the terminal is still 7 in the project, and the field goes on showing the 1 that was typed, so the window shows two terminals numbered 1 and a number nothing has. A refused edit leaves the project as it was (`apply` in `editor.svelte.ts`), so nothing tells the field to redraw.

  - **A field whose edit is refused goes back to what the project holds,** as the message is shown: here, back to 7.
  - **Every field of the Terminals window,** and any other typed field in the application that's found to behave the same way.

  **For whoever builds it.** `TerminalsDialog.svelte`: the inputs are `value={…}` with `onchange` calling `editor.apply`, which returns `false` when refused; the field is set back from the project then. After E31 a number in use no longer refuses, so try it with one that still does: letters in *Number*, or a number in use typed onto a port.

  **To look at once built.** Letters typed into a terminal's *Number*: the message, and the field back to its number.

- [x] **E33. A vertical link end prints its wire's label alongside itself.** *Built: PR 201.* *Fix. DR-45. From point 111. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* a wire after a link arrow that's too short draws its number in a very bad place; it basically always conflicts with other symbols. Lengthening the wire and dragging the label along it works, but by hand. A wire that ends in a link end and is too short for its label prints none, and the link end prints it (DR-45): on a vertical end, to its left, reading left to right. The text is about four units long and link ends usually sit in a row three units apart, so it lands on the end beside it. See `qa_pics\Screenshot 2026-12-01 link-label.png`.

  - **On a vertical end, the wire's label reads bottom-up alongside the end,** as a label does on a vertical wire (DR-24): against the end's left side, starting level with the wire's end of it and running away from the wire, past the end's far tip. Number, then colour, then size and cable, as now.
  - **It takes under a unit of width however long it is,** so a row of ends three units apart doesn't clash.
  - **A horizontal end is unchanged:** above it, reading left to right.
  - **It can still be dragged,** and a wire long enough for its own label still prints it itself.

  **For whoever builds it.** The link end's `draw` in `symbols.ts`, where `t.wireLabel` is placed: a text can be drawn reading up (`vertical`, as a strip's numbers are), and the code that turns a part's texts already handles one.

  **To look at once built.** The screenshot's two ends side by side, each with a short wire; an end pointing up and one pointing down; the same on a printed sheet.

- [x] **E35. A link end with no label prints its own place, and a label prints smaller.** *Built: PR 201.* *Fix. DR-44, DR-41. From point 113. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* link ends show their partner's tag but not their own. It's a big confusion: without jumping and the highlight, you can't tell what links to what. A link end prints its partner's place in brackets, `(1-22A)` (DR-44), and nothing says where it is itself. Link ends stopped having tags and went to labels only: a link end has a typed label, and a destination shows its source's (DR-41), so a labelled pair can be matched by reading. One with no label has only the bracket: on the partner's sheet it reads `(2-7)`, and no end on this sheet is marked 2-7 to find.

  - **Labels stay as the way a pair is named,** and nothing about them changes but their size.
  - **A link end's label prints at 1.8 mm,** down from 2.5 mm: a label of several words is too big at 2.5.
  - **A link end with no label falls back to its own place:** `2-7` at 2.5 mm (kept 1 Dec 2026: bigger than the label, but it's the size every part's own tag is, on coils, lamps and modules, so it's consistent), stacked above its partner's place in brackets at 1.8 mm, `(1-22A)`. Its partner, if it has no label either, reads `1-22A` over `(2-7)`.
  - **One with a label prints the label and the bracket, as now,** and not its own place. A destination showing its source's label counts as having one.
  - **Its own place is worked out as the partner's is** (DR-44, NU-4): sheet, column and a letter among the link ends in its column, live as it's moved, with no Renumber.
  - **The block is dragged as one,** as now, so it's moved where a row of ends is tight.
  - **The block's lines are centred on one another** (ruled 1 Dec 2026): the partner's bracket is centred over the label, and with no label the end's own place is centred over the bracket. Today each line starts from the block's left edge, so a short `(2-26)` sits at the corner of a long label. See `qa_pics\Screenshot 2026-12-01 link-block.png`. **A label that runs to more than one line has its lines centred too,** so `To EPS` sits centred over `Contactor`. **This is for link ends only,** because of how their labels are usually lined up: every other part's tag and label block stays as it is. **The same on a horizontal end** (my call, kept by you 1 Dec 2026), where the block sits past the tip; where the block sits by default doesn't change.
  - **An end not linked yet, with no label, prints its own place too** (my call, kept by you 1 Dec 2026), struck through as now, with no bracket.

  **For whoever builds it.** `linkPlace` (`xref.ts`) gives an end's place and is what its partner's bracket is made from; the link end's `draw` in `symbols.ts` places the block, its label at `TAG` today. Build it with E33, which moves the wire's label on the same symbol.

  **To look at once built.** The two screenshots' sheets with no labels: each end found from its partner's bracket by reading, with nothing clicked; two ends in one column. Then a pair given a long label.

- [x] **E36. A block's or rail's name: the number, then the conductor's name small in brackets.** *Built: PR 202.* *Tweak. DR-52. From point 114. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* readability on a distribution block is bad. A block on a supply prints its tag, then the conductor's name and its number, all at 2.5 mm: `W1-9 L 1`, `W1-9A N 2` (DR-52). Three things at one size, with only spaces between, don't read as three things. See `qa_pics\Screenshot 2026-12-01 block-name.png`.

  - **The number comes first and the conductor's name follows it in brackets, at 1.8 mm:** `W1-9 1 (L)`, `W1-9A 2 (N)`. The tag and the number stay at 2.5 mm.
  - *Name at both ends* prints it the same way at both, and each is dragged as now.
  - **A power rail reads the same way** (my call, kept by you 1 Dec 2026: it reads better): `4 (CCT)` where it's `CCT 4` today. A rail has no tag, so it's the number then the name.
  - **A local block or rail is unchanged** (kept by you 1 Dec 2026): on no supply (DR-51) it has no number, so whatever name it has stays at 2.5 mm with no brackets, as now.

  **For whoever builds it.** The busbar's `draw` in `symbols.ts`, where the conductor's name and tag are made into the one text.

  **To look at once built.** The screenshot's two blocks; a rail; a block with *Name at both ends*; a local rail.

  *Its order at the left-hand end is turned round by E39 (2 Dec 2026).*

- [x] **E37. A label dragged with Ctrl stays where it's dropped.** *Built: PR 196.* *Bug. DR-16, DR-52. From point 115. Build 0.7.19. Raised 1 Dec 2026, decisive.*

  **What's wrong.** *Your remark:* even holding Ctrl, a label moves freely but the result still snaps. A part's label block is dragged in half-unit steps, or anywhere with `Ctrl` held (DR-16). The drag does follow the pointer freely (`Canvas.svelte`), but when it's dropped the place is rounded to the half unit as it's stored (`updateElement` in `ops.ts`), so the label jumps to the nearest step on release. A block's or rail's name (DR-52) is rounded the same way.

  - **A label block dropped with `Ctrl` held stays exactly where it was dropped,** and so does a block's or rail's name at either end.
  - **Without `Ctrl` it moves in half-unit steps, as now.**

  **For whoever builds it.** `updateElement`: `labelAt` and `nameAt` are rounded to halves whatever was asked. The drag already rounds to halves, or to a hundredth with `Ctrl`, before it calls; the stored value keeps the hundredth.

  **To look at once built.** A lamp's label and a rail's name, each dragged with `Ctrl` into a tight space and let go; the same after saving and reopening, and on a printed sheet.

- [ ] **E18. A current transformer, as a part on a wire.** *Missing. DR (parts), LA-33, SC-8. From point 69. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* DB-01's kWh meters have the power pass straight through them (*Through*, v0.7 E26). The other kind takes a reference voltage and measures the current with a CT on the line conductor, and nothing draws a CT. Wanted for an ATS panel example, measuring each supply's import. See `mockups\ct-part.png`, form A.

  - **A new part, *Current transformer*,** dropped onto a wire as a cable screen is. The wire passes through it unbroken and keeps its one number; nothing about the wire changes.
  - **Drawn as a ring on the wire** (form A), with its two secondary terminals, S1 and S2, off its side, 1 apart, and P1 marked on the side it faces.
  - **Settings:** *Ratio* (free text, *100/5A*), and which side P1 faces (Flip).
  - **Its secondary wires are wires like any other,** whether the CT has terminals or flying leads: drawn from S1 and S2, numbered, on the wire list and the markers, and coloured by hand (they're on no supply, so there's no colour to take).
  - **A device is picked for it** in the Devices view, so it's on the GA and the bill of materials.
  - **Check warns when S1 or S2 has no wire.** Simulate ignores it: the supply passes, and it switches nothing.
  - **The meter it feeds is plant, as now:** a plant view with points for its reference voltage and its current inputs. Nothing new is needed for it.
  - **It's tagged B** (point 69, ruled 1 Dec 2026): it measures, so it takes the class letter the panel thermostat and other sensing parts have (v0.7 E25, E28).
  - **One part is one CT:** three are placed for three phases. There's no *Poles* setting.
  - **Check doesn't ask for the secondary to be earthed.** How a secondary is earthed or shorted is the builder's, drawn if wanted.

  **For whoever builds it.** The cable screen (`symbols.ts`, `id: "screen"`) is the model for a part with no body that wires pass through. Unlike the screen it has a tag (`kind`), its two terminals aren't bridged, and it needs a `sizeKey` and a SUITS entry (`ga.ts`) and a group in `devicerows.ts`.

  **To look at once built.** Three CTs on a supply's L1, L2 and L3, their S2s commoned and earthed, their S1s through terminals to a meter's plant view, as in the mock-up.

- [ ] **E19. The wires as built: Ferrule works out the looping.** *Missing. SC-3, SC-5, SC-16, DR-50. From points 73, 76, 79 and 83 to 94. Build 0.7.19. Ruled 1 Dec 2026.* *Its feed built with E34: PR 243 (`feeds`, `src/core/feed.ts`); the rest is round two's.*

  **What's wrong.** The wire check lists each leg as it's drawn. A leg that ends at a tee has the end *(junction)*, and a leg off a rail has the rail's name. Neither is a thing in the panel: a builder can't land a wire on a junction or a drawn rail. The Markers schedule (SC-5) has a marker only at each real end, so the ends a tee or a rail stands for have none. *Your ruling:* Ferrule has to work out where the looping goes; doing it by hand would take far too long.

  - **The drawing doesn't change.** Rails and tees stay as the way a potential is drawn. What changes is the list of wires made from it.
  - **A distribution block's wires are as drawn:** from one of its ways to a terminal, a way each (v0.5 A23). It has independent terminals, and its device's *Ways* is already checked against them.
  - **What's looped is what the drawing joins without a part** (made exact 1 Dec 2026, checking every Draft part against this): legs joined at a **tee**, along a **rail**, or by rails of one conductor on different sheets, and carried over a **link end**. Those joins aren't things in the panel.
    - **A wire drawn from one terminal straight to another is that wire,** and stays as drawn, **until a terminal has more than two** (point 93, ruled 1 Dec 2026). A tee made at a terminal lands every leg on it, which is how parallel loads are drawn (a coil's A1 feeding its lamps). Two wires stay; each further one is carried on to the terminal the last one reached (A1 to the first lamp, the first lamp to the second). Which is *next* follows the chain's order, the layout's first, as everything else here does. Where no arrangement fits, E20 warns and the engineer looks at the drawing.
    - **A join inside a part is never looped through:** a terminal's two sides, a plant's *Through* point, a connector's plug and socket, an earth block, a distribution block. Ferrule counts the two sides of a terminal as one conductor (a fused or knife terminal too), so without this a chain would run from one side of a fuse to the other. Each side of a terminal is a clamp of its own; what's on one side is looped only with what's on that side.
    - **A clamp that already holds a drawn wire goes at an end of its chain,** where it needs only one more; a chain has two ends. More such clamps than that is one for E20.
    - **The chain is steady:** putting one more device on a rail changes only the wires either side of it. The build tests this, since every changed wire is a row to redo.
  - **Everything so joined, but earth, is looped, terminal to terminal.** Starting from where it's fed (the block's way, the breaker's or supply's terminal: terminal one), the first join is pulled into that terminal; a terminal that has two wires is full, so the next join is taken from the terminal just reached, and so on. The result is a chain, each terminal on it holding one wire in and one out, the last holding one. Which terminal comes next is the chain's order, below.
  - **How long a chain may be is the user's to set** (points 92 and 94, ruled 1 Dec 2026). Real panels are built with one panel ring or one long radial, so that's what Ferrule makes unless told otherwise.
    - **In Supplies, each supply has *Most links in a run*:** a number, empty unless set, beside *Ring* (E21). It's the supply's, since a hard-worked supply may want splitting sooner than another; a switched line goes by its supply's.
    - **Empty: one chain for each of the supply's potentials,** however long (CP-02's 0 V is tapped at 188 terminals), the door's devices at its end unless *Door on its own run* (E21) is ticked; ringed, one ring.
    - **With a number, a chain is split only between DIN rails,** and only when going on to the next rail would pass the number. So a run is whole rails, as many as fit, and one rail longer than the number stays whole: a rail or the number, whichever is greater. The door's devices count as a rail.
    - **Each run goes back to the common point:** a terminal of its own in the potential's jumpered group (E21) or a way of its distribution block. *To draw* lists the terminals that needs; Check says when there are too few for the runs the number makes.
  - **Where a chain starts** (point 83, ruled 1 Dec 2026): at the first point, where the potential is fed. A conductor's rails are joined on every sheet by being that conductor (DR-50), with no wire drawn between them, so the feed is the terminal Simulate energises the potential from with everything switched on: the output of the supply's source or of the breaker that feeds the line; for a switched line, the output of what switches it. Where the conductor has a distribution block, the chain starts from a way of the block, and Check's count of the ways it needs (v0.5 A23) counts that way. A ring (E21) starts and ends at its ring terminals, and the feed's wire runs to them. **Where a standby shares the conductor** (a DC UPS's *Power in/out* point on a power supply's 24 V, E2), **the chain starts from the source that isn't a standby,** the power supply, and the UPS's terminals are one more stop along it (ruled 1 Dec 2026). It costs nothing to tell: a source's point has its form, and a *Power in/out* is passed over. Where a standby is the only source, the chain starts there.
  - **The chain's order: the GA first, the drawing where there's no GA** (point 76, ruled 1 Dec 2026).
    - Where every device on the potential is placed on the GA, the chain follows the panel: from the feed, along its DIN rail device by device, then the next rail, each wire going to the nearest device not yet on the chain. A wire isn't run half-way round the panel and back because a module sits out of place in the draft.
    - **The door's devices are kept together,** at the end of the chain: it crosses to the door once and loops there. They're on their own GA sheet, so they fall together. (Ringed, E21, it crosses twice: out and back.)
    - Where any device on the potential isn't placed yet, the chain follows the run as drawn (along a rail from its fed end, down each tee as it's met, over a link to the next sheet), and the wire check says so: *looped as drawn: K12-16 isn't on the layout*.
    - Ties go to the drawing's order, so the same project always gives the same chain. It orders by place only: no wire lengths, no trunking routes.
    - Moving a device on the layout can re-order a chain. Once a build is locked the layout is locked with it; after an unlock the wires whose ends changed are to redo.
  - **Earth isn't looped** (point 79, ruled 1 Dec 2026): each earth wire runs by itself from its device to the earth bar, earth block (v0.6 E2) or an earth terminal, so taking one device out never breaks the earth to another. An earth part has a tick, **Looped**, off unless set, for the earth that is to be chained on to the next.
  - **An earth terminal on a DIN rail needs no wire to the backplate:** it's earthed through the rail it's clipped to. Ferrule lists no wire for that, and none between earth terminals on one rail. A wire drawn onto one is a wire like any other.
  - **Where an earth wire lands** (point 84, ruled 1 Dec 2026): a wire drawn to an earth symbol goes to the earth block where the project has one, and otherwise to the earth bolt on the chassis (its row says *chassis earth*). Functional and protective earth aren't kept apart: a control panel lands both on the one earth. A leg between a DIN-rail earth terminal and an earth symbol is the rail itself, and no wire.
  - **A wire with a *Cable* is a core of that cable** (point 85): it keeps the order it's drawn in, as a network's order is its wiring's, and the layout doesn't re-order it. If cables double back, the engineer moves the devices on the GA. A made-up lead (Cat6, USB) has no ferrules: its row is the lead, end to end.
  - **The incoming supply's cable isn't a panel wire** (point 86): a leg that ends at an *Incoming supply* symbol is a field cable, and isn't in the wire check.
  - **Breakers fed from one rail are looped with links like anything else** (point 87). A comb busbar fitted in their place is the builder's choice, written under *Departures* on the QC form (`test-workbench.md` §10, ruling 17).
  - **A wire through a current transformer says so on its row** (point 89, with E18): *through T6-4, P1 towards Q1*, and the picture shows the ring on it, so it's threaded before it's terminated.
  - **Looping stops at the boundary terminals:** nothing outside the panel is wired in this build; past them the cores are a cable's.
  - **The wire's number is unchanged:** every wire of the chain carries the potential's one number, as now. Ring terminals and a ring's wires carry it too (the conductor's tag, 4 or 0): nothing is renumbered and there are no sub-numbers. So a transformer's secondary may be 1-12 to its breaker, and from the breaker's output it's 4: into the ring terminals, round the ring and back. Its colour is the colour of the legs it's made from; where they differ, the leg that reaches its far terminal.
  - **The wire check lists these wires,** each with two terminals for ends, **the Markers schedule has a marker at both ends of each, and the Terminals schedule says what lands on each side of a terminal from them;** and Verify's build order and partners (`test-workbench.md` §10, rulings 10 and 12) are worked from them when E6 is built, in v0.9. In v0.8 the wire check is the printed one on the *Test sheets* tab, as at 0.7.19.
  - There's no setting a landing by hand: Ferrule carries it. If a drafter needs a wire to land somewhere in particular, it's drawn to that terminal.

  **Its feed comes first, in the third fix build** (ruled 3 Dec 2026, with E34): the terminal each potential is fed from, read with every part closed, the nearest where there are two, then the one drawn first. It's built as E19's core, a function the chains extend, and E34 numbers from it. The rest of E19, the chains, its settings and the schedules, stays at the start of round two, still by Fable with its stops. The feed is built by Opus with the rest of the third fix build (ruled 3 Dec 2026).

  **Built first, and judged before anything is built on it** (ruled 1 Dec 2026): E19 is the first thing built in round two, on its own. When it's merged, the build prints CP-02's wire check for the user to judge at that stop (*is this how I'd wire it?*) before E21 and E34 go on top (and Verify, in v0.9). The rest of v0.8 stays one release.

  **STOP before this entry, and again after it** (ruled 1 Dec 2026). E19 is to be built by Fable. Whichever model is building v0.8 stops before starting E19, notifies the user and waits for the model to be switched to Fable; when E19 is merged it stops again, notifies, and waits for the switch back before going on. Carry this into the v0.8 plan's stops and into `CLAUDE.md` when they're written.

  **For whoever builds it.** One function in core that takes a page set's segments and gives the wires as built; `wires` (`testsheets.ts`, where `endName` gives *(junction)*), the Markers schedule (`schedules.ts`) and Verify all read from it. A net is the legs joined at junctions and along bars that aren't a distribution block (`isBar`, `symbol === "rail"`); `blockWays` shows how a block's own wires are counted. Size it before starting: it's the largest piece of round two (and what Verify will stand on), and the fixtures' Markers schedules will all change. **What a sweep of every Draft part found (points 83 to 91) is all ruled, and written in here, in E21 and in `test-workbench.md` §10, ruling 17.**

  **How it sits with what Ferrule has (checked 1 Dec 2026):**
  - **DIN rails:** the GA already knows which devices are on a rail (it works out each rail's fill). A device on the backplate that's on no rail goes with the nearest one. A project with no GA can't be split by *Most links in a run*: it's one chain in the drawing's order, and Check says the number waits on the layout.
  - **Doors:** each door-front sheet, leaf or door of a modular door is a door.
  - **Where a device is:** a GA item names the schematic parts it is (`refs`), a module by its plant, a strip by its terminals. A contact has no item of its own: its place is its coil's device. (CP-02's 0 V has 47 contact terminals, all on relays that are placed.)
  - **The feed has to be worked out:** Simulate keeps its sources by element (the incoming supply, a transformer, a plant's supply output), not by conductor, so there's no stored *terminal a potential is fed from*. It can be read from Simulate's own graph: with every switch made, the terminal of the looped set nearest a source (`currentFlow` gives each node's distance). Where a set reaches no source, the chain starts at the first terminal in its order.
  - **Side by side means next to each other in the strip's order,** as the strip is laid on the GA and the terminal block, not consecutive numbers: terminals are numbered by position on the sheet (*X4:13-7*), not 1, 2, 3. The mock-ups' *X4:1* to *4* are for reading only.
  - **How the fixtures divide** (0.7.19): CP-02's 0 V has 139 terminals on the backplate over 5 DIN rails and 49 on the door; its LT is 50 terminals, all on the door; its CCT has 43 of its 83 in the boundary's terminal block. CP-01's 0 V has 52 of its 121 there. A boundary terminal is a link in the chain on its panel side like any other terminal.
  - **Cost:** the wires as built are worked out once when the drawing or layout changes and kept, for Check's pass (CK-56), the schedules and Verify to share. CP-02 has 902 legs; the build measures it there.
  - **The file:** *Ring*, *Most links in a run*, *Door on its own run*, and an earth's *Looped* are new in the file (Verify's results come with E6, in v0.9), so `FORMAT_VERSION` moves and the examples are rebuilt.
  - **Simulate** is untouched: jumpers, rings and chains are all one potential to it.

  **Measured on the fixtures at 0.7.19 (1 Dec 2026), running these rules over them:**
  - A rail-fed potential isn't one `Conductor` record: each leg off a rail is its own, all carrying the distribution's tag. A looped set is found from the rail's distribution (`params.dist`), and from junctions and link ends, not from `segment.conductor`.
  - CP-02: 902 legs, 440 drawn terminal to terminal and 462 onto a tee, rail, link end or earth. Its looped sets: 0 V 188 terminals, CCT 83, LT 50, 0VDC 35, G and G0 15 each, FCCT 8, +24V 6. CP-01: 0 V 121, 24DC 32. DB-01: L1, L2 and L3 7 each.
  - CP-02 has 9 coil terminals with two or three wires drawn straight on as well as a tee (a coil's A1 with its lamps in parallel); CP-01 has 1.
  - Two things this showed, a chain of 188 terminals from one feed and Ferrule's own examples tripping E20, were points 92 and 93, both ruled and written in above.

  **To look at once built.** CP-02's control sheets, whose rails feed a dozen coils each: the 24 V and 0 V as chains in the wire check, no end reading *(junction)* or a rail's name, and every marker with two terminals.

  **Goes with** E20, and E6 (in v0.9), whose wire check is ticked off from it.

- [x] **E34. A wire is numbered from the end it's fed from.** *Built: PR 243.* *Fix. NU-6, DR-45. From point 112. Build 0.7.19. Ruled 1 Dec 2026. Brought into the third fix build with E19's feed, ruled 3 Dec 2026.*

  **What's wrong.** *Your remark:* a wire comes in from sheet 1 as 1-18A, goes through F2-7 and should become 2-7, but becomes 1-22A. A wire on no terminal and no supply is numbered from its end on the earliest sheet, then the highest on it (NU-6). Through a link pair it's one wire (DR-45), so a wire leaving a fuse on sheet 2 for a contact on sheet 1 is numbered from sheet 1. See `qa_pics\Screenshot 2026-12-01 link-number-sh2.png` and `link-number-sh1.png`.

  - **Such a wire takes its number from where it's fed:** here the fuse's outgoing terminal, so 2-7, on both sheets.
  - **Terminals and supplies still come first:** a wire on a terminal takes the terminal's number (NU-5), one on a supply the supply's (NU-7). This changes only the rule after those.
  - ***Fed from* is what E19 works out:** the terminal the potential's chain starts at, so a wire's number and the first row of its chain point at the same place.
  - **Decided in writing it up, not ruled; say if it's wrong:**
    - A wire with no feed to find (a signal between two devices, a volt-free loop, a return) keeps today's rule.
    - **Nothing goes round in a circle** (asked 1 Dec 2026, and checked): the feed is found from what the drawing joins and its supplies, never from a number, and E19 gives every wire of a chain its potential's one number without reading it. So the order is always drawing, then feed, then number.
  - **E19 is the guide** (ruled 1 Dec 2026: far more time went into its ruling). E34 has no rule of its own for what a feed is: it takes the terminal E19 starts the chain at, however E19 finds it, and where E19 picks between two feeds E34 takes the same one. Two things raised while writing this up are E19's to settle, at its stop, and not decided here: whether the feed is read with every part closed or from a run of Simulate (a wire behind an interlock), and which feed a wire with two takes (a start button in parallel with its holding contact).
  - **A locked number stays as typed,** and Renumber's table shows every number this changes before anything is applied (NU-2).
  - **Put into v0.8 by the user's ruling,** though it's a new rule for Renumber: it reads what E19 already computes, and v0.8 is the release where no drawn project carries over.

  **Brought forward, 3 Dec 2026.** *Your ruling:* you want a solid drafting experience, so E34 goes into a build now, at the end of the third fix build, with the one piece of E19 it needs: **E19's feed**, the terminal each potential is fed from, by E19's own rule. It's built as the first piece of E19's core, which the chains extend in round two, so nothing renumbers twice. **The feed alone now; the rest of E19 in round two** (ruled 3 Dec 2026), and the whole of the third fix build is built by Opus, the feed included (ruled 3 Dec 2026). The two questions E19's stop was to settle, ruled now for both:
  - **A wire behind an interlock: the feed is read with every part closed,** every switch and contact taken as made, as E19 says (*with everything switched on*). A number never depends on what's switched in Simulate.
  - **A wire with two feeds takes the nearest,** the one with the fewest parts between it and the source; where they tie, the one drawn first (earlier sheet, then higher, then further left). A start button beside its holding contact: whichever is nearer the rail, else the one drawn first.

  **Goes with** E19 (its feed), and is built with it.

  **For whoever builds it.** Step 3 of the wire numbers in `renumber.ts` picks a conductor's start by sheet, then height; the start becomes E19's feed terminal where there is one.

  **To look at once built.** The screenshots' wire: 2-7. CP-01, DB-01 and CP-02 through Renumber's table, each changed number read against its drawing.

- [ ] **E20. Check: no more than two wires in a terminal's clamp.** *Missing. CK. From point 74. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* only twin ferrules are supported, so a terminal takes two wires at most. Three or more in one terminal points to poor drafting, and should be flagged so the draft is put right: a drafter can always add terminals to double out of.

  - **A new warning:** *K12-16:A1 has 3 wires: a clamp takes two (one twin ferrule). Add a terminal to split it*, with *Show* to the part.
  - Counted on the wires as built (E19), so a looped potential, one in and one out, never trips it; it catches wires drawn straight onto a terminal that's already full.
  - It leaves out a distribution block and an earth bar, which have a way for each wire. A jumper bar (E21) isn't a wire and isn't counted.
  - It comes after E19 has done what it can: wires fanned onto one terminal are carried on along the chain first (point 93), and the warning is for what still doesn't fit.
  - Two is fixed: it isn't a setting.
  - **It's two a clamp, one twin ferrule** (point 78, ruled 1 Dec 2026): a device's terminal is one clamp; a terminal block has a clamp each side, each counted on its own, so a block can hold two wires above and two below.

  **Goes with** E19.

- [ ] **E21. Jumper bars on terminals, and rings.** *Missing. DR-50, DR-96, DE-68, CK, AN-1, SC-8. From points 77, 80 and 81. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** A potential looped from terminal to terminal (E19) can be a very long chain, and one loose link drops everything after it. Panels common such potentials on terminals joined by a jumper bar, and ring them: out from one terminal, round the devices, back to another. *Your example:* four terminals for 0 V, *door out, door back, panel out, panel back*. See `mockups\ring-supplies.png` and `mockups\jumper-rings.png`, both redrawn 1 Dec 2026 to this entry as ruled, and accepted as they stand (with a row in *To draw* for each ringed potential, +24V as well as 0V, and the ring's count in Check's info line leaving out its two ring terminals). **`ring-supplies.png` is *Ring* alone:** the supply's three settings, one ring from two terminals. **`jumper-rings.png` has *Door on its own run* ticked as well:** two rings, the door's and the backplate's, from four terminals.

  - **A jumper bar is worked out:** plain terminals side by side in one strip, on the same potential, are joined by one (point 88: not fused or knife terminals; earth terminals are joined by their rail). Boundary terminals are jumpered the same way, and take one wire from the chain. There are no wire links or twin ferrules between jumpered terminals. **Confirmed 1 Dec 2026: terminals that are just adjacent, with no part to place and no tick to set.**
    - **Where it shows:** as a link drawn across those terminals on the boundary's terminal block and on the strip on the GA; in the Terminals schedule (SC-3), which says a terminal is jumpered and to which; and between two terminal symbols away from the boundary only where they stand next to each other on a sheet.
    - **On the bill of materials:** *Jumper bar, 4-way*, counted with its strip on the GA sheet the strip is placed on, as the strip's terminals are (SC-8). It has a row in Design's Devices view under *Terminal strips*, so a device can be picked for it.
  - **A ring leaves from and returns to terminals inside the panel,** never the boundary's: a common point in the panel for its runs to come back to.
  - **Ring is a tick in Supplies, on a supply,** off unless set, and it covers the whole circuit: its line and its return are ringed together, so a panel is the same throughout (24 V ringed means 0 V ringed). **A switched line (DR-96) isn't ringed with its supply:** it has a tick of its own under it, off unless set, and it can be set only while its supply is ringed (point 81).
  - **Door on its own run is a tick on the supply** (point 95, ruled 1 Dec 2026), in Supplies beside *Ring* and *Most links in a run*, off unless set. Off, the door's devices are at the end of the supply's run (or of the last run the number makes). Ticked, each door's devices are a run of their own, a chain or a ring as the supply is, from their own terminal at the common point, whatever the number says. So a panel of several compartments and circuits can have each door either straight off its circuit or on a run of its own. A panel with more than one door has a run for each door.
  - **A ringed conductor's chains each come back, to a different terminal from the one they left:** out from one terminal of the jumpered group, round its devices, back to the next. The feed lands on the other side of the group's first terminal. As remarked: supply in on 1's lower side, door out from 1's upper, door back to 2's upper, all joined by the bar.
  - **Ferrule says what terminals the runs need and offers them to place:** a potential is one run unless *Most links in a run* (E19) or *Door on its own run* splits it; a ring needs two terminals a run (out and back), a run that isn't ringed one where there's more than one. So a ringed 0 V that's one run needs two; with the door on its own run, four; split into three runs and the door, eight. Where the potential has a distribution block, its ways serve instead, and Check counts them. A conductor that isn't ringed needs none: its chain starts at its feed's own terminal (E19), or at a jumpered group where the drafter has drawn one. Design's *To draw* lists them (*0V ring: 4 terminals, jumpered*) with *Place*, red until they're on a sheet. Ferrule puts nothing on a sheet by itself.
  - **The group's terminals are labelled with the potential's name only** (*0V*), as any terminal on it would be (ruled 1 Dec 2026). They don't say *out*, *back*, *door* or *panel*: that doesn't fit a terminal's label, and it makes no difference which is which. Which terminal a run leaves from and comes back to is in Verify's rows and in Check's info line.
  - **Check, an error, when the group is short** (ruled 1 Dec 2026: spare terminals are welcome, so more than the runs need is never an error; the extras are jumpered in with the rest and the runs take the first terminals in strip order)**:** *0 V is set to ring in 2 runs and needs 4 jumpered terminals: X4 has 2.* Its *Show* goes to the row in *To draw*. The terminals aren't a special kind: the group is found by the rule, so deleting one makes it short and the error and the row come back until it's replaced.
  - **Check, info, for each ringed conductor:** *0 V is one ring of 188 terminals, out from X4:1 and back to X4:2*; or, split: *0 V is ringed in 2 runs from jumpered terminals X4:1 to 4: door out 1, back 2; rail 1 to 3 out 3, back 4.*
  - **A *Loop diagram* table** under Annotate's *Tables*, headed *LOOPS AND RINGS*: each looped or ringed conductor as built, a box a terminal in the order the wire reaches it, kept up to date as the network diagram is. Its Properties pick which supplies it shows, and its Size. It's the graphic Verify's picked-row picture uses, made once.

  **STOP: built by Fable, straight after E19,** under the same stop (see E19).

  **For whoever builds it.** *To draw* (DE-68) lists plant and modules today; terminals for a run are a new kind of row there, placed as *Place on sheet* places anything (DE-70). It sits on E19's function: a jumpered group becomes where a conductor's chains start and end. The names in the interface (*Ring*, *Loop diagram*, the four terminal names) are as here. Ruled 1 Dec 2026: the table's name, *Loop diagram* (it shows loops, which end at the last device, and rings, which come back); and that its Properties pick which supplies it shows, so a panel with many supplies can split them over two tables.

  **To look at once built.** CP-02's 0 V with *Ring* ticked, first with no number (one ring, two terminals) and then with *Most links in a run* at 30: the *To draw* row, the terminals placed, the strip, the wire check's two rings with their ferrules, Check's info line, and the table on a sheet.

  **Goes with** E19, E20.

- [x] **E38. The Wire sizes table: rows the user adds, in place of *Signals* and *Earth*.** *Built: PR 214.* *Tweak. AN-21. From `qa.md` remark 2. The round-one build. Ruled 2 Dec 2026.*

  **What's wrong.** *Your remark:* the table lists every supply's conductor, then two more rows set in its Properties, *Signals* and *Earth*. Earth is redundant: it's only ever GnYe, and its size varies greatly by use. There may also be external signals or external voltages, which you put in violet. So two fixed rows don't cover every type of wire in a panel.

  - **The supplies' rows stay as they are,** one a conductor, kept up to date by the table.
  - **Under them, rows the user adds** in the table's Properties: add, delete and reorder. *Your ruling:* free rows give the flexibility that's needed.
  - **A row is a name, a colour and a size.** The name is typed (*Signals*, *External voltages*).
  - **There's no *Earth* row.** Anyone who wants one adds it.
  - **A row is printed text and nothing more.** It sets no wire's colour or size, and nothing reads it. A wire type that wires are assigned to and take a colour from is *Wire colours by function* again (taken out in v0.6, E3) and isn't wanted.

  *My calls, kept by you 2 Dec 2026:*
  - The colour is picked from the list a wire's *Core colour* has, with *Stripe*, so the table prints the letters a wire's label does (`Vi`).
  - A size can be left empty, and its cell prints nothing: for a type whose size varies.
  - A new table starts with one row, *Signals*, as it has now, which can be deleted like any other.

  **For whoever builds it.** Read at the round-one build (PR 204). The rows are made in `wireSizeRows` (`annotations.ts`): the supplies' conductors, then two pushed by name, *Signals* and *Earth*, from four typed fields on the part (`signalsColour`, `signalsSize`, `earthColour`, `earthSize`; `symbols.ts`, `id: "wiresizes"`). Those four go, and the part holds a list of rows instead. **A part's fields are text, number, select or tick only:** there's no list among them yet, so how the rows are kept and edited in Properties is to be worked out in the build, in keeping with a list that's there already (the revision list's rows are the nearest). The colours are typed today and put through `colourText`; picking them is the call above, with the pair of pickers a wire and a conductor already share (`ColourSelect.svelte`). DB-01 (`src/bench/db01.ts`) and CP-02 (`cp02.ts`) each place the table with the old fields, and `v07step5.test.ts` tests them: all three change. *My call, not ruled:* the examples keep the rows they print today, as added rows (CP-02's *Signals* and *Earth*, DB-01's the same), so their sheets don't change and the added rows are exercised. The file changes: move `FORMAT_VERSION` on and rebuild the examples. AN-21 is rewritten.

  **To look at once built.** A table on CP-02 with its supplies' rows, then *Signals* and an *External voltages* row in violet with no size; the rows reordered and one deleted; the same in print.

- [x] **E39. A block's or rail's name at its left end: the conductor's name in brackets, then the number.** *Built: PR 213.* *Tweak. DR-52. Raised and ruled 2 Dec 2026, on the round-one build. Changes E36.*

  **What's wrong.** As E36 built it, a rail's left end reads `9 (FCCT)`: the number, then the name, then the rail. The name's length decides where the number sits, so down a stack of rails the numbers don't line up (`3 (CCT)`, `9 (FCCT)`, `10 (PCCT)`, `11 (LT)`), and the name stands between the number and the rail it numbers.

  - **At the left-hand end the name comes first and the number is next to the rail:** `(FCCT) 9`. *Your ruling:* the 9 is less ambiguous right next to the rail, and it reads as you'd say it: power rail for CCT, number 9.
  - **The sizes don't change:** the number at 2.5 mm, the name in brackets at 1.8 mm.
  - **A block reads the same way,** its tag before them as now: `W1-9 (L) 1`.
  - **A local block or rail is unchanged,** as in E36.

  - **The right-hand end stays as it is,** `9 (FCCT)` (my call, kept by you 2 Dec 2026: the number stays next to the rail). With *Name at both ends* the number is then next to the rail at both ends, and the two ends mirror each other.

  **For whoever builds it.** Read at the round-one build (PR 204). The busbar's `draw` in `symbols.ts`: `parts` is the number then the bracketed name, and `endTexts` lays them out left to right for either end. For the left end the order is turned round; the right end's is kept. The two texts are still dragged as one (`endNameRects`). The examples' rails all have *Name at both ends*, so every power sheet of CP-01, DB-01, CP-02 and BMS-01 changes at its left edge and nowhere else: compare print pictures before and after. DR-52 is rewritten.

  **To look at once built.** A stack of four rails with names of different lengths: the numbers in a column against the rails' left ends. A block with a tag. A rail with *Name at both ends*. One end dragged.

- [x] **E40. A part's rating is dragged apart from its label.** *Built: PR 209.* *Tweak. DR-16, PT-13 and the other rated parts' rows. Raised and ruled 2 Dec 2026, on the round-one build.*

  **What's wrong.** A part's tag, label and rating move as one block (DR-16), though the rating is drawn on the part's other side. Raised on the transformer. *Your ruling:* the label and the rating are to be draggable separately, on every part for consistency: these are separate labels, and they need to be positioned separately.

  - **A part's rating is a block of its own:** dragged by itself as a label is, freely, with `Ctrl` to snap (E42), and it stays where it's dropped (E37).
  - **Dragging the label leaves the rating where it is,** and the other way round.
  - **It's every part that prints a rating:** the isolator and breaker (an overload's *Setting* with them), the fuse, the transformer and the motor.

  *My calls, kept by you 2 Dec 2026:*
  - The tag stays with the label, as one block: two blocks on a part, not three.
  - *Label back to its place* puts both back.
  - A timer's function and maker's code stay in the label's block: they're drawn under the tag, on its side.

  **For whoever builds it.** Read at the round-one build (PR 204). Each of those parts' `draw` in `symbols.ts` pushes its rating as a `note` with `block: true`, which is what puts it in the one block with the tag and label; the block's place is the part's `labelAt` (`model.ts`), and it's picked up as `selectedLabelBlock` (`Canvas.svelte`). A rail's or block's two ends are the model for two places on one part (`namesAt`, v0.7 E13; `endNameRects`; the `endname` gesture). One piece of code for all four parts, not one each. The file gains the rating's place: move `FORMAT_VERSION` on and rebuild the examples. DR-16 and the parts' rows are rewritten.

  **To look at once built.** CP-02 sh. 2's transformer: the rating dragged below the secondary and the label left beside the primary; each with `Ctrl`; saved, reopened and printed; *Label back to its place*. The same on a breaker, a fuse and a motor.

- [x] **E41. A part's label prints at 1.8 mm under its tag, both right-justified.** *Built: PR 211.* *Tweak. DR-16, PT-8 and the other parts' rows. Raised and ruled 2 Dec 2026, on the round-one build.*

  **What's wrong.** A part's label (a lamp's *PANEL LIVE*) prints at 2.5 mm, the size of its tag. *Your ruling:* it follows the convention set for a link end (E35): the tag at 2.5 mm, and below it the label at 1.8 mm. It's the rule the sizes already go by: a code is 2.5 mm, words can be 1.8 mm (v0.7, 30 Nov 2026). Raised on the lamp, and *ruled the same day for the other parts too,* to keep the one convention.

  - **The tag stays at 2.5 mm; the label under it is 1.8 mm.**
  - **Both stay right-justified** (your ruling): the convention is labels to the left of a part, so the tag and the label each end against the part, as they do now. It isn't a link end's centring.
  - **It's every part that has its tag and label to its left:** contacts, push buttons, selectors, isolators and breakers, fuses, coils, lamps, the motor, the transformer and the rest drawn the same way, with the earth block and the cable screen.
  - **They still move as one block** (DR-16).

  - **The label is closed up under the tag** to suit its smaller size, and not left at the 2.5 mm line's place (my call, kept by you 2 Dec 2026).
  - **Left as they are** (my call, kept by you 2 Dec 2026), as their labels aren't to the left under a tag: a socket outlet's (centred under it), a block's or rail's (along its middle), a plant or module view's text under its box, and Annotate's box. A terminal's is 1.8 mm already, and a link end's is E35's.

  **For whoever builds it.** Read at the round-one build (PR 204). `tagAndLabel` in `symbols.ts` draws the tag at `TAG`, the cross-reference at `DETAIL` and the label at `TAG`, all anchored `end`, for the fifteen parts that call it: the label becomes `DETAIL` there, once. Three parts draw the same layout by themselves and change with it: the coil, the earth block (`connector-block`) and the cable screen. A label that wraps (its *Label width*) wraps at the smaller size, as E35's does. Nearly every sheet of the examples moves: compare print pictures before and after, and look for a label that now sits on something. The parts' rows in the specification are rewritten.

  **To look at once built.** CP-01's lamps and a control sheet of contacts and coils, on the sheet and in print: a one-line label, a wrapped one, and one dragged. A row of lamps three units apart.

- [x] **E42. A label is dragged freely, and `Ctrl` snaps it.** *Built: PR 208.* *Tweak. DR-16, DR-52. Raised and ruled 2 Dec 2026, on the round-one build. Turns round how E37 and v0.7 E13 have it.*

  **What's wrong.** A dragged label moves in half-unit steps, and holding `Ctrl` lets it go anywhere (DR-16). *Your remark:* I find myself basically always aligning a label manually, to reduce conflicts as much as possible. So the key is held nearly every time.

  - **A label goes anywhere when it's dragged, with nothing held.** It stays exactly where it's dropped, on the sheet, in print and after saving, as E37 has it for a `Ctrl` drop today.
  - **With `Ctrl` held it moves in half-unit steps,** as it does now without.
  - **It's a part's label block and a rail's or block's end names,** which share the one rule today, and a part's rating once it's dragged by itself (E40).

  - **A coil's contact table follows the same rule** (ruled 2 Dec 2026: it follows the rule other parts' labels have). Today it only moves in half-unit steps and `Ctrl` does nothing. That it's dragged only with its coil selected is E46.

  **For whoever builds it.** Read at the round-one build (PR 204). `Canvas.svelte`, the pointer's move: for the `labelblock` and `endname` gestures `free` is `Ctrl` or `Meta` held, and it's turned round; the `table` gesture has its own half-unit line beside it, and the table's place is kept as the coil's `xrefDx` and `xrefDy`, which hold whatever they're given. E37's rounding in `updateElement` already keeps a free place as it's dropped. The hints that name the key (Properties, the status line, wherever one says *hold Ctrl*) are reworded. A wire's label slides along its wire and isn't part of this. DR-16 and DR-52 are rewritten.

  **To look at once built.** A lamp's label, a rail's name and a coil's contact table, each dragged with nothing held into a tight space, then with `Ctrl`; saved, reopened and printed.

- [x] **E43. A panel wire's colour is carried through a field wire.** *Built: PR 210.* *Fix. DR-27. From `qa.md` remark 3. The round-one build. Ruled 2 Dec 2026. Changes E16.*

  **What's wrong.** 24 V goes out of the panel to a field contact and comes back switched, and the wire coming back has no colour: on the round-one build 3-46 goes out red to a plant's terminal 1, and 3-47, back from its terminal 2 to a coil's A1, is uncoloured. *Your remark:* it's not really a signal, it's a switched 24 V, so it should still be red. It's the rule colour already goes by in the panel: through a switch it's the same potential, the colour in is the colour out (DR-27, v0.6).

  It's E16's doing and not the plant's. Colour already crosses the pins of a plant's point that switches, as it crosses a contact. But E16 has a field wire neither filled nor walked through, so the colour never reaches the plant, nor the wire back. The build flagged it to judge (`design-v0.8.md` §6, step 4): the alarm returns on CP-02's sheets 2 to 13, 20, 26, 27 and 29, CP-01's sheets 10, 13, 15 to 20 and 25 to 29, and two on BMS-01.

  - **A field wire still takes no colour.** Its cores are the cable's, and it prints none and shows none in Colour check, as E16 has it.
  - **The panel's colour is carried through it.** A panel wire reached through a field wire, across a point that switches and back through a field wire, takes the colour that went out.
  - **Only where colour would cross in the panel.** A point that doesn't switch ends it, as a load does: a wire back from a plant's signal output takes nothing.

  *My calls, kept by you 2 Dec 2026:*
  - When a panel wire's colour is changed and *All of them* is asked (DR-28), the wires beyond the field loop are among them; the field wire never is.
  - A wire back that's reached by two different colours is left as it is, as anywhere else. *Your words:* don't try to solve a race condition here.
  - ~~A colour set by hand on a field wire is still not passed on.~~ A field wire can't be given a colour at all (E47).

  **For whoever builds it.** Read at the round-one build (PR 204). `legcolours.ts`, where the graph is made: a field leg is skipped outright (`if (isFieldWire(page, s) && …) continue`), so its two ends are never joined. It's to join its ends without being a leg that's filled or that gives a colour. E29's leg on an Incoming supply's arrow becomes a field leg like any other (E47, built with this). E16's tests of a field wire taking and showing no colour still hold; the one that has nothing beyond it coloured turns round. The examples are rebuilt and their returns take their colours again: compare print pictures before and after, and nothing else should move. DR-27 is rewritten.

  **To look at once built.** The remark's circuit: 3-47 red, the dashed wires uncoloured in Colour check. CP-02's alarm returns. A wire back from a plant's analogue output: no colour. The out wire recoloured with *All of them*.

- [x] **E44. A lamp's test terminal is on its right.** *Built: PR 212.* *Tweak. PT-8. Raised and ruled 2 Dec 2026, on the round-one build.*

  **What's wrong.** A lamp's test terminal (LT) is drawn to the left of the lamp. *Your remark:* it conflicts with the default places of contact labels and the like, as nearly all text defaults to the left.

  - **LT is to the right of the lamp,** entering the bulb from that side.
  - **The lamp's tag and label start where a lamp without LT has them:** they're no longer pushed out to clear it.

  - **As in your sketch,** `qa_pics\Sketch 2026-12-02 lamp-test-right.png` (crude, and its *LT* is mirrored: read it for where things sit, not its lettering): LT's line comes down beside +V's and turns into the bulb's upper right; +V's name sits between the two lines; LT's name is on the right of its own; the colour and −V are where they are now.

  - **LT is where it is now, turned over left to right** (my call, kept by you 2 Dec 2026: consistent, as if LT were flipped): the same 2 units from +V, the same shape. +V's name is moved only if it doesn't clear LT's line there.

  **For whoever builds it.** Read at the round-one build (PR 204). The lamp's `draw` in `symbols.ts`: with `testPin`, a line from `[-2, -3]` into the bulb's upper left, the name `LT` at its left, the terminal at `[-2, -3]`, the body widened to the left and `tagAndLabel` moved from −1.8 to −2.4. All of that is mirrored, and `tagAndLabel` stays at −1.8. On the right are +V's name (from 0.45) and the colour (`LAMP_COLOUR_X`, 1.5, v0.8 E26). CP-02's lamps are made by one helper (`lamp`, `cp02.ts`), each with LT and a wire to the LT rail tapped two units to its left (`tap(R.lt, x - 2)`): that tap moves two units to its right, on every lamp, so every sheet of CP-02 with a lamp changes there, and its test changes. PT-8 is rewritten.

  **To look at once built.** A row of lamps with LT, three units apart, under a row of contacts: the labels on the left clear, LT's wires on the right, and LT's name clear of the next lamp; on the sheet and in print. CP-02's lamps beside their relays.

- [x] **E45. Current on a supply's own return runs back into the supply, not into its rail.** *Built: PR 206.* *Fix. SM-5. From `qa.md` remark 1. The round-one build. Raised and ruled 2 Dec 2026. Follows E28.*

  **What's wrong.** *Your remark:* on CP-02 sh. 2 the return current out of the lamp is now correct, along with the return into the transformer's primary. On the secondary side the return current is feeding into the power rail, not back into the transformer.

  From the source, **run and confirmed 2 Dec 2026** on the round-one build (`flowOnPage`, `flow.ts`): on each conductor the dashes are counted from the places current comes in, or on a return from the places it leaves (E28). A block or rail on a supply's return is always counted as a place current leaves, *standing in for the supply*. That's right on a sheet the supply isn't on. On the sheet it is on, its own terminal is a place current leaves too, so the wire from the transformer's S2 to the 0 V rail has a leaving place at both ends. The two ends count the same, and the wire falls back on the way it was drawn. CP-02's script draws that wire from the transformer to the rail, which is the remark. The live side is the same shape: a wire from S1 straight onto a rail runs the way it was drawn.

  - **Returning current goes to the source first, then to a rail** (your ruling, 2 Dec 2026). On a sheet where the supply's own terminal is on the conductor, that terminal is where current leaves, and a block or rail on it is a piece of the wire like any other.
  - **A block or rail stands in for the supply only on a sheet the supply's terminal isn't on.**

  *My call, not ruled:* the live side goes by the same order turned round: current comes out of the source first, and out of a rail only on a sheet the source isn't on. (Tested with the return, below: the one change does both.)

  **Checked by running it** (2 Dec 2026, a copy of the repo at PR 204; nothing pushed):
  - *The fault, as built:* a transformer on rails with two lamps, its S1 and S2 wires drawn each way round, with and without an Incoming supply drawn: eight cases, and the build has the dashes right in two of them.
  - *The change:* `e45-source-first.patch` in this folder, fourteen lines added to `flow.ts` and one changed, and the eight cases as a test. With it all eight are right.
  - *Nothing else moves:* the whole suite passes with it (756 tests, the type check clean). Over every sheet of CP-01, DB-01, CP-02 and BMS-01 at rest, 211 wires carry current and two change direction: CP-02 sh. 2, TX1's S2 to the 0 V rail, and CP-02 sh. 14, TX2's S2 to its rail, the same fault on the network transformer.
  - *Not checked:* the sheets with switches thrown, beyond what the suite does; and it hasn't been looked at in the browser.

  **For whoever builds it.** Apply `e45-source-first.patch`, or build the same: in `flowOnPage`, `bar` gives every block or rail on the conductor the role `in` (the phase) or `out` (a return), and `role` prefers it to what the part itself carries. Where a part whose own edge is the supply's (`virtual`) has an end on the conductor on this sheet, the bar takes the opposite of that part's role instead: current out of the source goes on along the bar, and current back along the bar goes into the source. The first try, giving the bar no role there, left one case wrong: with no Incoming supply drawn, the rails stand in as a supply themselves and the bar's own count is level. The Incoming supply's side was right in the remark and is unchanged.

  **To look at once built.** CP-02 sh. 2 with the lamp on: the 0 V from the rail into S2, and the 24 V out of S1 into its rail. The same with the two wires redrawn from the rail to the transformer. A sheet with only the rails on it: unchanged.

- [x] **E46. A coil's contact table is dragged only once its coil is selected.** *Built: PR 208.* *Fix. DR-35. From `qa.md` remark 2. The round-one build. Ruled 2 Dec 2026.*

  **What's wrong.** *Your remark:* the contact table is movable without first selecting the coil. Is this consistent? It isn't. A part's label block, a rail's or block's end name and a plant view's mark are each dragged only once their part is selected. The contact table is dragged with nothing selected, and dragging it doesn't select the coil.

  - **The contact table follows the rule other parts' labels have** (your ruling): it's dragged once its coil is selected, and not before.
  - **It's dragged freely, and `Ctrl` snaps it,** as a label is (E42).

  *My calls, kept by you 2 Dec 2026:*
  - A click on a row still goes to that contact with nothing selected, as now: it's a click and not a drag.
  - A click on the table that isn't on a row selects its coil, so the next drag moves it.

  **For whoever builds it.** Read at the round-one build (PR 204). `Canvas.svelte`, the pointer going down with the Select tool: `hitTable` is tried for any coil, selected or not, and starts the `table` gesture; `selectedLabelBlock` and `selectedEndNames` are the model, each looking only at the selection. The move cursor over a table (`Resize cursors over section edges, a move cursor over labels and contact tables`) shows only when its coil is selected. The hint in Properties (*Drag the contact table on the drawing to move it*) is still true. DR-35 is rewritten.

  **To look at once built.** A coil with a table: dragged with nothing selected, nothing moves; the coil selected, it moves; a row clicked with nothing selected, it goes to the contact.

- [x] **E47. A field wire can't be given a colour.** *Built: PR 210.* *Tweak. DR-23, DR-27, DR-92. Raised and ruled 2 Dec 2026, with E43. Changes E16.*

  **What's wrong.** E16 left a field wire one way to have a colour: set by hand in its Properties, *for the odd case that needs it*. *Your ruling:* colour selection is disabled for a field wire. We don't want to incentivise being able to decide a colour for a field wire: it's outside the scope of the panel.

  - **A field wire's *Core colour* and *Stripe* can't be set.** It has no colour, by hand or otherwise.
  - **The panel's colour still passes through it** (E43), and it still prints none and shows none in Colour check (E16).

  - **The two fields are shown greyed on a field wire, with a line saying why,** and not hidden; *Show colour* is greyed with them (my call, kept by you 2 Dec 2026).
  - **A wire that has a colour and becomes a field wire loses it** (its *Kind* set, or an end moved outside the boundary), and a file with a coloured field wire is read with that colour dropped (my call, kept by you 2 Dec 2026).
  - *Narrowed at the cross-check, 2 Dec 2026, and not ruled:* a wire is a field wire by its *Kind* or just by where its ends are (`isFieldWire`), so a part dragged below the boundary and back, or the boundary moved, would strip every colour set by hand on the way. So: **the colour is taken off when *Kind* is set to *Field wire* by hand, and when a file is read. A wire that's a field wire only by where it's drawn has its colour left alone and simply not used** (not printed, not shown, not passed on, its fields greyed), and has it again if it comes back into the panel.
  - **The incoming supply's cable is a field wire like any other** (your ruling, confirmed 2 Dec 2026: it will basically always be a field wire, as it goes into an isolator). So it has no colour either, and **E29's one exception goes:** the leg on an Incoming supply's arrow is no longer coloured. The arrow still gives its conductor's colour, and with E43 that's carried through the dashed leg and the isolator to the panel wires beyond, brown and blue above the isolator, as on your drawing.

  **For whoever builds it.** Read at the round-one build (PR 204). The pair of pickers is `ColourSelect.svelte`, used in a wire's Properties (`Props.svelte`); what's a field wire is `isFieldWire` (v0.7 E11's test, the one `legcolours.ts` uses). The change that sets a leg's colour refuses it on a field leg, so a script or a paste can't set one either, and the refusal puts the field back (E32). `validate.ts` drops a field leg's colour as it reads. In `legcolours.ts` the test that keeps a leg on a supply's arrow in the graph as a coloured leg (`onSupply`, v0.8 E29) goes with E43's change: that leg joins its ends and takes nothing, like any field leg, and the arrow's `given` colour stays. DR-23, DR-27, DR-92 and PT-21 are rewritten.

  **To look at once built.** A field wire's Properties: the colour greyed. A coloured panel wire dragged across the boundary: its colour gone. An Incoming supply into an isolator: the dashed legs uncoloured, brown and blue above the isolator with nothing set by hand.

  **Goes with** E43.

- [x] **E48. Check doesn't list an earth block's unused terminals.** *Built: PR 206.* *Fix. CK-6, PT-11. Raised and ruled 2 Dec 2026, on the round-one build.*

  **What's wrong.** An earth block with one wire on it gets *Sheet 2: X2-4 terminal 1, 2, 3, 4, 5, 6, 7, E1 not connected*. *Your remark:* redundant warnings for an earth block; there's no need to mark this as a warning. A block is bought by its ways and filled as earths are landed: spare ways are normal, and so is an end point with nothing drawn off it.

  - **An earth block's terminals and end points with nothing on them aren't reported.**

  - **An earth block with nothing on it at all is still reported** (*X2-4 isn't connected*), as any part is (my call, kept by you 2 Dec 2026: it's a normal check).

  **For whoever builds it.** Read at the round-one build (PR 204). `checks.ts`, CK-6: a part with some terminals wired and some not gets *terminal … not connected*, with a changeover contact and a terminal already left out (*a terminal wired on one side only is normal*). The earth block (`connector-block`) joins them. The *isn't connected* finding above it is untouched. CK-6 is rewritten.

  **To look at once built.** The remark's block, one wire on terminal 8 and an earth drawn off one end: no finding. The same block with nothing on it: *isn't connected*.

- [x] **E49. Spares are one info line in Check, and info can be hidden.** *Built: PR 206.* *Fix. CK-21, CK-22 and Check's window. From `qa.md`, 2 Dec 2026. The round-one build. Ruled 2 Dec 2026.*

  **What's wrong.** Check gives *Input A16-7:IO15 (17-7) isn't wired to anything* as a warning. *Your remark:* an unwired channel that's not allocated in Design isn't an issue. You can freely have spares, for future expansion or just from needing, say, 10 of 16 IO.

  *Your note, the same day, and a rule for Check from here on:* an abundance of unnecessary warnings stops users resolving the warnings (alert fatigue). When every minor detail is flagged, the ones that matter are lost in the noise.

  From the source: a point with none of its pins wired is a warning if it's an input (CK-21) and info, *(spare)*, if it's an output (CK-22), one line each, and a controller's module is put through the same rule as plant. So a spare channel is a warning or not by which way it faces. A channel that *is* allocated and isn't wired is reported already, from the point's side: *an allocated point isn't wired straight to its channel* (CK-32).

  - **A module's channel with nothing on it is a spare, never a warning,** input or output.
  - **All the modules' spare channels are grouped into one info line,** which says how many (*Spare: 12 controller channels*), and only those: plant isn't in it. *Your ruling:* that's all we care about seeing in Check, how many spares; Check is a good place to look for it.
  - **Check's window gets a tick box that hides info,** so a user can work on errors and warnings only and still clear the list.
  - **An allocated channel that isn't wired is CK-32's,** as now.
  - **Field plant's unwired input is still a warning** (my call, kept by you 2 Dec 2026: unwired plant usually speaks to something missing).
  - **Field plant's unwired output stays as it is: an info line each, marked *(spare)*** (CK-22; my call, kept by you 2 Dec 2026). An output is an offer and plenty go unused (a fault contact, a running signal nobody takes); a warning for each could only be cleared by wiring it or taking the point off the plant.

  - **The tick box is *Hide info*,** beside the row of counts, and it's remembered as a setting, as settings are and windows aren't. Ticked, *All* is the errors and warnings and *Info* still shows its number (my call, kept by you 2 Dec 2026).
  - **A list with only info left, and info hidden, says *No errors or warnings*** (my call, kept by you 2 Dec 2026).

  - **The one line has no *Show*** (your ruling, 2 Dec 2026: spares here are intended, so there's nothing to go and put right).

  *My call, not ruled:* the row of counts is otherwise as it is: one kind at a time, starting on *All*.

  **For whoever builds it.** Read at the round-one build (PR 204). `checks.ts`, the loop over `project.plant` and each item's points, where *isn't wired to anything* is pushed: `item.module` says it's a module. A module's unwired points are counted there and pushed as one finding after the loop, with no ids, so it has no *Show*; plant's two findings are left as they are. A module that isn't drawn is CK-28's, said once: its channels aren't counted as spares, as they aren't reported today. `ChecksDialog.svelte`: `kind` is the filter, one of all, error, warning, info, and `findings` is derived from it; the tick box is a second condition on that. A test that an allocated point on an unwired channel still gets CK-32. The examples' benchmarks list what Check finds on each: their lists change. CK-21, CK-22 and the head of the Check section are rewritten.

  **To look at once built.** CP-02's Check: one *Spare* line, and no warning for a channel. A plant's unused fault contact: its info line, as now. *Hide info* ticked: errors and warnings only; closed and opened again, still ticked. A point allocated to a channel with no wire on it: CK-32, once.

- [x] **E50. *Go to plant*, from a plant view's Properties.** *Built: PR 207.* *Missing. DR-65 onwards. From point 101, parked for v0.9 on 1 Dec 2026 and taken into v0.8 on 2 Dec 2026 as a quality-of-life improvement.*

  **What's wrong.** A plant view's Properties says *The plant itself is edited in Design*, and leaves you to go there and find it. *Your remark* (point 101): a button that takes you straight to the plant's entry in Design, for quick updates.

  - **A plant view's Properties has *Go to plant*:** it opens Design on the Plant view with that plant picked, as Check's *Show* does for a Design finding.
  - **The Terminals window, opened in Design, stays open when the workbench changes** (point 101: it wasn't intended, and it's to be kept).

  - **A module view has the same button,** to its module in Design's Controller view: plant and modules share what covers both (my call, kept by you 2 Dec 2026).
  - It replaces the hint's first half (*The plant itself is edited in Design*); *its terminals under Terminals…* stays (my call, kept by you 2 Dec 2026).

  **For whoever builds it.** Read at the round-one build (PR 204). The jump is there already: `ChecksDialog.svelte` sets `editor.mode = "design"`, `editor.designView = "plant"` and `editor.designPick` to the plant. For a module it's `editor.designView = "controller"` with the pick's `controller` and `slot`. `Props.svelte`, the plant view's part, beside the hint. Nothing in the file changes. The Terminals window staying open is as built: a test that keeps it so. DR-65's group of statements gains one.

  **To look at once built.** A plant view picked on CP-02: *Go to plant*, and Design opens on its row. The same from a module view. Terminals… opened in Design, then back to Draft: still open.

- [x] **E51. Terminals and channels on another view: one line a view, with one *Go to*.** *Built: PR 207.* *Tweak. DR-65, DR-75. From `qa.md`, 2 Dec 2026. The round-one build. Ruled 2 Dec 2026. Follows E24.*

  **What's wrong.** As E24 built it, a channel shown on another of a module's views is greyed in *Channels shown on this sheet*, with where it is and a *Go to* of its own. *Your remark:* it shows a button for each IO point: IO1 to IO8, each *on 16-7*, eight buttons to the one view.

  - **A terminal or channel shown on another view comes out of the tick list.** The list holds only what can be ticked here.
  - **Above the list, one line for each other view,** with what's on it and one *Go to*: *On 16-7: IO1–IO8*.
  - **A plant view's terminals and a module view's channels alike,** by the one piece of code (E24).
  - Those lines are also the list of the plant's or module's other views, each with its jump, so a view needs no other *Also on* line.

  *My calls, kept by you 2 Dec 2026:*
  - A run of terminals or channels that follow one another in the list is written as a range (*IO1–IO8*); the rest are written out with commas.
  - The lines are in drawing order, as the places after a view's tag are (DR-91).
  - A view with nothing of the plant's on it yet isn't listed: there's nothing to say is there. It's still printed after the tag.
  - E24's refusal (*Terminal 3 is shown on 1-16: untick it there first*) stays in the change itself, for a paste or a script; nothing in Properties can raise it any more.

  **For whoever builds it.** Read at the round-one build (PR 204). `Props.svelte`, the two lists (*Channels shown on this sheet* and *Terminals shown on this sheet*): each row works out `away` from `shownElsewhere` (`modules.ts`), a map from a terminal to the view it's on, and draws the row greyed with its button. Group that map by view once, draw the lines from it, and leave those rows out of the list. Nothing in the file changes. DR-65 and DR-75 are rewritten.

  **To look at once built.** The remark's module view: one line, *On 16-7: IO1–IO8*, one button, and the list starting at IO11. A plant on three views: two lines on each. *Go to*, there and back.

- [x] **E52. A transformer's return shows no current while its secondary is isolated.** *Built: PR 217.* *Fix. SM-5. From point 116. Build 0.8.20. Ruled 2 Dec 2026. Follows E45.*

  **What's wrong.** CP-02 sh. 2 with F2-14A open: S1's wire stops, but S2's wire to the 0 V rail still shows dashes. The same on TX2 (sh. 14). Putting a switch in the circuit hides it. It was there before E45, drawn the other way.

  - **A supply's return carries current only on a complete loop.** With its secondary isolated, nothing flows on S1 or S2.

  **For whoever builds it.** Read at 0.8.20. `currentFlow` (`sim.ts`) counts a block of the circuit as flowing if it holds a supply's own edge (phase to return). With the breaker open, that edge is alone in its block, a bridge, and still counts. A block flows only with more than one edge. It's in `qa-116-118.patch` in the user's folder, tried on a scratch copy of 0.8.20 with the whole suite passing (E45's eight cases included); apply it or build the same. SM-5 is rewritten.

  **To look at once built.** CP-02 sh. 2 and sh. 14, each with its secondary's breaker open: no dashes on S1 or S2. Closed again: as E45 has it.

- [x] **E53. Current runs from a rail whichever way its wire was drawn.** *Built: PR 217.* *Fix. SM-5. From point 117. Build 0.8.20. Ruled 2 Dec 2026. Follows E28 and E45.*

  **What's wrong.** Three lamps fed from the CCT rail, their feeds drawn from the lamp to the rail: the first lamp's dashes run up into the rail, the other two run down (`v0.8.20 qa_pics\Recording 2026-12-02 184020.gif`). With a switch in the first feed all three are right (`184205.gif`). A sensor's 24 V from the first tap of a rail does the same.

  - **On a block or rail on a supply's phase, current comes out of the rail; on its return, it goes into the rail,** on every wire tapped off it, whichever way it was drawn.

  **For whoever builds it.** Read at 0.8.20. `flowOnPage` (`flow.ts`): a rail passes current from one tap to the next, so on a tap in the chain it's both where current comes in and where it goes on (`both`). The rail stands in as where current comes in only on the one conductor the counts start from (`dist === 0`), so on the first tap nothing does, and the wire runs the way it was drawn. A rail that's `both` takes its side's role: in on the phase side (counts under `RETURN_COUNT`), out on the return side. In `qa-116-118.patch`. SM-5 is rewritten.

  **To look at once built.** The recording's three lamps, their feeds drawn both ways: all run down. `no-24v-with-incoming-supply.ferrule`'s sensor feed: from the rail. CP-02 sh. 2: unchanged from E45.

- [x] **E54. Current shown through a lamp's test terminal.** *Built: PR 217.* *Fix. SM-5, PT-8. From point 118. Build 0.8.20. Ruled 2 Dec 2026.*

  **What's wrong.** Lamps lit through LT show no dashes on their LT wires or their −V returns (`Screenshot 2026-12-02 201019.jpg`, `201135.jpg`, `201306.jpg`).

  - **A lamp lit through its test terminal carries current from LT to −V,** as one lit through +V carries it from +V.

  **For whoever builds it.** Read at 0.8.20. A lamp is a load from +V to −V in the current-flow graph (`sim.ts`); its test terminal (`test`) lights it, but there's no load from LT, so no loop through LT is found. A lit lamp with a test terminal is also a load from LT to −V. In `qa-116-118.patch`. SM-5 is rewritten.

  **To look at once built.** `erroneous-24v-with-incoming-supply.ferrule`: A, B and C's LT wires run from the rail through each lamp. CP-02's lamp test held: every LT wire flows.

- [x] **E55. Nothing is live unless a drawn source feeds it.** *Built: PR 218.* *Tweak. SM-13, SM-15. From point 119. Build 0.8.20. Ruled 2 Dec 2026.*

  **What's wrong.** With no Incoming supply part anywhere in a project, blocks and rails stand in as the supply (v0.4.x, for quick mock-ups): 24 V rails are live with nothing feeding them, until an Incoming supply is drawn anywhere. *Your ruling:* drop it. A mock-up isn't hard to give a supply, and the rule could bring conflicts into the logic if it stayed.

  - **Power comes only from a drawn source:** an Incoming supply, a transformer once its primary is energised, a plant power output.
  - **With no source at all, Simulate says so:** *Nothing supplies this project: draw an Incoming supply* (my wording, as the option was put to you).

  **For whoever builds it.** Read at 0.8.20. `compile` (`sim.ts`), after the plant supplies: `if (!hasIncoming)` makes blocks and rails on a feeding conductor the source and those on a return the return, as the supply `rails`. That goes. E45's and E53's handling of a rail standing in for its supply on a sheet the source isn't on stays: that's about a drawn source on another sheet. Tests that simulate rails with no source drawn (`controlBusbars` with no supply) gain one, or a helper that adds one; the four examples all draw an Incoming supply. CK-17 (a conductor nothing supplies) is unchanged. SM-13 and SM-15 are rewritten.

  **To look at once built.** A new project with two 24 V rails and a lamp: nothing lit, and Simulate's message. An Incoming supply added and a PSU drawn: lit. The four examples: as before.

- [x] **E56. An earth block's Terminals field shows the count it has.** *Built: PR 220.* *Fix. PT-11. From point 120. Build 0.8.20. Ruled 2 Dec 2026.*

  **What's wrong.** On a double strip, the arrow down from 10 shows 9, but the block stays at 10; reopening Properties shows the even count (`Screenshot 2026-12-02 184400.jpg`).

  - **On a double strip the field steps in twos,** and after any change it shows what's stored.

  **For whoever builds it.** Read at 0.8.20. A double strip's count is rounded up to even (`normaliseParams`, `ops.ts`, v0.6 E2): 9 is stored as 10, nothing changes, so the field isn't redrawn. E32's family (a field shows what's stored after a change). The *Terminals* field's step is 2 while *Strip* is *Double*. PT-11 is rewritten.

  **To look at once built.** A double strip of 10: down to 8, up to 10, typed 9 shows 10. A single strip: steps by one.

- [x] **E57. What's confirmed by hand is kept as info in Check, and can be put back.** *Built: PR 219.* *Tweak. CK-32, CK-40, DE-23. From point 121. Build 0.8.20. Ruled 2 Dec 2026.*

  **What's wrong.** *Confirm by hand* takes a to-review point's warning away, and nothing in Check says it was confirmed or by what. *Your ruling:* keep it, but turn it into a record in info that says what was checked by hand, so it can be verified from the info, or overturned back into a warning if it was marked by mistake; Check keeps the source of truth.

  - **Each point confirmed by hand is an info line:** what it is and its channel, *confirmed by hand* (*UPS-01 Fault to A20-7:DI4: confirmed by hand*), with *Show*.
  - **Each line has *Back to review*,** which takes the confirmation off: the point is CK-32's warning again.
  - **A confirmation still goes back to review by itself** when the wiring at either end changes (CK-40), and its info line goes with it.

  *My calls, not ruled:* one line a confirmation, not one line for all of them, so each can be shown and put back; the button's name, *Back to review*; the same button in the point's Properties in Design, where it's confirmed.

  **For whoever builds it.** Read at 0.8.20. `confirmWiring` (`wiring.ts`) sets the point's `confirmed`; `checks.ts`, the CK-32 loop, skips a confirmed point. It pushes an info finding for it instead, with the point's ids and an action that clears `confirmed` (as `confirm` carries the action today, `ChecksDialog.svelte`). *Hide info* (E49) hides these with the rest. CK-32 and CK-40 are rewritten, and a new statement at the end of Check's section says what the line is.

  **To look at once built.** CP-02: a to-review point confirmed: its warning goes and an info line comes; *Show*; *Back to review*: the warning again. An edit at one end: back to review by itself.

- [x] **E58. Go to module brings the module into view.** *Built: PR 220.* *Fix. DR-99. From point 123. Build 0.8.20. Ruled 2 Dec 2026. Follows E50.*

  **What's wrong.** *Go to plant* opens Design's Plant table scrolled to the row; *Go to module* picks the module in the Controller view but leaves it where it is, off screen on a long rail.

  - **The Controller view brings the picked module into view,** as the Plant table brings its row.

  **For whoever builds it.** Read at 0.8.20. `DesignTable.svelte` scrolls the picked plant's row into view (an effect on `designPick`, E50); `ControllerView.svelte` gets the same, on the module's card. DR-99 is rewritten.

  **To look at once built.** A module view on CP-02's sheet 20: *Go to module*: its card in view and picked.

- [x] **E59. A view's groups' sides in a compact table.** *Built: PR 222.* *Tweak. DR-69. From point 124. Build 0.8.20. Ruled 2 Dec 2026, as a quality-of-life improvement.*

  **What's wrong.** A plant or module view's *Groups* is a heading and a full-width select for each group: sixteen on a UIO-16, most of the scrolling in Properties. *Your sketch:* one table, a row a group, its side picked in the row.

  - ***Groups* is a table: *Group* and *Side*, a row a group,** the side a small select in the row offering what it offers now (the view's side or the one opposite, E25).
  - Plant views and module views alike, by the one piece of code.

  **For whoever builds it.** Read at 0.8.20. `Props.svelte`, the plant view's part: `groupNames` and the `{#each}` of labelled selects under *Groups*. Nothing in the file changes. DR-69 is rewritten.

  **To look at once built.** CP-02's A16-7 on sheet 16: sixteen rows in a short table; a group put on the top and back.

- [x] **E60. A channel is shown by its own terminals; a shared common goes with the last of its channels.** *Built: PR 221.* *Fix. DR-75. From point 125. Build 0.8.20. Ruled 2 Dec 2026.*

  **What's wrong.** On a module view, unticked channels stay drawn, and with every channel unticked they're all still drawn (`Screenshot 2026-12-02 191927.jpg`, `193003.jpg`).

  - **A channel is ticked when its own terminals are shown,** not its shared common.
  - **A shared common is shown while any channel that uses it is,** and goes with the last of them. It has no tick of its own (your question: that's intended).

  **For whoever builds it.** Read at 0.8.20, reproduced on CP-02's A16-7: `Props.svelte`, *Channels shown on this sheet*: a channel counts as shown if **any** of its pins is, and a UIO's C is shared by two channels (IO9 13/14, IO10 15/14). Untick IO9, then IO10: IO9 counts as shown through 14, and 13 comes back. Use each channel's own pins (those no other channel has) for the tick, as Check already does (CK-21's *a shared common doesn't make a point wired*); keep a common while any channel using it is kept. Plant points with a shared common go by the same code. DR-75 is rewritten.

  **To look at once built.** A16-7: IO9 to IO16 unticked one by one, the view shrinking each time to nothing; a pair ticked back with its C.

- [x] **E61. A further view of plant or a module starts with nothing ticked.** *Built: PR 221.* *Fix. DR-65, DR-75. From point 126. Build 0.8.20. Ruled 2 Dec 2026, by your note. Follows E24 and E51.*

  **What's wrong.** Placing another view of plant or a module ticks every terminal, and duplicating or pasting a view copies its ticks, so two views show the same terminals, which E24 forbids by hand. From that: *Terminal IO (19) is shown on 17-7: untick it there first*, *terminal 13 is shown on more than one sheet (17, 17)*, and the duplicate missing from E51's lines. *Your note:* a duplicated module should have its IO unticked, and another view should be placed with no IO selected, to make the least conflict.

  - **The first view of plant or a module shows every terminal,** as now.
  - **Any further view starts with none ticked,** placed from the Plant list or To draw, duplicated or pasted.

  **For whoever builds it.** Read at 0.8.20. `placePlantView` (`ops.ts`) defaults `show` to every terminal; `duplicateElements` and paste copy `params.show`. With another view of the item already drawn, `show` starts empty (a script that names terminals still gets them, through E24's refusal). DR-65 and DR-75 are rewritten.

  **To look at once built.** A16-7 on sheet 17 duplicated: the copy empty, no Check finding, both views' lines right. A second view of a fan placed: empty. A first view: all.

- [x] **E62. To draw says which module.** *Built: PR 220.* *Tweak. DE (To draw). From point 127. Build 0.8.20. Ruled 2 Dec 2026, as a quality-of-life improvement.*

  **What's wrong.** A module's line in *To draw* gives its tag and type (*A?-? UIO-16*); with two of a type you can't tell which it is.

  - **A module's line reads as its title row does: *Module 3 · UIO-16*,** its slot on the rail first.

  **For whoever builds it.** Read at 0.8.20. `ToDrawView.svelte` from `toDraw` (`design.ts`); the slot is the module's place on its controller's rail (`moduleTitle`, `modules.ts`, has the wording). The To draw statements are rewritten.

  **To look at once built.** A controller with two DI-16s, neither drawn: two lines told apart.

- [x] **E63. A click on a contact table off its rows does nothing.** *Built: PR 223.* *Tweak. DR-35. From point 128. Build 0.8.20. Ruled 2 Dec 2026. Changes E46.*

  **What's wrong.** E46's call: a click on the table that isn't on a row selects its coil. *Your ruling:* remove it; a click on a label doesn't select its part, so this shouldn't either.

  - **A click on the table off its rows does nothing.** A click on a row still goes to its contact; the table is still dragged only once its coil is selected.

  **For whoever builds it.** Read at 0.8.20. `tableRelease` (`src/web/labeldrag.ts`): the `"select"` outcome goes (it does nothing), and its test turns round. DR-35 is rewritten.

  **To look at once built.** Nothing selected: a click off the rows, nothing; on a row, its contact.

- [x] **E64. A selected coil boxes its contact table.** *Built: PR 223.* *Tweak. DR-35. From point 129. Build 0.8.20. Ruled 2 Dec 2026, as a quality-of-life improvement.*

  **What's wrong.** A selected part shows a blue box round its label block (and its rating, E40), which says it can be dragged; the contact table, dragged once its coil is selected (E46), shows none.

  - **While its coil is selected, the table has the same box,** moving with it as it's dragged.

  **For whoever builds it.** Read at 0.8.20. `Canvas.svelte`: the `labelBlock` and `ratingBlock` rects; the table's rect is `contactTableRect` at `contactTableAt`, as `hitTable` finds it. DR-35 is rewritten.

  **To look at once built.** CP-02 sh. 2: K2-37 selected, its table boxed; dragged, the box with it.

- [x] **E65. A wire on a boundary terminal's field side is a field wire.** *Built: PR 225.* *Fix. DR-31, DR-24. From point 130. Build 0.8.20. Ruled 2 Dec 2026.*

  **What's wrong.** A link below the boundary from 1-38's field side to 1-39's is drawn solid, and *Kind* says panel (`Screenshot 2026-12-02 193657.jpg`).

  - **A wire with an end on the field side of a terminal in the boundary's block is a field wire,** unless *Kind* says *Panel*: dashed, unnumbered, no colour, the panel's colour carried through it (E43).

  **For whoever builds it.** Read at 0.8.20. `isFieldWire` (`wires.ts`): field by `seg.field`, else an end on a part whose zone is external. A boundary terminal (`onBlock`) is internal, so a wire between two of them is never field. Its field side is the connection below the block (the plant side, `2` on CP-02's strips); check the terminal's geometry for which. DR-31 is rewritten.

  **To look at once built.** The screenshot's link, dashed; a wire from a boundary terminal's panel side, solid as before.

- [x] **E66. A field link straight between two panel terminals doesn't carry a number across.** *Built: PR 226.* *Tweak. NU-5, NU-7. From point 131. Build 0.8.20. Ruled 2 Dec 2026; narrowed at the cross-check and ruled so, 2 Dec 2026.*

  **What's wrong.** In your test, a field wire below the boundary links 1-38's field side to 1-39's, and the wire from 1-39 onto the 0 V rail took the +V rail's *1*: one conductor through the link (*Conductor joins 6 terminals*). *Your ruling:* from the panel's and the potentials' point of view, the wire is leaving from 2 onto 1-39, so it's *2*, not *1-39*; it isn't coming back into the panel, it's heading out on 1-38 and 1-39.

  - **A field wire with no field part on it, straight between two panel terminals (or any two parts in the panel), doesn't join their numbers.** Each side is numbered by its own potential in the panel, by NU-5 to NU-7: 1-39 onto the 0 V rail is *2*.
  - **Simulate, Check and colour still go through it** (E43): only the number stops.
  - **Through field plant, nothing changes:** a wire out to a plant's terminal and one back from another are already two conductors, as the plant is a part (your note: *this works as intended when going into plant*).

  *Narrowed at the cross-check, and ruled so by you, 2 Dec 2026:* the first reading, a conductor stops at **every** field wire, would split every field wire from the boundary terminal it lands on. Check's plant checks (CK-21's *isn't wired to anything*, CK-32's *wired straight to its channel*) and the load and supply checks read those conductors and would all have to be rewritten to see through, for no change in a number: through plant the numbers are already apart. Only a field link that joins two panel nets with nothing in the field between merges numbers, which is the case you raised.

  **For whoever builds it.** Read at 0.8.20. `refreshConductors` (`conductors.ts`): a wire joins the conductors at its ends. A field wire (`isFieldWire`, with E65 and E68) both of whose ends are on parts in the panel doesn't join them: it belongs to its first end's conductor, and is listed in `netJoins` as a join (as a block's or rail's wires are), so Simulate (`sim.ts`) and the supply checks (`supplies.ts`), which read `netJoins`, still see it. `wiring.ts`'s nets (CK-32) don't read `netJoins`; a plant point wired through such a link is an edge case, left to review. None of the four examples has such a link: their numbers don't change. NU-5 and NU-7 are rewritten.

  **To look at once built.** The test file: 1-39 to the 0 V rail is *2*, 1-38's side *1*; Simulate shows the short through the link as before. CP-02: Renumber changes nothing.

- [x] **E67. A cable screen is dashed when placed, and its cable text drags with its label.** *Built: PR 224.* *Tweak. PT-20. From point 134. Build 0.8.20. Ruled 2 Dec 2026, as a quality-of-life improvement.*

  **What's wrong.** A new cable screen is drawn solid until *Dashed* is ticked; and its *Cable* text can't be dragged.

  - **A new screen has *Dashed* ticked.** Unticked, it's solid, as now.
  - **Its cable text is part of its label block,** dragged with its label (DR-16).

  **For whoever builds it.** Read at 0.8.20. `symbols.ts`, the screen (`id: "screen"`): `dashed`'s default, and the cable line drawn as a `note` outside the block (`block: true` puts it in). PT-20 is rewritten.

  **To look at once built.** A screen placed: dashed. Its label and cable dragged together.

- [x] **E68. The legs on an Incoming supply's arrows are field wires.** *Built: PR 225.* *Tweak. DR-31, DR-27, PT-21. From point 133. Build 0.8.20. Ruled 2 Dec 2026. Follows E47.*

  **What's wrong.** With the arrows drawn above the boundary, their legs are panel wires, coloured and numbered (`Screenshot 2026-12-02 200327.jpg`). E47 made the incoming cable a field wire *like any other*, and it was built as any other: field by *Kind*, or by being below the boundary. *Your ruling:* incoming legs are always field cables in a real panel, so that's the default; a drafter who wants one as a panel wire can set it.

  - **A wire on an Incoming supply's arrow is a field wire,** wherever it's drawn: dashed, unnumbered, no colour, the arrow's colour carried through it to the panel beyond (E43, E47).
  - ***Kind* set to *Panel wiring* makes it a panel wire,** as for any wire.

  **For whoever builds it.** Read at 0.8.20. `isFieldWire` (`wires.ts`): with no `seg.field`, an end on an Incoming supply (`symbol === "supply"`) makes it field, as an end on a part below the boundary does. Built with E65, which adds the boundary terminal's field side to the same test. CP-02 sh. 2's 2-7 and 2-8 and the other examples' incoming legs lose their numbers and colours on the drawing: their print pictures change there, and Renumber stops numbering them. DR-31 and PT-21 are rewritten.

  **To look at once built.** CP-02 sh. 2: the incoming legs dashed and unnumbered, brown and blue above the isolator. A leg set to *Panel wiring*: numbered and coloured again.

- [x] **E69. Export PDF uses the browser Ferrule is open in.** *Built: PR 227.* *Fix. ST (Export PDF). From point 136. Build 0.8.20. Ruled 2 Dec 2026.*

  **What's wrong.** *Export PDF* always made its PDF with Edge, whichever browser the app was open in, and on your PC Edge quits without printing (*msedge.exe … couldn't make the PDF: it stopped with code 0 without writing a file*). With `FERRULE_BROWSER` set to Helium it works. *Your ask:* export with whichever browser engine it's called from: open in Edge, use Edge; in Helium, Helium.

  - **Export makes its PDF with the browser the app is open in,** where Ferrule can find that browser on the PC.
  - **If that fails, it tries the other Chromium browsers it finds before giving up,** and the message names each one it tried.

  *My calls, not ruled:* what Ferrule can know and what it can't. The server makes the PDF by running a browser in the background, so it needs that browser's program on disk. From the page it can tell Edge from Chrome, but Helium, Brave and the rest say they're Chrome. Ferrule opens the app in the PC's **default browser**, so that's the one it's in: Ferrule takes the default browser from Windows (the program the PC opens web links with) and uses it when it's Chromium-based. So: `FERRULE_BROWSER` if it's set; then the default browser; then Edge if the page says it's Edge, Chrome if Chrome; then the rest of the list. A default browser that isn't Chromium-based (Firefox) is skipped, as it can't print this way.

  **For whoever builds it.** Read at 0.8.20. `src/server/pdf.ts`: `candidates()` is a fixed list, Edge first, and `run` tries only the first found. The default browser on Windows is the `ProgId` under `HKCU\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice` and that ProgId's `shell\open\command` (`reg query`, no new dependency); on Linux `xdg-settings get default-web-browser`. The page's user agent comes with the request (`/api/projects/:id/pdf`). `run` loops over the candidates until one writes the file. The order is tested as a list; the registry read is checked on Windows by you (CI's exe job only smoke-tests). The README and the Export PDF statement are rewritten.

  **To look at once built.** On your PC, the app open in Helium (your default): *Export PDF* works with `FERRULE_BROWSER` unset. Edge made the default again: it tries Edge, then the others, and says which it tried.

- [x] **E70. A kitchen-sink project, KS-01: the scenarios and edge cases, checked build to build.** *Built: PR 228.* *Missing. ST-10 (the examples), the fixtures. Raised and ruled 2 Dec 2026, for the second fix build.*

  **What's wrong.** Each fix build is tested by hand on the three examples and on scratch projects drawn for the day (`v0.8.20 qa_pics\*.ferrule`), and a case found once isn't kept. *Your ask:* a kitchen-sink file with the different scenarios and edge cases, so every build can be stress-tested against the same file; E65 and E66 among them.

  - **A fifth fixture, KS-01,** built like the others: its code in `src/bench/`, a build script in `scripts/`, its tests, and a benchmark doc listing what each sheet holds and what it should do.
  - **One theme a sheet, and each sheet says what to look for:** a Text note on the sheet, *What to check*, with the result expected (*the three lamps' feeds all run down*, *1-39 onto 0 V is 2*).
  - **Its tests hold every expected result,** so a build that changes one fails CI. Its Check findings are listed in the benchmark doc and pinned in a test, the deliberate ones included.
  - **On the project list's example line, after CP-02,** so it's added and opened in the built exe as they are (E17).

  *My calls, not ruled:* the sheets to start with, below; each later fix that's a case on a drawing adds its case to KS-01 in the PR that builds it; it's generic like the examples (no names, firms or parts).
  1. **Current, as Simulate draws it:** a transformer on its rails, its secondary breaker opened (E52); three lamps fed from a rail, drawn each way (E53); lamps lit through LT (E54); a return shared by several loads (E28); S1 and S2 drawn each way (E45); a plant's two contacts fed from one terminal, one made (E71).
  2. **No source, nothing live:** rails on a supply nothing feeds, a lamp on them, never lit, and CK-17 says so (E55).
  3. **Field wires and colour:** an Incoming supply's legs above the boundary (E68); a field link between two boundary terminals (E65); 24 V out to a field contact and back to a coil (E43); a plant's analogue output back (E43); a field wire's colour refused (E47).
  4. **Numbers:** the field link from the +V rail out on 1-38 and back on 1-39 onto 0 V: *1* and *2* (E66); a wire through plant, its own number either side.
  5. **Plant and module views:** a UIO module over two views with shared commons, channels unticked to nothing (E60); a second view empty (E61); the lines for other views (E51); a plant on three views.
  6. **Check:** an earth block with spare ways (E48); spare channels (E49); a to-review point confirmed by hand (E57); an unwired plant input (CK-21), a link end with no partner, kept as deliberate findings.
  7. **Text on the sheet:** each rated part with its rating dragged (E40); labels at 1.8 mm, one wrapped (E41); lamps with LT three units apart (E44); a stack of rails with names of different lengths (E39); a coil's contact table dragged (E42, E46); a cable screen (E67); a Wire sizes table with rows of its own (E38).

  **For whoever builds it.** The four fixtures are the pattern (`src/bench/cp02.ts` and `cp02.test.ts`, `scripts/build-cp02.ts`, `docs/benchmark-cp02.md`). The project list's examples are named in `src/server/main.ts` (E17). Built last in the build, once E52 to E69 are in, so its expected results are the fixed ones. The quality-of-life test: it adds a test project, and no data, file change, check or behaviour to the application. `CLAUDE.md`'s list of fixtures gains it.

  **To look at once built.** KS-01 added from the project list in the built exe; each sheet's note against what Simulate and Check show; its Check list against the benchmark doc.

- [x] **E71. Current runs only to a plant's terminals that carry it.** *Built: PR 217.* *Fix. SM-5. From point 137. Build 0.8.20. Raised 2 Dec 2026, decisive. Goes with E52 to E54.*

  **What's wrong.** A plant with two volt-free inputs fed from one terminal (4-29 linked on to 4-33): with the left one made, current runs from 4-29 into 1, out of 2 and into 4-30, as it should, but it's also drawn running from the link into 4-33, though the right-hand contact is open and nothing goes on to 4-34 (your screenshot, 2 Dec 2026).

  - **On a plant or module view, current is drawn only to a terminal that carries it.** A wire on the same feed to a terminal whose contact or load isn't passing current is a branch that goes nowhere, and shows none.
  - **A Through point's terminals still pass current on,** as a terminal strip's do (v0.7 E26).

  **For whoever builds it.** Read at 0.8.20. `flowOnPage` (`flow.ts`) treats every terminal of a part as one point on a wire (`vertex` is the element's id alone), right for a terminal strip or a tee but not for a plant view: there, 4-33's wire meets 4-29's at the view, and the view carries current, so the wire isn't pruned as a dead end. The fix: a view's terminals are each a point of their own, joined only where they're one point in the plant (a Through point's, `bridged()` in `symbols.ts`, collected by `compile` as `viewGroups`), and a terminal no flowing edge reaches has no role, so its branch is pruned. In `qa-116-118.patch`, with E52 to E54. SM-5 is rewritten.

  **To look at once built.** Your case rebuilt: each input made in turn, then both: only the made contact's feed and return run. CP-02 sh. 29 and CP-01 sh. 13 and 15 at rest: a valve's 24 V runs to its power terminal, not to its *Open* end switch (S1), which is open at rest. DB-01's Through point: as before.

- [x] **E72. Export PDF without the default-browser read, unless E69's proves flawless.** *Built: PR 229.* *Tweak. SC-10. From point 138. Build 0.8.33. Raised 3 Dec 2026; ruled 3 Dec 2026 after testing: E69 taken out whole. Follows E69.*

  **What's wrong.** E69 finds the PC's default browser to make the PDF with: on Windows it reads the registry (the https `UserChoice` and its open command), on Linux `xdg-settings`. *Your note:* it sounds too complicated for what it does. Export PDF is a simple function, and a browser that won't print isn't Ferrule's to work round at length. If it works flawlessly in testing it may stay; if not, it goes.

  - **If QA on 0.8.33 finds any fault in it, the default-browser read goes:** no registry or `xdg-settings` read, no list of browsers that aren't Chromium-based.
  - **What stays** is plain: `FERRULE_BROWSER` first; then Edge if the page says it's Edge, Chrome if it says Chrome; then the others found, each tried in turn until one writes the file, the message naming each one tried. A browser Ferrule can't find by itself (Helium) is named with `FERRULE_BROWSER`, as it was at 0.8.20.
  - **If it works without fault, E72 is dropped,** struck through with the reason.

  *My call, not ruled:* keep the loop and the page's family when the read goes. They're a few lines, read nothing from the PC, and are what stopped one failing browser ending the export. The alternative is back to 0.8.20 exactly (Edge first, the first found only). Say which at the ruling.

  **For whoever builds it.** Read at 0.8.33. `src/server/pdf.ts`: `defaultBrowser()`, `regValue()`, `programOf()` and `NOT_CHROMIUM` go; `candidates()` loses its `defaultBrowser` option; `browsersFor()` stops calling it. `v08x2step6.test.ts`'s default-browser and command-line cases go; the order and loop tests stay. SC-10, the README's two lines on Export PDF and the decisions table are rewritten.

  **To look at once built.** On your PC: the app in Edge, export works or names each browser tried; in Helium with `FERRULE_BROWSER` set to it, export works.

  *Ruled 3 Dec 2026, after testing 0.8.33:* it isn't flawless. With the app in Helium, export still went to Edge and failed (*msedge.exe … couldn't make the PDF: it stopped with code 0 without writing a file*). *Your ruling:* revert E69's code whole, back to 0.8.20's export: `FERRULE_BROWSER` if set, else Edge, then Chrome, the first found. The loop and the page's family go too, not only the default-browser read. A browser that won't print is outside Ferrule's remit, and isn't worked round in its code. `FERRULE_BROWSER` names Helium where Edge won't print. Built in PR 229, on its own, at your word.

- [x] **E73. Supplies joined through a field link: Check names the sheet the link is on.** *Built: PR 235.* *Fix. CK-53. From point 139. Build 0.8.33. Raised 3 Dec 2026, decisive. Follows E66.*

  **What's wrong.** KS-01: the link on sheet 4 joins S24 to S0V, and Check says *Sheet 2: Spare 24V S24 is joined to Spare 24V S0V*. Sheet 2 is only the first sheet with a wire on either supply. Its lamp is wired correctly, and one wire on S24 or S0V there is enough to take the finding there, with the lamp's own wire unconnected. Remove both and it says sheet 4. *Show* goes to the wrong sheet as well.

  - **A join of supplies names the sheet of the wire that makes it,** and *Show* picks that wire. That holds whether the join is a wire on two supplies' conductors at once or, since E66, a field link between them.

  **For whoever builds it.** Read at 0.8.33. `supplyJoins` (`supplies.ts`) finds the wires that make the join as the conductors on both supplies (`both`). Before E66 a field link merged S24 and S0V into one conductor, and that was it. Since E66 the link keeps them apart and joins them only through `netJoins`, so no conductor is on both. `both` comes back empty and the fallback, every conductor of the joined group, takes in every S24 and S0V wire in the project. `supplyJoinChecks` then reports the first sheet holding any of them. The fix: when `both` is empty, the wires that make the join are the field links (`isFieldLink`, `conductors.ts`) between the group's conductors, and the finding takes their sheet and ids. KS-01's snapshot moves from *Sheet 2:* to *Sheet 4:*, and the benchmark doc with it. CK-53 is rewritten.

  **To look at once built.** KS-01: *Sheet 4: Spare 24V S24 is joined to Spare 24V S0V*, *Show* on the link. A join by an ordinary wire, as before.

- [x] **E74. A wire into a terminal facing away from it doesn't run along a rail.** *Built: PR 251.* *Fix. DR-21. From point 140. Build 0.8.33. Raised 3 Dec 2026, decisive; how it's checked ruled 3 Dec 2026, without a stop.*

  **Held back from the third fix build, reworked in the fourth** (ruled 4 Dec 2026). Built in PR 238, which its gate held back: on CP-02 sh. 11 two rerouted wires ran through lamps' tags and 11-11 along the top of the terminal block, and on KS-01 sh. 1 two loops swung wide across the 0V rail (side by side in `v0.8.x3 E74\`). The rework, on PR 238 brought up to date: its repairs keep clear of every part's text, the wire's own parts' included; a repair that crosses a rail, adds crossings or runs much longer than the route it replaces is thrown out and the old route kept; and the gate is read sheet by sheet, so no sheet's count goes up. It merges into the fourth fix build so it's tested there.

  **What's wrong.** KS-01 sh. 3: 3-24 comes up from its boundary terminal to FLOW PROVEN's A1, which is on top of the coil. It runs all the way up to the 24V rail, along the rail over the coil, and down into A1 (your screenshots, 3 Dec 2026). Redrawn, it does the same. Moving the rail drags the wire's run with it. Moved low, the coil gets a short loop just above A1, as it should. The same has been on CP-01 sh. 10 all along: the healthy and override returns run up to the top rail and along it. On a printed sheet, a wire along a rail can't be told from the rail.

  - **A wire into a terminal that faces away from where it comes from turns just past the terminal's stub,** clear of the part's tag, label and contact table. It doesn't run along or turn on a rail or busbar it isn't wired to.

  **For whoever builds it.** Read at 0.8.33. `routePage` (`src/core/routing.ts`): each connector end is held to its terminal's direction (`dirFlags`, A1 *up*). The router only turns on lines that something gives it: an obstacle's edge, or another connector's end. Rails aren't obstacles (`NOT_OBSTACLES`), but the wires tapping them end on the rail's line. With nothing between the coil and the rail, the first line above A1 to turn on is the rail's, so the route goes up to it and along it. `repairRoutes` doesn't catch it, as it only judges a route against other wires and parts.

  *Two fixes tried on a scratch copy, neither good enough as it stands (my notes, not ruled):*
  1. **Rails as lines no route may run along or turn on** (in `repairRoutes`' judge). The case is fixed (3-24 turns at y 34). But the fallback routes it then picks ignore text, so CP-01 sh. 10's returns run through tags and contact table headers. 12 sheets moved.
  2. **A stub facing away from the other end may turn any way** (`ConnDirAll` at the stub). The router keeps avoiding text, the case is fixed, and CP-01 sh. 10's returns loop just above their coils. But 32 sheets move across the examples, mostly CP-02's alarm sheets. Some are tidier, some now cross a contact table's header.

  Either needs a judgement of the examples sheet by sheet, so it's a fix with print pictures before and after, and every moved sheet looked at. The second looks the better start. The KS-01 case goes in its tests.

  *Your ruling, 3 Dec 2026:* sheets that move are acceptable where the result is as intended, and the examples are regenerated if need be. Validate on one example first.

  **How it's built:**
  1. **A measure first.** A scan over every fixture's routes counts three faults: a run along, or a turn on, a rail or busbar the wire isn't wired to; a run through a part's tag, label, rating or contact table; a crossing of two wires. Run on 0.8.33, it gives the starting count and finds every case like 3-24, not only the ones seen.
  2. **The fix.** The second approach, with contact tables made obstacles for the router as tags already are, so loops above a coil keep off its table. `repairRoutes` also rejects a run along a rail it isn't wired to, and its fallback routes are judged against text and tables as well as parts.
  3. **Tests.** KS-01 sh. 3's case. Across all five fixtures, no wire along a rail it isn't wired to.
  4. **One example first: CP-01**, which carries the known case (sh. 10). Print every sheet before and after, rerun the scan, and look at every moved sheet.
  5. **Then the rest:** DB-01, CP-02, BMS-01 and KS-01, the same way, every moved sheet looked at.
  6. **No stop** (ruled 3 Dec 2026, for a build left running overnight, in place of the stop after CP-01): it merges only if, on every fixture, none of the scan's three counts goes up and every moved sheet looked at is as intended; otherwise its PR is left open and unmerged, said in §6 and the report, and the build carries on without it. Every moved sheet is saved side by side, before and after, in the folder (`v0.8.x3 E74\`) with the scan's counts, for your judgement on the build.

  **To look at once built.** KS-01 sh. 3: 3-24 turns just above A1. CP-01 sh. 10: no return along the top rail. Every moved sheet on the examples, side by side with 0.8.33.

- [x] **E75. Contacts are numbered as the relays, contactors and timers in the field are.** *Built: PR 239.* *Fix. DR-34, PT-1. From point 141. Build 0.8.33. Ruled 3 Dec 2026.*

  **What's wrong.** A normally open contact on a relay prints 13/14 (33/34 on pole 3), a normally closed one 21/22. That's the numbering of dedicated contacts, as on a contactor or an auxiliary block. The relays fitted in panels, on DIN-rail bases, in fan coils and the like, are almost always changeover, and their base has no 13 or 33. A changeover pole is n1 common, n2 normally closed, n4 normally open (a 4-pole plug-in relay's base, for one, is 11/12/14 to 41/42/44). Drawn with a normally open contact, a changeover relay's sheet names screws that aren't there. Ferrule's changeover contact already numbers n1/n2/n4. Only the normally open and normally closed contacts disagree with the part.

  *Your ruling:* whatever it changes to, it's consistent, and consistent with what's typically seen in the field, for relays, contactors and timers alike.

  - **On a relay (K):** every pole is numbered as a changeover. A normally open contact prints n1/n4 (11/14, 21/24…), a normally closed one n1/n2, and a changeover n1/n2/n4 as now. The symbol still shows which side is used.
  - **On a contactor (Q):** as now. Dedicated contacts: normally open n3/n4 (13/14), normally closed n1/n2 (21/22), and the main poles 1/2, 3/4, 5/6. A control relay built like a contactor, with dedicated 13/14 and 21/22, is drawn on a coil typed *Contactor*.
  - **On a timer (K):** a timer relay in the field is a changeover too. A timed changeover is n5/n6/n8 (15/16/18, 25/26/28), a timed normally open n5/n8, a timed normally closed n5/n6. An instantaneous contact on a timer is numbered as a relay's, n1/n2/n4. (At 0.8.33 a timed normally open prints 17/18: the dedicated scheme.)
  - **Poles are counted as now** (Renumber, DR-34). Only the second digit changes, by the coil's type.

  **For whoever builds it.** Read at 0.8.33. `symbols.ts`, the contact's `draw`: `contactTerms(["13", "14"] …)` for a normally open, `["21", "22"]` for a normally closed, and the timed marks (`15`/`16`, `17`/`18`, `15`/`16`/`18`) at the `timed` flag. The coil's type comes with the contact's texts as `timed` does today; it needs the coil's kind (relay, contactor or timer) the same way. *Corrected in the sweep, 3 Dec 2026:* the printed marks are apart from the terminal names wires land on. A timed contact already prints 17/18 on terminals named 13/14 (`contactTerms`' `names`). So the names stay as they are and only the marks change: no wire moves, the file doesn't change, and a project drawn before it opens with its relays' contacts marked anew. The marks are worked out in two places that must agree, the contact's `draw` (`symbols.ts`) and `contactMarks` (`xref.ts`, the contact table): they become one function, which the wire list reads too (E83). Every relay's contacts in the examples print new marks, so print pictures before and after, every moved sheet looked at; only text changes, nothing moves. Check's pole count (CK-55) is unchanged. DR-34 and PT-1 are rewritten, and a KS-01 sheet gains a relay, a contactor and a timer, each with a normally open, a normally closed and a changeover contact.

  **To look at once built.** A relay with a normally open, a normally closed and a changeover: 11/14, 21/22, 31/32/34. The same on a contactor: 13/14, 21/22, and its changeover as now. A timer: 15/18, 25/26, 35/36/38, and an instantaneous one 41/44. CP-02's alarm relays against a 4-pole changeover base's markings, and the wire list saying the same marks (E83).

- [x] **E76. A part's wires go with a terminal it no longer has.** *Built: PR 236.* *Fix. DR-65, PT. From point 142. Build 0.8.33. Raised 3 Dec 2026, decisive; ruled 3 Dec 2026: the wires go.*

  **What's wrong.** KS-01 sh. 1: SECONDARY, a two-pole breaker, set to one pole. Its terminals 3 and 4 go, but the wires on them stay, ending in mid-air (your screenshot, 3 Dec 2026). Reproduced: the two wires stay on terminals *3* and *4*, which the breaker no longer has. Check says nothing, Simulate ignores them, and the file saves and reopens with them.

  - **A change that takes a terminal off a part takes the wires on it with it.** That's poles on a breaker, isolator, fuse, push button or selector; a contact's kind; a lamp's test terminal; an isolator's auxiliaries; and the like. Unticking a plant view's terminal already works this way (DR-65). *Undo* puts both back.
  - **A wire already on a terminal that isn't there** (from a file saved before the fix) is dropped as the file is read, so none is left behind.

  *Ruled 3 Dec 2026:* the wires go, not the change refused. *My reasoning, as put to you:* drop the wires rather than refuse the change. The change is what the drafter asked for, it's the way a plant view's terminals already behave, and *Undo* reverses it. The alternative is to refuse while wires are on the terminals (*Pole 2 has wires on 3 and 4: delete them first*). The earth block is a case apart: since v0.6 E2 a wired terminal there is never dropped, the count kept up to it, and that stays.

  **For whoever builds it.** Read at 0.8.33. `updateElement` (`ops.ts`) changes params without looking at the part's terminals after. After a params change, the wires whose end is on that part and on a terminal `terminalPoint` no longer finds are deleted, then conductors refreshed: one place, for every part. `validate.ts` drops the same on reading. A test per kind of change, and the KS-01 breaker case. *From the sweep, 3 Dec 2026:* a plant or module view's terminals depend on its plant and its ticks, so the read-time check works them out with the project, not from the element alone; and as E75 keeps contacts' terminal names, it drops nothing from a relay's contacts.

  **To look at once built.** SECONDARY set to one pole: its wires on 3 and 4 gone; *Undo*: back. A lamp's *Lamp test terminal* unticked: its LT wire gone.

- [x] **E77. A lamp shows current only on the side that lights it: +V, LT or both.** *Built: PR 231.* *Fix. SM-5. From points 143 and 145. Build 0.8.33. Raised 3 Dec 2026, decisive. Follows E54.*

  **What's wrong.** CP-02 sh. 2 in Simulate, at rest: P2-30, P2-43 and P2-56 are lit through +V, and their LT wires show current running in from the LT rail, which is dead (black). Hold the lamp test and it runs as it should. Close FAI-01's healthy contact and it goes back to normal (your screenshots, 3 Dec 2026). Reproduced: at rest all three LT wires show current.

  - **A lamp's test terminal carries current only while it's live,** that is, while the lamp test is held (or whatever feeds LT is made). A lamp lit through +V shows nothing on its LT wire.
  - **And the other way round (point 145):** CP-02 sh. 11 with the lamp test held, the six lamps lit through LT alone. Current is also drawn on their +V wires, back through the contacts and selectors that feed them (EF-01's HAND-OFF-AUTO among them), which are dead. A lamp lit through LT shows nothing on its +V wire. Lit through both, both show current.

  **For whoever builds it.** Read at 0.8.33. E54 (`currentFlow`, `sim.ts`) adds a load from LT to −V whenever a lamp with LT is lit, however it's lit. With several lamps lit through +V, their LT-to-−V loads join the dead LT rail to 0 V through more than one path, and the flow finds a loop through them. Lit, a lamp adds a load from +V to −V too, however it's lit, and the same loop forms from the +V side when lamps are lit through LT. The fix, one rule for both sides: each side's load only while that side's conductor is live (`s.live`). Tried on a scratch copy: CP-02 sh. 2 at rest, no current on any LT wire; lamp test held, all three run. CP-02 sh. 11, lamp test held: LT wires and returns run, no +V wire does. KS-01 and the E52 to E54 and E71 tests pass, as far as this machine's 5 s limit lets the CP-02 ones finish. A KS-01 case: a lamp lit through +V beside one lit through LT.

  **To look at once built.** CP-02 sh. 2 at rest: no dashes on the LT wires; lamp test held: dashes on all three. CP-02 sh. 11, lamp test held: dashes on the LT wires and returns, none on the +V wires.

- [x] **E78. Current is drawn through a field link between panel terminals.** *Built: PR 233.* *Fix. SM-5. From point 144. Build 0.8.33. Raised 3 Dec 2026, decisive. Follows E66.*

  **What's wrong.** KS-01 sh. 3: 24V out on 3-11, linked below the boundary to 3-13, and on to LOOPED's +V. LOOPED is lit, but no current is drawn on the wire from the rail, the link, or the wire on to +V; only on its return (your screenshots, 3 Dec 2026). Reproduced.

  - **A field link between panel parts passes current on, as a link end does:** the wires either side of it show current when it carries any.

  **For whoever builds it.** Read at 0.8.33. A regression from E66. The link no longer joins the conductors either side of it; it joins them in `netJoins`, so Simulate's current runs through it (the lamp lights). But `flowOnPage` (`flow.ts`) draws each conductor's wires by the parts on them that carry current. The link's ends, 3-11 and 3-13, aren't such parts on either side, so both sides are pruned as dead ends. The fix: the ends of a field link (`isFieldLink`, `conductors.ts`) whose join carries current pass it on, as a link end does (`ends` in `flowOnPage`). Tried on a scratch copy: rail to 3-11, the link and 3-13 to +V all run, the right way. A KS-01 test on sh. 3.

  **To look at once built.** KS-01 sh. 3 at rest: dashes from the 24V rail through 3-11, along the link, and up into LOOPED's +V.

- [x] **E79. Current is drawn the right way round a ring of wires.** *Built: PR 233.* *Fix. SM-5. From point 144. Build 0.8.33. Raised 3 Dec 2026, decisive; how it's done ruled 3 Dec 2026, as tried. Follows E28, E53.*

  **What's wrong.** KS-01 sh. 3, with a tee off the wire to 3-11 straight to LOOPED's +V: the lamp is fed two ways, round a ring. Current is drawn running out of +V into the 3-13 wire, against the flow (your recording, 3 Dec 2026). Reproduced. It isn't E66's: with the link made a panel wire, so the whole ring is one wire, it's drawn the same way.

  - **Round a ring, every wire's current runs from the supply's side towards the load,** both ways round: down the tee into +V, and round through 3-11, the link and 3-13 into +V.

  **For whoever builds it.** Read at 0.8.33. `flowOnPage` sets each wire's direction by the order a search from where current comes in reaches its ends. Round a ring, the search reaches the load first by the short way, then carries on round from the load, so the far side of the ring points backwards. *Ruled 3 Dec 2026, as tried below:* set direction by each point's place between where current comes in and where it leaves. Take every wire as an equal resistance, give the supply's side 1 and the load's side 0, and solve once. Each wire runs from its higher end to its lower; a wire with both ends equal carries nothing and shows nothing. That settles rings, parallel feeds and a shared return the same way (E28 and E53's cases among them), rather than adding another rule to the search. It moves how Simulate draws current everywhere, so the four examples are checked in Simulate before and after. KS-01 tests: the ring both ways, and every case on sh. 1. *Tried on a scratch copy, 3 Dec 2026* (about 40 lines in `flow.ts`, in place of the search; kept as a patch outside the repo). As first suggested, with the loads held at a level, a shared return broke: two loads' returns sat level and the wire between them showed nothing (E28's test). Done as it works in a circuit, it holds: **current is fed in where it comes in and taken out where it leaves, every wire an equal resistance, and each point's level solved once.** A link end carrying current to another sheet is where it leaves on a feed and where it arrives on a return. Results: the ring on KS-01 sh. 3 runs both ways into +V; the whole suite passes (853), E28's and E53's cases among them; and every example, at rest and with each of its switches, buttons and outputs worked in turn (257 states, 19,771 wire-states with current), draws every wire the same way but one. That one is CP-01 sh. 8's 0 V link with the 16 A breaker open: the search turned it round, out to the other sheets; the solve keeps it coming back, as at rest. A wire whose ends come out level, as a bridge across the middle of a balanced ring would, shows no current, which is what it carries. *From the sweep, 3 Dec 2026:* built with E78, after E77 and E81 have set the loads (they change what current there is; this changes which way it's drawn). If the solve takes a field link as a join like any other, E78's rule for its ends may not be needed; E78's test stands either way.

  **To look at once built.** The tee above: both ways round into +V. KS-01 sh. 1: as before.

- [x] **E80. A fused or switched terminal can be opened in Simulate, as a fuse or switch can.** *Built: PR 234.* *Tweak. SM-1, SM-4, PT-9. From point 146. Build 0.8.33. Raised 3 Dec 2026; ruled 3 Dec 2026: into the third fix build, Simulate parting the sides itself, (a).*

  **What's wrong.** *Your remark:* a fused terminal, a knife disconnect terminal or a switched fuse terminal can't be opened in Simulate, as a fuse, breaker or switch can (SM-1 to SM-4). Opening one is how a panel is fault-found: pull the fuse or open the knife and see what drops.

  - **Clicking a *Fuse*, *Disconnect (knife)* or *Switched fuse* terminal in Simulate opens it,** and clicking again closes it, as a fuse is blown and put back (SM-4). It's outlined in orange as other operable things are, and *Reset* closes them all. A plain or earth terminal can't be opened.
  - **Everything past it drops,** on every sheet, as it would past a fuse.
  - **Drawn open while it's open,** as a blown fuse is drawn broken (SM-4).
  - **Its open state is Simulate's only:** nothing is saved in the file, and nothing changes in Draft or in print.

  **What it needs.** Today a terminal's two sides are one conductor (`bridged`, `symbols.ts`), and Simulate has one node a conductor (`sim.ts`): there's nothing between the sides to open.

  - ***How the sides are parted: (a), ruled 3 Dec 2026.*** *Rewritten 3 Dec 2026, on your question (why should opening one change a wire number?):* it shouldn't. Opening a terminal is something done in Simulate; the drawing, its numbers and Check have no reason to change. My first reading split the terminal's sides into two conductors everywhere, because Simulate works on conductors, and the numbers moved only as a side effect of that.
    - **(a) Simulate parts them itself** (my suggestion now). The drawing keeps one conductor through the terminal, numbered as now. When Simulate is compiled, a conductor with an openable terminal on it is split there into two nodes, joined by a link that opens; the wires either side are drawn live or dead by the node they're on. Nothing changes in numbering, Check, the prints or the file. It touches Simulate only (`compile` in `sim.ts`, and `flow.ts` and the live drawing, which read a wire's conductor as its node today): contained, if a little more work than (b).
    - **(b) Two conductors everywhere** (tried in the sweep, 3 Dec 2026, on CP-01 and CP-02). The rules there are give: a side on a supply keeps the supply's tag (NU-7), the other side takes the terminal's number (NU-5). 18 wires renumber on each, nearly all field wires, and Check warns *Wire number … is on 2 wires* at every such terminal (16 on CP-01, 18 on CP-02) until it's taught that an openable terminal's two sides share its number. A drawing change for a Simulate feature: not recommended.
  - ***When: the third fix build,*** ruled 3 Dec 2026 (*prep everything into the next QA build*), as E22 was brought in.

  **For whoever builds it.** As ruled above. For (a): in `compile`, each conductor holding an openable terminal is parted into the pieces its wires make with that terminal's 1–2 bridge left out, each piece a node of its own, and the terminal adds a link between them with a toggle input, as `case "fuse"` does (labelled *Terminal (click to open)*). `flowOnPage` and the live drawing take a wire's node from that map, not its conductor. Numbering, Check and the network are untouched; the examples' numbers and Check findings are compared before and after to prove it. *Sized 3 Dec 2026:* one PR, middling. (1) The grouping `refreshConductors` does (wires, bridges, link pairs) is taken out into one function both it and Simulate call, Simulate's with the openable terminals left unbridged, so there's one place that says what's joined. (2) `compile` makes a node of each piece: a conductor with no openable terminal keeps its id as its node, so a project without one compiles exactly as now; a split one's pieces get ids of their own, and the circuit carries each wire's node. (3) What reads a wire's conductor as its node reads its node instead: `flow.ts`, the live wires on the sheet (`Canvas.svelte`, `Sheet.svelte`) and a part's live test beside them. (4) The terminal drawn open while open, as a fuse is drawn blown. The risk is in (3): with every terminal closed, CP-01 and CP-02 (which have them) must draw current exactly as before, so their Simulate is compared at rest and with things operated. Built after E78 and E79, which rework `flow.ts` too. KS-01 gains a case on sh. 1: a fused terminal on a lamp's feed, opened, and the lamp drops.

  **To look at once built.** CP-01's fan enable: open a disconnect terminal and the fan's run input drops. CP-02 sh. 29: open a valve's fused terminal and its 24 V goes. The examples' numbers past each, as ruled.

- [x] **E81. Current is drawn on every phase of a three-phase load.** *Built: PR 231.* *Fix. SM-5, SM-20. From point 147. Build 0.8.33. Raised 3 Dec 2026, decisive.*

  **What's wrong.** DB-01's *Way 1: toilet AHU, metered* at rest: L1 runs through the breaker, the meter and the terminals into the AHU, but L2 and L3 are live and still, all the way down (your screenshot, 3 Dec 2026). Reproduced at 0.8.34: 11-9 runs, 11-11 and 11-12 don't.

  - **A *Power input* with several Line terminals draws current on each of them,** back through its Neutral: L1, L2 and L3 all run into the AHU, and N back.
  - **Whether it's powered is read as now,** from its first Line against Neutral: nothing changes in what it does in Simulate, only what's drawn.

  **For whoever builds it.** Read at 0.8.33. `signalPins` (`points.ts`) takes the first pin with the *Line* role, and `compile` (`sim.ts`) adds one load, Line to Neutral, so the other phases carry nothing. Tried on a scratch copy: for a *Power input*, each further *Line* pin adds a load of its own against the same return (its key the point's with the pin after it). Way 1 then runs on all three phases and N, and every test passes. Also check, as read: a three-phase input with no Neutral (L1, L2, L3 and Earth) finds no return, so it has no load at all and never shows powered; if so, its lines load against each other, and it's said in §6. A KS-01 case on sh. 1: a three-phase load, all three phases running.

  **To look at once built.** DB-01 way 1: L1, L2 and L3 run through the breaker, the meter and the terminals, N back. DB-01's other ways and the other examples in Simulate: as before.

- [x] **E82. An Incoming supply's legs are field wires only when set by hand: E68's legs reverted.** *Built: PR 237.* *Tweak. DR-30, DR-31, NU-7, PT-21. From point 148. Build 0.8.33. Raised 3 Dec 2026; ruled 3 Dec 2026: (c), reverted. Follows E68.*

  **What's seen.** An Incoming supply's Line and Neutral land on one transformer's P1 and P2, and two wires loop on from there to a second transformer's P1 and P2. The legs from the arrows are dashed, as E68 made them; the loops are solid, numbered and coloured (your screenshot, 3 Dec 2026). *Your remark:* they're out of the incoming supply and aren't marked as field cables. If it isn't a simple fix, the incoming legs go back to being ordinary wires, *Kind* set by hand, for consistency and reliability.

  **Why it's so.** A wire is a field wire when one of its ends is in the field (`fieldEnd`, `wires.ts`): on a part outside the boundary, on an Incoming supply's arrow (E68), or on a boundary terminal's field side (E65). The loops' ends are both on transformers, inside the panel, so they're panel wiring. That's how it's wired in the real panel too: the incoming cable ends at the first thing it lands on, and a jumper from there to the next transformer is a panel wire, numbered and in the panel's colours. So it's working as E68 was ruled, not a slip.

  **Ruled 3 Dec 2026: (c).** *Your ruling:* revert E68, and make a leg a field wire by hand only, with *Kind*. Rather than a rule that's right for the arrow's own wire and leaves a loop on the same supply looking otherwise, the drafter says which wires are cable. Left as options: (a) leave it, and (b) field until the first switching part (it depends on what's on the wire, so moving a part changes it).

  - **A wire on an Incoming supply's arrow is an ordinary panel wire,** numbered and coloured as any panel wire is, as in 0.8.20, unless its *Kind* is set to *Field*.
  - **Only E68's arrow clause goes.** A wire to a part outside the boundary and a wire on a boundary terminal's field side (E65) are still field wires by themselves; *Kind* still overrides any wire either way.
  - **The examples keep their dashed incoming legs:** each leg is set to *Field* by hand in its build script, as a drafter would, so their prints don't move. *(My call, noted in §6 when built: the examples show the way it's meant to be drawn.)*

  **For whoever builds it.** The `el.symbol === "supply"` clause comes out of `fieldEnd` (`wires.ts`), and E68's colour handling of a field leg goes with it (a leg is coloured from its arrow as in 0.8.20); E68 was built with E65 in PR 225 (step 5a), so take out only what's E68's from that PR's diff, E65's boundary terminals staying; that includes the reading that drops a field leg's colour from an older file. The four examples' builds set `field: true` on their incoming legs; KS-01 sh. 1's legs too, and its tests and sh. 3's *What to check* say the legs are field by hand. The specification's statements E68 changed go back to 0.8.20's wording, with *set by hand* said. A wire's *Kind* is unchanged. Print pictures of the five fixtures before and after: nothing moves.

  **To look at once built.** A new Incoming supply's legs: solid, numbered, coloured from the arrow. *Kind* to *Field*: dashed, unnumbered, uncoloured. The examples' legs: dashed as before. Your transformer loops: solid, as now.

- [x] **E83. The wire list names a contact's terminal by its printed mark.** *Built: PR 239.* *Fix. SC (wire list), DR-34. From point 149. Build 0.8.33. Found in the sweep, 3 Dec 2026, decisive. Goes with E75.*

  **What's wrong.** The wire list names a contact's end by its terminal's name, which is pole 1's: CP-02's K2-37 is drawn 23/24, but the wire list says *K2-37:13* and *K2-37:14*. A timed contact drawn 17/18 is listed as 13/14 the same way. 108 contact ends on CP-02 are listed with numbers the sheet doesn't show. Found reading E75 against the code; there since poles were numbered.

  - **Wherever a contact's terminal is named in words** (the wire list, the terminal plans, a Check finding), it's named by the mark printed beside it on the sheet.

  **For whoever builds it.** Read at 0.8.34. `endName` (`schedules.ts`) prints `printedPin(term)`, the terminal's name. With E75's one function for a contact's marks, `endName` reads the mark for the terminal it's on. Look for other places that print a terminal name (`printedPin` and the like) and check each for contacts. Built in the same PR as E75, so the marks change once.

  **To look at once built.** CP-02's wire list: K2-37's ends read *23* and *24*. A timed contact: *15*/*18* after E75.

- [x] **E84. Editing doesn't hitch: Check works off to one side, and the drawing finds its parts by an index.** *Built: PR 240.* *Fix. CK-56, SC (the whole of Check). From point 152. Build 0.8.33. Raised 3 Dec 2026, decisive.*

  **What's wrong.** *Your remark:* some performance hitching since the last update; perhaps a background routine or checker adding load. Measured on 0.8.20 and 0.8.34, each example timed alike: **nothing got measurably slower between the two builds** (Check, conductors, routing and Simulate all within a few milliseconds). What you're feeling is what's always been there, and it grows with a project:
  - **Check runs on its own 0.7 s after editing pauses** (CK-56, for the Check button's count), on the same thread as the drawing, and nothing can be drawn or clicked while it runs: about 280 ms on CP-02 and 140 ms on CP-01. Stop for a moment, start again, and the next click lands in that gap. It's the likeliest hitch.
  - **Two-thirds of that is one lookup:** finding which supply a wire is on (`supplyOf`, `conductors.ts`) searches every sheet's parts for each terminal, and it's asked thousands of times (by the label-overlap check, among others, through each part's texts). Given an index of parts by id, CP-02's Check drops from 280 ms to 130 ms and CP-01's from 140 ms to 90 ms (tried on a scratch copy).
  - **Every edit** copies the whole project, reroutes the sheet, works out conductors, and redraws: about 100 ms on CP-02's busiest sheet, of which working out each part's texts and shape is up to 40 ms, the same lookup among it.

  - **Check runs in the background,** off the drawing's thread, so it never holds up a click or a drag; the button's count and the Checks window update when it's done, as now.
  - **Parts are found by an index,** not by searching every sheet, wherever that's done on every edit or every check (`supplyOf` first, then the others a profile shows).

  **For whoever builds it.** Read at 0.8.34. `scheduleCheck` and `runCheck` (`editor.svelte.ts`) run `checkProject` on a snapshot of the project: it can go to a Web Worker as it stands, posting the snapshot and taking the findings back (the newest result wins; one still running when another edit lands is dropped). The index: a map of element by id, built once per project object, for `supplyOf` and the like; an edit works on a fresh copy, so a map kept per copy can't go stale within a check. Profile CP-02's Check and an edit before and after (the profile here: `supplyOf` 34% of Check alone, `find` 18%). Nothing changes in what Check finds or what's drawn: the examples' findings and print pictures before and after are the same. *If you've a project or an action where the hitch is worst, say:* it's measured there too.

  **To look at once built.** CP-02: draw a few wires with short pauses between; no stall after the pause. The Check count still updates.

- [x] **E85. A common shared by channels on different views is drawn once, on one view.** *Built: PR 241.* *Fix. DR-65, PT (plant views), CK-9. From point 153. Build 0.8.33. Raised 3 Dec 2026; ruled 3 Dec 2026: one terminal, drawn once, no drawn reference. Follows E60, E24, E51.*

  **What's wrong.** KS-01 sh. 5, the UIO: IO3 and IO4 share one common, C (5). On the left view IO3 is unticked and IO4 kept, so C stays there with IO4, as E60 has it. Two faults (your screenshots, 3 Dec 2026):
  - **C is drawn under IO3's heading,** though IO3 isn't shown on that view.
  - **IO3 can't be ticked on the other view:** *Terminal C (5) is shown on 5-6: untick it there first* (E24). Channels sharing a common can't be split across views at all.

  *Your concern, 3 Dec 2026:* drawing the common on both views could let it be wired from several places and counted as having three conductors in it, which Verify would trip over. A terminal is one screw: it has to be drawn once.

  *Ruled 3 Dec 2026:* one terminal, drawn once, wired only where it's drawn. No reference is drawn on the other views: the common isn't wired from there, and the view's break at its edge already says the module goes on elsewhere.
  - **A shared common is drawn on one view only: its home,** the first view (by sheet, then place) that shows a channel relying on it. That's the only place it can be wired.
  - **So IO3 can be ticked on the other view:** its own terminal is drawn there, and its common stays where it is.
  - **Where it is is said in the view's Properties:** E51's *elsewhere* line names it with the channels (*On 5-6: IO1, IO2, IO4, C (5)*), with *Go to*.
  - **The heading goes with the channel that's shown:** on the left view C (5) sits under IO4's heading, with IO6.
  - **If the home view stops showing every channel that relies on the common,** it moves to the next view that shows one; wires on it at the old home go, as an unticked terminal's do (DR-65), and *Undo* brings them back.
  - **Check is unchanged:** a terminal still can't be shown twice (CK-9).
  - *A printed pointer to the common* (*C 5 → 5-6*) was weighed and left out: one terminal and the Properties line cover it, and it's one more thing on the sheet. If a split group reads incomplete on a printed sheet in use, it's a later entry.

  **For whoever builds it.** Read at 0.8.34. `channelShown`, `tickChannel` and `ownPins` (`modules.ts`) decide a channel's terminals; E24's refusal is `ops.ts` (*untick it there first*), and CK-9's *shown on more than one sheet* `checks.ts`. The home is worked out, not stored: the first view showing a channel that uses the common. The view's layout (`viewLayout`, `drawView`, `symbols.ts`) leaves a common out of every view but its home, and puts it under the heading of a channel shown; `elsewhereByView` (E51) adds it to its line. Plant and modules share the code. Tests: KS-01 sh. 5's case (IO3 ticked on the right view, IO4 on the left), the home moving, CK-9 quiet. A KS-01 case on sh. 5.

  **To look at once built.** KS-01 sh. 5: IO3 ticked on the right view, its C staying on the left under IO4's heading; the right view's Properties line names C (5). CP-02 sh. 16's A16-7 split the same way.

- [x] **E86. Check says when a plant or module view shows no terminals.** *Built: PR 241.* *Fix. CK. From point 154. Build 0.8.33. Raised 3 Dec 2026; ruled 3 Dec 2026: an info line. Follows E61.*

  **What's wrong.** Since E61 a further view starts with nothing ticked, so a view can be left on a sheet showing nothing: KS-01 sh. 5's second DI view. Check says nothing about it (*your note:* no check states that there are no terminals on this module view).

  - **An info line:** *Sheet 5: A5-6A's view shows no terminals: tick its channels, or delete it*, with *Show*. Info, so *Hide info* hides it and the Check button's count doesn't include it (E49, CK-56). Plant and module views alike.

  **For whoever builds it.** One more line in Check's view pass (`checks.ts`, beside CK-9), by `params.show` being empty. KS-01's pinned findings gain it (sh. 5's DI view), and `docs/benchmark-ks01.md` with them; E61's KS-01 test, *no Check finding*, means no *shown on more than one sheet*, and stays. A new CK ID at the end of its section.

  **To look at once built.** KS-01's Check: the info line for sh. 5's empty DI view; *Show* goes to it.

- [x] **E87. A cable screen's cable text is a block of its own, dragged by itself, as a rating is.** *Built: PR 242.* *Tweak. PT-20. From point 155. Build 0.8.33. Raised 3 Dec 2026, decisive. Turns round E67's second half.*

  **What's wrong.** E67 put a screen's cable text into its label block, so it drags with the label. *Your remark, testing it:* it was better apart, as a transformer's label and its rating are (E40).

  - **The cable text is a block of its own,** beside the label block, dragged by itself and boxed when the screen's selected, as a rating is. Where it isn't dragged, it sits where it does now, under the label.
  - **E67's dashed default stays.**

  **For whoever builds it.** Read at 0.8.34. The screen's `draw` (`symbols.ts`, *Cable screen*) marks the cable text `block: true`: it becomes the screen's rating block instead, so the one piece of code for ratings (`ratingAt`, `ratingBlockRect`, the label drag) moves it. Nothing new in the file. Print pictures: nothing moves. E67's test turns round; KS-01 sh. 7's screen has its cable dragged.

  **To look at once built.** A screen with a label and a cable: drag each by itself. Save, reopen, print.

- [x] **E88. Plant is drawn once, on one view with all its terminals; only modules split.** *Built: PR 247.* *Fix. DE-72, DR-65, DR-75, DR-91. Raised and ruled 4 Dec 2026, reading site drawings against build 0.8.48. Changes E24, E51 and E85 for plant; modules as they are.*

  **What's wrong.** *Your ruling:* splitting plant across pages is bad practice. Too often you think you have everything for a piece of plant and then find part of it tucked on another page. A plant's terminals always fit on one view: even a drive with run, status, fault and speed, or plant with eight points, fits across a sheet of 75 columns, and very large kit talks over comms. Plant with more than will fit is split into two plant items by name (*Chiller 1 controls*, *Chiller 1 alarms*), where the split is plain in Design. Modules must still split: a 16-channel module doesn't fit a sheet and still reach all its plant.

  - **A plant item has one view.** *Place another view* is offered for modules only, wherever it's offered today (Design, To draw, the Plant list). A plant view copied or duplicated while its plant is still drawn isn't placed, with a line saying plant is drawn once; cut and pasted, it moves.
  - **A plant view shows every terminal of its plant.** There's no *Terminals shown on this sheet* list for plant, no line for its other views, and no bracket after its tag. Its only break is *power by others* (E89).
  - **Nothing is kept for an older file with plant on two views:** the file format moves on with E92 (ruled 4 Dec 2026, files before release are test files), so such a file doesn't open, and Ferrule never makes one. No Check finding is needed.
  - **Modules are as they are:** channels ticked view by view, the split edge, the bracket after the tag and the lines in Properties (E24, E51), and a shared common drawn once on its home (E85).

  **For whoever builds it.** Read at 0.8.48. *Place another view* (`DesignView.svelte`, `Props.svelte`, To draw) and `placePlantView` (`ops.ts`); paste and duplicate (`ops.ts`, ~409, which empties a pasted view's ticks). `syncPlantViews` gives a plant view every terminal; `setPlantViewTerminals` and `placeCommons` (E85) then serve modules only, though they stay one piece of code. *Integration check, 4 Dec 2026:* To draw's *Another view of it, showing chosen terminals* button (`ToDrawView.svelte`) goes for plant; Claude's place-view tool (`mcp-tools.ts`) takes no terminals for plant; Check's *Plant … terminal … not shown on any sheet* can no longer fire for plant, and E86's line no longer for a plant view. **The examples:** KS-01 sh. 5's fan is on three views and becomes one, its note reworded; CP-02 has plant split over two views (E24's case) that becomes one; check every build script for a second view of plant. The tests for E24, E51 and E85 on plant turn round or go.

  **To look at once built.** A plant drawn: *Place another view* isn't offered; `Ctrl+D` on its view says why. KS-01's fan: one view. Cut and paste a plant view: it moves.

- [x] **E89. A view's terminals face any sides again, and a break goes only on an edge with no terminals.** *Built: PR 249.* *Tweak. DR-69, DR-65. Raised and ruled 4 Dec 2026, reading site drawings. Turns round E25.*

  **What's wrong.** E25 allowed a view's groups only one side, or two opposite sides, because the breaks sit at the left and right ends of a top or bottom view (the top and bottom of a side one) whatever its sides, so where two sides meet at a corner a break lands on an edge with terminals. Real drawings use corner layouts: an energy meter with its comms on top and its current transformers at the right.

  - **A group's *Terminals on* offers all four sides again,** in any mix, and a file with sides that meet is read as drawn.
  - **A break is drawn only on an edge with no terminals.**
  - **Plant's only break is *power by others*** (E88). It goes on a free edge: of two or more, the one where the row of terminals starts. **With no free edge, *POWER BY OTHERS* is a label of its own,** dragged by itself as a rating is, and *Label back to its place* puts it back.
  - **A module's split edge is at the ends of its row of terminals,** as now: on a corner layout those ends fall on the free edges. An end that falls on an edge with terminals has no break, and with no free edge there's none; the bracket after the module's tag always says where the rest is (DR-91).
  - *Integration check, 4 Dec 2026:* **a plant's mark** (DE-16) starts at the middle of the edge opposite the view's own side, which may now have terminals: it starts on a free edge instead (the opposite edge if free, else the first free edge going round), and with none, where it does today, to be slid round by hand. The tag and description stay as placed today and are moved by hand where they land on wires (as v0.7 ruled).

  **For whoever builds it.** Read at 0.8.48. The view's box in `symbols.ts` (~3915): the breaks are placed by `rowAcross`, on the left and right or the top and bottom, whatever the sides. The sides offered in Properties' *Groups* table (`Props.svelte`) and `ops.ts`; `validate.ts` reads a group on a side that meets the view's as on the view's side, which goes. E25's tests turn round. Print pictures: nothing moves on the examples, which have no corner layouts, but what E88 changes.

  **To look at once built.** A plant with groups on the top and right and power by others: its break on the left. The same with groups on all four sides: the words on their own, dragged. A split module with a corner layout: its breaks on the free edges.

- [x] **E90. A field wire prints a colour set on it by hand; by default it has none.** *Built: PR 246.* *Tweak. DR-23, DR-25, DR-27, DR-33. Raised and ruled 4 Dec 2026. Turns round E47.*

  **What's wrong.** E47 took colour away from field wires altogether. *Your remark:* drawing heat meters on a page with the network cables between them, those cables are field cables, but you'd give their cores colours, to keep to a standard for RS485 cores (*Bu/Wh*, *Wh/Bu*).

  - **A field wire takes no colour by itself, and prints none,** as now: none from a rail, block, arrow or another leg. The panel's colour still passes through it (E43).
  - **Its *Core colour* and *Stripe* can be set by hand again,** and a colour set prints on its label (`Bu/Wh`) and shows in Colour check. Set back to none, it has none.
  - **E47's other rules go with it:** a colour set by hand isn't taken off when *Kind* is set to *Field wire*, nor when a file is read (ruled 4 Dec 2026: it can always be cleared by hand).
  - Its number prints as now: only with *Show number*.

  **For whoever builds it.** Read at 0.8.48. E47's changes: the greyed pickers (`ColourSelect.svelte` in `Props.svelte`), the refusal in the change that sets a leg's colour, the drop in `validate.ts`, and in `legcolours.ts` a field leg's own colour (set by hand) used, still taking nothing from what it's joined to. KS-01: a field cable between two devices with its cores coloured by hand.

  **To look at once built.** Two devices below the boundary joined by a field wire, *Core colour* Bu, *Stripe* Wh: it prints *Bu/Wh*. A field wire off a coloured rail: no colour.

- [x] **E92. A colour set by hand is never overridden; a wire's colour reads *Auto* until one is.** *Built: PR 245.* *Tweak. DR-23, DR-27, DR-28, DR-33. Raised and ruled 4 Dec 2026. Goes with E90; settles E82's refill.*

  **What's wrong.** A leg's colour is filled in when it's drawn (DR-27) and written onto the leg, just as one picked by hand is, so nothing knows which was chosen. That's why E47 stripped colour off a wire set to *Field*, and why setting a wire back to *Panel wiring* refills its colour (E82): neither can tell a colour you chose from one it was given. *Your ruling:* a colour set by hand is never overridden by anything automatic, either way; a colour not set by hand just follows its rules.

  - **A leg's colour is *Auto* or set by hand.** *Auto* follows DR-27 (what it's joined to: a rail, block, arrow or another leg) and changes when they do; on a field wire, *Auto* is no colour (E90).
  - **The colour list starts with *Auto*,** showing what it gives (*Auto · Rd*, *Auto · none*). Picking a colour sets it by hand; picking *Auto* gives it back.
  - **Nothing automatic changes a colour set by hand:** a new wire drawn to it, its *Kind* changed, the rail's or supply's colour changed, a file read. E82's refill becomes *Auto* doing its job.
  - **DR-28's question** (*Change the 6 connected wires that are Og as well?*) asks only about legs set by hand: *Auto* legs follow by themselves.
  - **The file format moves on** (ruled 4 Dec 2026): a project from 0.8.48 doesn't open, as files before release are test files only. The examples and KS-01 are rebuilt.

  **For whoever builds it.** Read at 0.8.48. Colours are written by `fillColours` (`legcolours.ts`) and set by `setWireKind` (`ops.ts`, the E68/E82 refill) and the colour change behind DR-28; the list is `ColourSelect.svelte`. *Integration check, 4 Dec 2026:* `seg.colour` is read in 19 files (labels, schedules, Colour check, markers, Simulate's panel, the GA layer, Claude's tools), so **the leg keeps its colour as now, and gains a flag saying it was set by hand;** an *Auto* leg's colour is refilled by `fillColours` whenever what it's joined to changes, so every reader is unchanged. Claude's `set_wire` tool (`mcp-tools.ts`) setting a colour sets it by hand; giving none gives *Auto* back. `FORMAT_VERSION` moves on and the example scripts are rerun; nothing reads an older file. E90 is built on this.

  **To look at once built.** A wire off a red rail: *Auto · Rd*. Change the rail to orange: the wire follows. Pick blue on it, then change the rail back: it stays blue. Set it to *Field*: blue kept and printed; *Auto*: none. A 0.8.48 project: refused, naming the Ferrule it needs.

- [x] **E93. KS-01: a selector's wire numbered from the column of the terminal it's fed from.** *Built: PR 253.* *Test case. NU-6. Raised 4 Dec 2026, flagged after E34 and not seen as an issue.*

  **What it's for.** E34 numbers a wire from the column of the terminal it's fed from, not the column of its part's tag. For most parts they're the same column (*F2-7* feeds *2-7*), but a selector or switch whose poles stand in different columns can give a number a column off its tag: on CP-02, S8-19A's terminal 12 feeds *8-18A*. *Your ruling:* not an issue, kept as it is, and put on KS-01 to judge in testing.

  - **KS-01 gains the case:** a selector whose pole in a column next to its tag's feeds a wire on to a coil, its number from the pole's column; the note says so, and the case is in KS-01's tests and benchmark.
  - **Nothing else changes.**

  **To look at once built.** KS-01: the selector's wire number against its tag. Judge whether it reads right.

- [x] **E94. A module view shows a number of channels, in sequence after those already drawn; nothing else.** *Built: PR 248.* *Fix. DR-65, DR-75, DE-72. Raised and ruled 4 Dec 2026. Changes E24, E51, E60 and E85 for modules; goes with E88.*

  **What's wrong.** A module's views take any channels ticked one by one (E60), so a view can leave a channel out of the middle, and its title, a run from first to last (*IO3–8*), then says a channel is there that isn't. *Your ruling:* that freedom only makes trouble; there's no reason to leave out a channel in sequence. A module is split for one reason: a 16-way module fits a sheet, but its plant doesn't, so a view carries, say, six or eight channels and their plant, and the next view the next ones.

  - **One setting on a module view: *Channels*, how many it shows,** picked from a list in Properties. There's no list of channels to tick, and no *From* or *To*.
  - **A view placed starts blank** (as E61 has it, with E86's line in Check), and picking a number gives it that many channels in sequence, **starting at the first channel no other view has drawn.** A 16-way module: the first view set to 6 shows IO1–IO6; the next view placed, set to 6, shows IO7–IO12; one more, set to 4, IO13–IO16.
  - **The list offers no more than are free:** from the view's first channel to the next view's, or to the module's end. A view keeps its first channel when its number changes, so a view after it never moves and its wires stay put.
  - **Every channel in a view's run is drawn,** spares too. **To draw** says what's not drawn yet (*IO13–IO16 not drawn*), and *Place another view* is there to draw it.
  - **The title's run is always true,** and Properties' line for the other views reads the same way (*On 5-6: IO1–IO6*).
  - **A common shared by channels either side of a split** is drawn once, on the view with the first channel that uses it (E85, as built), and named on the other view's line (*C (5)*).
  - **The split edge stays** on each end of a run that leaves channels out (E89), and the bracket after the tag says where the rest is.

  **For whoever builds it.** Read at 0.8.48. A module view holds its first channel and its count, its terminals (`params.show`) worked out from them; `tickChannel`, the channel list in `Props.svelte` and E24's refusal go for modules, as E88 takes plant's list; `channelItems` and `placeCommons` (E85) work on runs. To draw lists what's not drawn (`ToDrawView.svelte`: its *tick the channels each view shows* button text goes). *Integration check, 4 Dec 2026:* **a module's pattern or channel count changed** (`controllers.ts`, the two places that keep a view *showing every pin*) shortens a run that would pass the module's end, and keeps runs from overlapping; **Claude's place-view tool** (`mcp-tools.ts`, *showing some of its terminals*) takes a count for a module; **Check's *terminal … not shown on any sheet*** stays for a module part drawn (To draw says the same, as it does today); **E86's line** reads *Sheet 5: A5-6A's view shows no channels: set its Channels, or delete it* (my call: there's nothing to tick). The file format moves on again (a view now holds its first channel and a count). **KS-01 sh. 5:** the UIO's views become 3 and 5 channels (IO1–IO3, IO4–IO8), so IO3 and IO4's common C (5) crosses the split and is drawn once, on the first; the note says so. CP-02's split modules rebuilt as counts.

  **To look at once built.** A 16-way module placed: blank. *Channels* 6: IO1–IO6; To draw shows IO7–IO16; *Place another view*, 6: IO7–IO12. The first view's list offers no more than 6. KS-01 sh. 5: C (5) on the first view only, named on the second's line.

- [x] **E95. In-line parts are 4 units from terminal to terminal, not 6.** *Built: PR 250.* *Tweak. PT (the parts' drawings), DR-8. Raised and ruled 4 Dec 2026, from two panel builders' drawings read against build 0.8.48.*

  **What's wrong.** *Your remark:* other drawings fit far more relays, contacts and lamps on a rung. On a plant page the bottom is the plant and its boundary terminals, and the controls have perhaps 70% of what's left: four or five parts between the rails, too few for an interlock chain (a fire alarm healthy, a pressure unit healthy, an enable). Measured at the same scale, the parts' bodies are about the same size as on those drawings (a relay coil about 6 × 4 mm on all three, tags 2.5 mm), and the lamp about 40% bigger. What costs the height is the spacing: every in-line part is 6 units (about 11 mm) from terminal to terminal, theirs about 7.5 mm, and each wire between parts needs room for its number and colour.

  - **Every part whose terminals are 6 units apart is 4 units** (about 7.4 mm): contacts (NO, NC, changeover, timed, and those worked by pressure, temperature, level, flow or position), push buttons (push, emergency stop, key, more than one pole), selectors (every position count, pole count and changeover), the isolator family (isolator, contactor main contacts, MCB, RCD, overload, motor breaker, with their auxiliary poles), fuses, coils (relay, contactor, timers) and lamps.
  - **The leads and the moving blade get shorter; actuators, heads, boxes and marks stay their size,** so a button still reads as a button. **The coil's box is unchanged** (your ruling): only its leads shorten. **The lamp's circle comes down** from 2.6 units across to 2.
  - **Three are designed, not just shortened:** the RCD's ring, which no longer fits round the poles' short leads (moved to the top leads, or smaller and lower); the MCB's cross, which crowds the top terminal's number (the number moves aside); and the emergency stop's and key switch's tags, which sit over the mushroom and the key's circle (as they do at 0.8.48), moved clear.
  - **Terminal numbers stay at 1.8 mm and clear of every body;** text sizes and the grid don't change.
  - **The gap between two parts in a chain is tightened** as far as a wire's number and colour still fit, so the shorter parts gain the room they should: about a third more parts on a rung (five to six on a rung about 74 mm tall, six to eight on one about 90 mm).
  - Terminals, the transformer, the motor, socket outlets and plant are unchanged: their terminals aren't 6 units apart.

  **The picture.** `mockups\part-sizes.png`: every part and its variants now and shortened, drawn from Ferrule's own drawings, actuators kept whole. A sketch of the change, not the finished parts: the three above are drawn as they are.

  **For whoever builds it.** Read at 0.8.48. Each part's `draw` in `symbols.ts` (terminals at ±3 to ±2, bodies and text placed to suit); every build script's layouts (the five fixtures and KS-01's cases) re-laid for the new sizes, since parts placed 8 units apart can now sit 6 apart; print pictures of every sheet before and after, side by side, saved in `v0.8.x4 E95\` for you to judge, as E74's were. *Integration check, 4 Dec 2026:* the lamp's colour letters (E26, at 1.3 units from the centre for a radius of 1.3) move in with the smaller circle; a selector's position names under it and every part's terminal numbers are placed for the shorter leads; plant views, terminals and GA footprints are untouched (a device's size on a GA is the device's, not its symbol's); no part placed by code assumes 6 units (Design places plant views only). **Built in the fourth build before E74's rework,** so the router is judged on the new sizes. The file format moves on with E92.

  **To look at once built.** KS-01 and CP-02 against their before pictures: every part reads, nothing touches, and an interlock chain of six fits between the rails on a plant page.

- [x] **E96. The dashed linkage joins the blades whether they're drawn open or operated.** *Built: PR 255.* *Fix. PT-2, PT-4 (and the contact and selector statements). Found testing build 0.8.58, 4 Dec 2026.*

  **What it's for.** A multi-pole part's dashed linkage is drawn at one fixed place, where the blades cross the middle when they're at rest. Drawn operated (in Simulate, or a breaker shown closed), a normally open blade stands nearly upright, so the line starts left of the first blade and stops short of the last, about 0.8 mm off at each end. A normally closed blade moves the other way, with the same fault. It was the same in 0.8.48; E95 only changed the sizes.

  - **The linkage meets every blade at mid-height in either state**, from the operator (or the first blade) to the last blade, auxiliaries included: isolators, breakers, MCBs, RCDs, contactors, multi-pole contacts, push buttons and selectors, one piece of code for all of them.
  - **The blades are left as they are.** Drawn operated, a blade still leans slightly off the terminal line, so it reads as a blade and not a wire.
  - **Nothing else moves**, at rest or in print.

  *Where it is (build 0.8.58):* `src/core/symbols.ts`, `NO_MID` / `NC_MID` and each part's `lastMid`, which don't look at `op`.

  **To look at once built.** KS-01's breakers and selector, and an isolator with auxiliaries, at rest and in Simulate: the dashed line touches each blade in both states.

- [x] **E97. Double-clicking a coil no longer jumps to its first contact; its contact table does that.** *Built: PR 255.* *Tweak. DR-36, SM-7. Found testing build 0.8.58, 4 Dec 2026.*

  **What it's for.** In Simulate a click flags a coil (E22), so a double-click to follow it flags and unflags it on the way: with the clock running its contacts go over for a moment, enough to latch a seal-in or start a timer. Following a coil is already done by its contact table, a row at a time, in Draft and Simulate alike, and it goes to any contact, not only the first.

  - **A double-click on a coil or timer does nothing**, in Draft and Simulate alike. In Simulate it's two clicks: flagged and unflagged.
  - **A contact still goes to its coil, and a link end to its partner.**
  - **Nothing else changes**: the table's rows and the flag stay as they are; the hint in the Simulate panel is reworded to match.

  *Where it is (build 0.8.58):* `src/core/xref.ts` `linkedTarget` (its last step, a coil's first contact); `onDblClick` in `Canvas.svelte`; the hint in `SimPanel.svelte`.

  **To look at once built.** In Simulate, double-click a coil: it's flagged and unflagged and goes nowhere. A row of its table still goes to that contact, and a contact's double-click still goes to its coil.

- [x] **E98. In Simulate, a plant terminal that does nothing is crossed out.** *Built: PR 256.* *Tweak. SM-19, SM-33. Found testing build 0.8.58, 4 Dec 2026.*

  **What it's for.** A point with nothing set up does nothing in Simulate (SM-33), but nothing in Simulate says so: its toggle flips to *On* and nothing follows. What's missing is said only in the point's Properties (v0.6 E27), which isn't open in Simulate, and not in Check. KS-01's temperature sensor (sheet 3) is one: its terminals have no roles.

  - **In Simulate, a red X is drawn over the box of each terminal that does nothing:** one with no role, or with a role its point's form doesn't have, and every terminal of a point that can't simulate (no Signal, Input, Line or +V; a contact without a Common and one of NO or NC; a *Through* without its In and Out). Hovering on it gives what's missing, as Properties words it (*1 has no role: it does nothing in Simulate*).
  - **Not crossed:** an Earth terminal, a Comms point's terminals (not simulated, by design), and terminals that are set up.
  - **Plant and module views alike**, one piece of code.
  - **Simulate only.** Nothing changes on the drawing, in print, in Draft or in Design, and Check gets no finding. The Plant points list is left as it is.

  *Where it is (build 0.8.58):* `simPins` in `src/web/components/Canvas.svelte` (the terminal boxes Simulate draws); `roleProblems` and `carryingPins` in `src/core/points.ts`.

  **To look at once built.** KS-01 sheet 3 in Simulate: the temperature sensor's terminals 1 and 2 crossed, the flow switch's not; a print of the sheet unchanged.

- [x] **E99. Current isn't drawn through a part whose terminals share a conductor.** *Built: PR 255.* *Fix. SM-5. Found testing build 0.8.58, 5 Dec 2026.*

  **What's wrong.** On one conductor, Simulate draws every terminal of a part as one point. That's right where a part joins its terminals (a terminal's two sides, a junction, a rail or block, a link end), but not for one whose terminals are apart. A motor with V and W on the same phase (KS-01 as tested, sheet 1) gets current drawn in at W and out at V, as if it were a piece of wire, so a phase reads as flowing back.

  - **Only parts that join their terminals are one point:** terminals (both sides, closed), junctions, rails and distribution blocks, link ends. Every other part's terminals are each their own point, so a branch to one that carries nothing is pruned as going nowhere.
  - **Nothing else changes** in what's simulated: only where the dashes are drawn.

  *Where it is (build 0.8.58):* `src/core/flow.ts`, `vertex` in `flowOnPage`.

  **To look at once built.** A motor with two terminals on one phase and a lamp on that phase lit: no dashes on the motor's wires. KS-01 gains the case.

- [x] **E100. A transformer's load passes up to what feeds it.** *Built: PR 258.* *Fix. SM-23. Found testing build 0.8.58, 5 Dec 2026.*

  **What's wrong.** A supply's total is meant to pass up to whatever feeds it (SM-23). A transformer is both a load (its primary) and a supply (its secondary) under one id, and the code that passes a total up skips exactly that case, so an Incoming supply never carries what its transformers feed. KS-01 as tested: T1-16 at 70 VA live, 100 VA max; the 230 V supply feeding it at 0 and 0. A plant's power supply isn't affected: its two ids differ.

  - **A transformer's secondary total passes to its primary,** divided by its device's efficiency (100% when it has none or none is set), and on to its own supply.
  - **Nothing else changes.**

  *Where it is (build 0.8.58):* `src/core/supplyload.ts`, `feedOf` and the `f !== s.el` test that builds `feeds`.

  **To look at once built.** KS-01 sheet 1: the 230 V supply carries T1-16's figures, about 0.30 A live and 0.43 A max with the lamps as tested.

- [x] **E101. A three-phase load is given as its total and what each phase carries.** *Built: PR 258.* *Tweak. SM-22. Found testing build 0.8.58, 5 Dec 2026.*

  **What's wrong.** A supply's figures are its VA divided by its voltage. On a three-phase supply that's the line-to-line voltage, whatever the loads are: three 5 VA lamps, one on each phase to neutral, read 0.04 A (15 VA ÷ 400 V) where each phase carries about 0.02 A.

  - **Two figures for anything three-phase** (ruled 5 Dec 2026), a supply or a device on it (E107): its **total** (*25 kVA*), and **what each phase carries** (about a third of it each when balanced: *8.3 kVA a phase*, or *36 A a phase*), live and max. On the sheet the phase figure is the highest phase's; the panel gives L1, L2 and L3 each.
  - **How a load counts:** between a line and neutral, on its line at the phase voltage (line voltage ÷ √3); between two lines, on both at the line voltage; a three-phase load (a plant's power input with three Lines, a motor, E106), a third of its draw on each.
  - **Single-phase and DC supplies stay as they are.**
  - **Over its rating:** a phase over is amber, a warning, as every load over a rating is (E107).

  *Where it is (build 0.8.58):* `src/core/supplyload.ts` (`supplyLoads`, `loadText`); the figure on the sheet in `Canvas.svelte`, the panel's in `SimPanel.svelte`.

  **To look at once built.** KS-01 sheet 1 with its three lamps on L1, L2 and L3: 15 VA in all, 5 VA (about 0.02 A) on each phase, max.

- [x] **E102. A supply can be AC control power: +V and 0V.** *Built: PR 257.* *Tweak. DR-48. Found testing build 0.8.58, 5 Dec 2026.*

  **What's wrong.** A transformer's secondary for control power (24 V AC) can only be *Single phase AC*, its conductors Line and Neutral; on a control circuit they're +V and 0V. *DC* has +V and 0V but checks devices as DC, so a 24 V AC lamp on it is flagged.

  - **A system *AC control*, +V and 0V:** a feed and a return as single phase has, checked as AC wherever voltages are (a device taking V AC or V Either suits it).
  - **Changing a supply to it** keeps its conductors, as any change of system does (v0.6 E29).
  - **Nothing else changes.**

  *Where it is (build 0.8.58):* `SUPPLY_SYSTEMS`, `ConductorRole` and `ROLE_NAMES` in `src/core/model.ts`.

  **To look at once built.** KS-01's Controls supply set to AC control: its rails +V and 0V, its 24 V AC lamps not flagged.

- [x] **E103. The load beside a supply says what its figures are, in amps or VA as chosen.** *Built: PR 258.* *Tweak. SM-22. Found testing build 0.8.58, 5 Dec 2026.*

  **What's wrong.** Simulate prints two figures beside a supply, live and worst case, with nothing to say which is which: *70 VA / 100 VA* beside a transformer reads as a load against a rating. And a supply with no voltage known falls back from amps to VA without saying so.

  - **Beside a supply on the sheet:** *Live 70 VA · max 100 VA*, and *of 100 VA* after it where it has a rating, at 1.8 mm (ruled 5 Dec 2026: with a figure at every protective device, E107, larger ones clutter the sheet).
  - ***Max* in place of *worst case*** (ruled 5 Dec 2026), everywhere a load is shown: on the sheet, and the panel's heading. SM-22's wording moves with it.
  - ***Amps / VA*, a switch in Simulate's panel** (ruled 5 Dec 2026), beside *Figures* (E113): every load figure is in the unit picked, on the sheet and in the panel. It starts on Amps. Nothing falls back from one to the other.
  - **Amps need a voltage:** the device's (*Gives*, *Takes*), or else the voltage of the supply the wire belongs to. With neither, the figure reads *-- A* (*Live -- A · max -- A*), and VA still shows it.
  - **From 1000 VA up, kVA** (*1.2 kVA*).

  *Where it is (build 0.8.58):* the supply's figure in `Canvas.svelte` and `SimPanel.svelte`; `loadText` in `src/core/supplyload.ts`.

  **To look at once built.** KS-01 sheet 1 in Simulate: T1-16's figures read as live and max, in amps at 24 V with no device (its supply says 24 V); switched to VA, 70 and 100.

- [x] **E104. Check flags a junction dot on a wire it isn't joined to.** *Built: PR 256.* *Fix. CK (a new statement). Found testing build 0.8.58, 5 Dec 2026.*

  **What's wrong.** A junction can sit on another wire's run without joining it: drawn, the dot says they're joined. KS-01 as tested: the motor's V lands on a junction of L3 that sits on the L1 wire, so it reads as on L1.

  - **A warning in Check:** *Sheet n: a junction of <wire> sits on <wire>, which it isn't joined to.* Picking it shows both.
  - **Nothing is moved or joined** by itself.

  *Where it is (build 0.8.58):* `src/core/checks.ts`; junctions and routes as `routeOf` gives them.

  **To look at once built.** KS-01 gains the case: Check names it, and a junction where wires really join gives nothing.

- [x] **E105. Current dashes read on a dashed field wire.** *Built: PR 255.* *Tweak. SM-5. Found testing build 0.8.58, 5 Dec 2026.*

  **What's wrong.** A field wire is drawn dashed; current is drawn as dashes moving along it. On a field wire the two patterns fight, and the current looks still (KS-01 sheet 1's L1 leg as tested).

  - **In Simulate, a field wire carrying current is drawn solid under its moving dashes,** as any other wire is; it's dashed again when it carries none. Print and Draft are unchanged.

  *Where it is (build 0.8.58):* the wire's drawing in `Canvas.svelte` (field dash and the current's dashes).

  **To look at once built.** KS-01 sheet 1: the heater's field legs in Simulate, their current plainly moving.

- [x] **E106. A motor has a device, draws its load and simulates.** *Built: PR 259.* *Missing. PT-14, SM-20, SM-5, DE-86, DE-87. Found testing build 0.8.58, ruled 5 Dec 2026: the Motor part with a device (not a motor as plant).*

  **What's wrong.** The Motor part is drawn only: it has no device, isn't in Design's Devices view, draws nothing and carries no current in Simulate (section 18 of the specification has it as not in this version).

  - **A motor is a row in the Devices view,** in a group of its own, *Motors*, and takes a device as any load does: *Takes* and *Draw (VA)*.
  - **In Simulate it's a load:** three phase, its U, V and W each a line; single phase, L and N. It's on when there's voltage across it, as a plant's power input is (SM-18), and draws its device's draw.
  - **Current is drawn in on each of its phases,** and back on a neutral only where one is wired, as E81's three-phase load is; a three-phase motor with no neutral draws in and nothing back (ruled 5 Dec 2026: current drawn as what each phase carries in, not as flow round between phases).
  - **Its load counts on the supply that feeds it** (SM-22), per phase once E101 is built.
  - **Plant and parts share one piece of code** for a power input's load and its current.
  - **Section 18's line on motors comes out.**
  - **In the voltage check:** a motor with a device is a load Check reads for what it takes against what feeds it, as a coil or lamp is. Its typed *Rating* (*0.37kW 1.1A FLC*) stays its own printed text: its device's draw is in VA and doesn't replace it.

  *Where it is (build 0.8.58):* the `motor` part in `src/core/symbols.ts` (`kind: motor`); `compile` in `src/core/sim.ts`; `src/core/supplyload.ts`; the Devices view's groups (`DevicesView.svelte`).

  **To look at once built.** KS-01 gains a motor with a device on its three-phase supply behind a contactor: it runs, draws on each phase, and its figures add to the supply's.

- [x] **E107. Each protective or switching device shows the load through it, against its rating.** *Built: PR 260.* *Missing. SM-22 (a new statement), PT-4, PT-5, DE-89, CK-18. Found testing build 0.8.58, ruled 5 Dec 2026.*

  **What's wanted.** *Your ruling:* at each protective device, being able to see its load is important; and a main isolator (a 250 A one, say) isn't to go over its rating, which is the only limit that matters at an Incoming supply (it takes no rating of its own, SM-21). Simulate shows a load for each supply only.

  - **In Simulate, beside each isolator, breaker, MCB, RCD, motor protection breaker, contactor's main contacts, fuse, and fused or switched fuse terminal:** the load through it, live and max (as a supply's, E103), in amps or VA as chosen. On a three-phase device, its total and what each phase carries (E101).
  - **Every one of those parts has a *Rating* box** (ruled 5 Dec 2026, bringing them into line: today only a fuse has one, and an overload relay its *Setting*): typed text, printed with the part and dragged by itself as a fuse's is (DR-16). It starts empty, so nothing moves on a drawing until one is typed. A fused terminal keeps its rating in its label, as now.
  - **A device's *Rated current (A)*,** a new field on the device of each of those parts (not a terminal strip's), with *Prints* beside it for what else goes with it on the drawing (*type B*, *6 kA*).
  - **The printed rating comes from the device** where it has a rated current (ruled 5 Dec 2026): the part prints it with its *Prints* text (*10 A type B*), and its own *Rating* box is greyed, reading *From its device* (DR-14). With no device, or one with no rated current, what's typed on the part prints.
  - **Over its rating is a warning, in amber:** the figure, and a line in the panel (*Warning: F9-49 is over its rating: live 2.6 A of 2 A*; *can go over* where only its max is). *Your ruling, 5 Dec 2026:* red is kept for faults (a short, chatter); a load too high is a warning. A supply over its rating (SM-22) goes amber with it. A part with no rated current shows its load and never warns.
  - **A fused or switched fuse terminal shows its load and is never checked** (ruled 5 Dec 2026): its fuse is swapped to suit the one thing it feeds; it isn't specified and bought ahead as an MCB is.
  - **Worked out as a supply's is:** what's beyond it, everything it can reach for the max, what's on now for live. A load fed two ways (a ring, two devices in parallel, a redundant supply) counts in full through every device that can feed it for the max, and through each one closed on its path for live.
  - **Simulate's alone** (ruled 5 Dec 2026): loads and ratings are worked out only in Simulate, off the drawing's thread and kept until the drawing or the simulation changes, so Draft and Check aren't slowed. **Check says nothing of loads:** its line for a supply's load over its rating (CK-18) is withdrawn, the warning now Simulate's.
  - **On the sheet at 1.8 mm,** as a supply's figures are (E103); **the panel's Power tab** (E113) holds every figure.

  *Where it is (build 0.8.58):* `src/core/supplyload.ts` (a total for each device as for each supply); CK-18 in `src/core/checks.ts` (`supplyLoads`); the `isolator` part's `rating` (an overload's *Setting* only) and the `fuse` part's in `src/core/symbols.ts`; the device's fields in `src/core/devices.ts` and `DeviceProps.svelte`; the figure on the sheet in `Canvas.svelte`.

  **To look at once built.** KS-01 sheet 1 with devices (the plan's step 3): the incomer, the secondary breaker and the knife terminal with their loads, live and max; a breaker over its rating in amber, in the panel and on the sheet; its rating printed from its device, dragged by itself; Check silent on all of it.

- [x] **E108. Rows in the Devices view can be picked by type.** *Built: PR 261.* *Tweak. DE-88. Found testing build 0.8.58, 5 Dec 2026.*

  **What's wanted.** Ticking every lamp means ticking them one by one: a group holds more than one type (*Lamps, push buttons and selectors*).

  - ***Pick by type ▾*** beside *Set n picked to…* lists the types in the view (*Lamp*, *Coil, relay*, *Push button*…), with how many of each; choosing one ticks every row of that type, added to what's ticked.

  *Where it is (build 0.8.58):* `DevicesView.svelte`.

  **To look at once built.** KS-01's Devices view: *Pick by type → Lamp* ticks all its lamps, and *Set n picked to…* gives them one device.

- [x] **E109. Ticked rows in the Devices view are let go after they're set.** *Built: PR 261.* *Tweak. DE-88. Found testing build 0.8.58, 5 Dec 2026.*

  **What's wrong.** After *Set n picked to…*, the rows stay ticked, and there's no way to untick them all but one by one (24 in testing).

  - **Setting ticked rows unticks them.**
  - ***Untick all*** beside *Set n picked to…*, while any are ticked.

  *Where it is (build 0.8.58):* `DevicesView.svelte`.

  **To look at once built.** Tick a group, set it: nothing stays ticked. Tick some, *Untick all*: none are.

- ~~**E110. Any of the project's devices can be opened and edited from the Devices view.**~~ *Replaced by E114 (ruled 5 Dec 2026): the Devices window's Project tab lists and opens every project device. Not built.* *Tweak. DE-87, DE-89. Found testing build 0.8.58, 5 Dec 2026.*

  **What's wrong.** A device is edited in Properties once a row that has it is picked; one not used yet is listed under *Devices not used yet*. A device in use can only be reached by finding a row that has it.

  - **Every device of the project is listed under *Project devices*,** at the foot of the view, those not used yet among them (the section takes *Devices not used yet*'s place), each with how many rows have it. Picking one opens it in Properties, as picking a row does.

  *Where it is (build 0.8.58):* `DevicesView.svelte`; `DeviceProps.svelte`.

  **To look at once built.** KS-01: the TEST Lamp device listed with its count, opened and edited without picking a lamp.

- [x] **E111. A socket outlet draws what its device says.** *Built: PR 259.* *Missing. SM-20, PT (the socket). Found testing build 0.8.58, ruled 5 Dec 2026.*

  **What's wanted.** A socket outlet counts as nothing in a supply's load. *Your ruling:* it's configured in Devices, as everything else is, so the designer sets how much to allow for it: its full rating (13 A) to be conservative, or what it's expected to draw (about 1 A).

  - **A socket outlet's device takes *Takes* and *Draw (VA)*,** as any load's does (DE-89).
  - **In Simulate it's a load:** on while there's a voltage across its L and N, drawing its device's draw, counted on its supply (SM-22) and through each protective device before it (E107).
  - **Nothing else changes:** a plug and socket (a connector) isn't a load.
  - **In the voltage check:** a socket outlet with a device is read for what it takes against what feeds it, as a coil or lamp is.

  *Where it is (build 0.8.58):* the `socket` part in `src/core/symbols.ts`; `compile` in `src/core/sim.ts`; `src/core/supplyload.ts`; the device's fields by what it suits in `src/core/devices.ts`.

  **To look at once built.** KS-01 sheet 9's service socket with a device at 230 VA: it's counted on Mains, and on the RCD before it.

- [x] **E112. A plant's power is a section of its own, drawn with its controls or apart.** *Built: PR 265.* *Tweak. DE-12, DR-65, DR-75. Found testing build 0.8.58, raised 5 Dec 2026. Widens E88 by sections; nothing goes back to ticking terminals.*

  **What's wanted.** A plant powered from the panel has its power on the power sheets and its controls on the control sheets, but plant is drawn once, on one view with all its terminals (E88). *Your idea:* turn *Power by others* into a choice, and let a plant's power be a section that's drawn with its controls or on a view of its own.

  - ***Power*** on a plant, a drop-down in place of the *Power by others* tick: *None* (as now with it unticked), *By others* (as now ticked: *POWER BY OTHERS* printed), *From the panel*.
  - ***From the panel* takes its Power section from the plant's own points** (ruled 5 Dec 2026, in place of a section built for it): under the drop-down, only the plant's *Power input*, *Power output* and *Through* points are listed (its other points aren't shown, greyed or otherwise), each with a tick (a 24 V DC supply's +V and 0V; a fan's L1, L2, L3 and PE). More than one can be ticked (ruled 5 Dec 2026: a redundant DC supply has two supplies in). The ticked points are its **Power** section; the rest of the plant is its **Controls** section. Nothing is made or filled in: a point is added and its roles set as any point's are (v0.6 E27), then ticked here. With none ticked it has no Power section, and Properties says so.
  - ***Shows*** on a plant view: *Power + controls*, *Power*, *Controls* (only *Power + controls* when it has no Power section). Each section is drawn once: one already on another view is greyed in the drop-down, saying where (*Power: on sheet 4*).
  - **A plant's device and its draw** stay the plant's: its load counts through its Power section's terminals (SM-20, E107).
  - ***By others* or *None* picked after points were ticked** clears the ticks, and Properties says so. E88's *drawn once* message is reworded for sections, as E94's was for modules; E98's crosses apply to both sections.
  - **Nothing goes back to ticking terminals:** a view shows whole sections, as a module view shows a run of channels (E94).

  *Where it is (build 0.8.58):* the plant's *Power by others* (`powerByOthers`, `pbo` on its view) in `src/core/model.ts` and Design's plant Properties; the plant view's terminals (`show`) in `src/core/symbols.ts` and `ops.ts`; E88's drawn-once rule in `ops.ts` and Check.

  **To look at once built.** KS-01's supply fan from the panel, its three-phase *Power input* ticked: its Power on sheet 1 under the three-phase supply, its Controls on sheet 5; each greyed in the other's *Shows*.

- [x] **E113. Simulate's panel: tabs, pinned rows, a power tree, and a switch for the figures.** *Built: PRs 263 and 264.* *Tweak. SM-10, SM-11, SM-12 (and new statements). Raised testing build 0.8.58; designed and ruled 5 Dec 2026 (`simulate-panel.md`, with its mock-ups).*

  **What's wrong.** The panel is one long list of the whole project (supplies, plant points, inputs, coils and lamps, expectations). On a large project a thing is found by scrolling past everything else; nothing says what's on the sheet in view; and E106 and E107 add more rows.

  - **Always in view, above the tabs:** the clock bar (time, *Run*/*Pause*, speed, *Next timer*, *Reset*), with *Figures* and *Amps / VA* at its end; then faults and warnings. **Red is a fault:** a short, chatter, a *never* that's happened, nothing supplying the project. **Amber is a warning:** a load over its rating (E107, E101). Each names its part and goes to it (*Show it*). Past three, the rest fold under *n more ▾*.
  - **Five tabs,** each with its count: **Pinned**; **Operate** (what's clicked: switches, buttons, selectors, breakers, fuses and terminals to open, plant outputs, coils and timers to flag), each with its control, outlined in orange; **Watch** (what responds: coils, timers with their time left, lamps, motors, plant inputs in green or red by their expectation, points not set up reading *Not set up*, E98); **Power**; **Expectations** (as now).
  - **On every tab:** *This sheet / All sheets*; a search over tags, labels and plant names; and a sort: *As drawn* (grouped by sheet, each sheet folding), *Name*, or *Changed first* (what changed last at the top, saying how long ago).
  - **Power is a tree that folds, a branch at a time:** each supply, and under it what it feeds in the order current reaches it (isolators, breakers, fuses, transformers and what they feed in turn, down to loads with a draw). Each row gives live and max against its rating, with a bar, amber when over. A three-phase row gives its total and each phase (E101). A load that counts as nothing reads *No draw* (in place of the count *n loads have no device*); a supply nothing feeds reads *Dead*. On *This sheet*, a branch says how many of its rows are on other sheets.
  - **★ on any row pins it** to *Pinned*, whichever tab it's from. **Pins are kept in the project file.** Pinning saves, and isn't a step on the undo list.
  - **It starts on *This sheet*, and remembers where you left off** (the tab, *This sheet / All sheets*, the search, the sort, what's folded, the scroll) while the project is open. Closing the project forgets.
  - ***Figures*: *All*, *Supplies only*, *Loads only*, *Protection only*, *None*:** what load figures print on the sheet in Simulate (supplies', E103; loads' own draws, new here, under each load with a device; protective and switching devices', E107), each at 1.8 mm under its part. The viewer's setting, as *Amps / VA* is (E103): nothing printed changes, and both are remembered as the panel's place is.
  - **Clicking a row's name shows it on the drawing,** going to its sheet (SM-11); hovering rings it without moving the view.
  - **Nothing else changes:** what's simulated, the hint, *Expectations…*, the panel as a window or a tile (WN-10).

  *Where it is (build 0.8.58):* `src/web/components/SimPanel.svelte`; the figures on the sheet in `Canvas.svelte`; `src/core/supplyload.ts` for the tree (what feeds what); the project's pins in `src/core/model.ts` and `validate.ts`.

  **To look at once built.** KS-01 in Simulate: each tab on sheet 1 and on all sheets; a row pinned from three tabs, there after closing and opening the project; *Changed first* after clicking a switch; Power folded at the transformer; *Figures* through its five settings; a short in red and an over-rated breaker in amber, both above the tabs.

- [x] **E114. Devices: one window for the project's and the library's, kept apart and synced by hand.** *Built: PR 262.* *Tweak. DE-87, DE-89, DE-90, LA-39 (and new statements). Raised testing build 0.8.58; designed and ruled 5 Dec 2026 (`device-management.md`, with its mock-ups). Replaces E110.*

  **What's wrong.** There's no list of the devices themselves: six MCBs is a long, unsorted run of rows, and a device is reached only through a thing that has it. The library can't be edited. A device brought from the library is a copy with nothing to say how the two differ or to bring them together.

  - **Two catalogues, each edited in its own place:** project devices in the project's file, library devices in the library. Editing one never changes the other. **A project opens with its own devices only:** nothing is read from the library, compared or changed until the window's open.
  - ***Devices…* opens one window with two tabs, *Project* and *Library*** (in place of *From the library…* and *Devices not used yet*). Each is the same table: a row a device, with *Name*, *Maker*, *Part*, its electrical line (*24 V AC · 5 VA*; *Gives 24 V AC · 100 VA*; *6 A · type B*), *Used* (the project's: how many things have it) and whether the other side has it: *Same*, *Differs*, *Not in the library* / *Not in this project*.
  - **Grouped by kind,** each group folding with its count; **a search**; **a kind drop-down**; **filters** (*Used*, *Not used*, *Differs from the library*; in the library, *In this project*, *Not in this project*, *Differs*); **sorted** by any column, clicking its heading.
  - **Picking a row opens the device in Properties,** where it's edited, a library device's too. *+ Device*, *Duplicate* and *Delete* on both tabs; *Show where it's used* on the project's (ticks its rows in the Devices view).
  - **A serial for every device:** a random code of eight letters and digits given when it's made, never typed or reused, shown small in its Properties. It travels with the device into a project or into the library, and is how the two are matched, never the name. *Duplicate* gives a new one.
  - **Synced by hand, either way:** *Sync to this project…* on a library device, *Sync to the library…* on a project's; *To library* and *Use in this project* where the other side hasn't it. Nothing syncs by itself.
  - **Each sync shows a rundown first:** every field that will change, from what to what, each ticked; untick any to leave it. With several devices, one rundown a device (*Device 1 of 3*), with *Sync n changes*, *Skip this one*, *Create new* and *Cancel the rest*, and a line a device at the end saying what was done.
  - ***Create new*** puts the version being sent in as a new entry beside the old one, with a new serial (*Bring in as new*, coming into a project): nothing is overwritten.
  - **Importing never overwrites:** *Use in this project* on a device the project already has (by serial) offers the rundown, or *Bring in as new*.
  - **A project device's things follow it** when a sync changes it (a GA's sizes too, DE-91). A sync into the library says other projects' copies will then differ.
  - **A project with the library switched off** (LA-39) has the Project tab only.
  - **The Devices view stays** where things are given devices (E108, E109).

  *Where it is (build 0.8.58):* `DevicesView.svelte`, `LibraryDialog.svelte`, `DeviceProps.svelte`; `src/core/devices.ts` (a project's copy, `library: true`); the library's files and the server's routes for them (`src/server`).

  **To look at once built.** KS-01: the window's two tabs; six MCBs made by *Duplicate*; a library device edited, its project copy reading *Differs*, synced through its rundown with one field unticked; *Create new* leaving both entries; a project opened with the library folder moved away, unharmed.

- [x] **E115. An isolator worked through the door: its body and its handle placed and moved together.** *Built: PR 266.* *Tweak. LA-11, LA-14. Raised 5 Dec 2026.*

  **What's wanted.** A door-interlocked isolator is two things on a GA: its body on the backplate (or a rail) and its handle on the door, joined by a shaft, so they're in line. Today each is placed and moved by itself (*Place parts…* offers the body, and the handle apart), and nothing keeps them in line.

  - **Placing one places the other,** where the backplate is behind that door (its *Behind*, LA-8): the handle on the door front straight in front of the body, or the body on the backplate straight behind the handle. With no backplate behind the door, or no door sheet, each is placed alone, as now, and joins up when the other is placed.
  - **Moving one moves the other,** so the shaft stays in line: the same place through the door, mirrored on a door back.
  - **Where it can't follow** (off the plate, off the door, onto another part), the move is refused and says why, as any move that doesn't fit is.
  - ***Free its handle*** in either's Properties lets them be placed apart (an offset shaft kit); *Line up again* brings the handle back in front of the body.
  - **Removing one from the GA leaves the other,** and *Place parts…* offers what's missing.
  - **A pair already placed out of line** when a file is opened is left where it is and reads as freed, so nothing moves by itself.
  - **Nothing else changes:** their sizes, cut-outs and the bill of materials.

  *Where it is (build 0.8.58):* `hasDoorHandle`, the `handle` part of a GA item and *Place parts…*' list in `src/core/ga.ts`; a door's backplate (`Behind`) in the same file; moving GA items in `src/core/ops.ts` and `GaLayer.svelte`.

  **To look at once built.** A project with a door and its backplate: the isolator's body placed, its handle appearing on the door in front of it; either dragged, the other following; *Free its handle*, then *Line up again*.

- [x] **E116. A three-wire power input isn't crossed out for want of a neutral.** *Built: PR 268.* *Fix. SM-33, SM-19 (E98's crosses), DE (a point's terminals). Found testing build 0.8.71, 5 Dec 2026.*

  **What's wrong.** Plant fed on three phases with no neutral (a 400 V fan: U, V, W and PE) has its power terminals crossed out in Simulate, with *It needs its return (Neutral or 0V) to simulate* under them in Properties. Yet it simulates: current is drawn in on each line, and its load counts (tried on a scratch project; E106's motor shares the code). The rule that asks for a return is older than E106 and was never brought up to it.

  **What's wanted.** A supply in, or a supply out, with **two or more Lines** needs no return: its lines are its circuit. Nothing is crossed and nothing is said. With **one Line**, or a +V, it still needs its Neutral or 0V, as now.

  - **One rule, read in both places:** what Properties says under a point's terminals and what Simulate crosses out (E98) are the same list, so both change together.
  - **Nothing is filled in:** roles stay set by hand (v0.6 E27).

  *Where it is (build 0.8.71):* `roleProblems` in `src/core/points.ts` (its last branch asks every `supply-in` and `supply-out` for a return); what the load is made of, `powerLoad` in `src/core/sim.ts`, which already takes lines with no return.

  **To look at once built.** KS-01's supply fan, its Power on sheet 1: U, V, W uncrossed in Simulate, current in on each, its draw in the three-phase supply's figures. A plant with one Line and no Neutral: still crossed, still said.

- [x] **E117. A lamp lit through its test terminal counts in the loads.** *Built: PR 268.* *Fix. SM-20, SM-22. Found testing build 0.8.71, 5 Dec 2026.*

  **What's wrong.** The loads read a lamp across +V and −V only. A lamp lit through LT with its +V side open isn't in its supply's live figure; one wired on LT alone isn't in the max either (tried: a 5 VA lamp on LT lights, and its supply's figures leave it out). Simulate itself lights it rightly (`sim.ts` reads LT against the same return).

  **What's wanted.** A lamp draws the same whichever way it's lit: through +V, through LT, or both (once, not twice). It's in its supply's live figure while it's lit, and in the max where either terminal can reach the supply.

  - **Every figure that reads loads follows:** the supply's, each device's it's fed through (the lamp test button's circuit, the breaker above it), the Power tree, and the lamp's own figure (E118).
  - **Which line of a three-phase supply** it's on is read from whichever terminal reaches one.

  *Where it is (build 0.8.71):* `solve` in `src/core/supplyload.ts` (a load's `ends` are `a`, `more` and `b`; a lamp's `test` isn't among them), and the same walk where each device's load and the feed tree are found; the lamp's load, with `test`, in `src/core/sim.ts`.

  **To look at once built.** KS-01 sheet 7's lamps with LT: lamp test held, the Controls supply's live figure goes up by each lamp's draw; let go, back down. CP-02: the same, with every lamp.

- [x] **E118. A load that's on or off shows one figure; a load with no draw says so; a figure that can't be given says why.** *Built: PR 269.* *Tweak. SM-22, SM-43 (the loads' own figures, E113). Found testing build 0.8.71, 5 Dec 2026.*

  **What's wanted.** Three things on the figures Simulate prints.

  - **One figure on a load.** A lamp, a coil, a timer coil, a motor, a socket outlet and a plant's power input are on or off: what they draw doesn't vary. Each shows its draw once, *5 VA* or *0.21 A* by the switch, in place of *Live 5 VA · max 5 VA*. **What carries other loads keeps both:** a supply, a transformer, a breaker, isolator, fuse or contactor, as *Live · max of rating*.
  - ***no draw set*** on a load whose device gives no draw, or that has no device: today it shows nothing, so it can't be told from *Figures* being off. Grey, at the figure's size. It counts as 0, as now. **And one line in the panel's alerts,** amber, counting them: *3 loads have no draw set: they count as 0*, picking them when clicked.
  - **`-- A` stays** (ruled 5 Dec 2026) where a figure is known in VA and not in amps. **Why is said** on hovering the figure and on its row in the panel: *No voltage is known here: set what its device gives* (a transformer's secondary with no Gives), or the supply's voltage where that's what's missing.

  *My call:* grey for *no draw set* on the sheet and amber for its one line in the panel. A load that's missing its draw isn't a fault, so nothing is red.

  *Where it is (build 0.8.71):* `loadFigureLines` and `deviceFigureLines` in `src/core/supplyload.ts` (and `LoadFigure`, which has a load's draw); the alerts and rows in `SimPanel.svelte` and `src/core/simpanel.ts`; the figures on the sheet in `Canvas.svelte`.

  **To look at once built.** KS-01 sheet 1 in Simulate with *Figures: All*: each lamp one figure; a lamp with no device reading *no draw set*, and the alert counting it; the transformer's figure hovered where it reads `-- A`.

- [x] **E119. A contactor is pushed in by hand at its poles.** *Built: PR 270.* *Tweak. SM-1, SM-38 (E22). Raised 5 Dec 2026.*

  **What's wanted.** A contactor can be pushed in by hand on a bench, whatever its coil is doing; one that's pulled in can't be pushed any further. In Simulate today that's done by flagging its coil (E22), which is on another part of the drawing, often another sheet.

  - **Pressing a contactor's poles pushes it in:** its poles and its auxiliaries go over, its coil unpowered, **for as long as the mouse is down,** as a push button is held. **Shift+click leaves it in** until it's clicked again.
  - **It's the coil's flag, given from the poles:** one state, not two. Pushed in, the coil's row in the panel reads *Flagged*, and unflagging there lets it out.
  - **Nothing happens while its coil is energised:** it's in already.
  - **Its poles are outlined in orange** as things that operate are (SM-1).
  - **A contactor with no coil drawn** stays a switch clicked on and off, as now. **A relay's contacts aren't pushed:** its coil is flagged, as now.

  *Where it is (build 0.8.71):* the `isolator` case in `compile`, `src/core/sim.ts` (`coilDriven`: a contactor with a coil gets no input of its own); `flag` and `hold` in the same file; the click in `Canvas.svelte` (`sim.hold`, `sim.flag`).

  **To look at once built.** KS-01 sheet 1's motor contactor: its poles held, the motor runs with the coil dead; let go, it stops; Shift+click, it stays. With the coil energised, a press does nothing.

- [x] **E120. A plant's Power and its Controls each say where the other is, with a *Go to*.** *Built: PR 273.* *Missing. DR-65, DR-101. Left out of E112; found testing build 0.8.71, 5 Dec 2026.*

  **What's wrong.** E112 lets a plant's Power be drawn on one view and its Controls on another. Neither view says the other exists: no break, no sheet to look on, and no *Go to* in Properties (the one E51 gave went when plant became drawn once, E88, and E112 didn't bring it back).

  **What's wanted.**

  - **A view that shows one section has a break** on a free edge (the edge E89 picks, as *power by others* has), and beside it where the other section is: ***CONTROLS ON 5.3*** on the Power view, ***POWER ON 1.2*** on the Controls view: the sheet and column of the other view, kept right as either is moved, as a module view's are.
  - **While the other isn't drawn,** the words say so: *CONTROLS NOT DRAWN*.
  - **Properties, under *Shows*,** has one line for the other view with one ***Go to***, as E51's line has.
  - **A view showing both sections** has no break and no line. ***Power by others*** is unchanged.
  - **Double-clicking the words** follows them, as a link end is followed.

  *My call:* *NOT DRAWN* while the other section has no view, rather than no words at all, so a half-drawn plant reads as one on paper.

  *Where it is (build 0.8.71):* the breaks and *POWER BY OTHERS* in the plant view's drawing, `src/core/symbols.ts` (`pbo`, `pboEdge`); `viewSections`, `sectionsDrawn` and `plantDrawnOnce` in `src/core/modules.ts` (the last has both views' addresses already); `onOtherViews` in `Props.svelte`.

  **To look at once built.** KS-01's supply fan: sheet 1's Power view reading *CONTROLS ON 5.n*, sheet 5's Controls reading *POWER ON 1.n*; each *Go to*; one view moved a column, the other's words following.

- [x] **E121. A break is one zigzag on a straight edge.** *Built: PR 272.* *Tweak. DR-65, DR-75 (a view's breaks). Raised 5 Dec 2026.*

  **What's wanted.** A view's broken edge is drawn today as a zigzag from end to end. It's to be the break line drafting packages draw: **the edge straight, with one small zigzag at its middle.** Less of it, and it reads the same.

  - **Every break:** a module view's, at either end of its run; a plant view's, for *power by others* and for E120's sections. One piece of code draws them all, as now.
  - **Its size** is the same on every break, whatever the edge's length: about one unit across and one along.
  - **Nothing else moves:** the box, its terminals, the words beside a break.

  *Goes with* E120, built before it so its new breaks are drawn the new way. Its picture is on the concepts canvas (*Break line*).

  *Where it is (build 0.8.71):* `zig` and `zag` in the plant view's drawing, `src/core/symbols.ts`.

  **To look at once built.** Print pictures of every module view and every plant break on the five fixtures, before and after: the edge alone has changed.

- [x] **E122. Current round a load across two lines goes in on one and back on the other.** *Built: PR 268.* *Tweak. SM-5. Found testing build 0.8.71, 5 Dec 2026.*

  **What's wrong.** A transformer's primary on L1 and L2 shows current running in on both wires and back on neither (tried: both run from the supply to the transformer). E106's rule, *in on each line and nothing back*, is right for three lines, where no one wire is the way back. Across two it reads wrong: it's one loop.

  **What's wanted.** A load across **exactly two lines** of a supply, with no neutral: current runs in on the first and back on the second, round the loop, as it does between a line and a neutral. Both wires stay drawn as lines (their colours, red when live). **Three lines stay as E106 has them.**

  - **The first** is the lower-numbered line (L1 before L2 before L3).
  - **Its figures don't change:** it counts on both lines at the line voltage (E101).

  *Where it is (build 0.8.71):* `flowOnPage` in `src/core/flow.ts` (a supply *pushes current into its phase and takes it back at its return*; a second line isn't a return to it), and the load `powerLoad` makes with no return in `src/core/sim.ts`.

  **To look at once built.** A KS-01 case on sheet 1: a 400/24 V transformer across L1 and L2 of the three-phase supply, a lamp on its secondary. In on P1's wire, back on P2's; Check quiet with a 400 V primary.

- [x] **E123. A supply's voltage is picked from a list, or typed; a three-phase supply reads 230 V to neutral, not 231.** *Built: PR 271.* *Tweak. DR-48, CK (the *takes* finding). Raised 5 Dec 2026.*

  **What's wanted.**

  - ***Voltage*** **offers the usual ones for its system** and still takes any number typed: single phase, *230* and *110*; three phase, *400*; DC and AC control, *24*, *12*, *48* and *110*. It's a list to pick from that can be typed over, not a fixed choice.
  - **A three-phase supply says its voltage to neutral** beside the box: *400 V between lines, 230 V to neutral*.
  - **That voltage is the nominal one, not the sum:** 400 gives 230, 415 gives 240, 380 gives 220; any other is its voltage over √3, to the nearest volt. Today Check writes *fed from Three phase, 231 V AC*, and a 230 V device on such a supply passes only because the check allows 3% either way.
  - **One place works it out,** read by Check's *takes* finding, by Simulate's amps and by the box's own words.

  *My call:* a list that can be typed over, rather than a fixed one. A fixed list would refuse the odd supply (a 110 V site transformer, a 48 V system) to guard against a slip the words beside the box already show.

  *Where it is (build 0.8.71):* the supply's *Voltage* box in `SuppliesDialog.svelte`; a line's voltage to neutral, `voltageAcross` in `src/core/supplies.ts` (`s.voltage / Math.sqrt(3)`; `same` beside it allows 3%, which is what lets 230.9 pass for 230), and the same sum in `src/core/supplyload.ts`.

  **To look at once built.** *Supplies*: the list under *Voltage* for each system; a three-phase supply at 400 saying 230 to neutral. A 400 V lamp between L1 and N: Check reads *fed from Three phase, 230 V AC*.

- [x] **E124. Check says when a three-phase load isn't on three different lines.** *Built: PR 270.* *Missing. CK (a new statement), SM-20. Raised 5 Dec 2026.*

  **What's wanted.** A three-phase motor, or a plant's power input with three Lines, should have each of them on a different line of one three-phase supply. Today a motor with V and W on the same wire runs in Simulate and Check says nothing (tried).

  - **One warning in Check for each such load,** read with every switch closed, saying what's wrong:
    - two or three of its terminals on the same line: *M1: V and W are both on L2*;
    - a terminal that reaches no line of a three-phase supply (it's on a neutral, on another supply, or on nothing that's fed): *M1: W isn't on a line*.
  - **In Simulate it runs only while all three are live,** each from a different line: with one missing (a fuse opened on one phase, a pole not made) it doesn't run and draws nothing.
  - **One rule for both:** the motor part and a plant's three-line power input, as their load is one piece of code (E106).
  - **Not checked: which way round they are** (L1, L2, L3 to U, V, W or swapped). Ruled 5 Dec 2026; it's under *Looked at and left as they are*.
  - **This is wiring, not loads:** nothing here reads a draw or a rating, so it sits in Check with the *takes* finding, which reads the same circuit.

  *Where it is (build 0.8.71):* which of its supply's lines each load is on, `linesOf` in `solve`, `src/core/supplyload.ts` (Simulate's; Check has its own reading for *takes*, in `src/core/supplies.ts`); `powerLoad` and what makes a load energised in `src/core/sim.ts`; Check's findings in `src/core/checks.ts`.

  **To look at once built.** A KS-01 case: a motor with V and W on one line, its finding pinned; in Simulate it doesn't run. Sheet 1's own motor: one pole's fuse opened, it stops.

- [x] **E125. The Devices table: columns by kind, and rows set in under their heading.** *Built: PR 274.* *Tweak. DE-106. Found testing build 0.8.71, 5 Dec 2026.*

  **What's wanted.** Two things on the table in *Devices…* (both tabs, as they're one table).

  - **Rows are set in under their group's heading,** so a device's tick box reads as under its group's, not beside it.
  - **The one *Electrical* column becomes columns of its own, by kind.** Each group's heading names the columns its kind has, and each device's values sit under them:
    - relay, timer: *Takes*, *Draw*, *Poles*;
    - contactor: *Takes*, *Draw*, *Poles*, *Rated*;
    - breaker, isolator, fuse: *Rated*, *Prints*;
    - transformer: *Takes*, *Gives*, *Rating*, *Efficiency*;
    - lamp, motor, socket: *Takes*, *Draw*;
    - terminal block: *Ways*;
    - module, plant: *Takes*, *Draw*, *Gives*, *Network*;
    - anything: every one it has set.
  - **A *Size* column,** width × height × depth in mm.
  - **A value that Simulate reads and isn't set shows as *Not set*, in amber:** a load's *Draw*, a supply's *Rating*, a breaker's *Rated*. A transformer's *Efficiency* not set reads *Not set (100%)*.
  - ***Used* stays a count;** hovering it lists the tags (*K1, K2, K3…*). *Show where it's used* is unchanged.
  - **Sorting by a kind's column** sorts within each group. Search, the kind list, the filter, the tabs and the buttons are unchanged.

  *My call:* this is concept A on the canvas (*Ferrule: Devices window table concepts*), with the tags on hover rather than concept B's column of them. Say if you'd rather B or C.

  *Where it is (build 0.8.71):* `DevicesWindow.svelte` (its `.row` grid and `.ghead`); `electricalLine`, `deviceSays` and `fieldText` in `src/core/devices.ts`.

  **To look at once built.** KS-01's devices in *Devices…*: each group's own columns; a lamp with no draw in amber; the rows set in; a column sorted.

- [x] **E126. KS-01: a 24 V actuator, its feedback coming up after its travel.** *Built: PR 275.* *Test case. SM-20, DE (a point's *Follows* and its delay). Raised 5 Dec 2026.*

  **What it's for.** A damper or valve actuator as it's met on site: 24 V in, a 0–10 V control signal in, and a 0–10 V feedback out that says it's reached its end stop a while after it's told to go.

  - **A plant item on KS-01's plant sheet** (sheet 5, or a sheet of its own if 5 is full): *Power*, a supply in on the Controls supply (24 V and 0V); *Control*, an analogue input, 0–10 V, from a module's analogue output; *Feedback*, an analogue output, 0–10 V, to a module's analogue input, which **follows *Control* after 10 seconds**.
  - **In Simulate:** the module's output switched on, *Feedback* reads off; ten seconds on, it reads on, and the module's input sees it. Switched off, it drops at once.
  - **An analogue point is on or off in Simulate,** so feedback is 0 V, then 10 V: no value between. That's as built, and the case's *What to check* says so.
  - **Its expectation** (v0.6 E19) is on the sheet: the input should be on when the output has been on ten seconds.

  *If it can't be built from what's there* (an output following its own item's input, with a delay), that's a fault to log, not something to build round: say so in the plan's §6.

  *Where it is (build 0.8.71):* KS-01's script, `scripts/build-ks01.ts` and `src/bench/ks01.ts`; a point's `follows` and `delay` in `src/core/model.ts` (a condition's `ref` can be a point, `plant:<id>:<name>`).

  **To look at once built.** The case in Simulate, with the clock: output on, feedback up at ten seconds.

- [x] **E127. A simplified view of a schematic sheet, on screen and in print.** *Built: PR 276.* *Missing. WN-2 (the view's buttons), DR (a new statement), the print and PDF statements. Raised 3 Dec 2026 and parked for v0.9; brought in and ruled 5 Dec 2026.*

  **Withdrawn by E152** (ruled 7 Dec 2026; taken out in PR 284). What it built is gone: there is no Streamlined view, and one drawing is drawn one way.

  **What it's for.** A drafting sheet carries a lot of small print. For reading how a panel works, for showing the application to people who aren't engineers, and for anyone who doesn't need to wire from it, the sheet is to be shown with the small print hidden. **Two stages** (ruled 5 Dec 2026): the sheet as it is, and simplified. Nothing is renamed and nothing moves: it's the same drawing with less on it.

  - ***Simplified*** **is a switch in the view's buttons, beside *Colour check***, on every workbench that shows a schematic sheet (Draft, Annotate, Simulate). It's a switch of its own: the two can be on together.
  - **What it hides** (ruled 5 Dec 2026, draft B):
    - terminal markings on parts: a coil's *A1* and *A2*, a contact's *13* and *14*, a lamp's *+V*, *−V* and *LT*, a selector's and a push button's numbers, a breaker's, a transformer's *P1*, *S1*, a motor's *U*, *V*, *W*;
    - a plant view's and a module view's terminal numbers and ids;
    - wire colour codes (*Rd*, *Bk*);
    - ratings: a breaker's or fuse's, a transformer's, a motor's, a cable's.
  - **What stays:** tags, labels, wire numbers, a terminal strip's name and numbers, rails' and blocks' names and numbers, a lamp's colour, a plant's and a module's point names and what's written under them, contact tables, link ends and their places, *POWER BY OTHERS* and a break's words (E120), sections, and everything Annotate adds.
  - **Hidden text leaves its room.** Nothing on the sheet moves between the two, so one drawing serves both.
  - **In Simulate it works as anywhere:** the switch on, the sheet operates the same. Simulate's own figures follow *Figures* (SM-43), not this.
  - **Print and Export PDF take it** (ruled 5 Dec 2026): each asks *Full* or *Simplified*, *Full* to start, whatever the switch on screen is. **A simplified print says *Simplified* in its title block,** so it isn't taken for the full drawing.
  - **It's a view, not part of the project:** it isn't kept in the file, makes no undo step, and a project opens in full.
  - **Layout sheets are left out** (ruled 5 Dec 2026): the switch does nothing on a GA. **Schedules, Check and Export DXF** are unchanged, and always full.
  - **Editing carries on:** a label that's hidden can't be dragged while it's hidden; everything else works.

  *My call:* Export DXF stays full, as a file for another package rather than a print to read. And where *Simplified* goes in the title block is left to the build: in keeping with *Status*, and noted in §6.

  **How it's built.** Every text on a sheet says what it is already (`TextRole`: tag, label, term, note, xref; a wire's text is *number* or *colour*; a rating is marked `rating`). The switch is **one rule read where text is drawn,** on screen and in print: no part is drawn a second way. *POWER BY OTHERS* is marked `rating` so that it drags as one; it isn't a rating and stays.

  *Where it is (build 0.8.71):* `TextRole` and each part's prims in `src/core/symbols.ts`; text drawn in `Prims.svelte` (its `class` is the role) and wire text in `Sheet.svelte` (`data-role`); `editor.colourCheck` in `src/web/editor.svelte.ts` and its button in `EditorView.svelte`; `PrintView.svelte`, the print route and Export PDF in `src/server/main.ts`; `TitleBlock.svelte`.

  **To look at once built.** CP-02 sheet 12 with the switch off and on: the markings, colour codes and ratings gone, nothing else moved. The same sheet printed *Simplified*: the same, and its title block saying so. Printed *Full* with the switch on: full. Simulate run with it on. A GA sheet: unchanged.

- [x] **E128. The simplified view is the *Streamlined view*: a plant's and module's terminals and a lamp's *LT* stay, and it's marked by the serial's place, not in *Status*.** *Built: PR 278.* *Tweak. DR-102, WN-2, SC-9, SC-11. Raised and ruled 5 Dec 2026, on build 0.8.81. Turns round three of E127's points.*

  **Withdrawn by E152** (ruled 7 Dec 2026; taken out in PR 284). What it built is gone: there is no Streamlined view, and one drawing is drawn one way.

  **What's wanted.** *Your remarks, 5 Dec 2026:* E127 as built hides a plant view's and a module view's terminal numbers and ids, leaving empty cells, and a lamp's *LT* with its *+V* and *−V*. Both are to stay. *SIMPLIFIED* after the revision's status isn't the place for it. And the view takes a name of its own.

  - **Its name is *Streamlined*** (ruled 5 Dec 2026): the switch beside *Colour check*, the choice in Print and Export PDF (*Full* or *Streamlined*), and the statements. One name, wherever it shows.
  - **A plant view's and a module view's terminal numbers and ids stay** (ruled 5 Dec 2026): what the cells say is what's wired on site.
  - **A lamp's *LT* stays** (ruled 5 Dec 2026): its *+V* and *−V* are hidden as before; *LT* says which lamps the test reaches.
  - **Nothing goes in *Status*.** A streamlined print reads *Streamlined view* in the margin below the title block, right-aligned to the frame's edge, at 1.8 mm, sharing the line with E7's serial (ruled 5 Dec 2026): *Streamlined view | S/N 482-1390-576*. A full print has the serial alone.

  *Where it is (build 0.8.81):* `simplifiedHides` and `pinText` (`src/core/symbols.ts`); the lamp's terminals; `TitleBlock.svelte`'s status; the switch and the print question in `EditorView.svelte`.

  **To look at once built.** KS-01 sheet 1 streamlined: U1-8's and U1-51's cells numbered as in full; ON 1's and TESTED's *LT* there, *+V* and *−V* not. A streamlined print: *Streamlined view | S/N …* bottom right under the title block, *Status* as in full. The switch and the print question both say *Streamlined*.

- [x] **E129. In the Streamlined view only coils, and the contacts a coil works, keep their tags.** *Built: PR 278.* *Tweak. DR-102. Raised and ruled 5 Dec 2026, on build 0.8.81. Turns round E127's "tags stay".*

  **Withdrawn by E152** (ruled 7 Dec 2026; taken out in PR 284). What it built is gone: there is no Streamlined view, and one drawing is drawn one way.

  **What's wanted.** *Your remark:* in the Streamlined view a tag serves no purpose on most parts; its label says what it's for (*LAMP 2*, not *P1-28 LAMP 2*). A coil's tag is kept, because the contacts it works are found by it.

  - **Kept:** a coil's tag (relay, contactor, timer), and the tag on each contact, pole or contact block a coil works (a relay's contacts, a contactor's main poles and auxiliaries, a timer's contacts), with their cross-references and contact tables.
  - **Hidden:** every other part's tag: lamps, push buttons, selectors, breakers, fuses, isolators, overloads, transformers, motors and plant. A module view's title row stays (its name), and so does a terminal's number in its block (its tag, and what's wired: E127 kept a strip's numbers).
  - **A part with no label loses its tag too** (ruled 5 Dec 2026): it reads as unnamed, and labelling it is the designer's call.
  - It hides only: the label stays where it is, nothing moves up into the tag's room.

  **To look at once built.** KS-01 sheet 1 streamlined: *LAMP 1*, *INCOMER*, *PUMP*, *Supply fan* with no tags; K1-30, K1-52 and K1-57 tagged, and K1-30's poles; T1-16, with no label, untagged.

- [x] **E130. In the Streamlined view a wire's number isn't printed on a drop onto a rail.** *Built: PR 278.* *Tweak. DR-102. Raised and ruled 5 Dec 2026, on build 0.8.81.*

  **Withdrawn by E152** (ruled 7 Dec 2026; taken out in PR 284). What it built is gone: there is no Streamlined view, and one drawing is drawn one way.

  **What's wanted.** *Your remark:* a drop onto a rail needn't say its number, as it's the rail's, printed at the rail's end. *Ruled 5 Dec 2026, on Claude's view:* in the Streamlined view only. On the full drawing every drop keeps its number, as it's what the ferrule on that wire says, and a rail's own number can be far along the sheet or on another sheet.

  - **A wire with an end on a rail** prints no number in the Streamlined view (its colour is hidden already).
  - ***My call:*** **a drop onto a block** (an N or PE block, say) is the same: a block is a busbar as a rail is, and its name gives its number the same way.
  - A wire between two parts that happens to carry the rail's conductor still prints its number.

  **To look at once built.** KS-01 sheet 1 streamlined: no *3* on the lamps' drops off the 24V rail, no *4* on their returns; *1-43*, *1-46A* and the like still there.

- [x] **E131. Print and Export PDF in colour or in black and white.** *Built: PR 281.* *Missing. SC-9, SC-11. Raised and ruled 5 Dec 2026, on build 0.8.81.*

  **Withdrawn by E140** (ruled 7 Dec 2026; taken out in PR 284). What it built is gone: every print is black and white.

  **What's wanted.** *Your remark:* the print asks *Full* or *Streamlined*; it's to ask colour or black and white with it, as a matrix.

  - **Print and Export PDF ask two things:** *Full* or *Streamlined*, and *Black & white* or *Colour*. *Full* and *Black & white* to start, whatever's on screen.
  - **Colour** draws each wire and each rail and block in its colour, as *Colour check* shows them, with no hatching: a wire with no colour is drawn black. Everything else is as in black and white.
  - **The browser's own colour setting** can't be read or set by a page. Ferrule's choice decides what's drawn; picking black and white in the browser on a colour print greys it.
  - It isn't kept: each print asks again.

  **To look at once built.** KS-01 sheet 1 in all four: each wire and rail in its colour on the two colour prints, nothing else changed; the two black and white prints as today's.

- [x] **E132. A rail's name prints its colour, as a wire's label does.** *Built: PR 281.* *Missing. DR-52. Raised and ruled 5 Dec 2026, on build 0.8.81: noted before, never logged.*

  **What's wanted.** A rail on a coloured conductor doesn't say its colour. It's to print the code after its number at each end it's named, small, as a wire's label prints it: `(24V) 3 Rd`.

  - **Its colour:** the rail's own, else its distribution's, as *Colour check* reads it. No colour, nothing printed.
  - **A block's name the same,** by one piece of code.
  - **Hidden in the Streamlined view,** as a wire's colour is.

  *Where it is (build 0.8.81):* the rail's and block's name in `src/core/symbols.ts` (E36, E39).

  **To look at once built.** KS-01 sheet 1: the 24V rail's ends reading `(24V) 3 Rd`, the 0V's `(0V) 4 Bk`; streamlined, no codes.

- [x] **E133. *Colour check* draws a rail in its colour, not black edged in it.** *Built: PR 281.* *Fix. DR-33. Raised 5 Dec 2026, on build 0.8.81; there since the colour view was made.*

  **What's wrong.** With *Colour check* on, a rail is drawn black with a border of its colour: its colour is drawn under it and the rail's own black line over it. It reads poorly.

  - **A rail and a block are drawn in their colour,** as a wire is: the colour on top, with the same thin dark edge a wire has, so white and yellow still show.
  - **A rail with no colour** is hatched grey, as a wire with none is.

  *Where it is (build 0.8.81):* `Sheet.svelte`'s busbars under `{#if colourCheck}`, drawn before the parts.

  **To look at once built.** KS-01 sheet 1 with *Colour check*: the L1 to L3 rails brown, black and grey, the 24V red, the 0V black, each drawn as a wire of its colour is.

- [x] **E134. A part with a device has *Go to device* in its Properties.** *Built: PR 281.* *Missing. DE-89, DE-106. Raised and ruled 5 Dec 2026, on build 0.8.81.*

  **What's wanted.** *Your remark:* every part with a device needs a *Go to device* button in its Properties.

  - **In Draft, Layout and Design,** wherever a part's or plant's Properties name its device: ***Go to device*** opens *Devices…* on the *Project* tab with that device picked, so Properties edits it.
  - Design's *Devices →*, to the row where a device is picked, stays as it is: one picks a device, the other goes to it.
  - With no device, no button.

  **To look at once built.** KS-01 sheet 1: T1-62, SECONDARY and K1-30 each go to their device; a lamp with none shows no button.

- [x] **E135. A transformer's rating prints from its device.** *Built: PR 281.* *Fix. PT-13, PT-4 (E107's ratings). Raised 5 Dec 2026, on build 0.8.81.*

  **What's wrong.** T1-62's device says what it takes, gives and is rated at (400/24 V, 50 VA), but nothing prints on the sheet: E107 prints ratings from devices for breakers, isolators, fuses and contactors only. A transformer's rating is typed by hand, as T1-16's is.

  - **A transformer with a device prints its rating from it:** what it takes and gives and its VA, written as a hand rating is, *400/24V 50VA*. Its *Rating* box is greyed *From its device*, as a breaker's is.
  - **A power supply's the same,** by the same code, where its device has a rating.
  - **With no device, or a device with no rating,** the typed rating prints as now.

  **To look at once built.** KS-01 sheet 1: T1-62 reading *400/24V 50VA*; T1-16's typed rating as before.

- [x] **E136. A coil is a 2:1 box with its tag inside.** *Built: PR 281.* *Tweak. DR-16, PT-6, PT-7. Raised and ruled 5 Dec 2026, on build 0.8.81, with your sketch.*

  **What's wanted.** *Your sketch:* the coil redrawn as a rectangle twice as wide as it's high, 8.65 mm by 4.33 mm, with its tag inside at 2.5 mm. Wide enough for a sheet-column tag up to *K99-99*: a project of 100 sheets or more is rare, as a panel that size is split.

  - **Every coil:** a relay's, a contactor's and a timer's. A timer's function mark stays in its small box on the left.
  - **It stays 4 units from terminal to terminal** (E95). *A1* and *A2* sit clear of the box.
  - **The tag is split from the label:** it's drawn in the box, and drags by itself, apart from the label and cross-reference, for a tag that doesn't fit. The label stays to the left, dragged as now.
  - **The tag's place is kept in the file:** the format moves on and the examples are rebuilt.

  **To look at once built.** KS-01's coils on sheets 1 and 8, CP-02's alarm sheets, every coil printed: the tag in the box, the label beside it, nothing touching. A tag dragged out of the box and back.

- [x] **E137. A break is the drafting break line: past both edges, with one Z notch; Power's on the left, Controls' on the right.** *Built: PR 280.* *Tweak. DR-65, DR-75, DR-101. Raised and ruled 5 Dec 2026, on build 0.8.81, with your sketch. Turns round E121's size and E120's side.*

  **What's wanted.** *Your remark:* E121's one zigzag isn't noticeable. *Your sketch:* the box's end is a near-upright line that runs past the top and bottom edges, with one sharp Z notch just below the middle; the words sit beside it, *POWER BY OTHERS* right-aligned against a break on the left, *CONTROLS ON …* left-aligned against a break on the right.

  - **The line:** from a little past one edge to a little past the other, leaning slightly, with the Z part way: out to a point below the middle, back in past the line above it, and on. On the right it's the left one mirrored.
  - **Every break,** a plant view's and a module view's, by one piece of code (E121's).
  - **Which side** (ruled 5 Dec 2026): a break for power (*POWER BY OTHERS*, *POWER ON 1-8*, *POWER NOT DRAWN*) on the left; one for controls (*CONTROLS ON 5-6*, *CONTROLS NOT DRAWN*) on the right. Where that edge has terminals, the other free edge, as now.
  - **The words** right-aligned to a break on the left, left-aligned to one on the right, each against the box's edge. The address stays sheet-column, *ON 5-6* (ruled 5 Dec 2026).

  **To look at once built.** KS-01 sheet 1: the fan's Power view, its break on the right reading *CONTROLS ON 5-6*. Sheet 5: its Controls view, its break on the left reading *POWER ON 1-8*; the meters' *POWER BY OTHERS*. CP-02 sheet 12's two. Every module run's ends.

- [x] **E138. A changeover's switch arm has a small circle at its pivot.** *Built: PR 280.* *Tweak. DR (the contact). Raised and ruled 5 Dec 2026, on build 0.8.81, with your sketch.*

  **What's wanted.** *Your remark:* with no terminal numbers or labels to read by (the Streamlined view), a changeover's arm doesn't read as a switch arm. *Your sketch:* a small open circle where the arm roots.

  - **Changeovers only** (ruled 5 Dec 2026): a relay's, a timer's and a contactor's changeover contact, and a selector's changeover pole. A normally open or closed contact is as it is.
  - **On every sheet, full and streamlined:** it's part of the symbol, not something the Streamlined view adds.
  - Small, about half a millimetre across, at the arm's fixed end, the lead running into it.

  **To look at once built.** KS-01 sheet 8's changeovers (the relay's 31/32/34, the timer's, the contactor's); CP-02's alarm relays; streamlined, each still reads as a switch.

- [x] **E139. A plant view shows its maker and model, or *Generic*.** *Built: PR 294.* *Missing. DE-89, DR-95. Raised and ruled 7 Dec 2026, on build 0.8.86: the first of the next batch.*

  **What's wanted.** *Your remarks:* a plant view should show its maker and model, so the plant can be identified in the field. A tick, *Generic*, is for a placeholder plant that isn't a particular product yet.

  - **Maker and model** come from the plant's device (its *Maker* and *Part number*, DE-89), printed on **a line of their own under the description** (ruled 7 Dec 2026), the description's size, centred with it: `U1-8` / `Supply fan` / `Acme FX-200` (or `Generic`). Clear of the break and its words, which sit beside the box's edge.
  - ***Generic***, a tick on the plant item, **ticked by default** on a new plant (ruled 7 Dec 2026). Ticked, the view prints ***Generic*** where the maker and model would go, and the two fields are greyed out in Properties. Unticked, the device's maker and model print.
  - **Nothing else is hidden** (ruled 7 Dec 2026): the device's other details, its draw among them, stay as they are, for Simulate and the rest.
  - Plant and modules share one piece of code: a module view the same, its maker and model (or *Generic*) at the end of its title row above the box (`A3-23 · DI-8 · part of A2-5 · Generic`), as a module has no description line.

  *Where it is (build 0.8.86):* the plant view's tag and description lines (`drawView`, `src/core/symbols.ts`); the plant's Properties (`DesignProps.svelte`); its device (`plant.device`).

  **To look at once built.** A new plant: *Generic* ticked, its view reading *Generic*. KS-01 sheet 1's supply fan and sheet 5's damper actuator, unticked, each with a device: maker and model under the description, full and streamlined. Ticked again: *Generic*, the fields greyed in Properties.

- [x] **E140. No printing in colour: E131 withdrawn.** *Built: PR 284.* *Tweak. SC-9, SC-11, DR-33. Raised and ruled 7 Dec 2026, on build 0.8.86. Turns E131 round.*

  **What's wanted.** *Your remark:* if print supports colour, it pulls in full colour (label plates and the rest). Drop it: no colour printing at all.

  - **Print and Export PDF ask *Full* or *Streamlined* only,** as before E131. Every print is black and white.
  - **Out:** the *Black & white* / *Colour* choice, the `colour=1` print and PDF routes, and the sheet's print colour layer (`colourPrint`).
  - **Stays:** *Colour check* on screen, with E133's rails in their colour; wire and rail colour codes printed (E132); a logo prints as it is (an image, not a colour option).
  - The statements go back to black-and-white print (SC-9, SC-11, DR-33); E131 is marked withdrawn by E140 in the list.

  **To look at once built.** Print and Export PDF: the two choices only; KS-01 sheet 1 printed in black and white with its colour codes; *Colour check* on screen as in 0.8.86.

- [x] **E141. On the door layout a lamp says its colour in its lens, and a push button has a colour.** *Built: PR 306.* *Missing. LA (door parts), PT (lamp, push button). Raised and ruled 7 Dec 2026, on build 0.8.86, from a reference drawing's door sheet.*

  **What's wanted.** Prints are black and white (E140), and on the door layout a lamp's lens is filled with its colour, which prints as a flat grey: amber, red and green look alike. A push button says its colour nowhere.

  - **A lamp on the door layout** prints its colour code (*Rd*, *Ye*, *Gn*…) in the middle of its lens, over a light diagonal hatch, in place of the colour fill: the same on screen and in print, in every workbench that shows the layout. *Colour check* is Draft's and changes nothing here.
  - **In Simulate** a lit lamp still glows in its colour, and an unlit one is dim, as now; the code stays readable in both.
  - **A push button's colour is its device's** (ruled 7 Dec 2026): a *Colour* on a push button's device, set in Devices: black, red, green, blue, yellow, white. A button with no device, or a device that says none, is black (*Bk*). On the door layout the button reads *PB* with its code under it (*PB* / *Bk*), as the reference's *PB BLK*.
  - **The schematic says nothing of a push button's colour** (ruled 7 Dec 2026): it isn't relevant there. The part has no colour setting of its own.
  - The schematic's lamp codes are as they are (E26).

  - **No amber** (ruled 7 Dec 2026): yellow, *Ye*, is the colour; the lamp list stays red, yellow, green, blue, white.
  - **An emergency stop is only identified, for now** (ruled 7 Dec 2026): on the door layout it reads *ES* in its button, always (*E-STOP* would rarely fit at layout scale), with no colour code (it's always red), no colour setting and no yellow background drawn.

  *Where it is (build 0.8.86):* `GaLayer.svelte`'s door parts (the lens's fill from `LENS`); the lamp's `colour` and `LAMP_COLOURS` (`src/core/symbols.ts`).

  **To look at once built.** KS-01 sheet 11, the door: each lamp's code in a hatched lens, printed and on screen; lit in Simulate, glowing with its code. A push button whose device is green: *PB* over *Gn* in its button; the same button on its schematic sheet, no colour.

- [x] **E142. A lamp's test terminal can take its feed from a rail by name, with no wire drawn; and it's drawn as a stub with a dot.** *Built: PR 295.* *Missing. PT (lamp), DR-52, SM (lamp test), WN. Raised and ruled 7 Dec 2026, on build 0.8.86, from a reference drawing.*

  **What's wanted.** Every lamp with a test terminal needs the same wire drawn to the LT rail, which clutters a sheet of lamps. The reference draws a short stub out of the lamp's side ending in a small dot, *LT* above it, and no wire: the name says where it's wired.

  - **The lamp's test terminal is drawn as a short stub from the lamp's right side, ending in a small dot,** in place of today's third leg at the top beside *+V*. One symbol, both ways: the dot is its terminal.
  - **Its feed is *Wired* or *From a rail*,** a setting on the lamp beside *Lamp test terminal*. *Wired* (as today, and to start): a wire is drawn from the dot. *From a rail*: a rail's conductor is picked from a list, the rail's name prints above the stub (*LT*), and no wire is drawn or can be.
  - **The rail may be on any sheet** (ruled 7 Dec 2026). It must be drawn somewhere: that's where it gets its number and colour, and where the lamp test button feeds it.
  - **Set lamp by lamp** (ruled 7 Dec 2026), nothing filled in by itself; several lamps picked together are set together.
  - **Everything reads it as a drop onto that rail:** Simulate lights the lamp when the rail is live (E77, E117); the wire list has its wire, from the lamp's LT to that conductor, with the rail's number; numbering and colour as a drop's. Check warns where the rail picked isn't drawn anywhere.
  - **The rail's name prints above the stub and nothing else** (*LT*): no number, as a drop onto a rail prints none (E152). It's the rail's name, not a terminal's marking: a test terminal that's *Wired* prints nothing (E151), its stub and dot saying what it is.
  - **Only a lamp's test terminal** connects by name. No other terminal does: link ends are for the rest.

  *Left for the plan:* where the lamp's colour code goes now the stub is on its right (the reference puts it below right); the format moves on, and the fixtures' LT wires (CP-02's lamp sheets, KS-01 sheet 1) are re-laid to the new terminal, some as *From a rail* so both are cases.

  *Where it is (build 0.8.86):* the lamp's `test` leg and *LT* (`src/core/symbols.ts`); a lamp's test end in `supplyload.ts` and `sim.ts` (E117); `onBusbar` for a drop.

  **To look at once built.** KS-01 sheet 1: TESTED wired from its dot, ON 1 and ON 2 *From a rail* with *LT* and no wire; hold LAMP TEST, all three light. CP-02 sheet 2 and 11: lamps on other sheets fed from the LT rail by name. The wire list: a row for each.

- [x] **E143. A rail can be drawn as a *Feed*: just its name where a wire ends.** *Built: PR 296.* *Missing. DR-52, PT (rail). Raised and ruled 7 Dec 2026, on build 0.8.86, from a reference drawing and mock-ups (*Feed 1*, *Feed 2*).*

  **What's wanted.** To bring a supply to a part on another sheet today, a rail is drawn across the sheet or each wire takes a link arrow with its own tag and place. The reference ends the wires at the supply's conductor names under one bracket: cleaner, and it says only what matters, which rail feeds it.

  - **A rail's *Draws as* is *Rail* or *Feed*,** in its Properties; *Rail* to start. A feed is the same part: the same conductor, number and colour, the same in Simulate, Check, numbering and the wire list (a wire to it is a drop onto that rail).
  - **A feed draws no rail line** (ruled 7 Dec 2026): only the conductor's name and number, with one point a wire is drawn to. The wire ends at the name.
  - **Feeds of one supply placed side by side group by themselves:** one bracket round them and the supply's name beside it (*24VAC SUPPLY*), each keeping its conductor's name (**G**, **G0**). Dragged apart, they stand alone.
  - **No sheet reference** (ruled 7 Dec 2026): a rail doesn't say what sheet it comes from, and nor does a feed. *Go to*, in its Properties, lists where the conductor's rails are drawn.
  - **Switched back to *Rail*,** it's a line again with its wire still on it.
  - Check warns on a feed whose conductor has no rail drawn as a rail anywhere, or nothing feeding it.
  - Link arrows are as they are: for a wire between two parts on different sheets.

  **To look at once built.** KS-01: a controller's power terminals wired to two feeds, *G* and *G0*, under one bracket reading the supply's name; live in Simulate with the supply on; its wires in the wire list as drops onto those conductors. One switched to *Rail* and back.

- [x] **E144. Module views: every terminal the same width, its number in a box on the edge; a heavy outline with the name inside; *SPARE* under unused channels.** *Built: PR 293.* *Tweak. DR-65, DR-91, DR-95 (module views). Raised and ruled 7 Dec 2026, on build 0.8.86, from a reference drawing and mock-ups (*A*, *B*, *C*).*

  **What's wanted.** A module view's cell is as wide as its terminal's name, so a long name (*24VAC OUT*, *RS485 A*) stretches the module across the sheet. The reference's modules read better: a number in a square box where the wire lands, a short name over it, a heavy outline, the name inside.

  - **Every terminal is one width** (mock-up A): its number in a square box on the module's edge, where the wire lands; its name above the box, small, wrapping to two lines where it's long. The channel's bracket and name over them, as now.
  - ***SPARE* under a channel with nothing allocated or wired,** so an empty channel reads as meant.
  - **A heavy outline, and the module's name inside it,** in place of the title row above. Two layouts, **one choice for the whole controller** (ruled 7 Dec 2026), on the controller, every module view following it:
    - ***Name on top*** (mock-up C), **to start:** a band across the top inside the outline, tag, type and module on the left, the channel group's name on the right. Costs no width.
    - ***Name at the side*** (mock-up B): a block inside on the left. Looks most like the device; costs width.
  - **A module view's terminals are on its bottom edge only** (ruled 7 Dec 2026), so the name band on top always has its room.
  - **Plant views take the look too** (ruled 7 Dec 2026; one piece of code): the heavy outline, each terminal's number in its box on the edge, its short name beside the number inside the box. Plant keeps terminals on any side.
  - **A plant's name stays outside its box** (ruled 7 Dec 2026), as terminals may be on any edge: its tag, description and E139's maker and model line, where they are now.
  - **A plant view's *Text* is *Under* or *Down*,** in its Properties; *Under* to start, set view by view (several picked are set together). *Down* writes the tag, description and maker line as vertical lines side by side below the box, reading upwards, their ends against the box, so small plant (a row of sensors) sits side by side at terminal spacing. Not offered where the view has terminals on its bottom edge.
  - What a view says of its other views (E85, E91) and E139's maker and model go in the name band or block.

  *Not in this entry:* brackets for where terminals physically sit (top row, bottom row): terminal numbers match the device already; chain stubs to the module before and after (drawn on mock-up C): left out (ruled 7 Dec 2026), as a module view has its break line.

  *Left for the plan:* the format needn't move (it's drawing only), but every module view on the fixtures changes size, so their sheets are re-laid.

  **To look at once built.** KS-01 sheet 5's UIO and DI: equal cells, long names wrapped, *SPARE* under spare channels, the name band on top. Sheet 3's flow switch and temperature sensor set to *Down*, side by side; the damper actuator *Under*; the meters (terminals on every side) with their names outside. The controller set to *Name at the side*: every view follows. CP-02's module sheets 20 to 26 narrower than before.

- [x] **E145. A smaller earth.** *Built: PR 288.* *Tweak. PT (earth). Raised and ruled 7 Dec 2026, on build 0.8.86, from a reference drawing and the mock-up (*Earth, network port, data cable*).*

  **What's wrong.** The earth draws far too large: bars 2.4 units (about 4.4 mm) wide on a 2 unit stem, bigger than the terminal it hangs from.

  - **About 2.6 mm wide on a 1.8 mm stem:** bars 1.4, 0.9 and 0.4 units, 0.3 apart, a 1 unit stem. As the mock-up.
  - **Every earth type by the same measure:** protective (its circle), functional, chassis, equipotential.
  - Its terminal moves with the shorter stem, so earths on the fixtures are re-laid.

  **To look at once built.** KS-01's earths against the terminals they hang from; each type placed side by side.

- [x] **E146. A network port reads as one.** *Built: PR 288.* *Tweak. PT (ports). Raised and ruled 7 Dec 2026, on build 0.8.86, from the same mock-up.*

  **What's wanted.** The Ethernet port is a square with a slot. It's to be a socket: its outline, the latch's step at the edge, and a row of pins inside, as the mock-up. Black line only; its size as now, so nothing beside it moves. The USB ports are as they are.

  **To look at once built.** A controller's and a switch's ports on the network sheets of CP-01 and CP-02.

- [x] **E147. Data cables are dotted, not dashed.** *Built: PR 288.* *Tweak. DR (wire kinds), network drawing. Raised and ruled 7 Dec 2026, on build 0.8.86, from the same mock-up.*

  **What's wrong.** A data cable is drawn dashed, as a field wire is, so the two look alike on a sheet.

  - **A data cable is drawn dotted** (round dots, evenly spaced), for data cables only: a network cable between ports. Field wires stay dashed.
  - The same in the legend, in *Colour check* and on a print.

  - **A comms cable's cores (RS485, drawn as wires in a screened cable) stay dashed,** as field wires are (ruled 7 Dec 2026): no change.

  **To look at once built.** CP-01's and CP-02's network sheets: cables dotted; a field wire beside one, plainly different.

- [x] **E148. A lighter link end.** *Built: PR 288.* *Tweak. DR-34 (link ends). Raised and ruled 7 Dec 2026, on build 0.8.86, from the mock-up (*Link ends*, the middle one).*

  **What's wrong.** A link end is a tall open arrow with two lines of text, heavy for what it says.

  - **A small open arrowhead** at the wire's end, about a third of today's size, and **one small line of text** beside it: what it goes to, then its place, `DI1 (6-34)`.
  - Everything a link end does stays: its place, double-click to follow it, its pair.
  - Its terminal stays where it is, so no wire moves.

  **To look at once built.** KS-01 sheets 3 and 5, CP-02's link pairs: each lighter, its place still read at a glance; double-click still goes there.

- [x] **E149. One earth: a built-in Earth conductor, an earth rail that looks like one, and earth bars on the layout.** *Built: PR 297.* *The bar reworded 7 Dec 2026: no tag, its holes counted by Check.* *Missing. PT (earth, rail), LA (layout parts), CK. Raised and ruled 7 Dec 2026, on build 0.8.86, from a reference drawing and a photo of a panel's earth bars.*

  **What's wanted.** Every panel has one earth, but Ferrule has none of its own: an earth rail is a rail on whatever conductor is named for it, drawn solid like a supply's, and an earth terminal's role is only drawn. The reference draws an earth bar as a thin dash-dot rail, *E BAR* with an earth symbol at its end, the cable screens dropping onto it. On the panel, earth bars are lengths of copper with studs for ring crimps, one beside each terminal strip, as many as the panel needs.

  - **One *Earth* conductor, built in** (ruled 7 Dec 2026): every project has it, with no supply to set up, no voltage and no load. *An exception, on your word, to "nothing is built in": every panel has exactly one.* Every earth symbol, every terminal with the Earth role and every earth block is on it. A separate clean earth, where a job has one, is an ordinary conductor of your own naming.
  - **An earth rail** is a rail on that conductor, drawn any number of times on any sheets. It draws as **a thinner dash-dot line** (long dash, dot: not field wires' dashes, not data cables' dots, E147), **the small earth symbol (E145) beside its name**. Screens and earth wires drop onto it as onto any rail. Drawn as a *Feed* (E143), it's the earth symbol and its name at the wire's end.
  - **An earth bar is a part of its own on the layout** (ruled 7 Dec 2026, not the earth block, which is a terminal part with a set number of terminals): a copper bar on a backplate, placed as many times as wanted. **It has no tag** (ruled 7 Dec 2026), as a screen has none.
  - **Its Properties are its size and its holes:** length, width and thickness, the number of connection points along it, and their size (*M5*, say). They start as a bar commonly found in a panel (my call, from the sheet you sent, to change freely): 450 mm long, 15 × 5 mm, 20 points, M5. Drawn to size, its points along it at an even pitch, a fixing at each end. It can have a device (maker, part number) for the bill of materials, as any part can.
  - **Check counts the holes** (ruled 7 Dec 2026), a warning: how many earth connections the drawing has to land on a bar (each wire and screen that ends on an earth rail or an earth symbol, once), against the connection points of the bars drawn on the layout. *34 earth connections; the layout's bars have 20 points: 14 short*, and with no bar drawn, *34 earth connections and no earth bar on the layout*. Quiet when there are enough.
  - **An earth rail on a sheet doesn't name a bar:** which bar a wire lands on is the builder's, and the wire list says *Earth*.
  - **Check** can say what's not earthed: a screen or an Earth terminal with nothing on it. *Left for the plan:* which of those are findings and which are only information.

  *Left for the plan:* what counts as one earth connection where several wires share a crimp; the format moves (a conductor every file holds, and a new part).

  **To look at once built.** A new project: *Earth* there, nothing to set up. KS-01 sheet 3: an earth rail under the meters, dash-dot with its symbol, the RS485 screen dropped onto it. KS-01 sheet 12, the backplate: two earth bars of different lengths beside the terminal strip, untagged, their points drawn. Check: the count of earth connections against the bars' points, short until a second bar is drawn.

- [x] **E150. Build notes in the Panel data table: build rows, rows of your own, and a heading you can type.** *Built: PR 300.* *Missing. AN (Panel data, v0.7 E34). Raised and ruled 7 Dec 2026, on build 0.8.86, from a reference drawing's notes table.*

  **What's wanted.** The Panel data table's rows are the assembly's electrical ratings, with only *Degree of protection*, *Form of internal separation*, *Enclosure* and *Weight* of how it's built. The reference's notes table says what the builder and installer need: what the enclosure and plates are made of, its finish, and where cables come in.

  - **More rows to tick,** none ticked to start: *Enclosure material* (mild steel), *Enclosure finish* (RAL 7035), *Mounting plate* (galvanised steel), *Gland plate* (top, aluminium), *Mains cable entry* (top), *Controls cable entry* (top), *Outgoing cables* (top), *Mounting* (wall), *Plinth* (100 mm), *Door type* (single, plain; glazed), *Door hinge* (left), *Lock* (key type, padlockable), *Weather protection* (rain canopy), *Ventilation and cooling* (fan and filter), *Anti-condensation heater*, *Lifting eyes*. They say what the enclosure is, so whoever orders it knows what to buy (ruled 7 Dec 2026).
  - **Rows of your own:** *Add row* on the table; its name and value typed, printed with the rest, moved up and down among them.
  - **Its heading can be typed** (*PANEL DATA* to start), so a second table can read *BUILD NOTES*: each table keeps its own ticks, as now.
  - **Nothing is filled in or checked,** as the table's rule is (v0.7 E34). A preferred set goes in a template.

  *Where it is (build 0.8.86):* `PANEL_DATA_ROWS` and the table's drawing (`src/core/annotations.ts`).

  **To look at once built.** KS-01's cover or layout sheet: a second table headed *BUILD NOTES* with the build rows and one row of your own; the first table as it was.

- [x] **E151. Parts don't print their terminal markings; a contact says its pole in its tag; a lamp's terminals are C, S and T.** *Built: PR 291.* *Tweak. PT (coil, contact, lamp and the rest), DR-34, WN. Raised and ruled 7 Dec 2026, on build 0.8.86, on the print trial.*

  **What's wanted.** *Your remarks:* a part's terminal markings (a coil's *A1* and *A2*, a contact's *11*, *12*, *14*, a lamp's *+V* and *−V*, a breaker's *1* and *2*) are clutter: the same on every part, and of no use to anyone competent reading the sheet. The reference prints none, and says a contact's pole in its tag (*FR1/1*).

  - **No terminal markings are drawn on parts,** on any sheet, screen or print. One way of drawing, with no switch to show them (ruled 7 Dec 2026).
  - **A contact's tag says its pole:** `K2-12/2`, the coil's tag, a slash, the pole (ruled 7 Dec 2026: a slash, as a colon is a terminal's in the wire list). **The pole is the one the contact has now, behind the scenes** (ruled 7 Dec 2026: not renumbered left to right): the pole its terminals are on today (terminals *21*, *22*, *24* are pole 2), kept exactly as it is and set where it's set now. Changing a contact's pole, as when the panel is found wired to another (*R102/1 needs changing to R102/6*), is one edit in its Properties. A contactor's main poles and auxiliaries the same.
  - **The terminals stay in the project,** numbered as now, for the wire list, numbering and Verify (v0.9): a wire's end is written `K2-12/2:14`, or `K2-12:A1` for a coil. Nothing is lost but what's drawn.
  - **A lamp's terminals are *C* (common), *S* (signal) and *T* (test input)** in place of *−V*, *+V* and *LT*, so a wire's end reads `P1-34 (C)`. On the sheet the test terminal's stub is E142's.
  - **Still drawn, as they're what's wired:** a terminal strip's numbers, a plant view's and a module view's terminal numbers and names (E144), a rail's and a feed's names.
  - The contact table and cross-references name poles the same way (`/1`, `/2`).

  *Left for the plan:* what Properties shows of a part's terminals now they're not on the sheet; the format moves on (the lamp's terminal names, a contact's pole).

  **To look at once built.** KS-01 sheet 8: the relay's contacts tagged `/1`, `/2`, `/3`, no terminal numbers, the changeover read by its pivot (E138). Sheet 1: coils with no *A1*, *A2*; lamps with no *+V*, *−V*. The wire list: each end with its terminal, a lamp's as *C*, *S* or *T*.

- [x] **E152. No Streamlined view: E127 to E130 withdrawn.** *Built: PR 284.* *Tweak. DR-102, SC-9, SC-11, WN-2. Raised and ruled 7 Dec 2026, on build 0.8.86. Turns E127, E128, E129 and E130 round.*

  **What's wanted.** *Your remark:* with terminal markings gone from the drawing (E151), the Streamlined view has no job. One drawing, drawn one way.

  - **Out:** the *Streamlined* switch, the *Full* or *Streamlined* question on Print and Export PDF (with E140, they ask nothing), the `streamlined=1` routes, *Streamlined view* in the footer, and the rule that hid things (`streamlinedHides`).
  - **The one drawing shows what *Full* showed,** less E151's terminal markings: every part's tag (lamps' and breakers' too, for now, ruled 7 Dec 2026), ratings, wire colours and rail colour codes (E132).
  - **A drop onto a rail or a block prints no number, on any drawing** (ruled 7 Dec 2026, E130's rule made general): the rail's number is at its end, and a wire straight onto it with no number of its own can only be the rail's. Its colour isn't printed either, unless set by hand to differ from the rail's. The wire list has both.
  - **Stays:** the serial in the footer (E7), `S/N 482-1390-576` alone.
  - DR-102 is withdrawn; SC-9, SC-11 and WN-2 go back to one print.
  - **A drop onto a rail or block with no number of its own keeps its own number** (left as built, ruled 8 Dec 2026, after 0.8.118): with none, the wire would have no number at all.

  **To look at once built.** No *Streamlined* button in Draft, Annotate or Simulate; Print and Export PDF go straight ahead; the footer reads the serial alone.

- [x] **E153. Wire numbers read across, and tags and numbers are 2.3 mm.** *Built: PR 298.* *Tweak. WN (wire labels), DR-16, `TEXT_MM`. Raised and ruled 7 Dec 2026, on build 0.8.86, on the print trial (option B, with a smaller size).*

  **What's wanted.** *Your remarks, on the printed trial:* a wire's number is easier read across than up its wire; option B, always. And tags and numbers a little smaller than 2.5 mm, not as small as 2.0 mm, which came up small in Ferrule's font.

  - **A wire's number is written upright on every wire,** vertical legs too: beside the wire, never turned along it.
  - **It's placed where it has room:** left of its leg, else right, else moved along the leg; where it still sits on another wire or a part, Check says so, as it does for labels now. It can still be slid by hand (E87).
  - **A wire's colour code keeps its own place along the wire** (ruled 7 Dec 2026), where it sits now, apart from the number, and **is written upright too**: beside the wire, not turned along it.
  - **Tags, wire numbers, terminal numbers and rail names are 2.3 mm** (`TEXT_MM.tag`, from 2.5). *2.3, not 2.4: ruled 7 Dec 2026.* Labels and detail stay 1.8 mm.
  - The coil's box (E136) keeps its size: the tag has a little more room in it.

  *Left for the plan:* the gaps sized for a number read up the wire (the interlock chain 7 apart, E95) are looked at again: a number read across needs width, not length. Every sheet of the fixtures is re-laid where numbers clash.

  **To look at once built.** KS-01 sheets 1 and 9 and CP-02 sheet 12, printed: every number upright, none on a wire or a part; the chain on sheet 9.

- [x] **E154. A coil's table names poles, not terminals.** *Built: PR 291.* *Tweak. `contactTablePrims` (`src/core/xref.ts`), the coil table's statements. Raised and ruled 7 Dec 2026, on build 0.8.86, from your sketch over the drafts. Follows E151.*

  **What's wanted.** *Your sketch:* the table keeps its shape (the coil's tag over it, a rule under the tag, a line down between the columns) and each row reads pole and kind on the left of the line, the place on the right:

  ```
       K8-8
  /1 NO | 8-16
  /2 NC | 8-16
  /3 CO | 8-22
  /4    | SPARE
  ```

  - **A row is its pole, its kind and its place.** The pole is written as in the contact's tag (`K8-8/2`, E151): `/1`, `/2`. The kind is `NO`, `NC` or `CO`. Terminal numbers (`11-14`, `31-32/34`) go from the table.
  - **The coil's tag stays over the table,** wherever the table sits.
  - **An unused pole has a row:** its pole on the left, no kind, *SPARE* on the right. Only where the coil's device says how many poles it has; a coil with none lists the contacts drawn.
  - **Rows are in pole order.**
  - **The text is 1.8 mm,** as labels are (it's smaller now), all of a row one size.

  **To look at once built.** KS-01 sheet 8: the three tables, each row a pole, a kind and a place, nothing run together; a spare pole on a coil whose device has more poles than are drawn.

- [x] **E155. A rail's colour code slides along the rail, apart from its name.** *Built: PR 292.* *Tweak. DR-52, `colourCode` (E132). Raised and ruled 7 Dec 2026, on build 0.8.86, from a screenshot: a rail's end among a column of lamps, its name and its code both on a lamp's tag.*

  **What's wanted.** *Your remark:* the colour on the rail needs to be a label of its own, moving independently of the rail's name. Not a free label: it slides along the rail, as a wire's colour does.

  - **A rail's colour code is its own label,** dragged along its rail and nowhere else. Moving the rail's name doesn't move it, and moving it doesn't move the name.
  - **It starts where it is now** (above each end of the rail, E132), written upright (E153).
  - **One at each end, each slid on its own** (my call, as E132 drew two): a long rail still says its colour at both ends.
  - Where it's slid is kept in the file. Where it sits on a part or a wire, Check says so, as it does for a wire's label.

  **To look at once built.** A rail ending beside a part: its code slid clear, the name left where it was; the name moved, the code left where it was.

- [x] **E156. A row of a coil's table is followed on a double click.** *Built: PR 285.* *Fix. The coil table's click (`Canvas.svelte`, `ElementView.svelte`). Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* a double click is what goes to a target everywhere else; a single click on a coil's table takes you straight there. For consistency it's a double click.

  - **A single click on the table selects it** (so it can be dragged, as now) and goes nowhere.
  - **A double click on a row goes to that contact** and highlights it, as a double click on a link end or a cross-reference does.

  **To look at once built.** KS-01 sheet 8: click a row, nothing moves; double click it, the contact is shown and highlighted.

- [x] **E157. A break mark stands clear of the terminals.** *Built: PR 289.* *Fix. `breakLine` (`src/core/symbols.ts`, E137). Raised and ruled 7 Dec 2026, on build 0.8.86, from a screenshot: a view's Power break on its right edge, its kink across the last terminal (PE).*

  **What's wanted.** *Your remark:* not enough room between the terminals and the break mark; it's moved out so it doesn't overlap them.

  - **The broken edge sits far enough out that its kink clears the last terminal's box,** with the gap a terminal has to an unbroken edge. The kink reaches 0.6 inward now, so the edge moves out by at least that.
  - On all four sides, plant and module views alike (one piece of code).
  - The words beside the break (E137) move out with it.

  **To look at once built.** KS-01's broken views and CP-02's drive: no break line on a terminal's box or its name. *This moves every broken view on a print.*

- [x] **E158. Simulate's figures follow a device edited while it runs.** *Built: PR 286.* *Fix. `Simulator` (`src/web/sim.svelte.ts`), `loadworker.ts`, `EditorView.svelte`. Raised 7 Dec 2026, on build 0.8.86: a transformer's efficiency changed, and what its primary draws didn't move.*

  **What's wanted.** *Your remark:* changing a transformer's efficiency doesn't change what its primary draws at all.

  *Read at 0.8.86:* the sum is right (a secondary's load passes up divided by its device's efficiency, and the tests hold it), but Simulate takes its copy of the project once, on entering, and its worker keeps that copy. A device edited with Simulate on (its efficiency, rating, draw or what it gives) isn't seen until Simulate is left and entered again.

  - **A change to a device, or to which device a part has, is seen by Simulate at once:** the figures are worked out again from the project as it now is, without leaving Simulate and without the simulated state being reset.
  - Nothing else of Simulate changes; the sum stays off the drawing's thread (E107).

  *Confirmed 7 Dec 2026:* the figure moved once Simulate was left and entered again; it's the kept copy.

  **To look at once built.** KS-01, Simulate on, the Devices window open: set the transformer's device to 80% and Mains' load rises by a quarter of the transformer's share as you type.

- [x] **E159. No break for a section a plant item doesn't have.** *Built: PR 289.* *Fix. `symbols.ts` (the view's break and its words, E112, E137), `modules.ts`. Raised and ruled 7 Dec 2026, on build 0.8.86, from a screenshot: a duct heater with Power terminals only, its Power view broken on the right with *CONTROLS NOT DRAWN*.*

  **What's wanted.** *Your remark:* a plant item with no controls shouldn't show the break.

  - **A view is broken, and says *… NOT DRAWN* or *… ON 5-3*, only for a section that has terminals.** A plant item with no Controls terminals draws its Power view whole, with a plain edge; the same the other way round.
  - Properties' line for the other section isn't shown either, and Check doesn't ask for a view of it.

  **To look at once built.** KS-01: a plant item with power only, its view closed on all four sides.

- [x] **E160. A device is edited in the Devices window.** *Built: PR 301.* *Tweak. The Devices window (E114), `DeviceProps.svelte`. Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* the Devices window floats over Simulate, which is very good, but a device can't be edited from it. Its properties should be in the window, so they're edited there.

  - **The Devices window shows the selected device's properties** (what `DeviceProps` shows now: name, maker, part, kind, size, what it takes, gives and draws, its rating, efficiency, poles, what it prints), beside or under its table, and they're edited there.
  - **One place:** the same piece of code as the Properties panel's, not a second form; where the panel shows them now it still does.
  - With E158, a figure changed here moves Simulate's figures behind the window at once.
  - A device is still edited where it lives, project or library, and synced only by hand (E114).

  **To look at once built.** Simulate on, the Devices window over it: pick a device, change its draw in the window, the figures behind move.

- [x] **E161. A plant item's Properties says where its device is edited.** *Built: PR 301.* *Tweak. Plant's Properties. Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* a plant item's device details can't be changed from plant, only in Devices. That's fine, but it isn't clear: there's a link, and it isn't obvious what it's for.

  - **The device's details in a plant item's Properties are shown as read only,** greyed as things that can't be changed there are, **under one short line:** *Set on its device. Edit in Devices →*, the arrow the link there is now.
  - The same line wherever a part's Properties shows its device's details and can't change them.

  **To look at once built.** A plant item with a device: the line, the greyed details, and the link opening Devices on it (E162).

- [x] **E162. *Devices →* scrolls to the device it selects.** *Built: PR 285.* *Fix. The Devices window's table. Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* clicking *Devices →* opened Devices on the plant's device and selected it, but didn't scroll to it, so there was no telling what was selected.

  - **The selected row is scrolled into view,** whenever the window is opened on a device or a device is selected from outside it (*Go to device*, E134, too).

  **To look at once built.** A project with more devices than the table shows: *Devices →* on one near the bottom, its row in view and highlighted.

- [x] **E163. A wire can be started from any point on a wire.** *Built: PR 287.* *Bug. `connect` (`src/core/ops.ts`, `segmentAt`). Raised 7 Dec 2026, on build 0.8.86, from a screenshot.*

  **What's seen.** A wire drawn from a point on a wire to a contact's terminal was refused: *That point isn't on a wire*. The point was on a line's wire where another wire turns and a third crosses close by, on a three-phase supply's drops.

  **What's wanted.** Where the pointer shows a wire can be joined, joining it works: on a straight run, at a corner, at a hop, and beside a crossing. *Not yet reproduced: found on the fixtures, or on a scratch project rebuilt from the screenshot, before it's fixed; if it can't be, the project is asked for.*

  **To look at once built.** KS-01, a case of its own: a wire started at a corner, at a hop and beside a crossing, each joined with a junction.

- [x] **E164. Simulate has a *Devices* button, and its *no draw set* line opens Devices.** *Built: PR 301.* *Tweak. Simulate's bar, `SimPanel.svelte` (the *no draw set* line, E118), the Devices window (E114, E160). Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* *30 loads have no draw set: they count as 0. Pick them* only highlights a simulated part. It should open Devices, so they're edited inside Simulate; and Simulate's top bar could do with a *Devices* button.

  - **A *Devices* button on Simulate's bar** opens the Devices window, floating over Simulate, as the one elsewhere does. One window, not a second.
  - **The *no draw set* line's button opens that window on the devices whose draw isn't set,** sorted to the top (the table marks them *Not set*, amber, already), the first selected and scrolled to (E162), ready to type in (E160).
  - **A load with no device at all can't be listed there** (my call): the line counts those apart (*12 have no device*), and its button steps through them on the drawing, as it does now, so each can be given one.

  **To look at once built.** KS-01 in Simulate: the button on the bar; the line's button opening Devices on the unset draws; one typed, the count falling by the loads that use it (E158).

- [x] **E165. Check says when a three-line load takes the line-to-neutral voltage and has no neutral.** *Built: PR 305.* *Missing. CK (a new statement), beside E124's and the *takes* finding (`src/core/supplies.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86, on a heater with L1, L2, L3 and N; widened the same day, on a drive with U, V, W and PE whose device takes 230 V and drew no finding on a 400 V supply.*

  **What's wanted.** *Your ruling, on the table put to you:* neither voltage is wrong by itself; it's what the device takes against its neutral.

  | Its device takes | N wired | No N: not wired, or no such terminal |
  |---|---|---|
  | The voltage between lines (400 V) | nothing said | nothing said: it's across lines |
  | The voltage line to neutral (230 V) | nothing said | **a warning:** *U1-8 takes 230 V AC; with no neutral it's across 400 V* |
  | Anything else | the *takes* finding, as for any load | the same |
  | Not set | nothing said | nothing said |

  - **A plant's power input with three Lines is read at the voltage between its lines unless a Neutral of its own is wired,** on a three-phase supply, with every switch closed, as E124's is. The motor part the same: it has no neutral, so it's always between lines.
  - **One warning a load.** Where the *takes* finding would say the same of the same load, only one of them is given.
  - **An N on nothing is never a finding by itself:** a balanced heater leaves it empty.
  - A line missing stays E124's (*L3 isn't on a line*), seen working on the heater.
  - This is wiring, not loads: it's Check's, and reads no draw or rating.

  *For the plan:* why the *takes* finding says nothing of a three-line input today wasn't traced (it reads between two ends of a load); that's read first, on KS-01, and this is built into it, not beside it.

  **To look at once built.** KS-01, cases of their own: the heater's device at 230 V with N off, the warning; N wired, none; at 400 V, none either way; a drive with no N terminal at 230 V on the 400 V supply, the warning.

- [x] **E166. A transformer's *Rating* box says *From its device*.** *Built: PR 285.* *Fix. `symbols.ts` (the transformer's `rating`, E135). Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* a transformer doesn't say its rating is from its device as a circuit breaker does; the breaker's is clearer.

  - **Where a transformer's rating prints from its device** (E135), its own *Rating* box is greyed and reads *From its device*, as a breaker's is (E107). With no device, or one that says no rating, it's typed as now.
  - The same on a power supply, wherever its rating is its device's.

  **To look at once built.** KS-01's T1-62: the greyed box; its device taken off, the box typed in again.

- [x] **E167. A fused terminal has a rating, read against its load as the rest are.** *Built: PR 302.* *Tweak. SM-22, DE-89, PT-4; `supplyload.ts` (`fusedTerminal`), `deviceOver`. Raised and ruled 7 Dec 2026, on build 0.8.86. Turns round E107's ruling of 5 Dec 2026 (*shows its load and is never checked*).*

  **What's wanted.** *Your ruling:* it helps, making a bill of materials up front, to set a fuse's rating and check it against a value. A fused terminal comes into line with the rest.

  - **A fused or switched fuse terminal has a *Rating* box and takes its device's *Rated current (A)*,** as a fuse does: from its device where that says one (the box greyed, *From its device*), else typed.
  - **Simulate reads its load against it:** *max 1.2 of 2 A*, amber over it, with the panel's warning line, as for a breaker. With no rating it shows its load and never warns, as any part does.
  - **The rating prints with the terminal,** where its label carried it until now; the label is a label again.
  - **The bill of materials gives each fused terminal's fuse rating.**

  *For the plan:* where the rating is kept on a terminal that's one way of a strip, and KS-01's fused terminals (their labels' ratings move to the box; the test that holds *never read against a rating* is turned round).

  **To look at once built.** KS-01's fused terminal in Simulate: *of 2 A* after its load; loaded past it, amber.

- ~~**E168. A wire can be drawn under a coil's table.**~~ *Not wanted: struck through, ruled 8 Dec 2026, after 0.8.118 (the wire tool already takes no click from a table; what went round one was the router, and that stays as E74 has it). Bug. `Canvas.svelte` (what the pointer hits), the contact table. Raised and ruled 7 Dec 2026, on build 0.8.86, from a screenshot: a wire taken round a coil's table because it couldn't go through where the table is.*

  **What's wanted.** *Your remark:* a wire can't be routed under a table: the table is on top and takes the pointer.

  - **With the wire tool on, a table takes no click:** a wire is started, turned and ended under it, and a wire or terminal under it can be joined.
  - **With Select, a wire under a table can still be picked** where it shows outside the table; on the table itself, the table is picked, as now.
  - A wire across a table's text is a clash for Check, as a wire across a label is; the table is dragged clear.

  **To look at once built.** KS-01 sheet 8: a wire drawn straight through a table's place.

- [x] **E169. The marker list says *Panel wire* and *Field core*.** *Built: PR 285.* *Tweak. `groupMarkers` (`src/core/schedules.ts`), the Schedules window. Raised 7 Dec 2026, on build 0.8.86; the wording is my call.*

  **What's wanted.** *Your remark:* KS-01's list reads *3-11, 2, core*, under *Type*, for a number that's on a field cable only. Does it mean *field*?

  It does: the row counts the markers to make for that number, and says whether they go on a panel wire or on a field cable's cores. *wire* and *core* don't say that.

  - **The column reads *Panel wire*, *Field core*, or both** (*Panel wire, field core*), and its heading says what it is: *Goes on*.

  **To look at once built.** KS-01's marker list: 3-11 as *Field core*.

- [x] **E170. Check's three-line warning says what the terminal is on.** *Built: PR 305.* *Tweak. `lineChecks` (`src/core/supplies.ts`, E124). Raised 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* *M6-66: W isn't on a line* came up with W wired to a line. Should it say something more exact?

  *Read at 0.8.86:* two terminals on one line of the same supply are named (*U and W are both on L1*). *Isn't on a line* is said of a terminal on anything else: a neutral, a line of a single-phase or another supply, or nothing that's fed. It doesn't say which.

  - **The warning names what the terminal is on:** *W is on N*; *W is on Controls L, not a line of Mains*; *W isn't wired to a supply*.
  - *If W was on a line of the same three-phase supply as U and V and still read* isn't on a line*, that's a fault in the reading: the case is rebuilt on KS-01 first.*

  **To look at once built.** KS-01's motor cases: each wrong wiring, its own words.

- [x] **E171. A contact's tag and label stay put when it's operated in Simulate.** *Built: PR 287.* *Bug. The tag block's place (`tagBlockRect`, `ElementView.svelte`). Raised 7 Dec 2026, on build 0.8.86, from two screenshots: a door switch's tag and *DOOR CLOSED* a step to the right once operated, onto the contact.*

  **What's wanted.** *Your remark:* the label moves when the switch is actuated.

  - **A part's tag and label are placed from the part as drafted,** whatever state Simulate draws it in: only the blade moves.

  **To look at once built.** KS-01 in Simulate: each kind of contact operated and released, its text still.

- [x] **E172. *Follows* picks from a list that can be searched.** *Built: PR 285.* *Tweak. A point's *In Simulate*, *Follows* (Properties). Raised and ruled 7 Dec 2026, on build 0.8.86, from a screenshot: the list a plain drop-down, its names cut short.*

  **What's wanted.** *Your remark:* with a large list it's unusable; it needs a proper drop-down, with some ordering and filtering.

  - **The list opens wide enough to read each line in full:** the item's tag, its description, and the point (*PSU-01, 24 V DC power supply, 24V out*).
  - **A box at its top filters as you type,** on tag, description or point.
  - **In order:** grouped by kind (plant, then parts on the drawing), each group by tag, in natural order (2 before 10).
  - The same list wherever a condition picks a thing: each line of *+ and/or…*, and an interlock's and an expectation's.
  - What's picked shows its tag first in the closed box, so it reads when cut short.

  **To look at once built.** CP-02, a plant point's *Follows*: type a tag, the list narrows to it.

- [x] **E173. A rotary isolator on the door draws a grip handle.** *Built: PR 306.* *Tweak. The isolator's layout part (`ga.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86, on the drafts (the filled one, with today's marks).*

  **What's wanted.** *Your ruling:* the filled draft, with *0* and *I* and not *OFF* and *ON*; a bit of charm, for no real downside.

  - **In its plate, as now: a collar of two rings, and a tapered grip handle through the hub,** filled, its narrow pointer end at the mark it's turned to, a line on that end, and a padlock slot in the broad end.
  - **The marks stay *0* at the top and *I* at the right,** each with a short tick on the collar.
  - **In Simulate the handle turns** to *I* when it's switched on, as the bar does now.
  - Its size, its tag under it and what it takes on the door don't change.

  **To look at once built.** KS-01's door and CP-01's: the handle at *0*; in Simulate, turned to *I*.

- [x] **E174. A plant point that's a power input and a backup output: *power in/out*.** *Built: PR 303.* *Missing. Plant's point forms (DE), SM-20, SM-21; `sim.ts` (`compile`), `supplyload.ts`. Raised and ruled 7 Dec 2026, on build 0.8.86, on a UPS wired across a 24 V bus and made to work with *Follows*.*

  **What's wanted.** *Your ruling:* one more kind of point, for a UPS or buffer module that sits across the bus it backs up. Today it's drawn as an output following the power supply going off: the power supply never sees it as a load, and it holds the bus up with no battery.

  - **A new form of plant point, *power in/out*,** beside *power input* and *power output*. It's a backup source: it gives only when nothing else feeds its wires.
    - **While another source holds its wires live, it's a load:** its item's draw counts on that source, as a power input's does.
    - **When none does, and its item has a power input that's live** (its *Battery*), **it's a source:** it feeds its wires, and what they draw passes up to that input, divided by its device's efficiency.
    - **With no live input behind it, it gives nothing** and the bus is dead.
  - **Nothing is set in *Follows*:** it changes over by itself. *Clicked* and *Follows* aren't offered on it.
  - **Worked out in one more pass, with no timers:** what's live with every backup point left out; then each backup point whose wires are dead and whose input is live comes on. Nothing blinks and nothing chatters.
  - **An output's load passes up to whichever of its item's inputs is live** (the first that is, in the item's order), where today it's always the first. That's what a UPS with separate *In*, *Out* and *Battery* needs, and it's the same rule the in/out point uses for its battery.
  - **A battery stays a source.** Charging it is the UPS's own draw; no terminal of a battery runs both ways.
  - **Not shown:** how long a battery lasts. The bus is held for as long as the input behind the point is live.
  - Check's findings that read sources and loads (*takes*, *gives*, a load nothing feeds) read an in/out point as either, whichever it's wired as; two backup points on one bus with nothing else is no fault.

  *For the plan:* the changeover is tried first on a scratch project (a power supply, a UPS across the bus, two batteries, a lamp): mains on, mains off, batteries off, mains back. Two backup points on one bus, and a backup point feeding another's input, are tried before it's built on.

  **To look at once built.** KS-01, a case of its own: mains on, the UPS's draw in the power supply's figures and the lamp lit; mains off, the lamp still lit and its draw on the batteries; batteries taken off, the lamp out.

- [x] **E175. A wire's *Auto* line says the colour picking it gives.** *Built: PR 287.* *Bug. `autoColourOfLeg` (`src/core/legcolours.ts`, E92), `ColourSelect.svelte`. Raised 7 Dec 2026, on build 0.8.86, from a screenshot: a wire set to brown by hand, its list reading *Auto · none*; picked, the wire went red.*

  **What's wanted.** *Your remark:* the list says *Auto · none* where the right answer is *Auto · Rd*; picking it does give red, so it's only said wrong.

  - **The *Auto* line names exactly what picking it would give.** One reading for both: what's shown is worked out the way the pick is.

  *Likely, read at 0.8.86, not proved:* the line is worked out with the wire's neighbours as they stand, and the *Auto* ones still hold the brown this wire gave them; brown from them and red from the rail are two colours, so it says *none*. Picking *Auto* clears those neighbours first (`refollow`), and then there's only red. The case is rebuilt on KS-01 before it's fixed.

  **To look at once built.** KS-01, a case of its own: a wire off a red rail set to brown by hand, with an *Auto* wire beyond it: its list reads *Auto · Rd*.

- [x] **E176. The field picker lists the project's fields.** *Built: PR 285.* *Tweak. `FieldInput.svelte`, `src/core/fields.ts`. Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* writing a text, there's nowhere to get the list of what can go in it, `{project:serialNo}` and the rest, to copy and paste.

  *Read at 0.8.86:* a text box that takes fields has a picker beside it, and it offers plant fields only. A project's fields work in the same texts but have to be known and typed.

  - **The picker lists every field a text can take,** in groups: **Project** (each of the project's details by its name in the Project window, serial number among them, with `{sheets}` and `{rev}`), then **Plant** as now.
  - **Each line shows the field's name and what it gives now** (*Serial number · 482-1390-576*); picking it puts the field in at the cursor.
  - **One list, made from the fields themselves,** so a detail added to the project later is in it without being added twice.
  - **On every text that takes fields:** where one hasn't the picker today, it gets it.

  **To look at once built.** A free label on KS-01: the picker, *Project*, *Serial number* picked, the label printing the serial.

- [x] **E177. Snap guides show the one thing being snapped to.** *Built: PR 308.* *Tweak. `snapGuides` (`src/core/snapguides.ts`, E91), `Canvas.svelte`. Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* moving a text in Annotate, lots of pink lines come up, with no telling which are useful or what's being snapped to; and they only seem to be for going up and down, none across.

  *Read at 0.8.86:* a guide is drawn for every item on the sheet with an edge or centre on the matched line, each from the dragged text right across to that item, so one snap draws many long lines. Both ways are in the code; why only one shows on a text wasn't traced.

  - **One guide each way at most:** to the nearest item that matches, drawn between the two and no further.
  - **What's snapped to is shown:** that item is outlined while the guide is up, and the guide ends on the edge or centre that matched (a small tick there).
  - **Only what's near counts** (my call): items within a reach of the dragged one, not the whole sheet; the sheet's own margins and centre lines too.
  - **Both ways work:** left, centre and right against another's; top, middle and bottom the same. The missing one is found and fixed.
  - **Layout's guides are working well** (your remark, the same day) **and aren't changed in what they do:** Annotate's are brought to match them. Where the two differ today (what's measured, the step it snaps by) is found first; the fewer, shorter lines are drawn in both.

  **To look at once built.** KS-01 in Annotate: a text dragged past two others: one line to the nearer, its outline lit; then lined up level with one beside it.

- [x] **E178. A *Guides* switch turns snap guides off, in Annotate and Layout.** *Built: PR 308.* *Tweak. `Canvas.svelte`, the bar. Raised 7 Dec 2026, on build 0.8.86; ruled the same day: no guides in Draft.*

  **What's wanted.** *Your ruling:* no guides for Draft: its parts are on a grid, and level already. Guides stay Annotate's and Layout's (E91, E177), and can be switched off.

  - **A *Guides* switch on the bar, in Annotate and Layout,** on to start with; kept for the user, not in the file. It turns off the guides, their snapping and the distances shown while dragging (E198).
  - **Holding Alt while dragging** turns them off for that drag.
  - Draft has neither the guides nor the switch.

  **To look at once built.** KS-01's door: the switch off, a lamp dragged past another with no line and no snap; Alt the same for one drag.

- [x] **E179. Holding Ctrl while placing picks up the next part.** *Built: PR 311.* *Tweak. Layout's placing (`Canvas.svelte`, `editor.gaPlace`), `PlacePartsDialog.svelte`. Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* placing parts on a layout, holding Ctrl picks up the next item in the list ready to place; and the list highlights the part that's picked up.

  - **A click with Ctrl held places the part and picks up the next one in the list,** as the list is filtered and sorted then, the next that fits this sheet. A click without Ctrl places it and picks up nothing, as now.
  - **The picked-up part's row is highlighted and scrolled into view,** and the window says what's picked up and what comes next.
  - At the end of the list nothing more is picked up, and it says so.

  *The window's own rework is E181, and this is built with it.*

  **To look at once built.** KS-01's door: four lamps placed in a row with Ctrl held, each highlighted in the list in turn.

- [x] **E180. A door device's legend starts above it.** *Built: PR 306.* *Tweak. LA-9 (E5), the door device's layout part (`ga.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86; widened the same day from lamps to every door device.*

  **What's wanted.** *Your ruling:* start all legends on a layout above.

  - **Every door device placed on a door starts with *Legend: Above***, but a selector, whose plate goes round it (E192), (E5's setting; *Below* was the start): lamps, push buttons, selectors, emergency stops, isolators and the rest. One already placed keeps what it has; the fixtures' doors are rebuilt above.

  *The tag seen above on one lamp of three, and under the other two, is E184's.*

  **To look at once built.** KS-01's door: a new lamp and a new push button, each legend above.

- [x] **E181. *Place parts* says what each part is, and filters and sorts.** *Built: PR 311.* *Tweak. `PlacePartsDialog.svelte`, `gaCandidates` (`ga.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86, on the drafts (A). Goes with E179.*

  **What's wanted.** *Your ruling:* draft A: one list, filtered by kind, sorted by any column. Placing with Ctrl held won't move on to another kind, so you know you're placing lamps only until they run out; and filtering and sorting help find parts and set the order they're placed in.

  - **Each row says what the tag is:** tag, kind (*Lamp*, *Push button*, *Selector*, *Emergency stop*, *Isolator*, *Breaker*, *Relay*, *Terminal strip*, *Module*…), its label, its colour code where it has one (E141), and its size.
  - **A chip for each kind with parts left, with its count** (*Lamps 4*), and *All*. One chip on at a time.
  - **A click on a column's heading sorts by it,** again to turn it round; by tag to start with, in natural order.
  - **The search box stays,** and reads every column.
  - **Ctrl (E179) follows the list as shown:** the next row down in this filter and this order, and it stops at the end of the list. It never moves on to another kind.
  - **The heading says how many are left** of how many, for this sheet (*door front · 9 left of 14*), and the foot what's picked up and what's next.
  - Parts that go on another kind of sheet are counted, not listed, as now.

  **To look at once built.** KS-01's door: *Lamps* on, sorted by label, four placed with Ctrl; the list empty, nothing picked up.

- [x] **E182. Shift and drag draws a selection box in Layout.** *Built: PR 308.* *Missing. `Canvas.svelte` (Layout's pointer, `gadrag`). Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* on a layout nothing can be boxed to select it: a drag only drags, as there's always a part under the pointer (the backplate, a rail). Holding Shift, a drag should select several parts.

  - **With Shift held, a drag draws a box from wherever it starts,** over a part or not, and moves nothing. Let go, and what's in the box is selected.
  - **Only what's wholly inside the box is taken** (my call), so the backplate, a rail or trunking the box is drawn across isn't caught with the parts on it.
  - **It adds to what's selected already,** as Shift and click does; Shift and click on one part still adds or takes away that part.
  - A plain drag on the empty sheet outside the enclosure draws the box too, as Draft's does.

  **To look at once built.** KS-01's backplate: a box drawn over four breakers on a rail: the four selected, the rail not.

- [x] **E183. A label plate is drawn under the door devices on it.** *Built: PR 306.* *Bug. `GaLayer.svelte` (the order layout items are drawn and picked in), the label plate. Raised and ruled 7 Dec 2026, on build 0.8.86, from a screenshot: a large label plate drawn over a lamp, half hiding it.*

  **What's wanted.** *Your remark:* a label plate is drawn on top of lamps; the lamps aren't brought above it, so a plate with lamps on it can't be laid out.

  *Seen the same day:* the order drawn is the order placed (lamps placed after a plate draw over it), but a click is taken the other way: with lamps drawn over a plate, only the plate can be picked. The two orders disagree.

  - **Door devices are always drawn over label plates,** whichever was placed first: a plate is something they're mounted through.
  - **What's picked is what's drawn on top, by one order for both:** a click on a device that's over a plate picks the device; the plate is picked where it's bare.
  - On print and in the picture the same order.
  - Nothing is kept in the file for it: it's by kind, not by hand.

  **To look at once built.** KS-01's door: a plate placed after three lamps, dragged over them: the lamps on top, each still picked by a click.

- [x] **E184. A door device's text is its part's label, written in its legend, wherever the legend is.** *Built: PR 306.* *Bug. The door device's layout part (`ga.ts`, `GaLayer.svelte`), the detail frame's drawing of it, LA-9 (E5). Raised and ruled 7 Dec 2026, on build 0.8.86, from screenshots: three lamps with their legends above, the boxes empty and *Lamp T1*, *Lamp T2*, *Lamp T3* written under the lamps; and a detail of them, each label written inside its lamp with other text in its legend.*

  **What's wanted.** *Your ruling:* labels follow legends, and every label on a layout is inherited from the part in Draft. In a detail the label is drawn inside the lamp: that goes, and the detail reads as the door devices were ruled (E141).

  *Seen at 0.8.86, and read from the test file sent the same day:* a door device on a layout holds a text of its own (*Lamp T1*, typed on the layout item), apart from its part's label in Draft (*Test 1*). On the layout the item's own text is written under the device and the legend's box, set above, is empty. In a detail frame the Draft label is in the legend's box and the item's own text is inside the lamp. Two texts, two places, and they differ between the two views.

  - **The text is written in the legend's box on whichever side it is,** for every door device, on the layout and in a detail alike. Nothing is written under the device apart from it.
  - **It's the part's label from the schematic, and nothing else:** one place, edited on the part; changed in Draft, it changes on the door. A door device on a layout has no text of its own: the one it holds today (the item's `text`) goes, from Properties and from the file.
  - **Inside the device is only what E141 puts there:** a lamp's colour code in its hatched lens, *PB* over a push button's colour, *ES*. Never the label.
  - **The legend's box is sized to its text** (E189), up to a width of its own; past that the text goes onto more lines, never under 1.8 mm. Where the box runs onto a neighbour, Check says so.
  - A part with no label shows its tag in the box, as now. A part on the backplate shows its tag, as now.

  - **A labelled door device shows no tag on the layout** (ruled 7 Dec 2026): the layout is to look as the door will, and a tag would be in the way. Its tag is in its Properties, in *Place parts* and on hover.

  **To look at once built.** KS-01's door and its detail: lamps with legends above, left and right, each label in its box and its colour code in its lens; one relabelled in Draft, both following.

- [x] **E185. A click on a part with the Detail tool makes a detail of that part.** *Built: PR 309.* *Tweak. Layout's Detail tool (`Canvas.svelte`, `ga.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86, from a screenshot: a click on a label plate, and a tiny detail *A* in its corner.*

  **What's wanted.** *Your remark:* clicking on a label plate with the Detail tool doesn't make a detail sized to the plate's bounds.

  - **A click on a layout item makes a detail round that item:** its bounds, with a small margin (my call: 5 mm each side), so a label plate's detail takes the plate and everything on it.
  - **A drag draws a detail by hand,** as now; a click on bare sheet makes none and says to drag.
  - The detail made is like any other: its letter next in turn, resized by its corners, shown in a frame from *Place detail…*.

  **To look at once built.** KS-01's door: the Detail tool, a click on a label plate with three lamps on it: one detail round the plate.

- [x] **E186. Nothing on a layout is hidden by being dragged off its plate.** *Built: PR 308.* *Bug. `GaLayer.svelte` (what the view cuts off), Check. Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* items dragged off the backplate's view turn invisible but are still there. If it's there it shouldn't be invisible; otherwise details A, B, C and a lamp can all be sitting hidden off the view.

  - **Every item on a layout sheet is drawn wherever it is,** on the plate, half off it or right off it: nothing is cut off at the plate's or the view's edge, on screen or on a print.
  - **It can't be lost off the sheet:** a drag stops at the sheet's drawing area, as a part's does in Draft.
  - **Check says so** (a warning, my call) for a part that isn't wholly on its backplate or door: *Q3-12 is off the backplate*, with *Show*. A detail's mark or a dimension outside the plate is no finding.
  - A project opened with items already hidden shows them, and Check lists them.

  **To look at once built.** KS-01's backplate: a breaker dragged half off, then right off: drawn both times, and in Check.

- [x] **E187. A detail's frame can be turned a quarter turn.** *Built: PR 309.* *Missing. The frame on a detail sheet (`ga.ts`, `frameView`, `GaProps.svelte`: *Rotate* isn't offered on a frame). Raised and ruled 7 Dec 2026, on build 0.8.86, on a reference sheet with its details on their sides.*

  **What's wanted.** *Your remark:* details shown at 90° so more go on a sheet: up to four, where perhaps only three fit unturned.

  - **A frame has *Rotate*** (the button and R, as other layout items): a quarter turn each time, its detail drawn turned with it, everything in it, text and all, so it reads from the right-hand side of the sheet.
  - **Its caption stays upright,** under the frame as it now stands, and says nothing of the turn.
  - **Its size on the sheet is its detail's, turned,** at its scale; *Place detail…* offers the turn where a detail fits a sheet only on its side.
  - The detail itself, on the sheet it's drawn on, doesn't turn: only this frame's showing of it.

  **To look at once built.** KS-01's detail sheet: a tall detail turned, a fourth fitted beside it; its caption upright.

- [x] **E188. The project says which file it is.** *Built: PR 285.* *Missing. The Project window, the bar's project name, the project list. Raised and ruled 7 Dec 2026, on build 0.8.86, on a copy of KS-01: its file is `KS-01 copy`, and it reads *Kitchen sink* everywhere.*

  **What's wanted.** *Your remark:* nothing in Settings, in Project, or on hovering the project's name says what file the open project is, or where it is.

  - **The Project window shows the file:** its name and the folder it's in, read only, with *Show in folder*.
  - **Hovering the project's name on the bar gives the file's full path.**
  - **The project list shows each project's file name under its title,** so two projects with one title (a copy and its original) can be told apart.
  - Nothing is kept in the file for it: it's where the file is.

  **To look at once built.** A copy of KS-01 beside the original on the list: two file names; opened, the Project window and the bar's name each say which.

- [x] **E189. A door device is its device's size, and isn't resized or turned.** *Built: PR 306.* *Tweak. The door device's layout part (`ga.ts`, `GaProps.svelte`, `GaLayer.svelte`), LA-9 (E5). Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remarks:* lamps and the like can be resized, and shouldn't be: they're a set size, from their device or the default. That size is the lamp itself; the legend round it is padding, and no part of the device's dimensions. And turning a lamp does nothing useful and breaks it.

  - **A door device's size is its device's** (its width and height), **or the default for its kind with none** (22 mm round). It has no corner square, and *Width* and *Height* in its Properties are read only, saying where they're from (*From its device* / *Default*, with *Devices →*).
  - **That size is the device alone:** its outline, its cut-out and its hole's centre. **The legend is drawn outside it** and is no part of its size: dimensions, guides, snapping and the room it's given on the door all measure the device. The legend's own box is sized to its text (E184) and can overlap nothing without Check saying so.
  - **No *Rotate* on a door device,** by the button or R: its legend's side is its *Legend* setting (E5). One turned already is set straight.
  - **Kept as they are** (my call): a rail, trunking, a label plate, a detail and a dimension are still sized by hand; *Rotate* stays on rails, trunking and backplate parts (a part on an upright rail is turned) and comes to detail frames (E187). A backplate part's size is its device's already.
  - *Door cut-out* stays typed where the device says none.
  - An isolator's handle on the door (E115) is a door device too: its size its device's handle's, or the default, and not dragged.

  *For the plan:* the 30 × 40 box (E5) goes: what's kept in the file for a door device's size, and every door on the fixtures, is rebuilt (the format moves on).

  **To look at once built.** KS-01's door: a lamp with no corner square and no *Rotate*; a dimension to it reading to the lamp, its legend moved to each side without the dimension changing.

- [x] **E190. Trunking comes in standard widths, and only its length is dragged.** *Built: PR 310.* *Tweak. Layout's trunking (`ga.ts`, `GaProps.svelte`, `Canvas.svelte`). Raised and ruled 7 Dec 2026, on build 0.8.86, with a list of widths: 15, 25, 40, 60, 80, 100, 120 and 150 mm.*

  **What's wanted.** *Your remark:* finger trunking only comes in standard widths: no free resizing, only its length; and it still has to be turned.

  - **Trunking's *Width* is picked from a list,** in order: 15, 25, 40, 60, 80, 100, 120, 150 mm. It can't be typed or dragged. A new run starts at the width last used.
  - **Its ends are dragged for its length,** in the steps layout items move by; its sides have no handle. *Length* can still be typed.
  - ***Rotate* stays:** a run lies across or up and down, and its width and length keep their meaning when it's turned.
  - A run in a file at another width keeps it, shown as it is, until a listed one is picked.

  **To look at once built.** KS-01's backplate: a run's width from the list; its end dragged; its side not.

- [x] **E191. Ctrl+D duplicates trunking, rails and the like on a layout.** *Built: PR 310.* *Tweak. Layout's keys (`Canvas.svelte`). Raised and ruled 7 Dec 2026, on build 0.8.86.*

  **What's wanted.** *Your remark:* Ctrl+D on a layout goes to the browser, which wants to make a bookmark. It should duplicate finger trunking; not lamps and the like.

  - **Ctrl+D on a layout duplicates what's selected of the things that aren't a part of the schematic:** trunking, a DIN rail, a label plate, a dimension. The copy is put a step down and across, selected, ready to drag; a plate's copy takes the next plate tag (E1).
  - **A device isn't duplicated** (it's one part, placed once), nor a detail or its frame: with only those selected, it says so and does nothing.
  - **The key never reaches the browser** on a layout, whatever is selected.
  - In Draft, Ctrl+D is what it is now (E88).

  **To look at once built.** KS-01's backplate: a run of trunking, Ctrl+D, a second beside it; a breaker, Ctrl+D, the line saying it's placed once.

- [x] **E192. A selector's legend names its positions, on a plate the switch goes through.** *Built: PR 307.* *Tweak. The selector's layout part (`ga.ts`, `GaLayer.svelte`), LA-9. Raised and ruled 7 Dec 2026, on build 0.8.86, on the drafts (B) and your sketch of a plate round the switch.*

  **What's wanted.** *Your ruling:* draft B; and printed straight onto the backing label plate where there is one. It has to be something a maker can make where the switch isn't on a label plate.

  - **A selector on a door draws a square legend plate the switch goes through:** a word at each position round the top of the switch, each with a short tick on its collar, turned to lie along its direction (*HAND* up to the left, *OFF* over the top, *AUTO* up to the right), and the switch's label (*MODE*) under it. A rectangle and one hole.
  - **The words are the part's own:** its position names and its label from Draft (E184). A position with no name gets its tick and no word. Two positions and three alike, and more where the part has them, spread over the top.
  - **Where the switch sits on a label plate, no plate of its own is drawn:** the same words and ticks are written straight onto the label plate round the switch, as part of that plate's engraving.
  - **The plate's size comes from the switch's and its longest word** (never under 1.8 mm text); it's no part of the switch's own size (E189), and Check says where it overlaps a neighbour.
  - **In a detail it's drawn the same,** so the detail is what's sent to be made: the plate's outline, its hole and its text.
  - *Legend* (above, below, left, right, E5) isn't offered on a selector: the plate goes round it.

  **To look at once built.** KS-01's door: *MODE* by itself with its plate, *HAND*, *OFF* and *AUTO* round it; dragged onto a label plate, the plate gone and the words on the label plate; its detail.

- [x] **E193. *Place detail…* is a table of every detail, edited there.** *Built: PR 309.* *Tweak. `PlacePartsDialog.svelte` (its detail side), `GaProps.svelte`. Raised and ruled 7 Dec 2026, on build 0.8.86, on the drafts: neither is built.*

  **What's wanted.** *Your ruling:* the detail's caption on the sheet stays as it is. The details' window becomes a table, with all of a detail's information in it, and a detail's properties are edited there.

  - **The window lists every detail in the project, placed or not,** a row each: its letter, its name, its scale, the sheet it's drawn on, the sheet its frame is on (or *Not shown yet*), its size on paper at that scale, and whether it's turned (E187).
  - **Edited in the row:** the name and the scale (from the list of scales); *Rotate*. The letter, the sheets and the size fill themselves in.
  - **From a row:** *Place* (on a detail sheet, as now, for one not shown yet), *Show* (go to its frame, or to where it's drawn), and a line where it won't fit a sheet at its scale.
  - **Sorted by letter** to start with; a click on a heading sorts by it, as *Place parts* does (E181).
  - **One place:** the same name and scale the detail's and the frame's Properties hold; changed in either, both follow.
  - **The caption under a frame doesn't change:** *DETAIL A: LAMP PLATE, 1:1 (11)*.

  **To look at once built.** KS-01 with three details: the table; one renamed and rescaled in its row, its caption following; one placed from its row.

- [x] **E194. Trunking is drawn with two clicks, and joins the runs it meets.** *Built: PR 313.* *Missing. Layout's placing (`Canvas.svelte`, `ga.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86, on the drafts (the layout placement boards): all eight to build.*

  **What's wanted.** A run of trunking is drawn as a wire is: a click where it starts, a click where it ends, at the width in use (E190).

  - **The run lies across or up and down,** whichever the second click is further along; its start and end snap to the enclosure's inside edges and to the sides and ends of other runs.
  - **Where it meets another run it butts up to it,** at a corner or a tee: no overlap, no gap. Runs stay separate parts (each has its own length for the bill of materials).
  - The tool stays on for the next run; Esc ends it. Dragging a run's end (E190) still changes its length.

  **To look at once built.** KS-01's backplate: a frame of four runs in eight clicks, its corners butted.

- [x] **E195. A device dropped on a rail butts up to its neighbour, and pushes the rest along.** *Built: PR 312.* *Missing. Layout's placing (`Canvas.svelte`, `ga.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86, on the drafts (the layout placement boards): all eight to build.*

  **What's wanted.**

  - **Dropped on a rail beside another device, it sits against it,** edge to edge.
  - **Dropped between two that touch, it goes in between and the ones after it move along** by its width, as far as the rail's end; where they'd run off, it isn't put in and says why.
  - **Deleting or lifting one out of a row offers to close the gap** (the line under the bar, with *Close up*); nothing moves by itself.
  - Holding Alt places it where it's dropped, touching nothing.

  **To look at once built.** KS-01's backplate: a breaker dropped into a row of four; one deleted and the row closed up.

- [x] **E196. With Ctrl held, the next part lands straight after the last on its rail.** *Built: PR 312.* *Missing. Layout's placing (`Canvas.svelte`, `ga.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86, on the drafts (the layout placement boards): all eight to build.* *Goes with E179 and E181.*

  **What's wanted.**

  - **Placing with Ctrl held (E179) on a rail, the next part picked up is shown ready against the one just placed,** on the same rail: one click puts it there. Moved off, it's placed wherever it's clicked instead.
  - At the rail's end it's picked up free, and says the rail is full.

  **To look at once built.** KS-01's backplate: *Breakers* on in *Place parts*, a row of five in five clicks.

- [x] **E197. Door devices placed in a row keep their pitch.** *Built: PR 312.* *Missing. Layout's placing (`Canvas.svelte`, `ga.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86, on the drafts (the layout placement boards): all eight to build.*

  **What's wanted.**

  - **Once two door devices have been placed one after the other, the next is shown ready at the same spacing, centre to centre, in the same line.** A click on it places it there; a click anywhere else places it there instead and starts again.
  - The pitch is shown as a measurement while it's offered.
  - Down a column as across a row.

  **To look at once built.** KS-01's door: four lamps at 55 mm centres, the first two placed by hand, the other two a click each.

- [x] **E198. Distances show while a layout item is dragged.** *Built: PR 314.* *Missing. Layout's placing (`Canvas.svelte`, `ga.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86, on the drafts (the layout placement boards): all eight to build.*

  **What's wanted.**

  - **While dragging, the gap to the nearest item each way is shown** (left, right, above, below), **and to the enclosure's inside edge where nothing is nearer:** a thin measuring line and its figure in mm.
  - **One each way at most,** only within reach, and gone when the drag ends; nothing is added to the drawing.
  - Measured from the device itself, not its legend (E189).
  - The *Guides* switch (E178) turns them off with the guides.

  **To look at once built.** KS-01's backplate: a breaker dragged between its neighbour and the trunking, both gaps reading.

- [x] **E199. Align and distribute a selection on a layout.** *Built: PR 314.* *Missing. Layout's placing (`Canvas.svelte`, `ga.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86, on the drafts (the layout placement boards): all eight to build.*

  **What's wanted.**

  - **With two or more layout items selected: *Align*** left, centre, right, top, middle, bottom, **and with three or more *Distribute*** across or down, evenly, between the outermost two.
  - **On the bar while a layout sheet is open, and on the right-click menu.** One undo for each.
  - A door device is aligned and spaced by its hole's centre (E5, E189); the rest by their outlines.
  - An item fixed where it is (a device on a rail, along its rail) moves only the way it can; the line under the bar says what was left.

  **To look at once built.** KS-01's door: three lamps boxed (E182), tops aligned, spaced evenly.

- [x] **E200. The arrow keys nudge a layout selection.** *Built: PR 314.* *Missing. Layout's placing (`Canvas.svelte`, `ga.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86, on the drafts (the layout placement boards): all eight to build.*

  **What's wanted.**

  - **An arrow key moves what's selected 1 mm; with Shift, 5 mm.** Held, it repeats; a run of presses is one undo.
  - Stopped by what stops a drag (the sheet's area; a device on a rail moves along it only).
  - X and Y are typed as now.

  **To look at once built.** A lamp nudged 1 mm and 5 mm, its X and Y following.

- [x] **E201. A rail snaps midway between two runs of trunking.** *Built: PR 313.* *Missing. Layout's placing (`Canvas.svelte`, `ga.ts`). Raised and ruled 7 Dec 2026, on build 0.8.86, on the drafts (the layout placement boards): all eight to build.*

  **What's wanted.**

  - **A DIN rail drawn or dragged between two runs of trunking that face each other snaps to the line midway between them,** the two equal gaps shown while it does.
  - The same between a run and the enclosure's edge. Alt places it free.

  **To look at once built.** KS-01's backplate: a rail dragged between two runs, held midway, the gaps reading the same.

- [x] **E202. Simulate draws a live wire in its own colour.** *Built: PR 304.* *Tweak. SM (how wires draw in Simulate), `Sheet.svelte`. Raised and ruled 7 Dec 2026, on build 0.8.86, on the mock-up (Simulate's wire colours): to try as drawn.*

  **What's wanted.** *Your remark:* every live wire is red and black whatever its voltage; working a 230 V circuit, it read as 24 V. Simulate should follow the colours set in Draft. *And red is a fault's.*

  - **Dead:** thin and grey.
  - **Live:** thick, in the wire's own colour as drafted, on a pale glow, so a black, grey or white wire still reads as live. A white wire has a dark edge.
  - **Current flowing:** the moving dashes, as now, over it, light on a dark wire and dark on a light one.
  - **A wire with no colour** draws live in one stand-in colour (my call: a mid violet, as selection's blue is taken), named in the panel's key.
  - **Red is kept for faults:** a short, chatter. Nothing live is red because it's live; a wire that's red is drawn red.
  - Rails, blocks and parts' own live marks follow: a rail live in its conductor's colour.
  - The panel's key says what thin grey, thick, the glow and the dashes mean.

  *To judge once built, on KS-01 sheet 1 and CP-02's power sheet:* whether a live black phase wire is plain enough beside dead grey, and whether the glow is too much on a full sheet.

  **To look at once built.** KS-01 sheet 1 in Simulate: mains brown and blue, controls red and black, each live in its colour; the secondary breaker opened, its side thin and grey.

- [x] **E203. An expectation reads *Waiting* while what it waits on is still timing.** *Built: PR 286.* *Fix. Expectations in Simulate (`sim.ts`, `ExpectationCard.svelte`), SM. Raised on build 0.8.81 (E126's call), ruled 7 Dec 2026.*

  **What's wrong.** KS-01's actuator: its feedback (IO8) should be on when its control (IO7) is. The feedback follows the control after ten seconds' travel, and for those ten seconds the expectation reads *Broken*, then *Held*. Nothing is broken: it's waiting on a delay the drawing sets.

  **What's wanted.** *Your ruling:* where the time by which the result should change can be worked out, it's a warning until then; if it hasn't changed when that time is up, it's broken.

  - **When an expectation's condition comes true and its point isn't yet as expected, Simulate works out how long the point can take to follow:** the delays on the way from the condition to the point (a point's *after … s*, a timer's time), added up along the path it follows.
  - **For that long it reads *Waiting*,** amber, with the seconds left. **As expected by then: *Held*. Not: *Broken*,** red, as now.
  - **Where no time can be worked out** (the point doesn't follow the condition by anything Simulate can see, or the path has no delay), it's as now: *Broken* at once.
  - The panel's count of broken expectations doesn't count one that's waiting.

  **To look at once built.** KS-01 sheet 5: IO7 on: *Waiting, 10 s*, counting down, then *Held*. The actuator's feedback wire taken off: *Waiting*, then *Broken* at ten seconds.

- [x] **E204. A plug and socket is 4 units from terminal to terminal.** *Built: PR 290.* *Tweak. The plug-and-socket part (`symbols.ts`), E95. Raised on build 0.8.58 (E95's call), ruled 7 Dec 2026.*

  **What's wanted.** *Your ruling:* update the socket to match. E95 brought in-line parts to 4 units; the plug and socket wasn't named in it and is still 6.

  - **The plug and socket is drawn 4 units from terminal to terminal,** its halves and marks sized to suit, as the other in-line parts were. Wires on it are re-routed; the fixtures that have one are rebuilt.

  **To look at once built.** KS-01 sheet 9: FLYING LEAD in line with the RCD above and the socket outlet below, at the chain's pitch. *This moves every plug and socket on a print.*

- [x] **E205. CP-01's Modbus bus runs device to device in the field, and back to the panel to end.** *Built: PR 299.* *Fixture. `src/bench/cp01.ts`, `scripts/build-cp01.ts`, `docs/benchmark-cp01.md`. Raised on your run of 0.8.86 (marked *drawn wrong*), ruled 7 Dec 2026.*

  **What's wrong.** CP-01's fans' Modbus bus is drawn through the panel's X2 terminals at each fan (E88's re-lay): out to a fan, back to the panel, out to the next.

  **What's wanted.** *Your ruling:* one leg from the controller out to the first device; from that device to the next in the field, and so on down the run; then a leg from the last device back into panel terminals with nothing else on them. That way the end of the network is somewhere known and testable, and it's terminated there.

  - **CP-01 is redrawn so:** the controller's port to the first fan through one pair of panel terminals; fan to fan as field cable, drawn between their plant views; the last fan back to a pair of panel terminals of its own, labelled as the end of the network.
  - Its layout's terminal strips, its cable schedule, its network sheet and its benchmark doc follow. Check's findings for CP-01 are pinned again where they move.
  - **Only the fixture changes:** nothing of how Ferrule draws or checks a bus.

  **To look at once built.** CP-01's fan sheets (12, 14, 16, 23 at 0.8.86) and its layout: the bus out once, fan to fan, and back to its end terminals. *This moves those sheets on a print.*

- [x] **E206. Ctrl is fine control, Alt the alternative, Shift the bigger step and selecting.** *Built: PR 326.* *Tweak. Every modifier key in Draft, Annotate, Layout and Simulate (`Canvas.svelte`, `EditorView.svelte`, `SimPanel.svelte`). Raised and ruled 8 Dec 2026, after 0.8.118, talking through approachability. Turns round R41. Goes with E207.*

  **What's wrong.** Shift means three things on a layout sheet: a finer step while dragging (1 mm), a selection box, and a bigger nudge (5 mm). Ctrl and Alt are as mixed. Someone who doesn't know the keys can't guess them.

  **What's wanted.** *Your ruling:* **Ctrl is for fine control, Alt for alternative functionality, Shift for bigger shifts.** Where a key already means something people expect from other programs, it keeps that.

  - **Kept, as people expect them:** Shift+click and Ctrl+click add to a selection; Shift+drag on a layout draws a selection box (E182); Ctrl+Z, Ctrl+Y, Ctrl+S, Ctrl+A, Ctrl+D and Ctrl+V as they are.
  - **Ctrl, fine control:**
    - A label, a rail's end name or a coil's table moves freely and snaps to half units with Ctrl, as E42 has it.
    - A rail's colour code slides freely along its rail and snaps to half units with Ctrl, as every label does (E217, turning round E155's halves and quarters).
    - **Dragging on a layout moves in 5 mm steps, and 1 mm with Ctrl** (it was Shift).
  - **Alt, the alternative:**
    - **Placing a part in Draft, Alt and a click places it and keeps it for the next** (it was Ctrl, WN-20).
    - **Placing on a layout, Alt and a click places it and picks up the next in *Place parts*** (it was Ctrl, E179; E196's offer follows).
    - **A coil's tag is pulled out of its box with Alt and a drag** (it was Shift).
    - **In Simulate, Alt and a click** latches a push button, leaves a contactor in, and flags a timer at once (it was Shift).
    - Dragging on a layout, Alt turns the helpers off for that drag (no guides or distances, no butting on a rail, no snap midway), as E178, E195 and E201 have it.
  - **Shift, the bigger step:** the arrow keys (Draft 2 units, a layout 5 mm) and scrolling in a number box (ten steps), as now.
  - **Ctrl and Alt together** where both apply: a layout drag in 1 mm steps with the helpers off.
  - **Alt is tried on Windows first.** In a browser, Alt let go on its own can take the focus to the browser's menu, and Alt and a click can do something of the browser's own. Ferrule stops both where they'd reach the browser. Where Alt can't be made to behave, stop and ask: don't swap in another key without your word. *Your ruling:* if we can use Alt, the more the better.
  - Every hint, Properties line, status line, toast and the README that names a key says the new one. R41 in `docs/rules.md` is rewritten to say this scheme; the specification's keys and mouse tables follow.

  **To look at once built.**
  - Draft: a lamp placed with Alt and a click, then another; a coil's tag pulled out with Alt and a drag.
  - KS-01's door: lamps placed with Alt, each picking up the next.
  - KS-01's backplate: a breaker dragged with Ctrl in 1 mm steps; with Alt, no guide; with both; Shift and a drag still a box.
  - Simulate: a push button latched with Alt and a click.
  - On Windows: Alt pressed and let go on a sheet leaves the focus on the sheet.

- [x] **E207. A hint box says what the keys do, for what you're hovering over or the tool in use.** *Built: PR 327.* *Missing. Every workbench (`Canvas.svelte`, `EditorView.svelte`); a new table of keys. Raised and ruled 8 Dec 2026, after 0.8.118. Goes with E206. Rewords R21.*

  **What's wanted.** *Your ruling:* a hint is seen as you work, with nothing to open; a Help window has to be opened and read, and nobody wants to. Ferrule stays with hints.

  - **A small box in the bottom right-hand corner of the sheet,** clear of Properties and the Simulate panel. It shows for **what the pointer is over** and **the tool in use**, and nothing when there's neither. Examples:
    - Over a coil: *Alt+drag: pull the tag out of its box*.
    - Placing a lamp: *Alt+click: place and keep placing · R: turn · Esc: drop it*.
    - Dragging on a layout: *Ctrl: 1 mm steps · Alt: no helpers*.
  - **Each line is a key and what it does,** in a few words. Pressing a key lights its line, so you know you're holding the right one before you click.
  - **It reads the program, not a list kept beside it.** Every modifier key and short key is a row of one table: where it applies (the workbench, the tool, what's under the pointer or picked up), the key, and what it does. The canvas decides what to do by that table, and the box shows its rows that apply now. A new key is a new row, and its hint comes with it. A test fails where code reads Ctrl, Alt or Shift outside the table. The specification's keys and mouse tables are written from it.
  - **R21 is reworded:** a hint shown as you work isn't a Help window; a Help window is one you have to open. There's still never one of those.
  - **No on/off switch** (ruled 8 Dec 2026): it's small and shows only when there's something to say, so it isn't intrusive.

  **To look at once built.**
  - Draft: over a coil, a rail, a wire and a terminal; placing a lamp; drawing a wire. Each gives its lines, and Alt held lights its line.
  - Layout: a part picked up from *Place parts*; a breaker dragged.
  - Simulate: over a push button.
  - An empty sheet with nothing in hand shows no box.

- [x] **E208. A rail with an earth bar beside it: the pair sits midway between the trunking.** *Built: PR 335.* *Tweak. E201's midway (`railMidway`, `ga.ts`). Raised and ruled 8 Dec 2026, after 0.8.118, from a built panel.*

  **What's wanted.** *Your remark:* on a built panel the field side had more room than the panel side, the terminals pushed towards one run of trunking. With an earth bar running beside the terminals, it's the pair that's centred, so both still have room to be wired.

  - **Where an earth bar runs alongside a rail,** in the same channel between two runs of trunking (or a run and the plate's edge), along the rail's length, **E201's midway is taken for the outline of the pair**: the gap from each run to the nearer of the two is the same.
  - The gaps shown while it's held measure to the outside of the pair. A rail with no earth bar beside it is held as E201 has it.

  **To look at once built.** KS-01's backplate: an earth bar beside a rail between two runs, the rail dragged: the pair held midway, the two gaps equal, the rail off centre.

- [x] **E209. A toast when something moves by itself.** *Built: PR 328.* *Tweak. Layout's placing (`Canvas.svelte`), with R31. Raised and ruled 8 Dec 2026, after 0.8.118.*

  **What's wanted.** *Your ruling:* a toast each time, saying what happened, long enough to see and respond.

  - **Parts pushed along a rail** by a drop (E195): *3 parts pushed along 18 mm*, with *Ctrl+Z puts them back*.
  - **A rail held midway** (E201, E208): *Rail held midway: 102.5 mm each side*.
  - It fades by itself after a few seconds, as a toast that only tells does (E210).

  **To look at once built.** KS-01's backplate: a breaker dropped into the row; the rail dragged between the runs.

- [x] **E210. A toast with a button stays until your next edit.** *Built: PR 328.* *Tweak. The toast (`EditorView.svelte`, `editor.flash`), E195's *Close up*. Raised and ruled 8 Dec 2026, after 0.8.118.*

  **What's wrong.** *Close up* is offered on a toast for ten seconds; look away and it's gone.

  - **A toast with a button on it** (*Close up*, *Show*) stays until your next edit, or until it's closed with its ✕.
  - **A toast that only tells something** fades after a few seconds, as now.

  **To look at once built.** KS-01's backplate: a breaker deleted from the row, a minute's wait, *Close up* still there; another edit, gone.

- [x] **E211. A toast says what Check found new.** *Built: PR 329.* *Missing. Check (`checks.ts`, `ChecksDialog.svelte`), the toast. Raised and ruled 8 Dec 2026, after 0.8.118. Goes with E212.*

  **What's wrong.** *Your remark:* changing something deliberately while testing raises an error in Check, and then you have to scroll through Check to find which one is new.

  - **After an edit, a toast for the findings that weren't there before it:** errors and warnings only, never an info line. Findings already there never toast again.
  - **One toast an edit:** several at once on one (*2 new warnings*), red where any is an error, amber where they're warnings (R36).
  - **Its *Show* opens Check at them,** at the top under *New* (E212). It stays until the next edit (E210).
  - It adds no finding (R39): it says when one appears.

  **To look at once built.** KS-01: a wire deleted off a lamp, an amber toast naming it, *Show* opening Check at it; put back, nothing; a tag made a duplicate, a red toast.

- [x] **E212. Check: what's new at the top, then grouped by kind.** *Built: PR 329.* *Tweak. `ChecksDialog.svelte`, `checks.ts`. Raised and ruled 8 Dec 2026, after 0.8.118. Goes with E211.*

  **What's wrong.** *Your remark:* Check is becoming a valuable tool and needs some sorting. The work is done by kind, not by sheet: twelve parts with no device are done together, not sheet by sheet.

  - **New since your last edit at the top,** marked *New*: what the toast said (E211).
  - **Below it, grouped by kind:**
    - Wiring
    - Numbering and tags
    - Supplies and loads
    - Devices
    - Plant and controller
    - Network
    - Layout
  - **Each group is headed with its counts** (*Devices · 12 warnings*) and folds away.
  - **Within a group, findings run in sheet order,** each line still saying its sheet, with its *Show*.
  - **Which group each check is in is set once,** in one table beside the checks (R6).
  - The level filter (*All*, *Errors*, *Warnings*, *Info*) and *Hide info* stay as they are.

  **To look at once built.** KS-01's Check: its groups and counts, one folded; a new finding made, at the top under *New* and in its group.

- [x] **E213. Following a link end takes up to two seconds.** *Built: PR 330.* *Fix. `ElementView.svelte` (`elementTexts`, `contactTable`), `Sheet.svelte` (`sheetWireTexts`), `elementindex.ts` (E84). Raised 8 Dec 2026, on build 0.8.118, on CP-01.*

  **What's wrong.** *Your remark:* working on CP-01 was quite slow; moving across links had about a second's delay. It does: on CP-01, double-clicking a link end to go to its partner on another sheet takes 0.5 to 2 s, where switching sheets takes 30 to 80 ms.

  - **Why:** as a sheet is drawn, each part's texts and the sheet's wire labels look parts up by their id (a wire's size, its supply, a link's partner). Check and the canvas's outlines do this through E84's index; these two don't, so every lookup searches every sheet. Most of the second goes there.
  - **The fix:** the same index for drawing a sheet: each part's texts and contact table, and the sheet's wire texts. Tried on CP-01 and not kept: a jump comes down to 0.12 to 0.4 s.
  - **Timed before and after** on CP-01 and CP-02: following a link, switching sheets, a click in Simulate and Check. The times go in the plan's §6. Anything else found slow on the way is logged, not built.
  - Nothing changes on paper.

  **To look at once built.** CP-01: a link end double-clicked to its partner on another sheet and back, with no wait you can feel. The print pictures don't move.

- [x] **E214. Simulate: a backup fed from another backup comes on.** *Built: PR 331.* *Tweak. `sim.ts` (`compile`, the backup pass), E174. Raised and ruled 8 Dec 2026, after 0.8.118.*

  **What's wrong.** E174 brings backup points on in one pass. A UPS whose battery input is on another UPS's backed-up bus stays off when the mains goes, even though the first UPS is holding that bus up.

  - ***Your ruling:* the pass repeats until nothing more comes on.** Each time round, every backup point whose wires are dead and whose input is now live comes on.
  - **Still no timers;** nothing blinks or chatters. A backup that has come on stays on until the next change, when it's all worked out afresh.
  - **Backups that only feed each other,** with nothing else behind them, don't come on: nothing feeds them.
  - **KS-01 gets the case:** two UPSs, the second's battery input on the first's bus. With the mains off, both buses are live. With the first's battery off too, both are dead.

  **To look at once built.** KS-01's case: the mains clicked off and on, then the first's battery.

- [x] **E215. Plant: a group's line is flat.** *Built: PR 325.* *Tweak. `symbols.ts` (`groupBracket`, `PLANT.bracketEnd`), DR-66. Raised and ruled 8 Dec 2026, after 0.8.118.*

  **What's wanted.** *Your ruling:* take off the small turned-up ends of a group's line on plant; just a flat line.

  - **A named group's line runs from the outside edge of its first box to the outside edge of its last,** with neither end turned back. Its gap from the boxes and the group's name stay where they are.
  - **Plant and module views alike,** on every side: one piece of code draws them all.
  - Every sheet with a plant or module view moves a little, by the ends going.

  **To look at once built.** KS-01's plant and module sheets; CP-02's controller.

- [x] **E216. Layout: type a distance to place an item.** *Built: PR 335.* *Missing. Layout's distances (E198, `Canvas.svelte`, `ga.ts`), E177. Raised and ruled 8 Dec 2026, after 0.8.118, in place of snapping to the sheet's margins.*

  **What's wanted.** *Your remark:* sometimes you want to place something from a dimension.

  - **With one layout item picked, its distances show as they do while it's dragged** (E198): the gap each way to the nearest item, or to the enclosure's inside edge, one each way at most.
  - **Click a distance, type a figure in mm and press Enter:** the item moves along that line so the gap is that figure. Esc leaves it where it was.
  - **One edit,** undone with Ctrl+Z. Only the picked item moves (R31). Where it lands is as if it had been dragged there.
  - **E177's margins and centre lines aren't snapped to:** this is how an item is placed from them.
  - The *Guides* switch (E178) turns the distances off, as it does while dragging.

  **To look at once built.** KS-01's backplate: a breaker picked, its distance to the plate's edge clicked, 25 typed: it sits 25 mm from the edge; Ctrl+Z puts it back.

- [x] **E217. A rail's colour code slides freely; Ctrl snaps it.** *Built: PR 326.* *Fix. `Canvas.svelte` (the `railcode` drag), E155, E42. Raised and ruled 8 Dec 2026, on build 0.8.118.*

  **What's wrong.** *Your remark:* rail labels drag freely, with Ctrl to snap, but the rail colour codes added lately snap by default. Reversed. It needs to be consistent across the app. It is reversed: a label, a rating, a rail's name and a coil's table drag freely and snap to half a unit with Ctrl (`labelDrag`); a rail's code snaps to half a unit by itself and to a quarter with Ctrl.

  - **A rail's code slides freely along its rail, and Ctrl snaps it to half a unit,** as every other label does. It still stops at the rail's ends.
  - **A wire's number and colour slide freely along their wire as now;** Ctrl snaps them to half a unit along it, so the one rule holds for everything dragged on a schematic sheet.
  - **A sweep of every drag** (*your ruling:* check the labels in a sweep). Only the drags above were read when this was logged. Building E206's table, the builder lists every thing that can be dragged in Draft and Annotate (labels, ratings, tags, names, codes, tables, wire text, link ends' text, a screen's cable text, a plant's mark, legends) with what it does free and with Ctrl, in the plan's §6. Any other one that snaps by itself, or has no Ctrl snap, is brought to the one rule here: free, and half a unit with Ctrl.
  - **Goes with E206:** these drags are rows in E206's one table of keys, so E207's hints read them from there. Layout's steps are E206's and aren't touched here.

  **To look at once built.** KS-01 sheet 7: slide 0V's code with and without Ctrl; sheet 1: a wire's number the same.

- [x] **E218. A lamp's colour code sits in one place, test terminal or not.** *Built: PR 325.* *Tweak. `symbols.ts` (the lamp, `LAMP_COLOUR_X`), E26, E142. Raised and ruled 8 Dec 2026, on build 0.8.118.*

  **What's wanted.** *Your remark:* the lamp colour moves depending on whether there's an LT terminal; it'd be more consistent to keep the same position throughout. As built it's level with the lamp on its right, and below right only where the test stub takes that place.

  - **Below right, always:** where it's drawn today with a test terminal.
  - **A rail-fed test terminal's rail name starts clear of the lamp and runs out to the right** (*your remark:* it's centred, so a longer name such as *24V* spreads back over the symbol). It's written from just right of the lamp's circle, over the stub, left aligned; a long one runs on past the dot, never into the lamp.
  - Every lamp without a test terminal moves its code on the examples' prints.

  **To look at once built.** KS-01 sheet 1: TESTED beside FUSED, their codes in the same place; a lamp fed *From a rail* named *24V*, the name clear of its circle.

- [x] **E219. A fused or switched terminal starts a new wire number.** *Built: PR 322.* *Tweak. `conductors.ts` (`joinGroups`, a terminal's `bridged`), `renumber.ts` (rule 1), NU-7, E80. Raised and ruled 8 Dec 2026, on build 0.8.118.*

  **What's wanted.** *Your ruling:* after a fuse or a switch it's no longer 3, or that rail: it's a fused or a switched potential. Plain terminals are transparent. As built, a wire on a supply carries the supply's number through every terminal, a fused one too: on KS-01 sheet 1 the wire is 3 above fused terminal 1-68 and 3 below it.

  - **A fused terminal, and a switched (disconnect) one, parts its two sides into two wires,** as a fuse or a switch drawn as a part does. The side the supply is on keeps the supply's number; the other side is a wire of its own and takes the terminal's number (rule 2, *a wire on a terminal takes the terminal's number*): 3 in, 1-68 out.
  - **A plain terminal is transparent,** boundary terminals too: a supply's number passes through it, as now.
  - **Which side is the supply's** is the side E34's feed comes in by. With no feed found, both sides take the terminal's number, as one wire, as now.
  - **Simulate** already parts these terminals' sides (E80); it reads the same two wires now and nothing changes there.
  - **Wire numbers at terminals keep printing** (ruled the same day): a wire into a terminal reads the terminal's number or its supply's, so a missing number would mean two things.
  - The wire list, the markers and the terminals schedule follow. The examples' numbers after each fused terminal change.

  **To look at once built.** KS-01 sheet 1: 3 into 1-68, 1-68 out to FUSED. CP-02's fused terminals against their drawing.

- [x] **E220. Wire numbers at 2.0 mm, and along the wire where there's no room beside it.** *Built: PR 323.* *Tweak. `wires.ts` (`labelAround`, `WIRE_TEXT`), `geometry.ts` (`TEXT_MM`), E153, R30. Raised and ruled 8 Dec 2026, on build 0.8.118.*

  **What's wrong.** *Your remark:* with four-digit sheet-column numbers, wires at the standard pitch run into each other (a motor's three lines, each `99-99`). Call it the defining case for wire font sizes. At 2.3 mm `99-99` is 5.70 mm wide; a part's poles are 3 units apart, 5.54 mm, and a number sits 0.83 mm off its wire. Nothing at or above 1.8 mm fits `99-99` there with room to spare.

  - **Sheet-column wire numbers are 2.0 mm** (ruled 8 Dec 2026, with the next two points). Tags, terminal numbers and rail names stay 2.3 mm. At 2.0 mm every number of four characters (`9-99`, `1-68`) reads across between poles 3 units apart, with 0.76 mm or more clear of the next wire.
  - **Where an upright number has no room left of its wire or right of it, it's written along the wire,** as it was before E153 (*your ruling:* a bit inconsistent, but with five characters there's a lot of context, so it's easy to read). The test is the one E153 built (`room`): left, then right, then along.
  - **A supply's number on a wire (`3`) stays 2.3 mm** (*your ruling:* a good call; single numbers are only ever rails, drawn next to rails). It's the rail's name carried onto the wire, one or two characters with no context to help read it, and it never has a fit problem. Sheet-column numbers are the wire data and go to 2.0 mm.
  - Check's CK-85 still says where a number sits on a wire or a part.
  - Every schematic sheet moves.

  **To look at once built.** KS-01 sheet 1 and a motor on a sheet past 9 with columns past 9: its three numbers along their wires, none touching. CP-02 sheet 12, printed.

- [x] **E221. A volt-free loop is numbered from its switch, not from the input it ends on.** *Built: PR 322.* *Fix. `feed.ts` (`feeds`, `closedCounts`), `renumber.ts` (rule 3), E34. Raised and ruled 8 Dec 2026, on build 0.8.118.*

  **What's wrong.** *Your remark:* this wire becomes 5-6 though it's fed from 6-34. Current is drawn 3, 6-31, B6-31, 6-32, S6-34, then 5-6, which makes no sense; the link end is drawn sourcing from the switch's output, into the controller. On KS-01, built here: the wire from S6-34's terminal 14 through a link pair to the module's input on sheet 5 has no feed found, and neither has 6-32 before it, though Simulate draws current through both. A wire with no feed is numbered from its end on the earliest sheet, which is the input on sheet 5: 5-6.

  - **The wire out of a switch or contact is numbered from that switch or contact** where current reaches it through plant or into an input, as it is on a supply's side of a load: 6-34 here.
  - **Why no feed is found** is for the builder to pin down first, on KS-01's sheet 6: the feed's count doesn't arrive through the plant's contact (B6-31) or doesn't count a wire that ends on an input and nothing else. The rule isn't new; E34's is. It isn't waiting on E19 or Verify.
  - **A wire with truly no feed** (a signal between two devices, a return) keeps today's rule.
  - KS-01's pinned numbers on sheets 5 and 6 move; the other examples' loops into inputs are read against their drawings.

  **To look at once built.** KS-01 sheet 6: 6-34 out of INHIBIT, and the link end on sheet 5 reading the same.

- [x] **E222. The Devices window tiles.** *Built: PR 337.* *Tweak. `DevicesWindow.svelte`, `Tiles.svelte`, `Modal.svelte`, E114, E125. Raised and ruled 8 Dec 2026, on build 0.8.118.*

  **What's wanted.** *Your ruling:* the Devices window has changed a lot; it's no longer a pop-up but a full-blown window, and it should be tileable, as that fits its use.

  - **The Devices window docks into a tile and comes out again,** as the windows that tile today do, from its bar. Open in a tile, it stays open while you draft and simulate beside it (E158's and E160's figures moving as you type).
  - Its rundown and sync pop-ups stay pop-ups over it.
  - Tiles aren't remembered, as before.

  **To look at once built.** Simulate on, Devices in a tile beside the sheet: change a draw and watch the figures.

- [x] **E223. Simulate: a switch or button on the door works its part.** *Built: PR 334.* *Missing. `GaLayer.svelte`, `Canvas.svelte` (`simInputAt`), SM-1. Raised and ruled 8 Dec 2026, on build 0.8.118. Turns round v0.3's ruling that the door only shows.*

  **What's wanted.** *Your remark:* can we interact with the switches and buttons on the layout to control Simulate? It gives an engineer a virtual facade of the real thing, good for laying a door out.

  - **In Simulate, a click on a door device is a click on its schematic part:** a push button is held while the mouse is down and Alt and a click latches it (E206's key), a selector steps to its next position, an isolator's handle turns, an emergency stop latches and releases. One piece of code: the door hands the click to the part.
  - **The door has no logic of its own** and nothing else on a layout is clicked. Through a detail's frame, the same.
  - Lamps light as now; R32 stands (Simulate changes nothing outside Simulate).

  **To look at once built.** KS-01 sheet 12 in Simulate: hold LAMP TEST on the door and the three lamps light; turn DOOR ISOLATOR and MODE.

- [x] **E224. A door lamp's code is centred in its lens, and hidden while it's lit.** *Built: PR 332.* *Fix and tweak. `GaLayer.svelte` (the lens, its `code` text), E141. Raised and ruled 8 Dec 2026, on build 0.8.118.*

  **What's wrong.** *Your remark:* should probably stop printing the lamp colour in Simulate; and the colour isn't centred on the lamp's circle.

  - **Centred:** the code is placed by the font's own middle line (`dominant-baseline`), which isn't the middle of its capitals. It's placed by its cap height, so it sits in the middle of the lens, as *PB* and *ES* do after the same fix.
  - **In Simulate a lit lamp shows its glow and no code** (turns round E141's *its code still read*); an unlit one keeps its code, dim.
  - Print never changes: Simulate isn't printed.

  **To look at once built.** KS-01 sheet 12: codes centred; in Simulate, a lit lamp with no letters on it.

- [x] **E225. Through a detail's frame, a layout works as it does on its own sheet.** *Built: PR 333.* *Fix. `Canvas.svelte` (the `gadrag` gesture's `through`, the selection's outlines), E177, E198, E185. Raised 8 Dec 2026, on build 0.8.118.*

  **What's wrong.** *Your remarks:* snapping and alignment references don't work when aligning through a detail box; phantom blue squares show when dragging an item through one; three items picked on a label plate have no highlight boxes, so it isn't obvious they're selected.

  - **Guides and distances** are switched off for any drag through a frame (`!g.through`). They work there as on the item's own sheet, measured in the detail's millimetres, with Alt turning them off for a drag.
  - **The phantom squares:** the blue boxes of a drag are drawn where the item is on its own sheet's scale, not through the frame. Not traced further here; found and fixed.
  - **Every picked item shows its outline through a frame,** one or several.

  **To look at once built.** KS-01 sheet 15, detail A: drag L2 past L1 and L3 with a guide and its distances showing and nothing blue left behind; box the three and see three outlines.

- [x] **E226. A legend on a label plate is the plate's own engraving: no box.** *Built: PR 332.* *Tweak. `GaLayer.svelte` (a door device's legend), `ga.ts` (`doorLegendText`), E192, E184. Raised and ruled 8 Dec 2026, on build 0.8.118.*

  **What's wanted.** *Your ruling:* when a legend for a lamp is drawn over a label plate, its box should be invisible: it isn't a plate on a plate, it's text engraved on the backing plate.

  - **Any door device's legend that lies on a label plate is drawn as words alone,** as E192 does a selector's: no outline, no plate of its own in the bill of materials or the plates' list; the words are the label plate's engraving.
  - **Off a label plate, its box is back.** On a plate means what E192 means by it for a selector's words: one test for both.
  - CK-87 still reads the legend's size, box or not.

  **To look at once built.** KS-01 sheet 12 and detail A: L1 to L3 on the PHASES plate with no boxes.

- [x] **E227. A detail can be 1:1.5.** *Built: PR 333.* *Tweak. `ga.ts` (`DETAIL_ZOOMS`), E193. Raised and ruled 8 Dec 2026, on build 0.8.118.*

  **What's wanted.** *Your remark:* 1:1 is too big and 1:2 comes out too small; it only has to be big enough to present well, not easy to copy to scale off a print. A panel is marked out from the written dimensions, not scaled off the paper.

  - **1:1.5 joins a frame's scales:** 2:1, 1:1, 1:1.5, 1:2, 1:5. Its caption says *1:1.5*.

  **To look at once built.** KS-01 sheet 15: detail B at 1:1.5, upright.

- [x] **E228. Simulate: a softer glow, a lighter edge on light wires, dead rails grey.** *Built: PR 331.* *Tweak. `Canvas.svelte` (`.sim-rail-glow`, `.sim-rail-edge`, the live wires), the panel's key (`SimPanel.svelte`), E202. Raised and ruled 8 Dec 2026, on build 0.8.118.*

  **What's wanted.** *Your remarks:* the yellow highlight on wires is a bit strong and makes the wire's colour hard to tell; yellow and white wires have too strong a black outline; cables go grey when dead but rails stay black; the key's swatch for *Live, no colour set* doesn't match the sheet.

  - **The glow is fainter and narrower,** so the wire's own colour reads first: about half its strength (0.75 to 0.4) and a little narrower. *Your ruling:* a good starting point; judged on KS-01 sheet 1 and CP-02 sheet 2.
  - **A light wire's edge is thin and mid-grey,** not near black, and kept (*your ruling,* with the glow): with a fainter glow a white wire with no edge is lost on the sheet.
  - **A dead rail is thin and grey,** as a dead wire is. A rail on no supply is dead.
  - **The key draws each swatch as the sheet does:** *Live, no colour set* in its purple with the yellow glow.
  - Red stays a fault's alone (R36).

  **To look at once built.** KS-01 sheet 1 in Simulate: open SECONDARY and its rails go grey with their wires; the key against the sheet.

- [x] **E229. An earth bar's length comes from its points.** *Built: PR 336.* *Tweak. `ga.ts` (`earthBarSize`, `earthBarHoles`), `GaProps.svelte`, E149. Raised and ruled 8 Dec 2026, on build 0.8.118.*

  **What's wrong.** *Your remarks:* earth bars need limits on their points from how many fit the bar; changing the width draws the fixings nearer the middle or further out, which changes how the points are drawn, overlapping or spaced. Length should be generated from the point count and point size. As built, any number of points is spread between the fixings whatever the length, and a fixing's inset is the bar's width.

  - **Length isn't typed: it's worked out,** and shown read only, *From its points*. Points and Point size are what you set; Width and Thickness are typed as now.
  - **The pitch is three times the thread** (*your ruling:* standardised across the bars, and dimensionally sound) (M5: 15 mm, M6: 18 mm, M8: 24 mm), room for ring crimps side by side. A fixing sits one pitch in from each end and the first point one pitch on from it, so a bar is (points + 3) pitches long: 14 points at M5 is 255 mm. One rule for every bar.
  - **Width moves nothing along the bar.** The corner square drags the width only; *Rotate* stays.
  - With the length following the points, no limit is needed: points can't overlap.
  - E208's pair and E201's midway read the new length.

  **To look at once built.** KS-01 sheet 13: change a bar's points and watch its length; change its width and the holes stay put.

- [x] **E230. The earth points a job needs are said.** *Built: PR 336.* *Fix. `checks.ts` (`earthBarChecks`, CK-84), `GaProps.svelte`, E149. Raised 8 Dec 2026, on build 0.8.118.*

  **What's wrong.** *Your remark:* I can't see how to tell the minimum earth points I need on the layout. Check counts them (CK-84) but speaks only when the bars are short, so with enough points, or before a bar is placed on a job with no backplate, the number is nowhere. Your ruling of 7 Dec was that Check gives a count of the earth holes needed.

  - **An earth bar's Properties say it:** *9 earth connections on the drawing; the layout's bars have 14 points.*
  - **Check has an info line for it always,** once there's an earth connection drawn: the count, and the bars' points. Short of points, it's the warning it is today.

  **To look at once built.** KS-01 sheet 13: the line in a bar's Properties; Check's info line; delete a bar and it turns to the warning.

- [x] **E231. Door devices drawn bolder: a heavy ring, a bold hatch, a large code.** *Built: PR 332.* *Tweak. `GaLayer.svelte` (a door device's lens, button and code), E141, E184. Raised and ruled 8 Dec 2026, on build 0.8.118, from a mock-up (option A).*

  **What's wanted.** *Your remark:* bring the layout's icons for lamps and buttons nearer a reference drawing's: very well presented and easy to understand. *Your ruling:* option A of the mock-up.

  - **Still black and white** (E140, R22). The code says the colour (*Rd*, *Ye*, *Gn*); nothing on a layout is printed in colour. On screen a lit lamp glows in its colour in Simulate, as now (E224).
  - **Every door device has a heavy outer ring** (its bezel), about twice the weight of today's, and a thin inner one.
  - **A lamp:** its lens filled with a bold diagonal hatch in black, wider apart and heavier than today's light one, and its code large over it, on a white halo so the hatch doesn't run through the letters.
  - **A push button:** no hatch. *PB* over its device's colour, large. *My call:* a second thin ring inside the first, its cap, so a button and a lamp are told apart at a glance even where the code doesn't fit.
  - **An emergency stop:** *ES*, large, and a dashed ring outside its bezel: the mushroom head, wider than its hole. *My call.*
  - **A selector and a key switch** keep E192's drawing, with the heavy outer ring.
  - **The code's size:** as large as fits the lens, down to 1.8 mm; where it doesn't fit at 1.8 mm the device is drawn empty and a detail reads it, as now (E184).
  - **A legend is as E184 and E226 have it:** boxed off a label plate, words alone on one. The mock-up drew them without boxes; that isn't part of this.
  - A device's size is still its device's (E189); only what's drawn inside changes. Every door sheet and every detail of one moves.

  **To look at once built.** KS-01 sheet 12 and its details; CP-02's door at 1:13.7 and its detail A.

- [x] **E232. A supply's conductor can mark its wires with its name.** *Built: PR 324.* *Missing. `model.ts` (`Distribution`), `renumber.ts` (rule 1), `SuppliesDialog.svelte`, `checks.ts`; v0.5 A23, NU-7. Raised and ruled 8 Dec 2026, on build 0.8.118. Turns round, for a ticked conductor only, 25 Nov 2026's ruling that a supply's wires carry a number.*

  **What's wanted.** *Your remark:* a panel with L, N and UL, UN for an uninterrupted supply, its wires yellow: great for safety, saying at the wire that it may still be live. *Your ruling:* a small tick on a supply that says *Mark with name*, so every wire connected carries that name instead of the number, in the wire markers export.

  - **A tick on each of a supply's conductors, *Mark with name*,** off to start. Ticked, every wire on that conductor is marked with its name (*UL*) in place of its number (4). Unticked, nothing changes.
  - **It's the wire's mark everywhere, not in the markers export alone** (my call, and in keeping with your ruling on the rail): on the drawing, the wire list, the markers and terminals schedules, and Verify when it comes. One mark for a wire, so the panel, its markers and its drawing agree (R6). Built by rule 1 giving the wire the name where it gave the number.
  - **A ticked conductor's number isn't printed anywhere** (*your ruling:* it's not relevant; the designer has chosen the name). Its rail and its feed read `UL` at each end, in the tag's place and at its size, with no brackets (*your ruling*); an unticked one reads `(UL) 4` as now. The number is kept in the Supplies window, greyed, and comes back if the tick is taken off.
  - A drop onto the rail hides its mark as any drop does (E152), and a wire elsewhere on the conductor prints *UL*.
  - **A name used as a mark is checked as a number is:** Check says where two conductors would mark their wires the same, or a ticked one has no name.
  - **At 2.3 mm,** as a supply's number is (E220).
  - A fused or switched terminal still starts a new number after it (E219).
  - The file's format moves on (R42).

  - **CP-02 is the test case** (*your ruling*): its uninterrupted supply's UL and UN are ticked, so the drops on sheet 14 that kept numbers of their own (E152's leftover) are marked *UL* and *UN*. Its benchmark doc moves with it.

  **To look at once built.** CP-02 sheet 14 and its markers export. KS-01: an uninterrupted supply, UL and UN in yellow, ticked: its wires read *UL* and *UN* on the sheet, in the wire list and in the markers export; untick one and it's its number again.

- [x] **E233. A feed's name and bracket sit on the side away from its wire.** *Built: PR 325.* *Fix. `symbols.ts` (`drawFeed`), `tags.ts` (`feedGroup`), E143. Raised and ruled 8 Dec 2026, on build 0.8.118.*

  **What's wrong.** *Your remarks:* two feeds drawn one above the other from the same supply have no bracket; and with two side by side and their wires going up, the bracket obscures the wires and the wires draw up through the names. It struggles to move the bracket; the draw settings need improving. As built a feed's name is always over its point and the bracket over that (`drawFeed`), right only where the wire leaves downwards; and the bracket is given only to feeds on one line across (`e.pos[1] !== el.pos[1]`).

  - **A feed reads which way its wire leaves, and its name sits on the other side of its point:** wire down, name above (as now); wire up, name below; wire to the right, name at the left; wire to the left, name at the right. No wire runs through a feed's own name.
  - **The bracket is beyond the names, on that same side,** with the supply's name beyond it: above, below, or down one side (the supply's name then written up the page at 1.8 mm). No wire of the group crosses it.
  - **Feeds group in a row or in a column:** of one supply, each within 4 units of the next, their wires leaving the same way. A feed in both takes the row's. Feeds whose wires leave different ways don't share a bracket.
  - **With no wire yet,** as now: name above.
  - **Placed by this rule, not dragged:** a feed's name can still be slid as a rail's name is (v0.7 E13), and the bracket follows the names.
  - Every feed with a wire that doesn't leave downwards moves.

  **To look at once built.** KS-01 sheet 11: the pair as now (wires down); a pair with wires up, the bracket and names below; a pair one above the other with wires to the right, the bracket down their left.

- [x] **E234. An edit holds the sheet up for half a second and more on a full sheet.** *Built: PR 339.* *Fix. `tags.ts` (`elementTexts`, a link end's label), `wires.ts` (`wireLabelOf`, `legLabels`, `earthConductors`), `wireroom.ts`, `editor.svelte.ts` (`apply`, `saveNow`, `runCheck`), E84, E213, E220. Raised 9 Dec 2026, on build 0.8.141; measured here the same day. **A breaking bug: built first.***

  **What was found.** *Your words:* latency between actions; changing a label width from 0 to 1 is sluggish, and it looks like a save after everything.

  **What it is.** Not the save: that waits 0.6 s after the last edit and costs a few milliseconds. Measured in a browser on CP-02 sheet 12, one lamp nudged one unit: **the sheet stops for 0.5 to 0.7 s an edit,** then twice more for about 0.08 s each.

  - **About 0.48 s is the sheet's text being worked out again.** Every link end asks for its wire's label, and each ask works out every label on the sheet and every earth wire in the project afresh (`wireLabelOf` calls `legLabels`; three passes a redraw: the canvas, the sheet, and E153's room test). It grows with the link ends on a sheet times the wires on it.
  - **About 0.2 s is three copies of the whole project an edit:** one for undo, one for the save, one for Check.
  - **Hovering costs nothing that shows:** sixty moves of the pointer gave one pause of 0.09 s. The hint box stays on hover.

  **What's wanted.**

  - **A sheet's labels are worked out once a redraw,** kept beside E84's index while it's in force, as E213 did for parts. Tried here (`e234-trial.patch` in the folder, 16 lines): the text goes from 0.48 s to 0.17 s and the pause from 0.5–0.7 s to 0.26–0.42 s.
  - **One copy an edit, not three.** The project is replaced whole by every edit already, so it needn't be held as a deep reactive copy: held plain, the save and Check take it as it is. *For whoever builds it:* `togglePin` and `markSeen` change it in place and would need to replace it.
  - **A number box scrolled or stepped stays one undo step** (as now) and each step lands within a frame or two on CP-02.
  - **A test times it:** CP-02 sheet 12, one nudge, under a figure set once the fix is in.

  **To look at once built.** CP-02 sheets 12 and 16: nudge a part with the arrows held down; scroll a label's width. No wait.

- [x] **E235. *Label width* does nothing on a link end.** *Built: PR 340.* *Fix. `Props.svelte`, `symbols.ts` (`labelWidth`). Raised 9 Dec 2026, on build 0.8.141.*

  - A link end's label wraps at its *Label width* as every other part's does, or the box isn't shown for it. *My call: it wraps.*

- [x] **E236. The hint box: mouse actions, the right key named, and *R* only where a part turns.** *Built: PR 346.* *Fix. `keys.ts` (E207's table), `Canvas.svelte`. Raised 9 Dec 2026, on build 0.8.141.*

  - **What the mouse does is a row too:** double-click a link end or a contact to follow it to its partner or coil, a row of a coil's table to go to its contact, a plant view's break words to follow them, and any other double-click Ferrule reads. They're in the one table, so the specification's mouse table is written from it.
  - **Holding Ctrl lit *Shift+click*.** The row reads **Shift or Ctrl+click**, since both do it (R41, which already says so: no rule changes).
  - ***R* turn was offered while placing a contact,** which doesn't turn. The row shows only for a part that turns.

- [x] **E237. Ctrl+click on a picked part dropped it as the drag began.** *Built: PR 346.* *Fix. `Canvas.svelte` (the press on a part). Raised 9 Dec 2026, on build 0.8.141.*

  - *Your words:* pick two, Ctrl+click a third to add it, then drag one of them: it's taken out of the selection.
  - **A picked part is taken out on release, and only if it wasn't dragged.** One not yet picked is added on the press, as now. The same for Shift, and on a layout.

- [x] **E238. A wire's number keeps to one side, or runs along its wire.** *Built: PR 340.* *Tweak. `wireroom.ts`, `wires.ts` (`wireTexts`, `labelAround`), E153, E220. Raised and ruled 9 Dec 2026, on build 0.8.141; pictures 6 and 7 of that day's QA.*

  - *Your ruling:* numbers go to one side of a wire or along it, never switching from one side to the other; it's inconsistent and confusing.
  - **Beside an upright wire the text is on its left; where it won't fit there, along the wire.** Never on the right (confirmed 9 Dec 2026: the right makes it inconsistent and hard to read).
  - **A wire's *Number* can be set: *Auto*, *Across* or *Along*** (ruled 9 Dec 2026), in its Properties, so a run of wires reads one way, into a motor say. *Auto* is the rule above. Set by hand, it stays as set even where it then sits on something; Check says so (CK-85). The names confirmed 9 Dec 2026. *Along* turns the number; the colour always reads across (E272).
  - **Found with it:** `99-99A` on three poles 3 units apart sat left on its neighbour's number, and moved a little, right on the next wire. It never went along its wire. With this it does.
  - Text slid by hand stays where it's put.

- ~~**E239. A wire's colour goes under its number where there's no room over it.**~~ *Replaced by E272, 9 Dec 2026: the colour goes on the other side of its wire from the number. If already built, E272 undoes it.* *Tweak. `wires.ts` (`wireTexts`). Raised 9 Dec 2026, on build 0.8.141; picture 1.*

  - *What was found:* on a short wire the colour left the number, went up beside the contact, and met the next wire's.
  - **Beside an upright wire the colour is over the number; no room there, under it; then moved along as now.** The two stay together wherever they can.
  - **The colour reads across wherever the number does,** and along the wire only when the number does (confirmed 9 Dec 2026).

- [x] **E240. Check's toast goes by itself.** *Built: PR 349.* *Tweak. `editor.svelte.ts` (`flash`, `gotFindings`), E210, E211. Raised 9 Dec 2026, on build 0.8.141.*

  - *What was found:* the toast for a new warning stayed until the warning no longer applied.
  - **Check's toast goes after its time, as a plain toast does,** *Show* on it or not; the Check button's count still says it. *Close up* and the others with a button stay to the next edit (E210).
  - **How a toast looks: a card at the bottom right, over the hint box** (ruled 9 Dec 2026, option B of the canvas *Ferrule mock-ups: Design views and toasts*; your words: it's what you commonly see, it shows it's on a timer, and it's big enough to read without taking the screen over). A heading by its tone (*New error*; a plain message has none), the message, the sheet where it has one, *Show* or its button, a ✕, and a thin bar running its time down (none on a toast that stays to the next edit, E210). Every toast is drawn so, in its tone's colour (R36). The hint box keeps its place under it.

- [x] **E241. Unfinished work isn't toasted.** *Built: PR 349.* *Tweak. `editor.svelte.ts` (`gotFindings`), E211, R39. Raised and ruled 9 Dec 2026, on build 0.8.141. Turns E211 round for warnings.*

  - *Your words:* "terminal LT not connected" and "contact K? isn't driven by a coil" toast while drafting; nothing's wrong yet.
  - **Only a new error toasts** (your ruling: the toast was more disruptive than expected, so it's kept for what's very important). A new warning moves the Check button's count and sits under *New* in Check, and nothing pops up.

- [x] **E242. A new finding is listed once.** *Built: PR 349.* *Tweak. `ChecksDialog.svelte`, E212. Raised and ruled 9 Dec 2026, on build 0.8.141.*

  - *Your ruling:* under *New* and again in its own group is confusing.
  - **A finding under *New* isn't repeated in its group.** Its group's count still counts it. After the next edit it's in its group.
  - ***New* is since you last looked** (ruled 9 Dec 2026, in place of *since your last edit*): opening Check is the acknowledgement. Everything found since Check was last open is under *New*; close it and open it again and they're in their groups. Kept while the project is open, not in the file. The toast (E241) is still by the edit.
  - **A finding leaves *New* only when the Check window closes** (ruled 9 Dec 2026). Left open, docked or in a tile, *New* gathers everything found since it was opened.
  - Two lists compared; nothing is timed.

- [x] **E243. A legend loses its box only where a label plate covers the whole device and legend.** *Built: PR 344.* *Tweak. `ga.ts` (`plateUnder`), E192, E226. Raised and ruled 9 Dec 2026, on build 0.8.141.*

  - *Your ruling:* today the box goes when the device's middle is on a plate. If the plate doesn't cover it all, the legend isn't printed on that plate and needs its own.
  - **On a plate means wholly on it:** the device's outline and its legend's, both inside the plate. One test still, for a selector's words too.

- [x] **E244. Simulate: a rail with nothing wired to it stays dead.** *Built: PR 343.* *Fix. `Canvas.svelte` (a rail's glow), `sim.ts`. Raised 9 Dec 2026, on build 0.8.141; pictures 4 and 5. Checked here on CP-02.*

  - *What was found:* FCCT and PCCT are live on sheet 2 and dead on sheet 3.
  - **Why:** a rail is lit from the wires on it. CP-02's sheet 3 has FCCT and PCCT rails with no wire on them, so nothing lights them.
  - **A rail is lit by its line:** live on any sheet, every rail and feed of that line is live.

- [x] **E245. A plant view's side terminals touch its bottom edge.** *Built: PR 342.* *Fix. `symbols.ts` (the plant view's box). Raised 9 Dec 2026, on build 0.8.141; picture 8.*

  - The lowest terminal on a left or right side keeps the gap to the bottom edge that the top row keeps to the top.

- [x] **E246. *Edit in Devices* opens the window alone.** *Built: PR 352.* *Done by E265 and E266 (Design's Devices view goes, so there's only the window to open); ticked with them.* *Fix. `editor.svelte.ts` (`goToDevice`), R6. Raised 9 Dec 2026, on build 0.8.141.*

  - It opened the Devices window and moved Design to its Devices view as well. It opens the window, and Design stays where it is.
  - ~~**The Devices view stays.**~~ Turned round the same evening: its job moves to Equipment's Parts list (E265), and the window is the one place a device is edited (E266).

- [x] **E247. *Generic* is read from the device; the tick goes.** *Built: PR 342.* *Tweak. `DesignProps.svelte`, `symbols.ts`, `model.ts` (`generic`), E139, R6. Raised and ruled 9 Dec 2026, on build 0.8.141. Turns E139's tick round.*

  - *Your ruling:* maker and model are the device's, so a plant with none set is generic by itself; it's set on the device, not the plant.
  - **A plant view prints *Generic* where its plant has no device, or its device has no maker and no model.** Otherwise the maker and model. Nothing to tick; `generic` leaves the file and the format moves on.

- [x] **E248. A plant view's Properties: *Text width* with the name written down, and *Delete*.** *Built: PR 342.* *Fix. `Props.svelte`, `symbols.ts` (E144's *Down*). Raised 9 Dec 2026, on build 0.8.141.*

  - ***Text width* does nothing with *Text* set to *Down*.** It sets how far the text runs down before it wraps to a second column, or the box is greyed. *My call: it wraps.*
  - **The *Delete* button beside *Text* is out of line:** on a row of its own, as on other parts.

- ~~**E249. A plant's *Information* isn't printed under its box.**~~ *Withdrawn 9 Dec 2026: it prints. The text typed hadn't been taken that once; the box takes it as you click out of it. Nothing to build unless it comes back.*

- [x] **E250. A feed under a plant's terminals leaves a jog in its wire.** *Built: PR 342.* *Fix. `symbols.ts` (a feed's wire point, E143, E233). Raised 9 Dec 2026, on build 0.8.141; picture 9.*

  - A feed's wire point sits on the grid a terminal's does, so a wire from a terminal straight down to a feed is straight. For a pair, both.

- [x] **E251. A DIN rail is 35 mm.** *Built: PR 344.* *Tweak. `GaProps.svelte`, `ga.ts`. Raised and ruled 9 Dec 2026, on build 0.8.141.*

  - *Your ruling:* basically all DIN rail is 35 mm. Its width is 35 and isn't typed or dragged; only its length.

- [x] **E252. Rails and trunking are drawn under devices.** *Built: PR 344.* *Fix. `GaLayer.svelte`. Raised 9 Dec 2026, on build 0.8.141.*

  - A rail added after its devices drew over them. A layout draws in a set order whatever was added first: plates, then trunking, rails and earth bars, then devices and strips, then label plates' words, dimensions and outlines.

- [x] **E253. Moving a DIN rail moves what's on it.** *Built: PR 344.* *Missing. `ops.ts` (`moveGaItems`), `ga.ts` (`railFill`). Raised and ruled 9 Dec 2026, on build 0.8.141.*

  - *Confirmed 9 Dec 2026:* reposition a rail and all its kit comes with it.
  - Devices and strips on a rail go with it when it's dragged, nudged or placed by a typed distance (E216). On a rail means what the rail's fill already reads as on it.
  - Alt and a drag moves the rail alone (R41: Alt, the alternative; confirmed 9 Dec 2026, to change through the key table if Alt gives trouble in testing).

- [x] **E254. An earth bar is its hole size and its count; the rest is worked out.** *Built: PR 345.* *Tweak. `ga.ts` (`earthBarSize`), `model.ts` (`EARTH_BAR`), `GaProps.svelte`, `schedules.ts`, E149, E229, E208, E230. Raised and ruled 9 Dec 2026, on build 0.8.141; from the M10 kit table and the M6 threaded bar sheet you gave. Turns E229's three-times-the-thread round.*

  - *Your ruling:* choose the hole size and the count of holes, and Ferrule generates the rest. Four sizes, M5, M6, M8, M10. Nothing is resized by hand.
  - **Picked: the thread and the ways.** No length, width or thickness box, and no handle to drag.

    | | M5 | M6 | M8 | M10 |
    |---|---|---|---|---|
    | Pitch, mm: 3 × thread + 7 | 22 | 25 | 31 | 37 |
    | Width, mm: 3 × thread, up to the next 5 | 15 | 20 | 25 | 30 |

  - **Length = (ways + 2) × pitch, up to the next 10 mm:** a pitch for each hole and one at each end, which takes the fixing slot. A bar is cut to length; no stock lengths.

    | Ways | M5 | M6 | M8 | M10 |
    |---|---|---|---|---|
    | 4 | 140 | 150 | 190 | 230 |
    | 6 | 180 | 200 | 250 | 300 |
    | 10 | 270 | 300 | 380 | 450 |
    | 16 | 400 | 450 | 560 | 670 |
    | 20 | 490 | 550 | 690 | 820 |
    | 30 | 710 | 800 | 1000 | 1190 |

  - **Where the figures come from.** M6 at 25 mm centres and 15 or 20 mm wide is the threaded bar sheet (2.5 to 3.3 times the hole, as you read it; 20 taken). M10 at 37 mm reproduces the kit table's lengths where it steps (checked by a script), and that table's 100 mm width is over its supports, not the bar. M5 and M8 lie on the same line between them.
  - **Holes are drawn** at the pitch, centred along the bar, with a slot at each end.
  - **The bill of materials line** says the thread, the ways and the length × width. Thickness isn't asked for or shown.
  - CK-84's count (E230) reads the ways as now. E208's pair is centred with the bar's new width.
  - *My calls:* ways are any whole number from 2 to 40; the default bar is M5, 10 ways.

  **To look at once built.** KS-01's and DB-01's backplates: each bar at its worked-out size, no boxes for size in its Properties, and the bill of materials line.

- [x] **E255. A selector on the door turns to its position in Simulate.** *Built: PR 343.* *Tweak. `GaLayer.svelte`, E223, E192. Raised and ruled 9 Dec 2026, on build 0.8.141. Turns E223's call round.*

  - A hand-off-auto or any selector on the door points at the position it's stepped to, by E192's directions. In Simulate only; on the drawing it points as now.

- ~~**E256. Batteries in series aren't read as one source.**~~ *Withdrawn 9 Dec 2026: it's drawn today by setting the batteries up to suit, one a power output and the other a* Through *point that passes it on (your case, pictured that day). Nothing to build.*

- [x] **E257. A device picked through a detail loses its distances after the click.** *Built: PR 344.* *Fix. `Canvas.svelte`, `GaLayer.svelte`, E225, E216. Raised 9 Dec 2026, on build 0.8.141.*

  - A lamp or other device picked through a frame keeps its distances shown while it's picked, as on its own sheet.


- [x] **E258. The hint box doesn't go dark.** *Built: PR 347.* *Done by E260, which removes the list it was missing from; ticked with it.* *Fix. `style.css` (the dark interface's list), `Canvas.svelte` (`.hints`), E207. Raised 9 Dec 2026, on build 0.8.141.*

  - The dark interface turns a list of named panels over, and the hint box isn't on it. It joins the list.

- [x] **E259. Simulate's *This sheet* lists what a door sheet works.** *Built: PR 343.* *Missing. `SimPanel.svelte` (*This sheet*), `Canvas.svelte` (`doorInputs`), E223, E96. Raised and ruled 9 Dec 2026, on build 0.8.141.*

  - *Your words:* the door's buttons and switches work, but *This sheet* is what shows at a glance what can be operated, and on a door sheet it's empty.
  - **On a layout sheet, *This sheet* lists the parts its door devices work,** and those shown through a detail on it: the same rows as on their schematic sheet, lamps included, so the door reads as a panel of its own.

- [x] **E260. The interface's colours come from one palette; dark is a theme of its own; Solarized Light and Dark with it.** *Built: PR 347 (the palette and dark), PR 348 (Solarized).* *Tweak. `style.css` (the dark interface's filter), `settings.svelte.ts`, every component's styles (about 790 colours written in place, 184 different, in 68 files), `SettingsDialog.svelte`. Raised and ruled 9 Dec 2026, on build 0.8.141; pictures of the Devices window and a toast in dark, that day. Takes in E258.*

  **What's wanted.** *Your words:* dark is the one you work in, and it isn't great: fringing, and colours that want tweaking. A palette makes it manageable going forward, keeps the interface usable and updatable whatever the theme, and stops misses like the hint box.

  **What it is today.** Dark isn't a set of colours. It's the light interface turned over by a filter, panel by panel from a list in `style.css`, with pictures turned back. A panel not on the list stays light (E258), and nothing can be tuned for dark alone.

  - **One palette file:** about twenty named colours (the desk, a panel, a raised panel, lines, text, quiet text, the accent, picked, a button, a field, error, warning, good, and their text). Each theme is one set of values for those names.
  - **Every interface colour reads a name.** A test fails where a component's style writes a colour in place, as one fails where a modifier key is read outside the key table.
  - **The filter goes,** and the list of panels with it. Dark is its own set, tuned by hand: no fringing, amber and red chosen to read on dark, a warning toast that isn't a mustard slab.
  - **Four themes in Settings:** Light, Dark, Solarized Light, Solarized Dark, in place of the dark tick. The two Solarized sets take the published Solarized colours.
  - **The sheet is not themed:** paper (as chosen in Settings) and black ink, Colour check's colours and Simulate's are the drawing's, as now (design-v0.2 §10). Print and PDF are untouched.
  - *For whoever builds it:* about 120 of the colours are in the sheet and layout drawing and stay. Selection, guides and handles drawn over the sheet read the palette's accent.

  **To look at once built.** One sweep of screenshots, each theme: Draft with Properties and the Browser, Design's views, the Devices window, Check, Simulate's panel, Settings, a toast of each tone, the hint box.

- [x] **E261. A wire straight from an incoming supply is a field core, with no choice.** *Built: PR 341.* *Tweak. `wires.ts` (`isFieldWire`, `fieldEnd`), `conductors.ts`, `Props.svelte` (a wire's *Kind*), E46, E90, E169, E219. Raised and ruled 9 Dec 2026, on build 0.8.141.*

  - *Your reasoning:* the cable from an incoming supply doesn't take the supply's number as a rail's wires do, and shouldn't: it goes into an isolator and comes out a switched potential (E219). It's the incoming cable, so it's field, and that shows good practice plainly: an incoming feed goes through an isolator first.
  - **Today** it's a panel wire unless its supply is drawn below the boundary or its *Kind* is set to *Field core* by hand.
  - **A wire with an end on an incoming supply is a field core.** Its *Kind* is greyed, saying why. As any field core: dashed, marked for the terminal it lands on, no colour unless set by hand (E90), no number printed unless *Show number* is ticked.
  - The supply's number starts where a rail or block assigned to it does, as now. Nothing is checked or enforced about the isolator (R39).
  - *For whoever builds it:* Check must gain no finding from it (a field core with no boundary terminal is expected here); E219 still reads a supply's side from the wiring; the wire list and markers treat it as any field core. Every example's incomer changes on its print; KS-01 gains a supply wired straight onto a rail, to see it reads sensibly.

- [x] **E262. *To draw* is a window, opened from Draft and Design; Draft's *Plant* window goes.** *Built: PR 353.* *Tweak. `ToDrawView.svelte`, `PlantDialog.svelte`, `EditorView.svelte`, `DesignView.svelte`, R6. Raised and ruled 9 Dec 2026, on build 0.8.141.*

  - *Your words:* To draw is well laid out and simple, but while drafting all that's reachable is *Plant*, which isn't a good window. Draw everything from To draw.
  - **One window, *To draw*,** a tiling window as Devices is (E222), on Draft's bar where *Plant* was and on Design's. It leaves Design's row of views.
  - **It does all the Plant window did:** what's not drawn yet first, then what's drawn, each still placeable where it has another view to give (a plant's Power or Controls, a module's next run of channels, E112, E94).
  - Opened from Design, picking a line goes to Draft on the sheet last open, as now (confirmed 9 Dec 2026).

- [x] **E263. Design's views are drawn as tabs.** *Built: PR 352.* *Tweak. `DesignView.svelte`, `style.css`. Raised and ruled 9 Dec 2026, on build 0.8.141. With E260's palette.*

  - The row of views looks like the buttons beside it (*Check*, *Points schedule*). It's drawn as tabs, joined to the view under them; the buttons stay buttons. The workbench row (Design, Draft…) keeps its own look.

- [x] **E264. A lamp's device can set its colour.** *Built: PR 350.* *Missing. `devices.ts`, `DeviceProps.svelte`, `symbols.ts` (a lamp's colour), `ga.ts`, `Props.svelte`, E141, R11, R14. Raised and ruled 9 Dec 2026, on build 0.8.141.*

  - *Your ruling:* a lamp device has a field for its colour, which overrides the colour set in Draft: the real kit decides what a part is.
  - **A lamp device has a *Colour*, empty to start.** Set, every lamp given that device is that colour, on the schematic, the door and in Simulate; the lamp's own *Colour* in Draft is greyed, saying it's its device's. Empty, the lamp's own stands as now.
  - The lamp's own colour is kept under it, and is back if the device's is cleared or the device changed (confirmed 9 Dec 2026). R11 isn't turned: the device's colour is set by hand.
  - **The principle, for parts from here on** (your words, 9 Dec 2026): the real part defines the part's configuration. With no device, a part falls back to what Draft sets, which is fine; with one, the device's data governs.

- [x] **E265. Design's *Equipment*: plant and parts managed in one view.** *Built: PR 352.* *Tweak. `DesignView.svelte`, `DesignTable.svelte`, `DevicesView.svelte`, `DesignProps.svelte`, `design.ts`, R6, R40. Raised and ruled 9 Dec 2026, on build 0.8.141. In place of Design's Plant and Devices views. Picture: the canvas *Ferrule mock-ups: Design views and toasts*, row *Agreed 9 Dec: to verify against*, *Equipment: Plant* and *Equipment: Parts*.*

  - *Your rulings:* layout B, three columns; the view manages plant by itself, add, rename, move and delete; *Equipment* names it, taking in plant and parts; devices are a layer under it, in their window (E266).
  - **Design's views are *Equipment*, *Controller* and *Network*** (tabs, E263), with *To draw…* (E262) and *Devices…* as windows.
  - **Three columns:** the list; the picked thing's page; Properties for what's picked (the plant, or one of its points).
  - **The list has *Plant* and *Parts*.** Find, and filters: *No device*, *Not drawn* for plant; *No device*, *Not placed* for parts.
  - **Plant:** grouped by system, a line each with its tag, description, points, whether it's drawn and has a device. ***New system* and *New plant*** on the list's heading, in those words (in place of *+ System*, *+ Plant*; *New point* likewise). A system's menu: Rename, Move up, Move down, New plant in it, Delete system. **Deleting a system puts its plant under *No system***, as now, without asking.
  - **A plant's page:** its heading with Duplicate and Delete; its device on a line (E267); its terminals; its points.
  - **Parts:** everything drawn that needs a device, grouped by kind as the Devices view does. A part's page says what its device says (takes, draw, poles, rating, size, colour). Ticked parts are set together. Parts are made and deleted in Draft only (confirmed 9 Dec 2026).
  - **Everything the Plant table does today is still done:** a point's channel is allocated in its row of the plant's Points table (with *Suggest*), *By* and *this panel only* are kept, and the *Needs / Have / Spare* line stays at the foot. Several plant can be picked in the list (Shift or Ctrl and a click) for *Duplicate ×n…*, a move to a system or a delete. *From the continuity check: the mock-up doesn't show all of these; none is dropped.*
  - The Table (v0.6 E34) and the points schedule are untouched. *For whoever builds it:* Import points, Duplicate ×n and Templates keep working on the list's picked plant.

- [x] **E266. The Devices window: a list and a page, and devices made, copied and deleted in it.** *Built: PR 351.* *Tweak. `DevicesWindow.svelte`, `DeviceProps.svelte`, E114, E160 to E164, E222, R12. Raised and ruled 9 Dec 2026, on build 0.8.141. Picture: the canvas *Ferrule mock-ups: Design views and toasts*, row *Agreed 9 Dec: to verify against*, *The Devices window*.*

  - *Your ruling:* devices in a window, so long as they can be fully managed from it; the table's figures (draw, output and the rest) stay on show.
  - **The one place a device is edited,** opened by *Devices…* or *Go to device* from any workbench, tiling as now. Design's Devices view goes (E265).
  - **Left, the list:** *Project* and *Library* as now; find, kind, sort (name, most used); filters *Not used*, *Something not set*; groups by kind, with *Collapse all*. Each line says what its row says today by its kind (takes, draw, poles, rating, gives) and how many use it.
  - **Right, the picked device's page:** its fields as now; *New device*, *Duplicate*, *To library…*, *Delete*; and *Used by*, each a link to its part or plant. Delete is refused while it's used, naming them (confirmed 9 Dec 2026): its parts are given another device or none by hand, then it's deleted.
  - Syncing with the library stays by hand, with its rundown (R12).

- [x] **E267. A plant device has terminals; giving it to a plant brings them.** *Built: PR 350.* *Missing. `devices.ts`, `DeviceProps.svelte`, `TerminalsDialog.svelte`, `design.ts`, `ops.ts`, v0.5 A66. Raised and ruled 9 Dec 2026, on build 0.8.141. The canvas's pairing window isn't built: there's no rundown. Picture: the canvas *Ferrule mock-ups: Design views and toasts*, row *Agreed 9 Dec: to verify against*, *To draw, and giving a device*.*

  - *The workflow, in your words:* the plant is made first, from the description of operations, before the kit is known. The device is set up once it is, from its datasheet, with its real terminals. It's then given to the plant, and the points are set up on the plant, for Simulate.
  - **A device that suits plant has a Terminals table,** a row a terminal as a plant's Terminals window has (number, id, group, shown as), with *New terminal*. **Never one typed box of ids** (ruled again 9 Dec 2026).
  - **Giving a plant a device overwrites its terminals with the device's, in order** (ruled 9 Dec 2026, in place of a pairing rundown, which was overkill): the plant's first terminal becomes the device's first, its second the second, and so on, each taking the device's id, group and *shown as*. More on the device: they're added. Fewer: the plant's last ones are removed. Nothing is paired, mapped or reordered, and nothing is asked.
  - **Wires and points stay on by place:** a wire on the plant's second terminal is on the device's second. A terminal removed from the end loses its wire's end and its place in any point, as when a terminal is deleted from a plant today; Check says what's left loose or short (R10: nothing is filled in for it). A toast says what was done: *B9-12 has its device's 2 terminals; 1 removed*.
  - **A device carries no points:** they're for Simulate and are the plant's. (A controller module's model does carry its points, v0.4.x; that's left as it is.)
  - A plant's terminals can still be changed on the plant afterwards; its device line then says it differs, with a button, ***Take the device's***, that overwrites them again the same way (ruled 9 Dec 2026). **One way only:** a plant never puts its changes onto a device; a device is changed in the Devices window. Nothing syncs by itself (R12).

- [x] **E268. A wire prints its colour only where the colour starts.** *Built: PR 341.* *Tweak. `wires.ts` (`colourByDefault`, `legLabels`), `feed.ts`, E3, E4, E152, E219. Raised and ruled 9 Dec 2026, from a print of CP-02 sheet 4 on 0.8.141 set beside the reference. **For the tenth fix build: with step 2, or last before the build if step 2 has merged.***

  - *Your ruling:* after a switch, a contact or a terminal, where the potential's colour hasn't changed, the colour isn't printed by default. It says nothing new, and the sheet is cleaner without it.
  - **A wire prints its colour by default only where it differs from what feeds it:** the wire or rail on the supply's side of the switch, contact, fuse or terminal it comes through (the side E219 and `feed.ts` already read). Same colour: none printed.
  - **Still printed:** a rail's colour at its end; a wire of another colour than its feed (a green-yellow tee, a hand-set colour); a wire with no coloured feed behind it (out of a transformer, a power supply, a controller output), which is where its colour starts.
  - *Show colour* ticked on a wire prints it whatever the rule says; Colour check still colours every wire on screen; the wire list and markers still carry every colour.
  - *My call:* where the feed can't be told (a wire between two parts with no supply side found), the colour prints, as now.

  **To look at once built.** CP-02 sheet 4, printed: no *Rd* on the wires under the contacts or up from the terminals; the lamps' own codes still there.

- ~~**E269. A wire's colour sits close on its number.**~~ *Replaced by E272, 9 Dec 2026: the colour goes on the other side of its wire from the number. If already built, E272 undoes it.* *Tweak. `wires.ts` (`wireTexts`, `labelAround`), E239. Raised and ruled 9 Dec 2026, same print. With E239, in step 2 or last.*

  - *Your ruling:* the colour is printed a paragraph's gap from the number; it should close up on it.
  - **The colour's line sits a quarter of its height clear of the number's,** over it or under it (E239), read as one label. *My call: a quarter.*

- [x] **E270. A wire into a terminal doesn't repeat the terminal's number.** *Built: PR 341.* *Tweak. `wires.ts` (`numberByDefault`, `legsShowingNumber`), E219. Raised and ruled 9 Dec 2026, same print. Turns round what was kept as built on 8 Dec 2026 (a wire's number printing where it goes into a terminal). In step 2 or last.*

  - *Your ruling:* a wire from a terminal is tagged by default, and it's implied: the wire is on the terminal, and the terminal says the number.
  - **A wire whose number is the number of a terminal it lands on, on that sheet, prints no number by default.** A wire on a terminal with a different number (a plain terminal carrying a rail's 3, E219) still prints its own.
  - *Show number* ticked prints it; the wire list and markers are unchanged.
  - *My call:* this is for terminals on a strip or the boundary block. A wire on a plant's or a part's terminal is as now.

- [x] **E271. Sheet-column wire numbers go back to 2.3 mm.** *Built: PR 340.* *Tweak. `geometry.ts` (the wire number's size), `wireroom.ts`, E220, E238. Raised and ruled 9 Dec 2026, same print. Turns E220's 2.0 mm round. In step 2 or last.*

  - *Your ruling:* with *Auto*, *Across* and *Along* now there for a number that won't fit (E238), the size goes back to what it was. That was 2.3 mm (ruled 7 Dec 2026), the size tags and a supply's number are; you remembered it as 2.2.
  - **One size again, 2.3 mm, for every wire number.** *To judge:* `99-99` at 2.3 mm is 5.7 mm wide and poles are 5.5 mm apart, so on three poles side by side a five-character number runs along its wire, as it did before E220; four characters (`9-99`, 4.5 mm) still read across.

- [x] **E272. A wire's colour reads across, on the other side of its wire from the number.** *Built: PR 340.* *Tweak. `wires.ts` (`wireTexts`, `labelAround`), `wireroom.ts`, E238, E26. Raised and ruled 9 Dec 2026, from the print of CP-02 sheet 4. In place of E239 and E269. **For the tenth fix build: with step 2, or last before the build.** To judge on a print (your words: see how this reads).*

  - *Your ruling:* colours always print across, read left to right, on the right-hand side of the wire, opposite the tag.
  - **On an upright wire:** the number on the left (E238), the colour on the right, level with it. **On a level wire:** the number over the wire, the colour under it. Each is beside the same point of the wire, so they still read as one label, with the wire between.
  - **The colour is never turned.** With the number set *Along* (E238), the number runs along the wire's left and the colour stays across on its right.
  - **No room on its side:** the colour moves along the wire to where it's clear, as now; it never crosses to the number's side. CK-85 says where it still sits on something.
  - A wire with a colour and no number printed (E270) shows the colour alone, on its side.
  - Dragging a wire's text slides both together along the wire, as now.
  - *My call:* the colour keeps its distance from the wire that the number has on its side.

  **To look at once built.** CP-02 sheets 2 and 4 and KS-01 sheet 1, printed: every colour on the right of an upright wire and under a level one; three poles side by side.

- [x] **E273. Check says where a panel wire has no colour.** *Built: PR 341.* *Missing. `checks.ts`, E3, E268, R39 (asked for here). Raised and ruled 9 Dec 2026. For the tenth fix build, with E268 or last.*

  - *Why:* with E268 a wire prints no colour where it's the same as its feed's. A blank on the print must mean that and nothing else, never *not set*.
  - **A warning, once a conductor:** *Sheet n: wire 4-11 has no colour*, where a panel wire has none set and inherits none (E3). Not for a field core (its *Auto* is none, E90), nor an earth wire where its colour is given by rule.
  - Read at 0.8.141: Check has no such finding today.
  - *My call:* a warning, not an error; it's in the *Numbering and tags* group.

- [x] **E274. Part icons in lists are drawn in the theme's text colour.** *Built: PR 355.* *Fix. `SymbolIcon.svelte`, E260, R47. Raised 10 Dec 2026, on build 0.8.157.*

  - *What was found:* on a dark theme the Parts list's text is light and its part icons are still black, so they barely show.
  - An icon in the interface reads the palette's text. A symbol on the sheet is untouched (R47: the sheet isn't themed).
  - **To look at once built.** The Parts list, the part picker and To draw, in each theme.

- [x] **E275. The Network view reads on a dark theme.** *Built: PR 355.* *Fix. `NetworkView.svelte`, E260, R47. Raised 10 Dec 2026, on build 0.8.157.*

  - *What was found:* on a dark theme the Network view's drawing is black on a dark ground.
  - *My call:* the view is interface, not a sheet, so its lines and text read the palette (text, lines, accent). *Place as sheet* still makes a sheet in ink on paper.

- [x] **E276. A wire's colour slides by itself.** *Built: PR 357.* *Tweak. `wires.ts`, `model.ts` (a place of its own for the colour, beside `labelAt`), E272, E217. Raised and ruled 10 Dec 2026, on build 0.8.157.*

  - *Your ruling:* the colour can't be slid past the number: they're to be placed separately.
  - A wire's number and its colour are two labels, each dragged along the wire on its own (free, Ctrl snaps, E217). Until it's dragged the colour starts where E272 puts it, across from the number.
  - *Reset* on the wire puts both back. A colour set to hide still hides (E268).
  - The file changes (a second place on a wire): the format moves on (R42).

- [x] **E277. A plant's terminals are on its page, under its points.** *Built: PR 363.* *Tweak. `PlantPage.svelte`, `TerminalsDialog.svelte`, v0.5 A67, R6. Raised and ruled 10 Dec 2026, on build 0.8.157.*

  - *Your ruling:* terminals are always showing, below Points, not a pop-up.
  - The Terminals window's table moves onto the plant's page as a section under *Points*, with its add line at its foot. The *Terminals…* buttons on the page and in Properties go.
  - **Only with one plant picked.** With several picked, or a system, the page is their points in one table as now, and no terminals: there's no one plant for them to belong to.
  - *My call, to confirm:* a module's *Terminals…* in Controller stays a window in this entry, as Controller has no page to put it on. Say if it should move too (R8).
  - **Ruled 10 Dec 2026, 18:43: it goes in.** *Your words:* the more that's readily discoverable and accessible the better, the less clicking and the fewer duplicate buttons the better; scrolling is fine, it doesn't detract from readability.

- [x] **E278. Duplicate, Save as template and Delete are on the page's heading, once.** *Built: PR 363.* *Tweak. `PlantPage.svelte`, `DesignProps.svelte`, `EditorView.svelte` (Design's bar), R6. Raised and ruled 10 Dec 2026, on build 0.8.157.*

  - *What was found:* *Duplicate ×n…* shows three times (the page's heading, Properties and the top bar), *Delete* twice, and *Save as template…* is only in Properties.
  - **The page's heading has the three, in this order:** *Duplicate ×n…*, *Save as template…*, *Delete*; the same with several plant picked.
  - **Properties loses** *Duplicate ×n…*, *Save as template…* and *Delete plant*. *Delete point* and *Delete system* stay: they're the only ones.
  - *From the sweep, 10 Dec 2026:* E292 takes Design's Properties column away. *Delete point* is then in the point's strip, and *Delete system* in the system's menu in the list, where it is already.
  - **The top bar loses** *Duplicate ×n…* (E282).

- [x] **E279. A plant with no device: its links open the Devices window, and *Set on its device* goes.** *Built: PR 364.* *Fix. `DesignProps.svelte` (lines 395 and 405), `editor.svelte.ts` (`showDevice`), E246, E265. Raised 10 Dec 2026, on build 0.8.157; E246 marked broken in `qa-v0.8.157.md`.*

  - *What was found:* with no device, *Devices →* and *Edit in Devices →* do nothing. Read at 0.8.157: both call `showDevice`, which goes to the plant's row in Equipment, where you already are. It was written for the Devices view E265 took away.
  - With no device, *Devices →* opens the Devices window. The line *Set on its device. Edit in Devices →* and the greyed Maker and Model show only when it has a device.
  - The same on a module (`ControllerProps.svelte`) and a layout item (`GaProps.svelte`), which call it the same way.
  - *From the sweep, 10 Dec 2026:* with E292 the plant's and module's lines are in the plant's block and the module's strip. The rule is the same there: no device, no *Set on its device* line. Layout's Properties stays and is fixed as written.

- [x] **E280. *To draw* folds away while you place.** *Built: PR 355.* *Tweak. `ToDrawView.svelte`, `EditorView.svelte`, E262. Raised and ruled 10 Dec 2026, on build 0.8.157.*

  - Picking *Place on sheet* hides the window; it comes back when the view is placed or the placing is cancelled (Esc). With Alt held to keep placing, it comes back after the last.
  - It comes back where and as it was (floating or tiled), on the same line.

- [x] **E281. Load figures: 1.8 mm, a thin edge, and *no draw set* readable.** *Built: PR 360.* *Tweak. `Canvas.svelte` (the figures), `drawing.css`, E113, E118, R30. Raised and ruled 10 Dec 2026, on build 0.8.157. Picture: the canvas *Ferrule mock-ups: 0.8.157 QA*, *On the sheet*.*

  - *Your ruling:* the outline is too thick and heavy and covers components: 1.8 mm with a thinner outline; *no draw set* has low contrast.
  - Figures are 1.8 mm, regular weight, with a hairline of paper round them and no slab behind.
  - *Drawn in the picture, and ruled 10 Dec 2026 ("the mock-up is better"):* the figure in ink blue; the word *Live* dropped (the first figure is what's drawn now, *max* names the other); *no draw set* in dark amber at the same weight (R36: it's a warning, not a fault).

- [x] **E282. Design's top bar: Check, To draw | Schedules | Devices, Templates | Import points.** *Built: PR 355.* *Tweak. `EditorView.svelte`, E262, E263, R40. Raised and ruled 10 Dec 2026, on build 0.8.157.*

  - Left to right: *Check*, *To draw…*, a rule, *Schedules*, a rule, *Devices…*, *Templates…*, a rule, *Import points…*.
  - *Points schedule* is renamed *Schedules*; it still opens on its Points tab from Design.
  - *Duplicate ×n…* goes (E278). ***Templates…* stays** (ruled 10 Dec 2026: it was missed from the order as written; templates are inserted from it). It sits beside *Devices…* (ruled 10 Dec 2026).
  - *My call:* a view's own buttons (Controller's *Add module*, *Unallocate*, *Suggest*; Network's *Place as sheet* and *Add network*; Parts' *New device*, *Set picked to…*, *Pick by type*) follow after a last rule, as now.

- [x] **E283. Draft's top bar: Check, To draw | Schedules, Expectations, Table | Supplies, Templates, Renumber.** *Built: PR 355.* *Tweak. `EditorView.svelte`. Raised and ruled 10 Dec 2026, on build 0.8.157. Picture: the canvas, *Draft*.*

  - Left to right: *Check*, *To draw…*, a rule, *Schedules*, *Expectations…*, *Table*, a rule, *Supplies*, *Templates*, *Renumber*. Nothing is added or removed.

- ~~**E284. A toast is drawn at the top, left of the overview.**~~ *Withdrawn 10 Dec 2026, before it was built: up beside the overview it was pushed too far over. With the hints in the bottom bar (E289) a toast covers none of them, so it keeps E240's place, the bottom right.*

- [x] **E285. A wrapped link label is justified to its arrow's side.** *Built: PR 357.* *Tweak. `symbols.ts` (a link end's label block), E235, E41. Raised 10 Dec 2026, on build 0.8.157. Picture: the canvas, *On the sheet*. Ruled 10 Dec 2026: as you envisioned it.*

  - A link end's label on more than one line: its arrow to its left, lines start on the left; its arrow to its right, they end on the right; its arrow above or below, they're centred. One line is as now.
  - Which side is read from where the label block sits against the arrow after a drag: over or under it when they overlap across, else left or right.
  - *My call:* link ends only. A part's wrapped label keeps E41's rule (labels sit left of a part, ending on the right).

- [x] **E286. A DIN rail is drawn with its slots, along its own direction.** *Built: PR 358.* *Fix and tweak. `GaLayer.svelte` (line 261), `ga.ts`, E251. Raised and ruled 10 Dec 2026, on build 0.8.157. Picture: the canvas, *On the sheet*.*

  - *What was found:* a rail shorter than its 35 mm width draws its dashed line across it: the line follows the longer side, not the rail.
  - The dashed line goes. A rail is drawn as perforated rail: slots along its centre, and a thin line 4 mm in from each edge for the hat's lips. Slots follow the rail's direction whatever its length.
  - *From the sweep, 10 Dec 2026:* read at 0.8.157, a rail's direction is worked out from its longer side wherever it's asked (`railMidway`'s `upright = rail.h > rail.w`, and the drawing). **A rail keeps its direction as its own,** set when it's drawn and turned only by R; everything that asks reads that. The file changes: the format moves on (R42).
  - *Ruled 10 Dec 2026, from the common perforated 35 × 7.5 rail:* slots 18 × 6.3 mm, round ended, every 25 mm, centred on the length. A rail too short for one whole slot draws one shortened.

- [x] **E287. A device can't be put down on trunking, or trunking on a device.** *Built: PR 359.* *Missing. `ga.ts` (`overlaps`, boxes), `ops.ts` (`moveGaItems`), `GaLayer.svelte`, `checks.ts`, R31, R39. Raised 10 Dec 2026, on build 0.8.157. Drafted from your question and ruled the same evening: as you were thinking.*

  - **The test is boxes on one plate:** a device's or earth bar's outline against a trunking run's. Trunking against trunking is left as E194 has it (a run butts up to another, at a corner or a tee). A device on a rail is allowed (that's where it lives); a rail against trunking isn't tested here.
  - **While dragging,** the outline of what's carried turns amber where it would land on the other. **On release it goes back** where it was, with a plain toast: *K1 can't sit on trunking*. Nothing is pushed aside (R31).
  - **The same for every way in:** placing, a typed distance (E216), align and distribute, a nudge, a rail moved with its devices (E253: the whole move is refused), and trunking dragged longer.
  - **Alt doesn't override it:** Alt turns helpers off; this isn't a helper.
  - A file that already has one on the other isn't moved. Check says it once (*Sheet n: K1 sits on trunking*), asked for here (R39).
  - Device on device, off a rail, isn't tested here (on a rail they butt, and Check says where two overlap).

- [x] **E288. Dark follows Dark+.** *Built: PR 356.* *Tweak. `palette.css` (`html[data-theme="dark"]`), E260, R47. Raised and ruled 10 Dec 2026, on build 0.8.157. Picture: the canvas, *Dark, following Dark+*.*

  - The Dark theme's values become Dark+'s; the names and the other three themes are untouched.
  - `desk #1e1e1e`, `panel #252526`, `raised #303031`, `line #3c3c3c`, `line-strong #6b6b6b`, `text #cccccc`, `text-2 #bbbbbb`, `text-3 #a6a6a6`, `accent #3794ff`, `picked #04395e`, `button #3a3d41`, `field #3c3c3c`, `error #f14c4c` on `#5a1d1d`, `warn #cca700` on `#352a05`, `good #73c991`, `lit #dcdcaa`, `violet #c586c0`, `tip #252526` with `#cccccc`.
  - *Where they're from:* the theme's two files set the editor ground, tabs, menus, placeholder and the syntax colours; the rest are the editor's own defaults for a dark theme, written from memory here. **Whoever builds it reads each against the source before it goes in.**
  - *Ruled 10 Dec 2026:* one name added to the palette, a filled button's ground (`#0e639c`, white text), as white on the link blue is only about 3:1. The other themes give it their accent.
  - Grounds mixed for *good*, *lit* and *violet* are tinted from their colours, as Solarized's are.
  - **To look at once built.** E260's sweep of screenshots, for Dark.

- [x] **E289. A bottom bar: hints on the left, where you are on the right; the hint box goes.** *Built: PR 360.* *Missing. `EditorView.svelte`, `keys.ts` (the hints' rows, E207), `Canvas.svelte` (the pointer's place), E240, R6, R21. Raised and ruled 10 Dec 2026, on build 0.8.157. Picture: the canvas *Ferrule mock-ups: 0.8.157 QA*, *Draft*.*

  - *Your ruling:* the bottom bar as drawn; with it, the toast goes back where it was.
  - **One line at the foot of the window,** in every workbench, in the panel's colour.
  - **On the left, the hints:** what's hovered or the tool in use, then its keys, read from the key table as the hint box does (E207). Nothing hovered and no tool: empty. What doesn't fit is cut at the right, most used first.
  - **On the right:** how many are picked, the sheet-column under the pointer (*2-30*; millimetres on a layout), the sheet (*2 / 16*), the zoom, and when it was last saved.
  - **The hint box goes,** and the line at the foot of the sheet with it: hints have one place (R6). R21's examples are reworded to name the bar in their place.
  - **A toast keeps E240's place,** the bottom right, just above the bar (E284 withdrawn).
  - *My calls:* Check's count stays on its button only (R6); nothing on the bar is a button in this entry.
  - **To look at once built.** Each workbench in each theme; a long hint on a narrow window.

- [x] **E290. The Devices window: a row is a name and chips; a page is a heading and four blocks.** *Built: PR 362.* *Tweak. `DevicesWindow.svelte`, `DeviceProps.svelte`, E266, E125. Raised and ruled 10 Dec 2026, on build 0.8.157 ("a great layout, but a wall of text"; the mock-up "looked cleaner"). Picture: the canvas, *Devices window*.*

  - **A row in the list:** its name, then maker and part number quiet on the same line, and how many use it at the right. Under it, what matters for its kind as small labelled chips (*Takes 24 V AC*, *Draw 8 VA*, *Poles 4*), amber where one isn't set.
  - **Off the row, onto the page:** its size, and *Not in the library*.
  - **The page's heading:** its kind, its name, one quiet line (maker, part, where it's kept, serial), the same chips as a summary, and *Duplicate*, *To library…*, *Delete* at the right.
  - **Four headed blocks,** two across: *What it is* (name, maker, part number, suits), *Electrical* (by kind: takes, draw, poles, rated current), *Size and print*, *Used by*. Labels to the left of their boxes; number boxes short, with the unit beside.
  - Nothing is added to a device or taken from it by this entry: the same fields, laid out.
  - *From the sweep, 10 Dec 2026:* E291 adds fields by kind. It's built first, and its fields go in the page's *Electrical* block, or a block named for the kind where they aren't electrical (a selector's positions), with a chip on the row for each that's set.

- [x] **E291. A device drives its part, for every kind.** *Built: PR 361.* *Tweak. `devices.ts` (`DeviceEntry`), `DeviceProps.svelte`, `Props.svelte`, `symbols.ts` (each part's `params`), `checks.ts`, R46, R48, R31. Raised and ruled 10 Dec 2026, on build 0.8.157. Widens E264 (a lamp's colour) to every kind in *Suits*.*

  **What's wanted.** *Your words:* every configurable property of a part is configured on the device that suits it, so parts are co-ordinated with their devices and real equipment drives what they do.

  **How a property behaves** (ruled 10 Dec 2026, all as drafted):
  - With a device, the part's box in Properties is greyed and shows the device's value, as Maker and Model do.
  - Where the device leaves a property empty, what Draft sets stands for that property.
  - With no device, Draft sets everything, as now.
  - Where the device and the drawing disagree (a 2-pole device, three poles drawn), Check says so; nothing is redrawn (R31).
  - Tag, label, places, flip, what drives a contact and a lamp's test feed stay the drawing's.
  - **A part out of step with its device gets *Take the device's*** (ruled 10 Dec 2026, 19:25), as a plant has for its terminals (R48). Where a property that changes the part's terminals differs from its device's (poles, ways, auxiliaries, changeover, positions, a lamp's test terminal, an earth block's terminals), the part's Properties says it differs, and *Take the device's* redraws the part to the device, by hand, as one undo step. Wires on terminals that stay keep their place; ~~a wire on one that goes is left loose and Check says so, as E267 does~~ **a wire on one that goes is taken with it** (ruled 11 Dec 2026, on 0.8.169 as built: *if a wire has no end point we don't keep it drawn; dropping a way, you lose its wires*), as when a terminal is taken off a part by hand (DR-100); *Undo* brings both back. Nothing is taken by itself.

  **Which properties, first pass, read from `symbols.ts` at 0.8.157; whoever builds it reads each kind in full first.** *Your ruling, 10 Dec 2026:* what depends on the part can be driven by its device; anything of the layout, or that's the same whatever the part (labels, rotation), can't be. The table is to that rule, and a property it misses is sorted by it.

  | Kind | Already the device's | Moves to the device | Stays the drawing's |
  |---|---|---|---|
  | Relay, contactor, timer coil | takes, draw, poles | maker's function code; a timer's kind of timing | a timer's set time; tag and table |
  | Circuit breaker | rated current, *Prints* | poles | |
  | Isolator | rated current | main poles, auxiliary NO and NC | |
  | Fuse | rated current | poles | |
  | Fused terminal | | rating | its strip |
  | Transformer | takes, gives, rating, efficiency | *Safety isolating* | |
  | Socket outlet | draw | | *Earth from the top* |
  | Earth block | | terminals | *Horizontal* |
  | Connector | | ways | |
  | Distribution block | ways | | |
  | Indicator lamp | colour, draw, takes | *Lamp test terminal (T)* | *Test feed* |
  | Push button | colour | poles | |
  | Selector | | poles, changeover, how many positions | each position's name |
  | Motor | draw | rating | |
  | Plant | terminals, *Generic* | | points |
  | Controller module | its channels | | |
  | Earth bar (layout) | | thread, ways | where it sits; its length and width are still worked out (E254) |
  | Earth terminal | | nothing of its own | its strip |

  - A timer's set time stays in Draft (ruled 10 Dec 2026: "good call"). A selector's position names are labels, so the drawing's by the rule above.
  - The file changes (new fields on a device): the format moves on (R42). The examples' devices are filled in to match what their parts set today.

- [x] **E292. Design is edited in place; its Properties column goes.** *Built: PR 364.* *Tweak. `DesignView.svelte`, `DesignProps.svelte`, `ControllerProps.svelte`, `ControllerView.svelte`, `PlantPage.svelte`, `PartPage.svelte`, E265, E277, E278, R6. Raised and ruled 10 Dec 2026, on build 0.8.157. Pictures: the canvas *Ferrule mock-ups: 0.8.157 QA*, its row *Design edited in place*.*

  - *Your words:* removing Properties and editing at the point where the thing is may streamline it and read better; the more that's readily accessible, with less clicking, the better.
  - **Equipment, a plant:** its settings (device, system, connects, mark, power) are a block under its name on its page.
  - **Equipment, a point: option B** (ruled 10 Dec 2026: a consistent place to edit the selection). The picked point's details are in a strip at the foot of the page; the points table doesn't move. ✕ or Esc closes it.
  - **A plant's terminals are edited in their table on the page** (E277): an id typed in its row, *common* ticked, a row dragged to reorder, ✕ to remove, and one box and *Add terminal* at the foot. Which terminal a point uses is picked in the point's strip.
  - **Controller keeps its layout** (ruled 10 Dec 2026: the rail of tiles and the cards have charm and lay out well). Only the Properties column goes. **A picked module's settings are in one strip under the rail: option B** (ruled 10 Dec 2026): its type, address, device, *Go to device*, where it's drawn, *Move*, *Terminals…* and *Delete*, on one line, and no card changes size.
  - A module's *Terminals…* stays a pop-up. A picked channel's point opens in a strip at the foot of Controller, the same strip Equipment has (*from the sweep, my call:* a point's details are too tall for the line under the rail, and one component serves both views).
  - Draft and Layout keep Properties.
  - *My call:* with several plant picked, the block shows what they share to set together (system, connects), as Properties does now.

- [x] **E293. A LAN is drawn as it's wired: straight off the controller, off the controller's own ports, or through a plant marked as a switch.** *Built: PR 365.* *Missing. `network.ts` (`networkChain`, `networkData`), `networkdraw.ts` (the Switch box, line 102), `addresses.ts` (`networkMembers`), `NetworkView.svelte` (a network's *Kind*), `model.ts`, `checks.ts`, v0.6 E48, design-v0.4 §7, R40, R46. Raised and ruled 10 Dec 2026, on build 0.8.157, after the eleventh build's kickoff. **For the eleventh fix build, built last,** after step 7 and before step 8 (your word, 19:51).*

  - *What was found:* on a *LAN, off a switch*, with the controller's Ethernet wired to a network switch drawn as plant (KS-01's NSW-15-56), the Network view draws its own box named *Switch* and lists the real switch under it as a device, with an address asked for. Read at 0.8.157: the Switch box is always drawn by itself and never stands for a plant; the LAN's devices are whatever the wires reach from its port, the switch among them.
  - *Your ruling:* a LAN doesn't have to go through a switch, and the switch can be the controller's own. There are two switches: the controller's, where it has more than one port, and a switch that's a device.
  - **A network's *Kind* is *LAN* or *Bus*.** *LAN, off a switch* goes (R40).
  - **The box Ferrule draws by itself, named *Switch*, goes.** A LAN is drawn from what's there:
    - **Straight off the controller:** its devices hang from the controller's box, in the order the wires give (or Design's, where the port isn't wired yet).
    - **Off the controller's own ports:** the same, each port's run from the controller's box. Nothing is ticked for it: the controller has the ports or it doesn't.
    - **Through a switch that's a device:** a plant marked *Network switch* that the LAN's wires reach is drawn as a box of its own, with its tag and description, joined to the controller; what's wired on from it hangs from it. It isn't one of the LAN's devices or counted among them.
  - **A plant is marked *Network switch*** by a tick in its block in Equipment. A plant device carries the same tick and governs it (R46, E291).
  - **In the address table** a switch has a row headed as the switch, like the host's. Its IP address can be typed and isn't asked for (an unmanaged switch has none); it has no device instance. **Check** doesn't ask a switch for an address.
  - *My calls, to judge in testing:* a second marked switch further along is drawn as a box off the first, its own devices under it. A switch that's by others and not on the drawing isn't drawn: the LAN reads as straight off the controller. The file changes (a tick on a plant and a device; a network's kind keeps its two values): the format moves on.
  - **A LAN's heading sits clear of its lines** (found 10 Dec 2026, 19:56: on KS-01 the heading is written across the line down from the switch). With the box gone the run is redrawn; no text is on a line or a box.
  - **To look at once built.** KS-01's network: a box reads *NSW-15-56*, joined to A15-21; DSP-01 hangs from it; the LAN has one device; nothing asks NSW-15-56 for an address. A LAN with a display wired straight to the controller: no switch drawn.

- [x] **E294. The Network view is a block diagram, read down, and exports as a PDF by itself.** *Built: PR 370.* *Tweak. `networkdraw.ts`, `NetworkView.svelte`, `EditorView.svelte` (Network's buttons), E293. Raised and ruled 10 Dec 2026. **For the twelfth fix build** (`design-v0.8.x12.md`). Picture: the canvas *Ferrule mock-ups: 0.8.157 QA*, *Network diagram B*.*

  - *Your words:* it could be more than useful outside the panel's drawings, and better in a more standard network block diagram format.
  - **Read down** (ruled: B). The controller at the top; each network a column under the port it leaves from.
  - **A LAN** fans out on lines: from the controller, or from a switch's box where the wires reach one (E293), a line to each device.
  - **A bus** is one line with a drop to each device, in wiring order, wrapping onto rows where it's long. Where it comes back into the panel it ends at a dashed box naming the terminals.
  - **Each box:** tag, description, address. A network's heading (port, name, protocol, settings, how many devices) sits clear of every line and box.
  - **A run** (E295) is one stacked box for each of its sets: first tag to last, how many of which device, its addresses.
  - ***Export PDF*** beside *Place as sheet*: the diagram alone, on the sheet size and title block of the set. *Place as sheet* stays.

- [x] **E295. A run: many devices on a network with no plant made for each.** *Built: PR 368.* *Missing. `model.ts` (a network's runs), `network.ts`, `addresses.ts`, `NetworkView.svelte`, `symbols.ts` (the run's block), `ToDrawView.svelte`, `checks.ts`, R17, R45. Raised and ruled 10 Dec 2026, from a job with about 46 bus devices a panel. **For the twelfth fix build** (`design-v0.8.x12.md`). Pictures: the canvas, *A run: added on its network* and *A run on a sheet*.*

  - *Your words:* it would be poor practice to make 46 duplicates of one device in the equipment list just to add each to the network. A run isn't generated plant: it's a collated group of networked devices that are external to the panel and have no drafting of their own. R17 stands.
  - **A run is added on a network, in the Network view.** It's made of **sets, in wiring order.** A set is: a device from Devices (its maker and model), how many, the tag to count from, the first address, the step (1 unless typed), and a description.
  - **More than one set in a run** (ruled): for tag sets on one bus (a south zone's seventeen, then a north zone's fifteen) and for different devices along it. *Add set* adds one; sets drag to reorder.
  - **In the address table** each set is a group that folds, with a row for each device: its tag, description, address and name, each typed over where it differs. *Fill down* works in it as elsewhere.
  - **Nothing is made in Equipment:** no plant, no points, nothing for *To draw* but the run's one block, nothing for Check to chase but its addresses (a clash, one out of range).
  - **On a sheet a run is one block,** placed from *To draw*: its tags, how many, its network and addresses, and terminals for the leg **OUT** to its first device. Wires into OUT put the run on that port, as wires to plant do.
  - **RETURN terminals are there only where its return leg ends in the panel** (ruled), by a tick on the run. They're wired to boundary terminals with nothing on the other side.
  - **Not on the bill of materials** (ruled: field kit). The terminals it's wired to are, as they're in the panel.
  - **On the diagram and the network schedule** a set is one line or box: first tag to last, how many, the device, the addresses.
  - **Left for later:** pasting a device schedule in (no format settled).
  - Generic examples only in code, docs and fixtures (R45): no real maker or model.

- [x] **E352. A terminal's box holds its number only; with numbers hidden, its id stays as it is.** *Built: PR 417.* *Tweak. Drawing. `symbols.ts` (the plant view's terminals, line 4516: `hide && id`; its layout, line 4087: `numH`, `idH`, `idW`, `idsAcross`), `terminals.ts` (`terminalLabel`); turns round v0.7 E4 and v0.8 E15 (with numbers hidden, the id in the box, across, or up it where it's long). Raised 13 Dec 2026, on build 0.8.204 (a screenshot: a view with L, N, E under boxes 1 to 6). **For the next fix build.***

  **What's wrong.** *Your remark:* only show numbers in the squares; if numbers are hidden, only show the ids as they are. Now, when numbers are hidden the ids inherit the numbers' layout, so the way id terminals are laid out isn't consistent. With *Hide terminal numbers* ticked, a terminal's id moves into the box at the number's size: across where it fits, up the box where any id is longer than two characters, the boxes made deeper or wider to suit. So the same ids are drawn one way on one view and another on the next, and a terminal with no id still shows its number among them.

  - A terminal's box holds its number, nothing else.
  - **With numbers hidden, the box isn't drawn, and the id moves out to the edge in its place, keeping its formatting** (ruled 13 Dec 2026): the same size as with numbers shown, up to two lines on the top and bottom edges, across on the left and right. No id is turned on its side, and none is drawn at the number's size.
  - A terminal with no id still shows its number in its box (v0.7 E4, kept). A port keeps its symbol.
  - The row of terminals is as deep as its ids need, without the box's depth; where a terminal with no id shows its number in its box among them, the ids still sit at the edge.
  - `terminalLabel` (what the wire list and the schedules call it) is unchanged.
  - KS-01: the case on *Plant and module views* is redrawn; its *What to check* says so. Prints move on every sheet with a view that hides its numbers.

  **To look at once built.** KS-01, *Plant and module views*: a view with numbers shown and its twin with them hidden, the ids the same size on both and at the edge on the hidden one, on all four edges; a long id (*COM1*) and a short (*L*) side by side.

- [x] **E353. A wire to plant that isn't in the panel is a field wire by itself.** *Built: PR 416.* *Tweak. Drawing. `wires.ts` (`fieldEnd`, `isFieldWire`, line 221: a field end is a part below the boundary, an incoming supply, or the field side of a boundary terminal), `ops.ts` (a part's `zone`, from where it is against the boundary; all *internal* on a sheet with none), `PlantItem.inPanel`; v0.8 E65, E82, E90, E261. Raised 13 Dec 2026, on build 0.8.204 (a screenshot: an isolator wired straight to a plant view's L and N, drawn solid). **For the next fix build.***

  **What's wrong.** *Your remark:* by default the wires out to a terminal on plant that's marked as not being in the panel (being in the field) should presumably be field dashed. A wire is a field wire only by where its end is drawn: below the sheet's boundary. Plant that isn't *In the panel*, with its view drawn above the boundary or on a sheet with none, gets solid wires, numbered and coloured as panel wires are, though they're a field cable's cores.

  - A wire with an end on a plant view whose plant isn't ticked *In the panel* is a field wire by itself, wherever the view is drawn: dashed, and with a field wire's defaults (its number kept but not printed, no colour unless set by hand, E90). *From the sweep: it read* no number*, against the line below.*
  - A module's view, and plant that is *In the panel*, are as now.
  - *Kind* set by hand on the wire still wins, either way.
  - Ticking or unticking *In the panel* changes its wires with it; one given a *Kind* by hand keeps it.
  - Renumber numbers it as it does any field wire: it keeps a number, for the markers, and doesn't print it. Check gets no new finding (R39).
  - KS-01: a case on *Field wires and colour*: field plant drawn above the boundary, its wires dashed; the same plant ticked *In the panel*, solid. Prints move on any sheet where field plant is wired above a boundary or on a sheet without one; the plan lists them.

  **To look at once built.** KS-01, *Field wires and colour*: the new case; a wire's *Kind* set to *Panel* by hand on one of them staying solid.

- [x] **E354. A wire can be locked with no number: Renumber leaves it blank, and it takes no place.** *Built: PR 414.* *Fix and tweak. Drawing. `ops.ts` (`setConductorNumber`, line 1088: locked only where it has a number), `renumber.ts` (`keepsNumber`; wire numbers, line 253), `Props.svelte` (the wire's *Lock number*, line 896), v0.7 E27, E261. Raised and ruled 13 Dec 2026, on build 0.8.204 (your case: an incoming supply's legs into Q1-6). **For the next fix build.***

  **What's wrong.** *Your remarks:* lock number not staying locked; I'm trying to lock it to blank. Field wires do need assignments, for the marker schedule, but these don't need a tag for this panel; they're stealing the 1-6 tag, so my first wire in 1-6 is 1-6A. What if you can just set a wire to blank by hand. A wire is locked only where it has a number: tick *Lock number (Renumber keeps it)* on one with none and nothing is kept, with no message. And Renumber numbers every wire by where it is, a field wire too, though it prints none: the supply's two legs take 1-6 and the next, unseen, and the first panel wire below gets what's left.

  - *Lock number* holds on a wire with no number: it's locked blank. The box reads *no number (locked)* in place of *set by Renumber*.
  - Renumber leaves a wire locked blank as it is, and it takes no place in the numbering: the first panel wire in the column is 1-6.
  - It has no marker, and the wire list and the schedules show it with no number; Check doesn't report it as unnumbered (R39: no new finding).
  - Lock numbering (the project's) keeps it blank as it keeps any number; *Released* lets Renumber number it again.
  - The box only ever shows what's held (as E351, for a device's *Takes*). A part's *Tag fixed* is looked at for the same fault and fixed with it if it has it.
  - Any wire can be locked blank, not only a field wire. Renumber's numbering of field wires is otherwise as it is.
  - A test, made to fail first: an incoming supply's legs into an isolator, locked blank, and a panel wire below; after Renumber the legs still blank and the panel wire the column's first.
  - KS-01: the case on *Numbers*; its *What to check* says the legs are locked blank.

  **To look at once built.** KS-01, *Numbers*: the supply's legs locked blank through Renumber, the first panel wire under the isolator without a letter; the wire list's rows for them.

- ~~**E355. Renumber gives a field wire no number, so it doesn't take a panel wire's.**~~ *Withdrawn 13 Dec 2026, the day it was raised: field wires do need their numbers, for the marker schedule and the rest. Renumber numbers them as it does now; a wire that's to have none is locked blank by hand (E354).*

- [x] **E356. More room between two wires' text where the second is stepped down beside the first.** *Built: PR 415.* *Tweak. Drawing. `wires.ts` (a wire's label placed by itself, line 548: upright beside a vertical run on its left, where its texts are clear, `sheetRoom`; `BESIDE`), v0.8 E153, E238, E272, E276. Raised 13 Dec 2026, on build 0.8.204 (a screenshot: 1-30 *Bn* and, just under it, 1-32 *Bu*, on two poles' wires side by side). **For the next fix build.***

  **What's wrong.** *Your remark:* we need to increase the default vertical padding between tags drawn offset when default placement. Two upright wires side by side each print a number on the left and a colour on the right. The second's number has no room beside the first's colour, so it's stepped down; but only just clear of it: *1-32* sits hard under *Bn*, and the two labels read as one block.

  - Where a label placed by itself is moved along its wire to clear another wire's text, it clears it by a set gap (about one line of that text; the plan gives the figure), not by a hair.
  - Only default placement: a label slid by hand stays where it was put.
  - Where the wire is too short for the gap, the nearest clear place as now.
  - KS-01: a case on *Wire text*: two poles' wires side by side, numbers and colours shown. Prints move wherever a label was stepped clear of another; the plan lists the sheets.

  **To look at once built.** KS-01, *Wire text*: the new case, the second label a clear line below the first's; CP-02's power sheets.

- [x] **E357. Text on a sheet moves freely, as labels do.** *Built: PR 418.* *Tweak. Drawing. `ops.ts` (`moveElements`, line 172: every part moves in whole units), `Canvas.svelte` (the drag), E217 and its rule in `docs/rules.md` (Ctrl, fine control: everything dragged on a schematic sheet moves freely and snaps to half a unit with Ctrl; a Text isn't on its list). Raised 13 Dec 2026, on build 0.8.204 (a screenshot: a Text, *Local Controls Supply*, beside two links). **For the next fix build.***

  **What's wrong.** *Your remark:* text, not able to move freely, only snapping. A Text is a part, so it moves a whole unit at a time, as a symbol does; a label, a tag or a wire's text moves freely (E217). It can't be lined up with what it's beside.

  - A Text (and its box, where it has one) is dragged freely, and snaps to half a unit with Ctrl, as E217's are. The arrow keys nudge it as they nudge a label.
  - Dragged together with parts, it moves with them, in their whole units.
  - Its place in Properties (*column · (x, y)*) shows what it holds.
  - Nothing else about a part's snapping changes: symbols, terminals and wires stay on the grid.
  - **R41 gains it** (the rule's *Ctrl, fine control* list: *a Text*), and `keys.ts` its row. Nothing of R41 is turned round.

  **To look at once built.** KS-01, *Text on the sheet*: a Text dragged to sit level with a link's number; with Ctrl, in half units; dragged with a symbol, on the grid.

- [x] **E358. A wire's colour isn't carried across a link until it's set by hand.** *Built: PR 414.* *Fix. Drawing. `ops.ts` (`pairLinkEnds`, line 1056: joins two link ends and fills no colours; `fillColours` is called when a wire is drawn, line 522, and nowhere a join is made later), `legcolours.ts` (`fillColours`, `refollow`, `autoColourOfLeg`: what Properties shows as *Auto · Bn*), v0.6 E4, v0.8 E92. Raised 13 Dec 2026, on build 0.8.204 (screenshots: a link *EL (2-6)* off a brown wire on sheet 1; on sheet 2 the wire from its other end drawn black, its *Core colour* reading *Auto · Bn*). **For the next fix build.***

  **What's wrong.** *Your remark:* colour not inherited through a link arrow? It appears to be inherited in Properties but it's not shown on the drawing; I've had to press it by hand to update it. A leg's *Auto* colour is written on it when it's drawn, or when what it's joined to changes colour. Two link ends joined afterwards connect legs that were drawn apart, and nothing fills them: the far sheet's leg stays with no colour, though Properties works out *Auto · Bn* for it there and then. The drawing and Properties disagree until the colour is picked again.

  - Joining two link ends fills the *Auto* legs on each side from the other, as drawing a wire between them would; it carries on through what they're joined to.
  - Parting them, or joining one to another end, clears and fills again the *Auto* legs that had their colour through the link (`refollow`), as when a leg goes.
  - The same for anything else that joins legs after they're drawn, looked for in the build and listed in the plan: a link end renamed onto a pair, a terminal moved onto a block, a part dropped onto a wire.
  - What Properties shows as *Auto* and what's drawn are the same thing: a test over KS-01 and the examples that no *Auto* leg is drawn in a colour other than the one Properties gives it.
  - A colour set by hand is never changed by it.
  - A test, made to fail first: two sheets, a brown wire to a link end on one, a wire from the other end drawn before they're joined; joined, it's brown.

  **To look at once built.** KS-01, *Field wires and colour*: the case; unjoin the ends and the far leg loses its colour, join them and it's back.

- [ ] **E359. (Benched: not for a build until the numbering is workshopped.) Power in from plant is a supply: its wires carry the supply's name, through its isolator.** *Benched 13 Dec 2026, the day it was raised (your remark: fusing each supply after its isolator changes the numbering again; we need a consistent system and haven't got it down yet, so bench the ruling and workshop it). The options are in `numbering-workshop.md` in this folder. Nothing of it is built until an entry replaces it.* *Feature. Design and Drawing. `renumber.ts` (wire numbers, step 1: a wire on a supply carries its tag, through plain terminals; `supplyOf`), `wires.ts` (`fromIncomer`), `legcolours.ts` (an Incoming supply's arrow gives its conductor's colour), the point's forms (*Power output*, *Power in/out*), `SuppliesDialog.svelte`; v0.5 A23, v0.6 E29, E49, v0.8 E112, E261, E346, E353, E354. Turns round A23's and E261's stop at the first part (a supply's tag carried through plain terminals only, and an incoming supply's starting at its rail). Raised 13 Dec 2026, on build 0.8.204 (your drawing: a bus fed from the mains or from an inverter's output, changed over between them).*

  **What's wanted.** *Your remarks:* I don't want to be placing supply blocks on wires to inherit their tags. Power in from a plant is a supply: it could be assigned one. Power in/out as well: because it can feed the bus it counts as a supply, though it also takes from it; it can provide its own potential, so I'd like it GL, GN, to show it's its own potential on the wiring in the panel. Q1-30A is straight in from the plant, as Q1-6 is straight from the mains, so we'd keep the supply's tag there (L, EL), which goes against the current rule; it's different because it's from a supply, a feeder. On 0.8.204 a wire carries a supply's tag only where a rail or a block is on it; the wires from an incoming supply's arrow, and from plant that gives power, are numbered by where they are (1-6, 1-30), and you typed L, N, EL, EN, GL and GN on them by hand and locked them.

  - **A plant's point that gives power to the panel can be given a supply:** a point of the form *Power output* or *Power in/out* has *Supply*, picked from the project's supplies (none by default). In its set-up (E346) it's a step after *Form*. *Power input* (it only takes) has none.
  - **Its terminals are the supply's conductors by their roles** (*Line*, *Neutral*, L1 to L3, +V, 0V): where a role has no conductor in that supply, the step says so.
  - **The wires from those terminals are on that conductor,** as a wire off a rail is: its tag, or its name where *Mark with name* is ticked; its colour and its size by *Auto*; its voltage and system for what Check and Simulate already ask of a wire on a supply.
  - **An Incoming supply's arrow does the same** for the supply it's assigned to: its legs and what follows carry the supply's tag, with no rail needed.
  - **From a source, the tag carries through what only disconnects** (to confirm in testing; the entry's call): an isolator and a fuse, as well as plain terminals, so the wire beyond the incomer's isolator (Q1-6) or the plant's (Q1-30A) is still L, or EL. It stops at the next part of any other kind (a breaker, a contactor, a contact), or at a rail or block on another conductor. Only from a source: a wire off a rail through an isolator is numbered as now.
  - A number typed by hand and locked is kept, as ever; a wire locked blank stays blank (E354). A field tail to the plant carries the tag too, and prints it or not as a field wire does.
  - Two sources on one conductor (their wires joined with no part between) is a Check error, naming both.
  - The Supplies window (E350) shows, on a supply's page, what gives it: its Incoming supply's arrow, or the plant and point.
  - What Simulate makes of two sources on one bus, and a changeover between them, is not this entry's: *Never both* (an expectation) says the changeover today.
  - The file's format moves on (a point's supply). KS-01: a case on *Feeds*: plant with a *Power output* given a supply, through an isolator to a breaker and a rail on another supply; an Incoming supply the same.

  **To look at once built.** KS-01, *Feeds*: the plant's wires EL and EN up to the breaker, brown and blue, the rail's beyond it; the incomer's L and N through its isolator; a *Power in/out* point given a supply; Check with two sources joined.

- [x] **E360. A wire's colour prints once, not on every leg after a split.** *Built: PR 415.* *Tweak. Drawing. `wires.ts` (`showsColourByDefault`, line 688: a leg prints its colour where it differs from its feed's, **or where its feed can't be told**; asked leg by leg), `feedSideColours`, v0.8 E268, E272, E276. Raised 13 Dec 2026, on build 0.8.204 (your drawing: *Bn* and *Bu* on every drop from the rails, and on each leg either side of a tee). **For the next fix build.***

  **What's wrong.** *Your remark:* colour is being printed all the time, for every conductor and split; I'm having to hide it a lot of the time. E268 prints a colour where it says something new: where it differs from what feeds it. But it's asked of each leg, and a wire whose feed can't be told prints on every one: each drop from a rail, and both legs after a tee. A bus fed from plant, or back through a breaker, has no feed Ferrule can tell, so nearly every leg prints.

  - **Once a wire, a sheet:** by default a wire's colour prints on one leg of it on a sheet, the leg its number prints on (or its first, where it has none), not on each leg after a tee.
  - **Where its feed can't be told,** it still prints once, on that leg; never on every leg for want of a feed.
  - **A drop off a rail** in the rail's own colour prints none (the rail says it); one in another colour prints it.
  - **Through a contact or a link, the same colour says nothing new** (your second example, 13 Dec 2026: an orange rail, two drops through links and contacts to a joint, *Og* printed seven times, on 1-64, 2-51, 2-58, 2-58A and three legs with no number). A wire past a contact, a switch or a pair of link ends in the colour of the wire before it prints none, as E268 meant; the feed is followed through them to tell. On that drawing no *Og* prints: the rail says it.
  - *Show colour* ticked by hand on a leg prints it there, and unticked hides it, as now.
  - KS-01: the cases on *Field wires and colour* are looked at again, and one added: a rail, three drops and a tee. Prints move wherever a colour printed on more than one leg; the plan lists the sheets.

  **To look at once built.** KS-01, *Field wires and colour*: the new case, one *Bn* a wire; your drawing's kind, a bus with drops through breakers, no colour on a drop.

- [x] **E362. A contactor's main contacts can show their coil's label.** *Built: PR 421.* *Tweak. Drawing. `Props.svelte` (a contact's *Driven by coil*, *Label*), `symbols.ts` (a contact's label), `slavesOf` / `isMaster`; E27, E50. Raised 13 Dec 2026, on build 0.8.204 (a screenshot: main contacts K3-70, *Contactor main contacts (Q), coil operated*, driven by coil K3-70 *INV. GRID PULL IN*, their own label empty). **For the next fix build.***

  **What's wanted.** *Your remark:* contactor not showing the label of the coil it's pulled in by; this might be useful? The power sheet shows K3-70's poles with a tag and nothing to say what they are; what it does is written once, on its coil, sheets away.

  - **Ruled 14 Dec 2026, with no setting:** a contactor's main contacts (the function *Contactor main contacts*) print their coil's label where their own *Label* is empty, and follow it when the coil's changes. Because of what a main contact is and where it's drawn, away on the power sheet, its label is its coil's.
  - Their own *Label*, where typed, is printed instead, as now. The empty *Label* box shows the coil's as its hint (*from its coil: INV. GRID PULL IN*).
  - Every other contact is as now: an auxiliary or a relay's contact takes its coil's tag (K3-70/1), as all contacts do, and no label from it.
  - No tick and no new name: the draft's *Label from its coil* is dropped (R4), and with it the exception to R9. Main contacts on drawings there already gain their coil's label; the plan lists the sheets.
  - Nothing else about a contact's tag, its pole numbers or the coil's table of contacts changes.
  - KS-01: a case on *Contacts*: main contacts with the coil's label, one with its own, an auxiliary contact with none. Prints move on sheets with main contacts driven by a labelled coil; the plan lists them.

  **To look at once built.** KS-01, *Contacts*: the case; the coil's label changed, the main contacts' following it.

- [x] **E363. A switch's contacts drawn where they're needed, each tied to its switch; and a selector says which position closes each pole.** *Built: PRs 422, 423.* *Feature. Drawing. `symbols.ts` (the selector, its poles and `pole1` to `pole4`, line 502; the isolator's `aux` and `auxNc`; the contact and its *Driven by coil*), `slavesOf`, the coil's table of contacts; E27, E50, E362. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remarks:* this is how I need to go about linking contacts that belong to different switches or contactors (aux) across sheets, and it's not ideal: we need a proper solution for cross linking contacts; it gets messy fast. We're drawing based on the part, but practically you draw based on the schematic: you should be able to place that contact wherever you want it; something like a switch, and then a contact you draw that's related to that switch. And on a three position switch it's not clear in what position the contacts close: all are drawn normally open, but two close in position 1 and two in position 2, and that can't be discerned from the drawing. On `ATS-01`, S1-61's four poles and each contactor's auxiliary contacts sit on sheet 1 with the part, and sixteen link ends carry them to the control sheets where they're used.

  - **Ruled 14 Dec 2026, talking it through:**
    - A contactor needs nothing new: a Contact *Driven by coil* its coil already takes its tag and its next pole, drawn wherever it's wanted. Its auxiliaries on the power symbol stay as a choice, for where they're wanted shown as one unit. Properties on the contactor says so (*or place a Contact driven by its coil*), since nothing told you.
    - A switch is drawn once, with its head on its first pole (today's selector, with one pole or more): never a head alone, and never a switch that's on no sheet. Its tag comes from there, and it's the home of its label, its device, its place on the door, its table and its click in Simulate. No list of switches is kept anywhere else.
    - Every further contact is an ordinary Contact driven by that switch, as blocks stacked on its back: NO or NC, and the position that works it.
  - **A contact can be driven by a switch as it can by a coil:** *Driven by* on a Contact offers selectors and push buttons as well as coils. It takes the switch's tag and its next pole number (S1-61/2, as a relay's contacts are K2-25/1), and is drawn wherever it's wanted, on any sheet.
  - **Its device says how many contacts it carries:** a number, or left empty for one whose blocks stack without a set limit. Check counts the contacts on the symbol and those drawn apart together against it; a contactor's auxiliaries on its symbol and the Contacts driven by its coil the same.
  - **A pole is known by its number, not by terminal numbers** (ruled 14 Dec 2026: terminal numbers aren't shown on these any more, so they'd be no help): */1*, */2* on the switch, *S1-61/2* on a contact apart, and the same in the table.
  - **Each pole shows the position that makes it,** by its short code beside it: *I*, *II*, *0 + II*; on the switch and apart alike (your remark, 14 Dec 2026: it's impossible to know from the drawing what position closes a contact). The line under the head says what the codes are (*I POS1 · 0 OFF · II POS2*). A contact keeps its own symbol: drawn normally closed where it's made in the switch's rest position (0, or its first where it has no 0), normally open otherwise.
  - **A selector prints its positions table** (ticked by default where it has more than two): by it, as a coil's table of contacts: a row a pole (*/1*, and where it's drawn where it's apart), a column a position by its name, a dot where it's made.
  - **The table on the sheet is only read:** it's drawn, moved as a coil's table is, and never edited there (ruled 14 Dec 2026: everything else is set in Properties, and this is too).
  - **The same table sets it, in Properties** (your remark, 14 Dec 2026: a friendlier way than *NO, closed in II* in a long list): a row a pole, a column a position, a click on a cell makes or breaks that pole there. It replaces *Pole 1* to *Pole 4*'s lists and *Changeover*. A row is added for a pole added; a pole drawn apart says where, and a click on that goes to it. A contact apart shows its own row of it.
  - **Its device, as R46 and R48 have it** (*from the sweep*): a selector's device keeps *Positions* and can hold the same table; *Changeover* goes from the device as it does from the part (R40's name struck). Where the device holds a table and the part's differs, Properties and Check say so and *Take the device's* takes it, by hand. With no table on the device, the part's stands.
  - **Nothing of R23 or R26 is turned round:** no terminal marking is drawn, a pole is in its tag; a panel switch stays a contact with *Operated by*.
  - **Cross-references both ways,** as a coil and its contacts have: the switch's table gives each apart contact's sheet and column; the contact gives its switch's.
  - **Simulate:** the switch operated, its contacts everywhere follow. **Interlocks and expectations** name the switch, as now.
  - **Check:** a pole used twice, a contact naming a pole its switch hasn't got, a switch with more contacts than its device has.
  - The file's format moves on. KS-01: a sheet, *Contacts of a switch*: a three position selector with two poles on it and two apart on another sheet, a contactor with its auxiliaries apart, their tables and cross-references.

  **To look at once built.** KS-01, *Contacts of a switch*; `ATS-01`'s kind redrawn in a scratch project: the selector's poles on the control sheets with no links, each reading its position.

- [x] **E364. A transformer drawn with its primary at the bottom.** *Built: PR 419.* *Tweak. Drawing. `symbols.ts` (the transformer: P1, P2 over S1, S2), the supply checks (*… feeds n parts and nothing supplies it*). Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remark:* a Check warning when trying to feed a transformer from the bottom; for drafting flexibility it would be good if the input and output were flexible. Currently I assume it always feeds out the bottom. Fed at its lower terminals, the mains is on its secondary: Check reports the 24 V conductors as fed by nothing (MCCT, M0V, LCCT, L0V each *feeds n parts and nothing supplies it*).

  - A transformer has *Primary at*: *Top* (as now) or *Bottom*: its windings, terminals and their names change places; its earth screen and its mark stay where they read.
  - A transformer wired with a supply on its secondary and none on its primary is a Check warning that says so (*T2-7 looks fed backwards: Primary at Bottom turns it*), in place of four findings on what it should feed.
  - KS-01: a case on *Supplies*.

  **To look at once built.** KS-01: the case, fed from below, its secondary's rail above, no finding.

- [x] **E365. Simulate steps a selector in the order of its positions.** *Built: PR 419.* *Fix. Simulate. The selector's click in Simulate. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remark:* a three position switch goes POS1 - OFF - POS2, or the other way; pressing it goes POS1 - POS2 - OFF; this needs resolving. A real one can't go from I to II without passing 0.

  - A click moves it one position along, in the order they're on its face (I, 0, II; a four position's as drawn), and back again at the end: I, 0, II, 0, I. Shift-click goes the other way (ruled 14 Dec 2026). *From the sweep:* R41 has Alt as the alternative, and Alt and a click in Simulate already latches a push button; Shift here is the same step backwards, as Shift+Tab is, a key people already know. R41 gains the row, with that reason; say in testing if it should be Alt.
  - Its position shows by its name beside it, as now.
  - A test: three clicks from I never leave I and II made together.

  **To look at once built.** A three position selector clicked through: OFF between POS1 and POS2, every time.

- [x] **E366. Changing a contact between NO and NC keeps its wires.** *Built: PR 418.* *Fix. Drawing. `ops.ts` (a part's params changed: its terminals renamed, 13-14 to 21-22, and the wires on the old ones dropped). Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remark:* changing from a NO to an NC contact deletes the wires feeding the terminals.

  - Where a change to a part renames its terminals without moving them (NO to NC, a pole's number, changeover on a pole that keeps its common), each wire stays on the terminal in the same place.
  - Only a terminal that's gone loses its wire, and then the wire is left with a free end where it was (E367), not deleted.
  - **Its reach is kept small and set out first** (your remark, 14 Dec 2026: that feels like it might have knock-on effects; investigate how far the change goes). A wire still holds its terminal by name, as now; only the moment a part's setting renames its terminals is changed, by carrying each wire to the terminal now in the same place. The plan lists every setting on every part that renames or removes a terminal (a contact's kind and pole, a selector's poles, changeover, an isolator's poles and auxiliaries, a coil's kind, a plant view's terminals) and what becomes of the wires in each, before any is built.
  - A wire's number, colour and route are untouched by it; Renumber isn't run.
  - A test, made to fail first: a contact wired both sides, set to NC, both wires still on it.

  **To look at once built.** A wired NO contact set to NC and back: its wires and their numbers as they were.

- [x] **E367. Deleting a wire leaves its link end.** *Built: PR 418.* *Tweak. Drawing. `ops.ts` (deleting a segment takes the link end on it). Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remark:* deleting a wire should leave its link end orphaned, so you can readily reconnect a new wire to it. The link end goes with the wire, and with it its name and its pairing.

  - A wire deleted, the link end at its end stays where it is, with its name and its partner; a new wire is drawn onto it.
  - Check reports a link end with no wire, as it does an unpaired one.
  - Deleting the link end itself is as now.

  **To look at once built.** A wire to a paired link end deleted: the end still there and still paired; a new wire drawn to it joins the other sheet's again.

- [x] **E368. A timer's time and code are a text of their own: under its label by default, and moved apart from it.** *Built: PR 419.* *Fix and tweak. Drawing. `symbols.ts` (the coil's label, wrapped at *Label width*; a timer's line of mode, time and code under it). Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remark:* timer label wrapping wraps over the time and function code. On K2-15, *POS1 ESTABLISHED* wrapped to two lines is drawn through *T(on) 5s (A)*.

  - **Ruled 14 Dec 2026:** the time-and-code line is its own text, dragged apart from the label, as a rating is (E217; Ctrl for half a unit). *Your remark:* a short name like ENABLE I tuck under the relay's bottom right corner; tied to the timer's line, I couldn't.
  - Left where it's put by default, it sits under the label's last line and is shunted down as the label wraps to more lines, never over it.
  - Moved by hand, it stays where it was put, whatever the label does. *Reset position* on the part puts it back under the label.
  - The label moved by hand and the timer's line not: the line keeps under the label where the label now is.
  - Nothing of a part's own text is drawn over another of its texts by default: a test over KS-01 for a timer with a one, two and three line label.

  **To look at once built.** KS-01, *Coils and timers*: a timer with a label wrapped to two lines; its time and code dragged to the coil's other side, the label then lengthened.

- [x] **E369. Contactors, isolators and breakers of up to four poles, a contactor's main poles normally closed where set; a new one takes the poles last used.** *Built: PR 421.* *Tweak. Drawing. `symbols.ts` (the isolator's `poles`), Properties' *Main poles*; E296. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wanted.** *Your remark:* support up to 4 pole contactors; contactors default to 2 pole or last used. The device here is a four pole contactor; its symbol stops short of it.

  - **Four main poles** for each function (isolator, breaker, contactor), named 1-2 to 7-8. All four are plain poles: none is treated as a neutral (ruled 14 Dec 2026). *From the sweep, read at 0.8.212:* *Main poles* already takes 1 to 4 for every function (`symbols.ts`, line 1218), starting at 3. You hadn't tried one (14 Dec 2026: the note may have been wrong), so nothing is looked for: this line is a test that a four pole contactor draws, wires, passes Check against a four pole device and places on a layout, and anything that test finds is fixed with it.
  - Terminal names are held, not drawn (R23): a normally closed pole reads as one by its symbol.
  - **A contactor has *Normally closed main poles*** (ruled 14 Dec 2026, as far as it's a small change): a number, none by default; the last so many of its main poles are drawn normally closed and named R1-R2, R3-R4 (in the wire list and the schedules; nothing drawn, R23), as its auxiliaries have *NO* and *NC*. Simulate has them made with the coil off and open as the others close. Its device holds the same, and Check compares them.
  - A changeover switch (a three position selector with poles made in I and others made in II) needs nothing here: it's a selector and its contacts, E363.
  - A new one is placed with the poles last set for that function in this project; 2 the first time (your words; it's 3 today, so this is an exception to R9's *as today*, by this entry).
  - A device's poles and its symbol's are compared by Check, as now.

  **To look at once built.** A four pole contactor; a second placed after it comes with four; one with two of its four normally closed, in Simulate, coil off and on.

- [x] **E370. A device that takes a range of voltages.** *Built: PR 413.* *Tweak. Design. `DeviceProps.svelte` (*Takes*), the devices' `takes`, the supply checks; E101, E114, E351. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wanted.** *Your remark:* a timer switch which can take a range from 12 to 240 volts: maybe a way to support this range in devices? One timer is entered twice here, as a 24 V and a 230 V device, to pass Check on two supplies.

  - **Ruled 14 Dec 2026:** it mustn't get in the way of the ninety-nine devices in a hundred that take one voltage. *Takes* stays as it is: a voltage and AC, DC or Either. Under it, two small ticks, quiet until wanted:
    - *Range*: ticked, the voltage box becomes *from* and *to* (12 to 240 V).
    - *Separate AC and DC*: shown only where *Either* is picked. Ticked, there's a line for AC and a line for DC, each a voltage, or a range where *Range* is ticked (24 to 240 V AC; 24 to 48 V DC).
  - Check passes a part on any supply within what it takes for that supply's kind; its load is worked at the supply's voltage.
  - Its line in the device list and the schedules reads *12–240 V AC/DC*, or *24–240 V AC · 24–48 V DC*.
  - *Gives* is left as it is.

  **To look at once built.** One timer device, 12 to 240 V Either, on a 24 V AC coil and a 230 V AC one: no finding on either. A device of 24 to 240 V AC and 24 to 48 V DC on 110 V DC: a finding. A plain 24 V device: its *Takes* looking as it does now.

- [x] **E371. PDF export on Windows: wait for the file; and the way round opens what was asked for.** *Built: PR 411.* *Fix. Files. `src/server/pdf.ts` (`headlessBrowserRenderer`: the file is looked for the moment the browser's process ends), `app.ts` (`/pdf`, `?plates=1`), the Export PDF window's *Print → Save as PDF*; E4, E140, E294. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remarks:* Export label plates failed (*msedge.exe … couldn't make the PDF: it stopped with code 0 without writing a file*), then gave me the button to fall over to printing out the sheets, not the label plates. PDF export isn't working for label plates, which is quite a problem; a test print of a local file with the same msedge worked. Read 14 Dec 2026: the same project's plates export makes its PDF here (Linux, Chrome), so the page is sound. *Stopped with code 0 without writing a file* is what's seen where the browser's first process hands on to another and ends before the PDF is written: the file arrives a moment later, and Ferrule has already given up and deleted the folder. To be made to fail first on Windows (CI's `exe` job), and the cause confirmed there.

  - **Known 14 Dec 2026:** on the user's PC every export fails so, the sheets' as the plates'; the same msedge prints a local page to PDF from a command line. Edge is given no file by Ferrule: it's given the address of Ferrule's own print page and a place to write. So what differs from the command that worked is: the page comes from Ferrule's server; `--user-data-dir` in the temporary folder; `--virtual-time-budget`; the PDF written to the temporary folder; and Ferrule looking for the file the moment the process ends.
  - **Found first, on Windows, one difference at a time,** each tried in CI's Windows job and on the user's PC with the command Ferrule runs, written out in the failure's message in full (*Copy command*), so it can be run by hand: which of them stops the file being written is named in the plan's §6 before the fix is chosen.
  - **An error status was seen with it** (your remark, 14 Dec 2026: in the browser's network tab, a 200, then a 502 *I think* on `/api/projects/…/pdf`). On that address Ferrule's own answer to a failed export is a **503**, and it sends no 502: most likely it was that 503, which says only what the window said. If it was a 502, something between the browser and Ferrule answered (a proxy or a filter), and that's looked at first. Either way the headless browser is started with `--no-proxy-server`, the page being on the same PC: one of the differences tried.
  - Edge is the browser on Windows, always there; the others stay as they are, a way round that costs nothing (your remark: no need to lean on them).
  - After the browser ends, the file is waited for (until it's there and has stopped growing, up to the time allowed) before it's called a failure; the folder isn't removed under a browser still writing.
  - If that isn't the cause on Windows: the browser is driven over its debugging port (the same Edge, asked for the PDF and answered when it's done), not by its command line. No other PDF engine: the sheets are drawn once, by the browser (see the plan's §6 for what was looked at).
  - The failure's message says what was being made (*the label plates*), and *Print → Save as PDF* opens that: the plates' print view for plates, the network's for the network, the sheets' for the sheets.
  - CI's Windows job makes a sheets PDF, a network PDF and a plates PDF from KS-01 in the built exe, each checked for its pages.

  **To look at once built.** On Windows: KS-01's label plates exported; the sheets; the network. With the browser renamed away: the message, and its button opening the plates' print view.

## Layout

- [x] **E1. Label plates: a tag each, and no text where it won't fit.** *Built: PR 203.* *Tweak. LA-9, LA-10. From point 46. Build 0.7.19. Ruled 30 Nov 2026.*

  **What's wrong.** A plate's text is never drawn smaller than 1.8 mm on paper. On a small-scale door (CP-02's, 1:13.7) fifty legend plates overflow each other. They read on a detail at 1:5.

  - Every label plate is tagged **LP1, LP2…**, shown in its Properties. **The number counts on and is never used twice** (ruled 1 Dec 2026): a plate takes the next number when it's placed, and a deleted plate's number isn't given out again (LP1 and LP2 placed, LP1 deleted: the next is LP3). Renumber leaves plate tags alone and *Lock numbering* has nothing to hold: a tag may already be with the engraver, so it must never come to mean another plate. Ruled the same day: the tag can't be typed over; a plate pasted or duplicated takes the next number; the project keeps the highest number used, and a copy of the project keeps its plates' tags.
  - On a view where a plate's text won't fit at its engraved height, the text is left off and the plate's tag is printed in its place. The plate's outline stays at true size and in its true position, so whoever builds the panel still has its size and place.
  - Where the text fits, it's drawn as now. A detail at a larger scale carries the wording.
  - The tag is the plate's row in the schedule (E4) and the reference to its detail.

  **The picture.** `mockups\door-plates.png` (with E5 and E23), **ruled good 1 Dec 2026**, and with it: a plate keeps its colour and its symbol on a view where its words give way to its tag; a detail made from a plate keeps its letter and takes the tag as its title (*A · LP2*); in Properties the second line's height is beside the first, and the text colour is shown beside *Colour*, not set.

  **Goes with** E4.

- [x] **E4. A label plate schedule, exported as a dimensioned PDF.** *Built: PRs 373, 375.* *Missing. LA-9, LA-26. From point 49. Build 0.7.19. Ruled 30 Nov 2026. **Moved into the twelfth fix build** (ruled 11 Dec 2026).*

  **What's wrong.** Label plates are usually made by a supplier (an engraver), as cable markers are, from a drawing of each plate. Ferrule draws plates on the GA but gives nothing to send.

  - **Where it's asked for:** *Export label plates…*, a button on row two of Layout (WN-2), after *Place parts…* (ruled 1 Dec 2026).
  - **What it sends.** An *Export label plates* PDF: every plate that has to be made, several to a page. **Each plate is drawn at whatever scale fits it on the page, stated beside its tag** (ruled 1 Dec 2026): it needn't be 1:1, since the dimensions carry the size. It's the largest scale that fits, and never larger than 1:1. Each shows its tag (E1), its outline dimensioned, every cut-out with its diameter and centre dimensioned from a corner, and every line of text where it's engraved, with its height. Fifteen plates might be eight pages.
  - **Every plate has its own row in the schedule and its own drawing,** under its own tag, even where two are the same size and wording (ruled 1 Dec 2026): each is placed on the panel in its own place. There's no merging into one row with a count.
  - **What's a plate to make.** A plate placed straight on the door, such as a rotary isolator's, is a plate of its own. A device's legend that lies on a bigger plate isn't: it's engraved onto that plate as a caption. So every item in the export is something to make, and nothing is listed twice.
  - **Inherited from the devices on it.** A device (lamp, push button, selector) is on a plate when its hole's centre falls inside the plate's outline. Each such device's hole becomes a cut-out in the plate, and its own legend becomes a caption on the plate, in the place the legend already sits (E5 says where). Moving a device moves its cut-out and caption with it. The plate's own text stays for a heading (*AHU-01*).
  - **Cut-outs always given.** Engravers often cut the holes; some panel shops drill them to line up with the door. The export gives them either way.
  - **Drawn under its devices.** A GA draws by kind, not by the order things were placed: the door, then label plates, then the devices fitted through them, then dimensions. A plate is always under the lamps on it. No layers to manage.
  - **A detail fitted to a plate.** With the Detail tool picked, a single click on a label plate makes a detail round it with a few millimetres' margin, titled with the plate's tag. Dragging still draws a box, as now.

  **The picture.** `mockups\label-plates.png`: one page of the export, **ruled good 1 Dec 2026:** a schedule at its head (tag, size, colours, engraving, text height, cut-outs, fixing), then each plate with its outline, its cut-outs' centres measured along two edges from the plate's top left corner (the corner the layout measures from), and its text with its height. The page's head and foot are the forms' (project, panel, drawing ref., issue, serial number). The plate colours, the symbol, the fixing holes and the text height for each line it shows are E23.

  **To look at once built.** CP-02's door, with group plates behind its lamps: a triangle of three filter lamps, captions above the top two and below the bottom one.

  **Read against 0.8.169, 11 Dec 2026, and ruled the same day:**
  - **On a plate is E243's** (9 Dec 2026, later than this entry): a door device is on a plate when it and its legend lie wholly inside the plate, not when its hole's centre does. The cut-outs and captions above use that.
  - **Every plate that exists is exported** (ruled, by voice). *Your words:* every single plate that would exist, even if it's for a switch or a lamp that's not on a larger label plate, because you'd have to send it to the manufacturer to get it built. So the export is every label plate, every selector's own plate (E192), and every lamp's or push button's legend that isn't on a label plate (and E296's). A legend plate is made at 4 mm text (ruled: to be judged on the printout at full size), listed under its device's tag (*H1 legend*).
  - The cases go on KS-01 (its *Label plates* sheet); CP-02's door is left for your tidy after the QA.

  **Goes with** E1, E5, E23, E296.

- [x] **E5. A door device's legend above, below, left or right.** *Built: PR 203.* *Tweak. LA-9. From point 50. Build 0.7.19. Ruled 30 Nov 2026.*

  **What's wrong.** A lamp, push button or selector on a door is drawn as one box (30 × 40 mm by default) with its legend always under the device. Lamps laid out round a plate (a triangle of three, captions above the top two) can't be drawn.

  - A door device has a **Legend** setting: **Below** (as now), **Above**, **Left**, **Right**. Its box is laid out to suit: above and below keep 30 × 40, and at the left or right the box is wider than it's tall (ruled 1 Dec 2026, `mockups\door-plates.png`).
  - The hole's centre is what dimensions and alignment use, as now: moving the legend doesn't move the hole.
  - On a plate (E4), the legend is the caption engraved there.

  **Goes with** E4.

- [x] **E23. Label plates: colours, a symbol, fixing holes, and a text height a line.** *Built: PR 372.* *Missing. LA-16, LA-9. Raised 1 Dec 2026, decisive. Build 0.7.19. Ruled 1 Dec 2026. **Moved into the twelfth fix build** (ruled 11 Dec 2026).*

  **What's wrong.** *Your remark:* while the export is being worked on, it's a good time to support colour combinations and symbols on label plates: a danger plate with the warning triangle for voltage is a very common one. A plate today is its size, up to two lines of text at one height, and where the text sits (LA-16). An engraver can't make a plate without knowing its colours, so E4's export isn't complete without them. See `mockups\label-plates.png` (LP1, LP3).

  - **Colour:** a plate has a back colour, picked from five: **White** (as now, and what a new plate starts as), **Yellow**, **Red**, **Green**, **Blue**. Its text is black or white, whichever suits the back: black on white and yellow, white on red, green and blue. The text colour is worked out, not set. The plate is drawn in its colours on the door, in a detail and in the export, and the schedule (E4) has a *Colours* column (*Yellow, black text*).
  - **Symbol:** a plate has a *Symbol*, None unless picked, from four to start with: **Electrical hazard** (a triangle with a flash), **General warning** (a triangle with an exclamation mark), **Earth**, and **Arrow** (up, down, left or right). It sits at the left of the plate, two thirds of the plate's height, in the text's colour; the text is laid out in what's left, by *Text at* as now.
  - **Fixing:** *Adhesive* (as now: nothing drawn), **2 holes** (one at each end, at mid height) or **4 holes** (one a corner), with *Hole Ø* in mm (4 unless typed). Ferrule places them, their centres twice the diameter in from the edges, and the export dimensions them with the cut-outs.
  - **A text height for each line:** a plate's second line has its own *Engraved text height*, the first line's unless typed, so a warning plate can have a large first line and a smaller second.
  - **A plate's text takes fields** (ruled 1 Dec 2026), as other text does (AN-4): `{project:serialNo}` (E7), a project detail, a plant's tag. At 0.7.19 a plate draws its text as typed (`GaLayer.svelte`), so a field would be engraved as its letters.
  - **A label plate can go on a door back and on a backplate** as well as a door front (ruled 1 Dec 2026; LA-10 has door fronts only, `ga.ts`): a serial or rating plate inside the door, a warning, a circuit label on the backplate. It's drawn, tagged and exported like any other.
  - **A plate on a door back is *Adhesive* only:** its fixings would show on the front of the door, so *2 holes* and *4 holes* aren't offered there, and Properties says why.
  - **Every plate is still a rectangle.** No round plates and no rounded corners.
  - **Check warns when a cut-out clashes** (ruled 1 Dec 2026): a device's cut-out that runs off its plate's edge, or over a fixing hole or the symbol.
  - **Not offered:** a conformity mark, which is the maker's own declaration and not Ferrule's to draw, and free artwork or a pasted picture, which an engraver can't work from.
  - The symbols are drawn in the usual form of each; Ferrule doesn't say a plate meets any standard for safety signs.

  **Ruled 1 Dec 2026:** only a plate on a door front takes cut-outs and captions from the devices on it (E4). **A plate inside the door can't sit where it would back onto a lamp's or another door device's cut-out, so Check warns of the overlap,** with *Show* to the plate; Ferrule doesn't stop it being placed there. The export's schedule (E4) gains a *Where* column (door front, inside the door, backplate), so whoever fits the plates knows where each goes.

  **Ruled 1 Dec 2026, having been decided in the writing up:** the text colour is worked out from the back colour, not picked; there's no black plate; the symbol is at the left only, at two thirds of the plate's height; holes are twice their diameter in from the edges, Ø 4 mm unless typed.

  **For whoever builds it.** `GaItem` (`model.ts`: `textMm`, `textAt`; `validate.ts` reads them), `setGaItem`'s patch in `ops.ts`, `plateTextLayout` (`ga.ts`) and where a plate is drawn in `GaLayer.svelte` (one `fit.size` for both lines today). New fields are new in the file, so `FORMAT_VERSION` moves with E19's. The GA already prints colour (earth terminals are green-yellow, LA-24).

  **To look at once built.** A yellow warning plate with the hazard symbol and two holes on CP-02's door, on the door sheet, in a detail and in the export.

  **Read against 0.8.169, 11 Dec 2026, and ruled the same day:**
  - **A library of symbols, not four** (ruled, by voice). *Your words:* a library of symbols so that out of the box you can do danger, earth, warning, all the common ones you might need. Sixteen, in four groups: **Warning** (*Electricity*, *General warning*, *Hot surface*, *Automatic start-up*, *Battery*), **Do this** (*Read the instructions*, *Isolate before working*), **Electrical** (*Protective earth*, *Functional earth*, *Earth*, *Equipotential bonding*, *Dangerous voltage*, *On*, *Off*, *On/Off*) and **Arrow** (up, down, left, right). Each drawn as line art in the text's colour, in the usual form of each; nothing says a plate meets a standard for safety signs.
  - **A new plate starts with 2 holes** (ruled, by voice: *a securer fixing on each plate*), not *Adhesive* as above; *Adhesive* is the option, and a plate on a door back is still adhesive only. It turns R9 round for this one setting (`docs/rules.md`). A legend's own plate (a selector's, E296's) is held by its device: adhesive, no holes.
  - **Pointers moved:** `setGaItem` is `updateGaItem`; the format moves with this build, not E19's.

  **Goes with** E1, E4, E5, E296.


- [x] **E296. A lamp's or push button's legend through its plate.** *Built: PR 374.* *Tweak. LA-41, E5, E192, E4. Raised and ruled 11 Dec 2026, by voice, preparing the twelfth fix build, and built in it.*

  - *Your ruling:* a lamp's own legend plate can have the lamp through it, as a selector's has (E192). It's held by the lamp through its hole, so it's adhesive, with no fixing holes. The legend is still above, below, left or right of the hole. *Your words:* not used often, but there'll be a time we need it, so it's important to have it supported.
  - **A lamp's or push button's legend gains a tick, *Through its plate*** (off unless ticked), beside *Legend* (*Above*, *Below*, *Left*, *Right*, as now). Off: as now, the legend a plate of its own beside the device. Ticked: one plate the device goes through, its hole in the plate and the legend on the side *Legend* says, sized from the hole and the words as a selector's plate is (E192). Ticking it doesn't move the device.
  - **Drawn** on the door, in a detail and in print; **exported** as a plate to make (E4) under the device's tag (*H1 legend*), adhesive, its cut-out dimensioned.
  - **On a label plate it has no plate of its own,** as a selector's hasn't: its legend is a caption engraved on the label plate.
  - **Check** says where it runs onto a neighbour (CK-87), as a selector's plate does.

  **To look at once built.** KS-01's *Label plates* sheet: a lamp with its legend through its plate, on each side, beside one without; its detail; its row in the export.
- [x] **E297. A door device's cut-out comes from its device.** *Built: PR 381.* *Fix. LA-33, LA-41, LA-71, LA-72, CK-87, CK-91, E189, E4, E296. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, from E189.*

  **What's wrong.** *Your remark:* the cut-out in the layout isn't data-driven by the device yet. In 0.8.180 a door device's cut-out is the *Door cut-out* typed on the item placed in Layout, or else 22.3 round for any lamp, push button or selector, whatever its device. A device in the library holds only its size on the backplate and its depth, so it can't give one. E189 says *Door cut-out stays typed where the device says none*, but no device can say one. Every copy of the same lamp needs its cut-out typed again, and the plates export (E4), Check (CK-87, CK-91) and through-plates (E296) all read whatever was typed.

  - **A device in the library gets a *Door cut-out*** (mm), beside its size: round as *22.3*, or a box as *92 × 92*, as the field in Layout's Properties is typed today. Blank means it doesn't say.
  - **A door device takes its device's cut-out,** as its size is its device's (E189). Where its device gives one, *Door cut-out* in its Properties is read-only and says *From its device*, with *Devices →*. Where its device gives none, or it has no device, it's typed as now. Typed and blank, it's *Default*: 22.3 round for a lamp, push button or selector, as now (R9). A handle's stays its outline.
  - **One change to the device changes every copy.** Everything that reads a cut-out reads this one: the door, a detail, the label plates export's cut-outs and their dimensions, Check's clash warnings, and the hole in a through-plate.
  - **A typed value the device now overrules** is kept in the file but not used; picking a device with none brings it back. Nothing tells you it's there beyond the field going back to it.

  **For whoever builds it.** `doorCutout` (`ga.ts`) is the one place a cut-out is worked out: give it the device's after the typed one's check is turned round. The device's fields are `DeviceEntry` (`devices.ts`) and its editor in the Devices window (E290). The field in Layout is `GaProps.svelte`, as E189's read-only *Width* and *Height* are. The format moves on.

  **To look at once built.** KS-01: a lamp whose device sets a 30 mm cut-out, on a label plate, beside one with none. Its Properties say *From its device*; Check reads 30; the export gives Ø30. Change the device to 25 and both move.

  **Goes with** E189, E4, E296.
- [x] **E298. Starting Ferrule while another is running asks first.** *Built: PR 379.* *Tweak. ST-3, ST-2. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as drafted; my calls marked.*

  **What's wrong.** *Your remark:* forgot to close the last running version, so the version that opened back up was 0.8.157 from the previous QA, with its files; maybe a notice with a press-Enter-to-continue, so you can run a new version and it asks if you want to close the running one. Today the new exe opens the browser at the one already running and closes by itself (ST-3). Its console names the version for a moment and is gone, and the page says nothing of which Ferrule it is.

  - **A different version running: the console stops and asks.** It shows the running one's version, address, exe and projects folder, then: *Enter* closes that one and starts this one; *O* opens the one that's running and closes this window; *Esc* does nothing. The picture is `Console` on the canvas *Ferrule mock-ups: 0.8.180 QA*.
  - **The same version running** opens its page and closes, as now: that's how a lost page is reopened. *My call.*
  - **Closing the other one** is its *Quit Ferrule* (ST-2), asked for over its address. A Ferrule too old to be told is named, with *close its console window, then press Enter*.
  - **Started with `--no-open`** (a server, ST-21) it never waits for a key: it says what's running and closes, as now. *My call.*
  - **The project list says its version** beside *Ferrule*, small, so a page left open says which build it is. *My call.*

  **To look at once built.** 0.8.180 left running, the next build started: the question, each of its three answers, and the same build started twice.

- [x] **E299. Sets sit on their network; the run goes as a level.** *Built: PR 389.* *Tweak. DE-99, DE-118, E295. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as drafted (turns round part of E295); the block is *Networked Devices* (ruled 11 Dec 2026, evening).*

  **What's wrong.** *Your remarks:* a network holds one run and the run holds the sets, so what does nesting sets into runs do; you would just have sets inside a bus network. A run doesn't show under *Devices, in order*, so it can't be moved in the order. The in-line *Change…* scrolls to what's largely on show already, and the run is only seen once it's picked in Properties.

  As built, the run carries three things: its name, *Its return leg ends in the panel*, and the block on a sheet. None needs a level of its own.

  - **A set is added to a network as a device is** (*Add set*), and is a row in *Devices, in order*. Where the network's port isn't wired, the row is moved as a device's is. Where it's wired, the order is the drawing's, as it is for plant (read at 0.8.180: `networkOrder`), and a set sits where its block is wired; a set with no block drawn yet follows the plant. Its fields are as now: what it is (E302), how many, tags from, first address, step, description.
  - **The address table lists a set where it falls in the order,** folded to one line (*VAV-S-001 to VAV-S-016 · 16 · unit 10 to 25*), opened with ▸. Its fields are edited in the row once open. **The in-line *Change…* goes.**
  - ***Its return leg ends in the panel* is the network's tick,** on a bus only.
  - **The block on a sheet is the network's field leg:** one block for the sets that follow each other in the order. Sets parted by a panel device make a block each, in order. *My call.*
  - **The word *run* goes from Ferrule.** The block on a sheet is ***Networked Devices*** (your word, 11 Dec 2026, evening, in place of my call to keep *Run*): *To draw*'s group, *Place parts*, KS-01's sheet 20 title and R40. *Run*, *Add run*, *Delete run* and *Runs* leave R40.
  - A file holding a run isn't brought up to date, as ever.

  **To look at once built.** KS-01's *Bus with a run*: two sets and the meter in *Devices, in order*, a set dragged above the meter, the table, the block on sheet 20.

  **Goes with** E300, E301, E302, E303.

- [x] **E300. A set on a LAN, and addresses with a prefix.** *Built: PR 390.* *Missing. DE-99, DE-101, E295, CK-75. Raised 11 Dec 2026, on build 0.8.180, from your answer to the QA list's call 3. Ruled 11 Dec 2026, as drafted; my calls marked.*

  **What's wrong.** *Your remarks:* you could also have sets on an IP network, like a BACnet/IP set; need runs on a LAN with basic CIDR addressing, as x.x.x.x/24 addresses may need supporting, like 10.10.5.2 and 10.10.6.2 being on the same network.

  - **A LAN takes sets** as a bus does (E299). A set's first address is an IP address and counts on in its last part by *Step*; past .254 it carries into the part before. *My call.*
  - **A LAN has a *Subnet* field** in its settings, written with its prefix (*10.10.4.0/22*). Empty, nothing is judged.
  - **Check says where an address is outside its LAN's subnet,** a device's or a set's, and where a set runs past the subnet's last address. Two addresses that differ in their third part are on one network where the prefix says so.
  - **On the diagram a set on a LAN is a stacked box,** as on a bus. **Its block on a sheet is as built** (0.8.180): one Ethernet port, OUT, and no RETURN. Sets on a LAN that follow each other share the one block (E299).

  *From the sweep (11 Dec 2026, evening, a second reading):* **a *Subnet* field is there already** for BACnet/IP and Modbus TCP (v0.7 E22: `parseSubnet` takes */22* or a mask), and `addressChecks` already warns of an address outside it, a run's devices among them. So what's new is *Subnet* on a LAN of any other protocol (one typed under *Other*), the carry past .254, and Check's one new finding, a set running past the subnet's last address. Nothing is added twice (R6).

  **To look at once built.** KS-01's LAN with a set of twelve from 10.10.5.250 on 10.10.4.0/22: the addresses carry into 10.10.6.x and Check is quiet; on /24 it warns.

  **Goes with** E299.

- [x] **E301. A field block says what's on it, set by set.** *Built: PR 390.* *Tweak. E295, DR (the run block). Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as raised.*

  **What's wrong.** *Your remark:* it would give more information if the run part listed each set in the run, as otherwise it's vague. KS-01 sheet 20's block reads *VAV-S-001 to VAV-N-017 · 32 devices*, which names neither set's range.

  - **A line a set, in wiring order:** its tags, how many, what it is and its addresses: *VAV-S-001 to VAV-S-016 · 16 · VAV controller · unit 10 to 25*. The network's name and protocol stay as the last line.
  - **The block grows down to fit its lines.** Its terminals don't move.
  - Past eight sets it lists the first seven and *and n more sets*. *My call.*

  **To look at once built.** KS-01 sheet 20: two lines, one a set.

  **Goes with** E299.

- [x] **E302. What a set is, typed freely.** *Built: PR 389.* *Tweak. E295, DE-118. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026 (turns round your ruling of 10 Dec 2026 that a set's device is a Devices entry).*

  **What's wrong.** *Your remark:* why is there a set drop-down list for runs; it isn't pulled from plant, so it can be free text. The list is every device in the project, a fan drive and a power supply among them, as a set's device was ruled a Devices entry. A set is field kit and off the bill of materials, so the entry gives it nothing but a name.

  - **A set's *Device* is a text box:** *VAV controller*, typed. It's what the diagram, the block (E301) and the address table call it.
  - **It offers what's been typed on this project's other sets** as you type, and nothing else.
  - Nothing reads a device for a set: no maker, no part number, no line on the bill of materials, as now.

  **To look at once built.** A set named *Room sensor*, a second set offered the same words.

- [x] **E303. A set's box moves only by its handle.** *Built: PR 378.* *Fix. E295. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as raised.*

  **What's wrong.** *Your remark:* trying to highlight text in a set's cell moves the entire box; it should only move by dragging from the handle in the top left corner. A drag begun in *Tags from* picks the whole set up, with its ghost drawn over the fields.

  - **Only the ⠿ handle starts a drag.** A drag begun in a box, on a label or on the set's own ground selects text or does nothing.
  - **The same sweep for every list with a handle:** terminals, points, groups, sets and devices in order.

  **To look at once built.** Text selected by dragging in each of a set's boxes; the set moved by its handle.

- [x] **E304. A menu closes on a click away from it.** *Built: PR 378.* *Fix. WN (menus), E294. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as raised.*

  **What's wrong.** *Your remark:* clicking anywhere on the app doesn't close the *+ Network* menu; it stays open until its button is clicked again, which isn't what people expect of a drop-down.

  - ***+ Network* closes** on a click anywhere else, on Esc, and on picking from it.
  - **Every menu Ferrule draws itself is checked for the same** (a project row's ⋯, *+ field*, the bar's menus) and closes the same three ways.

  **To look at once built.** Each such menu opened, then a click on the sheet, on another button, and Esc.

- [x] **E305. *Addresses by others* shows that it's on.** *Built: PR 390.* *Tweak. DE-101, DE-99, CK-75. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as drafted.*

  **What's wrong.** *Your remark:* *Addresses by others* doesn't do anything at the moment? By DE-101 it stops Ferrule asking for the network's addresses, and Check stops counting its devices among those with no address (CK-75). Read at 0.8.180: both are built (`checkAddresses`), and the address table's hint line changes to *Addresses by others: none is asked for here*. The table under it looks the same, so it reads as doing nothing.

  - **Ticked, the address column's empty cells read *by others*,** greyed. One typed is kept and shown.
  - **The diagram writes *addresses by others*** under the network's name.

  **To look at once built.** A bus with three devices and no addresses: Check's count before and after the tick, the table and the diagram.

- [x] **E306. One picker for fields and characters, beside every text that prints.** *Built: PR 384.* *Tweak. AN-4, DR-72, E176, E23. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026.*

  **What's wrong.** *Your remark:* a label plate's Properties has no helper drop-down to add details such as the serial number; do a consistency sweep so every label, or every one that fits a rule, has *+ field*; it may be better as one button or drop-down somewhere global, which could also give helper characters for drafting: ⏚ ⊥ Ω µ ⎓ ∿ ⏻ ⏼ ⏽ ⭘ ° ⏾ ¬.

  - **The rule: every box whose words print on a sheet or a plate has the picker.** A label plate's lines, a legend, a part's label, a plant's description, a section's, a sheet's title, Annotate's text, a project detail. Boxes that don't print (a file name, a search) have none.
  - **One picker, two parts: *Fields* and *Characters*.** It puts what's picked where the caret is. Where a box can't hold a field, only *Characters* shows.
  - **Where it lives:** a small *+* at the right of the box that has the caret, so it's never looked for (ruled 11 Dec 2026: *good idea*). There's no button on the top bar.
  - **Every character you listed is offered** (ruled 11 Dec 2026: *include all symbols to start with; anything not supported won't print, but it will likely fall back to a backup font, which is fine*): ⏚ ⊥ Ω µ ⎓ ∿ ⏻ ⏼ ⏽ ⭘ ° ⏾ ¬, with Ø, ±, ² and ³. Read against the font Ferrule ships (`osifont-lgpl3fe.ttf`): it has Ω, µ and ° (and Ø, ±, ², ³), and none of the other ten. Those are drawn by whatever font the browser falls back to, on the sheet and in the PDF. Nothing is drawn by Ferrule for them, and nothing warns.

  **To look at once built.** A label plate with the serial number picked in; each offered character on a sheet and in the PDF, beside osifont text.

- [x] **E307. A lamp's or selector's own legend plate is set where the lamp is.** *Built: PR 382.* *Missing. LA-41, LA-44, LA-71, E23, E296. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as drafted.*

  **What's wrong.** *Your remark:* unable to change the fixing options for a legend plate that goes with a lamp. Such a plate is made one way: white with black text, 4 mm, adhesive (ruled good on the QA list's call 1). It's worked out and nothing of it is stored, so there's nothing to pick.

  - **A door device's Properties gets a *Legend plate* block:** *Colour*, *Text*, *Fixing* (Adhesive to start, 2 holes, 4 holes) and *Hole Ø*, the same boxes a label plate has. Left alone, they're as now.
  - **The plate grows for its holes** where a fixing has them, by a label plate's rule. Check's plate warnings read it.
  - **The export and its schedule read them.**
  - Not offered: one setting for every legend plate of a project. A plate picked with others sets them together, as any Properties box does. *My call.*

  **To look at once built.** KS-01 sheet 21: one lamp's plate set to 2 holes and yellow, on the sheet and in the export.

- [x] **E308. A cut-out's Ø is written clear of its centre mark.** *Built: PR 383.* *Fix. LA-72, E4. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as raised.*

  **What's wrong.** *Your remark:* the hole diameter is slightly obscured in the label print-outs. *Ø22.3* is written at the hole's centre, across the centre mark.

  - **The Ø is written up and to the right of the centre mark,** clear of both its arms, inside the hole where it fits and outside it on a short leader where it doesn't.
  - The same on a door sheet and a detail, where a cut-out is marked.

  **To look at once built.** *P25-14 INHIBIT* and a small cut-out in the export.

- [x] **E309. A plate's words are placed where the export says, and it says.** *Built: PR 383.* *Fix. LA-72, LA-41, E4, E296. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as raised; my calls marked.*

  **What's wrong.** *Your remarks:* the *ABOVE* legend appears centred, *BELOW* doesn't; there's no reference mark for the mm from the top or bottom on where to place the text, and with *LEFT* and *RIGHT* none in from the edge; the other dimension is implied, centred on the hole. *P9-49 legend* states no reference for *RUNNING*, presumably because it's centred both ways.

  - **Words through a plate sit midway between the hole's edge and the plate's edge,** on all four sides alike. *BELOW* is put right.
  - **Every block of words is dimensioned to its middle,** from the plate's top left as the holes are: a tick on the top scale and on the left scale. An engraver sets text by its centre. *My call.*
  - **Words centred on the plate both ways** carry no ticks: the line under the plate says *text centred*.
  - **The line under the plate says the text's height** as now, and its second line's.

  **To look at once built.** KS-01 sheet 21's four plates and *P9-49 legend* in the export, measured.

- [x] **E310. A selector's words read level.** *Built: PR 383.* *Tweak. LA-44, E192. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026: level (turns round E192's words lying along their direction).*

  **What's wrong.** *Your question:* should ON/OFF or HAND/OFF/AUTO legends for a selector be drawn at an angle, or always written level; would that be more accessible?

  *My view:* level. Words at an angle are slower to read on a door, turned text is a further thing for an engraver to get wrong, and bought legend plates print their positions level. What says which position is which is where the word sits and its tick on the collar.

  - **Each position's word is level,** placed round the top of the switch at its position: left of centre, over the top, right of centre. Its tick stays on the collar, pointing along the position's direction.
  - **Words too long to sit beside each other** go onto two lines before the plate grows.
  - Four positions: the outer two beside the switch, the inner two over it.

  **To look at once built.** KS-01's two-, three- and four-position selectors on the door and in the export.

- [x] **E311. The label plates export carries the title block's details.** *Built: PR 383.* *Tweak. LA-72, E4. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as raised; the layout is my call.*

  **What's wrong.** *Your remark:* the head of the export could fit more of the project's details from the title block, to tie it in design and context to the panel drawings it came from. It reads *Label plates*, the project and panel, and a count.

  - **Each page's foot is the set's title block strip,** as on a drawing sheet: the firm and its logo, project, client, panel, job number, drawing number with *label plates*, revision, date, drawn and checked, the serial number, *Page n of N*.
  - **The head keeps** *Label plates* and the count.
  - A detail left empty leaves its cell empty, as on a sheet.

  **To look at once built.** KS-01's export beside sheet 21's title block.

- [x] **E312. Check warns of a plate too small for its words.** *Built: PR 382.* *Missing. CK (plates), LA-71, E23. Raised 11 Dec 2026, on build 0.8.180, from the QA list's call 2. Ruled 11 Dec 2026.*

  **What's wrong.** KS-01's LP5 (40 × 12, *MAIN CONTROL PANEL*) exports with its words over its holes: nothing says a plate's words are wider than the plate. *Your ruling:* Check should warn, so it isn't missed when the export is looked over by hand.

  - **A warning, a plate each:** *LP5's words are wider than its plate* (or *taller*), judged on the room left inside its holes and its symbol, at the text's height. *Show* goes to the plate.
  - **A legend plate can't raise it:** it's made to fit its words.

  **To look at once built.** KS-01's LP5; widened until the warning goes.

- [x] **E313. A rail too small for a whole slot is drawn solid.** *Built: PR 380.* *Fix. E286. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as raised (the QA list's call 8 is this).*

  **What's wrong.** *Your remark:* when a DIN rail gets really small its slot changes shape. A real slot is always the one size and would cut such a rail in two, so below a certain size it's drawn as solid rail. A change to the drawing only: nothing tells the two kinds apart.

  Read at 0.8.180 (`railSlots`, `ga.ts`): a rail too short for one whole slot draws one shortened to fit, which on a very short rail is a round hole. It goes by the rail's length, not its width.

  - **A slot is always 18 × 6.3 mm.** It's never shortened or scaled.
  - **A rail too short for one whole slot with its lip each end** (26 mm) **has none.**
  - **A rail too narrow for a slot with 3 mm of metal each side** (12.3 mm) **has none.** *My call* on the figure.
  - Nothing is stored and the bill of materials reads the same.

  **To look at once built.** KS-01: a 20 mm length of rail, the 28 mm rail (one slot, whole), a 15 mm wide rail and a 7.5 mm one.

- [x] **E314. A distance typed for a terminal strip on a rail is kept.** *Built: PR 380.* *Fix. LA (typed distances, rails), E287. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as raised.*

  **What's wrong.** *Your remark:* typing this dimension for a terminal strip on a DIN rail makes it snap to its left neighbour and refuse the figure entered. In the picture X1 is beside Q10-16 and *20* is typed for the gap between them.

  - **A typed distance along the rail moves the strip to it** and it stays there. Sitting against a neighbour is only where a part lands when dropped.
  - **A figure that would put it over a neighbour or off the rail is refused** with the reason, as now.
  - The same for every part on a rail, by the same box.

  **To look at once built.** X1 on its rail: 20 typed from Q10-16, 0 typed, and a figure too large.

- [x] **E315. *Place parts* is laid out, and behaves, as the Devices window.** *Built: PR 388.* *Tweak. LA-11, LA-50, LA-51, E181, E290, E222. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026: the picture is good.*

  **What's wrong.** *Your remark:* *Place parts* needs the same behaviour as the Devices window, along with a visual update.

  - **The same list:** a search, then three drop-downs (*Every kind*, *Left to place* or *All*, the order), a folding group a kind with its count, and a row of tag and label over chips: colour code, cut-out or size, its device (*no device* in amber).
  - **The head line says the sheet's kind and what's left,** with the other kinds' counts small beside it.
  - **Placed parts stay listed under *All*,** ticked.
  - **The foot says what's picked up and what Alt picks up next.**
  - **It docks and stays open while you place,** as Devices does (E222).
  - The picture is `Main` on the canvas *Ferrule mock-ups: 0.8.180 QA*.

  **To look at once built.** KS-01 sheet 21 with the window docked: a lamp placed, the next with Alt, a group folded.

- [x] **E316. A terminal strip is built from terminal devices, in a window of its own.** *Built: PRs 385, 386.* *Missing. LA-22, LA-33, DE-86, the bill of materials. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026: the picture is good, and it's built in the thirteenth fix build with the rest (*one QA build with all enhancements*), in the order things depend on each other.*

  **What's wrong.** *Your remarks:* a way of stating a terminal block's dimensions, which come with a capacity (a standard 2.5 mm² is 60 high, 5.1 wide); support for a varied range of terminal blocks, multi-tier among them, which are common; the option of a marker terminal for a strip, like the *X0* header, at one or both ends; end clamps at either or both ends; maybe a terminal strip editor, to set each terminal, put terminals on multi-tier blocks, add end plates, end clamps and marker clips, see shorting links, and change terminals from one type to another, singly or together, from devices in the library; the strip pre-filled with the terminals it has now.

  - **Draft owns which terminals a strip has,** their numbers and their order. The window never adds a terminal that isn't on a sheet.
  - **A terminal device** says its width, height, depth, conductor size, rated current and **levels** (1, 2, 3). Read at 0.8.180: Devices already suits *Terminal*, *Fused terminal*, *Disconnect terminal* and *Earth terminal*, and a strip has one device for all its terminals (`stripDevices`, `stripSize`). So: **what a terminal is** (plain, fused, disconnect, earth) **stays Draft's**, as drawn, and its device must suit it; *Levels* and *Conductor size* are new on those four kinds. **An end plate, an end clamp and a marker carrier** are three new things a device suits, each with a width.
  - **A device a terminal, where it was one a strip.** A strip's device today becomes each of its terminals'. Design's Devices row for a strip opens the window.
  - ***Terminals…* on a strip opens the window.** It draws the strip as it's built, left to right, and lists it: terminals, device, width, levels, links, the sheets its wires are on.
  - **Rows picked together take a device together** (*Change device to…*), offered only devices that suit what they are. A new strip's terminals have none, and are sized as now (R9).
  - **A two-level device takes two terminals that follow each other,** upper then lower; three, three. One left over leaves a level spare, and Check says so.
  - **Ends and markers are ticks, all off to start** (R9): end clamp left and right, a marker carrier at the left, the right or both, an end plate wherever the profile changes. Each takes the device picked for it beside its tick; with none it's drawn at 8 mm (a clamp, a carrier) or 1.5 mm (a plate) and Check counts it with the things that have no device. The marker carrier reads the strip's tag.
  - **No *Link* column yet.** Jumper bars are E21's, round two, worked out and not drawn: the column comes with it. The picture's *Link* column isn't built.
  - **Layout draws the strip at its worked-out length and its tallest height.** The bill of materials counts each device, plates, clamps and carriers among them.
  - The picture is `Strip` on the same canvas.

  **To look at once built.** KS-01's X1 with five feed-throughs, two double-levels and two earths: its length, the door's rail, the bill of materials.

  **Goes with** E317, E314.

- [x] **E317. A marker schedule for terminal strips.** *Built: PR 387.* *Missing. SC (schedules), the wire marker export. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as raised; its columns are my call.*

  **What's wrong.** *Your remark:* an export schedule is needed for marker strips, for terminals, to go along with the wire numbers.

  - **A schedule, *Terminal markers*,** beside the wire markers': a row a strip, then its markers in the order they're fitted: *X1 · 1, 2, 3 … 12, PE, PE*. A two-level block's are both listed, upper then lower.
  - **The strip's own marker** (E316's carrier) is a row: *X1*, and how many.
  - **Exported with the wire markers,** in the same form.
  - It doesn't wait for E316: without it a strip's markers are its terminals' numbers in order.

  **To look at once built.** KS-01's strips in the schedule and the export.

- [x] **E318. The Devices window's list cuts a group's heading in half.** *Built: PR 378.* *Fix. E290. Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as raised.*

  **What's wrong.** *Your remark:* a bug with rendering a partial header in the Devices window? Scrolled, half of *Contactor (1)* shows above *Timer coil (timer relay) (2)*, under the drop-downs.

  - **A group's heading holds at the top of the list while its rows are under it,** whole, and is pushed off whole by the next. Nothing shows between the drop-downs and the heading.

  **To look at once built.** The list scrolled a row at a time through three groups.

- [x] **E319. A timer's function is set on the drawing where its device leaves it open.** *Built: PR 381.* *Tweak. E291, DE-89. Raised 11 Dec 2026, on build 0.8.180, with your answer to the QA list's call 5. Ruled 11 Dec 2026, as drafted.*

  **What's wrong.** *Your remarks:* should a timer's timing be set at device level; there are multifunction timers set in the field. And: probably don't want the timer function set at the device level, many timers are multifunctional.

  As built (E291) a device's empty box leaves the drawing's setting standing, so a multifunction timer already works by leaving its *Function* empty. It doesn't say so.

  - **A timer device's *Function* list starts with *Set in the field (multifunction)*,** which is the empty choice by name. The drawing's box is then open.
  - **A one-function timer keeps its function on the device,** the drawing's box greyed, and Check says where they differ, as now.

  **To look at once built.** KS-01 sheet 17's TIMED A and TIMED B, one of each kind.

- [x] **E320. A plant's terminals fold away at the foot of its page.** *Built: PR 394.* *Tweak. DE-12, E277, E292. Raised 11 Dec 2026, on build 0.8.180, with your answer to call 6. Ruled 11 Dec 2026: the picture is good (turns round E277).*

  **What's wrong.** *Your remarks:* Equipment's terminals should be a section at the bottom that opens and folds; they're edited once, or taken from the device, and then seldom touched, so they take a lot of room with little to do. The device's settings can be fitted much more tidily: they take half the height of the page.

  - **Terminals is one line at the foot:** *▸ Terminals · 4 · the same as its device's* and each id as a chip. A click opens the table upward, over the points; it folds again the same way. It starts folded.
  - **It opens by itself** when its terminals differ from its device's, or a point has none set.
  - **The settings block is one row of boxes** with its device's line under it; boxes that only matter with another (a section's *Power* ticks) show when that other is set.
  - The picture is `Equipment` on the same canvas.

  **Goes with** E321.

- [x] **E321. A point opens in a panel from the right.** *Built: PR 394.* *Tweak. E292, DE (points). Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026: the picture is good (turns round E292's strip at the foot, and R49's wording with it).*

  **What's wrong.** *Your remark:* a point read better down the page than across it; maybe a fly-out from the right that sits over the layout, not from the bottom, which doesn't read well with little height.

  - **A picked point's settings are a panel at the right, over the page,** its boxes one under another. The table under it keeps its width. ✕ or Esc closes it; another point picked changes it.
  - **The same in Controller for a channel.** The module's strip under the rail stays.
  - It differs from the Properties column E292 took away in being there only while a point is open. **R49 is reworded** for it: a picked point's settings are a panel at the right, over the page; a plant's terminals fold at its foot (E320).

  **Goes with** E320.

- [x] **E322. The workbench changes only when the sheet's kind does.** *Built: PR 378.* *Fix. WN (sheets and workbenches). Raised 11 Dec 2026, on build 0.8.180. Ruled 11 Dec 2026, as raised.*

  **What's wrong.** *Your remark:* going from a Draft sheet to a spare sheet moves over to Annotate; moving back from the spare sheet to a Draft sheet should move back to Draft. Where the kind of sheet doesn't change, the workbench doesn't change by itself.

  - **Moving to a sheet of another kind** goes to the workbench that kind opens in: Draft for a schematic, Layout for a GA, Annotate for a spare sheet.
  - **Moving to a sheet of the same kind** leaves the workbench alone, Annotate and Simulate included.
  - **Coming back to a kind returns to the workbench last used on it.** *My call.*

  **To look at once built.** Schematic to spare and back; schematic to schematic in Simulate; schematic to GA and back.

- [x] **E323. The network diagram: a line a port, and the network the controller sits on.** *Built: PR 391.* *Tweak. E294, E293, DE-99. Raised 11 Dec 2026, on build 0.8.180, with your answer to call 10. Ruled 11 Dec 2026: the picture is good.*

  **What's wrong.** *Your remarks:* each network might need drawing on a line of its own from the controller, as now it looks as though a single cable feeds every network. It also makes the controller the source of every network, but the controller can itself sit on a LAN, and after that a WAN; the LAN at least matters to the controller: what network it sits on.

  - **Each network leaves the controller on its own line,** from the port it's on, named at the line (*ETH 2*, *RS-485 A*). No two networks share a line.
  - **A network can be ticked *The controller sits on this*.** It's drawn above the controller, the controller hanging from it with its address, dashed where its addresses are by others. Its other devices, where it has any, are beside the controller.
  - **Nothing above that is drawn:** a WAN is a line of words on that network (*to the site WAN, by others*), typed. *My call.*
  - The picture is `Network` on the same canvas.

  **To look at once built.** KS-01's three networks and a site LAN in the view and in the network PDF.

- [x] **E324. Network equipment is made and kept in the Network view, not ticked on plant.** *Built: PRs 392, 393.* *Tweak. DE-99, DE-117, E293, E295, E299, SC-8, LA-33. Raised 11 Dec 2026, 18:36, as the thirteenth fix build started; ruled the same evening by your answers. **For the thirteenth fix build, after E323.** Turns round E293's *Network switch* tick on a plant and on its device.*

  **What's wrong.** *Your remark:* setting a switch as a plant with an *is switch* field is over the top. A switch should be made from the Network view and placed via *Networked Devices*, as sets are, so network devices are managed from the Network tab, with their ports set up there (how many Ethernet ports, say). Purely networked devices that aren't plant are then added and managed from one place. The *is switch* flag on a plant was the wrong move.

  - **Network equipment is added in the Network view** (*Add equipment*), in a list of its own above the networks: it isn't one network's, as a gateway sits on one network and drives another. **Four kinds** (your examples: a switch; a meter and field-bus gateway; an M-Bus level converter; a wireless gateway): ***Switch***, ***Gateway***, ***Level converter***, and ***Patch point***, passive (an RJ45 bulkhead coupler, a fibre patch box).
  - **Each has a device** (Devices, a new *suits: Network equipment*): make, model and size. **It's a panel item:** it's placed on the backplate in Layout and counted on the bill of materials, by its device, as any panel part is (your answer: *A, as mentioned*).
  - **Its ports, a row each:** a kind (***Ethernet***, ***Fibre***, ***RS-485***, ***RS-232***, ***M-Bus***) and a name, as a module's terminal is named (*ETH1*, *SFP1*, *COM A*). *Your words:* a data port is configured by just listing a connection on it, like setting a name for a terminal on a module. Rows are added singly or several at once (*8 × Ethernet*), dragged by their handle (E303) and removed.
  - **Power:** a *+* and a *−* terminal on every kind but a patch point (your answer: power and ports). Its supply is drafted and checked as any part's, against what its device takes.
  - **On a sheet:** one block, placed from *To draw*'s ***Networked Devices*** group, as a set's block is: its power terminals and its ports along its edge, each named, wired as any part's terminals are. Data cables draw dotted, as now.
  - **On the networks** *(my calls)*:
    - A **switch** passes a LAN through, as a ticked plant did (E293): a LAN wired through it fans out from its box on the diagram.
    - A **gateway** or **level converter** is a device on the network its Ethernet port is wired to, with its address as any device's. A bus can leave from its RS-485, RS-232 or M-Bus port, as one leaves a module's port (the network's *Port* names it).
    - A **patch point** passes a cable straight through, port to port of the same kind. It's never a box on the diagram.
  - **Not plant:** nothing in Equipment, no points, nothing in Simulate (R17 stands: nothing is generated). *For whoever builds it (my call):* it may be kept on the same code as a plant view underneath (R8), so drawing, terminals, devices and the backplate are shared, so long as it's made, edited and deleted only in the Network view (R6).
  - **E293's tick goes:** *Network switch* leaves a plant's settings and a plant device's. CP-02's and KS-01's switches become network equipment; their sheets keep the same wiring.
  - **Not in this build** *(my call)*: a port that powers it (PoE), a radio (LoRa, cellular, Wi-Fi) or a pulse input. A radio is written in its description.
  - **R40** gains *Add equipment*, *Network equipment*, *Switch*, *Gateway*, *Level converter*, *Patch point*, *Ports*, *Ethernet*, *Fibre*, *RS-485*, *RS-232* and *M-Bus*, and loses *Network switch*.

  **To look at once built.** KS-01: its switch as equipment, with eight Ethernet and two fibre ports and 24 V wired on its sheet; a gateway on the LAN with an M-Bus port carrying a bus; a patch point the LAN passes through. Then the Network view, the diagram, the backplate and the bill of materials.

  **Goes with** E293, E299, E323.

- [ ] **E12. The enclosure in the Devices view and on the bill of materials.** *Missing. DE-86, SC-8, AN-19, CK-19, LA-33. Raised 1 Dec 2026, decisive. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* the bill of materials has no line for the panel's enclosure itself. Once a GA is made with an enclosure size, the enclosure should be in the device list, so a device can be picked for it and it goes on the bill of materials.

  - **The Devices view has a row for the enclosure** as soon as the project has a GA sheet that draws one (a backplate or door-front sheet of its own, not a view of another's door, not a detail). One project is one panel (v0.7 E29), so it's one row, in a group of its own, *Enclosure*, listed first. It reads its size from the GA: *Enclosure, 600 × 800 mm*. The row comes and goes with the GA, like a terminal strip's; nothing is set on it until a device is picked.
  - **A device is picked for it as for any other row,** from the device table, among the devices that suit an enclosure (a new *Enclosure* entry in what a device suits, LA-33), or any device that suits anything.
  - **The bill of materials has a line for it,** on the sheet that draws the enclosure (the backplate's where there is one): the device's name, maker and part, quantity 1. With none picked it's *Enclosure 600 × 800 mm (no device picked)*, as other parts show their generic size. The Bill of materials table (AN-19) follows.
  - **Check counts it** among the things with no device yet (CK-19).
  - **Sizes stay typed by hand** (point 65, ruled 1 Dec 2026). The enclosure device's width × height × depth is typed into the device table from its datasheet, as every device's is (LA-33). Nothing reads a datasheet, and Panel data's *Enclosure* row stays as it's typed (v0.7 E34): neither is filled in from the other.
  - **Check flags a size that doesn't match** (a new warning): when the enclosure's device is picked and its width × height isn't the GA's enclosure size, *The enclosure's device is 1000 × 1200 mm, the GA draws 1000 × 1800 mm*, with *Show* to its row in the Devices view. The two are compared as typed, so they're typed to the same measure.

  **The picture.** `mockups\enclosure-row.png`, **ruled good 1 Dec 2026,** and with it: the enclosure counts in the existing *no device yet* warning (CK-19) and has none of its own; its bill of materials line has an empty *Tags* cell.

  **For whoever builds it.** The rows are made in `devicerows.ts` (`DeviceRow`, `DEVICE_GROUPS`; a key such as `enclosure` beside `el:`, `strip:` and `plant:`), and the picks are set by `setDevices`. The bill of materials is `billOfMaterials` (`schedules.ts`), which today counts only `gaItems`. The size is `ga.enclosure` (`model.ts`, the inside size); a door view of another sheet (`ga.of`) and a detail sheet don't count.

  **To look at once built.** CP-01, DB-01 and CP-02: the row in the Devices view, the line on the bill of materials before and after a device is picked, and Check's count.

- [x] **E325. The network diagram: a row a network, fanned from the controller's side, in stacks.** *Built: PR 399.* *Tweak. E294, E323, E324, DE-63, DE-99. Raised 12 Dec 2026, on build 0.8.198, with your two sketches. Ruled 12 Dec 2026: the third picture (rows, a second stack when the sheet is full). **For the fourteenth fix build.** Turns round E323's columns under the controller's foot and x13's §6 call on a gateway's bus.*

  **What's wrong.** *Your remarks:* the network diagram seems to break down slightly when you put additionals on it; might need to revise the routing of the networks. On 0.8.198, a bus leaving a gateway ran down through another network's band. *Of the columns kept (the second picture):* its wiring isn't accurate. *Of the rows:* accurate; let it grow down a page height, then a second column; it has a natural way of following onto the next sheet.

  - **Each network is a row,** in port order, leaving the controller's **side** on a lane of its own. A lower row turns nearer the controller, so no line crosses another. Its heading (port, name, protocol, settings, how many) is over its row; its devices hang from its line, left to right in its order. *By others* and the return leg are said as now.
  - **A network leaving a gateway's or a converter's port is the row straight under that equipment's row,** its line dropped from the equipment's foot. It never runs through another network.
  - **A switch is a box on its LAN's row,** the devices through it on the line after it. *My call.*
  - **A row too long for its stack wraps under itself.**
  - **Rows fill the sheet's height, then carry on in a second stack to the right.** The second stack's lines leave the controller above the first stack's, run across the top and drop down a gutter of their own. A gateway's network stays in its gateway's stack.
  - **Past two stacks it carries on onto a next sheet,** the controller drawn again at its head and the sheet saying which it is (*2 of 2*). *Place as sheet* makes as many sheets as it needs and *Export PDF* as many pages. Nothing is shrunk to fit: text stays the size it is. *My call, from your remark that the rows follow on naturally.*
  - The network the controller sits on stays above it (E323).
  - The pictures are boards 1 and 5 of the canvas *Ferrule mock-ups: 0.8.198 QA*.

  **To look at once built.** KS-01's diagram with the gateway's M-Bus bus: no line through another network. Add networks until a second stack starts, then until a second sheet does. CP-01's, CP-02's and BMS-01's diagrams.

- [x] **E326. The Network view: the picked network stands out.** *Built: PR 396.* *Tweak. DE-99, E275. Raised and ruled 12 Dec 2026, on build 0.8.198. **For the fourteenth fix build.***

  **What's wrong.** *Your remark:* in the Network view we could slightly highlight the selected network, to make it more obvious which one you're working on.

  - On the view's diagram the picked network's line, heading and boxes are in the accent; the others stay as they are. In the list its row has the accent along its edge, as well as its fill.
  - Interface only: a placed sheet and the PDF never show it.
  - The picture is board 3 of the same canvas (it draws the others quieter; they needn't be).

  **To look at once built.** Pick each of KS-01's networks in turn, dark and light.

- [x] **E327. The Network view: a network's devices fold away at the foot, and open over the drawing.** *Built: PR 396.* *Tweak. DE-99, DE-100, E320. Raised and ruled 12 Dec 2026, on build 0.8.198. **For the fourteenth fix build.***

  **What's wrong.** *Your remark:* make network devices sit in the footer of the section and be collapsable, but fly out over the network drawing when expanded, similar to terminals.

  - The address table under the diagram (*Its devices in order…*) becomes **one line at the foot of the drawing**: *▸ Devices on it*, the network's name, protocol and port, how many devices and sets. A click opens the table upward, over the drawing, and folds it again, as a plant's terminals do (E320).
  - It starts folded. Opened or folded by hand, it stays so while the view is open. *Add set* opens it. *My call.*
  - The drawing has the panel's whole height when it's folded.

  **To look at once built.** KS-01, each network: folded, opened, a set added.

- [x] **E328. *Put a device on it* lists only what can go on that network.** *Built: PR 396.* *Fix. DE-99. Raised and ruled 12 Dec 2026, on build 0.8.198. **For the fourteenth fix build.***

  **What's wrong.** *Your remark:* if devices can't be supported on the network, don't show them in the *Put a device on it* list. On 0.8.198 a site LAN offered a patch point and fourteen hardwired plant, each *(hardwired now)*.

  - Offered: plant whose device says it speaks the network's protocol (its device's comms); plant with no device, or a device that says nothing of comms, that connects by comms; network equipment with a free port of the network's kind (Ethernet or fibre for a LAN; for a bus, the port its protocol runs on).
  - Never offered: hardwired plant, a patch point, equipment with no such port, anything on it already. No *(hardwired now)* rows.
  - With nothing to offer, the box isn't shown.
  - Code to check: `candidates` in `NetworkView.svelte`; a device's `comms` (`devices.ts`).

  **To look at once built.** KS-01: each network's list. *M-Bus from the gateway* offers no Ethernet-only plant.

- [x] **E329. A set's devices named one by one, and listed on its block.** *Built: PR 398.* *Tweak. E299, E301, E302, DE-119. Raised and ruled 12 Dec 2026, on build 0.8.198. **For the fourteenth fix build.***

  **What's wrong.** *Your remarks:* need a solution for individual naming for items in a set: a set of five heat meters, but obvious to the user of the drawing that there are five to wire up, each with its own ID, to check against the site drawings: *HM-CHW-01, HM-CHW-02, HM-LTHW-01…* By listing out each device it's easier for the installer to keep track, and tick off, each device in the set and whether they've wired to it. More for the network sheet (Draft) than the network diagram. *Of a* Where *column:* don't worry about it; designers won't know where when they're drawing up the panel.

  - A set's **Tags** are *Counted* (as now: *Tags from*, counting on) or ***Named***: a list, a row a device, each a tag and an address. *How many* is then the list's length. Addresses fill counting on from *First address* by *Step*, and any can be typed over. Rows are added, removed and reordered; a column of tags pasted in fills the list.
  - **No *Where* column.**
  - A tick on the set, ***List each on its block***, off to start (R9). Ticked, the set's part of its *Networked Devices* block is a row a device: a box to tick by hand on paper, its tag and its address. Past twelve rows the rows carry on in a second column inside the block. *My call.* Unticked, the block is as now (a line a set, E301). It can be ticked on a counted set too.
  - The network diagram is unchanged: one stacked box, a named set's first and last tags (*HM-CHW-01 … HM-DHW-01*).
  - Still a set (R17): no plant made for each, nothing in Equipment, no bill of materials line.
  - Check: a tag used twice in the project's sets; an address taken on its network, as a counted set's is.
  - The format moves.
  - The picture is board 4 of the same canvas, less its *Where* column and its line about the bill of materials, which was wrong.

  **To look at once built.** KS-01's M-Bus set made named, five tags pasted in; its block on sheet 20's kind of sheet listed with tick boxes; the diagram's box.

- [x] **E330. Network equipment: more kinds, pulse and DALI ports, PoE, and a fibre port's connector.** *Built: PR 397.* *Tweak. E324, DE-122. Raised and ruled 12 Dec 2026, on build 0.8.198, reading a maker's range of converters. **For the fourteenth fix build.***

  **What's wrong.** *Your remarks:* add the remaining level converters, so many forms of network conversion are supported. Not ready-made devices: the option to select *Pulse converter*, for example. They're self-contained items; each does a conversion and takes its own 24 V; forget hosts and add-on slices. We've fibre as SFP ports, but you may also have duplex SC ports.

  - **Kinds,** in this order: *Switch*, *Gateway*, *Level converter*, *Serial converter*, *Pulse converter*, *DALI converter*, *Media converter*, *Patch point*. A kind is what it's called on the drawing and the bill of materials until a description is typed; all but a patch point have + and − (below). *Ruled: start here.*
  - **New equipment starts with no ports** (ruled: a conscious choice of what you're selecting), whatever its kind.
  - **Two port kinds more:** *Pulse / digital input* (two terminals, named as its port) and *DALI* (two: DA+ and DA−). *DALI* joins the protocols a bus can be, so a lighting loop can leave a DALI port. *My call.* A pulse input isn't a network's port: it's wired as any terminal.
  - **PoE:** an Ethernet port can be ticked *Powers it*. Equipment with such a port has no + and − terminals. One port of an item at most.
  - **A fibre port's *Connector*:** *SFP* (the default; named *SFP1*…), *SC duplex* or *LC duplex* (named *FX1*…). No ST. It's how the port looks and what's written by it, nothing else: a duplex port is still one terminal and one lead, and nothing checks that a lead's two ends match. *Ruled: not getting into the weeds of it.*
  - **No hosts or slices,** and no device is built in (R45, and nothing built in but the Earth).
  - The format moves.

  **To look at once built.** KS-01: a pulse converter and a media converter added in the Network view, their blocks on a sheet; the switch's fibre ports as SFP and SC duplex; an Ethernet port ticked *Powers it* and the + and − gone.

- [x] **E331. The Network view: room under the drawing while *Devices on it* is open.** *Built: PR 402.* *Fix. E327, DE-99. Raised and ruled 12 Dec 2026, on build 0.8.204. **For the fifteenth fix build.***

  **What's wrong.** *Your remark:* need to pad the bottom of the network drawing when the devices-on-it fly-out is expanded, so you can scroll to the bottom to view the entire network diagram during edits. On 0.8.204 the open table lies over the drawing's foot, and the drawing can't be scrolled past it.

  - While *Devices on it* is open, the drawing's scroll has room under it as tall as the open table, so its last row can be scrolled up above the table. Folded, it's as now.
  - Code to check: `.dscroll` and `.dpanel` in `NetworkView.svelte`.

  **To look at once built.** KS-01, *Bus with sets* picked, the table open: scroll to the drawing's foot; the last row and *Comms, on no network* clear of the table.

- [x] **E332. The network diagram: a switch is a layer.** *Built: PR 402.* *Fix. E325, E293, DE-63. Raised and ruled 12 Dec 2026, on build 0.8.204, with your sketch. **For the fifteenth fix build.** Turns round E325's "a switch is a box on its LAN's row, the devices through it on the line after it".*

  **What's wrong.** *Your remarks:* P18-55 and U18-60 go through the switch according to the drawing (controller → switch → P18-55 and so on), so the diagram isn't technically correct. Going by IEEE or Cisco network block diagrams, a switch counts as a layer, as in the sketch (controller → switch → display and gateway → M-Bus). On 0.8.204 the switch, the display and the gateway hang side by side off ETH A's line, which reads as three devices on the controller's port.

  - **The LAN's row reaches the switch;** what the controller's port reaches straight (devices, other switches) is on that row with it.
  - **What's through a switch is a row of its own under the switch's row,** its line dropped from the switch's foot, as a gateway's network is (E325). A switch through another switch is one layer further down.
  - A gateway on the switch's row has its network the row under that, dropped from its foot, as now: the sketch's controller → switch → gateway → M-Bus.
  - The rows under a switch stay in its stack, and nothing crosses (E325's test holds).
  - Code to check: `entriesUnder` and `drawGroup` in `networkdraw.ts`.

  **To look at once built.** KS-01's diagram: ETH A to U18-33, then P18-55 and U18-60 a row under it, then the M-Bus under U18-60. A LAN with a switch through a switch, in a test.

- [x] **E333. A set listed on its block: columns as wide as what's in them.** *Built: PR 403.* *Tweak. E329, DE-119. Raised and ruled 12 Dec 2026, on build 0.8.204. **For the fifteenth fix build.***

  **What's wrong.** *Your remarks:* the listed set is quite a nice solve and scales quite well, but it has too much width padding: compress it width-wise so it fits more. On 0.8.204 each column is 38 units, so 32 heat meters take three columns and most of a sheet's width, each address far from its tag.

  - **Each column is as wide as what's in it:** the tick box, the widest tag in the set, a small gap, the widest address. Nothing to set (no *Width* in Properties). *My call; ask for a Width if you want one.*
  - Twelve rows a column, as now. The block is as wide as its columns, and never narrower than it is today with no set listed.
  - Code to check: `drawRun` (`ROWS`, `CW`) in `symbols.ts`.

  **To look at once built.** KS-01 sheet 20's heat meters, then the set grown to 32 (about three columns in the block's usual width).

- [x] **E334. *Characters and fields*: a window of its own, a click to copy.** *Built: PR 405.* *Tweak. E306, E176. Raised and ruled 12 Dec 2026, on build 0.8.204. **For the fifteenth fix build.** Replaces E306's picker.*

  **What's wrong.** *Your remarks:* the *+* next to labels isn't formatted correctly; its drop-down doesn't reach past the Properties window, so it's hard to work with; and no symbols are seen in it, only the entries for short codes. A global helper window would come in handy, with a left click to copy, so symbols, short codes and so on can all go to the clipboard with one click. On 0.8.204 the picker opens inside the window it's in and is cut off there, and its *Characters* come after every field, below the cut.

  - **A window, *Characters and fields*,** on the one window handler (it moves, minimises and tiles like the others). Two tabs, ***Characters*** and ***Fields***, and a search box over them. Fields grouped (*Project*, *Sheet*, *Revision*, *Plant*, *Networks*, *Supplies*), each plant's folded.
  - **A left click copies** what's clicked to the clipboard: a character, or a field's short code (`{plant:…tag}`…). A toast says what was copied (*Copied Ω*). It's pasted with Ctrl+V into any box that takes it. It no longer types into the box the caret was in.
  - **Where the browser won't let a page copy** (Ferrule reached over plain http from another PC, not on `localhost`): no copying by click and nothing that pretends to. Each item shows its text in a read-only box instead, and a click selects it whole, for Ctrl+C; a line at the window's top says so. *Ruled 12 Dec 2026, from your question: hide the copy where it can't work, a text to highlight and copy as the fallback.* Told apart by whether the browser offers the clipboard to the page (`isSecureContext`), not by the address.
  - **Its button** is on the editor's top bar, after Fit, Split and Colour check (in Design, where those aren't, after Undo and Redo), in every workbench: an icon button, the name on hover. *Ruled: as pictured.*
  - **The *+* beside a box** opens the same window, as a small icon button like the bar's. The pop-up goes.
  - It remembers its tab while it's open; what's open isn't kept between sessions (as every window).
  - Code to check: `FieldInput.svelte` (the pop-up to go), the top bar in `EditorView.svelte`, the window handler.

  **To look at once built.** Light and dark: the button on Draft's, Layout's, Annotate's, Simulate's and Design's bars; the window's two tabs; a click and the toast; Ctrl+V into a label, an Annotate text and a project detail.

- [x] **E335. More short codes and characters.** *Built: PR 404.* *Tweak. E306, E176. Raised and ruled 12 Dec 2026 ("all the short code ideas, and see how they work"). **For the fifteenth fix build.***

  **What's wrong.** *Your remark:* let me know if you think of any other short code uses we could add. Today there are the project's details, *Sheet count* (`{sheets}`), *Latest revision* (`{rev}`) and each plant's tag and description.

  - **This sheet's number,** `{sheet}`, to go with `{sheets}`. Where there's no sheet (a project detail), it stays as typed.
  - **The latest revision's date, by and description.**
  - **A plant's places:** every sheet and column it's on (*U1-29 (2-25)*), as every view of a plant lists them (v0.6 E28, `placesText`). They follow a renumber, as a typed reference never does.
  - **A plant's device:** its maker and model.
  - **A plant's network and address:** *Bus 1 · unit 12*.
  - **A network's line:** its name, protocol and settings (*Bus 1 · Modbus RTU · 19200 8E1*).
  - **A supply's tag and voltage:** a supply's conductor, its name, voltage and tag as its rails carry them (*24DC · 24 V DC (4)*).
  - **Characters:** Δ, ≤, ≥, ≈, →, ×, ½ added to the drafting characters (those the drawing font lacks fall back to another font, as E306's).
  - Each shows what it gives now in the window (E334) and resolves on the sheet and in the PDF as the others do. A code whose plant, network or supply is gone stays as typed.
  - No "today's date" code: a drawing would change each time it's printed.
  - Code to check: `resolveFields`, `fieldChoices` and `DRAFTING_CHARACTERS` in `fields.ts` (`{sheet}` needs the sheet it's drawn on).

  **To look at once built.** KS-01: a note using each code, on two sheets; renumber and see the places follow. The new characters on a sheet and in the PDF.

- [x] **E336. CP-01's meters as sets.** *Built: PR 406.* *Tweak. E295, E329, E333. Raised and ruled 12 Dec 2026, on build 0.8.204 ("let's rebuild CP-01 networks to match the new features, so we can test how it reads"). **For the fifteenth fix build.***

  **What's wrong.** *Your remarks:* there's no way to show a set's items individually other than what was done on CP-01, which is to create the plant, and that's what we're trying to avoid. On 0.8.204 CP-01's *Meters bus* is eight plant items (HM-01 to HM-04, EM-01 to EM-04), comms only, with no terminals, so the bus has no port.

  - CP-01's *Meters bus* becomes **two sets: four heat meters and four electricity meters,** *Named* with today's tags and ticked *List each on its block*. Their *Networked Devices* block goes on a sheet, wired from the controller's COM B, which gives the bus its port.
  - The eight plant items go, and with them their lines in Equipment, Check and the bill of materials.
  - The *AHU fans bus* stays as it is: its fans and wheel are plant with IO points.
  - Its benchmark doc and tests follow.

  **To look at once built.** CP-01: the meters' block listed on its sheet, the network diagram's two stacked boxes on the meters bus, no meter in Equipment.

- [x] **E337. A *Networked Devices* block: *List each* and *Columns*, in its Properties.** *Built: PR 407.* *Tweak. E333, E329. Raised and ruled 12 Dec 2026, during the fifteenth fix build. **For the fifteenth fix build,** last before the build. Turns round E333's "nothing to set", and where E329 put *List each on its block* (on the set, in the Network view).*

  **What's wrong.** *Your remarks:* add a setting to configure the column count for a set: nine elements over, say, three columns, instead of all in one column that goes twelve down. Columns should be configured on the drafting properties rather than in Network; and showing each on the block is a visual setting too, so it's more consistent for it to be in Properties in Draft. *And:* how does listing work on a network of several sets, like the VAVs' two?

  - **Picking a *Networked Devices* block in Draft, its Properties have a row a set on it,** by its tags (*VAV-S-001 to VAV-S-006*): a tick, ***List each***, and, while that's ticked, ***Columns***: empty for **Auto** (twelve down, then a new column, as E329 and E333 have it), or 1 to 6. Both are the block's, kept with it on the sheet.
  - *List each on its block* goes from the set and the Network view (E329's tick): what a set is, its tags, addresses and Named or Counted, stays there.
  - Given *Columns*, the set is split that many ways, each column filled top to bottom in order: nine over three is three rows each. A column can then run past twelve rows (forty over two is twenty each): what's asked for is what's drawn. Each column stays as wide as what's in it (E333), the block as wide as its widest set.
  - **A block of several sets:** each is listed on its own, and given its *Columns* on its own; a listed one is its heading and its rows, an unlisted one its line, in the network's order, the network's line last. Past eight sets, *and n more sets* as now.
  - The network diagram is unchanged by it. A set drops its *listed* (a change to the file: `FORMAT_VERSION` moves on).
  - KS-01: the heat meters' block lists them (as now); the VAV block lists its six controllers over two columns, the four room sensors left as one line.
  - Code to check: `drawRun` in `symbols.ts`, `blockParts` in `runs.ts`, `NetSet.listed` in `model.ts`, the block's Properties in `Props.svelte`, the set's fields in `NetworkView.svelte`.

  **To look at once built.** KS-01 sheet 20 in Draft: pick the VAV block, its two rows in Properties, the controllers in two columns, the sensors one line; the heat meters at Auto, then *Columns* 3 (two rows, then one). The Network view's set with no *List each on its block*.

- [x] **E338. A controller's digital outputs: relay or transistor, and what each can switch.** *Built: PR 430.* *Feature. E107, E164. Raised and ruled 12 Dec 2026, after build 0.8.211. **For the next fix build.** Turns round R33 (loads and ratings are Simulate's alone) for a controller's digital outputs: Check warns of one over its limit, as R34 did for fused terminals.*

  **What's wanted.** *Your remarks:* digital outputs on controllers are of two types, transistor or relay (coil based); you'd pick which for the digital outputs, and the most current a digital output can switch. Simulate already watches what an output feeds, so it can check that what a digital output switches is under what the controller can switch; and Check can warn where a lot is switched through a digital output, so the drafter knows to change over to a relay: the digital output switches the relay's coil, and the relay switches the equipment.

  - **Set when the terminals are generated** (ruled 12 Dec 2026): the digital-output generator (*Generate*, a module's pattern) takes the outputs' **Type**, *Relay* or *Transistor*, and their **Max current**, amps a channel, and gives them to every output it makes. **Each output can then be overridden on its own**, as a generated terminal's other settings are now. Unset, nothing is judged.
  - **On its device too, as R46 has it** (*from the sweep*): a module's device can hold its outputs' *Type* and *Max current*; where it does, the device's govern and the module's boxes read *From its device*. Where it holds none, or the module has no device, what's set at Generate and on the output stands, as ruled. E340's capabilities are the device's alone, as ruled.
  - **Simulate** reads the load a live digital output feeds (a coil's, a lamp's, a plant's draw, from their devices, as the Power tab does) against its *Max current*, and shows one over it as a fault, as a protective device over its rating is (E107).
  - **Check** warns where a digital output's load, worked out from the drawing and the devices, is over its *Max current*, naming the channel, what it feeds and the two figures, and saying to switch it through a relay (an interposing relay's coil on the output, its contact switching the load). Under it, nothing; where a load has no draw set, nothing is said for it (as Simulate's *no draw set*).
  - **A *Transistor* output switches DC only** (ruled 12 Dec 2026): Check warns where one switches an AC load.
  - Still open, decided in keeping and noted in the plan's §6 unless ruled: whether a load is judged by its running current only or by an inrush too; and whether a relay output's *Max current* is per channel only or also for a common shared by several.
  - Code to check: the generator, `generateModule` (`controllers.ts`) and `ModulePattern` (`modules.ts`); a module type's channels in `modules.ts` (`do`); a pin's own settings (`PinInfo`); a device's electrics in `devices.ts` (`ratedA`, `takes`), Simulate's loads and figures (`supplyLoads`, the Power tab, `simpanel.ts`), Check's supply-load findings (`checks.ts`), the Devices window and the device's Properties.

  **To look at once built.** CP-01: a DO-8 given *Relay*, 2 A; an interposing relay's coil on a channel (quiet), then a load drawn straight on one over 2 A (Check warns; Simulate's fault when it's on). A transistor output switching 230 V AC.

- [x] **E339. A controller module's 24 V out: what it can give.** *Built: PR 430.* *Feature. E338, E107. Raised and ruled 12 Dec 2026, after build 0.8.211. **For the next fix build.** Turns round R33 for a module's 24 V out, as E338 does for its digital outputs.*

  **What's wanted.** *Your remark:* a limit on 24 V outputs, where a module has 24 V terminals to feed field devices. On 0.8.211 a module's power output feeds its loads with no limit of its own.

  - A module's power output terminals (a 24 V out for sensors and actuators) take a **Max current**, amps, set with the rest of what the generator makes and overridable on each, as E338's outputs are.
  - Its device can hold it, as E338's are (R46).
  - **Simulate** reads what's live on it against that, as E338's outputs are read, a fault where it's over; **Check** warns where the loads wired to it, from their devices, come to more, naming the terminal, the total and its limit, and saying to feed them from the panel's own 24 V instead. A load with no draw set says nothing for itself.
  - Code to check: a module's power output points (`supply-out`), the generator (`generateModule`), Simulate's loads (`supplyLoads`), Check's supply-load findings.

  **To look at once built.** CP-01: a UI module's 24 V out given 0.2 A, three transmitters on it under it, then a fourth over it.

- [x] **E340. Universal channels: what each can be, ticked.** *Built: PR 429.* *Feature. E338. Raised and ruled 12 Dec 2026, after build 0.8.211. **For the next fix build.***

  **What's wanted.** *Your remarks:* tick boxes for the capabilities a universal port supports, so one that can't do 4–20 mA isn't ticked for it, which limits what the point on it can be. Then (ruled the same day): set up on the device, not on the module itself, data driven; with nothing set on the device, the module can do everything, and it's only restricted by its device. On 0.8.211 a universal channel takes any input or output.

  - **On the module's device** (a controller module's model, in the Devices window and the device's Properties; nothing on the module itself): a tick box a capability for its universal channels, **Digital input**, **Digital output**, **Analogue input** with its signals (*0–10 V*, *4–20 mA*, *NTC 10k* and the rest the analogue forms list), **Analogue output** (*0–10 V*, *4–20 mA*); for all its universal channels, or by channel where the device's channels differ. **Nothing set, or no device: the channel takes everything, as now.** Every module that's that device follows it.
  - **It limits what goes on it:** a point whose type or signal the channel doesn't tick isn't offered it in allocation, Suggest passes it by, and *no channel* says why (*UI-16 IO3 doesn't take 4–20 mA*). A point already on a channel that's then unticked for it stays, and Check says so.
  - Code to check: universal channels (`uio` in `modules.ts`), a module device's pins (`ProjectDevice`, its module type and pins, `devices.ts`), the Devices window and `DeviceProps.svelte`, `channelsFor` and `noChannelReason` (`design.ts`), Suggest, a point's signals (`signalsFor`).

  **To look at once built.** CP-01's UI-16's device: its universal channels without *Digital output*, IO9 without *4–20 mA*; a 4–20 mA point not offered IO9, and *no channel* saying why; the device's ticks cleared, every channel offered again.

- [x] **E341. Analogue wiring checks: a sensor's kind, its loop supply, its reference.** *Built: PR 429.* *Feature. E338, E340, v0.6 E11, E41. Raised and ruled 12 Dec 2026, after build 0.8.211, from a research sweep into analogue signals (in `..\v0.9.0 Notes\analogue-signals.md`). **For the next fix build** (ruled: these needn't wait for v0.9).*

  **What's wanted.** *Your remarks:* live analogue values are out of scope (the FAT tests real signals; Ferrule stays panel-building software); nothing that needs the field wiring (a loop's length, cable resistance); the half-wave transformer check dropped as uncommon. The panel-wiring checks go in, the loop check above all: *on a panel, an analogue sensor was taken to be a 2-wire passive sensor when it was a 3-wire active one, and it had no loop supply.* On 0.8.211 Check compares two ends' signal types only (`signalChecks`), and Simulate has an analogue signal there or not, with no values (both stay so).

  - **A sensor's kind.** A plant's analogue output point (what an AI reads) says what it is: ***Passive*** (a resistance the input excites: NTC, PT1000), ***Active voltage*** (0–10 V, powered), ***Active current*** (4–20 mA, powered on its own supply), or ***Loop-powered*** (2-wire 4–20 mA, powered by the loop). Unset, nothing is judged. Where its signal says it already (NTC 10k: passive), it's offered first, not forced.
  - **What a channel does with it,** on the module's device (as E340's capabilities are; nothing set, it takes everything): whether an AI excites a passive sensor, reads a driven voltage or current, and whether it powers a 4–20 mA loop.
  - **Check: the loop supply** (the case above). An *Active* sensor whose *Supply* terminal reaches no supply, or a *Loop-powered* one whose loop reaches no 24 V (from the channel, where its device powers the loop, or a supply wired into the loop): a warning naming the sensor and saying what's missing (*B3-36 is an active 0–10 V sensor; its Supply isn't wired to a supply*). Read from the conductors as they're worked out now.
  - **Check: kind against channel.** A passive sensor on an AI that doesn't excite one, or a driven sensor on one set for a passive sensor: a warning, as `signalChecks` says a signal type mismatch.
  - **Check: the reference.** An analogue signal (an AO to a plant's analogue input, or a plant's analogue output to an AI) whose *Return*, or with none its plant common, doesn't reach the controller's channel common or 0 V: a warning that the signal has no reference.
  - Simulate unchanged: an analogue signal is there or it isn't. No new finding beyond these (R39).
  - Not in this entry: a screen on an analogue cable (E342); an AO's limit against the inputs on it (fan-out), ruled out for now (12 Dec 2026): it comes into measuring current, and an AO rarely drives more than one device.
  - Code to check: a point's forms and roles (`model.ts`, `points.ts`: `pinWithRole`, `signalPins`), a module device's channels (`devices.ts`), `signalChecks` and the conductors it reads (`checks.ts`, `conductors.ts`), Simulate's analogue handling (`sim.ts`, unchanged).

  **To look at once built.** KS-01, a sheet of cases: a 3-wire active 0–10 V sensor with its Supply unwired (warned), then wired from the rails (quiet); a 2-wire 4–20 mA loop-powered transmitter on an AI that doesn't power the loop and no supply in its loop (warned); a PT1000 on an AI set for a driven signal (warned); an AO to a valve with its Return to nowhere (warned).

- [x] **E342. Analogue signals leaving the panel: screened, the screen on a boundary terminal.** *Built: PR 431.* *Feature. E341, CK-6. Raised and ruled 12 Dec 2026, after build 0.8.211, from the analogue sweep. **For the next fix build.***

  **What's wanted.** *Your remark:* screens on analogue cables, a good one; there should be boundary terminals connected to screens, so Check could say so. On 0.8.211 a cable screen (dashed, over the cores it crosses, its drain an end at either side) is drawn by hand, and Check says only that one isn't connected (CK-6).

  - **Check: an analogue signal leaving the panel unscreened.** An analogue signal (E341's: an AO to a plant's analogue input, or a plant's analogue output to an AI) whose cores go out through boundary terminals into the field with no cable screen across them: a warning naming the point and the terminals (*B3-36's signal leaves on X3:3-21, 3-22 with no screen*).
  - **Check: a screen not on a boundary terminal.** A cable screen across field cores whose drain isn't wired to a terminal on the panel boundary (a screen or earth terminal in the strip): a warning naming the screen, as its drain should land in the strip, not straight on the earth bar or on nothing. A screen with neither end wired stays CK-6's.
  - Digital signals and power cores aren't judged: only E341's analogue signals. No new finding beyond these (R39).
  - Code to check: the cable screen part (`symbols.ts`, its `E1`/`E2` ends) and which cores it crosses (Schedules' cables), boundary terminals (`pg.boundaryY`, a terminal's field side), CK-6 in `checks.ts`, E341's analogue signals.

  **To look at once built.** KS-01, E341's sheet: a 0–10 V sensor out through X-terminals with no screen (warned); screened, its drain to a screen terminal in the strip (quiet); the drain straight to the earth bar (warned). CP-01's screened fan cables stay quiet.

- [x] **E343. A plant's places code gives its tag and places together.** *Built: PR 420.* *Tweak. E335. Raised and ruled 12 Dec 2026, on build 0.8.211 (its QA's calls). **For the next fix build.***

  **What's wanted.** *Your ruling:* one code that does the whole thing is more consistent; there are many places you'd want the whole of it. On 0.8.211 `{plant:…places}` gives the places alone (*18-60*, *2-25, 4-10*), so a tag line takes two codes and brackets typed by hand.

  - `{plant:<id>.places}` gives the plant's tag with its places after it in brackets, as a view's tag line prints them (v0.6 E28): *U18-60 (18-60)*, *B1-30 (2-25, 3-40)*. Its name in *Characters and fields*: *places* stays, what it gives now shown beside it.
  - It follows a renumber, and a plant gone leaves it as typed, as now.
  - Code to check: `plantField` in `fields.ts`, `placesText` in `symbols.ts`; KS-01 sheet 27's note.

  **To look at once built.** KS-01 sheet 27: *GATEWAY U18-60 (18-60)* from the one code.

- [x] **E344. CP-01's meters sheet after the controller's modules.** *Built: PR 408.* *Tweak. E336. Raised and ruled 12 Dec 2026, on build 0.8.211 (its QA's calls: "this is just an example improvement; go ahead and do it"). Built on its own after the fifteenth fix build, as E72 was after the second.*

  **What's wrong.** On 0.8.211 E336's *Meters bus* sheet is CP-01's last (37), after the DO-8s, far from the controller sheet (23) whose COM B goes out to it.

  - The *Meters bus* sheet goes straight after *Controller: modules* (24), as sheet 25; the DI, UI, AO and DO sheets follow it, one on.
  - Nothing else of it changes; its link ends say the new sheet, and sheet 23's note says *on the Meters bus sheet* in place of *on the last sheet*.
  - Code to check: `cp01.ts`, the meters sheet's `addPage` (after `mapSheet`); its benchmark doc and tests.

  **To look at once built.** CP-01: sheet 25 *Meters bus*; sheet 23's COM B link ends say 25-…; 37 sheets as before.

- [x] **E345. A listed set's block: *Rows* in place of *Columns*.** *Built: PR 420.* *Tweak. E337, E333. Raised and ruled 12 Dec 2026, on build 0.8.211 (its QA's calls). **For the next fix build.** Turns round E337's *Columns*: rows are the driving figure.*

  **What's wanted.** *Your rulings:* max rows defaults to 12; for 20 devices you could have 5 rows and 4 columns. Then: it makes more sense if only the row count is set, and the columns are automatic: rows are the driving metric. On 0.8.211 a listed set has *Columns* (1 to 6, Auto empty) and its rows follow from it.

  - Beside each listed set in the block's Properties (E337): ***Rows***, empty for **12** (as now), or any whole number from 1. ***Columns* goes.**
  - The set fills that many rows a column, top to bottom, and takes as many columns as it needs (20 at 5 rows: 4 columns; 9 at 3: 3).
  - Each column still as wide as what's in it (E333); the block as wide as its widest set.
  - Code to check: `blockListing` and `setBlockListing` (`runs.ts`, the `list` param: rows in place of columns), `perCol` in `drawRun` (`symbols.ts`), the block's Properties (`Props.svelte`); KS-01's VAV block (at 3 rows in place of 2 columns).

  **To look at once built.** KS-01 sheet 20: the VAV controllers at 3 rows (two columns); a scratch set of 20 at 5 rows (four columns); Rows cleared, twelve down again.

- [x] **E346. A point's set-up: a drill-down in its fly-out, and three buttons on its row.** *Built: PR 435.* *Tweak. E321, E320, R49, E338 to E341. Raised and ruled 12 Dec 2026, after build 0.8.211, with the mock-ups (*Ferrule mock-ups: points UI*, a design canvas). **For the next fix build.***

  **What's wrong.** *Your remarks:* the points UI is a bit hard to get along with and isn't very transparent to the user. Not plain words: the technical terms ruled before stay. The presentation and the drilling down to the option needed must be well established and simple: in the fly-out, with no other prompts or windows, each answer narrowing the options that follow and getting you closer to the setup needed. On 0.8.211 the point's panel (DE-19, E321) has *Form* as one drop-down of eleven, each a sentence cut off at the box's edge; three lines explaining it under it; *Signal*, *Goes to* and *Channel* drop-downs apart from the wired line; the terminals' roles as drop-downs; and interlocks and expectations below, in the same narrow panel.

  - **Set up, step by step, in the point's fly-out** (the panel of E321): **Group** (*From the plant*, *To the plant*, *Power*, *Other*) → **Form** (only that group's) → **Signal** (only its form's list, grouped *Voltage*, *Current*, *Resistance*) → **Sensor** (E341, an analogue output only) → **Goes to** (*Channel*, *Channel, via relay*, *Panel only*) → **Channel** (only free channels that take it: its type, its signal, the channel's capabilities from its device, E340, and its sensor, E341) → **Terminals** (each terminal's role, from its form's roles) → **In Simulate** (an output's *Clicked* or *Follows*). A step that doesn't apply isn't shown (a Power point has no Signal, Goes to or Channel).
  - **One step open at a time.** An answer folds to one line, its name and what's set, with *Change*; the next opens with only the options that fit what's above it, as buttons and chips in the fly-out: no drop-down, pop-up or other window. A step with one option left is set by itself and shown answered (a resistance signal sets *Sensor* to *Passive*). *Change* on a line reopens it; what's below it that no longer fits is cleared and its step reopens. Free channels that don't take it are folded under the list, each with why (*no 0–10 V*, *no active sensor*).
  - **Its head:** the point's name and plant, the set-up so far as one line of what's set (*Analogue output · 0–10 V · Active voltage → A24-25 AI2*), and how many steps are set (*6 of 8 set*). Check's findings on the point are in the fly-out by the step they're about.
  - **Three sections, as tabs at the fly-out's head:** *Set up*, *Expectations*, *Interlocks* (E347), each with its dot, so you move between them without closing it.
  - **On each point's row in the points table, three icon buttons** (the name on hover, as the top bar's): *Set up*, *Expectations* and *Interlocks*, each opening the fly-out on its section, the open one outlined in the accent. *Interlocks* is on every point but *Comms* and *Through* (a blank there).
  - **A dot on each, as Check's badge, smaller:** on *Set up*, amber with the steps still to set (none once it's set up); on *Expectations* and *Interlocks*, how many the point has, **blue**, turning **red** where Check has an error on one (CK-25) and **amber** where it warns (CK-59), as R36 has it; grey with none. Hovering says what Check found.
  - The same fly-out in Controller for a plant point picked from Unallocated; a module's channel keeps its own panel, with E338's and E340's settings.
  - Names: the ruled ones (R40): forms, groups, *Goes to*'s, roles; the steps' names are this entry's.
  - Code to check: `DesignProps.svelte` (the point's part), `PointPanel.svelte`, `PointTerminals.svelte`, `ChannelSelect`, the points table in `PlantPage.svelte`, `ControllerView.svelte`; `POINT_FORMS`, `FORM_GROUPS`, `GOES_TO`, `signalsFor`, `channelsFor`, `noChannelReason`; Check's findings by point (`checks.ts`).

  **To look at once built.** CP-01: a new point set up from Group to In Simulate without a drop-down; a resistance signal skipping Sensor; Change on Form clearing what no longer fits; the points table's three buttons and their dots, red on an interlock naming a part not drawn, amber on an expectation naming a point on no sheet; light and dark.

- [x] **E347. Interlocks and expectations, built step by step in the fly-out.** *Built: PR 436.* *Tweak. E346, v0.6 E16, v0.4.x T1, E172. Raised and ruled 12 Dec 2026, after build 0.8.211, with the mock-ups. **For the next fix build**, with E346.*

  **What's wanted.** *Your remark:* improve the interlock and expectations workflow to follow the same progressive format. On 0.8.211 an interlock is a card (*Enable never on while* [searchable list] [on/off], *+ Condition*, *all of* / *any of*) and an expectation another (*… should be* [on/off] *when* [list] [state], *+ and/or…*, *Note*), both under the point's settings.

  - **In the fly-out's *Interlocks* and *Expectations* sections** (E346), each existing one is one line as it reads (*Never on while AHU-01-DMP-01 Open is off*), with *Change* and ✕, and Check's finding on it under it.
  - **A new one is built a step at a time, as Set up is:**
    - **Interlock:** **Condition**: what (a search and chips, grouped *Points*, *Coils*, *Contacts*, *Push buttons* and the rest: only what can be on or off, never this point, never one already in it) → **Its state** (its kind's words: *energised* / *de-energised*, *closed* / *open*, *on* / *off*) → **Another?** (*Done*, *+ all of*, *+ any of*; a second's join set once for all).
    - **Expectation:** **Kind** (narrowed by the point: *Should be … when* on an input, *Never both* on an output; with one, set by itself) → **Should be** (*on* / *off*, for *Should be*) → **When**: what → **Its state** → **Another?** (*Done*, *+ and*, *+ or*) → **Note** (why; optional).
  - Each answer folds to a line with *Change*; *As it reads* under the steps shows the sentence as it's built. *Done* folds the whole to its line.
  - What an interlock and an expectation are, and how Simulate judges them, are unchanged; only how they're made and shown.
  - Code to check: `DesignProps.svelte` (interlocks and expectations), `Conditions.svelte`, `ExpectationCard.svelte`, `ThingPicker`, `interlocks.ts` (`updateInterlock`, `describeInterlock`), `points.ts` (`things`, a thing's on and off words), CK-25 and CK-59.

  **To look at once built.** CP-01: AHU-01-SF Enable, a new interlock on K12-5's coil, *de-energised*, then *+ any of*; a new expectation on an input (Kind set by itself) and on an output (*Never both*); an existing one's *Change*; light and dark.

- [x] **E348. Design, one way: a list, a page and its fly-out on every view; colour that carries meaning.** *Built: PRs 432, 433, 434.* *Tweak. E346, E347, E265, E263, E292, E320, E338, E340, R36, R40. Turns round E265 (Parts a tab of Equipment); rewords R49 and R12. Raised and ruled 12 Dec 2026, after build 0.8.211, with the mock-ups (*Ferrule mock-ups: points UI and Design*, a design canvas). **For the next fix build**, with E346 and E347.*

  **What's wrong.** *Your remarks:* bring all of Design into a consistent and manageable approach, in line with the fly-out concepts (E346, E347). On 0.8.211 each view is laid out its own way: Network a picture and a column of settings, Equipment a list and a page with a fly-out over it, Controller a column and a grid of module cards, and the rest windows (Check, To draw…, Schedules, Devices…, Templates…, Import points…, Expectations…). The second bar mixes the view tabs, six buttons that open windows and the view's own buttons tacked on the end, so it changes from view to view. The point's fly-out covers the table's Signal, Type and Channel. Parts puts a device drop-down on every row. Controller's PSU and Host cards fill whole cells, mostly blank. Unallocated keeps a full column at 0. On the plant page eleven drop-downs are cut short, and the points table repeats the plant's own tag and description on every row.

  - **Four views:** *Equipment*, *Parts*, *Controller*, *Network*. *Parts* becomes a view of its own: Equipment's *Plant* / *Parts* tabs (E265) go.
  - **Each view is the same three columns:** a list, the picked thing's page, and its fly-out. Where the window is wide enough for all three (about 1460 px: the list, a page of 720, the fly-out), the fly-out makes the page narrower and never covers it, so a row's columns stay in sight while it's set up. In a narrower window it lies over the page's right, shadowed, the list still in sight (ruled 12 Dec 2026: the smallest screen it's used on is a 14-inch 1920 × 1080 laptop at 100%).
  - **The bar:** the four views on the left; *Check* (with Check's dot: its errors and warnings, coloured by the worst) and *Schedules* on the right; nothing else.
  - **Each action lives with what it acts on:**
    - *+ New plant*, *+ New device*, *+ Module* and *+ Network* go in their list's head; *Suggest…* in Controller's list.
    - A thing's own buttons go in its page head as icon buttons: *Set up*, *Terminals*, and *···* for *Duplicate*, *Save as template* and *Delete*.
    - *Place as sheet* and *Export PDF* go in Network's page head.
  - **The windows go** but *Schedules* (a report across Design and Draft):
    - *Templates…* and *Import points…* are *New plant*'s first step, *Start from*: *Blank*, *A template*, *Import points* (its file, then which column is which, a step each) or *A copy* of a plant picked in the list.
    - *Devices…* is the *Parts* view.
    - *To draw…* is a filter chip on the plant list.
    - *Expectations…* is the fly-out's *Expectations* tab (E346).
    - *Check* opens in the fly-out's place on any view. Its levels are filter chips (*Errors* tinted red, *Warnings* amber), and each finding carries its level as a pill. *Show* picks the thing and opens its fly-out on the step the finding is about, the finding beside it; *Back* returns to Check.
  - **Everything is set up as a point is (E346):** one step open at a time, an answered step folded to a line with *Change*, options narrowed by what's above, set by itself when one is left, Check's finding by its step. This covers:
    - **a plant** (*New plant* and *Set up*): *Start from*, *Device*, *Tag* (prefix and letters, the number the next free, shown free), *System* (set by the prefix), *Connects by*, *Protocol*, *Network*, *Mark*, *Power*, *Information*. The page fills in as it's answered; *Done* adds it to the list, picked.
    - **a part's device**, for one part or all those picked: *Kind*, then what that kind says (for a relay: *Coil*, *Contacts*, at least what the parts use), then *Device*, from the library's that fit, or *+ New device*. What isn't offered is shown with why.
    - **a module and a channel** (E338, E340): *Output*, *Max current*, *Point*; an override of the module's is marked on the channel's row.
    - **a network:** *Protocol*, *Kind*, *Port*, *Baud rate*, *Parity and stop bits*, *Addresses*, *Return leg*; its *Devices* and *Sets* as tabs.
  - **Lists:**
    - **Equipment:** systems as groups; each plant's tag on one line, its description under it, and under that a badge for each of its points' types, from the controller's side (*DI*, *DO*, *AI*, *AO*, *UIO* blue; *PWR*, *COMMS* grey). Solid goes to a channel, dashed is panel only, *×2* for two alike; hover names them.
    - **Parts:** each row says its device as text, with no drop-down; ticking parts shows *n picked · Set device · Like these · Clear* in the list's head.
    - **Controller:** the modules in rail order with how full each is; *Unallocated* is one row until something's in it.
    - **Network:** its networks, then its network equipment.
    - Every list carries Check's dot on a thing Check flags and a *Check* filter chip (and Equipment's *To draw* and *Unallocated*).
  - **Pages:**
    - The head is the thing's tag, a line under it saying what it is with its few numbers (*3 points*; *relay, 2 A · 7 of 8 used*; *0 of 3 addressed*), and its icon buttons.
    - Under the head are its sections as cards (*Points*, *Terminals*, *Its contacts*, *Channels*, *Devices on it*), each with a ? that says what it is on hover, in place of the grey sentences.
    - Tables don't repeat the page's own tag.
    - A plant's *Terminals* stays folded at its page's foot (E320; ruled 12 Dec 2026: they're set once): its line shows its count, its terminals' names, and Check's dot where Check flags one. A terminal's role is set in its point's *Terminals* step (E346).
    - Controller's page keeps the module strip on top; under it is one module, with its channels as a table, as a plant's points are.
    - Network's page is the picture, then *Devices on it*, each row with its address.
  - **Colour and icons** (after a reference the user liked, held back):
    - Colour only carries meaning: green done or OK, blue a count or a link, amber and red Check's (R36). Nothing tinted to decorate, and no summary tiles.
    - Every colour is a palette name (E260), so each theme has it: green `good`, blue `accent` and `picked`, amber `warn`, red `error`, grey `raised` and `text-2`; nothing new is added to the palette.
    - Icon tiles only on heads: the page, its cards, the fly-out. Each is `accent` on `picked`; the icon says what kind it is. Check's takes its worst finding's colour. (The mock-ups' purple for Controller isn't used: `violet` already means an analogue output or a timing.)
    - Tables stay plain: pills only for a status (*confirmed* green, a network blue, *Panel only* and *spare* grey, an override amber), and no tinted rows but the picked one.
    - Steps are numbered: a green tick answered, a blue number open, grey to come.
    - Choices that need a line each are cards with an icon (channels with their module and whether free; *Start from*'s four); short ones stay chips.
    - Notes are tinted banners with an icon: blue to say, amber and red for Check.
    - **Where the information is a colour, the colour is shown** (ruled 13 Dec 2026: the name is the explicit information, the swatch the evidence; nobody reads text to find a colour). Wherever the interface names a wire's or a conductor's colour, in a box, a list's entries or a line of text, it reads as its name with its swatch beside it (*Red* ●; a stripe as a two-colour swatch; green-yellow as its two halves): `ColourSelect` everywhere it's used (a wire's colour in Properties, *Auto · Red* ● with what Auto gives; a conductor's in Supplies, E350), the conductor picker on a block or a rail (each conductor with its swatch), the wire list and Schedules on screen, and a supply's or conductor's line in *Characters and fields*. A list that can't show a swatch in its entries becomes Ferrule's own. Prints, PDFs and the drawing keep the codes (*Bn*, *Rd*): a print may be black and white. The swatch's colours are the wire colours' own, the same in every theme, with an edge so black and white read on either ground.
  - **Rules it rewords** (*from the sweep*; each struck through and rewritten in `rules.md` in the PR that builds it):
    - **R49** (*Design is edited in place and has no Properties column*) stands in its first words and is reworded after them: a picked thing's settings are its page and its fly-out, on every view; the fly-out is beside the page where there's room and over it where there isn't; a module's and a channel's are set as a point's are, not in a strip under the rail. Draft and Layout keep Properties.
    - **R12** (*reads nothing from the library until the Devices window is open*): the Devices window is the *Parts* view, so the library is read when *Parts*' *Library* is opened, or a *Device* step offers the library's, and never as a project opens.
    - **R15** stands: Design's templates are still a list of their own. With the *Templates…* window gone, a template is renamed and deleted where it's picked, in *Start from*'s *A template*.
    - **R19** stands (*Suggest…* only proposes), and **R21** (a ? that says what a card is on hover is a hint, nothing opened).
  - **The Needs line stays;** a spare of 0 is grey, not green.
  - **Names:** the ruled ones (R40); *Start from*, *Like these* and the steps' names are this entry's.
  - **Code to check:** `DesignView.svelte` and the Design bar; `PlantList.svelte`, `PlantPage.svelte`, `DesignProps.svelte`, `PointPanel.svelte`; `DevicesView.svelte`, `DevicesWindow.svelte` (where the library is read), `PartPage.svelte`; `ControllerView.svelte`, `ControllerProps.svelte`; `NetworkView.svelte`; `ChecksDialog.svelte`, `ToDrawView.svelte`, `DesignTemplatesDialog.svelte`, `ImportPointsDialog.svelte`, `ExpectationsDialog.svelte`, `SchedulesDialog.svelte`; `NeedsLine.svelte`; `ColourSelect.svelte`, `wirecolours.ts` (`WIRE_COLOURS`), the conductor pickers in `Props.svelte`.

  **To look at once built.** CP-01 at 1920×1080 and in a window of 1280 wide, in each theme: each view's three columns with a fly-out open, the row's columns in sight at 1920 and the fly-out over the page at 1280; the bar the same on every view; a new plant from a template, and from Import points; three coils given a device together; DO3 set to transistor on a module of relays, its row and Check's banner; a network's baud set; Check opened from Controller, *Show* on an error landing on its step; the plant list's type badges, solid and dashed.

- [x] **E349. A module picked in Controller takes Equipment's pick, and opens there as plant.** *Built: PR 412.* *Fix. `PlantPage.svelte` (`plant` from `designPick`, line 23), `DesignView.svelte`, `ChecksDialog.svelte` (*Show*, line 97), `editor.svelte.ts` (`showDevice`, which already sends a module to Controller), `design.ts` (`setPlantDesign`, `updateDesignPoint`, `deleteDesignPoint`), E265, E292. Raised 12 Dec 2026, on build 0.8.211 (a screenshot of KS-01); widened 13 Dec 2026 (your remark: having a module picked overrode the picked plant). **For the next fix build.***

  **What's wrong.** Design keeps one pick across its views. With a plant picked in Equipment, pick a module in Controller (KS-01: A5-6A, *Digital inputs*), then click *Equipment*: the plant you had is gone, and its page opens the module as though it were plant. Its eight channels show as points, *dry input* → DO with no channel; above them are a plant's settings (Device *None yet*, Prefix *Other…*, Connects by, Mark, Power), with *Duplicate ×n…*, *Save as template…* and *Delete*. The plant list shows nothing picked, since modules aren't in it. It isn't only shown: what's changed there is written to the module, a channel's form or the module itself (*Delete*). Check's *Show* goes the same way: it always opens Equipment's plant, even for a finding on a module.

  - **Each view keeps its own pick:** going back to Equipment finds the plant (and point) it had, and its row picked in the list; going back to Controller finds the module (or channel) it had. Picking in one view never changes another's, but where a view is sent to on purpose with something picked (*Go to plant*, *Go to module*, Check's *Show*, *To draw…*'s *Show*), it takes that.
  - Equipment's page shows plant only: a module is never opened there.
  - **A module can't be edited as plant by any route** (your remark, 13 Dec 2026: it isn't valid to edit A5-6A through Equipment's interface). The ops that are plant's alone refuse a module, as `addDesignPoint` already does (*A module's points are its channels: change them in the controller*): `setPlantDesign` (its device, prefix, system, connects by, mark, power), `updateDesignPoint` (a point's form, signal, goes to), `deleteDesignPoint`, and *Duplicate ×n…* and *Save as template…* from Equipment. What Controller edits a module with is left as it is.
  - Check's *Show* on a finding about a module opens Controller with it picked, as *Go to module* and `showDevice` do.
  - Tests: each of those ops refuses a module, with the same message; a plant picked in Equipment, a module in Controller, back to Equipment finds the plant, back to Controller the module; *Show* on a module's finding lands on Controller.
  - E348's four views keep their own picks the same way (Parts its part or parts picked, Network its network).

  **To look at once built.** KS-01: T14-6 picked in Equipment, A5-6A in Controller, then *Equipment*: T14-6 still picked, its page open; back to *Controller*: A5-6A still picked.

- [x] **E350. The Supplies window: its layout fixed, and set out as Design is.** *Built: PR 437.* *Tweak, with fixes. Draft. `SuppliesDialog.svelte`, `ColourSelect.svelte`, `Modal.svelte`; v0.6 E29, E49, v0.7 E33, v0.8 E102, E123, E149, E232, E348, R36, R40. Raised and ruled 13 Dec 2026, on build 0.8.204, with the mock-ups (*Supplies, in the same style*, on the design canvas). **For the next fix build.***

  **What's wrong.** *Your remarks:* the layout on Supplies needs fixing, and the window's config and visual style could better match the rest of the design. It stays a window, opened from Draft. On 0.8.211, KS-01 at 1920 wide:
  - *Size*'s box runs into *Sheets*: its hint and the sheet numbers overlap (*mm²1, 7, 9, 14*), on every row of every supply.
  - *Colour*'s two boxes are cut short: the core reads *Bn b…*, the stripe *N*.
  - The columns are spread unevenly: *Name* and *Tag* wide, a gap under *Mark with name*, *Colour* and *Size* crammed at the right.
  - A switched line's ✕ floats under *Sheets*.
  - The voltage band floats beside *System*, under it in one supply and beside it in another.
  - Two grey paragraphs open the window, and *+ New supply* is one row of boxes at its foot, their hints cut short (*Voltag…*).

  - **Inside the window, a list and a page** (E348's, without a fly-out):
    - **The list:** *Built in*: *E*, Earth, no voltage and no load, with a lock (nothing to set up); then *Supplies*: each its name, a dot of each conductor's colour, and its voltage and system under it. *+ New supply* is in its head.
    - **The page,** for the supply picked: its head is its name, a line saying what it is (*AC control: +V, 0V · 24 V · extra-low voltage: rails drawn light*, and for three phase the volts between lines and to neutral), and icon buttons: *Set up* (its name, system and voltage, inline) and *···* for *Delete supply*. Under it, *Conductors* as a card with a ? saying what a conductor is (in place of the two paragraphs), and *+ Switched line* in the card's head.
    - The table's columns are fixed and fit what's in them: *Role*, *Name*, *Tag*, *Mark with name*, *Colour* (the core with its swatch and full name, and the stripe beside it), *Size*, *Sheets* (as text), and the ✕ for a switched line on its own row.
    - A switched line sits under the line it's switched from, and what switches it is a pill under it: green *Switched by S1-43 LAMP TEST, from the drawing*; amber where it's wired straight, or nothing on the drawing switches it (R36).
  - **New supply is a short form, not steps** (ruled 13 Dec 2026: everything needed to start one, the rest set inline as normal): *+ New supply* opens a card at the top of the list with its *Name*, *System*, and the system's usual voltages as chips (*Other…* for any), saying which conductors come with it and their next free tags, then *Add* and *Cancel*. *Add* puts it in the list, picked, its conductors ready to set.
  - Colour, tiles, pills and banners as E348 has them: palette names only.
  - What a supply is, and what changing its system does to its conductors (the question when one goes), are unchanged.
  - Names: the ruled ones; *Built in* is this entry's.

  **To look at once built.** KS-01's Supplies at 1920 × 1080 and in a 1280-wide window, in each theme: every column readable, Controls' switched line LT with its pill, a new 230 V single-phase supply added and picked, Three phase's head line.

- [x] **E351. A device's *Takes* and *Gives*: AC or DC picked before the voltage is lost.** *Built: PR 413.* *Fix. `DeviceProps.svelte` (*Takes*, line 170; *Gives*, line 186; `setTakes`, `setGives`), E101, E114. Raised 13 Dec 2026, on build 0.8.204 (a screenshot). **For the next fix build.***

  **What's wrong.** On a device with no voltage yet, pick *V AC* beside *Takes*, then type 230: the box still reads *V AC*, but under it is *Pick AC, DC or Either: until then it isn't checked.* Picking *V –* and then *V AC* again clears it. The pick is only kept once there's a voltage (`dev.takes && setTakes(…)`): made first, it's dropped, though the box goes on showing it; the voltage is then saved with no kind. *Gives* is written the same way and does the same.

  - The pick made first is kept: typing the voltage saves it with the kind the box shows. Either order gives the same result, for *Takes* and for *Gives*.
  - The box never shows a kind that isn't held: with the voltage cleared, it goes back to *V –*.
  - A test for each: the kind, then the voltage; the voltage, then the kind; the voltage cleared.

  **To look at once built.** A new device: *V AC* then 230 beside *Takes*, no amber line; the same for *Gives* on a power supply.

- [ ] **E361. A list open in Properties doesn't close on a click in the window's blank space.** *Fix. Interface. `Props.svelte` (a selector's *Pole* lists, `symbols.ts` line 502), `Dockable.svelte`, `FloatBox.svelte` (only its bar takes the pointer). Raised 13 Dec 2026, on build 0.8.204 (a screenshot: *Pole 1*'s list open, *NO, closed in I* and the rest). **For the next fix build.***

  **What's wrong.** *Your remark:* clicking in blank space on the Properties window doesn't close this dropdown. The list is the browser's own, which closes on a click anywhere else; here it stays open. Nothing found in the code that takes the click: to be made to fail first, in the browser the user runs (to ask), and parked with what was tried if it can't be.

  - A click anywhere outside an open list closes it, in Properties docked and floating, and in every other panel and window; Esc closes it too.
  - Looked for with it: whether the same holds for the other lists in Properties, or only a selector's poles. (E363, built after it, takes the *Pole* lists away: the fix is the lists' in general, and its test is on one that stays.)

  **To look at once built.** A selector's *Pole 1* list opened, a click on the window's blank space: closed, nothing picked.

- [x] **E372. A label plate's tag is generated, not typed.** *Built: PR 424.* *Fix. Layout. The label plate's *Tag* in Properties, `plateNo`, `plateTags`; E4, E23, R3. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remark:* label plate tags can be edited? Aren't they supposed to be auto incremented and unique? *Tag* is a box that can be typed in.

  - A plate's tag (LP1, LP2…) is shown, not edited: the next free number when it's made, kept for its life, never given again in the project (R3).
  - Check reports two plates with one tag, should a file ever hold them.

  **To look at once built.** A plate's Properties: its tag read-only; a plate deleted and another made, the old number not reused.

- [x] **E373. Text that won't fit a plate or a legend wraps at a space, and says so where it still won't; never left blank without a word.** *Built: PR 424.* *Fix. Layout. The plate's and the legend's text fit (v0.8 round one, E35: no text where it won't fit), `ga.ts`; E4, E23. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remarks:* my legends have no text? Plate text not updating: ah, it's because the text wouldn't fit on the plate without a new line. If the text won't fit, automatically split it on a space or give a warning that it won't fit. A lamp's legend (*BUS ENERGISED*) and a plate's text are drawn blank where a line is wider than the plate, and nothing says why.

  - A line too wide for its plate is wrapped at its spaces to fit, by itself; a line break typed by hand is kept.
  - Where it still won't fit (a word too long, or too many lines for the height), it's drawn as far as it goes at the height set, in the warning colour on screen, and Properties says *Too big for the plate: n mm wide, the plate has m* with what would fit (a smaller height, a wider plate).
  - Check reports each plate and legend whose text doesn't fit; the plates' export lists it.
  - A test: no plate or legend with text is ever drawn with none.

  **To look at once built.** A 30 mm legend with *BUS ENERGISED*: on two lines; one long word at 5 mm: drawn, amber, and its line in Properties and Check.

- [x] **E374. A label plate's text heights change what's drawn.** *Built: PR 424.* *Fix. Layout. *Engraved text height* and *Second line* in the plate's Properties (`textMm`, `text2Mm`), the plate's drawing in `ga.ts`; E4. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remark:* text height options for label plates don't visually do anything. On `ATS-01`, a plate set to 1 mm and 4.5 mm is listed so in the export's table, and drawn as it was.

  - The plate is drawn with its lines at the heights set, to scale, on the layout, in a detail and in the export.
  - To be made to fail first; if it's the fit (E373) drawing it at another height, that's said in Properties.

  **To look at once built.** A plate's first line at 3, 5 and 8 mm, and its second at half that: each drawn so.

- [x] **E375. A part's legend can read differently from its label.** *Built: PR 424.* *Tweak. Layout and Drawing. A lamp's, push button's and selector's legend on the door, taken from its *Label*; E23, E184. Turns round R13 in part (a door device's text is its part's label and nothing else): its *Legend* where one is typed. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wanted.** *Your remark:* we need to be able to change the label that prints for a lamp on the legend plate. I need the label to read POS2 SUPPLY AVAILABLE on the draft so I can tell which lamp is which, but on the GA it's on a label plate titled POSITION 2 SUPPLY, so I want the legend for the lamp to read just AVAILABLE.

  - A part that has a legend has *Legend* in Properties, under *Label*: empty, the legend is its label, as now; typed, the legend reads that, on the door, in a detail and in the plates' export.
  - The schematic, the schedules and the cross-references keep the label.
  - R13 is reworded with it: a door device's text is its part's *Legend*, or its label where that's empty, and nothing else; still no tag beside it.

  **To look at once built.** A lamp labelled *POS2 SUPPLY AVAILABLE* with the legend *AVAILABLE*: the sheet reads the first, the door the second.

- [x] **E376. A detail made on an item follows it.** *Built: PR 424.* *Fix. Layout. The Detail tool clicked on an item (`gaItems` of kind *detail*), `frameView`; E4, E95. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remark:* a detail box that was created by clicking directly onto a label plate doesn't size along with the label plate when its size changes.

  - A detail made by clicking an item is that item's: it keeps its margin round it as the item moves or changes size, and its frame on the details sheet follows.
  - Dragged or sized by hand, it's its own again.
  - It's the item's, as a part's label is its part's: R31 (nothing moves by itself) is about things apart, and stands.

  **To look at once built.** A plate with its detail, made wider: the detail and its frame wider with it.

- [x] **E377. A device with its own face plate: drawn by its face and its cut-out, and no legend made for it.** *Built: PR 425.* *Tweak. Layout and Design. A device's *w*, *h* and *cutout*, the selector's drawing on a door (`ga.ts`), `platesToMake`; E23, E114. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remarks:* I've added a switch, but the product already has a label plate: no need to add the one on the GA to the labels export. The cut-out is only 30 mm, but the label plate built into the product is 64 × 64; I've set the device to 64 × 64 and the cut-out to 30, and it hasn't made the selector smaller for its cut-out against the 64 × 64 back plate. A cam switch with a 64 mm square face is drawn as a knob 64 mm across; its legend (*S1-61 legend*, 80.4 × 80.4, adhesive) is in the plates to make.

  - A door device is drawn by two sizes: its **face** (its width and height: the plate or bezel seen on the door) and its **cut-out** (the hole): the operator, lens or knob at the cut-out's size, centred on the face.
  - A device has *Has its own legend plate*. Ticked: its positions and name are drawn on its face, nothing is added round it, and no plate is made for it in the export.
  - The drilling and the cut-outs' schedule use the cut-out, as now.

  **To look at once built.** A 64 × 64 selector with a 30 mm cut-out, its own plate ticked: a 30 mm knob on a 64 mm face, POS1, OFF and POS2 on the face, and no legend for it in the export.

- [x] **E378. How a device is mounted: on a DIN rail or not; turned with an upright rail; and which way is up.** *Built: PR 425.* *Tweak. Layout and Design. A device's size, `Place parts…`, a rail's `upright`; E114, E296. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wanted.** *Your remarks:* some GA items are DIN rail mounted, some aren't: we need a way to account for this on devices. All heights for devices are based on a horizontal DIN rail; if a rail is turned vertical, the device would need to translate its dimensions to match. Devices could probably do with an up arrow to indicate orientation.

  - A device has *Mounting*: *DIN rail*, *Backplate* (screwed down) or *Door*. Place parts offers a rail's places to DIN rail devices only; a backplate device goes where it's put, clear of rails and trunking; a door device on a door.
  - *From the sweep (R6, one place for each thing):* a lamp, push button, selector or door handle is a door device by its part, as now (`doorDevicePart`); on its device *Mounting* reads *Door* and isn't set. *Door* is picked only for a device of another kind that goes on a door. Empty, a device is placed as today (R9).
  - A device's width is along its rail and its height across it. On an upright rail it's drawn turned a quarter, its sizes changed over, its name reading up the rail.
  - Each device on a layout has a small arrow at its top edge, the way up it's fitted; turned with it. On screen, and on the build pack's pages (E383). *From the sweep:* a layout's own print doesn't gain it, and there's no tick for it (R22: one drawing, and print asks nothing).
  - Check: a DIN rail device on no rail, a backplate device over one.

  **To look at once built.** KS-01's backplate: relays on an upright rail, turned; a transformer screwed to the plate; each one's arrow.

- [x] **E379. A DIN rail and a trunking are pulled from either end.** *Built: PR 426.* *Tweak. Layout. The rail's and trunking's size handle. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remark:* enable pulling DIN rail and trunking from both ends. One end has a handle; to lengthen the other, it's moved and then stretched.

  - A handle at each end; pulling one leaves the other where it is. What's on a rail stays where it is on the plate.

  **To look at once built.** A rail with parts on it lengthened from its left end: the parts not moved.

- [x] **E380. A tiled Place parts stays when another tile is clicked.** *Built: PR 420.* *Fix. Interface. `tiles.ts`, `Tiles.svelte`, the Place parts window as a tile. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wrong.** *Your remark:* if I tile the Place parts window from a GA, then click onto the draft tile, the Place parts tile closes. This is undesirable: I want to switch from one tile to the other and still have the tiled Place parts.

  - A tiled Place parts stays until it's closed. With a sheet that isn't a layout in front, it stays, greyed, saying *Pick a layout to place on*, and comes back to life on the layout's tile.

  **To look at once built.** A layout, a schematic and Place parts tiled: clicking between the two sheets, Place parts still there.

- [x] **E381. A layout shows names in place of tags, by a toggle.** *Built: PR 426.* *Tweak. Layout. The layout's toolbar (beside *Guides* and colour), a device's text on a layout. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wanted.** *Your remark:* labels in the GA need a toggle, like the colour toggle, so when I'm building I can see the human readable name for each component; then I can switch it back to the tags for printing. On `ATS-01` the names were typed onto each device by hand (*Grid Iso*, *POS1 PRI MCB*).

  - *Names* on a layout's bar: on, each device reads its part's label (or its legend, E375; its tag where it has neither); off, its tag, as now.
  - It's how the screen shows it, as colour is, and kept with the project. **Print and PDF are with tags, always** (your words: switch it back to the tags for printing; here there's nothing to switch back). *From the sweep:* the draft's *Print with names* tick is dropped: R22 has one drawing, and print asks nothing.
  - A door device is as now, on or off: its text is its legend or label already (R13, E375).
  - Text typed on a device by hand is kept, and shown either way.

  **To look at once built.** A backplate with *Names* on and off; printed with tags from either.

- [x] **E382. A cut list: every rail and trunking, its length, and how many.** *Built: PR 427.* *Feature. Layout. Schedules, `gaItems` of kind *rail* and *trunking*; E296. Raised 13 Dec 2026, on build 0.8.204 (your ATS drawing, `ATS-01`, never in the repo). **For the next fix build.***

  **What's wanted.** *Your remark:* dimensions are great, but you also need cut to length parts: 6 × DIN rail of 300 mm, trunking of this size, and so on. (The rest of that remark, drawings in build order for the builder, is in v0.9's ideas, with Verify's fit-out.)

  - Schedules gains *Cut list*: DIN rail and trunking grouped by section (35 mm rail; trunking by its width and depth) and length: how many of each, and the total length of each section. Each piece numbered, its number shown on the layout by a tick.
  - Earth bars and anything else cut to length come in as they're made.
  - It's a sheet that can be placed, and exports with the schedules.

  **To look at once built.** KS-01's backplate: its cut list; two rails of one length counted together.

- [x] **E383. A build pack: a PDF that walks the builder through the panel, a stage a page.** *Built: PR 428.* *Feature. Layout. The layouts' `gaItems`, the cut list (E382), a device's *Mounting* (E378), the dimension tool, `pdf.ts` and the print page (as the plates' and the network's exports, E371). Raised 13 Dec 2026 and brought into v0.8 by your ruling of 14 Dec 2026 (it was in v0.9's ideas, with Verify's fit-out: it doesn't rely on Verify, so get it in ahead, to test laying out a panel and exporting its build order). **For the next fix build**, after E378 and E382.*

  **What's wanted.** *Your remarks:* as I was building a layout I realised: how would you build it? When you draft the layout you could go through and put dimensions on everything; that's a lot of work, and it's very messy. Better a layout PDF that walks you through, step by step, how to build the Lego set that is the panel: 6 × DIN rail of 300 mm, trunking of this size, then a rough build order of where to place each thing, dimensions based off the backplate.

  - ***Export build pack…*** on a layout's bar, beside *Export label plates…*: one PDF for the panel, named with *build pack* after it.
  - **Its pages, in build order** (the entry's order, to judge in testing):
    1. **What's in the box:** the cut list (E382), each piece numbered, and the parts to fit, counted by device.
    2. **Trunking.**
    3. **DIN rails.**
    4. **What's screwed to the backplate** (*Mounting*: *Backplate*).
    5. **What clips to each rail,** in order along it, a rail at a time where there are many.
    6. **The door:** its cut-outs and drilling, then what's fitted to it.
    7. **Label plates and legends.**
    A stage with nothing in it has no page; a second backplate or door has its own.
  - **Each page shows the plate as it stands by then:** what's already fitted drawn light, what's fitted in this stage drawn heavy and numbered, with a short list under it: number, what it is (its tag and its name, both), its size or cut length.
  - **The dimensions are made, not drawn:** each thing new in the stage is dimensioned to its fixing edge from the backplate's left and top edges, or from something already fitted where that's nearer (a device from its rail's end; a rail from the trunking beside it). Dimensions drawn by hand on the layout aren't needed for it, and aren't shown on it unless ticked.
  - Parts on a rail are given in order with the gap before each, not each from the edge.
  - Nothing of it changes the layout sheets; it reads them. Verify's fit-out (v0.9) is to use the same stages.
  - KS-01 and CP-02 make one in the built exe at a build's end, each checked for its pages.

  **To look at once built.** CP-02's build pack: each page readable on its own on A4, no page crowded; a rail's parts in order with their gaps; the door's cut-outs. `ATS-01`'s kind laid out in a scratch project and built from it.

- [x] **E384. With terminal numbers hidden, every terminal has an id.** *Built: PR 438.* *Tweak. Drawing, Design. E352. A plant's *Hide terminal numbers* (`hideNumbers`, `ops.ts`), the plant view's terminals (`symbols.ts`), Check. Raised and ruled 14 Dec 2026 in chat, on build 0.8.231 (KS-01 sheet 29's METERS: COM1 and L bare, 3 in its box). **For this build**, last in Part C.*

  **What's wanted.** *Your remark:* if terminal numbers are hidden, require all terminals to have an ID assigned; a box beside bare ids isn't desirable aesthetically.

  - *Hide terminal numbers* can be ticked only once every terminal of the plant has an id; until then it's greyed, saying which have none.
  - A plant hidden with a terminal that has no id (from a file, or an id cleared after): Check warns, naming the plant and the terminals; its numbers stay drawn, in their boxes, until they all have ids, so a box and a bare id are never drawn side by side.
  - KS-01 sheet 29's METERS case: terminal 3 given an id.

  **To look at once built.** KS-01 sheet 29: METERS with every terminal bare; a plant with a terminal with no id, *Hide terminal numbers* greyed with why.

- [x] **E385. Every PDF export but the drawing set: a header of the set's details, no title block.** *Built: PR 439.* *Tweak. Output. E4, E311, E294, E383. The plates' print (`PlatesPrint.svelte`), the pack's (`PackPrint.svelte`), the network diagram's by itself (E294), `TitleBlock.svelte`. Turns round E311 (the plates' foot the set's title block strip). Raised and ruled 14 Dec 2026 in chat, on build 0.8.231, with a sketch. **For this build**, last in Part C.*

  **What's wanted.** *Your remarks:* remove the title block at each page's foot on these exports, the labels and the build guide; I meant to put snippets of valuable information from the title block into the header, not in the title block's layout. It takes too much space on the page.

  - Each page's head: its title at the left (*4. DIN rails*, *Label plates*), and at the right a small block of the set's details, one a line: *Project*, *Date exported*, *Panel*, *Client*, *Revision*. A detail left empty in the set leaves its line out.
  - No title block at the foot; the drawing and its list take the room.
  - Every PDF export that isn't the drawing set takes it: the label plates, the build pack and the network diagram by itself (*Any PDF export that isn't the schematic drawing can have the condensed version in the header only; we're only keeping the title block for the drawing package*, ruled 14 Dec 2026). The set's sheets, the network's placed as a sheet among them, keep the title block.

  **To look at once built.** KS-01's label plates PDF, build pack and network diagram PDF: each page's head with its details, no title block, more room for the drawing; the set's sheets as before.

- [x] **E386. The build pack as numbered steps: a few things a step, each placed by dimensions.** *Built: PR 440.* *Feature. Output. E383. `buildpack.ts`, `PackPrint.svelte`. Turns round E383's page a stage. Raised and ruled 14 Dec 2026 in chat, on build 0.8.231, with a step-by-step assembly manual sent as the idea (never in the repo).*

  **What's wanted.** *Your remarks:* there's no dimensions on the build guide; we'd need dimensions relative to other components, relative to the back of the build plate, corners of the door and so on, for locating build items in the right places. Happy for it to be one at a time, so that each drawing adds only a single or a few items.

  - **Steps, not stages:** the pack is numbered steps, one a page, in E383's build order (trunking, rails, what's screwed down, what clips to each rail, the door's cut-outs, then what's fitted to it, the plates). A step adds one thing, or a few alike side by side (the next terminals of one strip together, a row of breakers alike, the door's lamps of one row); E383's stage is the heading over its steps.
  - **Each step's box, at its top left: what to take for it,** each thing with its number, its tag and name, and its size or cut length (the cut-list piece by its number).
  - **The drawing:** the plate (or door) as it stands, what's fitted already grey, this step's things heavy, each **dimensioned by dimension lines with their figures (mm)**: trunking from the plate's left and top edges; a rail from the trunking over it (or the plate's top edge) and from the plate's left edge; a part on a rail from the one before it, the first from its rail's end; what's screwed down from the plate's edges or the nearest thing fitted; a door's cut-outs from the door's left and top edges to their centres; a plate from the edges it's near. Figures that would touch are pushed apart (E308).
  - *What's in the box* stays the first page.

  **To look at once built.** KS-01's and CP-02's build packs: each page one step, its box, its few things dimensioned and readable; following them in order builds the plate.

## Simulate and plant

- [ ] **E2. A power point both ways, and "fed from elsewhere".** *Missing. DE-12 onwards, SM-17. From point 47. Build 0.7.19. Ruled 30 Nov 2026.*

  **What's wrong.** A UPS's DC terminals take the power supply's 24 V in and give the battery's 24 V back out. Ferrule can draw it as mains passing through (*Through*, v0.7 E26), which keeps the wire numbers but drops when the supply does, or as a supply of its own (CP-02 in 0.7.19), which carries on but numbers afresh. Neither is both.

  Two general additions, nothing changed in how forms or terminals work today:

  - **A new point form, Power in/out:** a power point both ways. It's a load, like a *Power input*, whenever something else feeds its terminals, and a source, like a *Power output*, when its conditions say so. A supply's tag, a wire's colour and current carry through its terminals as through any conductor.
  - **A new condition, fed from elsewhere:** a point reads whether its own terminals are live from something other than itself. It reads only its own terminals, never another plant item: whatever feeds them has to be wired to them on the drawing. Worked out with the point's own output left out, and every other *Power in/out* point's (below), so it doesn't switch itself off and on.

  **A UPS is then drawn as the real unit is wired** (ruled 1 Dec 2026, after checking the simulation at 0.7.19; `mockups\power-in-out.png` and `mockups\ups-conductors.png`):

  - **One pair of DC terminals, in and out.** The power supply's 24 V comes in on them and the UPS's own supply goes out on them: a *Power in/out* point on the power supply's own conductor. There's no separate *DC in* and *DC out*: that isn't how the unit is wired in the panel. The wires keep the conductor's one number.
  - **The battery is plant of its own, wired to the UPS's battery terminals through an inline fuse.** The UPS's *Battery* point is a *Power input* that senses it. Nothing on the UPS is clicked: pulling the fuse in Simulate is the flat battery.
  - **The DC point follows *not fed from elsewhere* and *Battery on*.**
  - **A clicked output can start on:** a tick, *On at rest*, off unless set, on an output that's clicked (one that follows nothing). The battery's *Power output* has it ticked, so the battery is live until its fuse is pulled. Without it a clicked output starts off, as now.
  - ***Fed from elsewhere* leaves out every *Power in/out* point's output, not only its own:** it means fed by something that isn't itself a standby. It's a fix inside the simulation only, with nothing to draw or set. Without it two such points on one conductor switch each other off and on and never settle, and a standby generator beside a UPS never starts.
  - **Everything on the conductor stays up,** since a conductor is live or dead as a whole (DR-50): the same wire number past the UPS means the same conductor. That's how the real panel behaves with a UPS wired this way. **A UPS with separate in and out, whose input side feeds other things** (CP-02's mains one: L feeds TX1 too) **stays as it's drawn today,** a supply of its own on its own conductor with its own numbers: its input side has to be able to die. E2 doesn't change it. **And it's the design's intention as well** (the user, 1 Dec 2026, of a 230 V UPS with a plug in and a plug out, inline with the supply): the feed out of a UPS isn't named or numbered as L. It's a kind of switched supply, so it's UL, a conductor of its own, with L coming in from the isolator.

  The same pieces draw a standby generator that starts when the mains aren't feeding its bus, a backup power supply, or a second inverter that takes over when the first drops.

  **For whoever builds it.** The fed-from-elsewhere state is worked out in `pass` (`sim.ts`: the live supplies less the left-out ones, across the point's terminals) and kept like a load's, since a condition's state reads only the simulation's state. The point is a load for its plant's draw while fed (SM-20) and a source while it feeds (SM-21), and it's never a short with what feeds it (the same-distribution test in `pass`). *On at rest* is the `initial` of the output's toggle (`compile`).

  **To look at once built.** A 24 V DC UPS and its battery on a power supply's 24 V: with the supply off the 24 V stays up from the battery on the same wire numbers, and pulling the battery's fuse drops it. It's tried in a test project the user builds once there's a build (ruled 1 Dec 2026): no example gains a DC UPS. CP-02's own UPS is left as it is, its leads in and out being plug-in connections.

- [x] **E22. A coil can be flagged by hand in Simulate.** *Built: PR 232.* *Missing. SM-1, SM-5, SM-11. Raised 1 Dec 2026, decisive. Build 0.7.19. Ruled 1 Dec 2026. Moved from round two into the third fix build, ruled 3 Dec 2026.*

  **What's wrong.** *Your remark:* in a real panel a relay can be flagged by hand (its test flag pushed over) to prove what its contacts do, without its coil being powered. Simulate has no way to do that: a coil only pulls in when its circuit energises it (SM-5), and only switches, buttons, selectors, isolators, breakers, fuses and plant outputs can be clicked (SM-1 to SM-4).

  - **Clicking a coil in Simulate flags it:** its contacts go over as if it had pulled in, on every sheet, and stay over until it's clicked again. A coil is outlined in orange as other operable things are.
  - **A flagged coil is drawn as flagged, not as energised:** a small flag mark on it, and it doesn't turn red unless its circuit is also live. Flagging moves the contacts; it puts no voltage on the coil.
  - It's listed as flagged under *Coils and lamps* in the floating panel, and *Reset* clears every flag.
  - A flag only holds a coil in. It can't hold one out against its circuit.
  - **A timer can be flagged too, both ways** (point 82, ruled 1 Dec 2026). Many real timer relays have no flag, but Simulate is for testing, so it does more than the panel can:
    - **Click:** flagged as if it were energised. It runs its function and its time (SM-6), its contacts going over when they would; *Next timer* jumps to it as usual.
    - **Shift+click:** flagged at once, its contacts over now, the time skipped. (As Shift+click latches a push button, SM-2.)
    - A click on a flagged timer clears it, whichever way it was flagged. The flag mark shows which: running its time, or over at once.

  **For whoever builds it.** `toggle` and `hold` in the simulation's core, which today take switches and plant outputs; a coil's state would be *energised or flagged*. Expectations are judged as they are now, on what the contacts do. *From the sweep, 3 Dec 2026:* keep *flagged* apart from *energised* in the state, not as one flag: Simulate's current (`currentFlow`) adds a coil's load when it's energised, and a flagged coil carries none, so it shows no dashes and draws nothing (SM-20). SM-1 is also rewritten by E80: one rewrite naming both.

  **To look at once built.** CP-01's fan control sheet: flag the run relay with the supply off, and its contacts on the other sheets go over while the coil stays unlit.

## Design

- [x] **E10. Fill down passes over a master.** *Built: PR 196.* *Fix. DE-59 onwards. From point 61. Build 0.7.19. Ruled 30 Nov 2026.*

  **What's wrong.** *Your remark:* filling unit ids down a network gives an error when every row is picked and the first is a *master*: "Type the first one's, then fill down". It only works once the master is unpicked, which isn't transparent. See `qa_pics\Screenshot 2026-11-30 205120.jpg`.

  - *Fill down* passes over any picked row that takes no address (a Modbus RTU bus's master, whose cell reads *master*). It counts on from the first picked row that does.
  - The message is given only when that first row is empty.

  **For whoever builds it.** `fillDown` (`src/core/addresses.ts`) takes the first picked row's value. Leave out the rows the address table already leaves out (`m.host && masterHasNone`, as `asked` is worked out) before taking `rows[0]`.

- [x] **E14. A library device keeps pictures only, made small.** *Built: PR 196.* *Tweak. LA-35. From point 66. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** A device in the shared library holds datasheets (PDF) and pictures, added with *Add files…* (LA-35). Weighed up: nothing in Ferrule reads, checks or exports a datasheet, the handover pack leaves them out (E6), and the maker's site always has the current one. A picture does earn its place: it's optional, and it tells at a glance what a part is, and two parts with like names apart. Today either is kept as uploaded, up to 25 MB, in the library's folder for the device.

  - **Datasheets go.** *Add files…* takes pictures only (*Add pictures…*); a PDF is refused with the reason.
  - **A picture is made small when it's added:** scaled down so its longer side is at most 1024 px (never up), and stored as WebP. A picture already in the library stays as it is.
  - **The datasheet code goes with it** (ruled 1 Dec 2026): there's no backwards support before release, so nothing is kept for datasheets. A device's files are pictures, with no type to tell them apart, and a library entry that lists a PDF is read without it. The PDF file itself is left where it is in the library's folder, not deleted: it's the user's file.

  **For whoever builds it.** `src/server/devices.ts` (`FILE_RE`, `FILE_TYPES`, `MAX_FILE`, `type: "datasheet" | "picture"` in `DeviceFile` and `parseDeviceFile`, `src/core/devices.ts`; the words *datasheets and pictures* in messages, comments and LA-35) and *Add files…* in `DeviceProps.svelte`. The server has no image library, so scale and encode in the browser (a canvas, `toBlob("image/webp")`), falling back to JPEG where WebP can't be written. The files are in the library's folder, not the project file (a project's copy of a device, LA-36, carries no files), so this keeps the library small, not the project.

  **To look at once built.** A large phone photo added to a device: its size on disk before and after, and how it reads in the Properties.

## Interface

- [x] **E11. Help goes, for now.** *Built: PR 196.* *Tweak. WN-1, WN-18, WN-25, CK-65. From point 62. Build 0.7.19. Ruled 30 Nov 2026.*

  **What's wrong.** *Your remark:* the Help window can be tiled, when it should just act like a pop-up. It's also greatly out of date (it still describes the old way of placing, the old R and Flip rules, and docking). Remove it for now, and consider improving it before re-implementing it.

  - The help button and its window go.
  - Statements that name Help are rewritten. CK-65's sentence stays in the Check window and the README.
  - **It isn't brought back in v0.8** (point 62, ruled 1 Dec 2026): it was never used, because it didn't help. **Help stays outside the application** (ruled 1 Dec 2026): it's documentation, in the README on GitHub or the like, and never a window in Ferrule again.

  **For whoever builds it.** `HelpDialog.svelte`, its `"help"` dialog name and button in `EditorView.svelte`, and the `help` window store.

- [x] **E17. All the example projects on the project list.** *Built: PR 204.* *Tweak. ST-10. Raised 1 Dec 2026, decisive. Build 0.7.19. Ruled 1 Dec 2026.*

  **What's wrong.** *Your remark:* the project list offers only the CP-01 example. DB-01 and CP-02, drawn in v0.7's step 8, are only in the repo's scripts, so with each build there's no easy way to open them for smoke testing, QA and trying features.

  - **The example line offers each example:** *Add an example: CP-01, DB-01, CP-02*, each a link with a few words on what it is (an air handling unit's control panel with a BMS controller; a three-phase distribution board; a BMS control panel). Each adds a fresh copy to the list under its name (`DB-01.ferrule`…), and adding one that's already there is refused as a taken name is, as ST-10 has it.
  - A new version's example (ST-10) joins the line, rather than replacing one.
  - **Two more of the user's own are planned** (1 Dec 2026), for five in all: worked up during v0.7's QA round to show what Ferrule can do and give plenty to test. Like every example they're generic (no names, firms, parts or drawing numbers from a real job), and they come in as build scripts beside the others, so they're rebuilt with every change to the file format. Not built at 0.7.19: QA for this round uses CP-01. **How they come in** (the user, 1 Dec 2026): the user draws each and sends its `.ferrule` file, and it's written up as a build script from that, so the five go into every build. **They follow after round one and beyond** (ruled later the same day): they're drawn once drafting has little friction, in whichever build that is, and round one doesn't wait for them.

  **For whoever builds it.** `examples` in `src/server/main.ts` (today `{ "cp-01": … }`; DB-01 and CP-02 build as `scripts/build-db01.ts` and `scripts/build-cp02.ts` do) and `example()` in `Picker.svelte`, which posts to `/api/examples/cp-01` only; `/api/examples` already lists the names.

  **To look at once built.** The project list in the built exe: each example added and opened.

- [x] **E91. Snap guides while dragging, and Align keeps a group together on a label plate.** *Built: PR 252.* *Tweak. WN-27, LA-16. Raised and ruled 4 Dec 2026.*

  **What's wrong.** *Your remark:* centring two lamps, level with each other, on a label plate takes working out by hand. Align centres each thing picked on its own, so picking both lamps then the plate puts both lamps on the plate's centre, one on the other, and picking all three with a box does the same against their outline.

  - **Snap guides,** in Layout and Annotate, where things are placed freely: while a selection is dragged, its edges and centre lines snap to another item's edges and centre lines close by, with a thin guide drawn while they match. Draft keeps its grid.
  - **Align keeps a group together on a plate:** with two or more picked and a label plate clicked last, the rest move as one block, lined up with the plate by the block's outline, so two lamps level with each other centre on the plate as a pair and keep their gap.

  **For whoever builds it.** Read at 0.8.48. Align and distribute (WN-27) and the drag in `Canvas.svelte`. Nothing in the file.

  **To look at once built.** A door front: two lamps level and a plate. Drag the pair: a guide when their centre meets the plate's. Pick the lamps, then the plate, and *Align centre*: they move together, centred on it.

## Verify

*E6, Verify itself, moved to v0.9 (ruled 3 Dec 2026): its entry is under* Moved to v0.9 *below. E7 stays in round two.*

- [x] **E7. A serial number for the panel.** *Built: PR 279.* *Missing. PR-1, AN-4, ST-5, ST-25. From `test-workbench.md` §5 question 12 and points 58 and 67. Build 0.7.19. Ruled 30 Nov and 1 Dec 2026. **Brought into the seventh fix build, ruled 5 Dec 2026**, as E128's footer shares its line.*

  **What's wrong.** Nothing ties a record to the panel it was made for. One project is one panel (v0.7 E29), but a project has no number of its own to print on its forms or fix to the panel.

  - **Serial no.** is shown under *Project…* (PR-1), beside the other details, and can't be edited: it's part of the project, so the number on a record always leads back to the project file it came from.
  - **It's 10 digits, made once at random when the project is created,** and kept in the file. It isn't worked out from the file's contents, which change with every save. It's written as three, four and three digits with hyphens, for reading back: *482-1390-576*, wherever it's shown or printed (the field included).
  - **A copy is another project, so it gets a new one:** *Save as…*, *Duplicate…* and a project made from a template. *Rename…* keeps it.
  - **It's printed small on every printed sheet** (and every page of an exported PDF), in the bottom right-hand corner outside the title block, at 1.8 mm: *S/N 482-1390-576*. Anyone holding a sheet can match it to its project.
  - **It's a field like the other project details:** `{project:serialNo}` in any text (AN-4), so it can go on a label plate, printed and fixed in the panel (inside the door, say), and on a sheet's title block or cover if wanted.
  - **It's printed on all three forms of E6,** so a record can be matched to the panel built: when E6 is built, in v0.9. In v0.8 it's the field and the footer.
  - **A restored backup keeps it** (point 67, ruled 1 Dec 2026): *Restore…* (ST-25) brings back the same project from an earlier point in time, so its forms still match the plate in the door.

  **The picture.** `mockups\serial-number.png`, **ruled good 1 Dec 2026,** and E7 kept whole after a second look at whether it's wanted: it helps index a project, and it's the one identifier that can't be the same on two copies. The field sits under *Project…* after *Drawing ref.*, greyed. The footer is in the margin below the title block, right-aligned to the frame's edge: at 0.7.19 the title block runs the sheet's full width and ends about 10 mm above the paper's edge, so the number takes unused space and nothing on the sheet moves or changes size. It's nearer the paper's edge than anything else (about 6 mm). **Test printed 1 Dec 2026 from `mockups\serial-footer-test.pdf`: it prints whole, with plenty of room.**

  **The plate in the panel isn't made by Ferrule** (checked against 0.7.19 and ruled 1 Dec 2026): it's a label plate the drafter places, with the field typed in its text. Two things it needs, both in E23: a plate's text takes fields, and a plate can go inside the door or on the backplate.

  **For whoever builds it.** No two numbers need to be unique across the world, only unlikely to repeat in one shop: ten random digits (`crypto.getRandomValues`) are enough. A project made before this has none, and there's none to give one to: a 0.7.19 file doesn't open in 0.8 (below the lock, at the head of this list). The footer is drawn with the sheet's frame, so the print view, PDF export and DXF export (v0.7 E20) all carry it.

  **Goes with** E6 (in v0.9).

## Moved to v0.9

Kept whole here, with its rulings, until v0.9's list is made. Nothing of it is built in v0.8.

- [ ] **E6. Two stages of testing, each worked through in Ferrule and exported as its record, and a handover pack.** *Missing. SC-1. From point 51. Build 0.7.19. Ruled 30 Nov 2026. **Moved to v0.9, ruled 3 Dec 2026:** not built in v0.8.*

  **What's wrong.** v0.7's test sheets are printed blank and filled in by hand: nothing a builder or tester does is kept, and nothing comes back out as proof. A Test workbench is only worth having if it gives a panel shop the records that show the panel was checked and tested.

  A panel is checked and tested in two stages, by different people. Each is worked through in Ferrule, its results kept in the project, and exported as a PDF of its own; a third PDF gathers everything for handover. That is the point of the Test workbench.

  - **The workbench is called *Verify*** (ruled 1 Dec 2026), not *Test*: the forms' own word (design verification, routine verification), and it's what the person does, not Ferrule. It's used from the start of the build, not only at test: the wire check is ticked off as each wire goes in, so numbering is locked when the build starts. Its screen is `mockups\test-workbench-1.png`. In the interface the three are *QC*, *FAT* and *Handover*, and the buttons *Finalise QC…*, *Finalise FAT…* and *Handover pack…*; *form 1, 2, 3* is how these notes count them. **Everything about how it works is ruled in `test-workbench.md` §10, and that's what to build from:** the rows and their box (11, 15), the build order (10), partners and ferrules (12), the layout (13), a build's states, drafts and finalising (14), what the finalise prompts ask (21, with `mockups\finalise-qc.png` and `mockups\finalise-fat.png`), *Departures* on the screen, help on hover and the words *wrong* and *failed* (22), changing the drawing mid-build and N/A (15), readings and Test values (6, 7, 9), what sends a row back to redo (5, 8), and the wires it lists (16, with E19 to E21).
  - **Form 1, the builder's: QC and design verification.** Done once the panel is built and wired, by the builder, before it goes to test. The QC inspection (v0.7's *Inspection* and *Wire check*), and the design verification checklist for a small control assembly, following Annex C of the verification guide (`test-workbench.md` §8): each characteristic with the route taken and its evidence. One project is one panel, so it's done per panel. *Departures* (rulings 17 and 21), on a draft as on the record. Signature boxes for *Built by* and *Checked by (QC)*, their names typed when it's finalised (ruling 21).
  - **Form 2, the testers': the FAT.** Done by the testers; it doesn't wait for form 1. The routine verification checks, each by name, **without clearances and creepage** (ruled out 1 Dec 2026, `test-workbench.md` §10, ruling 20), so eight: degree of protection; protection against electric shock and the protective circuit's continuity; built-in components; internal circuits and connections; terminals for outside conductors; mechanical operation; dielectric properties; wiring, operational performance and function. Then v0.7's *Insulation and earth*, *Supplies*, *IO check* and *Functions*, the lamp test included, with the live checks ruling 20 adds (phase sequence, residual current devices, instruments). **The forms follow good practice and the user's references; they aren't a claim to IEC 61439-2, which the user isn't working to.** Each row starts blank (not tested) and is ticked when it passes or crossed when it fails, a cross marking it to revisit, or marked N/A; there's no snag list (`test-workbench.md` §10, rulings 3, 11 and 15). Then the instruments used, each with its type, make, model, serial number and next calibration date, typed each time it's finalised (ruling 21); signature boxes for *Tested by* and *Witnessed by*.
  - **Form 3, the handover pack.** One PDF of everything that went into building the panel: the drawing set (schematics and GAs) at the revision tested, the bill of materials, the schedules (terminals, cables, wire markers, IO and points, network), and forms 1 and 2 as recorded. **It doesn't hold the label plate export** (E4; ruled 1 Dec 2026): that's for building the panel, not for the client. **It holds no makers' datasheets or manuals** (ruled 1 Dec 2026): they'd make it far too large, and the bill of materials names every item's maker and part number, so a manual can be found from it. Nor does the device table get a datasheet link or a place to keep datasheets (point 66): links go stale, and stored PDFs would bloat the project file for nothing the pack uses. A device's *Notes* (LA-33) takes anything a user wants to keep with it.
  - **Signing is done outside Ferrule.** Ferrule has no user accounts, so the forms print their signature boxes blank, to sign on paper or in a PDF editor. Nothing is locked by a signature: form 2 can be started whether or not form 1 is finished.
  - **Each points to what was tested:** the drawing set's revision and its status (v0.7 E31), printed on each form.
  - **None claims conformity.** Each records the checks done and their results. Ferrule never says the panel complies with a standard, and no form is worded as a declaration of conformity. Each record's foot says so (ruling 21).

  **STOP, once results are kept in the file and the build's lock works, and before any form is built on them** (ruled 1 Dec 2026). Everything else in Verify stands on those two: the forms, finalising, new issues and the recheck rule. At the stop the examples are built, the smoke test is run, and the user checks there's still a working application before the build goes on. Carry this into the v0.8 plan's stops and into `CLAUDE.md` when they're written, with E19's. No stop is wanted after the label plates (E1, E4, E5, E23): they stand on little else.

  **Goes with** the Test workbench (`test-workbench.md`), whose questions are all ruled, in its §10.

## Looked at and left as they are

- **A motor's phase rotation.** *Looked at and left as it is. Raised and ruled 5 Dec 2026, with E124.*

  Whether L1, L2, L3 arrive at U, V, W in order or with two swapped isn't checked. A reversing starter swaps two phases on purpose, and which way a motor should turn isn't on the drawing: it's found at commissioning and put right by swapping two cores. A warning would fall on drawings that are right. E124 checks what's always wrong: a line missing, or two terminals on one line.

- ~~**E3. A panel switch as a part of its own.**~~ *Looked at and left as it is. From point 48. Build 0.7.19. Ruled 30 Nov 2026.*

  A panel thermostat is a contact with *Operated by* set (v0.7 E25). Since 0.7.19 it's on the GA and the bill of materials as a *Panel switch*, and Check doesn't ask for its coil. Asked whether it should also be its own part in the browser: the contact with its drop-down is how it should stay. Nothing to build.

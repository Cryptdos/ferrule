# Ferrule v0.6: the plan

The v0.6 sprint builds the list in `enhancements-v0.6.md`: 48 entries, E1 to E48, less E9 (replaced by E29). They were found testing builds 0.5.28 and 0.5.29 and ruled between 27 and 29 November 2026. This plan says what to read, the rules, and the order to build in. What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 rewrites it for v0.6.
2. `docs/enhancements-v0.6.md`: the list. Each entry has *What's wrong*, *The rule*, *For whoever builds it* (where it is in the code) and *To look at once built*. Every code name and specification ID in it was checked against `main` at 0.5.29 on 29 Nov 2026.
3. `docs/functional-specification.md`: what build 0.5.28 does, as numbered statements. 0.5.29 added only fixes.
4. The pictures in `docs/mockups/`, each named by the entry that uses it, read with that entry.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan. Where an entry and its picture disagree, the entry wins: the pictures are sketches.
- **Build each entry as ruled,** not as it could be improved. A better idea goes in §6 for the user, not into the build.
- **Struck-through entries aren't built** (E9). A *Looked at and decided against* list is never built.
- **One place for each thing.** A value set in two places, or a button doing what another does, is a fault in the step.
- **No backwards compatibility.** Every entry says *Nothing is owed to them* of existing drawings. A step that changes what a file holds moves `FORMAT_VERSION` on and rebuilds the examples.
- **The specification moves with the code,** in the same PR: each statement an entry changes is rewritten to say what the build now does, keeping its ID. A new behaviour gets a new ID at the end of its section.
- **Names in the interface** are the ones the entries give: *Supplies* (E29), the forms' names (E25), *terminals* not *pins* (E40), *Fuse* (E32), *Points schedule* (E45).

## 3. The order of work

Seven steps after step 0. The order puts what other entries build on first: the terminal spacing before ports, supplies before the checks and cables that read them, a point's roles before analogue simulation and signal checks.

| Step | Entries | What it is |
|---|---|---|
| 0 | | Set up: the list, this plan and the pictures into the repo; `CLAUDE.md` rewritten for v0.6 |
| 1 | E8, E10, E12, E21, E22, E32, E33, E34, E39, E40 | Small fixes and wording |
| 2 | E35, E37, E36, E38, E31, E42, E20, E23 | Windows, bars and settings |
| 3 | E1, E2, E5, E6, E7, E13, E26, E28, E46 | Drawing: spacing, parts, places |
| 4 | E3, E4, E47, E29 | Wire colours and supplies |
| 5 | E25, E27, E14, E24, E41, E15, E16 | Points and Design |
| 6 | E19, E11, E17, E18 | Simulate |
| 7 | E30, E43, E44, E45, E48 | Check and schedules |

## 4. Each step

**Step 0. Set up.**
- Copy into the repo: `enhancements.md` as `docs/enhancements-v0.6.md`; this plan as `docs/design-v0.6.md`; the pictures in `mockups\` that the list names, into `docs/mockups/`.
- Not into the repo: `qa.md`, `qa-closed.md`, `kickoff-v0.6.md`, `mockups\supply-by-others.svg` (dropped), and any copy named `…-1.svg` or `…-2.svg` (left from an earlier sync).
- Rewrite `CLAUDE.md` for v0.6: the plan and list above, the folder `C:\Temp\eCAD\v0.6.0-pre Notes\`, versions `0.6.<n>`, and the settled points of v0.5 that still hold. The two file names differ between the folder and the repo: `enhancements.md` there is `docs/enhancements-v0.6.md` here.
- The version moves to `0.6.0` in this PR.

**Step 1. Small fixes and wording.** Each is a few lines. E40 changes the word in the interface now; E27's own heading (*Terminals* in a point's Properties) arrives with E27 in step 5.

**Step 2. Windows, bars and settings.** E35 before E37: a window pulled out of a tile is handed to the drag that E35's guides read. E31 moves Check's findings out of its window into the editor, worked out after a pause; keep it cheap, as later steps add checks.

**Step 3. Drawing.** E1 first: it moves every plant and module view's terminals, and E2, E28, E46 and E48 sit on it. Look at E1's results on both fixtures before going on. E46 is drawing only: no wire, end or number changes.

**Step 4. Wire colours and supplies.** E3, then E4 (colour moves from the wire to each leg), then E47 (a stripe, held and drawn the same way), then E29. E29 is the largest entry: a supply becomes a container, the Distribution window becomes Supplies, blocks and rails pick a conductor, and the Incoming supply picks a supply. It moves the file format on. Every other entry that says *distribution* means a supply's conductor after E29.

**Step 5. Points and Design.** E25 (the forms' names), then E27 (each terminal of a point has a role, set by hand), then E14 (plant commons, which E27's *no Return* reads). E24 lets a host have channels. E41 makes *Signal* and *Protocol* lists and adds their checks; its lists are drafted in the entry: build them as drafted. E15 and E16 change how points are named and how expectations are edited.

**Step 6. Simulate.** E19 first: it takes Check logic and Prove out, and moves the one check that stays (an expectation naming a point that isn't drawn) into Check. Then E11 (analogue points as present or not, through E27's roles), E17 (current flow and the blue fill) and E18.

**Step 7. Check and schedules.** E30 reads E29's supplies: load against supply, source against what it feeds, supplies joined, and a return to another supply (on trial). E43 lists cables, split by band from E29. E48 adds ports (a terminal shown as a symbol) and the *Cable* box, whose cables join E43's list. E44 and E45 change Plant points and add the Points tab.

## 5. Built as ruled, to be judged in testing

These are ruled. Build them; the user will look at them in use.

- **E27:** *Generate*'s pattern gives each terminal id a role set once by hand, for every channel it makes.
- **E30:** *Return to another supply* is on trial: kept or dropped on what it reports.
- **E19:** the warning for an expectation naming a point that isn't drawn.
- **E43:** cables split by band.
- **E41:** the signal and protocol lists as drafted.

## 6. Changed during build

Judgement calls made while building, each with its step and PR.

### Step 0 (PR 147)

- **The specification is synced to the folder too** (asked at the start and ruled 29 Nov 2026): `functional-specification.md` sits beside `enhancements.md` in `v0.6.0-pre Notes` and is synced after each PR that changes it. Its header says so; revision 14, describing 0.5.28, stays in the v0.5 folder.
- **Nothing is crossed through ahead of its entry** (ruled the same day). A statement says what 0.5.28 did until the PR that builds its entry rewrites it; the list's unticked entries say what's still to change.
- **The Generic Fan Coil Unit's cases are rebuilt in tests and in scratch projects** outside the repo (ruled the same day). The BMS and LSP-01 examples change only where an entry forces it.
- **An entry is ticked in the PR that builds it,** once the PR's number is known, so `main` never holds a built entry unticked.
- **`CLAUDE.md` says a step ends with a notification and carries on,** as this sprint runs straight through; the stops for something costly, a contradiction or a CI failure stay.
- **The pictures:** the 19 the list names, the options it judged against included. `mockups\point-pins-options.svg` isn't named by any entry, so it stays in the folder.

### Step 1 (PR 148)

- **E21: Check's *Show* always goes to the item's own workbench;** other *Go to* links do too, except from Simulate, where a part or wire gone to from the Simulation panel stays in Simulate (it shows the schematic). Check is offered in Design, Draft and Layout, so *Show* is pressed from one of those.
- **E10: *ΔP* sits after *Battery* in the list,** before *Other*.
- **E40 reaches past Check and Properties:** the refusals when adding or editing a terminal, To draw's prompt for a point with none, the *Terminals* column in *IO points* and *Plant points*, and the Network view's hint say *terminal(s)* too. Two things stay: the descriptions of Claude's tools (they aren't the interface), and the name a generated point falls back to when it has no group or form (*Pins*), as a point's name is what's drawn and E40 leaves points as they are.
- **E22, E34: the Browser's tab is `.browser-tab`,** so the dark rule can name it without catching every tab in a window; the Browser and its tab lose their shadow in the dark interface rather than having it reversed.
- **E8: the white edge is a class on the edge line** (`.white`), 0.79 round a wire and 1.2 round a block or rail, where white is the main colour.

### Step 2, first PR (PR 149): docking and the bars

- **Step 2 is two PRs:** this one for docking and the bars (E35, E37, E36, E38), the next for Check's count, the paper, part keys and the project list (E31, E42, E20, E23).
- **E35: the guides are drawn by the editor view,** over everything, beside the shaded half they light, rather than inside each tile; they're 14 to 32 px square to fit a small tile. A dragged window now follows the pointer at page level, so a drag handed over from a tile (E37) moves it the same way.
- **E37: a few pixels is 5.** `Esc` puts the window back in the tile it came from, the tiles as they were.
- **E36: *Project…* joins the icons,** with help and Settings; the save state stays words. The workbench buttons get their names back once the row is as wide as it was when they lost them. The title takes back its room when they go to icons.
- **E38: one rule for every window,** in `style.css`: rows named `.tabs`, `.buttons` and `.actions` wrap, and tabs stand in one column below 300 px.

### Step 2, second PR (PR 150): Check's count, the paper, part keys, the project list

- **E31: the findings are worked out 0.7 s after the last change** (each change already schedules a save; Check is scheduled beside it), and after a reload with changes made elsewhere. The button's hover is the counts and nothing more; with nothing found it says *No problems found*. A kind filtered to that empties (its last finding fixed) goes back to *All* rather than showing an empty list, since a kind at 0 can't be picked. Check is on Design's, Draft's and Layout's row two, so the count is on all three.
- **E42: the presets** are White `#ffffff`, Warm `#faf8f3`, Soft `#efece4`, Grey `#dededd`, Dim `#bcbcb7`, each keeping black at 10:1 or better and the dark cores at 3.6:1 or better. A custom colour that isn't `#rgb` or `#rrggbb` shows Warm until it is. The paper is set on the view's wrapper, so the overview follows it.
- **E20: the lists are one place,** `src/web/partkeys.ts`, read by the Browser, Settings and the keys. A key always picks; a part clicked in the list when it's already picked is put down, as before. A key set to something no longer in its list falls back to that key's default. Settings has *Back to the first six in each list*. A Layout tool that doesn't go on the sheet open says so instead of being picked.
- **E23: *Download* is in the menu too,** with the five the entry names: it was on the row beside them. The title stays beside the name, in smaller grey, when it differs from the file's name, as it was. A row with no panel name or client keeps the line, empty, so every row is one height. The picture is fetched once the row comes into view, as the project with its first sheet only (`/api/projects/:id/first-sheet`), and again only once the project has been saved since.

### Step 3, first PR (PR 151): E1, terminals 3 apart

- **Step 3 is split:** E1 on its own first, as the plan says it's looked at on both fixtures before the rest goes on it; then the rest of the step.
- **The bracket is 0.6 below the boxes,** its ends turned back 0.4, and the group's name 0.7 lower than it was. The view's height grows by exactly 0.7, so a view with groups is 8.2 units tall where it was 7.5; one with no named group is as it was. The same room is taken on a module view (the bracket over its ids, its channel names above it) and on each side of a side view.
- **No file format change.** Nothing a file holds changes: views and the block are laid out from what's there. An older drawing's views come out wider, and its boundary terminals 2 apart are spread to 3 when it's opened, their wires rerouted. A route adjusted by hand keeps its turns and meets its terminal where it now is.
- **The fixtures were redrawn to wire straight down:** a field device's two boundary terminals are 3 apart; on BMS-01 sheet 2 the stage two pair is under the view's second group, and sheet 3's extract drive, its motor and the dampers moved right so the views' texts don't overlap; on LSP-01 the fire alarm monitoring's four terminals are under its view's, and each airflow switch's pair 3 apart. BMS-01's other two label overlaps are as they were.
- **README pictures:** the terminal block and the finished sheet are retaken from LSP-01 sheet 9. The interface pictures are retaken once, at the end of the sprint, as nearly every step changes the interface.

### Step 3, second PR (PR 152): E2, E5, E6, E7

- **E5: a plant view flips about the middle of its box,** not its top edge, so the box stays where it is, its terminals go to the other edge and its label stays where it was, to be dragged (*To look at*: terminals on the bottom, label dragged to the top). Every other part flips about its origin.
- **E5: the incoming supply's label stays put when it's flipped,** placed for the arrows as turned but not flipped, as only the symbol turns over; its names still follow the arrows' tails.
- **E5: the controller map and the network diagram turn as the tables do,** level or up the page. The entry's table names *Table*; these two are generated blocks of the same kind and weren't named, and text in them would read upside down turned further.
- **E5: a link end's turn is worked out each time the sheet is routed,** away from the far end of its wire, so moving either end of the wire turns it. `R` is never offered on it. Setting a turn by hand (Claude's tools) is kept only for a part that turns.
- **E5: the *Flip* tick** shows when every selected part flips, ticked when every one of them is flipped; it sets them all. A part flipped and no longer able to (a changeover set back to normally open) loses its flip when the file is opened, and is drawn unflipped until then.
- **E2: each terminal and end point has a 1 unit stub off the block,** so wires meet it on the grid, and each end point a small dot, as in the approved drawing. The tag and label sit at the block's top left, above its first terminal: where they sat before, the first terminal's wire or an end point's ran through them.
- **E2: the number of terminals is kept as typed for a single strip;** on a double an odd count is drawn and kept as the next even one. The GA sizes a single strip by all its terminals and a double by its rows; its size entry is *Earth block, per row of terminals*.
- **E6: a view's least width is a whole number of units,** rounded up, so the box shows the width drawn. A side view's width was already whole.
- **E7: the safety isolating mark is drawn from the approved sketch** (two circles in a shield). The standard's own sheet for 60417-5222 couldn't be read from here (it's sold, not public), so it's worth a look against the standard: one public listing names 5222 *Isolating transformer, general*, against the entry's 5221.
- **E7: the earth terminal is named `E`** in the data, for wiring and Claude's tools; nothing is printed beside it.


### Step 3, third PR (PR 153): E13, E26, E28, E46

- **E13: on a horizontal link end the wire's line runs between the place and the label,** the place over it and the label under it, both past the tip; on a vertical one the block sits to the right of the far end, its foot level with a downward end's tip and its head with an upward one's. An unlinked end has no place, so its label alone keeps the wire's line, as before.
- **E26: link ends level in a column are lettered left to right,** then by id, after top down. The schedules' *Where* and *via link* lines keep the plain sheet-column, as the entry leaves them.
- **E28: the tag's line takes as many places as fit,** then the list wraps at a comma onto lines of its own, centred like the rest (`VAV-01 (4-21, 4-31, 4-41,` then `5-21)`). A place shared by two other views (both in one column of a sheet) is listed once.
- **E28: a module continuation still names the points it shows** (`DO5–8`), which went with *continued from*; only the *continued from* is replaced. The *part of* the controller stays on the first view only, as before.
- **E28: BMS-01's boundary, its 0 V rails and its field row move up 3 units** on the sheets with field devices: the drives drawn on five sheets now print two more lines, which ran off the bottom of the sheet. Everything keeps its place relative to its neighbours.
- **E46: four or more wires share the space three take,** ±1 unit, closer together, as the picture's note says, so they stay clear of the next terminal's wires 3 units along; the entry's *the same way* is read as that.
- **E46: the turn-in is the last unit, ending on the terminal,** as the entry says. The picture shows the wires meeting a unit short of it and running in together; worth a look in use.
- **E46: a wire with no turn before the shared terminal** (a straight run from its other end) turns out a unit from where its run starts, so only the shared end moves. A run too short to fan (2 units or less with no turn before it) is drawn as routed.
- **E46: wires picked on the sheet are found along the drawn line as well as the route,** and dragging a leg still drags the route's leg.

### Step 4, first PR (PR 154): E3, E4

- **E4: a leg of the colour the number sits on prints its colour alone, as each leg did;** a leg of another colour prints its own label, number and colour. The entry's *once per sheet as now* is read as the number, which is what DR-25 says prints once.
- **E4: the fill goes a wave at a time,** each uncoloured leg taking the one colour its neighbours had after the wave before, so where two colours spread towards each other the leg where they meet is left without (rule 6), whichever was drawn first.
- **E4: two wires on one tap of a block or rail are joined to each other** (the same point), though the block or rail joins none of its taps.
- **E4: the question is asked only when the new colour is a colour.** Clearing a leg's colour clears that leg alone, and nothing fills it. A block or rail given a distribution of another colour asks too, as a change of its colour. A distribution's question counts the wires on its blocks and rails that have no colour of their own, as only they follow it.
- **E4: an earth tee off a 0 V wire makes the whole wire an earth wire** (DR-25): it still carries the 0 V supply's number (NU-7) but prints none unless *Show number* is ticked, the GnYe leg its colour and the white legs theirs. *To look at* asks what the tee prints and whether Check says anything: Check says nothing about it.
- **E4: Claude's `label_wire` sets the leg's colour;** `connected: true` does what *All of them* does.
- **E4: a select left with a question unanswered shows the colour still held,** and the new one once the question is answered.

### Step 4, second PR (PR 155): E47

- **E47: the markers carry the colour in a column of their own** (*Colour*, in the table and the CSV), as the marker text says the terminal or number; grouped markers are counted by their text as before.
- **E47: a block's or rail's own *Core colour* has no stripe.** The entry names a wire and a supply's conductor; a local block or rail keeps the single list until E29 says otherwise.
- **E47: green-yellow takes no stripe:** its *Stripe* is greyed, as with no colour.

### Step 4, third PR (PR 156): E29

- **E29: a new conductor's name is its role's, as the entry says:** *Line* and *Neutral*, *L1* to *L3*, *+V* and *0V*, *+V*, *M* and *-V*. The picture's *Single phase AC: L, N* reads as the roles' short names; the window offers the systems with their roles in full (*Single phase AC: Line, Neutral*).
- **E29: what has a place when the system changes:** Line, L1 and +V are one place, and L2, L3, -V each their own; Neutral, 0V and M are the return. So single phase to three phase + N keeps L as L1 and N as Neutral, as the entry's look-at has it, and AC to DC keeps the line as +V and the neutral as 0V. A conductor taken away that blocks or rails are on is asked about first (they become local), as it can't be put back by changing back.
- **E29: a DC split supply's band is by +V to -V,** twice its voltage, so ±60 V is extra-low and ±61 V low.
- **E29: conductor names are unique within a supply,** not across them, since each supply has its own 0V and new ones are named by role.
- **E29: Check's comparison allows 3%,** so 400 V's 230.9 V between a line and Neutral matches a 230 V device; the finding prints the voltage rounded (*231 V AC*).
- **E29: the Incoming supply part keeps its supply's system in a hidden setting,** so its arrows can be drawn and wired from the part alone; it follows the supply when the system changes. Picking no supply draws it three phase + N as before, and Properties asks for one.
- **E29: a template carries the supplies it uses whole,** every conductor, so one stamped into a project without them adds the supply as it was. Into a project with a supply of the same name, each conductor maps to the conductor of the same role.
- **E29: the LSP-01 fixture's Incoming supply now picks the 400 V Mains,** so Check notes that its loads don't say what they take (CK-16, info), as any project whose supply says what it gives.
- **E29: the window's key in the tiles stays `distribution`** inside, so a layout saved before still docks it; its name everywhere it shows is *Supplies*.

### Step 5, first PR (PR 157): E25, E27, E14

- **Step 5 is split:** the points (E25, E27, E14) in this PR, E24's channels next, then E41, E15 and E16.
- **E25: a form's few words follow the picture** (*It switches; no voltage of its own*) where the entry gives none, and a list item reads *Name: what it is → DI*, as a native list can't hold the picture's columns. Two hints lose a colon so the line doesn't carry two: *It puts out a varying signal, 0–10 V or 4–20 mA*; *RS485, Modbus, BACnet and the like*.
- **E25: Design's table shows the side as an arrow before its type badge** (*→ DI*) in the *Type* column, rather than a second column beside *Form* saying the same.
- **E25: every list of forms is grouped,** the Controller's and Generate's too, not only Design's.
- **E27: a module's point is set up the same way:** a channel or a module's other point shows its terminals' roles in the Controller's Properties, with the reference, from the same section as a plant's point (`PointTerminals.svelte`).
- **E27: a terminal reads as its number, then the maker's id** (`3 · 11`), as the picture has it; with no id, its number alone.
- **E27: Generate starts from the first channel's roles** as it starts from its ids and form, so a module regenerated keeps what was set by hand; a new module's default pattern has none. A point that keeps its name takes the pattern's roles, its old ones being for the old terminals.
- **E27: the reference's *All forms…* shows in the same place,** its *×* going back to the form's own; the picture draws it as a box beside Properties.
- **E27: Claude's tools refuse a role the form hasn't** or a terminal the point hasn't, as Properties offers only those.
- **E27: the file format moves to 22,** though the fields are new and optional: an older build opening a file would drop its roles and plant commons on saving.
- **E14: a module isn't told it has no plant common:** its channels return on its linked commons, as they did, so a one-terminal output on a module is measured as before.
- **E14: the *Plant common* tick is a column of the Terminals window on plant,** not on a module, which has *Commons linked inside*.
- **E14: a point with no Return shows its return under its terminals** (*Return: COM, the plant common*), as the picture does.

### Step 5, second PR (PR 158): E24

- **E24: *Channels are* (as their form, universal inputs, universal IO) is in Generate on a host only,** where the entry needs it; an IO module's channels are its type's, and a UIO module's all universal IO, as before. A channel's universal is set by the run that makes it, as its form is, and shown in its Properties (*Takes DI AI (a universal input)*).
- **E24: a host's Generate starts from a run of two DI numbered on from its last terminal,** and after each run the next number moves on; it asks nothing about wired terminals, as it removes none.
- **E24: a run that reuses a terminal number or a point name is refused,** saying the next free number, rather than renumbering or renaming for you.
- **E24: a power or comms point on a UIO module is no longer a channel.** A UIO module took any point as universal, whatever its form; the entry's *a Comms point takes no channel* is read as true of every module.
- **E24: the Needs line counts universal inputs as *UI*,** beside *UIO*: a UI covers a shortfall of DI before one of AI, and the UIO what's left, in order DI, DO, AI, AO.
- **E24: Suggest goes by how many types a channel takes,** its own type first, then a universal input, then a universal channel, in rail order within each.
- **E24: the file format moves to 23** for a channel's universal.

### Step 5, third PR (PR 159): E15, E16

- **E15 and E16 go before E41,** which waited on a ruling (29 Nov 2026, in the chat: the analogue lists follow the controller's side). E41 is the step's last PR.
- **E15: a part with a label reads *label (tag)*,** a contact by its coil's label and tag; with no label, its tag, as before. A contact isn't told apart by its terminals in the list, as it wasn't.
- **E15: the Simulate panel heads a device's points *Condense pump (U1-21)*** and drops the sheet from its parts' rows as well as its points', as the entry has the sheet note go everywhere.
- **E15: Check's findings about a point lead with it** (*Input Fire alarm Damper shut (FA1) isn't wired to anything*) where they said *Plant FA1: input Damper shut…*; a channel in a finding is `A3-23:DI2`. Findings about a plant as a whole keep its tag first; the entry names points and parts.
- **E15: the schedules' *Wired to* and Claude's point references keep the tag-first name,** as the entry lists where a point is picked or named and the schedules aren't among them.
- **E16: a point's Properties lists the expectations about it:** a *should* about this input, and a *never* that names it. *+ Expectation* makes an input's *should be on when* the first part in the list is, and any other point's *never this point and* that part, to be changed in place. *Expectations…* stays beside it for the whole list, as Design has no top-row button for it.

### Step 5, fourth PR (PR 160): E41

- **E41: the analogue lists go by the controller's side** (ruled 29 Nov 2026 in the chat, and written into the entry): the drafted *Analogue input* list is a plant's analogue output's and a controller AI's, the *Analogue output* list a plant's analogue input's and a controller AO's, so a sensor can be a PT1000 and both ends of its wire can match.
- **E41: a controller's channel has a *Signal*** in its Properties (ruled the same day), from the lists for the types it takes; a universal channel's are all of them. A DI or DO channel takes Volt-free and the voltages, as either end of a contact's or a voltage's wire.
- **E41: a power point has no *Signal* box** until E30 gives it *Takes* and *Gives* (ruled the same day); a comms point has none, its protocol being its plant's.
- **E41: *Not set* is first on each list,** so a signal can be left empty, as the check needs both ends.
- **E41: the check is by wiring:** a point that drives (a volt-free contact, a digital or analogue output) and one that receives (a dry input, a digital or analogue input), on different devices, whose signal terminals (by their roles, E27) are on one net. It says it once for each receiving point. Through a relay it says nothing, as the two ends aren't on one net.
- **E41: *Other…* with nothing typed stores nothing,** and its box stays open until something is typed or another protocol is picked. Typing a listed name in it picks that one.
- **E41: protocols compare without case,** so *Acme bus* and *Acme Bus* match; a network's default is now *BACnet/IP* as the list writes it.
- **E41: the BMS example's sensors are *NTC 10k*** (they said *thermistor*, which isn't on the list), and its airflow switches *Volt-free*.
- **E41: the file format moves to 24:** a signal off the lists isn't kept.

### Step 6, first PR (PR 161): E19

- **E19: To draw's interlock list goes with *Prove all*,** as it listed each interlock's proving state and nothing else; interlocks stay in a point's Properties.
- **E19: the not-drawn warning names the point by E15's name** (*…: Condense pump Safety Switch (U1-21) isn't on any sheet*) after the expectation in words. An expectation naming something deleted stays an error, as before (CK, *names something that isn't on the drawing*), and now *Show* opens the Expectations window too.
- **E19: *Show* opens the Expectations window** for an expectation's finding, an interlock's included: the window lists those as made by an interlock.
- **E19: the withdrawn statements are struck through and marked *withdrawn*** (DE-74, DE-79, DE-80, SM-29 to SM-32, CK-35), as the specification's *IDs* says; the not-drawn warning is CK-59.
- **E19: Claude's `simulate` stays,** reporting the expectations broken after each action, as live judging does; only `check_logic` goes.

### Step 6, second PR (PR 162): E11

- **E11: an analogue point can have an interlock and be in one's conditions,** as it's on or off now and an interlock is the quick way to write a *never*; the entry's *wherever a point can be picked* is read to take them in. A point turned to comms still loses its interlocks.
- **E11: an analogue output's signal never feeds a block or rail.** A plant output reaching a rail by wire was its source (SM-15), so a controller's AO with its return on 0 V took the 0 V rail away from everything else; an analogue output is only ever a signal.
- **E11: an analogue point with a Supply is on only while powered:** an input while the signal reaches it and it's powered, an output while it's asked and powered, each Supply against Return (or the plant common).
- **E11: Check counts an unwired analogue input as an input not wired, and an unwired analogue output as spare,** as for the digital forms: on BMS-01 the AO module's five spare channels are now listed as spare (info).

### Step 6, third PR (PR 163): E17, E18

- **E17: current is found by the circuit's shape, not by values:** a part or link carries current when it's on a loop through a live supply, phase round to return (the block it's in holds the supply). Parallel contacts feeding a wire that goes nowhere carry none. The direction runs from the supply's phase, hop by hop.
- **E17: the dashes are white, drawn over the wire,** moving along it, so a red wire stays red with white dashes running along it and a return wire is black with them. Field wires are dashed already; the moving dashes still show.
- **E17: a wire on the sheet that ends on a link end carries current on to the other sheet,** and on a sheet where current only arrives through a link end, the dashes run from it.
- **E17: the blue is the picture's option D** (`#cfe0f7` fill, `#1565c0` outline), the fill multiplied over the box so its name stays readable. The Simulation panel's box for a point that's on is blue too, so the two agree.
- **E17: the amber ring is drawn round the box,** a little outside it, as the picture has it, so it shows with any fill.
- **E18: the choice is a drop-down after the seconds** (*after 0.5 s Coming on*), for a plant's point and a module's other point alike (`FollowDelay.svelte`); Claude's `add_plant` takes `delayFor`.
- **E18: the file format moves to 25** for `delayFor`, as for every new field this sprint; a follow with a delay and nothing else set is *Coming on*, as the entry has existing drawings become.

### Step 7, first PR (PR 164): E30

- **E30: a load's supply is read from the conductors its two ends are on** (a block or rail on a conductor, an Incoming supply's terminal by its role), every switch closed, so a drawing with no Incoming supply is checked. Where neither end is on any supply's conductor, it's compared with a transformer or power supply wired straight to it, as before; an end on a conductor that isn't fed by one supply is left alone rather than guessed.
- **E30: *Supplies joined* also reports a line joined to its own supply's return** (*Mains L is joined to Mains N*): it's a short, and the entry's *a feed of one supply joined to any conductor of another* doesn't exclude it. It's named from the higher voltage's side, and its *Show* lights the wires that make the join, or every wire of the joined group where the join is through a fuse.
- **E30: a plant's powered digital input is no longer a supply load,** only its power input (E25's *Power input*), as the entry lists: a 24 V AC input's voltage is its *Signal*, which CK-57 compares, not its device's *Takes*. BMS-01's count of loads that don't say goes from 11 to 9; LSP-01's goes from 34 to 35, its transformer primary now counted.
- **E30: Simulate's figures keep a *Gives* with AC or DC still to pick:** its amps need only the voltage, so SM-22 reads as before. Only the checks wait for the pick.
- **E30: *Either* is the drop-down's word,** as the entry has it; Check's messages still say *24 V AC or DC*, which reads better in a sentence.
- **E30: the file format moves to 26** for a `Takes` or `Gives` with AC or DC unpicked.

### Step 7, second PR (PR 165): E43, E44, E45

- **E43: cores that go from one field device to another are a cable of their own** (a motor to its drive, both drawn in the field), *Extra-low voltage, to SF1-VSD*, listed once under the device first by tag. The entry doesn't say; without it the same cores were listed under both devices, and a drive's motor cores sat in its control cable.
- **E43: a core's band is low voltage also where it's fed from a transformer or power output whose device gives a low voltage,** not only a low-voltage supply's conductor: what E30 fills in. A core fed only by plant that says nothing (BMS-01's motors from their drives) reads extra-low, as the entry has a core on no supply.
- **E43: an earth core is one wired to an earth (the earth symbol or an earth terminal) or whose role on its point is Earth (E27),** and it's numbered *E*; the other cores are numbered 1 up in the device's own terminal order. The Sheet-col column goes, as the entry lists a core's columns; the cable has Plant, Description, Cable and Cores.
- **E43: a core's panel end is the strip terminal on its wire, where there is one,** since that's where the field cable lands; with none, every end its wire reaches. An earth symbol reads *Earth*.
- **E44: IO points keeps its one list,** with link ends and tees left out as Plant points now has them; the by-terminal form is Plant points' alone, since an IO row is one channel and its own terminal says nothing more. A controller's terminal reached by a wire no longer repeats its position after its tag (*P2-31:+V*).
- **E45: the Points tab sits after Markers,** beside IO points and Plant points. The Schedules buttons open it as before, on Bill of materials in Layout and Terminals otherwise; Design's *Points schedule* turns an open Schedules to Points.

### Step 7, third PR (PR 166): E48

- **E48: a port with no number is kept under its name, `~ETHERNET1`,** the `~` dropped wherever it's printed, and kept in the one-line entry so the line gives it back; its name is one word there, as a terminal's number is. Given a number, it's an ordinary key; made a terminal again with none, it takes the next number, since a terminal needs one.
- **E48: the port's symbol sits in the box's place, its connector's lip toward the edge, and its name stays in the id box under it,** read up the page: the entry's *its name read up the page beside it*, without moving anything, since the layout doesn't change. A port's box height isn't sized by its number, which isn't printed.
- **E48: the tab is *Cables*,** with the field cables first and *Patch leads and bus cables* under them, each with its own CSV: *Field cables* would no longer say what's in it. A named cable's cores have *From* and *To* rather than a plant and a panel end.
- **E48: a wire's Cable prints once a sheet,** on the leg its number is on, else its longest, as the number does, and goes with the label onto a link end that carries it. A screen's prints under its label.
- **E48: a LAN reads Ethernet wires once its Port is a switch's group of Ethernet ports,** the same *Port* a bus has; nothing is put on the LAN in Design by itself, so a device the wiring reaches that isn't on it there gets CK-36's warning, as on a bus. A device's Ethernet ports in one group are passed through, as a serial port's are (a controller's two ports on its own switch).
- **E48: a port in the Check, the schedules and the cables list is named by its name,** *A1:ETHERNET 1*; a terminal by its number, as before.
- **E48: the file format moves to 27** for a terminal's *Shown as* and a wire's *Cable*.

### After step 7 (PR 167): README screenshots

- **The README's screenshots were retaken once, at the end of the sprint,** rather than in each step's PR: Design, Controller, Network, Draft, Simulate, Layout and Annotate on the fixtures, and the printed sheet and its terminal block, as they stand after step 7.

### After step 7 (PR 168): a field leg's number

- **A field or earth leg of another colour no longer prints its wire's number** unless *Show number* is ticked, as DR-25 says: the rule that a leg of another colour prints its own label had let a field leg with no colour (beside a red one) print its number with the tick showing clear. The tick now shows what the leg prints, so it can be cleared on a panel leg of another colour too.

### After step 7 (PR 169): plant views, the Incoming supply, white cores, a timer's text

Notes from use, 29 Nov 2026.

- **A plant view's box shares its whole-unit rounding between its two ends** (DR-68), so the gaps either side of its terminals match; the rounding had all gone to the right.
- **A plant view's description and information print at 1.8 mm,** the tag still at 2.5 mm, and a view takes a *Text width*, the coils' *Label width* (the same `labelWidth`), so a long description can run wider than the box (DR-95). 0 keeps the box's width, as before.
- **A group's bracket is a clear unit under its boxes** (0.6 before), the view 1.1 units taller for it where it was 0.7.
- **An Incoming supply with no supply picked names its arrows L1, L2, L3, N,** as its terminals are named; *Neutral* didn't fit beside them.
- **Colour check draws a white core as in 0.5.28,** with the same slight dark edge as every core: E8's wider edge on white read as a heavy black border and hid the core. E8's ruling is reversed by this.
- **A timer's function and maker's code are part of its label block,** so they move with the label when it's dragged.

### After step 7 (PR 170): labels, the Table, tiles and windows

Notes from use, 29 Nov 2026.

- **`Ctrl` held while dragging a label moves it anywhere,** off the half-unit steps, to fit a tight space; without it, half units as before. Of the two offered (`Ctrl`, or never snapping), `Ctrl` keeps labels lined up by default.
- **The Table window's bars wrap and its table keeps a least width** (560 px), scrolling sideways below it rather than squeezing its columns.
- **A window dropped on a tile's centre guide takes the tile's place,** reversing v0.5 A64 and E35's *docking is splitting only*. A window there closes; a sheet there goes, even the last one: the window's tile then stands as the active one, and splitting it brings the sheet back as the one worked on.
- **Renumber is 30% of the screen wide** (`vw` on a window), never under 380 px.
- **A window's bar:** `–` folds it, `⌄` opens it again (the outlined square went), `⌃` puts a dockable window in a tile split off to the right of the sheet being worked on, and close is a white cross in a red circle. Properties and the Simulation panel, which always float, have no `⌃`.
- **A double-click on a window's bar is told by the bar itself,** two presses close together, as the browser's own double-click could be lost to the drag that starts on the first press; it folds and opens the window both ways.

### After step 7 (PR 171): markers

Notes from use, 29 Nov 2026.

- **A field core's field end says its terminal's number,** as its panel end does, not the device's tag: a wire from a contact through a boundary terminal to a field device is four markers of the terminal's number, one at each end of each of its two wires.
- **A panel wire that reaches its terminal only through a tee or a link end says the terminal too,** read from its conductor; before, a leg with no terminal on it said its own number, which only matched once renumbered.
- **Grouped markers are one line a text,** wires and cores together, with *What* saying which (*wire, core*): what's ordered is the text, so 9-34 is one line of 4.

### After step 7 (PR 172): the CP-01 example

The user's ruling of 29 Nov 2026: LSP-01 no longer serves as the test case; each new version v0.x.0 has a new example, made from a drawing the user gives. CP-01 is v0.7.0's, redrawn generically from a 36-sheet AHU control panel set (`src/bench/cp01.ts`, `docs/benchmark-cp01.md`). This PR adds it beside LSP-01; the next takes LSP-01 out.

- **Redrawn the Ferrule way where Ferrule does a thing differently,** each noted in the benchmark: the label sheet is the door's label plates (a label plate goes only on a door); power and local isolators by others are *Power by others* on the plant; the Modbus daisy chain is drawn once, from the controller sheet, with the network diagram on a sheet the original left spare; relay contacts are numbered as Ferrule numbers them; the distribution ring is a note, the rails being one distribution.
- **Two checks no longer report a cable screen:** its drain is one point drawn at either end, so one end wired is the screen wired (CK-6); and a screen drawn across field cores isn't equipment that should be plant (CK-34). Found drawing the example's screened cables.

### After step 7 (PR 173): LSP-01 retired

- **CP-01 replaces LSP-01 everywhere it was used:** the project picker's example (*add the CP-01 example*, `CP-01.ferrule`), the fixtures, and the tests that drew on LSP-01. LSP-01's own builder, test, script and benchmark are gone. CLAUDE.md now says each v0.x.0 has a new example.
- **Tests that used LSP-01 use CP-01's like parts:**
  - One hop: the inlet damper's end switch drives its open relay, in place of LSP-01's airflow switch and its proven relay.
  - The points schedule: the same damper switch, via its relay.
  - A field leg's number: a filter switch's core on the first DI module's sheet.
  - Markers: the supply fan's enable through its boundary terminal.
- **README pictures are retaken from CP-01.**

### After step 7 (PR 174): switched lines (E49)

Drafted in `mockups/switched-lines-draft.svg` and ruled as drafted: lines only (a neutral is never switched), from any line of the supply (a switched one too), what switches it read from the drawing, and local rails left as they are.

- **Deleting a switched line moves the lines switched from it onto its line,** rather than deleting them too: the mockup left it open, and keeping them loses nothing that can't be deleted after.
- **A new switched line is named after its line with a number (CCT1)** and takes its line's colour and the next free tag, to be renamed: names are unique in a supply.
- **What switches it, when there's more than one way,** is the switches on the shortest way, every switch closed; several in series read *S1, then K2*.
- **Wired straight to its line** (CK-64) is a warning, as the mockup's Check had it, not the error *Supplies joined* is: it's one supply's line under two names, not two supplies joined.


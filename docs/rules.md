# Ferrule's standing rules

What Ferrule is and does, and what it doesn't: the rules every build is made to. Adopted 8 Dec 2026, at build 0.8.118, by gathering what had been spread across `CLAUDE.md`, each plan's ground rules, the list's *Looked at and left as they are*, `DESIGN.md` and the specification.

## How this list works

- **One list.** Every standing rule about the product is here, and only here. `CLAUDE.md` and each plan cite a rule by its number (*R6*) rather than restating it. A plan's ground rules keep only what's particular to its build: its entries and its scope.
- **A rule changes only by an entry** that says it turns the rule round. The old line is struck through, with the entry's number and the date, and never deleted. A new rule gets the next number, and numbers are never reused.
- **Going forward only.** Judgement calls made in past builds (each plan's §6) aren't gathered here. One becomes a rule when you raise it, or when you confirm it in testing.
- **Reviewed at step 0** of each build: anything a build will turn round is named in its plan.
- **How the work is done** (PRs, syncing the folder, print pictures, reports) is `CLAUDE.md`'s, not this list's.
- **This is the user's list.** It's synced with the notes folder as `rules.md`, as the entries list is.

## A. Ethos

- **R1. Functionality first.** The interface can be plain; it must be readable and quick. Effort goes where it saves drafting time, not into decoration.
- **R2. Beautiful drawings without fuss.** A clean relay-logic layout: rails across the top and bottom, coils in a row, contacts above them, terminals on a rail, field plant below.
- **R3. Generate, don't type.** Tags, wire and terminal numbers, cross-references and labels come from the data. A copied tag that doesn't match should be impossible.
- **R53. A tag identifies; it never describes** (v0.9 E288, ruled 21 Dec 2026). A tag is for instant recognition, a relay at a glance (R1-12), not information: a part's tag is only ever its letters and its sheet-column, and what it's for goes in its label. Every part's and controller's tag is generated, from Ferrule's one set of letters (`docs/designations.md`: no standard to choose, no overrides); every plant's letters are the user's, typed, as what's in the field varies and what's in the panel doesn't. It sharpens R3.
- ~~**R4. Keep it small.** No font pickers, no styling options. If it doesn't make drawings faster or more correct, it waits.~~ *Reworded in part by v0.9 E149, 17 Dec 2026: the interface's font can be picked, for a screen that's hard to read.*
- **R4. Keep it small.** No font pickers on a drawing, no styling options. If it doesn't make drawings faster or more correct, or the interface readable, it waits. The interface's own *Font* (Settings, v0.9 E149) is the one exception: a drawing and its print have one font.
- **R5. Simple, consistent parts; no Swiss-army-knife features.**

## B. Where things live

- **R6. One place for each thing.** A value set in two places, or a button doing what another does, is a fault in the step that made it. Except a part's device (v0.9 E225), picked in its Properties in Draft as well as in Design's *Parts*: it's one value, held once, and both offer the same.
- **R7. A new thing is a setting on a part that exists,** wherever it can be, and plant wherever it's a device with terminals. A new part is the last resort.
- **R51. Anything outside the panel that draws power or is used by it is plant** (v0.9 E216, ruled 19 Dec 2026). An air handling unit is plant though its feed is a power circuit: that's what lets it have its draw, its controls and its logic in one place, and a motor is the same. A socket outlet and a transformer stay parts, as they never have controls on them.
- **R52. What's purely physical, such as a grommet, a tray or a bracket, is Panel's generic part,** with its size and its cut-out; it's never a part or a device of its own (v0.9 E226, ruled 19 Dec 2026).
- **R8. Plant and modules share one piece of code** wherever an entry covers both. They drifted apart once (v0.7 E19).
- **R9. Nothing is built in but the Earth** (E149). New parts are parts like any other; new settings start empty or as today. Projects and supplies start empty; preferred setups go in templates. **Its first exception** (E23, ruled 11 Dec 2026): a new label plate starts with *2 holes*, not as before (adhesive), for a securer fixing; *Adhesive* is the option. A plate's sixteen symbols are drawing, as a part's shape is, not parts built in. **A second** (v0.9 E186, ruled 18 Dec 2026): *Show pan ways* starts on in a new project, as a device's way on a pan is worth seeing from the start; it's still a tick in Project details. **A third** (v0.9 E203, ruled 18 Dec 2026): *Backplate stands off* starts at 51 mm, not 0, the safer start: no backplate sits on the enclosure's back, and at 0 Check passed parts that meet. **A fourth** (v0.9 E219, ruled 19 Dec 2026): a new 13 A socket outlet starts with *Built in: RCD*, as most in a panel have one.
- **R10. Nothing is filled in by itself where it's set by hand:** a point's terminal roles (v0.6 E27), Panel data (v0.7 E34).
- **R11. A colour set by hand is never changed by anything automatic** (E92).
- ~~**R12. A device is edited where it lives,** in the project or the library, and synced only by hand. A project opens with its own devices and reads nothing from the library until the Devices window is open. Importing never overwrites (E114).~~
  *Reworded by E348, 14 Dec 2026 (v0.8.x16): in Design the Devices window is the Parts view's devices.*
- ~~**R12. A device is edited where it lives,** in the project or the library, and synced only by hand. A project opens with its own devices and reads nothing from the library until it's asked for: Parts' *Devices* opened in Design (the Devices window elsewhere), or a part's *Device* step offering the library's; never as a project opens. Importing never overwrites (E114).~~
  *Reworded by v0.9 E43, 15 Dec 2026: in Design the devices are the Devices window, from Design's bar, as everywhere (Parts' *Devices* tab gone).*
- **R12. A device is edited where it lives,** in the project or the library, and synced only by hand. A project opens with its own devices and reads nothing from the library until it's asked for: the Devices window opened (in Design from its bar or Parts' list head, as from any workbench), or a part's *Device* step offering the library's; never as a project opens. Importing never overwrites (E114). **Not for a terminal block or the parts round it** (v0.9 E397, ruled 23 Dec 2026: terminals aren't driven by devices): a strip's blocks are set up on their rail, and their brackets, plates and jumpers with them.
- **R48. A part never changes a device. A device is changed in the Devices window; a part out of step takes its device's, by hand** (E267, E266, E291; ruled 9 and 10 Dec 2026). Giving a plant a device with terminals overwrites the plant's terminals with the device's, in order, nothing paired or asked; changed on the plant afterwards, its device line says it differs, and *Take the device's* overwrites them again. A drawn part whose terminals its device would change (poles, auxiliaries, changeover, positions, a lamp's T, ways), or an earth bar's thread and ways, is never redrawn by itself: its Properties says it differs, Check says so, and *Take the device's* redraws it, a wire on a terminal that goes left with a free end (v0.8 E366). A terminal a plant loses is crossed out where it's drawn, its wires kept (v0.9 E232). Nothing syncs by itself. A device carries no points: they're the plant's. **Not for a terminal block or the parts round it** (v0.9 E397, ruled 23 Dec 2026: terminals aren't driven by devices): a strip's blocks are set up on their rail, and their brackets, plates and jumpers with them.
  *Reworded by v0.9 E232, 19 Dec 2026: it said a wire on a terminal that goes is taken with it, which v0.8 E366 had changed for parts, and E232 changes for plant.*
- ~~**R13. A door device's text is its part's label and nothing else,** with no tag beside a label (E184).~~ *Turned round in part by E375:* **R13. A door device's text is its part's *Legend*, or its label where that's empty, and nothing else,** with no tag beside it (E184, E375).
- **R14. A push button's colour is its device's,** and it isn't on the schematic (E141).
- **R46. With a device, the device's data governs a part; with none, what Draft sets stands** (E247, E264, E267, E291; ruled 9 and 10 Dec 2026: the real part defines the part's configuration). Every property that depends on the part can be set on its device (E291): a plant's *Generic* (E247), a lamp's colour (E264), a plant's terminals (E267), a timer's timing, poles, auxiliaries, positions, a lamp's test terminal, ways, and the rest by kind. Where the device leaves one empty, what Draft sets stands. What's of the layout, or the same whatever the part (tag, label, places, flip, what works a contact, a lamp's test feed), stays the drawing's. What changes no terminal is drawn from the device; what changes terminals is taken by hand (R48). **Not for a terminal block or the parts round it** (v0.9 E397, ruled 23 Dec 2026: terminals aren't driven by devices): a strip's blocks are set up on their rail, and their brackets, plates and jumpers with them.
- **R15. Design templates are a list of their own,** separate from Draft's.
- **R16. Controllers and their modules stay tagged A** (v0.7 E30).

## C. What Ferrule doesn't do

Settled, and not to creep back.

- **R17. No Generate tool** for plant, recipes or built-in plant types.
- **R18. No Door view and no fascia note in Design.**
- **R19. Allocation is manual.** Suggest only proposes.
- **R20. One controller per panel; one project is one panel** (v0.7 E29).
- **R21. No Help window, ever** (E11). Help is documentation, outside the application. A hint shown as you work, with nothing to open (the bottom bar's hints, E289, which took E207's box's place; a toast), isn't a Help window; a Help window is one you have to open and read (ruled 8 Dec 2026, with E207).
- **R22. One drawing, drawn one way** (E140, E152). No Streamlined view; print and PDF ask nothing. The schematic is black and white; colour is only for what's physically made with a colour to set, as a lamp's lens, a push button's cap, an emergency stop's head, a door isolator's handle, a label plate and the earth are, drawn in it on a layout always (v0.9 E270, reworded from *no colour print*).
- ~~**R23. No terminal markings on parts, and no switch for them** (E151). A contact's pole is in its tag, `K2-12/2`.~~ *Its example changed by v0.9 E288, 21 Dec 2026: a relay is R.*
- **R23. No terminal markings on parts, and no switch for them** (E151). A contact's pole is in its tag, `R2-12/2`.
- **R24. No guides in Draft** (E178).
- **R25. No chain stubs on a module view** (E144).
- **R26. A panel switch stays a contact** with *Operated by*, not a part of its own (E3, looked at and left).
- **R27. A motor's phase rotation isn't checked** (E124). A reversing starter swaps two phases on purpose, and which way a motor turns is found at commissioning. A line missing, or two terminals on one line, is checked.

## D. Drawing

- **R28. Plant is drawn once** (E88, E94, E112). A plant view shows whole sections: its Power, its Controls, or both. A module view shows a run of channels in sequence, never ticked one by one.
- **R29. A door device isn't sized or turned by hand:** it's its device's size (E189).
- **R30. Nothing is drawn under 1.8 mm.** Text sizes are set in millimetres.
- **R31. Nothing moves by itself; it's offered** (ruled 8 Dec 2026, from E153, E155 and E195). Where something sits on something else, Check says so and what to drag (CK-11, CK-81, CK-85). Where a gap could be closed, *Close up* is offered, not done.
- **R56. A terminal block's lower level takes the lower number** (ruled in chat on 24 Dec 2026, 09:45, during v0.9's eleventh build, built with v0.9 E401). The standard is followed wherever Ferrule places or lists numbers: a run of numbers dropped, *Generate from numbers…*, *Put in number order*, a block split into common blocks, and a block's levels listed the lower first (the table's sub-rows, a block's page, the numbers on a layout's line, in the pack and on the 3D marker). Which signal goes on which level stays the designer's, by the numbers drafted; nothing is renumbered by itself (R31), and nothing checks the arrangement (V32). A stack's name still reads as makers write it, upper first (*Fused / Feed-through*). (R55, a number order on a strip proposed in the terminals review, was withdrawn by V32, so its number isn't reused.)

## E. Simulate, loads and ratings

- **R32. Simulate changes nothing outside Simulate** (ruled 3 Dec 2026, E80). The drawing, the numbers, Check and the file are untouched by it.
- ~~**R33. Loads and ratings are Simulate's alone** (E107; CK-18 withdrawn). They're worked out only there, off the drawing's thread. Nothing in Draft, Layout or Check works them out or reports them.~~ *Turned round by E338 and E339, for a controller's outputs: R50 in its place.*
- **R50. Loads and ratings are Simulate's, but for a controller's outputs** (E107; E338, E339, turning R33 round). They're worked out in Simulate, off the drawing's thread. Check reads only a controller's digital outputs and its modules' power outputs against their most, from the drawing and the devices at their max (R35), and a transistor output against an AC load; nothing else in Draft, Layout or Check works loads out or reports them.
- **R34. A fused terminal is read against its rating,** in Simulate (E167, turning R33 round for fused terminals).
- **R35. *Max*, never *worst case*:** everything a thing can reach, all on at once, with no diversity and no inrush.
- **R36. Red is a fault, amber a warning.** A load over a rating is never red (E107), and nothing live is red for being live (E202).
- **R37. `-- A` stays where amps aren't known,** with why said beside it (E118).
- **R38. A supply's voltage can always be typed.** The list offers and never restricts (E123).

## F. Check

- **R39. Check gets no finding the list doesn't ask for** (E49). An abundance of unnecessary warnings stops people resolving the real ones.

## G. The interface

- **R40. Names in the interface are the ones the entries give.** On top of v0.7's:
  - *Clear all numbers* and *Auto number* (E31)
  - *Legend* with *Below*, *Above*, *Left*, *Right* (E5)
  - *Add pictures…* (E14)
  - plate tags *LP1, LP2…* (E1)
  - *Go to device* (E134)
  - *Guides* (E177)
  - *Feed* and *Rail*, a rail's *Draws as* (E143)
  - *Name on top* and *Name at the side* (E144)
  - *Under* and *Down*, a plant view's *Text* (E144)
  - *Wired* and *From a rail*, a lamp's test feed (E142)
  - *power in/out* (E174)
  - *Panel wire* and *Field core* (E169)
  - *Waiting* (E203)
  - *Schedules*, Design's, in place of *Points schedule* (E282)
  - *Add terminal* (E277)
  - *Take the device's* for a part (E291), and the settings a device gives its part: *Timing*, *Maker's function code*, *Auxiliary poles NO* and *NC*, *Positions*, ~~*Changeover*~~ (struck by E363: *Positions table* in its place), *Lamp test terminal (T)*, *Safety isolating*, *Rating*, *Thread* (E291)
  - *Set in the field (multifunction)*, a timer device's empty *Timing* (E319); *Door cut-out* on a door device's device, and *From its device* (E297); a door device's *Legend plate* block (E307); *Fields* and *Characters*, the picker's two parts (E306); ~~*Levels*, *Conductor size*, *End plate*, *End clamp* and *Marker carrier*; *Terminals…*, *Terminal strip X1*, *Change device to…*, *Ends and markers*, *Terminal devices* and *On the bill of materials* in a strip's window; *Built of* in Layout (E316)~~ (struck by v0.9 E397: terminal devices and the strip window went; *End plate* stays, as a strip's piece worked out, and *End bracket* is in *End clamp*'s place); *Terminal markers* (E317); *Every kind*, *Left to place*, *All*, *By tag*, *By label*, *By sheet*, *Largest first*, *placed ✓*, *picked up* and *next with Alt* in Place parts (E315)
  - *SPARE* (E144, E154)
  - *Auto*, *Across*, *Along*, a wire's *Number* (E238)
  - a label plate's *Colour*, *Symbol* and the sixteen symbols' names, *Arrow*, *Fixing*, *2 holes*, *4 holes*, *Adhesive*, *Hole Ø*, *Second line* (E23)
  - *Through its plate*, a door lamp's or push button's (E296)
  - *Export label plates…*, and its PDF's *Label plates*, *Tag*, *Size, mm*, *Colours*, *Engraving*, *Text height, mm*, *Cut-outs*, *Fixing*, *Where* (E4)
  - *Export build pack…*, and its pages' *What's in the box*, *Cut to length*, *Parts to fit*, *Trunking*, *DIN rails*, *Screwed to the plate*, *On the rails*, *On rail n*, *The door: cut-outs and drilling*, *The door: what's fitted*, *Label plates and legends*, *(continued)*, *No.*, *What*, *Size, mm*, *Where, mm* (E383)
  - *Universal channels*, *Set for*, *All its universal channels*, *(its own)*, *Same as all*, *Digital input*, *Digital output*, *Analogue input*, *Analogue output*, *Powers a 4–20 mA loop*, *Clear: take everything* (E340); *Sensor*, *Passive*, *Active voltage*, *Active current*, *Loop-powered* (E341)
  - *Type*, *Relay*, *Transistor*, *Not said*, *Max current*, *From its device* (a module's outputs, at Generate and on each); *Outputs*, *Digital outputs*, *24 V out* (its device's) (E338, E339)
  - ~~*Run*,~~ *Set*, ~~*Add run*,~~ *Add set*, ~~*Delete run*,~~ *How many*, *Tags from*, *First address*, *Step*, *Its return leg ends in the panel* (the network's, E299), *OUT*, *RETURN*, ~~*Runs* in To draw~~ (E295); ***Networked Devices***, the block on a sheet and To draw's group, and *Device* typed on a set (E299, E302, v0.8.x13: the word *run* goes from Ferrule, and with it the in-line *Change…*); *Subnet* on any LAN (E300); *by others* in an empty address cell and *addresses by others* on the diagram (E305); *and n more sets* on the block (E301); *The controller sits on this* and *Beyond it* (E323); *Network equipment*, *Add equipment…*, *Switch*, *Gateway*, *Level converter*, *Patch point*, *Ports*, *Ethernet*, *Fibre*, *RS-485*, *RS-232*, *M-Bus*, *Delete equipment* (E324), and ~~*Network switch*~~ goes (E293's tick, turned round by E324)
  - *Devices on it*, ~~the Network view's folded line at the drawing's foot (E327)~~ a card on a network's page (E348)
  - *Part*, a Network diagram's, and *n of N* at a part's top right; *Network diagram 2 of 2*, a sheet's title (E325)
  - *Tags*, *Counted*, *Named*, *Add row*, *Paste a column…*, a set's, and ~~*List each on its block*~~ (E329; it's the block's since E337)
  - *Serial converter*, *Pulse converter*, *DALI converter*, *Media converter*; *Pulse / digital input*, *DALI* (ports); *Powers it*; *Connector*, *SFP*, *SC duplex*, *LC duplex* (E330)
  - *This sheet*, *Revision date*, *Revision by*, *Revision description*, and a plant's *places*, *device* and *network and address*; the field groups *Sheet*, *Revision*, *Networks*, *Supplies* (E335)
  - *List each* and ~~*Columns* (*Auto* empty)~~ *Rows* (*12* empty, E345), a *Networked Devices* block's, in Draft's Properties (E337)
  - ***Characters and fields***, its tabs *Characters* and *Fields*, *Copied …* (E334); ~~*+ field*~~ goes (E176's, then E306's picker)

  There's no *Streamlined* (E152).
  - *Primary at*, *Top*, *Bottom* (E364); *Range*, *Separate AC and DC* (E370); *no number (locked)* (E354); *a link end has no wire* (E367); *Pick a layout to place on* (E380); *Normally closed main poles* (E369); *from its coil: …* (E362); ~~*Changeover*~~ goes, *Positions table*, *Positions table on the sheet*, *Made in*, *Driven by* (*Driven by coil* on main contacts) (E363); *Legend* on a part (E375); *Too big for the plate* (E373); *Tag: … (given, never reused)* (E372); *Has its own legend plate* (E377); *Mounting*, *DIN rail*, *Backplate*, *Door* (E378); *Names* on a layout's bar (E381); *Cut list*, a tab of Schedules and a table (E382); *Equipment*, *Parts*, *Controller*, *Network* (Design's views); *Set up*, *Terminals*, *Start from* with *Blank*, *A template*, *Import points*, *A copy*; *Done*, *Throw away*; *Like these*, *Set device*, *n picked*; *Kind*, *What it says*, *Any will do*, *Not offered*; *Output*, *Max current*, *Outputs*; *Return leg*; *Back to Check*; *Place it in Draft →*; *Unallocated*; *Channels*, *Its other points*, *Points*, *Devices on it* (cards) (E348); a point's *Group*, *Form*, *Signal* (*Voltage*, *Current*, *Resistance*), *Sensor*, *Goes to*, *Channel* (*n free that don't take it*), *Terminals*, *In Simulate*, and its sections *Set up*, *Expectations*, *Interlocks* (E346); an interlock's *Condition*, *Its state*, *Another?* (*Done*, *+ all of*, *+ any of*), an expectation's *Kind* (*Should be … when*, *Never both*), *Should be*, *When*, *+ and*, *+ or*, *Note*, and *As it reads* (E347); *Built in*, *Supplies · n*, *Conductors* (a card), *Set up* and *···* on a supply's page (E350); *Date exported* (E385); *Step n*, *against the one before* (E386)
  - v0.9: ***Panel***, a surface's *Backplate*, *Door*, *Door: inside*, ***Layout sheet***, ~~*Surface…*, *New surface*, *Add to the panel*~~ (gone with v0.9 E85), the badge *layout*, *View*, *Views*, *Place view*, *Show dimensions and notes*, *its own*, *Export layouts…*, *With their dimensions and notes*, *Layouts* (v0.9 E1); a device's *Mounting* ticks, *DIN rail*, *Backplate*, *Door*, and a part's *Mounting*, *By where it's placed* (v0.9 E3); *Depth*, *Left side*, *Right side*, the tick *Side*, ~~*Of the enclosure behind*,~~ *FRONT* and *… SIDE, FROM OUTSIDE* on a side, *off the side*, *meets … inside the enclosure*, *The right side: what's fitted* (v0.9 E4); *… has no cut-out set*, *cut-out not set*, *No cut-out set*, *The right side: cut-outs and drilling* (v0.9 E5, E6); *Handle*, *Rotary*, *Lever*, *Length (mm)*, *… 's lever swings over …* (v0.9 E7); ~~*One surface*, *Side by side*, *Unfolded*, *Door from inside*~~ (v0.9 E8, gone with v0.9 E12); a surface's *Scale on paper*, *Arrange as net*, *Locked in place* and *· locked* (v0.9 E12); ~~the browser's *Panel* and its *… surfaces*~~ (v0.9 E15, gone with v0.9 E119); *Names* and *Guides* as icons (v0.9 E16); *Panel…*, the Panel window's *Enclosure*, *Rules of thumb*, *Panel data*, *Build notes*, *+ Row*, a table's *Shows* and *Panel… →* (v0.9 E14), *Panel data and build notes* (v0.9 E13), *3D…*, *Panel in 3D*, *Walls*, *Door shut*, *Door open* and trunking's *Depth (mm)* (v0.9 E18), ~~*Panel's rules of thumb, and the pack's fixings*~~ and a Panel data table's ~~*Heading*~~ go; *Panel's rules of thumb*, *Room from trunking (mm)*, *Spare rail (%)*, *Clear above*, *below*, *… nearer than … mm to trunking*, *… % spare, less than …%*, *… mm clear above has … in it* (v0.9 E9); *Build inventory* (~~*What's in the box*~~), *Checklist*, *Mark out*, *Drill Ø…*, *Screwed down*, *Rail and trunking*, *The door: label plates*, *Fixings, rail and trunking*, *Stud positions*, *DATUM*, *Pilot (mm)*, *Fixing inset (mm)*, *Fixing spacing (mm)*, *CL*, ~~*equal pitches …*~~ *… at … mm centres* (v0.9 E21), *level with Leaf 2*, *(part 1 of 2)* (v0.9 E10); on a part in Simulate, *I*, *0*, a flag's *F* and *N* (v0.9 E11); a signal's groups *Voltage*, *Current*, *Resistance (passive)*, *Potentiometer*, *Pulse*, *DC*, *AC*, each's *Other*, a reading point's *Measures* and *Type*, the points schedule's *Measures* and *Sensor type*, a DO's *Relay, changeover*, *Relay, NO only*, *Triac*, *Solid-state relay* and its terminals' *IN*, *NO*, *NC*, a DI's *Inputs*, *Volt-free, wets at*, *Reads* (v0.9 E61); Controller's ~~*Overview*~~ (v0.9 E67), ***Controller: set-up and channels*** in its place (v0.9 E312); ~~*GA sheet…*~~ and the badge ~~*GA*~~ go (v0.9 E1)
  - **Reworded by v0.9 E119 (18 Dec 2026):** ***Panel*** is the workbench (*Layout* before), and the browser's *Panel* goes; a ***Layout sheet*** is what a spare sheet was, a sheet of annotations with views and details of the panel on it, and *Spare sheet* goes. v0.9's fifth build's names: *Top*, *Bottom*, *Wall C1|C2*, its *left face* and *right face*, *FROM ABOVE*, *FROM BELOW*, *Backplate C2+3*, *Door C1:R1* (E85, E91, E150); *Split across*, *Split down*, *Merge*, *Match the doors*, *Add wall*, *Remove wall*, *Add backplate*, *No backplate* (E90); the panel's views *Net*, *Door*, *Backplate*, *Field* (E116); *Handle colours* (E98); *Door edge clearance* (E96); *Style* with *22 mm*, *Cam switch*, *Rotary*, *Modular* (E151, E158); *Illuminated* (E156); *Show pan ways* (E153); *Number by terminal* (E162); *Export picture…* (E155); *Place on a sheet…*, *Retake* (E159); *Clear* (E132); *Mark-out spacing* (E109); *Font* (E149).
- ~~**R41. What the modifier keys mean,** wherever they're used. *E206 (to build) turns this round: Ctrl for fine control, Alt for the alternative, Shift for the bigger step and selecting, and keys people already know keeping their meaning. Rewritten when it's built.* A new use fits one of these, or an entry says why not.~~
  - ~~**Shift:** a bigger step (a nudge: 2 units in Draft, 5 mm in Layout). Adds to or takes from a selection. In Layout, drag a box. Latches a push button in Simulate.~~
  - ~~**Ctrl:** a finer step while dragging a label, a rail's colour code or a coil's table (half units; a quarter for a code). Adds to a selection. While placing, places this one and picks up the next.~~
  - ~~**Alt:** just there, for one drag or drop: no guides or distances, no butting on a rail, no snap midway.~~
  - ~~**Right-click:** Layout's align and distribute menu, the only right-click menu.~~
  - ~~**Esc:** cancel, then close the top window, then clear the selection.~~
  *Turned round by E206, 8 Dec 2026 (v0.8.x9): Ctrl is fine control, Alt the alternative, Shift the bigger step and selecting.*
- ~~**R41. One scheme for the modifier keys,** wherever they're used (E206, 8 Dec 2026): **Ctrl is fine control, Alt the alternative, Shift the bigger step and selecting.** Keys people already know keep their meaning. Every modifier and short key is a row of one table in the program (`src/web/keys.ts`), and code reads them only through it (the bottom bar shows its rows as hints, E289; it was E207's box). A new use fits one of these, or an entry says why not.~~ *Reworded by E357 (v0.8.x16, step 8): a Text gains Ctrl's fine control.*
- ~~**R41. One scheme for the modifier keys,** wherever they're used (E206, 8 Dec 2026): **Ctrl is fine control, Alt the alternative, Shift the bigger step and selecting.** Keys people already know keep their meaning. Every modifier and short key is a row of one table in the program (`src/web/keys.ts`), and code reads them only through it (the bottom bar shows its rows as hints, E289; it was E207's box). A new use fits one of these, or an entry says why not. **A Text dragged by itself is fine control too** (E357, 14 Dec 2026): it moves freely, as a label does, Ctrl snapping it to half units.~~ *Reworded by E365 (v0.8.x16, step 9): Shift+click steps a selector back in Simulate.*
- **R41. One scheme for the modifier keys,** wherever they're used (E206, 8 Dec 2026): **Ctrl is fine control, Alt the alternative, Shift the bigger step and selecting.** Keys people already know keep their meaning. Every modifier and short key is a row of one table in the program (`src/web/keys.ts`), and code reads them only through it (the bottom bar shows its rows as hints, E289; it was E207's box). A new use fits one of these, or an entry says why not. **A Text dragged by itself is fine control too** (E357, 14 Dec 2026): it moves freely, as a label does, Ctrl snapping it to half units. **Shift and a click steps a selector back in Simulate** (E365, 14 Dec 2026): the same step backwards, as Shift+Tab is, a key people already know; Alt and a click already latches a push button there.
  - **Kept, as people expect them:** Shift+click and Ctrl+click add to or take from a selection; Shift and a drag on a layout boxes; Ctrl+Z, Ctrl+Y, Ctrl+S, Ctrl+A, Ctrl+D and Ctrl+V.
  - **Ctrl, fine control:** everything dragged on a schematic sheet (a label, rating, tag, rail's name or colour code, coil's table, wire's text, plant's mark) moves freely and snaps to half a unit with Ctrl (E217). A layout drag goes in 5 mm steps, 1 mm with Ctrl. **A layout never lands on half a millimetre** (v0.9 E2): what a builder measures is whole after every move, drag, nudge or typed value.
  - **Alt, the alternative:** placing in Draft, Alt and a click places and keeps placing; placing on a layout, Alt and a click places and picks up the next; Alt and a drag pulls a coil's tag out of its box; in Simulate, Alt and a click latches a push button, leaves a contactor in and flags a timer at once; dragging on a layout, Alt turns the helpers off (no guides or distances, no butting on a rail, no snap midway). Alt on its own stays on the sheet.
  - **Shift, the bigger step:** the arrow keys (Draft 2 units, a layout 5 mm) and scrolling in a number box (ten steps).
  - **Ctrl and Alt together** where both apply: a layout drag in 1 mm steps with the helpers off.
  - **Right-click:** Panel's align and distribute menu, the only right-click menu.
  - **Esc:** cancel, then close the top window, then clear the selection.
- **R47. The interface's colours come from one palette; a component's style writes none in place. The sheet isn't themed** (E260, 10 Dec 2026). The palette (`src/web/palette.css`) names about thirty colours (29 with E288's filled button and its text), and each theme is one set of values for those names, Dark's read from Dark+ (E288); a test fails where a component's style writes a colour of its own. Paper, ink, Colour check's and Simulate's colours are the drawing's, not the theme's (R22), and print and PDF are white paper and black ink whatever the theme.

- ~~**R49. Design is edited in place and has no Properties column** (E292, ruled 10 Dec 2026). A picked plant's settings are the block on its page, a picked point's the strip at the foot of the page (in Equipment and in Controller alike), and a picked module's, slot's or the controller's the strip under the rail; no card changes size. Draft and Layout keep Properties.~~
  *Reworded by E320 and E321, 11 Dec 2026 (v0.8.x13): a point opens in a panel from the right; a plant's terminals fold at its foot.*
- ~~**R49. Design is edited in place and has no Properties column** (E292, ruled 10 Dec 2026; reworded by E320 and E321, 11 Dec 2026). A picked plant's settings are the block on its page, and its terminals a line at the page's foot that folds open. A picked point's settings are a panel at the right, over the page, there only while a point is open (in Equipment, and a channel's in Controller). A picked module's, slot's or the controller's are the strip under the rail. No card changes size. Draft and Layout keep Properties.~~
  *Reworded by E348, 14 Dec 2026 (v0.8.x16): every view a list, a page and its fly-out; no strip under the rail.*
- ~~**R49. Design is edited in place and has no Properties column** (E292, ruled 10 Dec 2026; reworded by E320 and E321, 11 Dec 2026, and by E348, 12 Dec 2026). Every Design view is a list, a page and its fly-out. A picked thing's settings are its page and its fly-out, on every view: the fly-out stands beside the page where there's room and lies over it where there isn't, and Esc or ✕ closes it. A plant's terminals stay a line at its page's foot that folds open. A module's and a channel's settings are set as a point's are, in the fly-out, not in a strip under the rail. Draft and Layout keep Properties.~~

- **R49. Design is edited in place and has no Properties column** (E292, ruled 10 Dec 2026; reworded by E320 and E321, 11 Dec 2026, by E348, 12 Dec 2026, and in part by v0.9 E54, 15 Dec 2026). Every Design view is a list, a page and its fly-out. A picked thing's settings are its page and its fly-out, on every view: the fly-out stands beside the page where there's room and lies over it where there isn't, and Esc or ✕ closes it. A plant's terminals stay a line at its page's foot that folds open. A piece of network equipment's ports are a card on its page, under the diagram, edited where they are, not in its fly-out. A module's and a channel's settings are set as a point's are, in the fly-out, not in a strip under the rail. Draft and Panel keep Properties.

- **R54. Design follows its pattern, P1 to P24** (v0.9 E319, ruled 21 Dec 2026; P1 to P10 from the Design review of 15 Dec 2026, `design-review-v0.9.md` §1; P11 to P23 from the UX review of 21 Dec 2026; P24 from the QA of 0.9.145, v0.9 E469). Every view, window, fly-out and step in Design, and, as v0.9's N11 ruled (23 Dec 2026, 18:05: *its rules are R54's*), Draft's and Panel's Properties, Devices, Check, Supplies, *To draw*, Schedules and Table:
  - **P1.** List, page, fly-out.
  - **P2.** The list's head holds the list's actions, then the search, then filter chips with counts.
  - **P3.** A list's rows: grouped under folding headings with counts; the tag bold, its description under it, its kinds as badges, Check's mark at the right where it has something to say.
  - **P4.** A page's head: icon tile, title, one-line summary; at the right, icon buttons that light while what they open is open. Widened by v0.9 E394: a page whose settings are few and short holds them in its head, on the summary's line, each edited where it's shown (the controller's page: its description, module count, *Spare IO wanted* and *Module views*).
  - **P5.** The ··· menu holds the now-and-then: *Delete* in red, last.
  - **P6.** Cards: icon, title, count, *?*, and the card's own action at its right.
  - **P7.** Row actions as icons, with badges for what's left to do.
  - **P8.** A local toggle where a thing lives (the terminals' fold).
  - **P9.** The fly-out: titled with its kind and its name, *Plant: U1-8*, *Point: Run* (E328; was *Set up: U1-8*), its line under it ending *Esc closes it*, a progress bar, a checklist of steps; tabs where it has more than one side.
  - **P10.** Edited in place.
  - **P11.** Trade words first, plain words underneath: *AI · Analogue input*, then *gives the controller a measurement*. The trade's term is what's picked; the plain line only explains it.
  - **P12.** A row's actions are icons, each with a hover hint naming it, and one icon means one thing everywhere.
  - **P13.** Buttons coloured by what they do: blue keeps your work (*Done*, *Apply*, *Save*, *Import*), red loses something (*Throw away*, *Delete*), plain changes nothing (*Cancel*, *Close*, *Back*). One blue button to a window. Its one exception: a window's close stays a red circle; a fly-out's is a grey ✕.
  - **P14.** A step is answered by a pick made by hand, which folds it and opens the next; *Nothing to add* always ends one (E289).
  - **P15.** A set-up ends with *Done*, blue, at its foot, *Delete*, red, at the foot's other end; ✕ keeps your work too; the button that opened it closes it (E305, E335).
  - **P16.** A header folds on a click anywhere on it; a button inside it does only its own job (E307).
  - **P17.** A list sorts by a *Sort by* choice, numbers as numbers, remembered on your machine (E297). Devices has no *Sort by*: its kinds in alphabetical order, each kind's devices by name (narrowed by v0.9 E470, ruled 25 Dec 2026, 15:43: it sorted within each folded kind alone).
  - **P18.** Several are picked the same way in every list, by tick boxes, Ctrl and a click ticking one, Shift and a click a range, and edited together: what they share, *(mixed)* where they differ, one undo (E325).
  - **P19.** What you need is made where you need it, without leaving what you're doing (E302).
  - **P20.** A thing's settings are a fly-out; a job across many things is a window (*Import*, *Duplicate*, *Suggest*, Check, Schedules, Devices). A fly-out, or the terminals' fold, closes by its ✕, Esc, or the button that opened it, never by a click elsewhere.
  - **P21.** A long list is one line a row wherever it's wide enough, and wraps down to fit where it's narrow, with no toggle (E318; turned round by v0.9 E428, ruled 25 Dec 2026, 08:51: it was *a long list has a Compact toggle*).
  - **P22.** One place for one thing: a table, a setting or a button is in one place, not two.
  - **P23.** Adding one of several kinds is a menu button, *+ Kind ▾*.
  - **P24.** Every list grouped under headings opens with its groups folded, their counts showing, *Expand all* at its head; what's unfolded stays so while it's open; kinds in alphabetical order (v0.9 E469, ruled 25 Dec 2026, 15:27 and 16:56: *you opt in to seeing a group of information at a time*). Properties' groups aren't a list and stay open.

## H. Files

- **R42. No backwards compatibility before release** (v0.5 A30). A change to what a file must hold moves `FORMAT_VERSION` on. A file of any other format is refused, naming the Ferrule it needs.
- **R43. Files made on test builds aren't kept** (ruled 4 Dec 2026). The examples and KS-01 are rebuilt with every format change.

## I. Words and references

- **R44. Standards named are your references.** Never write that Ferrule complies with one.
- **R45. Generic examples only.** No firms, clients, drawing numbers or product names from reference material, in the code, the docs or the examples.

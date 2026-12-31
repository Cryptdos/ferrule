# Design in rows and columns: the QA of 0.9.172, as ruled (v0.9 E680 to E824)

*Written 30 Dec 2026 for the seventeenth build, from the day's rulings. This note puts the entries in one place, by what they're about. **The entries say what's wanted:** where this note and an entry disagree, the entry wins and this note is corrected. Each was built on the design board as it was ruled and tried there the same day, so where an entry is ruled* as on the board*, the board's code is what it means.*

## 1. What changed, in a line each

- **Design is a spreadsheet with help** (E705, E715). Equipment, Parts, Network, the Devices window, Supplies, Schedules, Sheets and the Terminals table are each one grid, the same component, the picked row's property list beside it. The lists, pages and fly-outs they had are gone.
- **A point is said in one go** (E797, E724, E747): what it is to the controller (*IO type*), how it's carried (*Signal*), its terminals. Comms is an IO type.
- **A device holds what's true of every one of it** (E718, E719, E732): its points, its terminals, its mark, what it's powered by. Its plant follows it.
- **Controller is where IO is put** (E730, E731, E780): dragged, or suggested on the page itself, then its sheets placed.
- **Network is one table and its concept,** kept against what's wired (E792, E773).
- **Plant can be drawn in pieces,** each saying where the rest is (E743).
- **On the sheet** an earth, a cable, a size and a terminal each look what they are (E681, E684, E687, E757, E804).

## 2. The grid (E715, E735, E815; `DataGrid.svelte`)

One component for every table in Ferrule. Whoever owns it gives it columns, rows, what a cell says, what a cell takes, and one way to set cells (`onset`); everything below comes with that.

- **Moving and typing:** Enter keeps and goes down, Shift+Enter up, Tab across, Enter after a Tab back under where it began. An arrow leaves a cell typed straight into. Ctrl and an arrow to the edge of the data, Shift to pick, Page Up and Page Down, Shift+Space the row, Ctrl+Space the column.
- **Setting several:** a value set with several cells of its column picked goes to them all. The square at a pick's corner fills down or up; Ctrl+D fills down. A figure at the end counts on, a tag counts on past those taken, a channel takes the next free, anything else repeats.
- **Cut, copy, paste:** a block fills a bigger pick over and over. Past the last row it makes new rows, and whole rows, copied by their numbers, are always rows. With its headings, its columns go by name. Whole columns copy with their headings. It goes in the order the grid shows, from the first cell picked, as one undo; a cell that says it already is left alone. What's copied carries its cells as text, so a spreadsheet, or another project, takes them as they read (E758).
- **Rows:** picked by their numbers, dragged for several. Inserted, deleted, moved and duplicated from the right-click and by key; after a delete the row above is picked. On a whole row, *Delete* deletes it; on cells it clears them.
- **Columns:** width dragged, or fitted by pressing twice; every one starts fitted to what's in it (E727). Dragged by their headings, hidden and shown in *Columns*, frozen from the left (*Freeze up to*). Each grid keeps its own on the machine.
- **Sorting and filtering** from a column's heading. Typed, a filter shows the rows that contain the words, `!` leaving them out (E711); under it, the values to tick. **A sort or a filter stays put as cells are edited;** the heading pressed sorts again (E807).
- **Grouping** by a column (E761), its groups open shut.
- **Find and replace** lists every cell found, each one a way there; every one is lit in the grid (E715).
- **A dot in a cell's corner:** amber to do, red an error, a ring for what waits elsewhere (a channel). Pointed at, it lists what it stands for, each with an arrow to where it's put right (E738).
- **A cell that can't be typed in says why:** hatched where it doesn't apply, a lock where its device sets it, with the ways on (E732, E703).
- **A drop-down** says a few words beside each choice, has its colours' swatches (E784), and ends with its own way on (*New device…*, *Systems…*).
- **Its foot** says how many rows are shown and picked, and the keys that do something now.
- **A short grid** (`ShortGrid.svelte`) stands inside a page or a panel, as tall as its rows, with no frame.
- **A long one** draws the rows in sight and a few each side of them (`gridsight.ts`), so some thousands are as quick as a hundred. Nothing about it shows.

## 3. The property list (E705, 11:29 to 11:49; `PropGrid.svelte`)

- **A line a setting, 26 px each.** Pressing one only picks it; nothing moves. One with more to it has a ▸ at its left, opened by the ▸, by its name pressed twice, or with → and ←.
- **What's picked is explained under the list,** at one height, never with a scroll bar of its own (E778): what it's for, what it's set to, and where it's greyed, why and what would change it.
- **Several picked** share the list: one value where they agree, *(mixed)* where they differ, one undo for them all.

## 4. Equipment (E705; `PlantSheet.svelte`, `PlantGrid.svelte`, `RowPanel.svelte`, `RowSetUp.svelte`)

- **A row a point,** every plant in the order it's put in. The empty row at the foot starts a plant from any column; (+) on a *Point* cell adds a point.
- **Filters over it,** only what no column can say: *Not set up*, *Unallocated*, *To draw*, *Differs*, *Check*, each with its count.
- **Its panel** (*Details*, F4): the plant's own lines in the grid's order, then its points as tabs, the picked one's lines under them; *Set up*, *Expectations*, *Interlocks* and *Simulate* over it. A cell picked lights its line, and the other way about.
- **Systems** (E723) are put in order, renamed and taken off in *Systems…*; that order is To draw's, the schedules' and *Suggest*'s.
- **Descriptions** (E706, E722, E745, E753 to E755, E759): *Patterns* is a window: the shapes of tag, the pattern, what it gives. A letter before a description says what it is (*T* teaches, *I* inferred, *M* manual, *?* to set). A description that says its own tag says each copy's own.
- **A tag that's taken** counts on to the next free when it's pasted, and is flagged with the next one offered when it's typed (E720).

## 5. Parts and devices (E718, E719, E721, E732, E811; `DevicesView.svelte`, `DevicesWindow.svelte`, `DeviceProps.svelte`)

- **Parts** is one grid, by kind to start, *Differs* and *Check* its filters.
- **The Devices window** is a grid under its kinds' headings: *Name*, *Kind*, *Maker*, *Part number*, *Figures*, *Used by* and *Library*. The empty row makes one; the picked one's page is beside it.
- **A plant device in layers** (E718): *Powered*, *In the panel* and *On a network*, a tick each, what follows opening under it. Unticked, it isn't asked.
- **Its points and its terminals** are grids on its page (E719). Plant given it takes them.
- **Its plant follows it** (E732): its points, their kinds, signals and terminals are read on the plant and changed on the device. *Drop the device here* makes them the plant's own. A terminal that's wired is never taken away.
- **Terminal numbers hidden** is the device's, each plant able to have its own answer (E721).

## 6. A point (E797, E724, E729, E733, E747, E808, E809, E810)

- **IO type:** DI, DO, AI, AO, UIO on a channel; PWR (*Power input*, *Power output*, *Power in/out*, *Through*); COMMS.
- **Signal** is how it's carried:

  | Signal | AI | AO | DI | DO |
  |---|---|---|---|---|
  | Voltage | yes | yes | yes | |
  | Current | yes | yes | | |
  | Resistance | yes | | | |
  | Volt-free | | | yes | |
  | Pulse | | | yes | |
  | Relay | | | | yes, by itself |
  | Straight to the module | yes | yes | yes | yes |
  | Via a relay | | | yes, but a pulse | yes |

  A power point's is its voltage, a COMMS point's what it speaks, listed under *LAN*, *Bus* and *Lead*. What's typed is read for what it is; only what says nothing is flagged, and kept.
- **Goes to** is asked where there's a choice: a contact or an output, straight to the channel or by a relay. *Panel only* is set in Equipment.
- **Terminals** are written in the cell or picked from the usual sets for what it is; ▸ has them as a grid. A common named as another point's is that one, shared; a volt-free contact's is offered, never taken by its name.
- **A controller's channels know what their terminals do** by themselves (E747), and their signal from the point on them (E788).
- **Expectations and interlocks** are rows and lines (E810): *What*, *Should be*, *When*, *Is*, *And / or*, *Also*, *Is*, *Why*. A point's own are tabs in its panel; the project's are a window with *Now* while Simulate runs.
- **Check** says a point wired to nothing once (E808).

## 7. Controller (E730, E731, E739, E748, E751, E780, E788, E789, E793; `ControllerSheet.svelte`)

- **One page:** *Unallocated* at the left by system, narrowed by IO type, system and signal; the modules in the middle in rail order, a channel a line; what's picked at the right.
- **Dragged:** a point, several, or a system, on to a channel, between two, on a module or the controller; what's over goes on to the next module that takes it. Each channel says what it'd get before it's let go.
- **Suggest** shows what it'd put on each channel, faintly, on the page: its settings and what it comes to at the right; taken one at a time, a module at a time, or all.
- **A module's terminals** are the grid a plant's are, *Generate* at its left. Its channels and its terminals are one thing: either changed, the other follows (E748).
- **A host, an adapter or a power supply** is set up by what it has: its power, and how many ports of each kind (E751).
- **Place sheets…** makes the host's sheet, the IO module overview and a sheet a module, shown first, one undo (E780). It draws the modules alone.
- **A relay's icon** beside a channel says its point goes by one (E793); an output's line says what switches it, *Relay* or *Triac* (E789).

## 8. Network (E734, E762, E764, E771 to E773, E792, E796, E799, E800, E805)

- ***Concept | Draft | Grid*,** one page. **The grid is one table** (E792): a row a network, a box, a device, a set or the controller, *Type* saying which, what's under what set in.
- **A network with no host** stands by itself with a chevron and *No host yet ▾* (E734). A box dropped on the controller before there's a LAN makes one (E762).
- **Against the sheets** (E773): *Compare with the sheets* marks what's still to draw (yellow) and what's wired another way than it can be (red). A patch point wired on Draft hangs where it's wired.
- **A bus's block** has the port's pair, its reference and its screen drawn once a wire's brought to them, and says its tags whole, every run and every gap (E771). A terminal takes its name from the wire on it, so nothing has to cross (E805).
- **The site's LAN** has a box on the sheet, an Ethernet socket for each uplink; where it comes from is typed or left off (E772, E796).
- **A patch point** has two ports, one each side of its cable (E764).
- **Place sheets…** opens the window Controller's does (E800). The *Draft* zooms as the *Concept* does (E799).

## 9. On the sheet

- ***Schematic*** is one workbench, its two modes *Draft* (the pencil) and *Annotate* (the text icon) (E794).
- **Plant in pieces** (E743): a view has *Shows*, a tick a point. Beside its break it says where the others are, reading up the page: *ENABLE ON 6-4*, *OTHERS ON 1-34* (E785, E795). *To draw* groups by IO module, one after another (E744).
- **A wire:** an earth wire is a wire of its own with its own cable, size and colour (E680), drawn in an even dash of its own (E681). A size and a cable print on the colour's side: cable, size, colour (E684); *Show size* is a leg's tick. A setting that can't show is greyed, saying why (E683). It lands on a rail where it's put (E750). On a rail or a block it takes that supply's colour by itself (E803). A data cable doesn't print its number (E768).
- **A field cable's mark** (E687): the part *Cable*, a slash on each of its cores joined by a line, or with *Screened* the loop; its type, cores and size said once. The cable schedule follows it, the rest *assumed*.
- **Every terminal keeps its own number,** whatever supply it's on (E804). A numbered terminal's box stands just off the edge, square-cornered (E757).
- **Cut** (Ctrl+X) moves parts to another sheet with their wiring (E756).
- **The controller map** can show its IO (E742). A controller's modules are drawn one height (E752). Ports aren't headed where they say what they are (E779).
- **The title block's top row** is clear of its border (E775).

## 10. Terminals, supplies, schedules and the rest

- **The Terminals table is the grid** (E774), its order the rail's, never sorted. **A jumper** goes across feed-throughs and disconnects on one strip, keeps what it joined as rows move, and in 3D runs straight along at one height (E783, E760, E798).
- **A strip** is set in the terminals schedule, for one or many, and typed on one in Draft is carried on at once to the ones after it (E806).
- **Schedules** are on Equipment's grid (E807); test sheets and a device's interfaces are short grids (E817).
- **Supplies** is one grid, a row a conductor (E812), opened at the part's own from its Properties (E777).
- **Sheets** is a schedule that's typed (E824): *Title*, *Type*, *Boundary*, its number its row's; a set of them typed or pasted before there's anything to draw, moved, duplicated and deleted from here or the Browser alike.
- **Renumber**'s preview, **Templates** and the project's **revisions** are grids (E813, E814, E816). Dates have a calendar (E776).
- **Import / Export** is one page in the grid's own columns, out and back as Excel or CSV, reviewed on the grid (E767, E786).
- **Windows** open clear under the bars (E791); what's refused is said in amber over every window (E763).

## 11. Simulate and Check

- **A volt-free input has a loop of its own,** out through the contact and back into its common (E801).
- **Check** reads a knife or a fused terminal as a plain join (E782), a universal channel by the point on it (E746), and says where a supply comes in when a rail on it is fed by nothing (E802). *New* is counted apart from its level (E726).

## 12. The file

The format moves once. It holds what these need: a leg's own size and cable and *Show size*; a cable's mark; how far beside straight a wire lands; a device's points, mark, layers and tick; which of its device's points a plant's is, and a plant's own answer to hidden numbers; an analogue point's *Signal* as what carries it, a counted input's *Pulse*, a COMMS point's own protocol; a pattern's parts taken apart or left out, and a shape with no number; a plant view's points; a jumper's teeth; a bus's block and the site's LAN's box; *Suggest*'s spare. Nothing older is opened (R42).

## 13. Rules turned round

- **R28** goes: each of a plant's points is drawn once; its views are its pieces, and each says where the others are (E743).
- **R48** says plant follows its device; a drawn part still takes its device's by hand (E732).
- **R49** and **R54**'s P1, P17 and P24: Equipment, Parts, Network and Controller are a grid or a page with a panel, not a list, a page and its fly-out (E705, E730, E792).
- **R59**: the network's one table, not four (E792).
- **R10**, for a controller's modules alone: a channel's terminals know what they do (E747).
- **Added:** what Ferrule works out or greys says why, and what would change it (E703).

## 14. Not in it

Formulas, merged cells and columns of your own; placing the IO on the modules' sheets (R17 stands); the *Symbols* tab (E781, to rule); wire numbers from a source (E586, paused).

# Design: a review against Equipment

*15 Dec 2026, on build 0.9.13, at your asking: Equipment is the strong design in Design, and the other views don't follow it. This note takes Equipment apart, then goes view by view through the rest of Design, saying where each falls short and what brings it up to Equipment's level. Each change is an entry in `enhancements.md` (E41 to E58). Where this note and an entry disagree, the entry wins.*

*Swept on KS-01 and CP-02 in the dark theme, 1920 × 1080, with your screenshots of the same evening.*

## 1. What Equipment does well: the pattern

These are what every view of Design copies. Numbered so the entries can cite them (*P3*).

- **P1. List, page, fly-out.** A list on the left, the picked thing's page in the middle, and its settings in a fly-out on the right. The fly-out is there only while it's asked for.
- **P2. The list's head holds the list's actions.** *New system*, *New plant* at the top; then the search; then filter chips with their counts (*All*, *To draw 0*, *Unallocated 6*, *Check 12*, *No device 31*). Nothing for the list sits at its foot.
- **P3. The list's rows.** Grouped under folding headings with counts (*Panel 14*, *No system 32*). Each row: the tag bold, its description under it, its kinds as small badges (*PWR*, *DI ×2*), and a count badge at the right where Check has something to say.
- **P4. The page's head.** An icon tile, the tag as the title, a one-line summary under it (*Supply fan · 3 points*). At the right, icon buttons, each a toggle that lights while what it opens is open: *Set up* (the fly-out), *Terminals* (the fold at the foot), and *···*.
- **P5. The *···* menu** holds what's needed now and then but not often enough to clutter the head: *Duplicate ×n…*, *Save as template…*, *Delete* (in red, last).
- **P6. Cards.** Each a block with an icon, a title, its count and a *?* for help, and its own action at its right (*+ New point*). A card's table fits its rows.
- **P7. Row actions as icons, with badges.** A point's *Set up · Exp · Int* are three icons in a column; a number badge on one says how much is left to do.
- **P8. A local toggle where a thing lives.** The terminals fold at the page's foot, shown as a line of chips when shut; the head's *Terminals* button opens the same fold.
- **P9. The fly-out.** An icon, *Set up: U1-8*, the thing's kind and *Esc closes it* under it, ✕ at the right. A progress bar, *7 of 7 set*. A checklist of steps: each done step a row (✓, its name, its value, *Change*), the open step a numbered card with its choices as chips or a list. Tabs where it has more than one side (a point's *Set up*, *Expectations*, *Interlocks*), each with its count.
- **P10. Editing in place.** A table's cells are edited where they are (the terminals' table), not by opening something else.

**A second model: the Supplies window** (15 Dec 2026: "a beautiful UI, very good and well implemented"). It follows the same pattern inside a window: its list (*Built in*, *Supplies · 7*, each row with its conductors' colours as dots), *+ New supply* at the list's head; a page with an icon tile, title and summary, *Set up* and *···* at its right; one card, *Conductors 2*, with *?* and its action (*+ Switched line*) at its right, and its table edited in place (names, tags, *Mark with name*, colours, sizes). The Devices window (E43) and the Expectations window (E60) take this as their model.

## 2. Design's bar

**As built:** the views as tabs (*Equipment*, *Parts*, *Controller*, *Network*), then *Check* and *Schedules* pushed to the far right. Everywhere else in Ferrule a bar's buttons follow on from the left. There's no *Devices* button: the devices are reached through Parts' list head, and open as a tab inside Parts. *Place as sheet* and *Export PDF* sit on a network's page head.

**To be:** the bar's buttons follow on from the left after the views, as other bars' do: *Check*, *Schedules*, *Devices*, then *Place as sheet* and *Export PDF* (enabled where the view has something to place or export). **E42, E43.**

## 3. Check

**As built** (v0.8 E348): in Design, Check opens as a side bar on the right, in the fly-out's place; elsewhere it's a window. Open in Design, it lies over a point's or a plant's fly-out, so you can't have both. Its look is newer than the window's: coloured chips (*All 64*, *Errors 1*, *Warnings 63*, *Info 24*), *Hide info*.

**To be:** Check is a window everywhere, the same window, with the side bar's look; the side bar goes. *Show* and *← Back to Check* stay as they are. **E41.**

## 4. Parts and the devices

**As built:**

- Parts' list follows P2 and P3 well (*New device*, *Devices*, search, chips, folding groups with counts and *left* counts).
- Parts' page has one card, *Device*, with a list to pick one and a *Set up* link; the head has a *Set up* icon and a *Go to it* text button side by side. The link and the icon do the same thing.
- *Devices* in the list's head turns Parts into two tabs, *Parts* and *Devices*, with the devices' own *Project* and *Library* tabs inside: tabs in tabs, which you voted against. Everywhere else the Devices window is a window.
- The devices' list has no tint behind it, so it doesn't read as a list that scrolls.
- **A device's page hides its kind's own section** for an isolator and every kind that sets nothing else on its part: E7's *Handle* and *Lever length*, E3's *Mountings* and E9's *Clear above*, *below* are in it, so none of them can be set on KS-01's isolator. The cause is the section's condition (`DeviceProps.svelte`: shown only where the kind drives a non-electrical field, or is a lamp, push button, selector, earth bar or plant).
- *Suits*, the list of device kinds, has grown to twenty-odd kinds in no order.

**To be:**

- The Devices window, opened from Design's bar as from everywhere else; Parts' *Devices* tab goes. **E43.**
- Every device's page shows its kind's section, with whatever its kind sets on its part. **E44.**
- *Suits* in alphabetical order under group headings (*Coils and relays*, *Protection and switching*, *Terminals and strip parts*, *Power*, *On the door*, *Other*). **E45.**
- A list's scroll area a shade lighter than the panel round it, in both themes, so it reads as a list. **E46.**
- Parts' page: its head as P4 (*Set up* and *···*, no text button among the icons; *Go to it* into *···* or a link on the card); the card's *Set up* link goes, the head's icon does it. **E57.**

## 5. Controller

**As built:**

- The list: *+ Module*, *Unallocate*, *Suggest…* at its head (P2), *Unallocated* points, then the controller's modules. Good.
- The page: the rail as tiles across the top; with no module picked, *Pick a module in the list or on the rail to see its channels* and an empty page. **The overview of every module's channels at once has gone**: before v0.8 E348 you could see the controller's whole IO at a glance, and you found it the better design.
- A module's page: its head (P4, *Set up* only), its *Channels* card. Its *Move ←*, *Move →*, *Terminals…* and *Delete* are in the fly-out, under its steps. You wanted them in sight, above the channels.
- A module's *Device* step offers devices that aren't modules (*Energy meter*, *Filter fan*): a device whose *Suits* is *Anything* (no kind) is offered to every part, by design (the same cause as E32's terminals).

**To be:**

- The controller's overview: picking the controller, or nothing, shows every module side by side with its channels, as before; picking a module goes to its page. **E47.**
- A module's head as P4: *Set up*, *Terminals*, and *← Move*, *Move →* as icon buttons in sight; *Delete* in *···* (P5). **E48.**
- A terminal, a module and network equipment are offered only devices of their own kind, never an *Anything* device (one with no kind), in every *Device* list. **E49.**

## 6. Network

**As built:**

- The list: *+ Network* at its head, then *Networks* and *Network equipment* in folding groups (P3). ***+ Add equipment…* is at the list's foot**, not with *+ Network* (against P2).
- A network's page: its head, the diagram as an untitled card, then *Devices on it*. *Devices on it* is a set height, whatever its rows.
- A network's fly-out: *Protocol*, then *Kind*, *LAN* or *Bus*, both offered whatever the protocol (M-Bus can't be a LAN).
- A piece of equipment's page: a read-only *Ports* table at the top, then the diagram; its ports are edited in a fly-out beside it (kind, name, *Powers it*, ✕, *Add*). Two places for one table: overkill.

**To be:**

- *+ Add equipment* beside *+ Network* at the list's head. **E52.**
- *Devices on it* fits its rows, with a sensible least height. **E51.**
- *Kind* offered by its protocol: an Ethernet protocol a LAN, a serial one (RS-485, M-Bus) a bus; where only one fits it's set and not asked. **E53.**
- Equipment's ports a card under the diagram, as *Devices on it* is, edited in place (P10): kind, name, *Powers it*, ✕, *Add*. No fly-out for the ports; the equipment's other settings (kind, device, description) in its head's *Set up*. **E54.**
- The diagram a titled card (P6). **E57.**

## 7. Equipment's own loose ends

Equipment is the model, but the sweep and your screenshots found these:

- ***Tag* by *Renumber* with prefix *Other…*:** the box to type the prefix doesn't show. **E55.**
- ***Mark*:** eleven chips in a loose wrap, and nothing shows what each draws. A grid of tiles, each with its mark's symbol under its name, as the mark will be drawn. **E56.**
- **The *Device* step's list** is every suiting device in no order, with no search: long on a real project. Sorted by name, with a search at its top (and E49's filter). **E50.**
- **A point's fly-out runs two sentences together:** *…its device's, Supply fan drive 230 V.Set on its device.* (no space). **E58.**

## 8. Rules this turns round

- **R49** (Design: every view a list, a page and its fly-out): in part. Network equipment's ports are edited in place on its page, with no fly-out for them (E54). The rest of R49 stands.
- **R12** (*Parts' Devices opened in Design*): reworded. In Design, the devices are the Devices window, from Design's bar (E43).
- **v0.8 E348's calls** (in v0.9's *Carried from v0.8, to rule*): Check in the fly-out's place is turned round (E41); the bar's buttons are no longer pushed right (E42); *Place as sheet* and *Export PDF* move from the page's head to the bar (E42).

## 9. Suggested order

The fixes first, as they unblock testing: E44 (the device's hidden section: E7's handle can't be set without it), E49, E55, E58. Then the bar and the windows: E41, E42, E43. Then the views: E47, E48 (Controller), E51 to E54 (Network), E45, E46, E50, E56. E57 last, as the sweep's finish, with a pass of screenshots of every view beside Equipment's.

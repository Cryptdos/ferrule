# v0.9's thirteenth build: the property grid in Properties and Devices, and three tweaks ruled while it ran (5 items, three PRs, one build)

*Written 25 Dec 2026, on the user's word (05:58: in and built, as a build of its own), to build the two entries the twelfth build parked (`design-v0.9.x11.md` §6, published as v0.9.142): **E414** and **E415**, in the list's section* N11 and N1*, with the ruling of 25 Dec 05:58 logged under E414. It follows the twelfth build straight on; nothing else comes into it.*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md` (R1 to R54). R54's scope reaches Draft's and Panel's Properties and Devices, as N11 ruled (widened in the twelfth build's PR 3).
2. The list: **E414** and **E415** in full, with their rulings of 23 Dec (18:05, 18:17) and 25 Dec (05:58). Search the archive with it for what they meet: **E404** (the property grid and its editors), **E383** (the parent list), **E225** (a device picked or made as it's drawn: `DeviceBox`), and each earlier entry a section of Properties or Devices cites.
3. The twelfth build's §6: its two bullets that parked these, and why they're a build of their own.
4. `docs/functional-specification.md`: the statements of Draft's Properties (DR-), Panel's (GA-) and Devices (DV-).

**Mock-ups,** in `docs/mockups/` since the twelfth build's step 0, rough concepts (what goes where, not the look): `n11-props.png` (E414: a coil's page, *Part*, *Tag and text*, *Device*, *Terminals*, *Contacts*, *Look*), `n11-devices.png` (E415: the list *Compact*, a relay's page) and `property-grid.png` (the grid's look, E404's).

## 2. Ground rules

### How the PRs go (as the twelfth build's)

- **Two PRs, by theme** (§3), in order; each entry a commit of its own, named for it, E414 split into commits named for it (*v0.9 E414: Draft's parts (1 of n)*); PRs merged with a **merge commit**; the whole test run once before each PR goes up.

### Rules

- **The version** goes on from `0.9.142`: PR 1 is `0.9.143`, so the build was to be `v0.9.144`; with a third PR for E428 and E429, ruled while it ran, it's `v0.9.145`.
- **No rule is added.** R54 stands as the twelfth build widened it, but for **P21, turned round by E428** (ruled 25 Dec 2026, 08:51, in PR 3): a long list is one line a row wherever it's wide enough, wrapping where it's narrow, with no *Compact* toggle.
- **Each property's selector** (ruled 25 Dec 2026, 05:58, *follow the terminals' page*): a **selection row** (E404's *choices*) for a small fixed set of short choices, about five at most (*Field · Panel*, *AC · DC · Either*, *Levels 1 · 2 · 3*); a **steps bar** (E404's *steps*) for ordered values on a fixed, standard series (wire sizes); a **drop-down** for a longer list, or one that grows from the project (systems, supplies, devices, coils), **and for a rating** (06:01: makers' ratings vary, *1, 3, 5, 6, 10 A*, so a rating is a number typed, or a drop-down where the app offers its own, never a bar); a **tick** for on or off; a **number** for a free figure, with its unit; **swatches** for colours.
- **A list made ready, or a combo** (ruled 25 Dec 2026, 06:26: *streamline data entry and properties setup*): a setting whose values come from a list (a standard series: ratings, voltages, cut-outs, curves; or one that grows from the project and the library: makers, part numbers, protocols) is a **combo**, the grid's new editor: typed as any figure or words, or picked from its list, opened by its ▾ under the row, which typing narrows. **The hierarchy trickles down:** what's set higher narrows what's offered under it, as the terminals' page narrows *Family*, *Size*, *Levels* (E404): what a device suits, the rows it has and its ratings; its maker, its part numbers; AC or DC, its voltages; a part's kind, the devices it's offered.
- **A combo is a drop-down** (ruled 25 Dec 2026, 07:02: a list under its row, a rating's, takes too much room): typed, or picked from its list dropped over the rows, one item a line.
- **WPF's look, clean and simple** (ruled 25 Dec 2026, 06:46, with a picture of WPF's grid): no boxing round every value; a value reads as plain text, its editor's box showing only on hover and while it's edited; every editor fills its value's column to the same edge, its unit and a combo's ▾ inside it, so the columns are one width; a selection row keeps its options (*– 1 2 3 4*) with **a box round only the one picked**, a combo's list the same.
- **Names on a device's page** (ruled 25 Dec 2026, 07:20 and 07:21): *Takes* reads ***Voltage***; *AC, DC or Either* and *AC or DC* read ***Current flow***; ***Poles*** are boxed options for every kind, as *Current flow*'s are; *What it is* (the list's column, the page's first category) reads ***Description***.
- **What's impossible for its kind isn't offered** (ruled 25 Dec 2026, 07:44: *a transformer is AC only*, and a logic sweep of the settings): a choice no device of its kind can have is greyed, its why on hover, and the choice that fits suggested while none is picked (V3: never set for it); a value saved before that breaks it is said in amber.
- **A selection row only where it fits one line; else a drop-down** (ruled 25 Dec 2026, 08:24: *Where, Fixing and Symbol should all be drop-downs: they don't work well as selections, too much space taken up*): in a part's and an item's Properties, a few short choices are a selection row only where they fit one line of the narrow panel; a plate's symbols are a drop-down under their headings.
- **A setting is presented once what it needs is set** (ruled 25 Dec 2026, 08:00: *BBMD etc. only presented as options once the required option is set*): the hierarchy trickling down (06:26) to whether a row shows at all; one set before what it needs stays, in amber, saying what it needs.
- **The grid's editors grow, once, in PR 1,** so both entries add rows, not code (E404's ruling): **multi-line text** (a device's notes), **pictures** (a device's pictures, added and taken off), and **a row holding a window's own editor** where no simple one can (a selector's positions table, a part's device picker, a wire's sizes table): drawn in the value's place, or across the row where it's wide, its why in the pane as any row's, searched and folded with its category.
- **Everything each section edits today is kept:** every control, choice, check, link and hint of `Props.svelte`, `GaProps.svelte`, `DeviceProps.svelte` and the Devices list comes over, as a row, a row's why in the pane, or a row's mark. The tests that read their markup are brought to the rows, each kept to the ruling it holds.
- **The file format doesn't move.** **R45:** nothing of a job's, no maker. **No library is added.**

## 2a. Where the entries meet

- **One property grid:** both add rows to E404's `PropGrid`; the editors PR 1 adds serve PR 2.
- **A part's *Device* row** (E414) is E225's `DeviceBox` held in a row; *Go to device* opens E415's page for it.

## 3. The order of work

| PR | Version | Entries, in order | Moves on a print |
|---|---|---|---|
| 1. The grid's editors and Devices | 0.9.143 | Step 0, E415 | None |
| 2. Draft's and Panel's Properties | 0.9.144 | E414, E427 (ruled 08:45) | None |
| 3. The lists and Panel's bar | 0.9.145 | E428 (ruled 08:51), E429 (ruled 09:21) | None |

No sheet, pack page, plate or layout moves: all are windows, lists and bars. A moved pixel is a fault.

## 4. Each PR

### PR 1: step 0; E415

- **Step 0:** `CLAUDE.md` names this plan as the one being built; `bun run bun:check` (its line in §6); the ruling of 05:58 logged under E414 and E415.
- **E415:** the grid's three editors; the Devices list on E383's parent list, *Compact* (P21) and its columns named *Name*, *Description* (07:21; the entry's *What it is*), *Used by* and Check; a device's page as the grid's rows, in its categories (*Description*, *Electrical*, *Size and print*, *Terminals*, *Notes and pictures*, and the rest it has).
- *To look at once built:* the Devices window, *Compact* on and off; a relay's page; a pan assembly's; a module's.

### PR 2: E414

- **Draft's Properties:** each kind of part's settings as the grid's rows, in categories (a coil: *Part*, *Tag and text*, *Device*, *Terminals*, *Contacts*, *Look*); values only, the why in the pane; ■ set here, □ from elsewhere (its symbol, its device, Renumber); several picked, *(mixed)*; terminals and contacts as collections opening in place, a contact's place a ↗ link to it.
- **Panel's Properties:** each kind of part placed on a surface, the same way.
- *To look at once built:* each kind of part in KS-01, one picked and three; on Panel, a rail, a duct, a device, a door, a detail frame.

## 4a. What was checked before the build

- E404's grid: its editors (*text*, *number*, *select*, *tick*, *choices*, *steps*, *colour*, *read*, *link*, *collection*), its marks and *(mixed)*; the terminals' page (`termpage.ts`) uses *choices* (*Levels*, *Two on*, *Markers*) and *steps* (*Size*).
- The forms: `Props.svelte` (1,500 lines), `GaProps.svelte` (1,007), `DeviceProps.svelte` (1,045), `DevicesWindow.svelte` (612). The tests that read them: 82, 28, 30 and 12 files.

## 5. What's built as drafted

1. **E415:** the list's columns and *Compact*'s look; the categories each kind of device has beyond the ruled five.
2. **E414:** the categories each kind of part has beyond a coil's; which sections' controls became rows, which a row's why, which a held editor.
3. **The selectors:** which is chosen for each row, by 05:58's rule.

## 6. Changed during build

*Step 0 (PR 1).*

- **Bun:** `bun run bun:check` says *Fixed at Bun 1.5.0 (package.json's packageManager). That's the newest, out 18 Dec 2026.* Nothing to take up.
- **CLAUDE.md** names this plan, and says a build ends with its own report (the kickoff's three-build wording is history).
- **Eight rulings came while the build ran,** each logged under E414 or E415 in the list and in §2, and built to: **06:26** (lists made ready, combos, the hierarchy trickling down), **06:46** (WPF's look, clean: a box round only the option picked), **07:02** (a combo a drop-down, not a list under its row), **07:20** (*Voltage*, *Current flow*, poles boxed), **07:21** (*Description*), **07:44** (a transformer AC only; a logic sweep), **08:00** (a setting presented once what it needs is set) and **08:24** (*Where*, *Fixing* and *Symbol* drop-downs), 07:20 to 08:00 on a device's page, in PR 1, and 08:24 in Panel's Properties, in PR 2. Asked at 07:06 whether *(mixed)* shows where several picked differ, as WPF's does: it does, the grid's since E404 (a box's placeholder, a drop-down's first line, a half-ticked box, a selection row with none boxed).

*E415 (PR 1).*

- **The grid's editors** (§2): words over several lines and pictures, as ruled; three more the page needed to keep all it edits, decided here: **a held editor** (the caller's own in a row: *Suits* under its six headings, a module's digital inputs, a plant device's terminals table, a selector's positions table, *Used by*'s links); **an action done in place** (a link without ↗: *Back to the usual*, *Size from its parts*, *Same as all*, *Clear: take everything*), as ↗ means going somewhere; and **a value still to set in amber** (`warn`), for *Current flow* with nothing picked, as the page's amber note was (E404's `alert` is a fault's red). And **the combo** (06:26; a drop-down, 07:02): typed, or picked from its list dropped by its ▾ or ↓ over the rows, one item a line, on the page's body so the grid's scroll never cuts it off; typing narrows it, ↑ ↓ move along it, Enter or a click picks, Esc closes it, and what's typed and not picked is kept as typed. (Built first as a list under its row, its items a wrap of buttons: ruled out at 07:02 as taking too much room.)
- **Which setting is which editor** (§5's point 3, by 05:58, 06:01 and 06:26): **combos** for *Maker*, *Part number*, *Voltage* (*Takes* before 07:20, and its *to*, its DC), *Gives*, *Rating*, *Rated current*, *Prints*, *Cut-out*, a contactor's *Contact block's part*, *Ethernet speaks*, *RS-485 speaks*, *BACnet profile*, *Bus port takes* and a module's *Max current*; **selection rows** for *Current flow* (*AC · DC · Either*, or a supply's *AC · DC*), every kind's *Poles* (*– 1 2 3 4*, ruled 07:20; a count beyond four that the device or its kind's others hold boxed after them; before it, any kind but a breaker, an isolator and a fuse had a combo, as a relay can have more), *Built-in auxiliaries* (*None · 1 NO · 1 NC · 1 NO + 1 NC*, the terminals, *13 14* and *21 22*, in its why), each style, *Handle*, *Handle colours*, *Commons*, a pan's poles, pitch, incomer's poles and bars, and a setting a device gives its part with five choices or fewer; **drop-downs** for the longer (*Suits*, *3D model*, *Digital outputs*, *Thread*, *Set for*, each angle); **ticks**; **numbers** for a free figure (draw, efficiency, size, ways, clearances, how far it stands proud, a handle's size, a lever's length); **swatches** for a lamp's and a push button's colours.
- **The lists** (`devicelists.ts`): each a standard series, generic (the usual ratings by kind, supply voltages, cut-outs, a breaker's curves, a fuse's classes, protocols, BACnet's profiles), with what the project's and the library's devices hold, once each, figures smallest first. **The hierarchy:** *Suits* is moved to the top of *Description* (once *What it is*) (before it, after the part number), as it decides the rest; its maker narrows *Part number* (its kind's first, each with its device's name beside it); its current flow narrows *Voltage* and *Gives*; its kind narrows the ratings, poles, prints and cut-outs offered. A figure typed reads *2,5* as 2.5 and *24 V* as 24; words that aren't a figure change nothing (a number box couldn't take them; a combo can).
- **WPF's look** (06:46): a value plain until hovered or edited; every editor its value column's width, its unit and ▾ inside its box; a selection row's options plain figures with a box round only the one picked, the combo's list the same; *+ Pictures…* a link. **It's the grid's, so the Terminals window's block page takes it too.** A drop-down's words were cut at their foot in a row's height by the app's padding (the Terminals window's too, since E404): fixed with it.
- **Its categories are named, not numbered** (the entry's names, *What it is*, *Description* since 07:21, and the rest; `n11-devices.png` numbered them, as the terminals' page numbers its hierarchy). **Size and print** has *Width*, *Height* and *Depth* rows (*Body width* and so on where it has a front), its W × H × D once on one line. ***Used by*** is a category, its count its note, its links held in a row named *What has it* (the window's *Used by · n* heading went). A lamp's door devices' *Mounting: Door* is a read row; any other's *Mounting* a collection of ticks opening in place. A selector's or handle's angles are a drop-down a position, with *Back to the usual* an action. The page's grid fills the window's page column, its why pane in sight at its foot.
- **The list on the parent list:** the kind drop-down beside the search (`DesignList`'s words after the search); its filters as chips with counts in place of the *Show* drop-down; *By name* and *Most used* are *Sort by*'s *Name* and *Most used*, the same again reversing it, kept on this machine with *Compact* (on to start, as Parts'); `DesignList` gains `thirdWidth` so *Used by*'s column is a count's width. A row's chips are its words (*Maker A · RLY-24 · Voltage 24 V AC · Draw 2 VA · Poles 2*), cut short in their column with the whole on hover; what's not set, once an amber chip, is its *Check* mark, a count saying which on hover; *Same* and *Differs* are words beside its name. **A plain click picks a device and leaves the ticks,** as the window's list did (Parts' plain click replaces them, E386); Ctrl and Shift tick as P18's. **Its group headings no longer hold at the top while scrolled** (v0.8 E318's): the parent list's don't; Place parts keeps E318's. A case for you to judge.
- **Voltage, Current flow, poles boxed, Description** (07:20, 07:21): ***Voltage*** is the name wherever a device's voltage is named, so its chips (*Voltage 24 V AC*), Design's device set-up, a part's page and the sync's rundown say it too; nothing printed names it, so no print moves. A transformer's or a supply's page has two ***Current flow*** rows, one under its *Voltage* and one under its *Gives*, each following the voltage it says. ***Description*** is the Devices window's, its column and its page's first category; Parts' list, its Picked page and *To draw* still say *What it is*: a widening for you (§7). **A count of poles beyond four** can't be set on a device that holds none: a call for you (§7).
- **The logic sweep** (07:44), the device page's every setting against its kind: **a transformer's** *Current flow*, its voltage's and its *Gives*', **AC alone** (`AC_ONLY`, `devicelists.ts`), DC and *Either* greyed (*A transformer works on AC only: a power supply gives DC*), AC suggested while none is picked, a DC one saved before in amber, its lists AC's whatever's picked. The rest was found narrowed already: what a kind has at all (`deviceSays`: no voltage on a breaker), its ratings, poles, prints, cut-outs and lists by kind, voltages by current flow, *Separate AC and DC* only with *Either*, *Efficiency* 1 to 100 %, a range's top under its bottom dropped as it's read (`parseTakes`); Draft's and Panel's settings grey where they don't apply (DR-14). Found, and built on 08:00's word: **the network settings by what's spoken**. *Bus port takes* shows once its RS-485 port speaks a protocol, *BACnet profile* and *Can route between networks* once a port speaks BACnet, and *Can be a BBMD* once its Ethernet port speaks BACnet/IP. One set before what it needs stays, in amber, its ⓘ saying what it needs. Check reads none of them by what's spoken, so nothing it finds moves.
- **Several ticked devices aren't edited together:** the page is the picked one's, the buttons acting on the ticked, as before. P18's *edited together* for devices isn't in E415; a widening for you (§7).

*E414 (PR 2).*

- **A part's rows** (`partpage.ts`): each of its kind's settings a row, its editor by 05:58's rule. A setting typed as words that the project's parts hold (a rating, a strip, a cable) is a combo, the usual ratings first (06:26). One its device sets is read only, □ its device, and amber where the part's drawn otherwise. One that doesn't apply as it's set reads what it's fixed to. A number changes the drawing as it's typed (v0.9 E223), as its box did. **A small range of whole numbers** (a part's poles 1 to 4, auxiliaries 0 to 3) is a selection row, as a device's poles are since 07:20.
- **Draft's Properties** (`Props.svelte`): one part's rows in *Part*, *Tag and text*, *Device*, its kind's (a coil's *Terminals* and *Contacts* as collections, each contact's place a ↗ link; a lamp's; a plant view's; a pan breaker's) and *Look*. What no simple editor can be is held in its row: *Label* and *Legend* with their fields, the device box (`DeviceBox`'s `bare`), a selector's positions table, a contact's *Made in*, a note's text. **Several of one kind:** their label and the settings they share, *(mixed)* where they differ, then *Look*'s; kinds mixed, *Look*'s alone. `SharedProps.svelte` went, its rules now `sharedParamDefs`. A lamp's colour that its device sets is now left out of what several share, as a driven setting is: the old page offered it, found here.
- **What keeps its form:** a wire's, a section's, a cloud's and the sheet's own Properties. E414 names a part's settings, and none of these is a part. A widening for you (§7).
- **Panel's Properties** (`GaProps.svelte`): an item's rows by kind (`gaRowsOf`), several picked sharing them (`gridMerged`), *(mixed)* where they differ, *Rotate* where every one turns, *Delete* under the grid. *In Design →* is the *Device* row's link, *Devices →* its size's and cut-out's. *Free its handle*, *Line up again*, *Back to its label*, *Take the device's* and *Fit* are actions in place. A plate's text is across its row with what its fields show under it, and its nine places and *Split* are held in its row. A trunking's width is on a bar of the standard widths (05:58: a standard series, as a wire's size). With nothing picked, a sheet's or surface's settings keep their form, not being an item's.
- **Drop-downs (08:24):** *Where*, *Fixing* (a label plate's and a legend plate's) and *Symbol* (both plates', the sixteen under their four headings) are drop-downs. So are *Arrow* and a pocket's paper, which wrapped the same way. `chooserFor`'s rule is now a selection row only where it fits one line of the narrow panel (about 125 px, five at most). The Devices window's boxed rows stay boxed, as 07:20 ruled.
- **E427, logged and built in PR 2** (ruled 25 Dec 2026, 08:45, while the build ran: *merge all Panel export buttons into one button, with a drop-down, Export*). *Export ▾* on Panel's bar opens *Label plates…*, *Layouts…* and *Build pack…*, each doing what its button did, its hint the button's. `MenuButton` (P23) gains `icon`: on a bar it's drawn as the bar's buttons are, by the Buttons setting. LA-72, LA-75 and LA-77 say where each is now, and LA-143 is the menu.
- **E428, logged; a third PR** (ruled 25 Dec 2026, 08:51, while the build ran: no *Compact* toggle, a list one line where it's wide enough and wrapping where it isn't; Controller compact only; Network as Equipment). It turns round P21 and reaches five lists, so it's a PR of its own after PR 2: version 0.9.145, the release v0.9.145.
- **The grid in PR 2** (§2 grew it once, in PR 1; these the parts' rows needed): a number changed as it's typed (`live`); a tag's text box showing capitals and hyphens as it's typed (`tag`, v0.9 E301, as Panel's tag boxes did); a drop-down's options under headings (`group`); pictures added and taken off only where the caller takes them (a library device's, shown in Panel); and a link row on one line, cut short, the whole on hover (a pan's long device name ran onto the row under it). A held box shows its field and what its fields show one under the other, so neither squeezes the other.

*E428 (PR 3).*

- **The parent list** (`DesignList.svelte`, Equipment's, Parts' and Devices'): laid out as *Compact* laid it out, always. Two lines a row where the list is narrow, one line in named columns from 560 px. The switch, its `oncompact` and its place in each list's stored order went; a `compact` a machine still holds is passed over.
- **The controller's list:** one line a row, always (*compact is the only good display here*).
- **Network's list:** laid out by its width as Equipment's is. One line a row (name, what it is, count, mark) where the list is **320 px** and more, decided here as where that row still fits, with what it is cut short. Narrower, its name and count over what it is. Equipment's own columns need 560 px, as before.
- **`CompactSwitch.svelte` went,** having no list left to sit in. **P21** is turned round in `rules.md`; DE-106, DE-145 and DE-153 say so. The README's Equipment, Controller and Devices pictures are retaken without the switch.

*E429 (PR 3), ruled 25 Dec 2026, 09:21, built into PR 3 with E428 as the build's last.*

- **The views' menu** (`EditorView.svelte`): one button naming the view showing (*Net ▾*). Its menu lists the four views, the one showing ticked, and in Panel *Arrange as net* indented under *Net*. Simulate's menu has the four alone, as its bar had.
- **Decided here: *Arrange as net* stays listed on another view, greyed,** its hint saying it's on Net alone. The menu keeps one shape, and LA-94's *offered on Net alone* holds.
- **A menu's items** (`MenuButton.svelte`, P23) can now be ticked, with a column for the tick wherever any item says. They can also sit indented under the one before, or be greyed with why, a click on one doing nothing.
- **The bar** now fits one line on Net at 1389 px wide, where *Arrange as net* had wrapped onto a line of its own. LA-83 and LA-94 say so. The README's panel picture is retaken; PR 2's was retaken too, for E427's *Export ▾*.

## 7. What follows

- **A wire's, a section's, a cloud's and the sheet's Properties as the grid** (E414 is a part's): an entry if wanted.
- **Several devices edited together** (P18): ticked devices' shared settings on one page, *(mixed)* where they differ, as Parts' Picked page has. Not in E415; an entry if wanted.
- ***Description* for Parts' *What it is*** (its column, its *Sort by*, its Picked page's column, *To draw*'s), as the Devices window's since 07:21: an entry if wanted.
- **A count of poles beyond four** (a selector of several blocks, a six-pole isolator): the *Poles* row's boxes end at 4, with a count a device already holds boxed after them; a typed count at the row's end, if wanted, is an entry.

The user's QA of v0.9.145; then v0.10 (Verify, v0.8's round two with E19 by Fable), on the user's word.

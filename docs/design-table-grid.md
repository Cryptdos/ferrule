# The Table as the project's data grid: a first draft

*Drafted 25 Dec 2026 from your note at 15:21: the Table only fixes tags and edits labels, so what could a data-driven grid of the project's things do? **Ruled 16:43 to 17:00, with mock-up 12: the list's E477 holds the rulings, and wins where this note differs.** The answers are at the end.*

## What it is now

- **Rows:** every element in the project (parts, plant views, cable screens and the rest), 592 in KS-01. They're grouped by kind or by sheet from the list at its left, in the data grid (N11, E425).
- **What it sets:** a label, typed in its cell, and *Tag fixed*. *Find in labels* and *Replace* work on the rows picked. *Show* goes to a thing on its sheet.
- **Everything else** about a thing is set one thing at a time, or a few picked on one sheet, in Properties.

## The idea

The Table becomes where the project's things are seen and set **all of a kind at once, across every sheet**. Each kind gets its own columns, and those columns are the settings Properties gives that kind: the same rows, laid sideways. Properties stays the place for the one or few things picked on a sheet.

What it keeps to:

- **Draft drives the data.** The Table sets the same elements Draft holds, with the same settings Properties sets. Nothing is held in the Table alone, and nothing it does is fed back from elsewhere.
- **What's generated stays generated** (R53). Tags, wire numbers and sheet-columns are shown, never typed.
- **One editor for each setting.** A drop-down in Properties is the same drop-down in the Table's cell, with the same list, the same *(mixed)* and the same checks.
- **Designer first.** The grid speeds up entry (fill down, paste, set many at once). It never decides anything for the designer.

## What it could do, in the order I'd rank it

1. **Set many at once, across sheets.** Pick rows, set one cell, and every picked row takes it. For example: give every relay coil its device, every lamp its colour, every coil a label width, or fix the tags of a range.
2. **Columns by kind.** The kind picked in the left list sets the columns:
   - coils: *Type*, *Device*, *Label*, *Label width*, *Tag fixed*;
   - lamps: *Colour*, *Device*, *Supply*;
   - breakers: *Rating*, *Curve*, *Poles*;
   - and so on, from each kind's Properties.

   *All* keeps the columns every kind shares. A column picker shows or hides the rest.
3. **Fill down and series.** Fill *FAN 1* down to *FAN 12*, or one device down a column.
4. ~~**Paste in from a spreadsheet, reviewed first.**~~ *Ruled out 16:44: the Table has no import or export.*
5. ~~**Copy out clean.**~~ *Ruled out 16:44, with the foot's* Ctrl+C copy, with the column heads *(17:00).*
6. **Find what's missing.** Show only the rows with a cell unset: no device, no label, no rating. Check's mark is a column of its own, and you can filter by it.
7. **Wires and cables as kinds.** A wire's number, size, colour, cable and kind, and a cable's tag, type and cores, as rows. That's a wire schedule you can edit, setting what a wire's Properties sets (E439).
8. ~~**Picked here, picked there.**~~ *Ruled 16:47: picking a row doesn't touch the sheet; each row has a little ↗ that goes to it, and the bar's* Show *goes (17:00).*

## What it wouldn't do

- **Type what's generated:** tags, wire numbers, sheet-columns.
- **Add or delete things.** Draft draws them; the Table sets what's drawn.
- **Edit devices.** Devices stay in the Devices window. A row picks its device, as Properties does.
- **Replace Schedules.** They stay the read-only views that go in the pack.

## Your answers

1. **Yes (16:43):** every setting Properties has, set across the project, as columns by kind.
2. **No import or export (16:44):** the Table is for grid-driven access to the project's parts.
3. **Yes (16:45):** wires and cables are kinds in it.
4. **No (16:47):** a little ↗ on each row goes to it; nothing goes there by itself.
5. **Nothing to add (16:48).**

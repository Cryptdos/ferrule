# v0.9's eighteenth build: the systems check (E825 to E839, E841 and E842, one PR)

*Written 31 Dec 2026, after the fixes it lists, on the user's word that day. At 11:32 he asked for the whole application gone over while he couldn't test: performance, a bug sweep, features tried. At 11:38 he ruled what may be fixed without asking: a plain fault, performance or something not working as intended; what needs a ruling, or is more of a tweak, goes back to him on the review. So there was no list to build from: each fault found was made to fail, put right and logged as an entry with its fix. **Nothing here is published until he's seen the list** (told him 11:38).*

## 1. What to read

1. `CLAUDE.md` and `docs/rules.md`. No rule is turned round.
2. **The list's section *The systems check, 31 Dec 2026*,** E825 to E839, E841 and E842.
3. **The systems check's own list,** in the notes folder as `systems-check-v0.9.180.md`: each fault, how to see it, how bad it was; what was tried and found right; and what's kicked back to him. Never in the repo, as a QA document isn't.
4. **Met here, not built:** E840 (a box to build characters in) and E781 (*Symbols*), ruled the same day in chat, for the next build on his word; E690, closed.

## 2. Ground rules

- **One PR,** a commit an entry, each with its test, merged with a merge commit so any one can be taken out. Version 0.9.181.
- **A plain fault only.** Something slow counts where it's felt or where it stops the page. Anything that changes what a thing is for, or how it's used, is his.
- **The same answers.** What was made quicker gives what it gave: every schedule and every finding compared with 0.9.180's on five examples and two long drawings, and every print picture.
- **The format doesn't move** (140), so a project saved in 0.9.180 opens. **No library is added.**

## 2a. Where the entries meet

- **E825, E827, E836 and E839** are the same fault in four places: something worked out from the whole drawing, again for each row, wire or step. What's kept is kept for a project that's settled, which is never changed in place (v0.8 E234), so nothing kept can go stale; in the middle of an operation it's worked out each time, as it was.
- **E826 and E830** run after every change, in the editor and over MCP alike: once, at its end.
- **E831 and E835:** a save tried again by itself still asks for the version it started from, so an edit of Claude's meanwhile is found and said (MC-6), never written over.
- **E837 and E842** are memory, not time: what's held while the page stays open all day.

## 3. The order of work

As found. On a print: **CP-02's sheet 1** and **KS-01's sheet 15** (E834, words moved clear), and **a split module's views** where a title was out of date (E830). Nothing else moves.

## 4. How it was looked for

- **Timed:** every bench, window, paste, fill, import, undo, save and PDF on a drawing of 34 sheets, one of 143, 4,065 plant and a job of eight panels (279 sheets); a page's memory over 100 changes, and with every window opened and shut again and again.
- **Used at random:** the whole app by a seed, clicking, dragging, typing and keying whatever was in sight, some 11,000 steps on four of the examples, the file read back and judged every hundred; every operation there is called with right and odd values, 15,000 calls; every tool Claude has, 3,300.
- **Out and back:** equipment and networks as Excel and CSV, into the same project and an empty one; every schedule's CSV read back; the Excel files and every sheet's DXF opened by other programs' readers.
- **Broken on purpose:** the server stopped and started, two tabs at once, a save and a tool's edit at the same moment, a file changed underneath, names too long, a project made from nothing.
- **Looked at:** every window in Light and Dark, and at 1280 × 720; every word on screen read for ones run together; every printed sheet for words over words.

## 5. What's built as drafted, and calls for the user

As drafted: a failed save is tried again every four seconds (E831); a DXF fills only marks in ink up to 3 mm across (E841). The calls are the systems check's list's.

## 6. Changed during build

- **E834 took in KS-01's sheet 15,** found by the same reading: a detail's caption under a note.
- **E838 took in two more** as they were seen: Equipment's *Mark*, and Check's count over its name.
- **E840 is a number among these with no code here:** it was logged in chat between two of them.
- **Not made to fail in a test here:** E842's memory, which only a browser holds. It was measured in one, opened and shut eight times before and after; its test holds what's let go of, and in what order.
- **Bun:** 1.5.0, as `package.json` has it.

## 7. What follows

- **What he rules on the kick-backs.**
- **E840 and E781,** the characters window.
- **Supplies and the drawing's logic:** a design board, asked for 31 Dec 2026, 13:14 to 14:02. Interlocks and expectations are one thing in it: the logic read off the wiring, beside the sheet.

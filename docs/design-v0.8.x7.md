# Ferrule v0.8.x7: the plan for the seventh fix build of round one

Round one of v0.8 was built on 1 December 2026 (`design-v0.8.md`, build 0.8.9). Six fix builds followed, the sixth on 5 December (`design-v0.8.x6.md`, PRs 267 to 276, build 0.8.81). **This plan is the seventh:** E128 to E136, raised by the user on 0.8.81 the same afternoon, ruled as raised with four questions answered, and built on the user's word.

**It's a small build:** the simplified view turned into the *Streamlined view* (E128, E129, E130), print in colour (E131), rails in colour (E132, E133), two Properties fixes (E134, E135), and the coil redrawn (E136).

**E136 moves the file format** (a coil's tag gets a place of its own): 42 to 43. A 0.8.81 project won't open in this build; the examples are rebuilt.

What each entry wants is in the list, not here.

## 1. What to read

1. `CLAUDE.md` in the repo: the working agreement. Step 0 brings it up to date.
2. `docs/enhancements-v0.8.md`: the list, 136 entries. Read E128 to E136 and the head's paragraph *The seventh fix build*, then E127 (which E128 to E130 turn round in part) and E7 (whose footer E128's marker shares).
3. `docs/functional-specification.md`: what build 0.8.81 does.
4. `design-v0.8.x6.md` §6: what the sixth build decided.
5. The user's sketch of the coil (E136): a 2:1 box, 8.65 by 4.33 mm, *K99-99* inside at 2.5 mm, leads top and bottom. It doesn't come into the repo.

**Each entry names where its code is, as read at 0.8.81.** They're pointers: check them again. Where an entry leaves a detail of the interface open, decide it in keeping with what's there and note it in §6.

## 2. Ground rules

- **The list wins.** Where this plan and an entry disagree, build the entry and correct the plan.
- **This build is E128 to E136, and nothing else.** Round two isn't built, in whole or in part: E7 among it, so E128's marker prints alone, with no serial. Nor E6, E3, E110, anything under *Looked at and left as they are*, or anything in `..\v0.9.0 Notes\`.
- **Streamlined hides only** (E127, kept): nothing is renamed on the sheet, nothing moves, no part is drawn a second way. It's one rule read where text is drawn, now with E129's tags and E130's numbers in it. A full print is never changed by E128 to E130.
- **One place for each thing.** One rule for what Streamlined hides (`symbols.ts`); one for a busbar's colour, read by *Colour check*, the colour print and the rail's name (E131 to E133); one for a rating printed from a device (E135 beside E107's); one tag and label code for every coil (E136).
- **A colour set by hand is never changed by anything automatic** (E92): E131 and E133 draw colours, they set none.
- **Nothing waits for the user.** Where `CLAUDE.md` says to stop and wait, that entry's PR is parked, the reason in §6, and the build carries on.
- **The specification moves with the code,** in the same PR, keeping IDs.
- **No professional references,** and no links to chats or sessions in the repo.

## 2a. Read against 0.8.81 before this plan

- **E128.** `simplifiedHides` hides a text marked `pin` (a view's terminal ids, wrapped in `pinText` in `drawView`) and every `term` text, a lamp's *LT* among them. The status row's *SIMPLIFIED* is `TitleBlock.svelte`'s `statusText`. E7's footer isn't built: the margin under the title block is empty, so the marker has its place to itself.
- **E129.** Every tag is a `tag` text; a coil's and a linked contact's are known (a contact's `links` to its coil, DR-34). A part's label is a `label` text, so "no label" is readable where the tag is drawn.
- **E130.** A wire's number is its `number` text, drawn in `Sheet.svelte`; a leg's ends are known, and a rail or block end by `isBar`.
- **E133.** In `Sheet.svelte` the busbars' colour lines are drawn before the parts, so the rail's own black line is drawn over them: the cause of the black rail with a coloured edge.
- **E132.** A rail's and block's name is drawn from its distribution (DR-52); the colour is read the same way *Colour check* reads it (`coreCss(own || dist.colour)`).
- **E135.** `ratingDevice` takes fuses and isolators only, and `deviceRatingText` a rated current only. A transformer's device has `takes`, `gives` and `ratingVa`.
- **E134.** `editor.showDevice` goes to a row in the Devices view (Design's *Devices →*); `DevicesWindow.svelte` picks a device into Properties through `editor.designPick`. Draft's and Layout's Properties name no device today.
- **E136.** The coil's box is 3.2 by 2.2 units, its tag, cross-reference and label one block (`tagAndLabel`) left of it. 8.65 by 4.33 mm is 4.68 by 2.34 units: inside the 4 units from terminal to terminal, with 0.83 of lead each end, so *A2* moves down a little to clear the box. A label block's drag is `labelAt`; the tag's is new.
- **What moves on a print.** Step 1: nothing full (its streamlined pictures against the full ones). Step 2: every rail and block name on a coloured conductor, on every fixture. Step 3: nothing (colour is a new print; black and white is today's). Step 4: T1-62 (KS-01 sheet 1), and any transformer or power supply on the fixtures with a rated device. Step 5: every coil, and what's beside it.

## 3. The order of work

| Step | PR | Entries | What may move on a full print |
|---|---|---|---|
| 0 | docs | The list, this plan, `CLAUDE.md` | Nothing |
| 1 | Streamlined | E128, E129, E130 | Nothing (streamlined prints: text gone, nothing else moved; the marker added) |
| 2 | Rails in colour | E133, E132 | Rail and block names on coloured conductors |
| 3 | Colour print | E131 | Nothing |
| 4 | Device | E134, E135 | Transformers and power supplies with rated devices |
| 5 | The coil | E136 | Every coil; the format moves on |
| 6 | The build | | Fixtures rebuilt, published, checked; the QA list |

Each PR moves the version on by one (step 0 is 0.8.82). Before each PR of steps 1 to 5, print pictures of every sheet of the five fixtures, before and after; only the table's column may move. Steps 1, 3 and 4 are interface steps: drive them with puppeteer.

## 4. The steps

**Step 0.** The list (E128 to E136, its head), this plan, `CLAUDE.md` for x7.

**Step 1.** E128: the name in the switch, the print question and the statements; `pin` texts and *LT* kept; *SIMPLIFIED* out of the status; *Streamlined view* in the margin below the title block on a streamlined print. E129: `tag` texts hidden but a coil's and a coil-worked contact's, and a part's with no label. E130: a wire's number hidden on a leg with an end on a busbar. Tests for each; KS-01's streamlined pictures looked at.

**Step 2.** E133 first: a busbar's colour drawn over it in *Colour check*, as a wire's is. Then E132: the code after the number in a busbar's name, hidden in Streamlined.

**Step 3.** E131: the print question takes *Black & white* or *Colour*; the print and PDF routes take `colour=1`; the sheet draws wires and busbars in their colours, black where none, with no hatching.

**Step 4.** E134: *Go to device* wherever Properties names a part's or plant's device. E135: a transformer's or power supply's rating from its device, its *Rating* box greyed.

**Step 5.** E136: the coil's box and tag; the tag's own drag in the file (format 43); every fixture rebuilt and looked at, coil by coil, for labels against neighbours.

**Step 6.** Rebuild the five fixtures; each opens, prints every sheet and gives Check's listed findings. Run the publish job; check CP-01, DB-01, CP-02 and KS-01 add and open in the built exe. Write `qa-v0.8.<n>.md` in the folder: consolidated, as `qa-v0.8.81.md` is, with this build's checks folded in where they're tested and what 0.8.81's list still holds kept. Push-notify the user with the release's link, and stop.

## 5. Built as drafted, to be judged in testing

- **E128:** *Streamlined view* alone in the footer until E7.
- **E129:** a part with no label keeps its tag.
- **E130:** a drop onto a block counts as one onto a rail.
- **E131:** *Black & white* first; no hatching on a colour print.
- **E134:** *Go to device* opens the device in *Devices…*; *Devices →* stays.
- **E135:** a power supply's rating from its device as well as a transformer's.
- **E136:** where *A1* and *A2* sit; a timer's function box beside the wider coil.

## 6. Changed during build

*(Written as it's built: the step, the PR, and what was decided.)*

## 7. After this build

The user tests it. More fixes need the user's word and a plan of their own. Round two (E2, E4, E7, E12, E18, E19, E20, E21, E23) still has no plan, and its stops stand (`design-v0.8.md` §7). Verify (E6) is v0.9's.

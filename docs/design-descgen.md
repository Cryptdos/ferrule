# The description generator, as drafted

*In the QA of 0.9.160, 28 Dec 2026, on a board of its own running Ferrule 0.9.160's generator with the drafts below (state at 12:01). A reading aid for the rulings and for the next build, in one place. **The entries say what's wanted**: where this note and an entry disagree, the entry wins and this is corrected. Every behaviour here is an entry's draft, named by its number.* ***Ruled 28 Dec 2026, 23:58, as the board has them, every one;*** *E632 struck (29 Dec, 00:15): a tag is never read as two layouts. The sixteenth build takes them (`design-v0.9.x15.md`).*

The board's code is in `descgen-sandbox/` in this folder, with a README saying what each file is and where each draft is in it.

Entries drafted on the board: E597, E600, E601, E610, E612 to E623, E625, E626, E628 to E631, E633, E634. Not tried, and struck (00:15): E632. Logged in the same QA but not the generator's: E596, E598, E599, E602 to E609, E611, E624, E627.

## 1. A tag's parts, its shape and its layout

- **Its parts** (E618): its family's parts from the start (`f0`, `f1`, …); its **unit**, its last number, letters after it included (`001`, `012A`); its **ending**, a part each counted from its end: `end` its last (*TT*), `end2` the one before it, its qualifier (*SA*), `end3` …
- **Its shape** (E612, E631): its family's first part and its **layout**, how many parts its family has before its unit. *FCU-·-·-…* is FCU-04-N-001; *FCU-·-·-·-…* is FCU-04-N-02-001. **One pattern a shape**, so each layout of a family has a pattern of its own. Its unit is always its last number, so a tag is never read as two layouts (E632 struck, 00:15).
- **It fits** its shape's pattern (E630) when the pattern reads every part it has. A part it hasn't (an FCU's own tag, with no qualifier or ending) is fine, and its description reads whole without it (E614, E612: the punctuation beside a missing part at either end goes with it). A part the pattern doesn't read (an ending of three, *CHW-VLV-POS*) puts it **outside**: it doesn't follow the pattern.

## 2. A pattern is taught when it's asked for, and reviewed before it's set

- **Opt-in** (E628): a description typed is its plant's own, the first for its shape too. Under it: *FCU-·-·-… has no pattern: **Teach FCU-·-·-… from this description →** 47 other FCU-·-·-… could be inferred from it* (*no other PSU-… yet* for a one-off). Enter on the same words again does nothing.
- **The learner** (E597, E633, E613): a part found word for word, or as its number without its noughts; a part that's the same for every tag (its family's first, its ending) takes the whole phrase its word sits in (*TT* reads *Supply Air Temperature* where nothing else claims it); a number written straight after letters in one word is found (*U001*, *No1*), its letters the pattern's own words; no compass table: every code is learned from what's typed, or asked.
- **The review** (E623): taught, the pattern opens on its plant's step as its editor, amber, ***Pattern FCU-·-·-…** new, from its description: to review* (*read again* where it replaces one), with a (?) giving what to do. Its row says *to review*. Nothing of its shape follows it, or is inferred from it, till it's saved; another plant of the shape says where it's being read, its tag a link. **Save** (and the save icon in its head) sets it; the footnote under it counts what it does: *47 other FCU-·-·-… are inferred from it.*, *47 manual ones can be filled from it once it's saved.*, *31 fall outside it.* The eraser drops it, **only on the plant it was read from**. Saved, that plant reads as the pattern makes it, and **teaches**.
- **What it doesn't read** (E625): in the review, a part of its tag that its description doesn't say is named in amber, with what would then happen: *Its tag's SA and TT aren't in its description, so its pattern doesn't read them. Saved as it is, the 31 FCU-·-·-… with them fall outside it … And FCU-04-N-001 and FCU-04-N-001-SA-TT would both read FCU Level 04 North 001.* Its chips are dashed. It never stops the save.
- **Read again**: *Teach … from this description instead →* on a manual plant whose words aren't what the pattern makes (E600); and **new words on the plant that teaches** (E634) are held and asked about: ***Teach the pattern from these words →***, *Keep them as its own* (it stops teaching), or *Cancel* (Esc). Its words emptied aren't taken.
- **Forget** (E600, ruled 11:08 as it is): only on the plant that taught it (its eraser greyed elsewhere, naming that plant; anywhere if no plant teaches it). What it inferred keeps its words, each plant's own.

## 3. Inference and a plant's states

- **Inferred once it's saved** (E622): every plant of its shape with no description that fits it; a new plant added after, at once. Its manual ones are offered *Fill them*, **never the plant that teaches** (found 11:04: Fill had taken the teacher too).
- **Its states**, as its row's pill says them (E620): ***teaches*** (in the AO badge's colours, so the driver stands out), *inferred* (green), ***n to set*** (amber: only a code still to answer counts, E614), *manual* (plain ink: its own words), *none*, ***to review*** (amber). No *Keep it* anywhere (E619): a complete inferred description is set, and a part its tag hasn't needs nothing kept or said.
- **Outside its pattern** (E630): a plant that followed it, retagged so, drops it, its words kept as its own; a new one isn't inferred. Its step says why, the part dashed: *Its tag falls outside pattern FCU-·-·-…: the pattern doesn't read 02, so it isn't inferred from it.*

## 4. A plant's Description step

- **Bands** (E616), each with a rule at its left: its tag, its description, its pattern. Grey empty; green set and the system's (typed tag, teaching, inferred); plain ink manual; amber to set or to review; blue while a box in it has the focus. Its head says what this plant's description is (*its description taught its pattern*, *inferred from its pattern*, *typed: its pattern leaves it alone*, *its tag falls outside its pattern*).
- **Its description** (E617, E620): inferred or teaching, its words drawn linked in their parts' colours, one click giving the box, focused, Esc going back; manual, plain in its box, unlinked (11:00). **Its buttons** (E600, E601, E629), alike, square to its row: the box's save (blue; Enter does the same, unsaid), and one that switches it: on an inferred one, unlink, ***Make it manual***; on a manual one whose shape has a pattern it fits, link, ***Follow its pattern again***; else the eraser, ***Clear*** (back to inferred, or empty), greyed where there's nothing to clear and on the plant that teaches.
- **A manual plant** (E629) shows nothing of its pattern; under its box, in the teach line's place: *Pattern FCU-·-·-… taught by FCU-04-N-001-SA-TT: **Follow it again →** **All 45 manual FCU-·-·-… follow it again →** 46 other FCU-·-·-… follow it*, with *Teach it from this description instead →* where its words differ.
- **Who taught it** (E620, E623): *taught by its description* on its own plant; its tag, a link to go to it, on any other.

## 5. The pattern's card

- **Its head**: ***Pattern FCU-·-·-…** taught by …*; the pencil (edited from any plant of its shape), the eraser (forgotten only on the plant that teaches it).
- **The pattern** (E610, E615, E626): the parts the same for every tag as they read; the others slots, *[level] [segment] [unit] - [qualifier] [ending]*; each part's colour by its place in the pattern, so every tag draws a part alike. In the editor its plain words are boxes of their words alone, as wide as them, the spaces round them implied and kept.
- **Its codes** (E621), laid out as the property grid's rows: a category a part (*Segments*, *Qualifiers*, *Endings*, *Family*), **folded to start**, its count in its head (*1 code · 7 found on its tags*); *Expand all* / *Collapse all* over them. A row a code: its chip, its words, a ✕. In the editor:
  - **the codes found on its tags** that it doesn't read yet, most used first, each a dashed chip with how many tags have it (*SW 499*) and its words to give, Tab going down them; given, added on save;
  - **a new code** at each category's foot, another coming once it's filled (no **+**), its box drawn as a chip;
  - **✕** strikes a known code till it's saved (↺ puts it back), takes a new one off at once; a code's words emptied and saved takes it off too; the codes on the teacher's own tag stay;
  - a part's chip on the tag, clicked, opens its category at its first code waiting.

## 6. Doing many at once

- *Fill them* on the pattern's card, and *All 45 manual … follow it again →* on a manual plant (E622, E629).
- Where plant are listed by state, the manual ones shown follow their patterns again at once (E629; in Ferrule, the plant grid's right-click on a selection).

## 7. Left as they are

- A tag typed with a slip (*FCU-4-N-001* among *FCU-04-…*) is written as typed (12:10): tags aren't checked here.
- A code's words are the designer's vocabulary (*Condense* for a condensate pump, *DP* read as a switch, *CHW*, *PIR* kept short), 12:10.

## 8. The FCU test set

Thousands of FCUs, seeded so it's the same each time, used to check the drafts (4,065 plant). On it, taught from FCU-01-N-001-SA-TT and FCU-20-N-01-592-SA-TT and every code given, the board was validated (12:04): every inferred row exactly what its pattern makes; none outside followed; no code unanswered; no two tags alike; floor, side, area and unit right on every row by the codes' meanings; every row in its layout's form; the edges as above. Its generator, generic (R45), for a test or a fixture:

```js
function bigSet() {
  let seed = 0x5eed;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pad = (n, w) => String(n).padStart(w, "0");
  const floors = [...Array.from({ length: 12 }, (_, i) => pad(i + 1, 2)), "15", "20", "25", "50", "75", "99", "100", "150", "250", "500", "999", "GF", "B1", "B2"];
  const sides = ["N", "S", "E", "W", "NE", "NW", "SE", "SW"];
  const points = [["SA-TT", 0.9], ["RA-TT", 0.9], ["FAN", 0.85], ["CONDENSE", 0.7], ["RM-TT", 0.4], ["CHW-VLV", 0.35], ["LTHW-VLV", 0.25], ["FLT-DP", 0.3], ["FAN-SPD", 0.2], ["PIR", 0.15], ["SP", 0.15]];
  const tags = new Set();
  for (const f of floors)
    for (const sd of sides) {
      const units = new Set(["001"]);
      while (units.size < 3) units.add(pad(1 + Math.floor(rnd() * 999), 3));
      for (const u of units) {
        const base = `FCU-${f}-${sd}-${u}`;
        tags.add(base);
        for (const [pt, chance] of points) if (rnd() < chance) tags.add(`${base}-${pt}`);
      }
    }
  for (const f of ["20", "25", "50"])
    for (const sd of sides)
      for (const a of ["01", "02"]) {
        const base = `FCU-${f}-${sd}-${a}-${pad(1 + Math.floor(rnd() * 999), 3)}`;
        tags.add(base);
        for (const pt of ["SA-TT", "RA-TT", "FAN"]) tags.add(`${base}-${pt}`);
      }
  for (const t of ["FCU-4-N-001", "FCU-4-N-001-SA-TT", "FCU-03-N-012A", "FCU-03-N-012A-SA-TT", "FCU-01-N-001-TT", "FCU-02-E-007-CHW-VLV-POS"]) tags.add(t);
  return [...tags];
}
```

## 9. Where each is

| What | Entries |
|---|---|
| A tag's parts, shapes, layouts, fitting | E612, E618, E631, E630, E632 |
| Teaching: opt-in, the learner, the review, what it doesn't read | E628, E597, E633, E613, E623, E625 |
| Read again, the teacher's new words, forgetting | E600, E634 |
| Inference, Fill, states, no Keep, outside | E622, E614, E619, E620, E630 |
| The step: bands, description, its buttons, manual plants | E616, E617, E601, E629, E620 |
| The card: head, pattern, colours, codes grid, found codes | E610, E615, E626, E621, E623 |
| Many at once | E622, E629 |

/**
 * Design's lists worked from the keyboard (v0.9 E337): every list (plant, parts, modules, networks with their
 * equipment) is one Tab stop, outlined while it holds the keyboard. ↑ and ↓ move the pick, its page following; Home and
 * End go to the first and the last; Space ticks or unticks (E325, as Ctrl and a click does); Shift with ↑ or ↓ ticks a
 * range (as Shift and a click does); Enter opens its set-up, and Esc closes it again (E338); ← and → fold and unfold a
 * group whose header is picked. The keys are rows of their own in `keys.ts` (R41), shown in the bottom bar while the
 * list has the keyboard. It works on what the list draws: its rows (`.row`, `.mrow`, `.pt`, `.crow`) and its group
 * headers (`.ghead`, a header folding on a click anywhere, E307), clicked as a mouse would.
 */
import { KEYS, held, type KeyRow } from "./keys";
import type { Editor } from "./editor.svelte";

const ROWS = ".row, .mrow, .pt, .crow, .ghead";
/** Where the keyboard is in a list: a row it moved to, or a header (which a click would fold). */
const AT = "kat";

/** The bottom bar's hints while a list has the keyboard (R41): `keys.ts`'s rows for lists. */
export const listKeyRows = (): KeyRow[] => (KEYS as readonly KeyRow[]).filter((r) => r.on.includes("design-list"));

function rowsOf(list: HTMLElement): HTMLElement[] {
  return [...list.querySelectorAll<HTMLElement>(ROWS)].filter((e) => e.offsetParent !== null && !e.closest(".items, .pt-items"));
}

function current(list: HTMLElement, rows: HTMLElement[]): number {
  const at = rows.findIndex((r) => r.classList.contains(AT));
  if (at >= 0) return at;
  return rows.findIndex((r) => r.classList.contains("picked"));
}

function mark(rows: HTMLElement[], to: HTMLElement) {
  for (const r of rows) r.classList.remove(AT);
  to.classList.add(AT);
  to.scrollIntoView({ block: "nearest" });
}

/** A click on a row, with the modifiers a key stands for: Ctrl to tick (Space), Shift for a range (Shift+↑ ↓). */
function click(row: HTMLElement, mods: { ctrlKey?: boolean; shiftKey?: boolean } = {}) {
  row.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...mods }));
}

const isHead = (e: HTMLElement) => e.classList.contains("ghead");

/**
 * A group header's click (v0.9 E307, R54's P16): anywhere on it folds or unfolds it; a button, a box or a menu inside it
 * (its name to rename or pick, its tick box, its ··· menu) does only its own job.
 */
export const onHead = (run: () => void) => (e: MouseEvent) => {
  if ((e.target as HTMLElement | null)?.closest("button, input, select, a, [role=menu]")) return;
  run();
};

/** What a list draws as picked: a row, or a group's header (a system picked). */
const PICKED = ".row.picked, .mrow.picked, .pt.picked, .crow.picked, .ghead.picked";

/**
 * The picked row brought into sight (v0.9 E336): where *Show* (or any pick from outside the list) has picked a row
 * that's out of sight, the list scrolls it to the middle; one in sight is left where it is, so a click never jumps.
 * Its group is unfolded first by the list itself, which knows its groups.
 */
export function revealPicked(list: HTMLElement | undefined): void {
  const row = list?.querySelector<HTMLElement>(PICKED);
  if (!list || !row) return;
  const r = row.getBoundingClientRect();
  const box = list.getBoundingClientRect();
  if (r.top >= box.top && r.bottom <= box.bottom) return;
  row.scrollIntoView({ block: "center" });
}

/**
 * The same for a header that's a table's row (E307): a set's on a network's page, a system's in a plant's points
 * table. Its arrow stays its button for the keyboard; a click anywhere else on the row folds it too.
 */
export function foldOnClick(node: HTMLElement, run: () => void) {
  let go = run;
  const h = onHead(() => go());
  node.addEventListener("click", h);
  node.classList.add("foldrow");
  return {
    update: (next: () => void) => void (go = next),
    destroy: () => node.removeEventListener("click", h),
  };
}

export function listKeys(list: HTMLElement, opts: { editor: Editor; name: string }) {
  let o = opts;
  list.tabIndex = 0;
  list.classList.add("klist");
  list.setAttribute("aria-label", `${o.name}: ↑ ↓ to move, Space to tick, Enter to set up`);
  const key = (e: KeyboardEvent) => {
    if (e.target !== list) return;
    const rows = rowsOf(list);
    if (!rows.length) return;
    const i = current(list, rows);
    const go = (to: number, range = false) => {
      const row = rows[Math.max(0, Math.min(rows.length - 1, to))]!;
      mark(rows, row);
      // A header is only marked: a click on it would fold it (E307). A row is clicked, so its page follows.
      if (!isHead(row)) click(row, range ? { shiftKey: true } : {});
    };
    switch (e.key) {
      case "ArrowDown":
        go(i < 0 ? 0 : i + 1, held(e, "list-range"));
        break;
      case "ArrowUp":
        go(i < 0 ? 0 : i - 1, held(e, "list-range"));
        break;
      case "Home":
        go(0);
        break;
      case "End":
        go(rows.length - 1);
        break;
      case " ": {
        const row = rows[i];
        if (row && !isHead(row)) click(row, { ctrlKey: true });
        break;
      }
      case "Enter": {
        const row = rows[i];
        if (row && isHead(row)) {
          row.click();
          break;
        }
        // Its set-up: the page head's *Set up*, as a click on it would open it.
        const view = list.closest(".views") ?? document;
        const setUp = [...view.querySelectorAll<HTMLButtonElement>(":is(.phead, .pt-phead) button.icon, :is(.phead, .pt-phead) button")].find((b) => (b.getAttribute("title") ?? "").startsWith("Set up") && !b.classList.contains("active"));
        setUp?.click();
        break;
      }
      case "ArrowLeft":
      case "ArrowRight": {
        const row = rows[i];
        if (!row || !isHead(row)) return;
        const f = row.querySelector<HTMLElement>(".fold");
        const shut = (f?.textContent ?? "").includes("▸");
        if ((e.key === "ArrowRight") === shut) row.click();
        break;
      }
      default:
        return;
    }
    e.preventDefault();
  };
  const focus = () => {
    o.editor.bar = { title: o.name, rows: listKeyRows().map((r) => ({ id: r.id, key: r.key, does: r.does, lit: false })), place: "", zoom: "", list: true };
  };
  const blur = () => {
    for (const r of rowsOf(list)) r.classList.remove(AT);
    if (o.editor.bar?.title === o.name) o.editor.bar = null;
  };
  /** A click by the mouse moves where the keyboard is too, so ↑ and ↓ go on from it. */
  const pointer = (e: MouseEvent) => {
    const row = (e.target as HTMLElement | null)?.closest<HTMLElement>(ROWS);
    if (row && list.contains(row)) for (const r of rowsOf(list)) r.classList.toggle(AT, r === row);
  };
  list.addEventListener("keydown", key);
  list.addEventListener("focus", focus);
  list.addEventListener("blur", blur);
  list.addEventListener("click", pointer, true);
  return {
    update: (next: { editor: Editor; name: string }) => void (o = next),
    destroy: () => {
      list.removeEventListener("keydown", key);
      list.removeEventListener("focus", focus);
      list.removeEventListener("blur", blur);
      list.removeEventListener("click", pointer, true);
    },
  };
}

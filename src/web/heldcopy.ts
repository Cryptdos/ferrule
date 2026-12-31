/**
 * What was copied last on this page (v0.9 E528, E557): a grid's or a property's, for a menu's *Paste* where the page may
 * not read the clipboard. A menu's *Copy* puts it on the clipboard as well, where the page may write it.
 */
let held = "";

/**
 * What a grid's last copy was (E815, ruled 30 Dec 2026, 12:56): the grid, its columns, and whether it's whole rows or has
 * its columns' names first. Kept for every window of Ferrule's on this machine, so rows copied in one project are rows in
 * the next. Known by the very text copied: changed in a spreadsheet, it's a spreadsheet's.
 */
export interface Copied {
  grid: string;
  cols: string[];
  whole?: true;
  heads?: true;
}
const COPIED = "ferrule.copied";
const even = (t: string) => t.replace(/\r\n?/g, "\n").trimEnd();
/** A text's own mark: how long it is, and a number made of its letters. */
function mark(text: string): string {
  const t = even(text);
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  return `${t.length}.${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`;
}
let last: (Copied & { of: string }) | null = null;
export function holdCells(text: string, c: Copied): void {
  last = { ...c, of: mark(text) };
  try {
    localStorage.setItem(COPIED, JSON.stringify(last));
  } catch {
    /* storage may be unavailable: known in this window alone */
  }
}
export function cellsCopied(text: string): Copied | undefined {
  const of = mark(text);
  if (last?.of === of) return last;
  try {
    const there = JSON.parse(localStorage.getItem(COPIED) ?? "null") as (Copied & { of: string }) | null;
    if (there?.of === of && typeof there.grid === "string" && Array.isArray(there.cols)) return there;
  } catch {
    /* none */
  }
  return undefined;
}
/** A copy's text without its columns' names, where it's one that took them: pasted back in a grid, they're never its first row. */
export const withoutHeads = (text: string): string => (cellsCopied(text)?.heads ? text.replace(/^[^\r\n]*(?:\r\n?|\n)/, "") : text);

/** What a menu's *Copy* or a grid's `Ctrl+C` copied last here. */
export const heldCopy = (): string => held;
export function holdCopy(text: string): void {
  held = text;
}

/** Text put on the clipboard by a menu's *Copy*: the page's clipboard where it may write it, else the old way; held too. */
export async function copyText(text: string): Promise<void> {
  held = text;
  try {
    if (window.isSecureContext && navigator.clipboard?.writeText) return void (await navigator.clipboard.writeText(text));
  } catch {
    // Refused: the old way below.
  }
  const box = document.createElement("textarea");
  box.value = text;
  box.setAttribute("readonly", "");
  box.style.position = "fixed";
  box.style.opacity = "0";
  document.body.appendChild(box);
  box.select();
  try {
    document.execCommand("copy");
  } finally {
    box.remove();
  }
}

/** The clipboard's text for a menu's *Paste*, where the page may read it; else what was copied last here. */
export async function clipboardText(): Promise<string> {
  let text = "";
  try {
    text = window.isSecureContext && navigator.clipboard?.readText ? await navigator.clipboard.readText() : "";
  } catch {
    text = "";
  }
  return text.trim() ? text : held;
}

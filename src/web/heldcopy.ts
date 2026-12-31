/**
 * What was copied last on this page (v0.9 E528, E557): a grid's or a property's, for a menu's *Paste* where the page may
 * not read the clipboard. A menu's *Copy* puts it on the clipboard as well, where the page may write it.
 */
let held = "";

/** The last copy here that took its columns' names with it (30 Dec 2026, 12:56): pasted back in a grid, they're never its first row. */
let headed = "";
const even = (t: string) => t.replace(/\r\n?/g, "\n").trimEnd();
export const holdHeaded = (text: string): void => void (headed = even(text));
export const withoutHeads = (text: string): string => (headed && even(text) === headed ? text.replace(/\r\n?/g, "\n").split("\n").slice(1).join("\n") : text);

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

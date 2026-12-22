/**
 * A tag box as it's typed in (v0.9 E301): a letter shows as a capital and a space as a hyphen at once, two or more
 * together as one, the caret kept where it was. Pasting goes through the same. What's kept is made the same way again
 * by the op it goes to (`tagForm`), which drops a hyphen left at either end.
 */
import { tagTyping } from "../core/tagform";

export function asTag(e: Event): string {
  const box = e.currentTarget as HTMLInputElement | null;
  if (!box) return "";
  const next = tagTyping(box.value);
  if (next !== box.value) {
    const at = box.selectionStart ?? box.value.length;
    const caret = tagTyping(box.value.slice(0, at)).length;
    box.value = next;
    box.setSelectionRange(caret, caret);
  }
  return next;
}

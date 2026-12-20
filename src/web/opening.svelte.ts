/**
 * *Opening CP-02…* while a project opens (v0.9 E210): a notice over everything, up from the click until the project's
 * open, that takes the mouse and the keys meanwhile. Making an example or reading a large project holds the page, so
 * it's drawn before the work begins, nothing on it moves, and what was clicked or typed while the page was held, which
 * only arrives once it's free, is past before the notice goes: none of it does anything.
 */
class Opening {
  /** What it says; empty, it isn't up. */
  text = $state("");
  #held = 0;

  /** Hold everything, saying this, while some work's done; inside another, what it says changes and it stays up. */
  async during<T>(text: string, work: () => Promise<T>): Promise<T> {
    this.#held++;
    this.text = text;
    try {
      await drawn();
      return await work();
    } finally {
      // What was made while the page was held arrives now, with the notice still up.
      await drawn();
      await drawn();
      if (--this.#held === 0) this.text = "";
    }
  }
  /** What it says from here, while it's up. */
  say(text: string): void {
    if (this.#held) this.text = text;
  }
}
export const opening = new Opening();

/** The page drawn again: two frames, or a moment where the page is hidden and has none. */
export function drawn(): Promise<void> {
  return new Promise((done) => {
    const late = setTimeout(done, 250);
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => (clearTimeout(late), done()))));
  });
}

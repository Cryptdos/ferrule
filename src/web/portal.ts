/**
 * Draws an element on the page's body (v0.8 E348's colour lists): out of any window or panel that would cut it off.
 * Its component's styles still reach it; it goes when its component does.
 */
export function portal(node: HTMLElement) {
  document.body.appendChild(node);
  return {
    destroy() {
      node.remove();
    },
  };
}

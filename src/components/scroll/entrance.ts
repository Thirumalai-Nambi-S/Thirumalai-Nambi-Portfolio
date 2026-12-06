/** Pick the first level of a section's DOM that fans out into several blocks. */
export function pickBlocks(root: HTMLElement): HTMLElement[] {
  let node: HTMLElement = root;
  for (let depth = 0; depth < 8; depth++) {
    const kids = Array.from(node.children).filter(
      (c) => !["SCRIPT", "STYLE"].includes(c.tagName),
    ) as HTMLElement[];
    if (kids.length >= 2) return kids;
    if (kids.length === 0) return [];
    node = kids[0];
  }
  return [];
}

/** Mark each block so it flies in from the left / right edge of the window. */
export function tagBlocks(root: HTMLElement, variant?: string) {
  if (variant === "fade") return; // its content has its own entrance
  pickBlocks(root).forEach((el, i) => {
    el.setAttribute("data-fly", i % 2 === 0 ? "l" : "r");
    el.style.setProperty("--fly-i", String(Math.min(i, 8)));
  });
}

/** Entrance style for each tab. */
export const TAB_VARIANTS: Record<string, string> = {
  about: "slideLeft",
  project: "slideRight",
  work: "zoom",
  gallery: "fade", // plain fade — the certificates animate themselves (see MasonryGrid)
  contact: "rise",
};

// Inlining art files into pages. Source SVGs use ids by convention (SPEC.md › SVG conventions);
// when many are inlined on one page those ids would collide, so they become data attributes:
//   id="line|fill|shadow|hatch"  -> data-part="…"
//   id="anim-<name>"             -> data-anim="<name>"
//   id="neck"                    -> data-anchor="neck"

export function toDataAttrs(svg: string): string {
  return svg
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\sid="(line|fill|shadow|hatch)"/g, ' data-part="$1"')
    .replace(/\sid="anim-([\w-]+)"/g, ' data-anim="$1"')
    .replace(/\sid="neck"/g, ' data-anchor="neck"');
}

/** The markup between <svg …> and </svg>, with ids converted. */
export function innerArt(svg: string): string {
  const open = svg.indexOf('>', svg.indexOf('<svg')) + 1;
  const close = svg.lastIndexOf('</svg>');
  return toDataAttrs(svg.slice(open, close)).trim();
}

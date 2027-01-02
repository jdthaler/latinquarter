// rectangles.js: the two rectangles of the corner rule, drawn through the middle of
// their corners: the whole one, `from`, and the one with the square to fill, `to`.

/** Both as SVG paths on a grid n squares across, one unit a square, and the arrows
 *  that say how the first has to be flipped to match: `how` is flip()'s answer. */
export function rectangles(n, from, to, how) {
  const size = (r) => { const xs = r.map((i) => (i % n) + 0.5), ys = r.map((i) => ((i / n) | 0) + 0.5), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }; };
  const box = (r, cls) => { if (!r) return ''; const { x, y, w, h } = size(r); return `<path class="${cls}" d="M${x} ${y}h${w}v${h}h${-w}z"/>`; };
  const arrows = { across: 'M-5 0H5M-2.500-3L-5.500 0l3 3M2.500-3l3 3-3 3', down: 'M0-5V5M-3-2.500L0-5.500l3 3M-3 2.500L0 5.500l3-3', both: 'M-5 0H5M0-5V5M-3.500-2L-5.500 0l2 2M3.500-2l2 2-2 2M-2-3.500L0-5.500l2 2M-2 3.500L0 5.500l2-2',
    rising: 'M-4 4L4-4M0-4H4V0M0 4H-4V0', falling: 'M-4-4L4 4M0-4H-4V0M0 4H4V0', right: 'M-4.300 2.500A5 5 0 1 1 4.300 2.500M1-.300l3.300 2.800 1.800-3.800', left: 'M4.300 2.500A5 5 0 1 0-4.300 2.500M-1-.300l-3.300 2.800-1.800-3.800' }[how];
  // the badge goes where four squares meet, as near the middle of the rectangle as that gets
  const { x, y, w, h } = from ? size(from) : {}, mid = (at, long) => at + (long % 2 ? long : long - 1) / 2;
  return { lines: box(from, 'from') + box(to, 'to'), turns: from && arrows ? `<g transform="translate(${mid(x, w)} ${mid(y, h)}) scale(${n > 8 ? .034 : .029})"><circle r="9"/><path d="${arrows}"/></g>` : '' };
}

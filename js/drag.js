// drag.js: dragging a number from the row of keys onto the grid. A press that
// doesn't move is still a tap, so this adds to the buttons and replaces nothing.

const FAR = { mouse: 7 }, FINGER = 12;   // how far a press moves before it is a drag
const SLIP = 24;   // and how near to where it began it can end and be a tap after all

/** `face(v)` draws number v, `can(i)` says if square i takes one, `drop(i, v)`
 *  puts it there. `tap(v)` is for a press that slipped a little. Returns a function that is true just after a drag, when the
 *  browser may still send the key a click. */
export function dragging(keys, grid, { size, face, can, drop, tap }) {
  let from = null, ghost = null, over = -1, just = 0;

  function move(e) {
    if (!from || e.pointerId !== from.id) return;
    if (!ghost) {
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) < (FAR[e.pointerType] || FINGER)) return;
      ghost = document.createElement('div');
      ghost.className = 'cell drag';
      ghost.innerHTML = face(from.v);
      ghost.setAttribute('aria-hidden', 'true');
      ghost.style.width = `${grid.children[0].offsetWidth}px`;
      document.body.append(ghost);
      grid.dataset.dragging = '';
    }
    // under a finger the number would be hidden, so it rides above
    const lift = e.pointerType === 'mouse' ? 0 : Math.max(34, ghost.offsetWidth * 0.75), x = e.clientX, y = e.clientY - lift;
    ghost.style.left = `${x}px`;
    ghost.style.top = `${y}px`;
    const r = grid.getBoundingClientRect(), n = size(), c = Math.floor(((x - r.left) / r.width) * n), row = Math.floor(((y - r.top) / r.height) * n);
    const now = c >= 0 && c < n && row >= 0 && row < n ? row * n + c : -1;
    if (now === over) return;
    grid.children[over]?.classList.remove('drop');
    over = now;
    if (can(over)) grid.children[over]?.classList.add('drop');
  }
  function end(e) {
    if (!from || e.pointerId !== from.id) return;
    const { v } = from, at = over, moved = !!ghost, near = Math.hypot(e.clientX - from.x, e.clientY - from.y) < SLIP;
    grid.children[over]?.classList.remove('drop');
    delete grid.dataset.dragging;
    ghost?.remove();
    from = ghost = null; over = -1;
    if (!moved) return;
    just = performance.now();
    if (e.type !== 'pointerup') return;
    if (at >= 0) drop(at, v); else if (near) tap(v);
  }

  keys.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-v]');   // not the eraser
    if (!b || from || e.button) return;
    just = 0;
    from = { id: e.pointerId, v: +b.dataset.v, x: e.clientX, y: e.clientY };
    b.setPointerCapture(e.pointerId);
  });
  keys.addEventListener('pointermove', move);
  keys.addEventListener('pointerup', end);
  keys.addEventListener('pointercancel', end);
  return () => performance.now() - just < 300 && just > 0;
}

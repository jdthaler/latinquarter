// edges.js: names along the top and left of a grid that has been put in order,
// one for each element of the group.

export function edges(wall, names) {
  for (const e of wall.querySelectorAll('.edge')) e.remove();
  wall.toggleAttribute('data-named', !!names);
  if (!names) return;
  for (const side of ['columns', 'rows']) {
    const e = document.createElement('div');
    e.className = `edge edge-${side}`;
    e.setAttribute('aria-hidden', 'true');
    e.replaceChildren(...names.map((name) => Object.assign(document.createElement('span'), { textContent: name })));
    wall.append(e);
  }
}

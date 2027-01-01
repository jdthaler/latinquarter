# Latin Quarter

A logic puzzle for the browser: plain JavaScript, no build step, no
dependencies. The site is <https://latinquarter.jthaler.net>, served by GitHub
Pages from the `live` branch. `main` is where work lands; `live` moves only
when the owner asks for a release. `README.md` says what each file is.

## Commands

- `npm run serve` serves the site at <http://localhost:8765>. The offline copy
  is off there, so changes show at once; `?sw` turns it on.
- `npm test` checks the puzzles and the files.
- `npm run setup` once, then `npm run pages`, opens it in light and dark at
  every size in Chromium (`CHROME=/path/to/chrome` to use one already installed).
- `npm run images` draws the icons and the link picture again from the numbers.

## Rules worth knowing

- **The generator is frozen.** A puzzle is drawn from its seed, so any change to
  how `js/puzzle.js` or `js/groups.js` uses random numbers, or to the order of
  the groups of one size, changes every shared link and saved game. A test holds
  two puzzles fixed.
- **From 5×5 up every puzzle must need the corner rule**, and every puzzle must
  solve by the steps the hints can explain.
- **One look: a Métro station.** Numbers only. Number v is a circle in the colour of
  Métro line v, RATP's own (`LINES` in `js/lines.js`), white or dark as on the
  line's sign. A test holds the twelve colours. The page is the platform wall: white
  bevelled tiles, the name on a blue enamel plaque, the grid on a panel. Anything to
  read is on a panel or a plaque, never straight on the tiles.
- **Light and dark set the same variables** in `css/metro.css` (a test checks), and
  nothing outside it has a colour of its own but the lines. The page follows the
  device unless Settings says otherwise.
- **Every circle is the same size.** In the corner of its square, a number there at
  the start has a light grey lock, and one of the robot's has a robot, unless
  Settings hides them.
- **One layout for every device.** The name is in the middle of the top row, with
  help and settings on its left and new game and stats on its right, always. The
  controls are one block in one order, under the grid, or beside it in a window at
  least as wide as it is tall. Only sizes change.
- **No notes.** Every puzzle solves by the robot's three rules, and from any
  correct position one of them gives a next square, so there is nothing to note.
- **A solved grid has two orders.** First the top row and the first column read 1,
  2, 3…: that table is the same whichever 1 is in the corner. Then the group's own
  order, which shows its pattern and has names along the edges: I for the identity,
  which is always number 1, R and its powers for turns, F for flips.
- **The robot's squares are worked out, never saved.** `G.grid` in `js/app.js` is
  the givens and the player's own; `grid` adds what the robot fills in from it
  (`js/robot.js`), one at a time at the pace set in Settings. So undo, erase and a
  reload can't leave its work behind. They become the player's when it is turned
  off or the puzzle is solved.
- **No typeface that can't be given away** goes in `fonts/`. Parisine, the
  Métro's own, is only named in the font list, for devices that have it.
- **Settings follow Podium's Appearance page**: each choice is a button that
  previews itself, it applies at once, and restoring asks for a second tap.
- On a phone with the browser's bars showing (390×664), a puzzle up to 7×7 and
  its buttons fit on one screen.
- On a wide screen the grid and everything beside it fit in the window.
- **The site can be open in several tabs.** Everything saved goes through
  `js/store.js`, which takes in what is stored before changing its own part.
- Nothing leaves the browser: no accounts, no analytics, no other servers.

## Making a change

1. Work on a branch off `main`, and open a pull request into it.
2. `npm test` and `npm run pages` pass. Look at what changed in a browser, in
   light and in dark.
3. Add a line to `CHANGELOG.md` under the next version.

## Releasing

Only when the owner asks. Raise the version in `js/version.js`, `package.json`
and `CACHE` in `sw.js` together (a test checks), date its entry in
`CHANGELOG.md`, and merge `main` into `live`. Installed copies pick the new
version up from the changed `sw.js`.

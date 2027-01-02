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
  every size in Chromium (`CHROME=/path/to/chrome` to use one already installed), and
  with `BROWSER=webkit` in Safari's engine. GitHub runs both for every pull request.
- `npm run images` draws the icons and the link picture again from the numbers.
- `node tools/make-frame.mjs` draws the frame around the grid (`img/frame`, in light and
  dark).
- `python3 tools/make-numbers.py` makes the numbers' outlines in `js/lines.js` from
  Hind (it needs fonttools and brotli).

## Rules worth knowing

- **Change the generator only on purpose.** A puzzle is drawn from its name, so any
  change to how `js/maker.js` or `js/groups.js` uses random numbers, or to the order of the
  groups of one size, changes every shared link and saved game. A test holds some puzzles
  fixed.
- **Nothing is kept for older versions before 1.0.** When a name or what is saved changes,
  the old way goes, with a line in `CHANGELOG.md` for what stops working. `js/store.js`
  drops whatever it can't read. Groups found stay, whatever the puzzle they were found in is
  called.
- **From 5×5 up every puzzle must need the corner rule**, and every puzzle must
  solve by the steps the hints can explain.
- **There are two kinds.** In the usual one a matching rectangle can be any way round,
  which is safe because its groups are commutative. In the advanced one, *Only flipped*,
  it can't be on its side: these have a u in their name, hide one of the other seven
  groups, come only at 6, 8, 10 and 12, and have a sign on the frame. In the code the first is
  `diagonal: true`. Anything that follows the corner rule has to be told. In a corner step
  `from[k]` always has the number of `to[k]`, so for a rectangle on its side its second and
  third corners have changed places. What people read is about the usual kind, and the
  advanced one has a part of its own.
- **A level says what a person has to do**, not how many numbers are given (`ASKS` in
  `js/maker.js`), so that it means the same at every size. Level names are in French.
- **One look: a Métro station.** Numbers only. Number v is a circle in the colour of
  Métro line v, RATP's own (`LINES` in `js/lines.js`), white or dark as on the
  line's sign. A test holds the twelve colours. The page is the platform wall: white
  bevelled tiles, the name on a blue enamel plaque, the grid in a
  plain honey-coloured moulding like the ones around its advertisements, without their
  ornaments. Anything to
  read is on a panel or a plaque, never straight on the tiles.
- **No words on the main page** but the name: everything there is said with symbols
  (`npm run pages` checks). `say()` in `js/app.js` says the same in words in `#msg`,
  which only a screen reader meets. Words belong in First steps, How to play, Settings,
  This puzzle and the other pages.
- **A picked number or eraser is outlined and doesn't move.**
- **Light and dark set the same variables** in `css/metro.css` (a test checks), and
  nothing outside it has a colour of its own but the lines. The page follows the
  device unless Settings says otherwise.
- **Every circle is the same size.** In the corner of its square, a number there at
  the start has a light grey lock, and one of the robot's has a robot, unless
  Settings hides them.
- **One layout for every device.** The name is in the middle of the top row, with
  help and settings on its left and new game and stats on its right, always, as rounded
  rectangles of the same height and enamel as the name, lined up
  with the edges of the frame (on a phone on its side, with the ends of the tools and the
  numbers). Under
  the grid are two rows as wide as the frame: the numbers and the eraser, then undo and
  redo, a wider gap, and the robot, magnifying glass and hint. In a window
  clearly wider than it is tall the tools are on the left of the grid and the numbers on
  its right, so that the grid and the name stay in the middle. When a puzzle is solved the result takes
  the numbers' place and what comes next the tools', so that nothing moves. Only sizes
  change, and they follow the shorter side of
  the window, so that the buttons stay close in size to the grid's circles.
- **No notes.** Every puzzle solves by the robot's three rules, and from any
  correct position one of them gives a next square, so there is nothing to note.
- **Unshuffled, a solved grid is its group's own table**, in the order it was made in,
  and each number turns into what it stands for and keeps its colour: I for the
  identity, whichever number that is, R and its powers for turns, F for flips.
- **The robot's squares are worked out, never saved.** `G.grid` in `js/app.js` is
  the givens and the player's own; `grid` adds what the robot fills in from it
  (`js/robot.js`), one at a time at the pace set in Settings. So undo, erase and a
  reload can't leave its work behind. They become the player's when it is turned
  off or the puzzle is solved.
- **No typeface that can't be given away** goes in `fonts/`. Parisine, the
  Métro's own, is only named in the font list, for devices that have it.
- **A group is found if the robot did none of the fourth corners** (`G.corners` in
  `js/app.js`). The easy squares it may do.
- **The magnifying glass shows wrong numbers**, and nothing else. It and the robot are
  off when a puzzle starts, and are kept with each puzzle, not in Settings.
- **A number that is there stays** until it is erased, or the same one is pressed on
  it again. Another can't go on top, by tap, key or drag.
- **The robot waits for mistakes.** It adds nothing while the magnifying glass sees
  one, and a red cross on its button says so.
- **A hint is the easiest square there is**: one that its row and column settle, if there
  is any, and a fourth corner only when there isn't.
- **Hints come in stages**, one press each: the square, why (for a corner its
  rectangle, then the matching one), then the number.
- **What La stratégie and First steps say is tested.** Their examples, rules of thumb and
  practice questions come from real grids (`js/lessons.js`), and the numbers in the
  words are held to them in `test/strategy.test.mjs`.
- **Les mathématiques multiplies from the left.** A product is done from right to left,
  so a new move m after s is m·s: row m, column s. `draw(s, m, 1)` in `js/object.js` has to
  equal `draw(table[m][s], 0, 0)`, which a test checks for every group.
- **Settings follow Podium's Appearance page**: each choice is a button that
  previews itself and applies at once. What is only on or off is a switch, and
  what can't be taken back asks for a second tap.
- **The main page never scrolls**, at any size in `npm run pages`, playing or solved.
- **A hint counts from its first press**, and once however far it goes.
- **The site can be open in several tabs.** Everything saved goes through
  `js/store.js`, which takes in what is stored before changing its own part.
- Nothing leaves the browser: no accounts, no analytics, no other servers. What can is the
  copy that Settings saves, when it is asked to, as a file.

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

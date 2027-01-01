# Latin Quarter

A daily logic puzzle for the browser: plain JavaScript, no build step, no
dependencies. The site is <https://latinquarter.jthaler.net>, served by GitHub
Pages from the `live` branch. `main` is where work lands; `live` moves only
when the owner asks for a release. `README.md` says what each file is.

## Commands

- `npm run serve` serves the site at <http://localhost:8765>. The offline copy
  is off there, so changes show at once; `?sw` turns it on.
- `npm test` checks the puzzles and the files.
- `npm run setup` once, then `npm run pages`, opens every look at every size in
  Chromium (`CHROME=/path/to/chrome` to use one already installed).
- `npm run images` draws the icons and the link picture again from the tiles.

## Rules worth knowing

- **The generator is frozen.** A puzzle is drawn from its seed, so any change to
  how `js/puzzle.js` or `js/groups.js` uses random numbers changes every daily
  puzzle, past and to come, and every saved game. A test holds two days fixed.
  If it has to change, change it from a future date on.
- **From 5×5 up every puzzle must need the corner rule**, and every puzzle must
  solve by the steps the hints can explain.
- **A look is complete or not there**: ten colours in `js/looks.js`, its
  variables and decoration in `css/looks.css`, all three sets of symbols. Each
  drawing stands out from its tile by 3 to 1 or more.
- **Settings follow Podium's Appearance page**: each choice is a button that
  previews itself, it applies at once, and restoring asks for a second tap.
- On a phone with the browser's bars showing (390×664), the day's puzzle and its
  buttons fit on one screen.
- Nothing leaves the browser: no accounts, no analytics, no other servers.

## Making a change

1. Work on a branch off `main`, and open a pull request into it.
2. `npm test` and `npm run pages` pass. Look at what changed in a browser, in
   every look it touches.
3. Add a line to `CHANGELOG.md` under the next version.

## Releasing

Only when the owner asks. Raise the version in `js/version.js`, `package.json`
and `CACHE` in `sw.js` together (a test checks), date its entry in
`CHANGELOG.md`, and merge `main` into `live`. Installed copies pick the new
version up from the changed `sw.js`.

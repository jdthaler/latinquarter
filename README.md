# Latin Quarter

**A logic puzzle about the fourth corner.** Play it at
**<https://latinquarter.jthaler.net>**. Vibe coded by Jesse Thaler.

Fill the grid so that it keeps two rules:

1. **No repeats.** Every row and every column has each symbol once.
2. **The fourth corner.** Any two rows and two columns cross at the corners of
   a rectangle. When two rectangles agree at three corners, they agree at the
   fourth.

Every puzzle has one answer and can be solved without guessing. Once it is
solved, the rows and columns can be put in order, and named, to show what the
grid was hiding: the multiplication table of a group. The second rule is the
*quadrangle criterion*, which a Latin square keeps exactly when it is such a
table, shuffled. [Les mathématiques](https://latinquarter.jthaler.net/maths/) explains
why.

## What's there

- **As many puzzles as you like**, from 3×3 to 12×12, easy, medium or hard. The
  + button opens a panel to choose from, and can go back to one left unfinished.
  A puzzle's address leads to the same puzzle, so it can be shared.
- **Three ways to play a symbol**: pick a square and then the symbol, the symbol
  and then as many squares as you like, or drag it there.
- **A robot** that fills in squares for you as you play, by the rules chosen in
  Settings: the only symbol that fits, the only square left for a symbol, and the
  fourth corner. Undo takes its work back along with the move that led to it.
- **Hints that explain themselves.** The first press shows where to look and
  why, and the second fills the square in. Settings can turn them off.
- **Marks for repeats** in a row or column. Settings can mark broken corners too,
  or any mistake, or nothing.
- **Notes** that stay readable on a big grid. Each symbol has its own place in a
  square, and with notes on a symbol stays in hand from square to square.
- **Stats** (the button beside +): the size, level, time, hints and what is left
  to place, and which of the 22 groups you have found so far.
- **Undo and redo, and a keyboard**: arrows to move, numbers to place (0,
  - and = are 10, 11 and 12), Backspace to erase, N for notes, R for the robot, H for a hint,
  Z to undo, Y to redo, Escape to let go of a square.
- **Five looks** (enamel plaques, stained glass, Belle Époque Métro, modern Métro,
  café terrace) and **two sets of symbols** (pictures and numbers), chosen in
  Settings. Symbols 1 to 12 have the colours of Métro lines 1 to 12 in all of them.
- It works on phones, tablets and computers, and offline. There are no accounts
  and no tracking: settings and puzzles are kept in the browser.

| Size | Hidden groups |
|---|---|
| 3×3 | ℤ₃ |
| 4×4 | ℤ₄, ℤ₂×ℤ₂ |
| 5×5 | ℤ₅ |
| 6×6 | ℤ₆, S₃ |
| 7×7 | ℤ₇ |
| 8×8 | ℤ₈, ℤ₄×ℤ₂, ℤ₂×ℤ₂×ℤ₂, D₄, Q₈ |
| 9×9 | ℤ₉, ℤ₃×ℤ₃ |
| 10×10 | ℤ₁₀, D₅ |
| 11×11 | ℤ₁₁ |
| 12×12 | ℤ₁₂, ℤ₆×ℤ₂, A₄, D₆, Dic₃ |

At 3×3 and 4×4 every Latin square obeys the corner rule, so there it is only a
shortcut. From 5×5 up, every puzzle needs it.

## The code

Plain HTML, CSS and JavaScript, with no build step and no dependencies.

| | |
|---|---|
| `js/groups.js` | every group of 3 to 12 elements, as tables, with names for the elements |
| `js/puzzle.js` | making puzzles, solving them as a person would, hints, the names of puzzles |
| `js/art.js`, `js/looks.js` | the symbols, and the Métro line colours they are on |
| `js/app.js`, `js/drag.js` | the page, and dragging symbols onto the grid |
| `js/robot.js` | the robot and its rules |
| `js/newgame.js`, `js/stats.js`, `js/settings.js` | the New game, This puzzle and Settings panels |
| `js/edges.js` | the names beside an unshuffled grid |
| `js/store.js`, `js/moves.js` | what is remembered, and each game's moves |
| `css/game.css`, `css/looks.css`, `img/` | the layout, the five looks, and what is behind three of them |
| `sw.js` | the copy that works offline |

To run it: `npm run serve`, then open <http://localhost:8765>.
To test it: `npm test`, which checks the groups, the generator (with a
brute-force count of answers), the hints and the files. `npm run setup` once
and then `npm run pages` opens every look at ten screen sizes in Chromium and
checks the layout, accessibility, settings and offline copy.

## Credits

The quadrangle criterion goes back to M. Frolov (1890). The closest relative
among puzzles that we know of is
[Group](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/java/group.html),
an unfinished game by Simon Tatham.

The typefaces are Barlow Semi Condensed, Grenze, Grenze Gotisch, Amarante,
Alegreya Sans, Yeseva One, Kalam and Hind, under the SIL Open Font License
(`fonts/LICENSE-*.txt`). Hind stands in for Parisine, the Métro's own typeface by
Jean-François Porchez, which is sold by Typofonderie and isn't included; the
modern Métro look uses it on a device that has it. Everything else is under the [MIT License](LICENSE).

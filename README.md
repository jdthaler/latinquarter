# Latin Quarter

**A logic puzzle about the fourth corner.** Play it at
**<https://latinquarter.jthaler.net>**. Vibe coded by Jesse Thaler.

Fill the grid so that it keeps two rules:

1. **No repeats.** Every row and every column has each number once. A grid that
   keeps this rule is called a Latin square.
2. **The fourth corner.** Any two rows and two columns cross at the corners of
   a rectangle. When two rectangles agree at three corners, they agree at the
   fourth.

Every puzzle has one answer and can be solved without guessing. Once it is
solved, it can be unshuffled to show what the grid was hiding: the multiplication table of a group. The second rule is the
*quadrangle criterion*, which a Latin square keeps exactly when it is such a
table, shuffled. [Les mathématiques](https://latinquarter.jthaler.net/maths/) explains
why, and [La stratégie](https://latinquarter.jthaler.net/strategie/) how to get good at it.

## What's there

- **As many puzzles as you like**, from 3×3 to 12×12, easy, medium or hard. The
  + button opens a panel to choose from, and can go back to one left unfinished.
  A puzzle's address leads to the same puzzle, so it can be shared.
- **Diagonal flips**, if you choose them in New game: in these puzzles a rectangle
  still matches when it is flipped along a diagonal or turned on its side, because
  the group they hide is commutative. They have a sign on the frame.
- **Three ways to play a number**: pick a square and then the number, the number
  and then as many squares as you like, or drag it there. The eraser, beside the
  numbers, works the same way. Pressing a square that has the picked number erases
  it too. A different number has to be erased before another can go there.
- **A robot** that fills in squares for you as you play, by the rules chosen in
  Settings and at the pace chosen there: the only number that fits, the only square
  left for a number, and the fourth corner. Undo takes its work back along with the
  move that led to it. While the magnifying glass sees a mistake, it waits.
- **Hints in stages.** The first press shows a square that can be filled, the next
  ones show why, a little at a time, and the last fills it in. It counts as one hint
  from the first press. Settings can turn them off.
- **A magnifying glass** that points out wrong numbers.
- **Stats** (the button beside +): the size, level, time, hints and what is left
  to place, and which of the 22 groups you have found so far.
- **Undo and redo, and a keyboard**: arrows to move, numbers to place (0, - and =
  are 10, 11 and 12), Backspace to erase, R for the robot, P to point out
  mistakes, H for a hint, Z to undo, Y to redo, Escape to let go of a square.
- **A Métro station**: the numbers are lines 1 to 12 in their own colours, on a wall
  of white bevelled tiles, in a frame like the ones around the Métro's
  advertisements. It has a light and a dark mode, and follows the device
  unless Settings says otherwise. The main page has no words on it but the name.
- It works on phones, tablets and computers, and offline. There are no accounts
  and no tracking: settings and puzzles are kept in the browser, and Settings can
  clear them.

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
| `js/lines.js` | the numbers in their circles, in the lines' colours, what they stand for, and the lock and robot marks |
| `js/mode.js` | light or dark |
| `js/app.js`, `js/drag.js` | the page, and dragging numbers onto the grid |
| `js/robot.js` | the robot and its rules |
| `js/newgame.js`, `js/stats.js`, `js/settings.js` | the New game, This puzzle and Settings panels |
| `js/strategy.js`, `js/lessons.js` | the strategy page, and its examples, practice questions and walk through a puzzle |
| `js/rectangles.js` | the two rectangles of the corner rule, as they are drawn |
| `js/maths.js`, `js/object.js` | the tables on the maths page, and the clock, triangle, switches and so on that each group acts on |
| `js/store.js`, `js/moves.js` | what is remembered, and each game's moves |
| `css/game.css`, `css/metro.css`, `img/` | the layout, the station in light and dark, and its tiles and frame |
| `sw.js` | the copy that works offline |

To run it: `npm run serve`, then open <http://localhost:8765>.
To test it: `npm test`, which checks the groups, the generator (with a
brute-force count of answers), the hints, the maths page's drawings and counts, and
the files. `npm run setup` once
and then `npm run pages` opens it in light and dark at many screen sizes in Chromium and
checks the layout, accessibility, settings and offline copy. `BROWSER=webkit npm run pages`
does the same in Safari's engine, and GitHub runs both for every change.

## Credits

The quadrangle criterion goes back to M. Frolov (1890). The closest relative
among puzzles that we know of is
[Group](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/java/group.html),
an unfinished game by Simon Tatham.

The typeface is Hind, by the Indian Type Foundry, under the SIL Open Font License
(`fonts/LICENSE-hind.txt`). It stands in for Parisine, the Métro's own by
Jean-François Porchez, which is sold by Typofonderie and isn't included; the page
uses it on a device that has it. RATP tells the story of
[the tiles](https://www.ratp.fr/en/discover/decouvrir/behind-scenes/are-you-familiar-friezes-metro).
Everything else is under the [MIT License](LICENSE).

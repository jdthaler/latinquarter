# Latin Quarter

**A daily logic puzzle about the fourth corner.** Play it at
**<https://latinquarter.jthaler.net>**. Vibe coded by Jesse Thaler.

Fill the grid so that it keeps two rules:

1. **No repeats.** Every row and every column has each symbol once.
2. **The fourth corner.** Any two rows and two columns cross at the corners of
   a rectangle. When two rectangles agree at three corners, they agree at the
   fourth.

Every puzzle has one answer and can be solved without guessing. Once it is
solved, the rows and columns can be put in order to show what the grid was
hiding: the multiplication table of a group. The second rule is the
*quadrangle criterion*, which a Latin square keeps exactly when it is such a
table, shuffled. [The maths](https://latinquarter.jthaler.net/maths/) explains
why.

## What's there

- **A puzzle a day**, the same for everyone, harder through the week: 5×5 on
  Monday to 7×7 on Saturday and 8×8 on Sunday. The last seven days stay open.
- **Practice** at any size from 4×4 to 10×10, easy, medium or hard. A
  practice puzzle's address leads to the same puzzle, so it can be shared.
- **Hints that explain themselves.** The first press shows where to look and
  why, and the second fills the square in.
- **Notes, undo, and a keyboard**: arrows to move, numbers to place (0 is 10),
  Backspace to erase, N for notes, H for a hint, Z to undo.
- **Four looks** (plaques and mosaics, stained glass, Belle Époque Métro, café
  terrace) and **three sets of symbols** (pictures, numbers, shapes), chosen in
  Settings.
- It works on phones, tablets and computers, and offline. There are no accounts
  and no tracking: settings and puzzles are kept in the browser.

| Size | Hidden groups |
|---|---|
| 4×4 | ℤ₄, ℤ₂×ℤ₂ (at this size every Latin square obeys the corner rule, so it is only a shortcut) |
| 5×5 | ℤ₅ |
| 6×6 | ℤ₆, S₃ |
| 7×7 | ℤ₇ |
| 8×8 | ℤ₈, ℤ₄×ℤ₂, ℤ₂×ℤ₂×ℤ₂, D₄, Q₈ |
| 9×9 | ℤ₉, ℤ₃×ℤ₃ |
| 10×10 | ℤ₁₀, D₅ |

## The code

Plain HTML, CSS and JavaScript, with no build step and no dependencies.

| | |
|---|---|
| `js/groups.js` | every group of 3 to 10 elements, as tables |
| `js/puzzle.js` | making puzzles, solving them as a person would, hints, the daily puzzle |
| `js/art.js`, `js/looks.js` | the symbols, and each look's colours |
| `js/app.js`, `js/settings.js`, `js/store.js` | the page, Settings, what is remembered |
| `css/game.css`, `css/looks.css` | the layout, and the four looks |
| `sw.js` | the copy that works offline |

To run it: `npm run serve`, then open <http://localhost:8765>.
To test it: `npm test`, which checks the groups, the generator (with a
brute-force count of answers), the hints and the files. `npm run setup` once
and then `npm run pages` opens every look at eight screen sizes in Chromium and
checks the layout, accessibility, settings and offline copy.

## Credits

The quadrangle criterion goes back to M. Frolov (1890). The closest relative
among puzzles that we know of is
[Group](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/java/group.html),
an unfinished game by Simon Tatham.

The typefaces are Barlow Semi Condensed, Grenze, Grenze Gotisch, Amarante,
Alegreya Sans, Yeseva One and Kalam, under the SIL Open Font License
(`fonts/LICENSE-*.txt`). Everything else is under the [MIT License](LICENSE).

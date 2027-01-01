// looks.js: the five looks, and the colours they share. Everything else about a
// look is in css/looks.css, under [data-look="…"].

/** Symbols 1 to 12 are Métro lines 1 to 12, in the colours RATP gives them. For
 *  each: the line's colour, a picture's colour on it, and a number's, which is
 *  white or black as it is on the line's signs. Each stands out from the tile by
 *  at least 3 to 1 (test/site.test.mjs). */
const BLACK = '#25222b', WHITE = '#ffffff';
const LINES = [null,
  ['#ffcd00', '#7a3d06', BLACK],   // 1, bouton d’or
  ['#003ca6', '#ffd75e', WHITE],   // 2, azur
  ['#837902', '#fffbe6', WHITE],   // 3, olive
  ['#cf009e', '#fff0fb', WHITE],   // 4, parme
  ['#ff7e2e', '#571405', BLACK],   // 5, orange
  ['#6eca97', '#123f2b', BLACK],   // 6, menthe
  ['#fa9aba', '#8c0c3c', BLACK],   // 7, rose
  ['#e19bdf', '#3a1658', BLACK],   // 8, lilas
  ['#b6bd00', '#3b3a00', BLACK],   // 9, acacia
  ['#c9910d', '#1f1713', BLACK],   // 10, ocre
  ['#704b1c', '#fff1da', WHITE],   // 11, marron
  ['#007852', '#ffefb8', WHITE],   // 12, sapin
];
const flat = LINES.map((l) => l && { bg: l[0], flat: l[0], fg: l[1], number: l[2] });

/** The same glass with light behind it: paler in the middle, but not so much
 *  that a white drawing is lost. */
const lit = flat.map((k) => k && { ...k, bg: `radial-gradient(circle at 42% 34%, color-mix(in srgb, ${k.flat}, white ${k.number === WHITE ? 14 : 42}%), ${k.flat})` });

export const LOOKS = {
  plaques: {
    name: 'Enamel plaques', theme: '#e2d8c3', rings: ['yellow', 'blue'], ink: flat,
    about: 'Paris street signs have been white on blue in a green frame since 1844. Behind is a tall Haussmann window with its iron balcony.',
  },
  glass: {
    name: 'Stained glass', theme: '#1b1626', rings: ['white', 'orange'], ink: lit,
    about: 'After the Sainte-Chapelle of 1248, across the river from the Latin Quarter. A petal of the rose lights up as each symbol is completed.',
  },
  metro: {
    name: 'Belle Époque Métro', theme: '#174536', rings: ['orange', 'blue'], ink: flat,
    about: 'Hector Guimard’s green iron entrances of 1900, with lamps like flower buds, and the bevelled tiles of the stations.',
  },
  modern: {
    name: 'Modern Métro', theme: '#e9edf4', rings: ['orange', 'blue'], ink: flat,
    about: 'Today’s signs: station names in white on dark blue, a circle for each line, and a piece of the map. The Métro has its own typeface, Parisine; these are in Hind, the closest free one.',
  },
  cafe: {
    name: 'Café terrace', theme: '#5c1420', rings: ['yellow', 'blue'], ink: flat,
    about: 'A striped awning, and saucers on zinc. Café counters were zinc for so long that “le zinc” came to mean the café.',
  },
};

export const SETS = { pictures: 'Pictures', numbers: 'Numbers' };

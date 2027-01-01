// looks.js: the four looks. Each has a colour for every symbol (the tile, the
// drawing on it, and a second colour for details); everything else about a
// look is in css/looks.css, under [data-look="…"].
//
// The ten colours of a look differ in lightness as well as hue, so they can be
// told apart without full colour vision, and every drawing stands out from its
// tile by at least 3 to 1 (test/looks.test.mjs).

const glass = (light, deep) => ({ bg: `radial-gradient(circle at 42% 34%, ${light}, ${deep})`, flat: deep, fg: '#15101f', detail: light });

export const LOOKS = {
  plaques: {
    name: 'Plaques and mosaics', art: 'mosaic', theme: '#dcd0b6', rings: ['yellow', 'blue'],
    ink: [null,
      { bg: '#f8d978', fg: '#a8550f', detail: '#7f3f10' },
      { bg: '#f3ead6', fg: '#22222b', detail: '#e09a1d' },
      { bg: '#9fd0ea', fg: '#b3261f', detail: '#7d1b1b' },
      { bg: '#1d6a4b', fg: '#f4efe0', detail: '#ffd35c' },
      { bg: '#bf3a2a', fg: '#ffffff', detail: '#f6c9b8' },
      { bg: '#1c3c8c', fg: '#e9eefc', detail: '#9fb4e8' },
      { bg: '#f2bccb', fg: '#a0184f', detail: '#1f6b45' },
      { bg: '#6a3d86', fg: '#f6ecd8', detail: '#b995cf' },
      { bg: '#56b8aa', fg: '#0d2b4d', detail: '#ffffff' },
      { bg: '#d9651b', fg: '#fff4de', detail: '#f4b183' }],
  },
  glass: {
    name: 'Stained glass', art: 'line', theme: '#1b1626', rings: ['white', 'orange'],
    ink: [null, glass('#ffe07a', '#e8a000'), glass('#f4fdff', '#a9dcf2'), glass('#ff9482', '#e0362f'),
      glass('#7cebb0', '#149a62'), glass('#dcb6ff', '#9250e4'), glass('#8fbaff', '#3468ea'),
      glass('#ffc4e0', '#ee6fb0'), glass('#e6f58e', '#9db822'), glass('#9af3ee', '#17a5a8'), glass('#ffb27a', '#dd6512')],
  },
  metro: {
    name: 'Belle Époque Métro', art: 'line', theme: '#174536', rings: ['orange', 'blue'],
    ink: [null,
      { bg: '#e3ad3f', fg: '#3b2410', detail: '#e3ad3f' },
      { bg: '#f4ead0', fg: '#2a2023', detail: '#f4ead0' },
      { bg: '#8fc1cf', fg: '#7c1f2e', detail: '#8fc1cf' },
      { bg: '#236b55', fg: '#fbe9b5', detail: '#236b55' },
      { bg: '#b4472f', fg: '#fff3df', detail: '#b4472f' },
      { bg: '#553066', fg: '#f6e3f5', detail: '#553066' },
      { bg: '#eab2bf', fg: '#5a1030', detail: '#eab2bf' },
      { bg: '#24406e', fg: '#e6eefb', detail: '#24406e' },
      { bg: '#5cae9d', fg: '#0c2c38', detail: '#5cae9d' },
      { bg: '#d9692c', fg: '#fff6e6', detail: '#d9692c' }],
  },
  cafe: {
    name: 'Café terrace', art: 'line', theme: '#5c1420', rings: ['yellow', 'blue'],
    ink: [null,
      { bg: '#f2b84b', fg: '#5b2c0e', detail: '#f2b84b' },
      { bg: '#2b2b31', fg: '#f7efe0', detail: '#2b2b31' },
      { bg: '#bfe0ea', fg: '#a3262b', detail: '#bfe0ea' },
      { bg: '#2b7353', fg: '#fdf3d7', detail: '#2b7353' },
      { bg: '#c04632', fg: '#fff6ea', detail: '#c04632' },
      { bg: '#27458f', fg: '#eef2ff', detail: '#27458f' },
      { bg: '#f2b7c3', fg: '#6b1236', detail: '#f2b7c3' },
      { bg: '#6c3f8f', fg: '#f7ebff', detail: '#6c3f8f' },
      { bg: '#4fb0a5', fg: '#0b2f3a', detail: '#4fb0a5' },
      { bg: '#dc6c22', fg: '#fff6e6', detail: '#dc6c22' }],
  },
};

export const SETS = { pictures: 'Pictures', numbers: 'Numbers', shapes: 'Shapes' };

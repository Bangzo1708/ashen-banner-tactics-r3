// Ashen Banner — static design data: board geometry, terrain, classes, maps.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const COLS = 10;
export const ROWS = 8;
export const TILE = 72;
export const BOARD_X = 24;
export const BOARD_Y = 104;
export const PANEL_X = 768;

export const TERRAIN = {
  '.': { name: 'Embergrass', move: 1, def: 0, avoid: 0, blocked: false, blurb: 'Open ground' },
  F: { name: 'Cinderwood', move: 2, def: 1, avoid: 25, blocked: false, blurb: 'Cover: +1 DEF, +25 avoid' },
  H: { name: 'High Crag', move: 2, def: 1, avoid: 10, blocked: false, blurb: 'Height: +2 damage, +10 avoid' },
  W: { name: 'Glasswater', move: 99, def: 0, avoid: 0, blocked: true, blurb: 'Impassable water' },
  R: { name: 'Broken Wall', move: 99, def: 0, avoid: 0, blocked: true, blurb: 'Impassable rubble' },
  T: { name: 'Banner Fort', move: 1, def: 2, avoid: 15, blocked: false, blurb: 'Fort: +2 DEF, heals 4 / round' },
};

export const CLASSES = {
  knight: { label: 'Banner Knight', hp: 34, atk: 13, def: 6, move: 4, minR: 1, maxR: 1, speed: 9, hit: 92, crit: 8, color: '#3f7fbf', trim: '#ffd166', ability: 'Shieldwall: counterattacks hit +3 harder.' },
  archer: { label: 'Vale Archer', hp: 24, atk: 12, def: 3, move: 4, minR: 2, maxR: 3, speed: 12, hit: 88, crit: 18, color: '#3d9970', trim: '#ffe9a8', ability: 'Longshot: range 2-3, high crit. No counter at range 1.' },
  mage: { label: 'Pyre Mage', hp: 22, atk: 15, def: 2, move: 3, minR: 1, maxR: 2, speed: 8, hit: 84, crit: 12, color: '#8b4fc4', trim: '#ffb347', ability: 'Emberburst: splash damage to tiles beside the target.' },
  cleric: { label: 'Dawn Cleric', hp: 25, atk: 8, def: 4, move: 4, minR: 1, maxR: 2, speed: 10, hit: 90, crit: 5, color: '#e8e3d3', trim: '#f2b134', ability: 'Mend: heal an ally for 14 instead of attacking.' },
  brute: { label: 'Crag Brute', hp: 36, atk: 14, def: 5, move: 3, minR: 1, maxR: 1, speed: 6, hit: 86, crit: 10, color: '#b03a3a', trim: '#2b2b2b', ability: 'Heavy axe, slow feet.' },
  stalker: { label: 'Ash Stalker', hp: 24, atk: 12, def: 3, move: 5, minR: 1, maxR: 1, speed: 11, hit: 90, crit: 22, color: '#5a3d6e', trim: '#c9a7eb', ability: 'Fast flanker with a crit dagger.' },
  hexer: { label: 'Mire Hexer', hp: 22, atk: 14, def: 2, move: 3, minR: 1, maxR: 2, speed: 7, hit: 85, crit: 10, color: '#7a2e5a', trim: '#9be15d', ability: 'Hex bolts splash like emberburst.' },
  slinger: { label: 'Stone Slinger', hp: 23, atk: 11, def: 3, move: 4, minR: 2, maxR: 3, speed: 9, hit: 87, crit: 14, color: '#a05a2c', trim: '#f4d35e', ability: 'Keeps distance, pelts from range 3.' },
};

export const MAPS = [
  {
    name: 'Map 1 · Ember Vale Crossing',
    objective: 'Defeat all 5 raiders. Hold the fort, use the wood.',
    rows: [
      '....F..H..',
      '.F....W.F.',
      '..H.F.W.R.',
      '...F..T...',
      '.F....F.H.',
      '....HH....',
      '..F..W..F.',
      '....F...R.',
    ],
    players: [['knight', 'Bram', 2, 3], ['archer', 'Sella', 3, 4], ['mage', 'Orin', 2, 6], ['cleric', 'Mira', 1, 5]],
    enemies: [['brute', 'Ghor', 6, 4], ['stalker', 'Vex', 7, 2], ['hexer', 'Ula', 8, 5], ['brute', 'Durg', 7, 6], ['slinger', 'Pik', 8, 3]],
  },
  {
    name: 'Map 2 · Glasswater Ford',
    objective: 'Cross the ford. Archers rule the banks — break them first.',
    rows: [
      '..F.WW..H.',
      '....WW.F..',
      '.H..WW....',
      '....T.W.F.',
      '.F......H.',
      '....WW..F.',
      '..F.WW.R..',
      'H...WW....',
    ],
    players: [['knight', 'Bram', 1, 3], ['archer', 'Sella', 2, 5], ['mage', 'Orin', 1, 6], ['cleric', 'Mira', 0, 4]],
    enemies: [['stalker', 'Vex', 6, 1], ['slinger', 'Pik', 8, 2], ['brute', 'Ghor', 7, 4], ['hexer', 'Ula', 9, 5], ['stalker', 'Nyx', 6, 6], ['brute', 'Durg', 8, 7]],
  },
  {
    name: 'Map 3 · The Ashen Banner',
    objective: 'Final stand: rout the warband and raise the banner.',
    rows: [
      '.F..H..F..',
      '..R....R..',
      '.F..TT..F.',
      '....FF....',
      '.H..FF..H.',
      '..F....F..',
      '.R..HH..R.',
      '....F.....',
    ],
    players: [['knight', 'Bram', 2, 5], ['archer', 'Sella', 1, 6], ['mage', 'Orin', 3, 6], ['cleric', 'Mira', 2, 7]],
    enemies: [['brute', 'Ghor', 6, 2], ['hexer', 'Ula', 7, 1], ['stalker', 'Vex', 8, 4], ['slinger', 'Pik', 7, 6], ['brute', 'Durg', 5, 3], ['stalker', 'Nyx', 6, 5]],
  },
];

// Emberdeep — every tuning number and colour in one place.
// The playfield is a fixed 1280x800 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800 };

export const PLAYER = {
  maxHp: 62,
  energyPerTurn: 3,
  drawPerTurn: 5,
  startGold: 40,
};

export const COMBAT = {
  handMax: 10,
  burnTick: 2,
  weakFactor: 0.75,
  vulnerableFactor: 1.5,
};

export const MAP_ROWS = 9;

export const PALETTE = {
  backdrop: '#14100c',
  panel: '#241c14',
  panelEdge: '#6b4f2a',
  text: '#f5ead6',
  muted: '#b3a284',
  gold: '#f2c94c',
  ember: '#ff7a2f',
  emberDeep: '#c73e1d',
  hp: '#e5534b',
  block: '#5aa9e6',
  energy: '#4fc3f7',
  cardAttack: '#8a2f23',
  cardSkill: '#2f5d8a',
  cardPower: '#6d4a9e',
  cardBg: '#f7ecd4',
  cardText: '#241c14',
  enemy: '#3a2b3f',
  mapPath: '#8a6d3b',
  rest: '#7fb069',
  treasure: '#f2c94c',
  elite: '#c73e1d',
  boss: '#8e2de2',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const TITLE = 'Emberdeep';
export const SUBTITLE = 'A roguelike deckbuilder in the flooded ember mine';

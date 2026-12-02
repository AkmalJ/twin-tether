// Twin Tether — shared constants: view geometry, arena, tuning and palettes.
// Every other module reads its numbers from here so the balance lives in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const TOP_BAR_H = 64;
export const BOTTOM_BAR_H = 44;

// Playable arena inside the two HUD bars (boss bar lives between them).
export const FIELD = { x: 16, y: 104, w: 1248, h: 560 };
export const CENTRE = { x: FIELD.x + FIELD.w / 2, y: FIELD.y + FIELD.h / 2 };

export const SHIP_RADIUS = 13;
export const SHIP_SPEED = 348;
export const START_LIVES = 3;
export const INVULN_SECONDS = 2;
export const COMBO_WINDOW = 3; // seconds before the combo chain decays
export const TETHER_BASE_HALF = 5; // half-thickness of the beam in px (generous: kills feel instant)
export const TETHER_WIDE_HALF = 13;

export const ENEMY_DEFS = {
  seeker:   { score: 100, radius: 14, speed: 118, color: '#ff3b5c', label: 'SEEKER' },
  drifter:  { score: 100, radius: 13, speed: 104, color: '#ff9f2e', label: 'DRIFTER' },
  splitter: { score: 150, radius: 17, speed: 82,  color: '#3dff7a', label: 'SPLITTER' },
  mini:     { score: 50,  radius: 9,  speed: 138, color: '#a6ff4d', label: 'SPLITLING' },
};

export const BOSS_NAME = 'HEXWARDEN';
export const BOSS_EVERY = 5; // a boss guards every 5th wave
export const BOSS_RADIUS = 54;
export const BOSS_TETHER_DPS = 9; // beam damage per second while the boss touches it

export const POWERUP_DEFS = {
  wide:   { label: 'WIDE TETHER', color: '#22d3ee', seconds: 10 },
  aegis:  { label: 'AEGIS SHIELD', color: '#facc15', seconds: 0 },
  chrono: { label: 'CHRONO SLOW', color: '#818cf8', seconds: 6 },
  life:   { label: '+1 LIFE', color: '#fb7185', seconds: 0 },
};
export const POWERUP_DROP_CHANCE = 0.16;
export const LIFE_DROP_CHANCE = 0.03;
export const CHRONO_TIMESCALE = 0.42; // enemy speed factor while chrono runs

export const COLORS = {
  bg: '#05060f',
  panel: 'rgba(10, 14, 32, 0.92)',
  panelEdge: '#26306b',
  shipA: '#22d3ee',
  shipB: '#f0f',
  shipBFull: '#ff3df0',
  tetherCore: '#e0fbff',
  textDim: '#8b96c9',
  textBright: '#f2f5ff',
  danger: '#ff3b5c',
  gold: '#ffd23e',
};

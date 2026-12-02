// Twin Tether — deterministic staged states for screenshots (?shot=<name>).
// Each stage arranges a real game state with the game's own factories, then
// main.js freezes the simulation so the frame is a true render of this code.

import { CENTRE, FIELD } from './config.js';
import { makeEnemy, makeBoss, makePowerup, burst, floatText } from './entities.js';

function place(state, kind, fx, fy, hp) {
  const e = makeEnemy(kind, FIELD.x + FIELD.w * fx, FIELD.y + FIELD.h * fy, 1);
  if (hp !== undefined) e.hp = hp;
  e.rot = fx * 7 + fy * 3;
  state.enemies.push(e);
  return e;
}

function stageWave3(state) {
  state.mode = 'play';
  state.score = 12450;
  state.best = 31240;
  state.lives = 3;
  state.wave = 3;
  state.wavesCleared = 2;
  state.kills = 41;
  state.combo = 21; // multiplier x6
  state.comboTimer = 2.4;
  state.maxComboMult = 6;
  state.timeAlive = 96;
  state.shipA = { x: CENTRE.x - 235, y: CENTRE.y - 118 };
  state.power = { kind: 'wide', expiresAt: state.time + 7.3 };
  state.spawnQueue = ['seeker', 'drifter', 'splitter', 'seeker', 'drifter'];
  place(state, 'seeker', 0.24, 0.22);
  place(state, 'seeker', 0.66, 0.62);
  place(state, 'drifter', 0.74, 0.30);
  place(state, 'drifter', 0.18, 0.72);
  place(state, 'splitter', 0.55, 0.18, 1);
  place(state, 'splitter', 0.86, 0.66);
  place(state, 'mini', 0.47, 0.52);
  place(state, 'mini', 0.60, 0.44);
  place(state, 'seeker', 0.90, 0.16);
  place(state, 'drifter', 0.42, 0.86);
  place(state, 'seeker', 0.08, 0.38);
  place(state, 'mini', 0.52, 0.70);
  place(state, 'mini', 0.80, 0.44);
  place(state, 'splitter', 0.28, 0.58, 2);
  // a kill caught mid-burst right on the beam line
  burst(state.particles, CENTRE.x + 40, CENTRE.y + 26, '#ff3b5c', 18, 200);
  burst(state.particles, CENTRE.x - 150, CENTRE.y - 60, '#3dff7a', 12, 160);
  burst(state.particles, CENTRE.x + 260, CENTRE.y - 120, '#ff9f2e', 12, 170);
  floatText(state.texts, CENTRE.x + 46, CENTRE.y - 6, '+600', '#ffffff', 20);
  floatText(state.texts, CENTRE.x - 210, CENTRE.y + 90, '+300', '#ffffff', 17);
  floatText(state.texts, CENTRE.x + 268, CENTRE.y - 150, '+900', '#ffd23e', 18);
  state.powerups.push(makePowerup(FIELD.x + FIELD.w * 0.38, FIELD.y + FIELD.h * 0.78, 'chrono'));
}

function stageBoss(state) {
  state.mode = 'play';
  state.score = 28750;
  state.best = 31240;
  state.lives = 2;
  state.wave = 5;
  state.wavesCleared = 4;
  state.kills = 74;
  state.combo = 13; // multiplier x4
  state.comboTimer = 2.1;
  state.maxComboMult = 7;
  state.timeAlive = 187;
  state.shipA = { x: CENTRE.x - 310, y: CENTRE.y + 140 };
  state.shield = true;
  state.power = { kind: 'chrono', expiresAt: state.time + 4.1 };
  state.boss = makeBoss(5);
  state.boss.x = FIELD.x + FIELD.w * 0.68;
  state.boss.y = FIELD.y + FIELD.h * 0.30;
  state.boss.hp = Math.round(state.boss.maxHp * 0.62);
  state.spawnQueue = [];
  place(state, 'mini', 0.60, 0.52);
  place(state, 'mini', 0.80, 0.55);
  place(state, 'mini', 0.66, 0.16);
  place(state, 'splitter', 0.24, 0.24, 2);
  place(state, 'splitter', 0.88, 0.78);
  place(state, 'seeker', 0.36, 0.80);
  place(state, 'drifter', 0.12, 0.55);
  place(state, 'mini', 0.52, 0.84);
  place(state, 'mini', 0.90, 0.30);
  place(state, 'seeker', 0.58, 0.66);
  place(state, 'drifter', 0.30, 0.44);
  place(state, 'mini', 0.14, 0.86);
  place(state, 'splitter', 0.20, 0.90, 2);
  place(state, 'mini', 0.40, 0.12);
  burst(state.particles, state.boss.x - 60, state.boss.y + 30, '#c084fc', 14, 170);
  burst(state.particles, CENTRE.x - 260, CENTRE.y + 120, '#ff3b5c', 12, 180);
  floatText(state.texts, state.boss.x - 40, state.boss.y - 76, '-9 /s ON BEAM', '#e9d5ff', 15);
  state.powerups.push(makePowerup(FIELD.x + FIELD.w * 0.45, FIELD.y + FIELD.h * 0.30, 'wide'));
}

function stageOver(state) {
  state.mode = 'over';
  state.score = 31240;
  state.best = 31240;
  state.lives = 0;
  state.wave = 6;
  state.wavesCleared = 5;
  state.kills = 87;
  state.combo = 0;
  state.maxComboMult = 9;
  state.timeAlive = 222;
  state.shipA = { x: CENTRE.x - 190, y: CENTRE.y + 40 };
  state.finalStats = {
    score: 31240,
    wavesCleared: 5,
    kills: 87,
    maxComboMult: 9,
    timeAlive: 222,
  };
  place(state, 'seeker', 0.16, 0.22);
  place(state, 'drifter', 0.84, 0.74);
  place(state, 'splitter', 0.78, 0.18);
  burst(state.particles, CENTRE.x - 190, CENTRE.y + 40, '#22d3ee', 16, 180);
}

function stageTitle(state) {
  state.mode = 'title';
  state.score = 0;
  state.best = 31240;
  state.lives = 3;
  state.wave = 1;
  state.shipA = { x: CENTRE.x - 250, y: CENTRE.y - 6 };
  // decorative hostiles parked in the corners, clear of the title text
  place(state, 'seeker', 0.07, 0.16);
  place(state, 'drifter', 0.93, 0.14);
  place(state, 'splitter', 0.10, 0.58);
  place(state, 'mini', 0.90, 0.60);
}

export function stageShot(state, name) {
  if (name === 'wave3') stageWave3(state);
  else if (name === 'boss') stageBoss(state);
  else if (name === 'over') stageOver(state);
  else stageTitle(state);
  // settle staged particles/texts so lifetimes render mid-flight
  for (const p of state.particles) { p.x += p.vx * 0.12; p.y += p.vy * 0.12; p.life = p.maxLife * 0.8; }
  for (const t of state.texts) t.life = t.maxLife * 0.85;
}

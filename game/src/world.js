// Twin Tether — the simulation: two mirrored ships, one beam, waves of
// hostiles, powerups, combo scoring, lives and the boss. No drawing here;
// render.js reads this state, input.js feeds it.

import {
  FIELD, CENTRE, SHIP_RADIUS, SHIP_SPEED, START_LIVES, INVULN_SECONDS,
  COMBO_WINDOW, TETHER_BASE_HALF, TETHER_WIDE_HALF, ENEMY_DEFS, BOSS_EVERY,
  BOSS_TETHER_DPS, POWERUP_DROP_CHANCE, LIFE_DROP_CHANCE, CHRONO_TIMESCALE,
  POWERUP_DEFS,
} from './config.js';
import {
  makeEnemy, makeBoss, makePowerup, burst, floatText,
  stepParticles, stepTexts, distToSegment,
} from './entities.js';
import { pointer, readMoveVector } from './input.js';
import { sound } from './audio.js';

export function comboMultiplier(combo) {
  return Math.min(9, 1 + Math.floor(combo / 4));
}

export function createWorld() {
  return {
    mode: 'title', // title | play | paused | over
    time: 0,
    score: 0,
    best: readBest(),
    lives: START_LIVES,
    wave: 0,
    wavesCleared: 0,
    kills: 0,
    combo: 0,
    comboTimer: 0,
    maxComboMult: 1,
    timeAlive: 0,
    shipA: { x: CENTRE.x - 170, y: CENTRE.y },
    invulnUntil: -1,
    shield: false,
    power: null, // { kind, expiresAt }
    enemies: [],
    powerups: [],
    particles: [],
    texts: [],
    boss: null,
    spawnQueue: [],
    spawnTimer: 0,
    banner: null, // { text, sub, until }
    shake: 0,
    finalStats: null,
  };
}

function readBest() {
  try {
    return Number(localStorage.getItem('twinTetherBest') || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(state) {
  if (state.score > state.best) {
    state.best = state.score;
    try { localStorage.setItem('twinTetherBest', String(state.best)); } catch { /* private mode */ }
  }
}

export function shipB(state) {
  // Ship B is ship A mirrored through the arena centre (180° symmetry).
  return { x: 2 * CENTRE.x - state.shipA.x, y: 2 * CENTRE.y - state.shipA.y };
}

export function tetherHalf(state) {
  return state.power && state.power.kind === 'wide' ? TETHER_WIDE_HALF : TETHER_BASE_HALF;
}

export function startRun(state) {
  state.score = 0;
  state.lives = START_LIVES;
  state.wave = 0;
  state.wavesCleared = 0;
  state.kills = 0;
  state.combo = 0;
  state.comboTimer = 0;
  state.maxComboMult = 1;
  state.timeAlive = 0;
  state.shipA = { x: CENTRE.x - 170, y: CENTRE.y };
  state.invulnUntil = -1;
  state.shield = false;
  state.power = null;
  state.enemies = [];
  state.powerups = [];
  state.texts = [];
  state.boss = null;
  state.mode = 'play';
  beginWave(state, 1);
}

function waveComposition(wave) {
  const list = [];
  // Wave 1 is the gentle welcome: few, slow hostiles so the first tether
  // kill lands in seconds. Density ramps hard from wave 2 on.
  const total = wave === 1 ? 5 : 7 + wave * 3;
  for (let i = 0; i < total; i++) {
    const roll = Math.random();
    if (wave >= 2 && roll < 0.24) list.push('splitter');
    else if (roll < 0.55) list.push('seeker');
    else list.push('drifter');
  }
  return list;
}

export function beginWave(state, wave) {
  state.wave = wave;
  state.spawnQueue = waveComposition(wave);
  state.spawnTimer = 0.4;
  if (wave % BOSS_EVERY === 0) {
    state.boss = makeBoss(wave);
    state.banner = { text: `WAVE ${wave}`, sub: 'HEXWARDEN INBOUND', until: state.time + 2.2 };
  } else {
    state.banner = { text: `WAVE ${wave}`, sub: wave === 1 ? 'CUT THEM WITH THE TETHER' : '', until: state.time + 1.8 };
  }
}

function spawnEdgePosition() {
  const side = Math.floor(Math.random() * 4);
  const m = 26;
  if (side === 0) return { x: FIELD.x + m + Math.random() * (FIELD.w - 2 * m), y: FIELD.y + m };
  if (side === 1) return { x: FIELD.x + m + Math.random() * (FIELD.w - 2 * m), y: FIELD.y + FIELD.h - m };
  if (side === 2) return { x: FIELD.x + m, y: FIELD.y + m + Math.random() * (FIELD.h - 2 * m) };
  return { x: FIELD.x + FIELD.w - m, y: FIELD.y + m + Math.random() * (FIELD.h - 2 * m) };
}

function rollDrop(state, x, y) {
  const roll = Math.random();
  if (roll < LIFE_DROP_CHANCE && state.lives < 5) {
    state.powerups.push(makePowerup(x, y, 'life'));
  } else if (roll < POWERUP_DROP_CHANCE + LIFE_DROP_CHANCE) {
    const kinds = ['wide', 'aegis', 'chrono'];
    state.powerups.push(makePowerup(x, y, kinds[Math.floor(Math.random() * kinds.length)]));
  }
}

function killEnemy(state, enemy, awardScore = true) {
  enemy.dead = true;
  state.kills++;
  burst(state.particles, enemy.x, enemy.y, ENEMY_DEFS[enemy.kind]?.color || '#ffffff', enemy.kind === 'splitter' ? 26 : 19, 215);
  if (enemy.kind === 'splitter') {
    for (let i = 0; i < 2; i++) {
      const mini = makeEnemy('mini', enemy.x + (i === 0 ? -14 : 14), enemy.y + (i === 0 ? -8 : 8), 1);
      state.enemies.push(mini);
    }
  }
  if (awardScore) {
    state.combo++;
    state.comboTimer = COMBO_WINDOW;
    const mult = comboMultiplier(state.combo);
    state.maxComboMult = Math.max(state.maxComboMult, mult);
    const gained = (ENEMY_DEFS[enemy.kind]?.score || 50) * mult;
    state.score += gained;
    floatText(state.texts, enemy.x, enemy.y - 14, `+${gained}`, '#ffffff', mult >= 4 ? 20 : 16);
    sound.kill(state.combo);
  }
  rollDrop(state, enemy.x, enemy.y);
}

function killBoss(state) {
  const boss = state.boss;
  burst(state.particles, boss.x, boss.y, '#c084fc', 46, 280);
  burst(state.particles, boss.x, boss.y, '#ffffff', 24, 200);
  state.combo++;
  state.comboTimer = COMBO_WINDOW;
  const mult = comboMultiplier(state.combo);
  state.maxComboMult = Math.max(state.maxComboMult, mult);
  const gained = 2000 * mult;
  state.score += gained;
  state.kills++;
  floatText(state.texts, boss.x, boss.y - 60, `HEXWARDEN DOWN +${gained}`, '#ffd23e', 24);
  state.boss = null;
  state.shake = 0.5;
  sound.waveClear();
}

function damageShip(state) {
  if (state.time < state.invulnUntil) return;
  if (state.shield) {
    state.shield = false;
    state.invulnUntil = state.time + INVULN_SECONDS;
    floatText(state.texts, state.shipA.x, state.shipA.y - 26, 'AEGIS BLOCKED', '#facc15', 17);
    sound.shieldBlock();
    return;
  }
  state.lives--;
  state.combo = 0;
  state.comboTimer = 0;
  state.invulnUntil = state.time + INVULN_SECONDS;
  state.shake = 0.45;
  burst(state.particles, state.shipA.x, state.shipA.y, '#ff3b5c', 22, 230);
  sound.shipHit();
  if (state.lives <= 0) gameOver(state);
}

function gameOver(state) {
  state.mode = 'over';
  saveBest(state);
  state.finalStats = {
    score: state.score,
    wavesCleared: state.wavesCleared,
    kills: state.kills,
    maxComboMult: state.maxComboMult,
    timeAlive: state.timeAlive,
  };
  sound.gameOver();
}

function applyPowerup(state, drop) {
  const def = POWERUP_DEFS[drop.kind];
  if (drop.kind === 'life') {
    state.lives = Math.min(5, state.lives + 1);
  } else if (drop.kind === 'aegis') {
    state.shield = true;
  } else {
    state.power = { kind: drop.kind, expiresAt: state.time + def.seconds };
  }
  floatText(state.texts, drop.x, drop.y - 18, def.label, def.color, 18);
  sound.powerup();
}

function steerEnemy(state, enemy, dt, timeScale) {
  const b = shipB(state);
  let target;
  if (enemy.kind === 'seeker') target = state.shipA;
  else if (enemy.kind === 'drifter') target = b;
  else target = Math.hypot(enemy.x - state.shipA.x, enemy.y - state.shipA.y) <= Math.hypot(enemy.x - b.x, enemy.y - b.y) ? state.shipA : b;
  const dx = target.x - enemy.x;
  const dy = target.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  const wob = Math.sin(state.time * 2.2 + enemy.wobble) * 0.35;
  const cos = Math.cos(wob);
  const sin = Math.sin(wob);
  const ux = (dx / dist) * cos - (dy / dist) * sin;
  const uy = (dx / dist) * sin + (dy / dist) * cos;
  const waveSpeed = 1 + (state.wave - 1) * 0.07;
  enemy.x += ux * enemy.speed * waveSpeed * timeScale * dt;
  enemy.y += uy * enemy.speed * waveSpeed * timeScale * dt;
  enemy.rot += enemy.rotSpeed * dt;
}

export function updateWorld(state, dt) {
  state.time += dt;
  stepParticles(state.particles, dt);
  stepTexts(state.texts, dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
  if (state.mode !== 'play') return;

  state.timeAlive += dt;
  const now = state.time;
  if (state.power && now >= state.power.expiresAt) state.power = null;
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }

  // --- move ship A (keyboard vector, or chase the pointer) ---
  const move = readMoveVector(now);
  if (move.fromPointer) {
    const dx = pointer.x - state.shipA.x;
    const dy = pointer.y - state.shipA.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const step = Math.min(dist, SHIP_SPEED * 1.25 * dt);
      state.shipA.x += (dx / dist) * step;
      state.shipA.y += (dy / dist) * step;
    }
  } else {
    state.shipA.x += move.dx * SHIP_SPEED * dt;
    state.shipA.y += move.dy * SHIP_SPEED * dt;
  }
  state.shipA.x = Math.max(FIELD.x + SHIP_RADIUS, Math.min(FIELD.x + FIELD.w - SHIP_RADIUS, state.shipA.x));
  state.shipA.y = Math.max(FIELD.y + SHIP_RADIUS, Math.min(FIELD.y + FIELD.h - SHIP_RADIUS, state.shipA.y));
  const b = shipB(state);

  // engine trails: a short fading spark stream behind each ship
  state.particles.push(
    { x: state.shipA.x, y: state.shipA.y, vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24, life: 0.3, maxLife: 0.3, size: 3, color: '#22d3ee' },
    { x: b.x, y: b.y, vx: (Math.random() - 0.5) * 24, vy: (Math.random() - 0.5) * 24, life: 0.3, maxLife: 0.3, size: 3, color: '#ff3df0' },
  );
  if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);

  // --- spawning ---
  if (state.spawnQueue.length > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const kind = state.spawnQueue.shift();
      const pos = spawnEdgePosition();
      const speedScale = (state.wave === 1 ? 0.72 : 0.92 + Math.random() * 0.2) + (state.wave - 1) * 0.04;
      state.enemies.push(makeEnemy(kind, pos.x, pos.y, speedScale));
      state.spawnTimer = Math.max(0.28, 0.95 - state.wave * 0.06);
    }
  }

  const timeScale = state.power && state.power.kind === 'chrono' ? CHRONO_TIMESCALE : 1;
  const half = tetherHalf(state);

  // --- enemies: steer, then test tether and ship contact ---
  for (const enemy of state.enemies) {
    steerEnemy(state, enemy, dt, timeScale);
    const dBeam = distToSegment(enemy.x, enemy.y, state.shipA.x, state.shipA.y, b.x, b.y);
    if (dBeam < half + enemy.r * 0.72) {
      if (enemy.kind === 'splitter' && enemy.hp > 1) {
        enemy.hp--;
        enemy.x += (enemy.x - CENTRE.x) * 0.04;
        enemy.y += (enemy.y - CENTRE.y) * 0.04;
        burst(state.particles, enemy.x, enemy.y, ENEMY_DEFS.splitter.color, 8, 150);
        sound.kill(0);
      } else {
        killEnemy(state, enemy);
      }
      continue;
    }
    const dA = Math.hypot(enemy.x - state.shipA.x, enemy.y - state.shipA.y);
    const dB = Math.hypot(enemy.x - b.x, enemy.y - b.y);
    if (dA < enemy.r + SHIP_RADIUS - 2 || dB < enemy.r + SHIP_RADIUS - 2) {
      enemy.dead = true;
      burst(state.particles, enemy.x, enemy.y, '#ff3b5c', 12, 180);
      damageShip(state);
      if (state.mode !== 'play') return;
    }
  }
  state.enemies = state.enemies.filter((e) => !e.dead);

  // --- boss: drifts, spawns splitlings, burns on the beam ---
  if (state.boss) {
    const boss = state.boss;
    boss.rot += boss.rotSpeed * dt;
    const orbit = state.time * 0.35;
    const tx = CENTRE.x + Math.cos(orbit) * 210;
    const ty = CENTRE.y + Math.sin(orbit * 1.3) * 120;
    boss.x += Math.max(-boss.speed * dt, Math.min(boss.speed * dt, tx - boss.x));
    boss.y += Math.max(-boss.speed * dt, Math.min(boss.speed * dt, ty - boss.y));
    boss.spawnTimer -= dt * timeScale;
    if (boss.spawnTimer <= 0 && state.enemies.length < 14) {
      state.enemies.push(makeEnemy('mini', boss.x + boss.r * 0.7, boss.y, 1));
      boss.spawnTimer = 2.6;
    }
    const dBeam = distToSegment(boss.x, boss.y, state.shipA.x, state.shipA.y, b.x, b.y);
    if (dBeam < half + boss.r * 0.8) {
      boss.hp -= BOSS_TETHER_DPS * dt;
      if (Math.random() < 0.35) burst(state.particles, boss.x, boss.y, '#c084fc', 2, 120);
      if (boss.hp <= 0) killBoss(state);
    }
    if (state.boss) {
      const dA = Math.hypot(boss.x - state.shipA.x, boss.y - state.shipA.y);
      const dBb = Math.hypot(boss.x - b.x, boss.y - b.y);
      if (dA < boss.r * 0.8 + SHIP_RADIUS || dBb < boss.r * 0.8 + SHIP_RADIUS) {
        damageShip(state);
        state.invulnUntil = state.time + INVULN_SECONDS;
        if (state.mode !== 'play') return;
      }
    }
  }

  // --- powerup drops drift and can be collected by a ship or the beam ---
  for (const drop of state.powerups) {
    drop.y += drop.vy * dt;
    drop.spin += dt * 2.4;
    drop.ttl -= dt;
    if (drop.ttl <= 0) { drop.dead = true; continue; }
    const dBeam = distToSegment(drop.x, drop.y, state.shipA.x, state.shipA.y, b.x, b.y);
    const dA = Math.hypot(drop.x - state.shipA.x, drop.y - state.shipA.y);
    const dB = Math.hypot(drop.x - b.x, drop.y - b.y);
    if (dBeam < half + drop.r || dA < drop.r + SHIP_RADIUS || dB < drop.r + SHIP_RADIUS) {
      drop.dead = true;
      applyPowerup(state, drop);
    }
  }
  state.powerups = state.powerups.filter((d) => !d.dead);

  // --- wave clear? ---
  if (state.spawnQueue.length === 0 && state.enemies.length === 0 && !state.boss) {
    state.wavesCleared = state.wave;
    saveBest(state);
    sound.waveClear();
    beginWave(state, state.wave + 1);
  }
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function hostilesLeft(state) {
  return state.enemies.length + state.spawnQueue.length + (state.boss ? 1 : 0);
}

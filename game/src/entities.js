// Twin Tether — factories for everything that flies: hostiles, the boss,
// powerup drops, particle bursts and floating score text. Pure data + motion
// helpers; the rules that kill or spare them live in world.js.

import { ENEMY_DEFS, BOSS_RADIUS, FIELD } from './config.js';

let nextId = 1;

export function makeEnemy(kind, x, y, speedScale = 1) {
  const def = ENEMY_DEFS[kind];
  return {
    id: nextId++,
    kind,
    x, y,
    vx: 0, vy: 0,
    r: def.radius,
    speed: def.speed * speedScale,
    rot: Math.random() * Math.PI * 2,
    rotSpeed: (Math.random() - 0.5) * 2.4,
    wobble: Math.random() * Math.PI * 2,
    hp: kind === 'splitter' ? 2 : 1,
    dead: false,
  };
}

export function makeBoss(wave) {
  const hp = 34 + wave * 4;
  return {
    id: nextId++,
    kind: 'boss',
    x: FIELD.x + FIELD.w * 0.72,
    y: FIELD.y + FIELD.h * 0.38,
    vx: 0, vy: 0,
    r: BOSS_RADIUS,
    speed: 34,
    rot: 0,
    rotSpeed: 0.7,
    wobble: 0,
    hp,
    maxHp: hp,
    spawnTimer: 2.2,
    dead: false,
  };
}

export function makePowerup(x, y, kind) {
  return {
    id: nextId++,
    kind, x, y,
    r: 13,
    vy: 26,
    spin: Math.random() * Math.PI * 2,
    ttl: 9, // seconds before the drop fades away
    dead: false,
  };
}

export function burst(particles, x, y, color, count = 14, speed = 190) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.25 + Math.random() * 0.95);
    particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: 0.45 + Math.random() * 0.4,
      maxLife: 0.85,
      size: 2 + Math.random() * 3,
      color,
    });
  }
}

export function floatText(texts, x, y, text, color, size = 17) {
  texts.push({ x, y, text, color, size, life: 0.95, maxLife: 0.95 });
}

export function stepParticles(particles, dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= dt;
  }
  for (let i = particles.length - 1; i >= 0; i--) {
    if (particles[i].life <= 0) particles.splice(i, 1);
  }
}

export function stepTexts(texts, dt) {
  for (const t of texts) {
    t.y -= 34 * dt;
    t.life -= dt;
  }
  for (let i = texts.length - 1; i >= 0; i--) {
    if (texts[i].life <= 0) texts.splice(i, 1);
  }
}

// Distance from a point to the tether segment — the one collision that matters.
export function distToSegment(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  let t = lenSq === 0 ? 0 : ((px - ax) * abx + (py - ay) * aby) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + abx * t;
  const cy = ay + aby * t;
  return Math.hypot(px - cx, py - cy);
}

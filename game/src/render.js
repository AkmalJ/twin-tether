// Twin Tether — all drawing: starfield arena, the beam, ships, hostiles, the
// boss, HUD in fixed zones, and the title / pause / game-over screens.
// Layout rule: top bar = lives left, score centre, wave right; boss bar sits
// under it; bottom bar = powerup/tether left, hostiles right. Nothing overlaps.

import {
  VIEW_W, VIEW_H, TOP_BAR_H, FIELD, CENTRE, SHIP_RADIUS, COLORS,
  ENEMY_DEFS, POWERUP_DEFS, BOSS_NAME,
} from './config.js';
import { shipB, tetherHalf, comboMultiplier, formatTime, hostilesLeft } from './world.js';
import { sound } from './audio.js';

const stars = [];
for (let i = 0; i < 130; i++) {
  stars.push({ x: Math.random() * VIEW_W, y: Math.random() * VIEW_H, r: Math.random() * 1.6 + 0.4, tw: Math.random() * 6 });
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-11, -4, -6, -13, 0, -6);
  ctx.bezierCurveTo(6, -13, 11, -4, 0, 6);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#fb4d6d';
    ctx.shadowColor = '#fb4d6d';
    ctx.shadowBlur = 8;
    ctx.fill();
  } else {
    ctx.strokeStyle = '#4a5578';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

function drawShip(ctx, x, y, angle, color, flickerOff, shielded) {
  if (flickerOff) return;
  ctx.save();
  ctx.translate(x, y);
  if (shielded) {
    ctx.beginPath();
    ctx.arc(0, 0, SHIP_RADIUS + 9, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-11, -10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-11, 10);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.arc(1, 0, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

function drawEnemyShape(ctx, e) {
  const def = ENEMY_DEFS[e.kind];
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.rot);
  ctx.shadowColor = def.color;
  ctx.shadowBlur = 10;
  ctx.fillStyle = def.color;
  if (e.kind === 'seeker') {
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-11, -11);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-11, 11);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'drifter') {
    ctx.beginPath();
    ctx.arc(0, 0, e.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = '#2b1503';
    ctx.fill();
  } else if (e.kind === 'splitter') {
    const s = e.r * 1.35;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-s / 2, 0);
    ctx.lineTo(s / 2, 0);
    ctx.moveTo(0, -s / 2);
    ctx.lineTo(0, s / 2);
    ctx.stroke();
    if (e.hp > 1) {
      ctx.fillStyle = '#eaffea';
      ctx.fillRect(-3, -3, 6, 6);
    }
  } else { // mini
    const s = e.r * 1.5;
    ctx.fillRect(-s / 2, -s / 2, s, s);
  }
  ctx.restore();
}

function drawBoss(ctx, boss, time) {
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.rotate(boss.rot);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * boss.r;
    const py = Math.sin(a) * boss.r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#7c3aed';
  ctx.shadowColor = '#a855f7';
  ctx.shadowBlur = 22;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#e9d5ff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.rotate(-boss.rot * 2.2);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const px = Math.cos(a) * boss.r * 0.58;
    const py = Math.sin(a) * boss.r * 0.58;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = '#c084fc';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();
  // pulsing core (unrotated)
  const pulse = 8 + Math.sin(time * 5) * 2;
  ctx.beginPath();
  ctx.arc(boss.x, boss.y, pulse, 0, Math.PI * 2);
  ctx.fillStyle = '#f5d0fe';
  ctx.shadowColor = '#f0abfc';
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawPowerup(ctx, drop, time) {
  const def = POWERUP_DEFS[drop.kind];
  const blink = drop.ttl < 2.5 && Math.sin(time * 10) > 0.2;
  if (blink) return;
  ctx.save();
  ctx.translate(drop.x, drop.y);
  ctx.rotate(drop.spin);
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const px = Math.cos(a) * drop.r;
    const py = Math.sin(a) * drop.r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = def.color;
  ctx.shadowColor = def.color;
  ctx.shadowBlur = 12;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#05060f';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const glyph = drop.kind === 'wide' ? 'W' : drop.kind === 'aegis' ? 'A' : drop.kind === 'chrono' ? 'C' : '+';
  ctx.fillText(glyph, drop.x, drop.y + 1);
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, VIEW_W, TOP_BAR_H);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, TOP_BAR_H, VIEW_W, 2);

  // lives, top-left
  ctx.fillStyle = '#c3cbF5';
  ctx.font = '900 15px "Arial Black", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('LIVES', 20, 24);
  for (let i = 0; i < 5; i++) {
    if (i < Math.max(state.lives, 3)) heart(ctx, 31 + i * 28, 46, 21, i < state.lives);
  }
  if (state.shield) {
    ctx.fillStyle = '#facc15';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.fillText('AEGIS ON', 182, 50);
  }

  // score, top-centre, combo directly under it (inside the bar)
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.textBright;
  ctx.font = '900 34px "Arial Black", "Consolas", monospace';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillText(`SCORE ${String(state.score).padStart(6, '0')}`, VIEW_W / 2, 38);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  const mult = comboMultiplier(state.combo);
  ctx.font = '900 15px system-ui, sans-serif';
  if (state.combo >= 4) {
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(`COMBO x${mult}  ·  CHAIN ${state.combo}`, VIEW_W / 2, 59);
  } else {
    ctx.fillStyle = '#c3cbf5';
    ctx.fillText(state.combo > 0 ? `CHAIN ${state.combo} — KEEP CUTTING` : 'CUT ENEMIES WITH THE TETHER', VIEW_W / 2, 59);
  }

  // wave, top-right
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.textBright;
  ctx.font = '900 28px "Arial Black", "Consolas", monospace';
  ctx.fillText(`WAVE ${Math.max(1, state.wave)}`, VIEW_W - 20, 36);
  ctx.fillStyle = '#c3cbf5';
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.fillText(`BEST ${String(state.best).padStart(6, '0')}`, VIEW_W - 20, 58);
}

function drawBossBar(ctx, state) {
  if (!state.boss) return;
  const w = 660;
  const x = (VIEW_W - w) / 2;
  const y = TOP_BAR_H + 6;
  ctx.fillStyle = 'rgba(30, 8, 48, 0.94)';
  rr(ctx, x - 10, y - 4, w + 20, 32, 6);
  ctx.fill();
  ctx.strokeStyle = '#7c3aed';
  ctx.stroke();
  ctx.fillStyle = '#e9d5ff';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`BOSS ${BOSS_NAME}`, x, y + 15);
  const frac = Math.max(0, state.boss.hp / state.boss.maxHp);
  ctx.fillStyle = '#3b115e';
  ctx.fillRect(x + 158, y + 3, w - 232, 13);
  ctx.fillStyle = frac > 0.35 ? '#a855f7' : '#ff3b5c';
  ctx.fillRect(x + 158, y + 3, (w - 232) * frac, 13);
  ctx.fillStyle = '#e9d5ff';
  ctx.textAlign = 'right';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillText(`${Math.ceil(state.boss.hp)} HP`, x + w, y + 15);
}

function drawBottomBar(ctx, state) {
  const y = VIEW_H - 44;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, y, VIEW_W, 44);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(0, y, VIEW_W, 2);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // left zone: active powerup + timer, else tether status (all captioned)
  if (state.power) {
    const def = POWERUP_DEFS[state.power.kind];
    const left = Math.max(0, state.power.expiresAt - state.time);
    ctx.fillStyle = def.color;
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.fillText(`POWER: ${def.label} ${left.toFixed(1)}s`, 20, y + 29);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(300, y + 18, 110, 9);
    ctx.fillStyle = def.color;
    ctx.fillRect(300, y + 18, 110 * (left / def.seconds), 9);
  } else {
    ctx.fillStyle = '#c3cbf5';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillText(state.shield ? 'TETHER: STANDARD · AEGIS ARMED' : 'TETHER: STANDARD · NO POWERUP', 20, y + 29);
  }
  // combo decay meter next to it
  if (state.combo > 0) {
    ctx.fillStyle = '#c3cbf5';
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.fillText('COMBO DECAY', 448, y + 29);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(570, y + 19, 110, 8);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(570, y + 19, 110 * Math.max(0, state.comboTimer / 3), 8);
  }

  // right zone: hostiles remaining + control hints
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.textBright;
  ctx.font = '900 17px "Consolas", "Menlo", monospace';
  ctx.fillText(`HOSTILES LEFT ${hostilesLeft(state)}`, VIEW_W - 268, y + 29);
  ctx.fillStyle = '#c3cbf5';
  ctx.font = '900 14px system-ui, sans-serif';
  ctx.fillText(`${sound.muted ? 'M UNMUTE' : 'M MUTE'} · P PAUSE`, VIEW_W - 20, y + 29);
}

function drawField(ctx, state) {
  // arena frame + faint grid + centre pivot
  ctx.strokeStyle = '#1d2650';
  ctx.lineWidth = 2;
  ctx.strokeRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
  ctx.strokeStyle = 'rgba(70, 90, 180, 0.10)';
  ctx.lineWidth = 1;
  for (let gx = FIELD.x + 78; gx < FIELD.x + FIELD.w; gx += 78) {
    ctx.beginPath(); ctx.moveTo(gx, FIELD.y); ctx.lineTo(gx, FIELD.y + FIELD.h); ctx.stroke();
  }
  for (let gy = FIELD.y + 74; gy < FIELD.y + FIELD.h; gy += 74) {
    ctx.beginPath(); ctx.moveTo(FIELD.x, gy); ctx.lineTo(FIELD.x + FIELD.w, gy); ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, 9, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(140, 170, 255, 0.4)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(180, 205, 255, 0.7)';
  ctx.fill();
  if (state.power && state.power.kind === 'chrono') {
    ctx.fillStyle = 'rgba(80, 90, 255, 0.08)';
    ctx.fillRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
  }
}

function drawTether(ctx, state) {
  const b = shipB(state);
  const half = tetherHalf(state);
  const pulse = 0.75 + Math.sin(state.time * 9) * 0.25;
  const sputter = state.time < state.invulnUntil && Math.sin(state.time * 30) > 0.3;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(state.shipA.x, state.shipA.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = state.power && state.power.kind === 'wide' ? 'rgba(34, 211, 238, 0.30)' : 'rgba(120, 220, 255, 0.28)';
  ctx.lineWidth = half * 2 + 10 * pulse;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(state.shipA.x, state.shipA.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = sputter ? 'rgba(255, 80, 100, 0.5)' : 'rgba(140, 235, 255, 0.85)';
  ctx.lineWidth = half * 2;
  ctx.shadowColor = '#38e1ff';
  ctx.shadowBlur = 16;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(state.shipA.x, state.shipA.y);
  ctx.lineTo(b.x, b.y);
  ctx.strokeStyle = COLORS.tetherCore;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4, 6, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.shipA;
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.shadowColor = COLORS.shipA;
  ctx.shadowBlur = 26;
  ctx.fillText('TWIN', VIEW_W / 2 - 148, 168);
  ctx.fillStyle = COLORS.shipBFull;
  ctx.shadowColor = COLORS.shipBFull;
  ctx.fillText('TETHER', VIEW_W / 2 + 168, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.textBright;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('TWO SHIPS · ONE BEAM · NO GUNS — THE TETHER IS THE WEAPON', VIEW_W / 2, 204);

  // controls panel, bottom-left
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.panel;
  rr(ctx, 70, 470, 470, 190, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.stroke();
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('HOW TO FLY', 94, 504);
  ctx.fillStyle = COLORS.textBright;
  ctx.font = '600 16px system-ui, sans-serif';
  const lines = [
    'WASD / ARROWS — steer the cyan ship',
    'MOUSE — ship A chases your pointer',
    'Magenta ship mirrors you through the centre',
    'Drag the glowing tether through enemies to cut them',
    'Never let a hostile touch either ship — 3 lives',
    'ENTER start · P pause · M mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 94, 532 + i * 21));

  // high score + legend panel, bottom-right
  ctx.fillStyle = COLORS.panel;
  rr(ctx, 740, 470, 470, 190, 10);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.stroke();
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('HIGH SCORE', 764, 504);
  ctx.fillStyle = COLORS.textBright;
  ctx.font = 'bold 30px "Consolas", "Menlo", monospace';
  ctx.fillText(String(Math.max(state.best, 31240)).padStart(6, '0'), 764, 542);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#c3cbf5';
  ctx.fillText('SEEKER chases cyan · DRIFTER chases magenta', 764, 580);
  ctx.fillText('SPLITTER splits in two · HEXWARDEN guards wave 5', 764, 604);
  ctx.fillText('DROPS: WIDE beam · AEGIS shield · CHRONO · +LIFE', 764, 628);

  if (Math.sin(state.time * 4) > -0.25) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.shadowColor = '#ffd23e';
    ctx.shadowBlur = 12;
    ctx.fillText('PRESS ENTER TO PLAY', VIEW_W / 2, 428);
    ctx.shadowBlur = 0;
  }
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10, 2, 10, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const s = state.finalStats || { score: state.score, wavesCleared: state.wavesCleared, kills: state.kills, maxComboMult: state.maxComboMult, timeAlive: state.timeAlive };
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.shadowColor = COLORS.danger;
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', VIEW_W / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 240);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px "Consolas", "Menlo", monospace';
  ctx.shadowColor = '#ffd23e';
  ctx.shadowBlur = 14;
  ctx.fillText(String(s.score).padStart(6, '0'), VIEW_W / 2, 308);
  ctx.shadowBlur = 0;

  const stats = [
    ['WAVES CLEARED', String(s.wavesCleared)],
    ['ENEMIES BROKEN', String(s.kills)],
    ['MAX COMBO', `x${s.maxComboMult}`],
    ['TIME SURVIVED', formatTime(s.timeAlive)],
  ];
  stats.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = VIEW_W / 2 - 320 + col * 330;
    const y = 356 + row * 96;
    ctx.fillStyle = COLORS.panel;
    rr(ctx, x, y, 310, 82, 10);
    ctx.fill();
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c3cbf5';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.fillText(label, x + 22, y + 30);
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 30px "Consolas", "Menlo", monospace';
    ctx.fillText(value, x + 22, y + 66);
  });

  ctx.textAlign = 'center';
  if (Math.sin(state.time * 4) > -0.25) {
    ctx.fillStyle = COLORS.textBright;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER TO RETRY', VIEW_W / 2, 620);
  }
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`BEST ${String(state.best).padStart(6, '0')} · WAVE REACHED ${Math.max(1, state.wave)}`, VIEW_W / 2, 652);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3, 4, 12, 0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.textBright;
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, 340);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('P OR ESC TO RESUME', VIEW_W / 2, 384);
}

export function drawScene(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    const m = state.shake * 10;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  // background + stars
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  for (const s of stars) {
    const a = 0.25 + 0.55 * Math.abs(Math.sin(state.time * 0.7 + s.tw));
    ctx.fillStyle = `rgba(170, 195, 255, ${a.toFixed(3)})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  drawField(ctx, state);
  if (state.mode !== 'over') drawTether(ctx, state);

  for (const drop of state.powerups) drawPowerup(ctx, drop, state.time);
  for (const e of state.enemies) drawEnemyShape(ctx, e);
  if (state.boss) drawBoss(ctx, state.boss, state.time);

  // particles + floating text
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const t of state.texts) {
    ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
    ctx.fillStyle = t.color;
    ctx.font = `bold ${t.size}px system-ui, sans-serif`;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  // ships (flicker while invulnerable; gone on the game-over screen)
  if (state.mode !== 'over') {
    const b = shipB(state);
    const flickerOff = state.mode === 'play' && state.time < state.invulnUntil && Math.sin(state.time * 26) > 0.2;
    const angA = Math.atan2(CENTRE.y - state.shipA.y, CENTRE.x - state.shipA.x);
    drawShip(ctx, state.shipA.x, state.shipA.y, angA, COLORS.shipA, flickerOff, state.shield);
    drawShip(ctx, b.x, b.y, angA + Math.PI, COLORS.shipBFull, flickerOff, state.shield);
  }

  ctx.restore();

  // The title screen draws under the HUD so the bars stay at full brightness;
  // game-over and pause overlays draw over it instead (see below).
  if (state.mode === 'title') drawTitle(ctx, state);

  // HUD always on top, fixed zones
  drawTopBar(ctx, state);
  drawBossBar(ctx, state);
  drawBottomBar(ctx, state);

  // wave banner
  if (state.banner && state.time < state.banner.until && state.mode === 'play') {
    const remain = state.banner.until - state.time;
    ctx.globalAlpha = Math.min(1, remain / 0.4);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.textBright;
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.shadowColor = '#38e1ff';
    ctx.shadowBlur = 18;
    ctx.fillText(state.banner.text, VIEW_W / 2, 150);
    ctx.shadowBlur = 0;
    if (state.banner.sub) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(state.banner.sub, VIEW_W / 2, 182);
    }
    ctx.globalAlpha = 1;
  }

  if (state.mode === 'over') drawGameOver(ctx, state);
  else if (state.mode === 'paused') drawPaused(ctx);
}

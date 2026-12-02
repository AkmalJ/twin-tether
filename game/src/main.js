// Twin Tether — entry point: canvas, the frame loop, mode switches, the
// staged screenshot states (?shot=) and a headless self-test drive (?test=1).

import { VIEW_W, VIEW_H } from './config.js';
import { createWorld, startRun, updateWorld } from './world.js';
import { drawScene } from './render.js';
import { initInput } from './input.js';
import { stageShot } from './shots.js';
import { sound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const state = createWorld();
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const frozen = shotName !== null;
if (frozen) stageShot(state, shotName);

initInput(canvas, {
  onConfirm() {
    sound.ensure();
    if (state.mode === 'title' || state.mode === 'over') startRun(state);
  },
  onPause() {
    if (state.mode === 'play') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'play';
  },
  onMute() {
    sound.muted = !sound.muted;
  },
});

// Self-test drive: start a run and steer ship A in a wiper sweep so a
// headless check can watch score / lives / wave actually move. The driver
// runs on an interval (not rAF) because headless shells may never paint.
let testClock = 0;
if (params.get('test') === '1') {
  startRun(state);
  setInterval(() => {
    if (state.mode !== 'play') return;
    testClock += 1 / 60;
    state.shipA.x = 640 + Math.sin(testClock * 0.8) * 330;
    state.shipA.y = 384 + Math.sin(testClock * 0.47) * 170;
    updateWorld(state, 1 / 60);
  }, 16);
  setInterval(() => {
    document.title = `TT score=${state.score} lives=${state.lives} wave=${state.wave} kills=${state.kills} enemies=${state.enemies.length} queue=${state.spawnQueue.length} t=${state.time.toFixed(1)} frames=${testFrames} ax=${Math.round(state.shipA.x)} ay=${Math.round(state.shipA.y)} mode=${state.mode}`;
  }, 250);
}

let last = performance.now();
let testFrames = 0;
function frame(nowMs) {
  testFrames++;
  const now = nowMs / 1000;
  let dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  if (params.get('test') === '1' && state.mode === 'play') {
    testClock += dt;
    // synthetic steering: sweep ship A like a windscreen wiper through the
    // centre so the rotating tether cuts whatever converges on the middle
    state.shipA.x = 640 + Math.sin(testClock * 0.8) * 330;
    state.shipA.y = 384 + Math.sin(testClock * 0.47) * 170;
  }
  if (!frozen) {
    // staged frames keep a heartbeat of cosmetic time so glow/blink animate
    updateWorld(state, state.mode === 'paused' ? 0 : dt);
  } else {
    state.time += dt; // cosmetic only: positions stay staged
    if (shotName === 'title' || shotName === 'over') {
      // keep the PRESS ENTER prompt in its visible phase for the capture
      state.time = 0.35;
    }
  }
  drawScene(ctx, state);
  window.__TT = {
    mode: state.mode, score: state.score, lives: state.lives,
    wave: state.wave, kills: state.kills, enemies: state.enemies.length,
  };
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

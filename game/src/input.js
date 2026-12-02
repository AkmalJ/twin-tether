// Twin Tether — keyboard and pointer state. The world module reads `keys` and
// `pointer` each frame; discrete actions (start, pause, mute) fire callbacks.

export const keys = new Set();
export const pointer = { x: 0, y: 0, inside: false, lastMoveAt: -Infinity };

const GAME_KEYS = new Set([
  'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ',
  'w', 'a', 's', 'd', 'p', 'm', 'enter', 'escape',
]);

export function initInput(canvas, handlers) {
  window.addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (GAME_KEYS.has(k)) ev.preventDefault();
    if (k === 'enter') handlers.onConfirm();
    else if (k === 'p' || k === 'escape') handlers.onPause();
    else if (k === 'm') handlers.onMute();
    keys.add(k);
  });
  window.addEventListener('keyup', (ev) => keys.delete(ev.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  const toGame = (ev) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvas.width,
      y: ((ev.clientY - rect.top) / rect.height) * canvas.height,
    };
  };
  canvas.addEventListener('pointermove', (ev) => {
    const p = toGame(ev);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    pointer.lastMoveAt = performance.now() / 1000;
  });
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; });
  canvas.addEventListener('pointerdown', (ev) => {
    const p = toGame(ev);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    pointer.lastMoveAt = performance.now() / 1000;
    handlers.onConfirm();
  });
}

export function readMoveVector(now) {
  let dx = 0;
  let dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    return { dx: dx / len, dy: dy / len, fromPointer: false };
  }
  // Pointer steering: if the mouse moved recently, ship A chases it.
  if (pointer.inside && now - pointer.lastMoveAt < 2.5) {
    return { dx: 0, dy: 0, fromPointer: true };
  }
  return { dx: 0, dy: 0, fromPointer: false };
}

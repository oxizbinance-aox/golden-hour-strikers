// Golden Hour Strikers — input. Keyboard (WASD / arrows, Space to shoot,
// X or Shift to pass / switch, M to mute, P to pause) and mouse (click the
// buttons the renderer draws: kickoff, restart, mute). One object per frame:
// { mx, my, shootHeld, shootReleased, passPressed, switchPressed }.
export function createInput(canvas, hooks) {
  const keys = new Set();
  let shootReleased = false;
  let passPressed = false;
  let switchPressed = false;
  let click = null; // { x, y } in canvas pixels, consumed by main.js each frame

  const GAME_KEYS = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
  ]);

  function keyName(e) {
    if (e.code === 'Space') return 'Space';
    return e.key.length === 1 ? e.key.toLowerCase() : e.key;
  }

  function onKeyDown(e) {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    const k = keyName(e);
    if (k === ' ' || k === 'Space') {
      if (!keys.has('Space')) keys.add('Space');
      return;
    }
    if (e.repeat) return;
    keys.add(k);
    if (k === 'x' || k === 'X') passPressed = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') switchPressed = true;
    if (k === 'm' || k === 'M') hooks.onMute();
    if (k === 'p' || k === 'P') hooks.onPause();
    if (e.code === 'Space' || e.code === 'Enter') hooks.onConfirm();
  }

  function onKeyUp(e) {
    const k = keyName(e);
    keys.delete(k);
    if (k === 'Space' || e.code === 'Space') {
      keys.delete('Space');
      shootReleased = true;
    }
  }

  function onMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    click = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
    hooks.onUnlockAudio();
  }

  function onBlur() {
    keys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);

  function read() {
    let mx = 0;
    let my = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) mx -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) mx += 1;
    if (keys.has('w') || keys.has('ArrowUp')) my -= 1;
    if (keys.has('s') || keys.has('ArrowDown')) my += 1;
    const out = {
      mx,
      my,
      shootHeld: keys.has('Space'),
      shootReleased,
      passPressed,
      switchPressed,
    };
    shootReleased = false;
    passPressed = false;
    switchPressed = false;
    return out;
  }

  function takeClick() {
    const c = click;
    click = null;
    return c;
  }

  return { read, takeClick };
}

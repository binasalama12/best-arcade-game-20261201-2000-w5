// input.js — keyboard + mouse state for the paddle and the screen controls.

export function makeInput(canvas) {
  const input = {
    left: false, right: false, mouseX: null,
    pressed: new Set(), // one-shot keys consumed by the game loop
  };
  const down = (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') input.left = true;
    if (k === 'arrowright' || k === 'd') input.right = true;
    if (k === 'enter' || k === 'r' || k === 'p' || k === ' ') input.pressed.add(k === ' ' ? 'enter' : k);
    if (['arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  };
  const up = (e) => {
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') input.left = false;
    if (k === 'arrowright' || k === 'd') input.right = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  const toLogical = (clientX) => {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * 1280;
  };
  canvas.addEventListener('mousemove', (e) => { input.mouseX = toLogical(e.clientX); });
  canvas.addEventListener('mousedown', (e) => { input.mouseX = toLogical(e.clientX); input.pressed.add('enter'); });
  canvas.addEventListener('touchmove', (e) => { if (e.touches[0]) input.mouseX = toLogical(e.touches[0].clientX); }, { passive: true });
  return input;
}

export function takePress(input, key) {
  if (!input.pressed.has(key)) return false;
  input.pressed.delete(key);
  return true;
}

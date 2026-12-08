// Keyboard and mouse state, read every frame by the world.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_RESTART = 'restart';
export const ACTION_HELP = 'help';
export const ACTION_PASS = 'pass';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 640, y: 360, down: false, rightDown: false };
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function setView(s, ox, oy) {
    scale = s;
    offsetX = ox;
    offsetY = oy;
  }

  function toGame(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return { x: (clientX - rect.left - offsetX) / scale, y: (clientY - rect.top - offsetY) / scale };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    pressed.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (event) => {
    const point = toGame(event.clientX, event.clientY);
    mouse.x = point.x;
    mouse.y = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = toGame(event.clientX, event.clientY);
    mouse.x = point.x;
    mouse.y = point.y;
    if (event.button === 0) mouse.down = true;
    if (event.button === 2) mouse.rightDown = true;
    event.preventDefault();
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) mouse.down = false;
    if (event.button === 2) mouse.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function moveVector() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const length = Math.hypot(x, y);
      x /= length;
      y /= length;
    }
    return { x, y };
  }

  return {
    mouse,
    setView,
    isDown(code) {
      return keys.has(code);
    },
    shootHeld() {
      return keys.has('Space') || mouse.down;
    },
    sprinting() {
      return keys.has('ShiftLeft') || keys.has('ShiftRight');
    },
    moveVector,
    /** One-shot actions pressed since the last frame; clears after reading. */
    takeActions() {
      const actions = new Set();
      const check = (codes, name) => {
        for (const code of codes) {
          if (pressed.has(code)) actions.add(name);
        }
      };
      check(['Enter', 'Space'], ACTION_CONFIRM);
      check(['KeyP', 'Escape'], ACTION_PAUSE);
      check(['KeyM'], ACTION_MUTE);
      check(['KeyR'], ACTION_RESTART);
      check(['KeyH'], ACTION_HELP);
      check(['KeyX'], ACTION_PASS);
      check(['Digit1'], 'tactic1');
      check(['Digit2'], 'tactic2');
      check(['Digit3'], 'tactic3');
      if (mouse.rightDown) actions.add(ACTION_PASS);
      pressed.clear();
      return actions;
    },
  };
}

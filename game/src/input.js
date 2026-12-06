// Pelagic Drift: keyboard and mouse input. Keys are read as a held set;
// the game loop turns them into one input object per step.
const KEYS = new Set();

export function attachInput(canvas, hooks) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    KEYS.add(event.key.toLowerCase());
    if (hooks.onKey) hooks.onKey(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => KEYS.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => KEYS.clear());
  canvas.addEventListener('mousedown', () => {
    if (hooks.onClick) hooks.onClick();
  });
}

/** The current held keys as one step input. */
export function readInput() {
  const held = (...keys) => keys.some((k) => KEYS.has(k));
  return {
    thrust: held('w', 'arrowup'),
    turn: held('a', 'arrowleft') ? -1 : held('d', 'arrowright') ? 1 : 0,
    brake: held('s', 'arrowdown'),
    scan: held('e', ' '),
  };
}

// Held movement and queued one-shot actions are kept separate to avoid repeated keydown events.
const KEYS = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ShiftLeft: "sprint", ShiftRight: "sprint",
};
const ACTIONS = {
  KeyE: "gather", Space: "attack", Digit1: "craft1", Digit2: "craft2",
  Digit3: "craft3", Digit4: "craft4", KeyC: "cook", KeyM: "mute",
  KeyP: "pause", Escape: "pause", Enter: "start",
};

export function createInput(target) {
  const held = { up: false, down: false, left: false, right: false, sprint: false };
  let pressed = Object.create(null);
  let pointerAttack = false;
  const release = () => { for (const key of Object.keys(held)) held[key] = false; };
  window.addEventListener("keydown", (event) => {
    const move = KEYS[event.code];
    if (move) { held[move] = true; event.preventDefault(); return; }
    const action = ACTIONS[event.code];
    if (action) { if (!event.repeat) pressed[action] = true; event.preventDefault(); }
  });
  window.addEventListener("keyup", (event) => { const move = KEYS[event.code]; if (move) held[move] = false; });
  window.addEventListener("blur", release);
  document.addEventListener("visibilitychange", () => { if (document.hidden) release(); });
  target.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    pointerAttack = true;
    if (target.setPointerCapture && event.pointerId !== undefined) target.setPointerCapture(event.pointerId);
  });
  return {
    held,
    takePressed() { const next = pressed; pressed = Object.create(null); return next; },
    takePointerAttack() { const next = pointerAttack; pointerAttack = false; return next; },
    clear() { release(); pressed = Object.create(null); pointerAttack = false; },
  };
}

// Keyboard and mouse, one verb: press / hold / release.
// The same gesture charges a cast, strikes at the bite, and reels the fight,
// so the game plays identically with Space or the mouse button.

export function makeInput(canvas, handlers) {
  const input = { held: false, pointerX: 0, pointerY: 0 };

  const toGameCoords = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  canvas.addEventListener('pointerdown', (event) => {
    const point = toGameCoords(event);
    input.pointerX = point.x;
    input.pointerY = point.y;
    if (handlers.onPointerDown(point.x, point.y)) return; // a button ate it
    if (!input.held) {
      input.held = true;
      handlers.onPress();
    }
  });

  window.addEventListener('pointerup', () => {
    if (input.held) {
      input.held = false;
      handlers.onRelease();
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = toGameCoords(event);
    input.pointerX = point.x;
    input.pointerY = point.y;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      event.preventDefault();
      if (!input.held) {
        input.held = true;
        handlers.onPress();
      }
      return;
    }
    handlers.onKey(key);
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      event.preventDefault();
      if (input.held) {
        input.held = false;
        handlers.onRelease();
      }
    }
  });

  // Losing focus mid-hold must not leave the reel cranking forever.
  window.addEventListener('blur', () => {
    if (input.held) {
      input.held = false;
      handlers.onRelease();
    }
  });

  return input;
}

export function hitZone(zones, x, y) {
  // Later zones were painted on top, so they win the click.
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z.id;
  }
  return null;
}

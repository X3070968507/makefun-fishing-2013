// Keyboard and mouse, translated into the world's input shape. Holding SPACE or the
// mouse button is the one big verb (charge, strike, reel); presses are queued so a tap
// between frames is never lost. Clicks on the bottom bar and shop rows are reported as
// logical coordinates for main.js to route.
import { FIELD } from './config.js';

export function createInput(canvas, toLogical) {
  const held = { action: false, left: false, right: false, up: false, down: false };
  const queued = { pressed: false, confirm: false, cycleBait: false, toggleShop: false, pause: false, mute: false, spot: -1, shopKey: -1 };
  const clicks = [];

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    switch (event.code) {
      case 'Space': held.action = true; queued.pressed = true; queued.confirm = true; break;
      case 'Enter': queued.confirm = true; queued.pressed = true; break;
      case 'ArrowLeft': case 'KeyA': held.left = true; break;
      case 'ArrowRight': case 'KeyD': held.right = true; break;
      case 'ArrowUp': case 'KeyW': held.up = true; break;
      case 'ArrowDown': case 'KeyS': held.down = true; break;
      case 'Digit1': queued.spot = 0; queued.shopKey = 0; break;
      case 'Digit2': queued.spot = 1; queued.shopKey = 1; break;
      case 'Digit3': queued.spot = 2; queued.shopKey = 2; break;
      case 'Digit4': queued.shopKey = 3; break;
      case 'Digit5': queued.shopKey = 4; break;
      case 'Digit6': queued.shopKey = 5; break;
      case 'Digit7': queued.shopKey = 6; break;
      case 'KeyQ': queued.cycleBait = true; break;
      case 'Tab': case 'KeyL': queued.toggleShop = true; break;
      case 'KeyP': case 'Escape': queued.pause = true; break;
      case 'KeyM': queued.mute = true; break;
      default: return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    switch (event.code) {
      case 'Space': held.action = false; break;
      case 'ArrowLeft': case 'KeyA': held.left = false; break;
      case 'ArrowRight': case 'KeyD': held.right = false; break;
      case 'ArrowUp': case 'KeyW': held.up = false; break;
      case 'ArrowDown': case 'KeyS': held.down = false; break;
      default: break;
    }
  });
  window.addEventListener('blur', () => {
    held.action = held.left = held.right = held.up = held.down = false;
  });

  let mouseAim = null;
  canvas.addEventListener('pointermove', (event) => {
    mouseAim = toLogical(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event.clientX, event.clientY);
    clicks.push(point);
    // Clicks on the bottom bar / shop are buttons, not casts; main.js decides, but a
    // press low on the screen or while the shop is open must not start a charge.
    if (point.y < FIELD.height - 64) {
      held.action = true;
      queued.pressed = true;
      queued.confirm = true;
    }
    event.preventDefault();
  });
  window.addEventListener('pointerup', () => { held.action = false; });

  return {
    /** Snapshot for one tick; consumes every queued press and click. */
    take() {
      const snapshot = {
        hold: held.action,
        pressed: queued.pressed,
        confirm: queued.confirm,
        lean: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        aimDelta: ((held.down ? 1 : 0) - (held.up ? 1 : 0)) * 0.012,
        spot: queued.spot,
        shopKey: queued.shopKey,
        cycleBait: queued.cycleBait,
        toggleShop: queued.toggleShop,
        pause: queued.pause,
        mute: queued.mute,
        clicks: clicks.splice(0),
        mouseAim,
      };
      queued.pressed = queued.confirm = queued.cycleBait = queued.toggleShop = false;
      queued.pause = queued.mute = false;
      queued.spot = -1;
      queued.shopKey = -1;
      return snapshot;
    },
  };
}

// Keyboard and pointer input. Held keys are not needed here; one-shot presses (start, end
// day, pause, tool and seed selection) are queued as bit flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice. Pointer position is tracked
// so the garden knows which plot the mouse is over, and a click is queued the same way.
import { CROP_ORDER } from './config.js';
import { TOOL_CAN, TOOL_HAND, TOOL_SEED } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;

const SEED_KEYS = new Map([
  ['Digit1', 'pea'],
  ['Digit2', 'carrot'],
  ['Digit3', 'berry'],
  ['Digit4', 'pumpkin'],
]);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let actions = 0;
  let click = null;
  let hover = { x: -1, y: -1 };
  let toolKey = null;
  let seedKey = null;

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyN') {
      if (!event.repeat) actions |= ACTION_END_DAY;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else if (event.code === 'KeyQ') {
      if (!event.repeat) toolKey = TOOL_CAN;
    } else if (event.code === 'KeyE') {
      if (!event.repeat) toolKey = TOOL_HAND;
    } else if (event.code === 'KeyR') {
      if (!event.repeat) toolKey = TOOL_SEED;
    } else if (SEED_KEYS.has(event.code)) {
      if (!event.repeat) seedKey = SEED_KEYS.get(event.code);
    } else {
      return;
    }
    event.preventDefault();
  });

  function trackPointer(event) {
    const rect = target.getBoundingClientRect();
    hover = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  target.addEventListener('pointermove', trackPointer);
  target.addEventListener('pointerdown', (event) => {
    trackPointer(event);
    click = { x: hover.x, y: hover.y };
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The tool key pressed since the last call, or null. */
    takeToolKey() {
      const taken = toolKey;
      toolKey = null;
      return taken;
    },
    /** The seed key pressed since the last call, or null. */
    takeSeedKey() {
      const taken = seedKey;
      seedKey = null;
      return taken;
    },
    /** The click since the last call, in canvas CSS pixels, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    /** The pointer position in canvas CSS pixels. */
    pointer() {
      return hover;
    },
  };
}

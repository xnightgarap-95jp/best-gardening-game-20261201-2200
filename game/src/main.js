// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// game moves between three screens: title, play and paused. Clicks are answered by the
// rectangle they land in: a plot, a seed row, a buy button, a tool box, or the top-bar
// buttons.
//
// ?seed=N fixes the garden's random stream. ?shot=start|play|harvest|season (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BUY, EVENT_HARVEST, EVENT_PLANT, EVENT_SEASON, EVENT_WATER } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, regions, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot, stageTitleGarden } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, false, scene.pointer);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  // The title screen shows a living garden behind its panel, not bare soil.
  stageTitleGarden(world);

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water the soil, harvest the crop.');
  }

  function endDay() {
    const events = world.endDay();
    audio.day();
    if (events & EVENT_SEASON) announce(world.state.seasonBanner);
    else announce(`Day ${world.state.day}.`);
    if (world.state.coins > best) {
      best = world.state.coins;
      saveBest(best);
    }
  }

  function inRect(point, rect) {
    return point.x >= rect.x && point.x < rect.x + rect.w && point.y >= rect.y && point.y < rect.y + rect.h;
  }

  function toField(point) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const offsetX = (rect.width - 1280 * scale) / 2;
    const offsetY = (rect.height - 720 * scale) / 2;
    return { x: (point.x - offsetX) / scale, y: (point.y - offsetY) / scale };
  }

  function handleClick(point) {
    const field = toField(point);
    const r = regions();
    audio.unlock();
    if (inRect(field, r.endDay)) {
      if (screen === SCREEN_PLAY) endDay();
      return;
    }
    if (inRect(field, r.pause)) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (inRect(field, r.mute)) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    for (let i = 0; i < r.buyButtons.length; i += 1) {
      if (inRect(field, r.buyButtons[i])) {
        const events = world.buySeed(['pea', 'carrot', 'berry', 'pumpkin'][i]);
        if (events & EVENT_BUY) audio.buy();
        return;
      }
    }
    for (let i = 0; i < r.seedRows.length; i += 1) {
      if (inRect(field, r.seedRows[i])) {
        world.state.selectedCrop = ['pea', 'carrot', 'berry', 'pumpkin'][i];
        world.state.tool = 'seed';
        return;
      }
    }
    for (let i = 0; i < r.toolBoxes.length; i += 1) {
      if (inRect(field, r.toolBoxes[i])) {
        world.state.tool = ['seed', 'can', 'hand'][i];
        return;
      }
    }
    for (let i = 0; i < r.plots.length; i += 1) {
      if (inRect(field, r.plots[i])) {
        const events = world.useTool(i);
        if (events & EVENT_PLANT) audio.plant();
        else if (events & EVENT_WATER) audio.water();
        else if (events & EVENT_HARVEST) audio.harvest();
        return;
      }
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_PAUSED)) {
      if (screen === SCREEN_TITLE) startGame();
      else screen = SCREEN_PLAY;
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) endDay();
    const toolKey = input.takeToolKey();
    if (toolKey !== null) world.state.tool = toolKey;
    const seedKey = input.takeSeedKey();
    if (seedKey !== null) {
      world.state.selectedCrop = seedKey;
      world.state.tool = 'seed';
    }
    const click = input.takeClick();
    if (click !== null) {
      if (screen === SCREEN_TITLE) startGame();
      else handleClick(click);
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    world.step(STEP);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    // The plot under the pointer, for the hover outline and the gardener.
    const pointer = input.pointer();
    const field = toField(pointer);
    const r = regions();
    world.state.hover = -1;
    for (let i = 0; i < r.plots.length; i += 1) {
      if (inRect(field, r.plots[i])) {
        world.state.hover = i;
        break;
      }
    }
    renderer.draw(world.state, screen, best, audio.isMuted(), field);
  }

  // Leaving the tab pauses a running game rather than letting a day end unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sprout Hollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

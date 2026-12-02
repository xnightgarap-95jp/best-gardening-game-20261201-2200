// The screenshot scenes behind ?shot=start|play|harvest|season. Each one plays the real
// rules forward from a fresh world for a fixed number of days, steered by a scripted gardener
// (plant a spread of crops, water every day, end the day), so the frame is what a real game
// looks like at that point and the same seed always gives the same frame. The pointer is
// parked over a plot with the watering can in hand where the scene calls for it.
import { TOOL_CAN, TOOL_HAND, TOOL_SEED } from './world.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// Plant the same spread in every scene: peas early (fast), carrots and berries mid-plot,
// pumpkins late (slow), so the beds always show several stages at once.
const SPREAD = [
  { plot: 0, crop: 'pea' }, { plot: 1, crop: 'carrot' }, { plot: 2, crop: 'berry' },
  { plot: 3, crop: 'pumpkin' }, { plot: 4, crop: 'pea' }, { plot: 5, crop: 'carrot' },
  { plot: 6, crop: 'berry' }, { plot: 7, crop: 'pumpkin' }, { plot: 8, crop: 'pea' },
  { plot: 9, crop: 'carrot' }, { plot: 10, crop: 'berry' }, { plot: 11, crop: 'pumpkin' },
  { plot: 12, crop: 'pea' }, { plot: 13, crop: 'carrot' }, { plot: 14, crop: 'berry' },
  { plot: 15, crop: 'pumpkin' }, { plot: 16, crop: 'pea' }, { plot: 17, crop: 'carrot' },
  { plot: 18, crop: 'berry' }, { plot: 19, crop: 'pumpkin' }, { plot: 20, crop: 'pea' },
  { plot: 21, crop: 'carrot' }, { plot: 22, crop: 'berry' }, { plot: 23, crop: 'pumpkin' },
];

function plantSpread(world) {
  const state = world.state;
  // Staging only: a full pouch, so the whole spread can be planted.
  for (const id of ['pea', 'carrot', 'berry', 'pumpkin']) state.seeds[id] = 24;
  state.coins = 200;
  for (const spot of SPREAD) {
    state.selectedCrop = spot.crop;
    world.plant(spot.plot);
  }
}

function waterAll(world) {
  const state = world.state;
  for (let index = 0; index < state.plots.length; index += 1) {
    if (state.plots[index].crop !== null) world.water(index);
  }
  state.watering = -1;
  state.wateringT = 0;
}

/** Play `days` whole days: water every morning, then end the day. */
function playDays(world, days) {
  for (let day = 0; day < days; day += 1) {
    waterAll(world);
    world.endDay();
  }
}

/** Freeze the clock so the frame is identical on every run. */
function freeze(world, time) {
  world.state.time = time;
}

function pointerOverPlot(plotIndex) {
  // The centre of a plot, in field coordinates: the gardener stands there with the can.
  const bed = Math.floor(plotIndex / 6);
  const slot = plotIndex % 6;
  const col = slot % 3;
  const row = Math.floor(slot / 3);
  const bedW = (824 - 16) / 2;
  const bedH = (640 - 14) / 2;
  const originX = 228 + (bed % 2) * (bedW + 16);
  const originY = 68 + Math.floor(bed / 2) * (bedH + 14);
  return {
    x: originX + 12 + col * 130 + 60,
    y: originY + 30 + row * 140 + 110,
  };
}

/**
 * Set `world` to the named scene and return the screen to draw over it, the pointer to draw
 * the gardener at, and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name === 'play') {
    plantSpread(world);
    playDays(world, 4);
    state.tool = TOOL_CAN;
    state.selectedCrop = 'carrot';
    state.hover = 7;
    state.watering = 7;
    state.wateringT = 0.45;
    freeze(world, 12.5);
    return { screen: SCREEN_PLAY, pointer: pointerOverPlot(7), best: 0 };
  }
  if (name === 'harvest') {
    plantSpread(world);
    playDays(world, 5);
    // Harvest three ready crops so the basket shows a real count.
    state.tool = TOOL_HAND;
    for (const plot of [0, 4, 8]) world.harvestCrop(plot);
    state.hover = 12;
    freeze(world, 12.5);
    return { screen: SCREEN_PLAY, pointer: pointerOverPlot(12), best: 48 };
  }
  if (name === 'season') {
    plantSpread(world);
    playDays(world, 7);
    state.tool = TOOL_SEED;
    state.selectedCrop = 'carrot';
    state.hover = 1;
    freeze(world, 12.5);
    return { screen: SCREEN_PLAY, pointer: pointerOverPlot(1), best: 48 };
  }
  // start: the title screen over a garden four days in.
  plantSpread(world);
  playDays(world, 3);
  state.tool = TOOL_CAN;
  state.hover = -1;
  freeze(world, 12.5);
  return { screen: SCREEN_TITLE, pointer: pointerOverPlot(10), best: 48 };
}

/** The live title screen's backdrop: the same four-day-old garden, behind the panel. */
export function stageTitleGarden(world) {
  plantSpread(world);
  playDays(world, 3);
  world.state.tool = TOOL_CAN;
  world.state.time = 0;
}

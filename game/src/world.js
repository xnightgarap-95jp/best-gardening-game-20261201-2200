// The game's rules and state, with no drawing and no browser in it: the beds and plots, the
// seeds and harvests, the coins, the day and season, and what a night does to a watered crop.
// step() advances one fixed step and returns what happened as bit flags, so the caller can
// react without the world knowing about screens or sound. Nothing here allocates after
// createWorld returns, except the short garden log, which is capped.
import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, MOISTURE_FULL, MOISTURE_GROW_MIN, MOISTURE_NIGHT_LOSS,
  PLOT_COUNT, SEASONS, STAGES, START_COINS, START_SEEDS, WATER_INSTANT_GROWTH,
} from './config.js';

export const TOOL_SEED = 'seed';
export const TOOL_CAN = 'can';
export const TOOL_HAND = 'hand';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_DAY = 8;
export const EVENT_SEASON = 16;
export const EVENT_BUY = 32;

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** The price a harvested crop sells for on `day`: half as much again in its favourite season. */
export function sellPrice(cropId, day) {
  const crop = CROPS[cropId];
  return crop.favourite === seasonOf(day) ? Math.round(crop.sell * 1.5) : crop.sell;
}

export function createWorld(random) {
  const plots = [];
  for (let index = 0; index < PLOT_COUNT; index += 1) {
    plots.push({ crop: null, growth: 0, moisture: 0 });
  }
  const seeds = { pea: 0, carrot: 0, berry: 0, pumpkin: 0 };
  const harvest = { pea: 0, carrot: 0, berry: 0, pumpkin: 0 };
  const log = [];
  const state = {
    plots, seeds, harvest, log,
    coins: START_COINS,
    day: 1,
    selectedCrop: 'pea',
    tool: TOOL_SEED,
    hover: -1,
    // The plot being watered right now, and how far through the pour it is (0..1); the
    // renderer draws the falling drops from this. -1 when no pour is running.
    watering: -1,
    wateringT: 0,
    // Set for the first moments of a new season so the banner can say what changed.
    seasonBanner: '',
    seasonCoins: 0,
    totalHarvested: 0,
    time: 0,
  };

  function reset() {
    for (const plot of plots) {
      plot.crop = null;
      plot.growth = 0;
      plot.moisture = 0;
    }
    for (const id of CROP_ORDER) {
      seeds[id] = START_SEEDS[id];
      harvest[id] = 0;
    }
    log.length = 0;
    state.coins = START_COINS;
    state.day = 1;
    state.selectedCrop = 'pea';
    state.tool = TOOL_SEED;
    state.hover = -1;
    state.watering = -1;
    state.wateringT = 0;
    state.seasonBanner = '';
    state.seasonCoins = 0;
    state.totalHarvested = 0;
    state.time = 0;
  }

  function note(message) {
    log.unshift(message);
    if (log.length > 3) log.length = 3;
  }

  function stageOf(plot) {
    if (plot.crop === null) return -1;
    return Math.min(STAGES - 1, Math.floor((plot.growth / 100) * STAGES));
  }

  function isReady(plot) {
    return plot.crop !== null && plot.growth >= 100;
  }

  /** Plant the selected seed in an empty plot. Returns an event flag, or 0 when it cannot. */
  function plant(index) {
    const plot = plots[index];
    if (plot === undefined || plot.crop !== null) return 0;
    const id = state.selectedCrop;
    if (seeds[id] <= 0) return 0;
    seeds[id] -= 1;
    plot.crop = id;
    plot.growth = 0;
    note(`Planted ${CROPS[id].name}.`);
    return EVENT_PLANT;
  }

  /** Water a plot: soil to full, and a planted crop grows a little at once. */
  function water(index) {
    const plot = plots[index];
    if (plot === undefined) return 0;
    plot.moisture = MOISTURE_FULL;
    if (plot.crop !== null && plot.growth < 100) {
      plot.growth = Math.min(100, plot.growth + WATER_INSTANT_GROWTH);
    }
    state.watering = index;
    state.wateringT = 0;
    note('Watered a plot.');
    return EVENT_WATER;
  }

  /** Harvest a ready crop: into the basket, and sold at once for coins. */
  function harvestCrop(index) {
    const plot = plots[index];
    if (plot === undefined || !isReady(plot)) return 0;
    const id = plot.crop;
    const price = sellPrice(id, state.day);
    harvest[id] += 1;
    state.totalHarvested += 1;
    state.coins += price;
    state.seasonCoins += price;
    plot.crop = null;
    plot.growth = 0;
    plot.moisture = Math.max(0, plot.moisture - 20);
    note(`Harvested ${CROPS[id].name} (+${price} coins).`);
    return EVENT_HARVEST;
  }

  /** Buy one seed of a crop with coins. */
  function buySeed(id) {
    if (CROPS[id] === undefined || state.coins < CROPS[id].seedCost) return 0;
    state.coins -= CROPS[id].seedCost;
    seeds[id] += 1;
    note(`Bought a ${CROPS[id].name} seed.`);
    return EVENT_BUY;
  }

  /** Use the selected tool on a plot: plant, water or harvest, as the tool says. */
  function useTool(index) {
    if (state.tool === TOOL_CAN) return water(index);
    if (state.tool === TOOL_HAND) return harvestCrop(index);
    return plant(index);
  }

  /** End the day: crops on wet soil grow, soil dries, the season may turn. */
  function endDay() {
    const seasonBefore = seasonOf(state.day);
    for (const plot of plots) {
      if (plot.crop !== null && plot.growth < 100 && plot.moisture >= MOISTURE_GROW_MIN) {
        const crop = CROPS[plot.crop];
        const rate = crop.favourite === seasonBefore ? 2 : 1;
        plot.growth = Math.min(100, plot.growth + (100 / crop.days) * rate);
      }
      plot.moisture = Math.max(0, plot.moisture - MOISTURE_NIGHT_LOSS);
    }
    state.day += 1;
    const seasonAfter = seasonOf(state.day);
    let events = EVENT_DAY;
    if (seasonAfter !== seasonBefore) {
      state.seasonBanner = `${seasonAfter} has arrived — ${CROPS[CROP_ORDER.find((id) => CROPS[id].favourite === seasonAfter)].name} grows fast now.`;
      state.seasonCoins = 0;
      events |= EVENT_SEASON;
      note(`${seasonAfter} begins.`);
    } else {
      state.seasonBanner = '';
      note(`Day ${state.day} — ${seasonAfter}.`);
    }
    return events;
  }

  function step(dt) {
    state.time += dt;
    if (state.watering >= 0) {
      state.wateringT += dt / 0.6;
      if (state.wateringT >= 1) {
        state.watering = -1;
        state.wateringT = 0;
      }
    }
    return 0;
  }

  reset();
  return {
    state, reset, step, plant, water, harvestCrop, buySeed, useTool, endDay,
    stageOf, isReady, seasonOf, dayInSeason, sellPrice,
  };
}

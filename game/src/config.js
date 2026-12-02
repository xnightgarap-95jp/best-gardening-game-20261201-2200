// Every tuning number and colour for Sprout Hollow in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on the
// screen size.
export const FIELD = { width: 1280, height: 720 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// A season lasts 7 days; the year cycles Spring, Summer, Autumn, Winter.
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

// Four beds of six plots each: the whole garden the player tends.
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

// Four crops. daysToMature is how many watered days a crop needs; favourite is the season in
// which it grows twice as fast and sells for half as much again. All four are plain garden
// plants with original names, never a copy of another game.
export const CROPS = {
  pea: { name: 'Moon Pea', days: 2, favourite: 'Spring', sell: 6, seedCost: 2 },
  carrot: { name: 'Ember Carrot', days: 3, favourite: 'Summer', sell: 9, seedCost: 2 },
  berry: { name: 'Star Berry', days: 4, favourite: 'Autumn', sell: 12, seedCost: 2 },
  pumpkin: { name: 'Cloud Pumpkin', days: 5, favourite: 'Winter', sell: 16, seedCost: 2 },
};
export const CROP_ORDER = ['pea', 'carrot', 'berry', 'pumpkin'];

// Growth stages, shown as 0..4: seed, sprout, young, bushy, ready to harvest.
export const STAGES = 5;

// Moisture: watering sets a plot to 100; each night it falls by 50, so water carries between
// days but a crop left dry for two days stalls. A crop only grows on a night its moisture is
// at least this high, and watering a planted crop also gives it a small instant push.
export const MOISTURE_FULL = 100;
export const MOISTURE_NIGHT_LOSS = 50;
export const MOISTURE_GROW_MIN = 40;
export const WATER_INSTANT_GROWTH = 8;

export const START_COINS = 24;
export const START_SEEDS = { pea: 4, carrot: 4, berry: 3, pumpkin: 3 };

// Layout of the 1280x720 field, in pixels. The left panel holds the seed pouch, the harvest
// basket and the tools; the right panel holds the season calendar; the beds are the hero.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 56 },
  leftPanel: { x: 12, y: 68, w: 204, h: 640 },
  rightPanel: { x: 1064, y: 68, w: 204, h: 640 },
  garden: { x: 228, y: 68, w: 824, h: 640 },
  bedGapX: 16,
  bedGapY: 14,
};

export const PALETTE = {
  backdrop: '#20261c',
  sky: '#2e3d2a',
  topBar: '#232b20',
  panel: '#2b3325',
  panelEdge: '#46543c',
  text: '#f2f0e4',
  muted: '#b9c4a8',
  faint: '#7e8f6d',
  coin: '#f2c94c',
  soilDry: '#6b4a2f',
  soilWet: '#4a3220',
  soilEdge: '#3a2a1c',
  bedWood: '#7a5a38',
  leaf: '#5da244',
  leafDark: '#3f7a30',
  stem: '#4a7a35',
  pea: '#7ec850',
  carrot: '#e8823a',
  berry: '#9a6bc4',
  pumpkin: '#e88f2a',
  water: '#5fb8e8',
  ready: '#ffd94d',
  danger: '#e5534b',
  button: '#4a6b35',
  buttonEdge: '#6b9a4a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best coin total is kept between visits (this browser only). */
export const BEST_KEY = 'sprout-hollow.best-coins';

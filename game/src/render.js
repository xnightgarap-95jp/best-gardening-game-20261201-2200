// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 field
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Every
// panel is drawn inside its own box, and every plant is drawn inside its own plot: nothing
// paints over a neighbour. Canvas shapes and text only — no images, no network.
import { CROP_ORDER, CROPS, DAYS_PER_SEASON, FIELD, FONT, LAYOUT, PALETTE, SEASONS } from './config.js';
import { TOOL_CAN, TOOL_HAND, TOOL_SEED, dayInSeason, seasonOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';

// ---- geometry, shared by drawing and by click handling ----

function bedOrigin(bed) {
  const { garden, bedGapX, bedGapY } = LAYOUT;
  const bedW = (garden.w - bedGapX) / 2;
  const bedH = (garden.h - bedGapY) / 2;
  return {
    x: garden.x + (bed % 2) * (bedW + bedGapX),
    y: garden.y + Math.floor(bed / 2) * (bedH + bedGapY),
    w: bedW,
    h: bedH,
  };
}

function plotRect(index) {
  const bed = Math.floor(index / 6);
  const slot = index % 6;
  const col = slot % 3;
  const row = Math.floor(slot / 3);
  const origin = bedOrigin(bed);
  const plotW = 120;
  const plotH = 130;
  return {
    x: origin.x + 12 + col * (plotW + 10),
    y: origin.y + 30 + row * (plotH + 10),
    w: plotW,
    h: plotH,
  };
}

function leftPanelRows() {
  const panel = LAYOUT.leftPanel;
  const rows = [];
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    rows.push({ x: panel.x + 10, y: 104 + i * 52, w: panel.w - 20, h: 46 });
  }
  return rows;
}

function harvestRows() {
  const panel = LAYOUT.leftPanel;
  const rows = [];
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    rows.push({ x: panel.x + 10, y: 348 + i * 34, w: panel.w - 20, h: 30 });
  }
  return rows;
}

function toolBoxes() {
  const panel = LAYOUT.leftPanel;
  const boxes = [];
  for (let i = 0; i < 3; i += 1) {
    boxes.push({ x: panel.x + 10 + i * 64, y: 522, w: 58, h: 58 });
  }
  return boxes;
}

/** Every clickable rectangle, named, so the loop can answer clicks without guessing. */
export function regions() {
  const plots = [];
  for (let index = 0; index < 24; index += 1) plots.push(plotRect(index));
  const seedRows = leftPanelRows();
  const buyButtons = seedRows.map((row) => ({ x: row.x + row.w - 30, y: row.y + 8, w: 26, h: 30 }));
  return {
    plots,
    seedRows,
    buyButtons,
    harvestRows: harvestRows(),
    toolBoxes: toolBoxes(),
    endDay: { x: 1088, y: 10, w: 168, h: 36 },
    pause: { x: 1046, y: 10, w: 36, h: 36 },
    mute: { x: 1004, y: 10, w: 36, h: 36 },
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.textBaseline = baseline ?? 'alphabetic';
    context.fillText(value, x, y);
  }

  function rect(x, y, w, h, color) {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  }

  function roundRect(x, y, w, h, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x, y, w, h, r);
    context.fill();
  }

  function outline(x, y, w, h, r, color, width) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.beginPath();
    context.roundRect(x, y, w, h, r);
    context.stroke();
  }

  function circle(x, y, r, color) {
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
  }

  function ellipse(x, y, rx, ry, color) {
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
  }

  function leaf(x, y, length, angle, color) {
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.fillStyle = color;
    context.beginPath();
    context.ellipse(length / 2, 0, length / 2, length / 4.5, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  // ---- plants: one recognisable silhouette per crop per stage, inside its plot ----

  function drawSprout(cx, baseY, height, color) {
    context.strokeStyle = PALETTE.stem;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(cx, baseY);
    context.lineTo(cx, baseY - height);
    context.stroke();
    leaf(cx, baseY - height + 4, 16, -0.6, color);
    leaf(cx, baseY - height + 4, 16, Math.PI + 0.6, color);
  }

  function drawYoung(cx, baseY, height, color) {
    context.strokeStyle = PALETTE.stem;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cx, baseY);
    context.lineTo(cx, baseY - height);
    context.stroke();
    leaf(cx, baseY - height * 0.45, 20, -0.7, color);
    leaf(cx, baseY - height * 0.45, 20, Math.PI + 0.7, color);
    leaf(cx, baseY - height + 6, 18, -0.5, color);
    leaf(cx, baseY - height + 6, 18, Math.PI + 0.5, color);
  }

  function drawBushy(cx, baseY, height, color) {
    drawYoung(cx, baseY, height, color);
    leaf(cx - 12, baseY - height * 0.3, 22, Math.PI * 0.9, PALETTE.leafDark);
    leaf(cx + 12, baseY - height * 0.3, 22, Math.PI * 0.1, PALETTE.leafDark);
    circle(cx, baseY - height - 4, 5, color);
  }

  function drawPlant(statePlot, rect, stage, time) {
    const cx = rect.x + rect.w / 2;
    const baseY = rect.y + rect.h - 22;
    if (stage === 0) {
      circle(cx - 14, baseY - 2, 3, '#d8c49a');
      circle(cx, baseY - 5, 3, '#d8c49a');
      circle(cx + 14, baseY - 2, 3, '#d8c49a');
      return;
    }
    const id = statePlot.crop;
    if (stage === 1) {
      drawSprout(cx, baseY, 26, PALETTE.leaf);
      return;
    }
    if (stage === 2) {
      drawYoung(cx, baseY, 44, PALETTE.leaf);
      return;
    }
    if (stage === 3) {
      drawBushy(cx, baseY, 58, PALETTE.leaf);
      return;
    }
    // Stage 4, ready: the fruit that names the crop.
    if (id === 'pea') {
      drawBushy(cx, baseY, 58, PALETTE.leaf);
      ellipse(cx - 16, baseY - 34, 7, 14, PALETTE.pea);
      ellipse(cx + 2, baseY - 44, 7, 14, PALETTE.pea);
      ellipse(cx + 18, baseY - 30, 7, 14, PALETTE.pea);
    } else if (id === 'carrot') {
      drawYoung(cx, baseY, 52, PALETTE.leaf);
      ellipse(cx, baseY - 8, 13, 9, PALETTE.carrot);
      circle(cx - 6, baseY - 14, 4, PALETTE.carrot);
      circle(cx + 6, baseY - 14, 4, PALETTE.carrot);
    } else if (id === 'berry') {
      drawBushy(cx, baseY, 58, PALETTE.leaf);
      circle(cx - 14, baseY - 40, 6, PALETTE.berry);
      circle(cx + 4, baseY - 50, 6, PALETTE.berry);
      circle(cx + 16, baseY - 36, 6, PALETTE.berry);
      circle(cx - 2, baseY - 30, 5, PALETTE.berry);
    } else {
      drawYoung(cx, baseY, 46, PALETTE.leaf);
      ellipse(cx, baseY - 16, 24, 17, PALETTE.pumpkin);
      context.strokeStyle = '#b96a14';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(cx - 8, baseY - 30);
      context.quadraticCurveTo(cx - 12, baseY - 14, cx - 8, baseY - 2);
      context.moveTo(cx + 8, baseY - 30);
      context.quadraticCurveTo(cx + 12, baseY - 14, cx + 8, baseY - 2);
      context.stroke();
      context.strokeStyle = PALETTE.stem;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(cx, baseY - 32);
      context.quadraticCurveTo(cx + 4, baseY - 40, cx + 10, baseY - 40);
      context.stroke();
    }
    // Ready crops shimmer so the eye finds them.
    const pulse = 0.5 + 0.5 * Math.sin(time * 3);
    context.strokeStyle = `rgba(255, 217, 77, ${0.35 + 0.35 * pulse})`;
    context.lineWidth = 3;
    context.beginPath();
    context.roundRect(rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 8);
    context.stroke();
  }

  function drawPlot(index, state, time) {
    const plot = state.plots[index];
    const box = plotRect(index);
    const wet = plot.moisture >= 40;
    roundRect(box.x, box.y, box.w, box.h, 8, wet ? PALETTE.soilWet : PALETTE.soilDry);
    outline(box.x, box.y, box.w, box.h, 8, PALETTE.soilEdge, 1);
    // Moisture bar along the plot's bottom edge.
    rect(box.x + 8, box.y + box.h - 10, box.w - 16, 4, '#2c2118');
    rect(box.x + 8, box.y + box.h - 10, (box.w - 16) * (plot.moisture / 100), 4, PALETTE.water);
    if (plot.crop !== null) {
      const stage = Math.min(4, Math.floor((plot.growth / 100) * 5));
      drawPlant(plot, box, stage, time);
      if (plot.growth >= 100) {
        text('READY', box.x + box.w / 2, box.y + 16, 11, PALETTE.ready, 'center');
      }
    }
    if (state.hover === index) {
      outline(box.x, box.y, box.w, box.h, 8, PALETTE.text, 2);
    }
  }

  function drawBeds(state, time) {
    for (let bed = 0; bed < 4; bed += 1) {
      const origin = bedOrigin(bed);
      roundRect(origin.x, origin.y, origin.w, origin.h, 10, PALETTE.bedWood);
      text(`Bed ${bed + 1}`, origin.x + 12, origin.y + 20, 14, '#f5e8c8', 'left');
      for (let slot = 0; slot < 6; slot += 1) {
        drawPlot(bed * 6 + slot, state, time);
      }
    }
  }

  // ---- panels ----

  function drawSeedIcon(cx, cy, id) {
    if (id === 'pea') {
      circle(cx - 6, cy, 5, PALETTE.pea);
      circle(cx + 6, cy, 5, PALETTE.pea);
    } else if (id === 'carrot') {
      ellipse(cx, cy + 2, 5, 8, PALETTE.carrot);
      leaf(cx, cy - 6, 10, -0.7, PALETTE.leaf);
      leaf(cx, cy - 6, 10, Math.PI + 0.7, PALETTE.leaf);
    } else if (id === 'berry') {
      circle(cx - 5, cy + 2, 5, PALETTE.berry);
      circle(cx + 5, cy + 2, 5, PALETTE.berry);
      circle(cx, cy - 5, 5, PALETTE.berry);
    } else {
      ellipse(cx, cy, 9, 7, PALETTE.pumpkin);
    }
  }

  function drawCanIcon(cx, cy, scale) {
    context.save();
    context.translate(cx, cy);
    context.scale(scale, scale);
    context.fillStyle = '#7fb3d5';
    context.beginPath();
    context.roundRect(-12, -6, 22, 16, 3);
    context.fill();
    context.strokeStyle = '#7fb3d5';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(10, 2);
    context.lineTo(20, 10);
    context.stroke();
    context.beginPath();
    context.moveTo(-12, -2);
    context.quadraticCurveTo(-20, -2, -20, 6);
    context.stroke();
    context.restore();
  }

  function drawLeftPanel(state) {
    const panel = LAYOUT.leftPanel;
    roundRect(panel.x, panel.y, panel.w, panel.h, 10, PALETTE.panel);
    outline(panel.x, panel.y, panel.w, panel.h, 10, PALETTE.panelEdge, 1);
    text('Seed Pouch', panel.x + 10, 92, 18, PALETTE.text, 'left');
    const rows = leftPanelRows();
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const id = CROP_ORDER[i];
      const row = rows[i];
      const selected = state.tool === TOOL_SEED && state.selectedCrop === id;
      roundRect(row.x, row.y, row.w, row.h, 6, selected ? '#3d5230' : '#242e20');
      if (selected) outline(row.x, row.y, row.w, row.h, 6, PALETTE.coin, 2);
      drawSeedIcon(row.x + 18, row.y + 23, id);
      text(CROPS[id].name, row.x + 32, row.y + 20, 12, PALETTE.text, 'left');
      text(`${CROPS[id].seedCost} coins`, row.x + 32, row.y + 37, 11, PALETTE.muted, 'left');
      text(`x${state.seeds[id]}`, row.x + row.w - 34, row.y + 28, 14, PALETTE.text, 'right');
      roundRect(row.x + row.w - 30, row.y + 8, 26, 30, 5, PALETTE.button);
      text('+', row.x + row.w - 17, row.y + 30, 18, PALETTE.text, 'center');
    }
    text('Harvest Basket', panel.x + 10, 336, 18, PALETTE.text, 'left');
    const hrows = harvestRows();
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const id = CROP_ORDER[i];
      const row = hrows[i];
      drawSeedIcon(row.x + 14, row.y + 15, id);
      text(CROPS[id].name, row.x + 30, row.y + 20, 13, PALETTE.text, 'left');
      text(`x${state.harvest[id]}`, row.x + row.w - 4, row.y + 20, 13, PALETTE.coin, 'right');
    }
    text('Tools', panel.x + 10, 510, 18, PALETTE.text, 'left');
    const boxes = toolBoxes();
    const tools = [
      { id: TOOL_SEED, key: 'R', label: 'Seeds' },
      { id: TOOL_CAN, key: 'Q', label: 'Can' },
      { id: TOOL_HAND, key: 'E', label: 'Hand' },
    ];
    for (let i = 0; i < tools.length; i += 1) {
      const box = boxes[i];
      const selected = state.tool === tools[i].id;
      roundRect(box.x, box.y, box.w, box.h, 6, selected ? '#3d5230' : '#242e20');
      if (selected) outline(box.x, box.y, box.w, box.h, 6, PALETTE.coin, 2);
      if (tools[i].id === TOOL_CAN) drawCanIcon(box.x + 29, box.y + 24, 1);
      else if (tools[i].id === TOOL_HAND) circle(box.x + 29, box.y + 24, 11, '#e8b98a');
      else drawSeedIcon(box.x + 29, box.y + 24, state.selectedCrop);
      text(`${tools[i].label} (${tools[i].key})`, box.x + 29, box.y + 50, 10, PALETTE.muted, 'center');
    }
    text('1-4 choose seed - R pouch', panel.x + 10, 606, 11, PALETTE.faint, 'left');
    text('Q watering can - E hand', panel.x + 10, 624, 11, PALETTE.faint, 'left');
    text('N end day - P pause - M mute', panel.x + 10, 642, 11, PALETTE.faint, 'left');
  }

  function drawRightPanel(state) {
    const panel = LAYOUT.rightPanel;
    roundRect(panel.x, panel.y, panel.w, panel.h, 10, PALETTE.panel);
    outline(panel.x, panel.y, panel.w, panel.h, 10, PALETTE.panelEdge, 1);
    text('Season Calendar', panel.x + 10, 92, 18, PALETTE.text, 'left');
    const season = seasonOf(state.day);
    const dayIn = dayInSeason(state.day);
    // Column headers: the four seasons.
    for (let s = 0; s < SEASONS.length; s += 1) {
      const cx = 1098 + s * 40 + 18;
      text(SEASONS[s].slice(0, 3), cx, 116, 11, SEASONS[s] === season ? PALETTE.coin : PALETTE.muted, 'center');
    }
    // One row per day of the season, one column per season.
    for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
      const y = 122 + (d - 1) * 28;
      text(`D${d}`, 1074, y + 17, 11, PALETTE.muted, 'left');
      for (let s = 0; s < SEASONS.length; s += 1) {
        const x = 1098 + s * 40;
        const isCurrent = SEASONS[s] === season && d === dayIn;
        const isPast = SEASONS[s] === season && d < dayIn;
        if (isCurrent) roundRect(x, y, 36, 24, 4, PALETTE.coin);
        else if (isPast) roundRect(x, y, 36, 24, 4, '#3d5230');
        else outline(x, y, 36, 24, 4, PALETTE.panelEdge, 1);
        if (isCurrent) text('YOU', x + 18, y + 17, 10, '#20261c', 'center');
        else if (isPast) text('x', x + 18, y + 16, 12, PALETTE.leaf, 'center');
      }
    }
    text('Season Bonus', panel.x + 10, 344, 18, PALETTE.text, 'left');
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const id = CROP_ORDER[i];
      const y = 356 + i * 26;
      const favoured = CROPS[id].favourite === season;
      text(CROPS[id].name, panel.x + 10, y + 14, 12, favoured ? PALETTE.coin : PALETTE.text, 'left');
      text(`${CROPS[id].favourite} x1.5`, panel.x + panel.w - 10, y + 14, 12, favoured ? PALETTE.coin : PALETTE.muted, 'right');
    }
    text('Garden Log', panel.x + 10, 486, 18, PALETTE.text, 'left');
    for (let i = 0; i < state.log.length; i += 1) {
      text(state.log[i], panel.x + 10, 508 + i * 20, 11, PALETTE.muted, 'left');
    }
    text(`Earned this season: ${state.seasonCoins} coins`, panel.x + 10, 592, 11, PALETTE.faint, 'left');
    text(`Harvested in all: ${state.totalHarvested}`, panel.x + 10, 610, 11, PALETTE.faint, 'left');
  }

  // ---- top bar ----

  function drawTopBar(state, muted, screen) {
    const bar = LAYOUT.topBar;
    rect(bar.x, bar.y, bar.w, bar.h, PALETTE.topBar);
    // Sprout mark + title.
    leaf(40, 34, 18, -0.7, PALETTE.leaf);
    leaf(40, 34, 18, Math.PI + 0.7, PALETTE.leaf);
    text('Sprout Hollow', 56, 36, 24, PALETTE.text, 'left');
    // Coins.
    circle(430, 28, 11, PALETTE.coin);
    text('C', 430, 32, 13, '#20261c', 'center');
    text(`${state.coins}`, 448, 36, 22, PALETTE.text, 'left');
    // Day and season, centred.
    text(`Day ${state.day} - ${seasonOf(state.day)} (day ${dayInSeason(state.day)} of ${DAYS_PER_SEASON})`, 640, 36, 20, PALETTE.text, 'center');
    // Mute, pause, end day.
    const r = regions();
    roundRect(r.mute.x, r.mute.y, r.mute.w, r.mute.h, 6, PALETTE.panel);
    text(muted ? 'X' : '♪', r.mute.x + 18, r.mute.y + 25, 18, PALETTE.text, 'center');
    roundRect(r.pause.x, r.pause.y, r.pause.w, r.pause.h, 6, PALETTE.panel);
    text(screen === SCREEN_PAUSED ? '>' : 'II', r.pause.x + 18, r.pause.y + 25, 16, PALETTE.text, 'center');
    roundRect(r.endDay.x, r.endDay.y, r.endDay.w, r.endDay.h, 6, PALETTE.button);
    outline(r.endDay.x, r.endDay.y, r.endDay.w, r.endDay.h, 6, PALETTE.buttonEdge, 1);
    text('End Day (N)', r.endDay.x + 84, r.endDay.y + 25, 16, PALETTE.text, 'center');
  }

  // ---- the gardener: the pointer, holding the selected tool ----

  function drawGardener(state, pointer, time) {
    if (pointer.x < 0 || pointer.y < 0) return;
    const px = pointer.x;
    const py = pointer.y;
    // Feet at the pointer, body above it, so the tool stays clear of the plot below.
    context.save();
    context.translate(px, py);
    // Straw hat.
    ellipse(0, -52, 16, 5, '#d8b96a');
    circle(0, -54, 8, '#e8c87a');
    // Head and body.
    circle(0, -44, 8, '#e8b98a');
    roundRect(-9, -38, 18, 26, 6, '#5da244');
    // Arm toward the tool.
    context.strokeStyle = '#e8b98a';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(6, -30);
    context.lineTo(20, -22);
    context.stroke();
    if (state.tool === TOOL_CAN) {
      drawCanIcon(26, -22, 1.1);
      // Falling drops while a pour runs.
      if (state.watering >= 0) {
        const t = state.wateringT;
        for (let i = 0; i < 5; i += 1) {
          const dropY = -12 + t * 34 + i * 6;
          const dropX = 40 + Math.sin((time * 2 + i) * 1.7) * 2;
          if (dropY < 26) circle(dropX, dropY, 2.5, PALETTE.water);
        }
      }
    } else if (state.tool === TOOL_HAND) {
      context.strokeStyle = '#8a6a3a';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(20, -22);
      context.lineTo(30, -8);
      context.stroke();
      ellipse(32, -4, 11, 7, '#a87c46');
      circle(28, -8, 4, PALETTE.berry);
      circle(34, -6, 4, PALETTE.carrot);
    } else {
      roundRect(16, -30, 16, 14, 4, '#c9a86a');
      circle(20, -26, 3, PALETTE.pea);
      circle(28, -26, 3, PALETTE.carrot);
    }
    context.restore();
  }

  function drawBanner(state) {
    if (state.seasonBanner === '') return;
    const w = 560;
    const x = (FIELD.width - w) / 2;
    roundRect(x, 64, w, 34, 8, '#3d5230');
    outline(x, 64, w, 34, 8, PALETTE.coin, 2);
    text(state.seasonBanner, FIELD.width / 2, 87, 15, PALETTE.text, 'center');
  }

  function drawPanel(title, lines, prompt, best) {
    const width = 620;
    const height = 150 + lines.length * 30 + (best !== null ? 28 : 0);
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    roundRect(x, y, width, height, 12, PALETTE.panel);
    outline(x, y, width, height, 12, PALETTE.panelEdge, 2);
    text(title, FIELD.width / 2, y + 62, 44, PALETTE.text, 'center');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 108 + i * 30, 18, PALETTE.muted, 'center');
    }
    if (best !== null) text(`Best harvest season: ${best} coins`, FIELD.width / 2, y + 108 + lines.length * 30, 16, PALETTE.coin, 'center');
    text(prompt, FIELD.width / 2, y + height - 28, 18, PALETTE.coin, 'center');
  }

  /** Paint one frame: the beds, the panels, the top bar, then the gardener at the pointer. */
  function draw(state, screen, best, muted, pointer) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    rect(0, 0, canvas.width, canvas.height, PALETTE.backdrop);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    rect(0, 0, FIELD.width, FIELD.height, PALETTE.sky);
    drawBeds(state, state.time);
    drawLeftPanel(state);
    drawRightPanel(state);
    drawTopBar(state, muted, screen);
    drawBanner(state);
    drawGardener(state, pointer, state.time);
    if (screen === SCREEN_TITLE) {
      context.fillStyle = 'rgba(18, 22, 16, 0.55)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawPanel('Sprout Hollow', [
        'Plant seeds, water the soil, harvest the crop.',
        'Each crop loves one season: plant what the season rewards.',
        '1-4 seeds - Q watering can - E hand - N end day',
      ], 'Click or press Enter to start', best);
    } else if (screen === SCREEN_PAUSED) {
      context.fillStyle = 'rgba(18, 22, 16, 0.55)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawPanel('Paused', ['The garden waits for you.'], 'Press P to resume', null);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}

// field.js — the neon block formation: square blocks in tight rows, HP by colour,
// glowing cores, FIREWALL cells (every 3rd block phases on a 2 s blink), descent,
// and the danger-line test.

import { CELL_GAP, CELL_H, CELL_W, COLS, DANGER_Y, DESCENT_STEP, FIELD_X, FIELD_Y, FIREWALL_EVERY, PHASE_SECONDS } from './config.js';

export function rowsForRound(round) {
  return Math.min(7, 4 + Math.ceil(round / 2)); // round 1: 5 rows, grows to 7
}

// Build a fresh formation for a round. Later rounds carry more 3-HP blocks.
export function buildFormation(rng, round) {
  const rows = rowsForRound(round);
  const cells = [];
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < COLS; c++) {
      const roll = rng.next();
      let hp = 1;
      if (roll < 0.10 + round * 0.03) hp = 3;
      else if (roll < 0.42 + round * 0.03) hp = 2;
      const core = rng.chance(0.075);
      cells.push({
        idx: idx++,
        col: c, row: r,
        x: FIELD_X + c * (CELL_W + CELL_GAP),
        y: FIELD_Y + r * (CELL_H + CELL_GAP),
        w: CELL_W, h: CELL_H,
        hp, maxHp: hp,
        core,
        firewall: idx % FIREWALL_EVERY === 0,
        alive: true,
        phaseOffset: (idx % 4) * 0.0, // all firewall cells blink in sync — readable
      });
    }
  }
  return cells;
}

// A firewall cell is bright (breakable) for the first half of each 2 s cycle, dim (immune) after.
export function firewallBright(cell, time) {
  if (!cell.firewall) return true;
  return ((time + cell.phaseOffset) % PHASE_SECONDS) < PHASE_SECONDS / 2;
}

// Drop the whole formation one row. Returns true when a live cell crosses the danger line.
export function descend(cells) {
  let landed = false;
  for (const cell of cells) {
    if (!cell.alive) continue;
    cell.y += DESCENT_STEP;
    if (cell.y + cell.h >= DANGER_Y) landed = true;
  }
  return landed;
}

export function touchesDanger(cells) {
  return cells.some((cell) => cell.alive && cell.y + cell.h >= DANGER_Y);
}

// Remove the lowest live row (the penalty when the formation lands).
export function clearBottomRow(cells) {
  let lowest = -Infinity;
  for (const cell of cells) if (cell.alive) lowest = Math.max(lowest, cell.y);
  for (const cell of cells) if (cell.alive && cell.y === lowest) cell.alive = false;
}

export function aliveCount(cells) {
  return cells.reduce((n, cell) => n + (cell.alive ? 1 : 0), 0);
}

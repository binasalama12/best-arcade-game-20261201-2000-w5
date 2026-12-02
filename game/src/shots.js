// shots.js — deterministic screenshot staging. Every scene is built with the game's
// own rule functions (damageCell, serveOrb, descendNow, setRound, activateBoon), never
// by drawing a fake picture: the renderer only ever draws real game state.

import { DESCENT_SECONDS } from './config.js';
import { damageCell, descendNow, serveOrb, setRound, startGame } from './gamecore.js';
import { activateBoon } from './powers.js';
import { firewallBright } from './field.js';

// Damage the first n live cells (skipping dim firewall cells so hits really land),
// optionally leaving the chain at a chosen length by damaging `tail` cells last.
function breakCells(state, n, tail) {
  let broken = 0;
  const targets = state.cells.filter((c) => c.alive);
  for (const cell of targets) {
    if (broken >= n) break;
    if (cell.firewall && !firewallBright(cell, state.time)) continue;
    const before = cell.alive;
    // Multi-HP cells: hit until broken so the formation really thins out.
    for (let i = 0; i < 4 && cell.alive; i++) damageCell(state, cell);
    if (before && !cell.alive) broken++;
  }
  // Keep only the newest few floaters so the HUD stays readable in the shot.
  state.floaters = state.floaters.slice(-3);
  // Final consecutive breaks set the visible chain/combo for the scene.
  state.chain = 0; state.multiplier = 1;
  let t = 0;
  for (const cell of state.cells) {
    if (t >= tail) break;
    if (!cell.alive) continue;
    if (cell.firewall && !firewallBright(cell, state.time)) continue;
    for (let i = 0; i < 4 && cell.alive; i++) damageCell(state, cell);
    if (!cell.alive) t++;
  }
}

function placeBall(state, i, x, y, vx, vy) {
  const orb = state.balls[i];
  if (!orb) return;
  orb.x = x; orb.y = y; orb.vx = vx; orb.vy = vy;
  const sp = Math.hypot(vx, vy) || 1;
  orb.vx = (vx / sp) * orb.speed; orb.vy = (vy / sp) * orb.speed;
  orb.trail = [];
}

export function stageScene(state, scene) {
  startGame(state);
  if (scene === 'play') {
    setRound(state, 2);
    serveOrb(state);
    breakCells(state, 17, 5); // ~35% of the round-2 formation gone, chain 5 -> x3
    state.score = 3320; state.hiScore = 3320;
    state.capsules.push({ x: 700, y: 330, w: 34, h: 20, vy: 165, kind: 'span', letter: 'S' });
    placeBall(state, 0, 430, 300, 260, -340);
    state.descentIn = 11;
  } else if (scene === 'risk') {
    setRound(state, 3);
    serveOrb(state);
    activateBoon(state, 'twin');
    activateBoon(state, 'magnet');
    // Break a core last so its giant floater is on screen, chain 13 -> x7.
    breakCells(state, 8, 12);
    const core = state.cells.find((c) => c.alive && c.core && firewallBright(c, state.time));
    if (core) { for (let i = 0; i < 4 && core.alive; i++) damageCell(state, core); }
    state.score = 6840; state.hiScore = 6840;
    placeBall(state, 0, 360, 170, 240, -300);
    placeBall(state, 1, 880, 215, -220, -320);
    state.descentIn = 8;
  } else if (scene === 'late') {
    setRound(state, 7);
    serveOrb(state);
    breakCells(state, 5, 0); // >=85% of the dense round-7 formation still intact
    state.chain = 0; state.multiplier = 1;
    for (let i = 0; i < 5; i++) descendNow(state); // shove the grid close to the line (a 6th would land it)
    state.score = 9410; state.hiScore = 9410;
    state.lives = 1;
    activateBoon(state, 'span');
    activateBoon(state, 'magnet');
    activateBoon(state, 'lance');
    state.descentIn = 2;
    placeBall(state, 0, 620, 430, 280, -300);
  } else if (scene === 'over') {
    setRound(state, 5);
    serveOrb(state);
    breakCells(state, 20, 6);
    state.score = 12740; state.hiScore = 12740;
    state.lives = 1;
    // The real landing rule ends it: descend until a block crosses the line with
    // no lives left, so the game-over screen and its cause are genuine.
    state.lives = 0;
    state.screen = 'play';
    state.cause = '';
    // Use the rule path: a landing breach at 0 lives -> gameOver().
    descendNow(state);
    if (state.screen !== 'over') {
      // Formation did not reach the line yet; force the same landing a few rows on.
      for (let i = 0; i < 8 && state.screen !== 'over'; i++) descendNow(state);
    }
    state.score = 12740; state.hiScore = 12740;
  }
  return state;
}

// Autopilot for staged scenes: the paddle simply chases the lowest orb.
export function autopilotInput(state) {
  const input = { left: false, right: false, mouseX: null };
  if (!state.balls.length) return input;
  const orb = [...state.balls].sort((a, b) => b.y - a.y)[0];
  const cx = state.paddle.x + state.paddle.w / 2;
  if (orb.x < cx - 14) input.left = true;
  else if (orb.x > cx + 14) input.right = true;
  return input;
}

export { DESCENT_SECONDS };

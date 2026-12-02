// gamecore.js — the state machine: screens, score, combo chain, lives, rounds,
// descent pressure, orb–cell collisions, floaters, and the game-over causes.
// Screens: title -> play -> over, with instant restart.

import { BOON_DROP_CHANCE, DESCENT_SECONDS, SCORE_CELL, SCORE_CORE, START_LIVES, W } from './config.js';
import { aliveCount, buildFormation, clearBottomRow, descend, firewallBright } from './field.js';
import { bounceOffCell, makeOrb, overlapsCell, orbSpeedForRound, stepOrb } from './ball.js';
import { makePaddle, setPaddleWidth, stepPaddle } from './paddle.js';
import { activateBoon, makeBoons, spawnCapsule, stepBoons, stepCapsules, stepShots } from './powers.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

export function multiplierForChain(chain) {
  if (chain < 2) return 1;
  if (chain < 4) return 2;
  if (chain < 6) return 3;
  if (chain < 8) return 4;
  if (chain < 10) return 5;
  if (chain < 12) return 6;
  if (chain < 16) return 7;
  if (chain < 20) return 8;
  return 9;
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const state = {
    rng,
    screen: 'title',
    paused: false,
    time: 0,
    score: 0,
    hiScore: 0,
    lives: START_LIVES,
    round: 1,
    chain: 0,
    multiplier: 1,
    cells: buildFormation(rng, 1),
    balls: [],
    paddle: makePaddle(),
    capsules: [],
    shots: [],
    boons: makeBoons(),
    floaters: [],
    descentIn: DESCENT_SECONDS,
    warnSecond: -1,
    cause: '',
    attract: 0,
  };
  return state;
}

export function addFloater(state, x, y, text, size = 22, color = '#f4fbff', life = 1.5) {
  state.floaters.push({ x, y, text, size, color, life, maxLife: life });
  if (state.floaters.length > 24) state.floaters.shift();
}

export function serveOrb(state) {
  const speedMul = orbSpeedForRound(state.round) / 430;
  const orb = makeOrb(state.paddle.x + state.paddle.w / 2, state.paddle.y - 26, -Math.PI / 3.2, speedMul);
  orb.speed = orbSpeedForRound(state.round);
  const sp = Math.hypot(orb.vx, orb.vy);
  orb.vx = (orb.vx / sp) * orb.speed; orb.vy = (orb.vy / sp) * orb.speed;
  state.balls = [orb];
  return orb;
}

export function startGame(state) {
  state.screen = 'play';
  state.score = 0;
  state.lives = START_LIVES;
  state.round = 1;
  state.chain = 0;
  state.multiplier = 1;
  state.cells = buildFormation(state.rng, 1);
  state.capsules = []; state.shots = []; state.floaters = [];
  state.boons = makeBoons();
  state.descentIn = DESCENT_SECONDS;
  state.cause = '';
  state.paddle = makePaddle();
  serveOrb(state);
}

export function setRound(state, round) {
  state.round = round;
  state.cells = buildFormation(state.rng, round);
  state.descentIn = DESCENT_SECONDS;
  state.capsules = []; state.shots = [];
  if (state.balls.length === 0) serveOrb(state);
  else for (const b of state.balls) {
    b.speed = orbSpeedForRound(round);
    const sp = Math.hypot(b.vx, b.vy) || 1;
    b.vx = (b.vx / sp) * b.speed; b.vy = (b.vy / sp) * b.speed;
  }
}

export function gameOver(state, cause) {
  state.screen = 'over';
  state.cause = cause;
  state.hiScore = Math.max(state.hiScore, state.score);
  sfx.over();
}

export function loseLife(state, why) {
  state.lives -= 1;
  state.chain = 0; state.multiplier = 1;
  sfx.lose();
  if (state.lives <= 0) { gameOver(state, why); return; }
  serveOrb(state);
}

// Damage one cell (the single path used by orbs, LANCE shots and screenshot staging).
// Firewall cells are immune while dim: the hit sparks and scores nothing.
export function damageCell(state, cell) {
  if (!cell.alive) return 'dead';
  if (!firewallBright(cell, state.time)) {
    addFloater(state, cell.x + cell.w / 2, cell.y + cell.h / 2, 'PHASED', 17, '#5d7a8c', 0.8);
    sfx.immune();
    return 'immune';
  }
  cell.hp -= 1;
  if (cell.hp > 0) { sfx.bounce(); return 'cracked'; }
  cell.alive = false;
  state.chain += 1;
  state.multiplier = multiplierForChain(state.chain);
  const base = cell.core ? SCORE_CORE : SCORE_CELL;
  const gained = base * state.multiplier;
  state.score += gained;
  state.hiScore = Math.max(state.hiScore, state.score);
  if (cell.core) addFloater(state, cell.x + cell.w / 2, cell.y, `+${gained} CORE!`, 44, '#ffc400', 3.0);
  else addFloater(state, cell.x + cell.w / 2, cell.y, `+${gained}`, 22, cell.firewall ? '#ff2d95' : '#00e5ff', 1.5);
  sfx.breakCell(cell.core);
  if (state.rng.chance(BOON_DROP_CHANCE)) spawnCapsule(state, cell.x + cell.w / 2 - 17, cell.y + cell.h);
  return 'broken';
}

export function descendNow(state) {
  const landed = descend(state.cells);
  state.descentIn = DESCENT_SECONDS;
  sfx.descend();
  if (landed) {
    clearBottomRow(state.cells);
    addFloater(state, W / 2, 560, 'GRID BREACH — LIFE LOST', 30, '#ff3355', 2.0);
    loseLife(state, 'THE GRID LOCKED DOWN — THE FORMATION LANDED');
  }
}

function resolveBallCells(state, orb) {
  for (const cell of state.cells) {
    if (!cell.alive) continue;
    if (!overlapsCell(orb, cell)) continue;
    const result = damageCell(state, cell);
    bounceOffCell(orb, cell);
    return result;
  }
  return null;
}

function resolveShots(state) {
  const kept = [];
  for (const shot of state.shots) {
    let hit = false;
    for (const cell of state.cells) {
      if (!cell.alive) continue;
      if (shot.x >= cell.x && shot.x <= cell.x + cell.w && shot.y >= cell.y && shot.y <= cell.y + cell.h) {
        damageCell(state, cell);
        hit = true;
        break;
      }
    }
    if (!hit) kept.push(shot);
  }
  state.shots = kept;
}

// One fixed step of play (dt = 1/60). input: {left,right,mouseX}.
export function stepPlay(state, dt, input) {
  state.time += dt;
  stepPaddle(state.paddle, dt, input);
  setPaddleWidth(state.paddle, state.boons.span > 0);

  // Descent pressure.
  state.descentIn -= dt;
  if (state.descentIn <= 3.05 && state.descentIn > 0) {
    const sec = Math.ceil(state.descentIn);
    if (sec !== state.warnSecond) { state.warnSecond = sec; sfx.warn(); }
  }
  if (state.descentIn <= 0) descendNow(state);
  if (state.screen !== 'play') return; // descent may have ended the game

  // Orbs.
  const survivors = [];
  for (const orb of state.balls) {
    const ev = stepOrb(orb, dt, state.paddle, state.boons.magnet > 0);
    if (ev.paddleHit) {
      state.chain = 0; state.multiplier = 1;
      sfx.paddle();
    }
    if (ev.lost) continue;
    resolveBallCells(state, orb);
    survivors.push(orb);
  }
  state.balls = survivors;
  if (state.balls.length === 0) {
    loseLife(state, 'ALL ORBS LOST — THE GRID WENT DARK');
    if (state.screen !== 'play') return;
  }

  // Boons.
  for (const kind of stepCapsules(state, dt)) {
    const label = activateBoon(state, kind);
    if (label) {
      addFloater(state, state.paddle.x + state.paddle.w / 2, state.paddle.y - 34, label, 26, '#2dffc4', 1.6);
      sfx.boon();
    }
  }
  if (stepBoons(state, dt)) {
    state.shots.push({ x: state.paddle.x + state.paddle.w / 2, y: state.paddle.y - 14 });
  }
  stepShots(state, dt);
  resolveShots(state);

  // Floaters.
  for (const f of state.floaters) { f.life -= dt; f.y -= 26 * dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);

  // Round clear.
  if (aliveCount(state.cells) === 0) {
    const next = state.round + 1;
    addFloater(state, W / 2, 320, `ROUND ${next}`, 44, '#2dffc4', 2.0);
    sfx.round();
    setRound(state, next);
  }
}

// Title attract mode: a slow demo orb drifting over the formation.
export function stepTitle(state, dt) {
  state.time += dt;
  state.attract += dt;
  for (const f of state.floaters) { f.life -= dt; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
}

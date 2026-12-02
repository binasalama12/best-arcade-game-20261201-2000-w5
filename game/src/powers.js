// powers.js — boon capsules that fall with a letter, are caught by the paddle, and
// run the timed effects: SPAN (wide paddle), MAGNET (orb curves in), LANCE (upward
// shots), TWIN ORB (one extra orb, instant). At most 3 timed boons run at once.

import { BOON_SECONDS, H, LANCE_INTERVAL } from './config.js';

export const BOON_KINDS = [
  { id: 'span', letter: 'S', label: 'SPAN' },
  { id: 'magnet', letter: 'M', label: 'MAGNET' },
  { id: 'lance', letter: 'L', label: 'LANCE' },
  { id: 'twin', letter: 'T', label: 'TWIN ORB' },
];

export function makeBoons() {
  return { span: 0, magnet: 0, lance: 0, lanceClock: 0 };
}

export function activeBoonCount(boons) {
  return ['span', 'magnet', 'lance'].reduce((n, k) => n + (boons[k] > 0 ? 1 : 0), 0);
}

// Activate a caught boon on the game state. Returns a short label for a floater, or
// null when the 3-boon cap refuses a new timed boon.
export function activateBoon(state, kind) {
  if (kind === 'twin') {
    if (state.balls.length >= 3) return null;
    const src = state.balls[0];
    if (!src) return null;
    state.balls.push({
      ...src,
      x: src.x + 14, y: src.y,
      vx: -src.vx * 0.9, vy: src.vy,
      trail: [],
    });
    return 'TWIN ORB';
  }
  if (state.boons[kind] <= 0 && activeBoonCount(state.boons) >= 3) return null;
  state.boons[kind] = BOON_SECONDS[kind];
  return BOON_KINDS.find((b) => b.id === kind).label;
}

export function spawnCapsule(state, x, y) {
  const kind = state.rng.pick(BOON_KINDS).id;
  state.capsules.push({ x, y, w: 34, h: 20, vy: 165, kind, letter: BOON_KINDS.find((b) => b.id === kind).letter });
}

// Move capsules; returns the kinds caught by the paddle this step.
export function stepCapsules(state, dt) {
  const caught = [];
  const kept = [];
  for (const cap of state.capsules) {
    cap.y += cap.vy * dt;
    const p = state.paddle;
    if (cap.y + cap.h >= p.y && cap.y <= p.y + p.h && cap.x + cap.w >= p.x && cap.x <= p.x + p.w) {
      caught.push(cap.kind);
    } else if (cap.y < H + 30) {
      kept.push(cap);
    }
  }
  state.capsules = kept;
  return caught;
}

// Tick timed boons down; returns true on the frames LANCE should fire a shot.
export function stepBoons(state, dt) {
  for (const k of ['span', 'magnet', 'lance']) {
    if (state.boons[k] > 0) state.boons[k] = Math.max(0, state.boons[k] - dt);
  }
  let fire = false;
  if (state.boons.lance > 0) {
    state.boons.lanceClock += dt;
    if (state.boons.lanceClock >= LANCE_INTERVAL) {
      state.boons.lanceClock = 0;
      fire = true;
    }
  }
  return fire;
}

// Move LANCE projectiles up; the caller resolves hits against the formation.
export function stepShots(state, dt) {
  for (const s of state.shots) s.y -= 640 * dt;
  state.shots = state.shots.filter((s) => s.y > 60);
}
